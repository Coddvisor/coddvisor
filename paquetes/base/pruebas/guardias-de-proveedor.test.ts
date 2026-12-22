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
import { leerSql } from "../sql.ts";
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
      const faltas = await revisarCatalogo(consultar, "talento-comunidad");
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
      const faltas = await revisarCatalogo(consultar, "talento-comunidad");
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
      const faltas = await revisarCatalogo(consultar, "talento-comunidad");
      assert.isTrue(faltas.some((f) => f.startsWith("pgmq.puerta_trasera")));
    });
  });

  it("BD-17: una columna de pgmq marcada con datos de una persona es una falta", async () => {
    await enTransaccion(db, async () => {
      await db.exec(
        "comment on column pgmq.q_trabajos.message is '[personal] lo que lleva el trabajo'",
      );
      const faltas = await revisarCatalogo(consultar, "talento-comunidad");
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
    fn(await revisarCatalogo(consultar, "talento-comunidad"));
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

  it("RNF-PRO-05: un EXECUTE armado fuera de las marcas de pgmq sigue siendo una falta", () => {
    const faltas = revisar({
      nombre: MIGRACION_DE_PGMQ,
      sql: [
        "-- proveedor: pgmq, desde aquí",
        "select 1;",
        "-- proveedor: pgmq, hasta aquí",
        "do $$ declare q text := 'select 1'; begin execute q; end $$;",
        "",
      ].join("\n"),
    }).join("\n");
    assert.match(faltas, /EXECUTE que arma su SQL en el momento/);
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
// nuestro y en un bloque de proveedor. Su revisión encontró cinco formas más
// que tampoco se leían; desde entonces un cuerpo entre comillas se niega.
const nuestra = (...lineas: string[]) =>
  revisar({ nombre: "20261231000000_cualquiera.sql", sql: `${lineas.join("\n")}\n` }).join("\n");

const CABECERA =
  "create function nucleo.f() returns void language sql set search_path = pg_catalog, pg_temp";
const ENTRE_COMILLAS = /entre comillas simples/;

// Un cuerpo entre comillas simples tiene demasiadas formas (textos unidos por
// un salto de línea, E'…' con escapes octales o \u, U&'…', el lenguaje como
// texto) para leerlo bien. El candado no lo descifra: lo niega, y el cuerpo se
// escribe entre $$, que sí lee.
describe("BD-15: un cuerpo de función o de DO entre comillas simples es una falta", () => {
  it("BD-15: una función con cuerpo '…', E'…' o U&'…'", () => {
    assert.match(nuestra(`${CABECERA} as 'delete from control.olvido';`), ENTRE_COMILLAS);
    assert.match(nuestra(`${CABECERA} as E'\\144elete from control.olvido';`), ENTRE_COMILLAS);
    assert.match(nuestra(`${CABECERA} as U&'\\0064elete from control.olvido';`), ENTRE_COMILLAS);
    assert.match(nuestra(`${CABECERA.toUpperCase()} AS 'select 1';`), ENTRE_COMILLAS);
  });

  it("BD-15: un bloque DO '…', con el lenguaje antes, después o como texto", () => {
    assert.match(nuestra("do 'begin drop table empleo.aviso; end';"), ENTRE_COMILLAS);
    assert.match(nuestra("do language plpgsql 'begin null; end';"), ENTRE_COMILLAS);
    assert.match(nuestra("do language 'plpgsql' 'begin null; end';"), ENTRE_COMILLAS);
    assert.match(nuestra("do 'begin null; end' language plpgsql;"), ENTRE_COMILLAS);
    assert.match(nuestra("do E'begin \\x64rop table empleo.aviso; end';"), ENTRE_COMILLAS);
  });

  it("BD-15: un cuerpo partido en dos textos, con un comentario o un salto de línea en medio", () => {
    assert.match(
      nuestra("do $$ begin null; end $$;", "do /* nada */ 'begin '", "'drop table x; end';"),
      ENTRE_COMILLAS,
    );
    assert.match(nuestra(`${CABECERA} as -- el cuerpo`, "'select 1';"), ENTRE_COMILLAS);
  });

  it("BD-15: «as» pegado a un identificador entre comillas dobles", () => {
    assert.match(
      nuestra(
        "create function nucleo.f() returns void set search_path = pg_catalog, pg_temp language \"sql\"as 'select 1';",
      ),
      ENTRE_COMILLAS,
    );
  });

  it("BD-15: dentro de un cuerpo $$ y entre las marcas de proveedor, también", () => {
    assert.match(
      nuestra(
        `${CABECERA} as $$ create function nucleo.g() returns int language sql as 'select 1' $$;`,
      ),
      ENTRE_COMILLAS,
    );
    assert.match(
      delProveedor("create function trabajos.f() returns void language sql as 'select 1';"),
      ENTRE_COMILLAS,
    );
  });

  it("BD-15: un texto que no es un cuerpo sigue siendo un texto", () => {
    assert.deepStrictEqual(
      nuestra(
        "comment on table nucleo.empresa is 'delete from control.olvido: solo un texto';",
        "select 'drop table x' as texto, cast('1' as int);",
        "insert into nucleo.t values ('a') on conflict do nothing;",
        "do $$ begin perform 'x'; end $$ language plpgsql;",
        `${CABECERA} as $$ select 'as' $$;`,
      ),
      "",
    );
  });

  it("BD-15: el lector no se vuelve más lento con muchos textos", () => {
    // Se mide cuánto crece el tiempo al cuadruplicar los textos, no cuánto tarda:
    // un límite en segundos falla en una máquina cargada. Lineal da cerca de 4
    // veces; uno cuadrático, cerca de 16. Se cuenta el tiempo de procesador de este
    // hilo, no el del reloj (esperar turno no es lentitud), los dos tamaños se miden
    // alternados y vale la mejor de siete, para que la carga de la máquina o un
    // tirón del recolector de basura no le toquen a uno solo.
    const con = (n: number) =>
      Array.from(
        { length: n },
        (_, k) => `comment on column nucleo.t.c${k} is 'Una columna que dice algo útil';`,
      ).join("\n");
    const chicoSql = con(10_000);
    const grandeSql = con(40_000);
    const milisegundos = (sql: string) => {
      const desde = process.threadCpuUsage();
      leerSql(sql);
      const { user, system } = process.threadCpuUsage(desde);
      return (user + system) / 1000;
    };
    leerSql(con(2_000)); // calienta
    let chico = Number.POSITIVE_INFINITY;
    let grande = Number.POSITIVE_INFINITY;
    for (let i = 0; i < 7; i++) {
      chico = Math.min(chico, milisegundos(chicoSql));
      grande = Math.min(grande, milisegundos(grandeSql));
    }
    assert.isBelow(grande, Math.max(chico, 5) * 10);
  });
});

// La misma revisión encontró que, en lo nuestro, el texto de un EXECUTE no lo
// leía nadie: execute 'drop table …' dentro de un do $$ … $$ pasaba sin aviso.
// Entre las marcas de proveedor ya se leía.
describe("BD-15: en lo nuestro, el SQL de un EXECUTE se lee como el resto", () => {
  it("BD-15: un EXECUTE con texto fijo no esconde un DROP, un DELETE ni un TRUNCATE", () => {
    assert.match(
      nuestra("do $$ begin execute 'drop table empleo.aviso'; end $$;"),
      /contiene DROP/,
    );
    assert.match(
      nuestra("do $$ begin execute format('drop table %I.%I', 'empleo', 'aviso'); end $$;"),
      /contiene DROP/,
    );
    assert.match(
      nuestra(
        "do $$ begin execute pg_catalog.format('delete from %I.%I', 'empleo', 'aviso'); end $$;",
      ),
      /contiene DELETE/,
    );
  });

  it("BD-15: a cualquier profundidad: un EXECUTE dentro de una función creada por un EXECUTE", () => {
    assert.match(
      nuestra(
        "do $$ begin execute 'create function nucleo.f() returns void language plpgsql set search_path = pg_catalog, pg_temp as $f$ begin execute ''truncate empleo.aviso''; end $f$'; end $$;",
      ),
      /contiene TRUNCATE/,
    );
  });

  it("BD-15: un CREATE OR REPLACE dentro de un EXECUTE pide su «-- reemplaza:»", () => {
    assert.match(
      nuestra(
        "do $$ begin execute 'create or replace function nucleo.f() returns int language sql as $f$ select 1 $f$'; end $$;",
      ),
      /CREATE OR REPLACE/,
    );
  });

  it("BD-15: un EXECUTE que arma su SQL en el momento es una falta", () => {
    assert.match(
      nuestra("do $$ declare v text := 'drop table empleo.aviso'; begin execute v; end $$;"),
      /arma su SQL en el momento/,
    );
    assert.match(
      nuestra("do $$ begin execute 'drop ' || 'table empleo.aviso'; end $$;"),
      /arma su SQL en el momento/,
    );
  });

  it("BD-15: una política en un EXECUTE vale solo dentro de nucleo.preparar_tabla", () => {
    assert.match(
      nuestra(
        "do $$ begin execute format('create policy p on %I.%I for all using (true)', 'nucleo', 'x'); end $$;",
      ),
      /una política fuera de nucleo.preparar_tabla/,
    );
  });

  it("BD-15: lo que no borra sigue pasando, y GRANT EXECUTE no es un EXECUTE", () => {
    assert.deepStrictEqual(
      nuestra(
        "do $$ begin execute pg_catalog.format('alter table %I.%I enable always trigger t', 'nucleo', 'x'); end $$;",
        "do $$ begin execute pg_catalog.format('comment on table nucleo.x is %L', 'una tabla'); end $$;",
        "grant execute on function nucleo.f() to coddvisor_app;",
        "revoke execute on function nucleo.f() from public;",
      ),
      "",
    );
  });

  // %s mete en el SQL lo que se le pase: eso no se puede leer. Solo vale donde
  // ya se confía: nucleo.preparar_tabla y lo unido a main.
  it("BD-15: %s en una migración nueva es una falta, en cualquiera de sus formas", () => {
    for (const plantilla of [
      "%s",
      "%1$s table nucleo.x",
      "%-5s",
      "%*s",
      "alter table %s add x int",
    ]) {
      assert.match(
        nuestra(`do $$ begin execute format('${plantilla}', 'drop'); end $$;`),
        /arma su SQL en el momento/,
        plantilla,
      );
    }
  });

  it("BD-15: %s vale dentro de nucleo.preparar_tabla, y su política también", () => {
    assert.deepStrictEqual(
      nuestra(
        "-- reemplaza: un ejemplo, para la prueba",
        "create or replace function nucleo.preparar_tabla(p_tabla regclass, p_clase text) returns void language plpgsql set search_path = pg_catalog, pg_temp as $$ begin execute pg_catalog.format('create policy p on %s for all using (%s)', p_tabla, 'true'); end $$;",
      ),
      "",
    );
  });

  it("BD-15: otra función con ese nombre no recibe la excepción", () => {
    assert.match(
      nuestra(
        "-- reemplaza: un ejemplo, para la prueba",
        "create or replace function nucleo.preparar_tabla(p int) returns void language plpgsql set search_path = pg_catalog, pg_temp as $$ begin execute format('create policy p on %I.%I for all using (true)', 'nucleo', 'x'); end $$;",
      ),
      /una política fuera de nucleo.preparar_tabla/,
    );
  });

  it("BD-15: lo ya unido a main conserva su %s: ya se revisó y no cambia", () => {
    const m = {
      nombre: "20261207120000_cimientos.sql",
      sql: "do $$ begin execute format('grant select on table %s to coddvisor_app', 'nucleo.x'); end $$;\n",
    };
    const candado = { [m.nombre]: huella(m.sql) };
    const faltas = revisarCandado({
      migraciones: [m],
      candado,
      candadoDeMain: candado,
      correcciones: [],
      textoDelArchivo: textoDelCandado(candado),
    });
    assert.deepStrictEqual(faltas, []);
  });
});
