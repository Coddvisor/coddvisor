// BD-01 y los esquemas de proveedor (02-base-de-datos.md, «Esquemas de
// proveedor»): el esquema pgmq no pasa por preparar_tabla y el verificador lo
// salta por nombre; un esquema que no está en la lista sigue cumpliendo todas
// las reglas, y uno de proveedor nunca se da a la aplicación. Hasta R9 (T19)
// estos casos eran sobre trabajos, el esquema de pg-boss, que ya no existe.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import type { Migracion } from "../aplicar.ts";
import { huella, revisarCandado, sinProveedor, textoDelCandado } from "../candado.ts";
import { revisarCatalogo } from "../publico.ts";
import { ESQUEMAS_DE_PROVEEDOR } from "../verificador.ts";
import { baseMigrada, codigoDeError, comoRol, enTransaccion } from "./apoyo.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
});
afterAll(async () => {
  await db.close();
});

const consultar = <T>(sql: string) => db.query<T>(sql).then((r) => r.rows);

describe("BD-01 y BD-05: los esquemas de proveedor", () => {
  it("BD-01: pgmq es el único esquema de proveedor (reemplazó a trabajos en R9) y vive en la base migrada sin faltas", async () => {
    assert.deepStrictEqual(ESQUEMAS_DE_PROVEEDOR, ["pgmq"]);
    const r = await db.query<{ n: number }>(
      "select count(*)::int as n from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'pgmq' and c.relkind in ('r', 'p')",
    );
    assert.strictEqual(r.rows[0]?.n, 3, "meta, q_trabajos y a_trabajos");
    assert.deepStrictEqual(await revisarCatalogo(consultar, "talento-comunidad"), []);
  });

  it("BD-01: la misma tabla sin registrar, en un esquema que no es de proveedor, sigue fallando", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`
        create schema otro;
        create table otro.cola (id uuid primary key);
        create table pgmq.cola_de_prueba (id uuid primary key);
      `);
      const faltas = await revisarCatalogo(consultar, "talento-comunidad");
      assert.include(
        faltas,
        "otro.cola: no está registrada: toda tabla pasa por nucleo.preparar_tabla",
      );
      assert.include(faltas, "esquema otro: no tiene comentario");
      // En pgmq no se le piden nuestras reglas: solo que la cree pgmq.
      assert.deepStrictEqual(
        faltas.filter((f) => f.startsWith("pgmq.")),
        ["pgmq.cola_de_prueba: es de un esquema de proveedor y no la crea su herramienta"],
      );
    });
  });

  it("BD-05: un esquema de proveedor que se da a la aplicación o a PUBLIC es una falta", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`
        grant usage on schema pgmq to coddvisor_app;
        grant select on pgmq.q_trabajos to coddvisor_libros;
        grant execute on function pgmq.format_table_name(text, text) to public;
      `);
      const faltas = await revisarCatalogo(consultar, "talento-comunidad");
      const texto =
        "es de un esquema de proveedor y se le da a un rol que no es coddvisor_trabajos";
      assert.include(faltas, `esquema pgmq: ${texto}`);
      assert.include(faltas, `pgmq.q_trabajos: ${texto}`);
      assert.include(faltas, `pgmq.format_table_name: ${texto}`);
    });
  });

  it("BD-05: la aplicación no lee ni escribe la cola de los trabajos", async () => {
    await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      assert.strictEqual(await codigoDeError(db, "select 1 from pgmq.q_trabajos limit 1"), "42501");
    });
  });

  it("BD-05: el rol de los trabajos no entra solo ni salta la seguridad por fila", async () => {
    const r = await db.query<{ rolsuper: boolean; rolbypassrls: boolean; rolcanlogin: boolean }>(
      "select rolsuper, rolbypassrls, rolcanlogin from pg_roles where rolname = 'coddvisor_trabajos'",
    );
    assert.deepStrictEqual(r.rows, [{ rolsuper: false, rolbypassrls: false, rolcanlogin: false }]);
  });
});

describe("RNF-PRO-05: el SQL de un proveedor en una migración", () => {
  const entre = (esquema: string, cuerpo: string) =>
    `create schema x;\n-- proveedor: ${esquema}, desde aquí\n${cuerpo}\n-- proveedor: ${esquema}, hasta aquí\ncomment on schema x is 'x';\n`;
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

  it("RNF-PRO-05: lo que va entre las marcas de un esquema de proveedor no se revisa como nuestro", () => {
    const sql = entre("trabajos", "delete from trabajos.queue where name = 'x';");
    assert.notInclude(sinProveedor(sql, "20261211100000_trabajos.sql"), "delete");
    assert.deepStrictEqual(revisar({ nombre: "20261211100000_trabajos.sql", sql }), []);
  });

  it("RNF-PRO-05: con un esquema que no es de proveedor, las marcas no valen y el DELETE frena", () => {
    const sql = entre("otro", "delete from otro.cola where id = 1;");
    assert.match(
      revisar({ nombre: "20261211100000_trabajos.sql", sql }).join("\n"),
      /contiene DELETE/,
    );
  });

  it("RNF-PRO-05: fuera de las marcas, lo nuestro se revisa como siempre", () => {
    const sql = `${entre("trabajos", "select 1;")}delete from x.t;\n`;
    assert.match(
      revisar({ nombre: "20261211100000_trabajos.sql", sql }).join("\n"),
      /contiene DELETE/,
    );
  });
});
