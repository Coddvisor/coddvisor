// Las guardias del esquema de proveedor (02, «Esquemas de proveedor»), que
// encontró flojas la revisión adversaria de R5: las marcas de proveedor solo
// valen en la migración del proveedor y nunca esconden lo nuestro, y el
// verificador no acepta en trabajos lo que pg-boss no crea ni lo da a otro rol.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import type { Migracion } from "../aplicar.ts";
import { huella, revisarCandado, textoDelCandado } from "../candado.ts";
import { revisarCatalogo } from "../publico.ts";
import { baseMigrada, enTransaccion } from "./apoyo.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
});
afterAll(async () => {
  await db.close();
});
const consultar = <T>(sql: string) => db.query<T>(sql).then((r) => r.rows);

const revisar = (m: Migracion) => {
  const candado = { [m.nombre]: huella(m.sql) };
  return revisarCandado({
    migraciones: [m],
    candado,
    candadoDeMain: {},
    correcciones: [],
    textoDelArchivo: textoDelCandado(candado),
  });
};
const entreMarcas = (...lineas: string[]) =>
  ["-- proveedor: trabajos, desde aquí", ...lineas, "-- proveedor: trabajos, hasta aquí", ""].join(
    "\n",
  );

describe("RNF-PRO-05: las marcas de proveedor solo valen para el SQL del proveedor", () => {
  it("RNF-PRO-05: en otra migración, las marcas no esconden un DELETE, un DROP ni un disparador apagado", () => {
    const sql = entreMarcas(
      "alter table control.reporte_de_aviso disable trigger solo_vacia_la_cuenta;",
      "update control.reporte_de_aviso set estado = 'eliminado';",
      "alter table control.reporte_de_aviso enable always trigger solo_vacia_la_cuenta;",
      "delete from empleo.postulacion;",
      "drop table empleo.aviso;",
    );
    const faltas = revisar({ nombre: "20261212000000_cualquiera.sql", sql }).join("\n");
    assert.match(faltas, /contiene DELETE/);
    assert.match(faltas, /contiene DROP/);
    assert.match(faltas, /contiene DISABLE/);
  });

  it("RNF-PRO-05: en la migración del proveedor, lo que nombra otro esquema se sigue revisando", () => {
    const sql = entreMarcas(
      "delete from trabajos.queue where name = 'x';",
      "delete from empleo.postulacion;",
      "create function trabajos.f() returns void language plpgsql as $$ begin delete from control.olvido; end $$;",
    );
    const faltas = revisar({ nombre: "20261211100000_trabajos.sql", sql });
    assert.strictEqual(
      faltas.filter((f) => f.includes("contiene DELETE")).length,
      1,
      JSON.stringify(faltas),
    );
    // También dentro del cuerpo de una función de trabajos.
    const enUnCuerpo = entreMarcas(
      "create function trabajos.f() returns void language plpgsql as $$ begin delete from control.olvido; end $$;",
    );
    assert.match(
      revisar({ nombre: "20261211100000_trabajos.sql", sql: enUnCuerpo }).join("\n"),
      /contiene DELETE/,
    );
    // Solo lo de trabajos queda fuera.
    const soloTrabajos = entreMarcas("delete from trabajos.queue where name = 'x';");
    assert.deepStrictEqual(
      revisar({ nombre: "20261211100000_trabajos.sql", sql: soloTrabajos }),
      [],
    );
  });

  it("RNF-PRO-05: en la migración del proveedor, un cambio de permisos o de rol entre las marcas se sigue revisando", () => {
    const sql = entreMarcas("set local session_replication_role = replica;");
    assert.match(
      revisar({ nombre: "20261211100000_trabajos.sql", sql }).join("\n"),
      /session_replication_role/,
    );
  });
});

describe("BD-01 y BD-05: el esquema de proveedor en el verificador", () => {
  it("BD-05: dar trabajos a un rol que no es coddvisor_trabajos (coddvisor_autenticacion) es una falta", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`
        grant usage on schema trabajos to coddvisor_autenticacion;
        grant select on trabajos.job to coddvisor_autenticacion;
      `);
      const faltas = await revisarCatalogo(consultar);
      assert.isTrue(
        faltas.some((f) => f.startsWith("esquema trabajos:") && f.includes("esquema de proveedor")),
        JSON.stringify(faltas),
      );
      assert.isTrue(
        faltas.some((f) => f.startsWith("trabajos.job:")),
        JSON.stringify(faltas),
      );
    });
  });

  it("BD-01: una tabla en trabajos que pg-boss no crea es una falta, aunque no diga qué guarda", async () => {
    await enTransaccion(db, async () => {
      await db.exec("create table trabajos.persona_suelta (dni text, celular text)");
      const faltas = await revisarCatalogo(consultar);
      assert.isTrue(
        faltas.some((f) => f.startsWith("trabajos.persona_suelta")),
        "el verificador acepta cualquier tabla en trabajos",
      );
    });
  });

  it("BD-05 y BD-14: una función en trabajos que pg-boss no crea, security definer y sin search_path, es una falta", async () => {
    await enTransaccion(db, async () => {
      await db.exec(
        "create function trabajos.puerta_trasera() returns void language sql security definer as $$ select 1 $$; revoke all on function trabajos.puerta_trasera() from public;",
      );
      const faltas = await revisarCatalogo(consultar);
      assert.isTrue(faltas.some((f) => f.startsWith("trabajos.puerta_trasera")));
    });
  });

  it("BD-17: una columna de trabajos marcada con datos de una persona es una falta", async () => {
    await enTransaccion(db, async () => {
      await db.exec("comment on column trabajos.job.data is '[personal] lo que lleva el trabajo'");
      const faltas = await revisarCatalogo(consultar);
      assert.isTrue(
        faltas.some((f) => f.startsWith("trabajos.job.data")),
        JSON.stringify(faltas),
      );
    });
  });
});
