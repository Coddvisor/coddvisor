// Las guardias del esquema de proveedor (02, «Esquemas de proveedor»), que
// encontró flojas la revisión adversaria de R5: las marcas de proveedor solo
// valen en la migración del proveedor y nunca esconden lo nuestro, y el
// verificador no acepta en un esquema de proveedor lo que su herramienta no
// crea ni lo da a otro rol. Desde R9 (T19), sobre pgmq: trabajos, el esquema
// de pg-boss, ya no existe; su bloque sellado se sigue revisando.
import { readFile } from "node:fs/promises";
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

const delProveedor = (...lineas: string[]) =>
  revisar({ nombre: "20261211100000_trabajos.sql", sql: entreMarcas(...lineas) }).join("\n");

// La revisión de las correcciones de R5 encontró que, entre las marcas, lo que
// toca otro esquema todavía se escondía si no lo nombraba como buscaban los
// patrones del candado.
describe("RNF-PRO-05: entre las marcas, nada de otro esquema se esconde", () => {
  it("RNF-PRO-05: un esquema entre comillas dobles se sigue revisando", () => {
    assert.match(delProveedor('delete from "control".olvido;'), /contiene DELETE/);
  });
  it("RNF-PRO-05: la segunda tabla de una lista se sigue revisando (DROP)", () => {
    assert.match(delProveedor("drop table trabajos.job, control.olvido;"), /contiene DROP/);
  });
  it("RNF-PRO-05: la segunda tabla de una lista se sigue revisando (TRUNCATE)", () => {
    assert.match(delProveedor("truncate trabajos.job, control.olvido;"), /contiene TRUNCATE/);
  });
  it("RNF-PRO-05: un nombre sin esquema (lo resuelve el camino de búsqueda) se sigue revisando", () => {
    assert.match(delProveedor("delete from olvido;"), /contiene DELETE/);
    assert.match(delProveedor("drop table olvido;"), /contiene DROP/);
  });
  it("RNF-PRO-05: lo que va en el texto de un EXECUTE se sigue revisando", () => {
    assert.match(
      delProveedor(
        "create function trabajos.f() returns void language plpgsql as $$ begin execute 'delete from control.olvido'; end $$;",
      ),
      /contiene DELETE/,
    );
    assert.match(
      delProveedor(
        "create function trabajos.f(t text) returns void language plpgsql as $$ begin execute format('DELETE FROM control.%I', t); end $$;",
      ),
      /contiene DELETE/,
    );
  });
  it("RNF-PRO-05: un EXECUTE que arma su SQL en el momento es una falta", () => {
    for (const cuerpo of [
      "execute 'delete from ' || 'control.olvido'",
      "execute format('delete from %s', 'control.olvido')",
      "execute v_sql",
    ])
      assert.match(
        delProveedor(
          `create function trabajos.f(v_sql text) returns void language plpgsql as $$ begin ${cuerpo}; end $$;`,
        ),
        /EXECUTE que arma su SQL en el momento/,
        cuerpo,
      );
  });
  it("RNF-PRO-05: un ALTER TABLE IF EXISTS de otro esquema se sigue revisando", () => {
    assert.match(
      delProveedor(
        "alter table if exists control.reporte_de_aviso disable trigger solo_vacia_la_cuenta;",
      ),
      /DISABLE/,
    );
  });
  it("RNF-PRO-05: vale un solo bloque de proveedor; el segundo se revisa como lo nuestro", () => {
    const sql = [
      entreMarcas("delete from trabajos.queue where name = 'x';"),
      entreMarcas("delete from trabajos.job where name = 'x';"),
    ].join("");
    const faltas = revisar({ nombre: "20261211100000_trabajos.sql", sql }).join("\n");
    assert.match(faltas, /más de un bloque de proveedor/);
    assert.match(faltas, /contiene DELETE/);
  });
});

describe("BD-01 y BD-05: el esquema de proveedor en el verificador", () => {
  it("BD-05: dar pgmq a un rol que no es coddvisor_trabajos (coddvisor_autenticacion) es una falta", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`
        grant usage on schema pgmq to coddvisor_autenticacion;
        grant select on pgmq.q_trabajos to coddvisor_autenticacion;
      `);
      const faltas = await revisarCatalogo(consultar);
      assert.isTrue(
        faltas.some((f) => f.startsWith("esquema pgmq:") && f.includes("esquema de proveedor")),
        JSON.stringify(faltas),
      );
      assert.isTrue(
        faltas.some((f) => f.startsWith("pgmq.q_trabajos:")),
        JSON.stringify(faltas),
      );
    });
  });

  it("BD-01: una tabla en pgmq que pgmq no crea es una falta, aunque no diga qué guarda", async () => {
    await enTransaccion(db, async () => {
      await db.exec("create table pgmq.persona_suelta (dni text, celular text)");
      const faltas = await revisarCatalogo(consultar);
      assert.isTrue(
        faltas.some((f) => f.startsWith("pgmq.persona_suelta")),
        "el verificador acepta cualquier tabla en pgmq",
      );
    });
  });

  it("BD-05 y BD-14: una función en pgmq que pgmq no crea, security definer y sin search_path, es una falta", async () => {
    await enTransaccion(db, async () => {
      await db.exec(
        "create function pgmq.puerta_trasera() returns void language sql security definer as $$ select 1 $$; revoke all on function pgmq.puerta_trasera() from public;",
      );
      const faltas = await revisarCatalogo(consultar);
      assert.isTrue(faltas.some((f) => f.startsWith("pgmq.puerta_trasera")));
    });
  });

  it("BD-17: una columna de pgmq marcada con datos de una persona es una falta", async () => {
    await enTransaccion(db, async () => {
      await db.exec(
        "comment on column pgmq.q_trabajos.message is '[personal] lo que lleva el trabajo'",
      );
      const faltas = await revisarCatalogo(consultar);
      assert.isTrue(
        faltas.some((f) => f.startsWith("pgmq.q_trabajos.message")),
        JSON.stringify(faltas),
      );
    });
  });
});

// La revisión de las correcciones de R5 encontró que el verificador comparaba
// las funciones solo por nombre, miraba algunas clases de relación y no las
// pertenencias de rol ni los disparadores.
const faltasCon = (sql: string, fn: (faltas: string[]) => void) =>
  enTransaccion(db, async () => {
    await db.exec(sql);
    fn(await revisarCatalogo(consultar));
  });

describe("BD-01 y BD-05: en pgmq, solo lo que crea pgmq y solo para coddvisor_trabajos", () => {
  it("BD-05: una segunda firma de una función de pgmq (mismo nombre) es una falta", async () => {
    await faltasCon(
      `create function pgmq.format_table_name(p uuid) returns void language sql security definer set search_path = pg_catalog, pg_temp
         as $$ update control.reporte_de_aviso set cuenta_id = null where id = p $$;
       revoke all on function pgmq.format_table_name(uuid) from public;
       grant execute on function pgmq.format_table_name(uuid) to coddvisor_trabajos;`,
      (faltas) =>
        assert.isTrue(
          faltas.some((f) => f.startsWith("pgmq.format_table_name")),
          `una función que pgmq no crea pasa por llevar el nombre de una suya: ${JSON.stringify(faltas)}`,
        ),
    );
  });

  // Lo encontró el revisor de la base en T18: la excepción de las particiones
  // de pg-boss dejaba pasar toda tabla que heredara de otra del esquema.
  it("BD-01: una tabla en pgmq que hereda de pgmq.meta es una falta", async () => {
    await faltasCon("create table pgmq.persona_suelta (dni text) inherits (pgmq.meta)", (faltas) =>
      assert.isTrue(
        faltas.some((f) => f.startsWith("pgmq.persona_suelta")),
        JSON.stringify(faltas),
      ),
    );
  });

  it("BD-01: una secuencia en pgmq que pgmq no crea es una falta", async () => {
    await faltasCon("create sequence pgmq.contador", (faltas) =>
      assert.isTrue(
        faltas.some((f) => f.startsWith("pgmq.contador")),
        JSON.stringify(faltas),
      ),
    );
  });

  it("BD-05: la aplicación no hereda de coddvisor_trabajos (y con eso, la cola de la base)", async () => {
    await faltasCon("grant coddvisor_trabajos to coddvisor_app", (faltas) =>
      assert.isTrue(
        faltas.some((f) => f.includes("coddvisor_app") && f.includes("coddvisor_trabajos")),
        JSON.stringify(faltas),
      ),
    );
  });

  it("BD-05: coddvisor_trabajos no hereda los permisos de la aplicación", async () => {
    await faltasCon("grant coddvisor_app to coddvisor_trabajos", (faltas) =>
      assert.isTrue(
        faltas.some((f) => f.includes("coddvisor_trabajos") && f.includes("coddvisor_app")),
        JSON.stringify(faltas),
      ),
    );
  });

  it("BD-05: un rol de entrada no hereda coddvisor_trabajos junto con el de la aplicación", async () => {
    await faltasCon(
      "create role prueba_doble nologin; grant coddvisor_app to prueba_doble; grant coddvisor_trabajos to prueba_doble",
      (faltas) =>
        assert.isTrue(
          faltas.some((f) => f.startsWith("prueba_doble") && f.includes("coddvisor_trabajos")),
          JSON.stringify(faltas),
        ),
    );
  });

  it("BD-05: el rol de entrada de los trabajos, que solo hereda coddvisor_trabajos, no es una falta", async () => {
    await faltasCon(
      "create role prueba_solo_trabajos nologin; grant coddvisor_trabajos to prueba_solo_trabajos",
      (faltas) => assert.deepStrictEqual(faltas, []),
    );
  });

  it("BD-05: un disparador en una tabla de pgmq que pgmq no crea es una falta", async () => {
    await faltasCon(
      `create trigger puerta after insert on pgmq.meta for each row execute function nucleo.sellar_fila_de_control()`,
      (faltas) =>
        assert.isTrue(
          faltas.some((f) => f.includes("pgmq.meta") && f.includes("puerta")),
          JSON.stringify(faltas),
        ),
    );
  });

  // Hasta T19 se probaba lo contrario en pg-boss: la partición que crea
  // create_queue no era una falta. En pgmq, una cola nueva crea sus tablas,
  // y una cola nueva va en una migración, nunca en marcha.
  it("BD-01: una cola nueva de pgmq, fuera de una migración, es una falta", async () => {
    await faltasCon("select pgmq.create('prueba_del_verificador')", (faltas) =>
      assert.isTrue(
        faltas.some((f) => f.startsWith("pgmq.q_prueba_del_verificador")),
        JSON.stringify(faltas),
      ),
    );
  });
});

// Cambio del 14-dic-2026 (plan de R9, decisión 4), con lo que encontró la
// revisión de la base: pgmq arma su SQL en el momento dentro de sus funciones
// (43 EXECUTE). Su bloque se compara entero con el SQL de su versión
// (pgmq-sql.test.ts), así que el candado le perdona solo esos EXECUTE y sigue
// leyendo todo lo demás, también el cuerpo de sus funciones. En el bloque de
// pg-boss no cambia nada.
const MIGRACION_DE_PGMQ = "20261226090000_pgmq.sql";
const dePgmq = (...lineas: string[]) =>
  revisar({
    nombre: MIGRACION_DE_PGMQ,
    sql: ["-- proveedor: pgmq, desde aquí", ...lineas, "-- proveedor: pgmq, hasta aquí", ""].join(
      "\n",
    ),
  }).join("\n");

describe("RNF-PRO-05: en el bloque de pgmq, el candado perdona solo sus EXECUTE armados", () => {
  it("RNF-PRO-05: un EXECUTE armado dentro de una función de pgmq no es una falta, ni lo que toca su propio esquema", () => {
    const faltas = dePgmq(
      "create function pgmq.leer(q text) returns setof record language plpgsql as $$ declare sql text; begin sql := format('select * from pgmq.%I', 'q_' || q); delete from pgmq.meta where queue_name = q; return query execute sql; end $$;",
    );
    assert.deepStrictEqual(faltas, "");
  });

  it("RNF-PRO-05: el cuerpo de una función de pgmq que toca otro esquema sigue siendo una falta", () => {
    assert.match(
      dePgmq(
        "create function pgmq.f() returns void language plpgsql as $$ begin delete from control.olvido; end $$;",
        "select pgmq.f();",
      ),
      /contiene DELETE/,
    );
    assert.match(
      dePgmq(
        "create function pgmq.g() returns void language plpgsql as $$ begin alter table empleo.postulacion disable row level security; end $$;",
      ),
      /contiene DISABLE/,
    );
  });

  it("RNF-PRO-05: una función de otro esquema creada dentro del bloque de pgmq no esconde su DELETE", () => {
    const crear =
      "create function control.vaciar() returns void language sql set search_path = pg_catalog, pg_temp as $$ delete from control.olvido $$;";
    assert.match(dePgmq(crear, "select control.vaciar();"), /contiene DELETE/);
  });

  it("RNF-PRO-05: lo de primer nivel del bloque de pgmq se sigue revisando", () => {
    assert.match(dePgmq("delete from empleo.postulacion;"), /contiene DELETE/);
    assert.match(
      dePgmq("set local session_replication_role = replica;"),
      /session_replication_role/,
    );
  });

  it("RNF-PRO-05: un bloque DO del bloque de pgmq se sigue revisando", () => {
    assert.match(dePgmq("do $$ begin delete from control.olvido; end $$;"), /contiene DELETE/);
  });

  it("RNF-PRO-05: el SQL real de pgmq, leído entero, solo tropieza en sus EXECUTE armados", async () => {
    const sql = await readFile(
      new URL("../migraciones/20261226090000_pgmq.sql", import.meta.url),
      "utf8",
    );
    const desde = "-- proveedor: pgmq, desde aquí\n";
    const hasta = "-- proveedor: pgmq, hasta aquí\n";
    const bloque = sql.slice(sql.indexOf(desde) + desde.length, sql.indexOf(hasta));
    assert.deepStrictEqual(dePgmq(bloque), "");
    // Revisado como el de pg-boss, que no perdona nada, solo faltan sus EXECUTE armados.
    const comoPgBoss = revisar({
      nombre: "20261211100000_trabajos.sql",
      sql: `-- proveedor: trabajos, desde aquí\n${bloque.replace(/\bpgmq\b/g, "trabajos")}-- proveedor: trabajos, hasta aquí\n`,
    });
    assert.isNotEmpty(comoPgBoss);
    assert.deepStrictEqual(
      comoPgBoss.filter((f) => !f.includes("EXECUTE que arma su SQL en el momento")),
      [],
    );
  });

  it("RNF-PRO-05: en el bloque de pg-boss, un EXECUTE que arma su SQL sigue siendo una falta", () => {
    assert.match(
      delProveedor(
        "create function trabajos.f(q text) returns void language plpgsql as $$ declare sql text := 'select 1'; begin execute sql; end $$;",
      ),
      /EXECUTE que arma su SQL en el momento/,
    );
  });
});

// La revisión de la base del 14-dic-2026 (R9 de Talento) encontró que el
// lector de SQL solo trataba como cuerpo lo que va entre $…$: un cuerpo de
// función escrito entre comillas simples (as '…', as E'…') o un bloque
// do '…' no lo leía nadie, y lo que borraba ahí pasaba sin aviso, en lo
// nuestro y en un bloque de proveedor.
const nuestra = (...lineas: string[]) =>
  revisar({ nombre: "20261231000000_cualquiera.sql", sql: `${lineas.join("\n")}\n` }).join("\n");

describe("BD-15: un cuerpo entre comillas simples se lee como uno entre $$", () => {
  it("BD-15: una función con cuerpo '…' no esconde un DELETE en lo nuestro", () => {
    assert.match(
      nuestra(
        "create function nucleo.f() returns void language sql set search_path = pg_catalog, pg_temp as 'delete from control.olvido';",
      ),
      /contiene DELETE/,
    );
  });

  it("BD-15: con comillas dobladas o con E'…', el cuerpo se lee resuelto", () => {
    assert.match(
      nuestra(
        "create function nucleo.f() returns void language sql set search_path = pg_catalog, pg_temp as 'delete from control.olvido where nombre = ''x''';",
      ),
      /contiene DELETE/,
    );
    assert.match(
      nuestra(
        "create function nucleo.g() returns void language sql set search_path = pg_catalog, pg_temp as E'delete from control.olvido where nombre = \\'x\\'';",
      ),
      /contiene DELETE/,
    );
  });

  it("BD-15: un bloque do '…' no esconde un DROP", () => {
    assert.match(nuestra("do 'begin drop table empleo.aviso; end';"), /contiene DROP/);
  });

  it("BD-15: en un bloque de proveedor, un cuerpo '…' que toca otro esquema se sigue revisando", () => {
    assert.match(
      delProveedor(
        "create function trabajos.f() returns void language sql as 'delete from control.olvido';",
      ),
      /contiene DELETE/,
    );
  });

  it("BD-15: un texto que no es un cuerpo sigue siendo un texto", () => {
    assert.deepStrictEqual(
      nuestra(
        "comment on table nucleo.empresa is 'delete from control.olvido: solo un texto';",
        "select 'drop table x' as texto;",
      ),
      "",
    );
  });
});
