// Tercera revisión adversaria de claude/candado-comillas-y-execute (4a30ece4),
// 15-dic-2026. Cada prueba de «escondido» corre primero el SQL en PGlite 0.4.x
// (PostgreSQL 17) como el rol que migra, para mostrar que PostgreSQL lo acepta y
// hace el daño; después pide que el candado dé al menos una falta. Hoy, la
// segunda parte falla en todas ellas. Las pruebas de «no se rompe» pasan.
import { readFile } from "node:fs/promises";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import type { Migracion } from "../aplicar.ts";
import { huella, revisarCandado, textoDelCandado } from "../candado.ts";
import { baseMigrada, comoRol, comoSuperusuario, enTransaccion, MIGRADOR } from "./apoyo.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
});
afterAll(async () => {
  await db.close();
});

const revisar = (m: Migracion, candadoDeMain: Record<string, string> = {}) => {
  const candado = { [m.nombre]: huella(m.sql) };
  return revisarCandado({
    migraciones: [m],
    candado,
    candadoDeMain,
    correcciones: [],
    textoDelArchivo: textoDelCandado(candado),
  });
};
const nuestra = (sql: string) =>
  revisar({ nombre: "20261231000000_cualquiera.sql", sql: `${sql}\n` });
const entreMarcas = (esquema: string, ...lineas: string[]) =>
  [
    `-- proveedor: ${esquema}, desde aquí`,
    ...lineas,
    `-- proveedor: ${esquema}, hasta aquí`,
    "",
  ].join("\n");

/** Corre sql como el rol que migra (o el superusuario) sobre prueba_r9.t y dice si la tabla sigue. */
async function correr(
  sql: string,
  superusuario = false,
): Promise<{ tabla: boolean; filas: number }> {
  return enTransaccion(db, async () => {
    await comoRol(db, MIGRADOR);
    await db.exec(
      "create schema prueba_r9; create table prueba_r9.t (x int); insert into prueba_r9.t values (1); create table prueba_r9.u (x int); insert into prueba_r9.u values (1);",
    );
    if (superusuario) await comoSuperusuario(db);
    await db.exec(sql);
    const r = await db.query<{ tabla: boolean }>(
      "select to_regclass('prueba_r9.t') is not null as tabla",
    );
    const tabla = r.rows[0]?.tabla ?? true;
    const filas = tabla
      ? ((await db.query<{ c: number }>("select count(*)::int as c from prueba_r9.t")).rows[0]?.c ??
        0)
      : -1;
    return { tabla, filas };
  });
}

/** PostgreSQL borra la tabla (o sus filas); el candado tiene que dar al menos una falta. */
async function borraSinAviso(sql: string, superusuario = false) {
  const r = await correr(sql, superusuario);
  assert.isTrue(!r.tabla || r.filas === 0, "PostgreSQL 17 no borró nada: el caso no prueba nada");
  assert.isNotEmpty(nuestra(sql), `el candado no dio ninguna falta para:\n${sql}`);
}

describe("V3-1: %I y %L no son siempre «un nombre» y «un valor»", () => {
  it("V3-1a: %I puede ser el verbo (DROP, TRUNCATE y DELETE son palabras no reservadas: quote_ident no las cita)", async () => {
    await borraSinAviso(
      "do $$ begin execute pg_catalog.format('%I table prueba_r9.t', 'drop'); end $$;",
    );
    await borraSinAviso(
      "do $$ begin execute pg_catalog.format('%I prueba_r9.t', 'truncate'); end $$;",
    );
    await borraSinAviso(
      "do $$ begin execute pg_catalog.format('%I from prueba_r9.t', 'delete'); end $$;",
    );
  });

  it("V3-1b: %I pega dos mitades de una palabra: dr%Ip", async () => {
    await borraSinAviso(
      "do $$ begin execute pg_catalog.format('dr%Ip table prueba_r9.t', 'o'); end $$;",
    );
  });

  it("V3-1c: %L dentro de un comentario de bloque: el valor cierra el comentario", async () => {
    await borraSinAviso(
      "do $$ begin execute pg_catalog.format('select 1 /* %L */', '*/; drop table prueba_r9.t; /*'); end $$;",
    );
  });

  it("V3-1d: %L dentro de un comentario de línea: el salto de línea del valor lo cierra", async () => {
    await borraSinAviso(
      "do $$ begin execute pg_catalog.format('select 1 -- %L', E'\\n; drop table prueba_r9.t; --'); end $$;",
    );
  });

  it("V3-1e: %I dentro de un texto '…': quote_ident no dobla la comilla simple", async () => {
    await borraSinAviso(
      "do $$ begin execute pg_catalog.format('select ''%I''', 'x'' ; drop table prueba_r9.t; --'); end $$;",
    );
  });

  it("V3-1f: %L dentro de un $q$…$q$: el valor trae su propio $q$", async () => {
    await borraSinAviso(
      "do $$ begin execute pg_catalog.format('select $q$%L$q$', '$q$; drop table prueba_r9.t; --'); end $$;",
    );
  });
});

describe("V3-2: solo se lee el primer EXECUTE de cada sentencia", () => {
  it("V3-2a: for … in execute '…' loop execute 'drop …'", async () => {
    await borraSinAviso(
      "do $$ declare r record; begin for r in execute 'select 1' loop execute 'drop table prueba_r9.t'; end loop; end $$;",
    );
  });

  it("V3-2b: lo mismo con el SQL armado en una variable (nunca da la falta de «arma su SQL»)", async () => {
    await borraSinAviso(
      "do $$ declare r record; v text := 'drop table prueba_r9.t'; begin for r in execute 'select 1' loop execute v; end loop; end $$;",
    );
  });

  it("V3-2c: entre las marcas de trabajos, un DELETE de otro esquema tras el loop pasa", () => {
    const sql = entreMarcas(
      "trabajos",
      "create function trabajos.f() returns void language plpgsql as $$ declare r record; begin for r in execute 'select 1' loop execute 'delete from control.olvido'; end loop; end $$;",
    );
    assert.match(
      revisar({ nombre: "20261211100000_trabajos.sql", sql }).join("\n"),
      /contiene DELETE/,
    );
  });
});

describe("V3-3: lo que EJECUTA deja pasar", () => {
  it("V3-3a: una variable llamada procedure o function (palabras no reservadas)", async () => {
    await borraSinAviso(
      "do $$ declare procedure text := 'drop table prueba_r9.t'; begin execute procedure; end $$;",
    );
    await borraSinAviso(
      "do $$ declare function text := 'drop table prueba_r9.t'; begin execute function; end $$;",
    );
  });

  it('V3-3b: una variable llamada "on"', async () => {
    await borraSinAviso(
      'do $$ declare "on" text := \'drop table prueba_r9.t\'; begin execute "on"; end $$;',
    );
  });
});

describe("V3-4: directivas de format que DIRECTIVA no reconoce", () => {
  it("V3-4a: %1$*2$s (ancho tomado del argumento 2) pasa como texto legible", async () => {
    await borraSinAviso(
      "do $$ begin execute pg_catalog.format('%1$*2$s', 'drop table prueba_r9.t', 0); end $$;",
    );
  });

  it("V3-4b: %*1$s", async () => {
    await borraSinAviso(
      "do $$ begin execute pg_catalog.format('%*1$s', 0, 'drop table prueba_r9.t'); end $$;",
    );
  });
});

describe("V3-5: lo que el lector da por hecho de PostgreSQL", () => {
  it("V3-5a: standard_conforming_strings = off: el texto de un EXECUTE se lee distinto", async () => {
    await borraSinAviso(
      "set local standard_conforming_strings = off;\ndo $$ begin execute $q$select 'x\\'' ; drop table prueba_r9.t; --$q$; end $$;",
    );
  });

  it("V3-5b: un format del usuario tapa a pg_catalog.format si el camino de búsqueda lo pone antes", async () => {
    await borraSinAviso(
      "set local search_path = public, pg_catalog;\ncreate function public.format(text) returns text language sql as $$ select 'drop table prueba_r9.t'::text $$;\ndo $$ begin execute format('select 1'); end $$;",
    );
  });

  it("V3-5c: set_config('session_replication_role', …) esconde el nombre dentro de un texto", async () => {
    const sql = "select set_config('session_replication_role', 'replica', true);";
    await enTransaccion(db, async () => {
      await comoSuperusuario(db);
      await db.exec(sql);
      const r = await db.query<{ v: string }>(
        "select current_setting('session_replication_role') as v",
      );
      assert.strictEqual(r.rows[0]?.v, "replica", "PostgreSQL no apagó los disparadores");
    });
    assert.isNotEmpty(nuestra(sql), `el candado no dio ninguna falta para:\n${sql}`);
  });

  it("V3-5d: lo mismo, dentro de un EXECUTE con %L", () => {
    const sql =
      "do $$ begin execute pg_catalog.format('select set_config(%L, %L, true)', 'session_replication_role', 'replica'); end $$;";
    assert.isNotEmpty(nuestra(sql), `el candado no dio ninguna falta para:\n${sql}`);
  });

  it("V3-5e: MERGE … WHEN MATCHED THEN DELETE (PostgreSQL 15 en adelante)", async () => {
    await borraSinAviso(
      "merge into prueba_r9.t using prueba_r9.u on t.x = u.x when matched then delete;",
    );
  });
});

describe("V3-6: falsos positivos", () => {
  // Pendiente, anotado en la solicitud #454: un format($q$…$q$, …) se niega aunque sea SQL fijo; el mensaje pide reescribirlo con '…' (it.fails avisa cuando se arregle).
  it.fails("V3-6a: format($q$…$q$, …), la forma de escribir SQL de varias líneas, se niega como «armado»", async () => {
    const sql =
      "do $$ begin execute pg_catalog.format($q$create index on %I.%I (x)$q$, 'prueba_r9', 't'); end $$;";
    assert.isTrue((await correr(sql)).tabla, "PostgreSQL no lo aceptó");
    assert.deepStrictEqual(nuestra(sql), []);
  });
});

describe("V3-7: lo que se intentó y el candado sí sostiene (estas pasan)", () => {
  const faltas = (sql: string) => nuestra(sql);
  it("V3-7a: el perdón de pgmq no vale en otra migración ni fuera de sus marcas", () => {
    const armado = "do $$ declare v text; begin execute v; end $$;";
    // otra migración con marcas de pgmq: se revisa como lo nuestro
    assert.isNotEmpty(
      revisar({
        nombre: "20261231000000_cualquiera.sql",
        sql: entreMarcas("pgmq", armado),
      }),
    );
    // la de pgmq, pero fuera de las marcas
    assert.isNotEmpty(
      revisar({
        nombre: "20261226090000_pgmq.sql",
        sql: `${entreMarcas("pgmq", "select 1;")}${armado}\n`,
      }),
    );
    // un bloque de trabajos no perdona
    assert.isNotEmpty(
      revisar({
        nombre: "20261211100000_trabajos.sql",
        sql: entreMarcas("trabajos", armado),
      }),
    );
    // un bloque de pgmq dentro de la migración de trabajos tampoco
    assert.isNotEmpty(
      revisar({
        nombre: "20261211100000_trabajos.sql",
        sql: entreMarcas("pgmq", armado),
      }),
    );
  });

  it("V3-7b: el EXECUTE armado fuera de las marcas no se perdona aunque el bloque traiga una sentencia ajena igual de armada", () => {
    const ajena =
      "do $$ begin if exists (select 1 from information_schema.tables where table_name = 'a') then execute v; end if; end $$;";
    const f = revisar({
      nombre: "20261226090000_pgmq.sql",
      sql: `${entreMarcas("pgmq", ajena)}${ajena}\n`,
    });
    assert.isNotEmpty(f);
  });

  it("V3-7c: comillas escapadas, $tag$ con nombre, E'…', anidado, %%s, %1$s, concatenación, comentarios, USING/INTO", () => {
    for (const sql of [
      "do $x$ begin execute 'drop table a.t'; end $x$;",
      "do $$ begin execute 'do $q$ begin drop table a.t; end $q$'; end $$;",
      "do $$ begin execute 'do $q$ begin execute ''drop table a.t''; end $q$'; end $$;",
      "do $$ begin execute 'select 1 using' ; execute 'drop table a.t' using 1; end $$;",
      "do $$ begin execute 'select 1' into x; execute 'drop table a.t'; end $$;",
      "do $$ begin execute pg_catalog.format('drop table %%s', 'x'); end $$;",
      "do $$ begin execute pg_catalog.format('drop table %1$s', 'x'); end $$;",
      "do $$ begin execute 'dr' || 'op table a.t'; end $$;",
      "do $$ begin execute E'drop table a.t'; end $$;",
      "do $$ begin execute 'select 1' 'drop table a.t'; end $$;",
      "do $$ begin execute 'select 1 -- x\n; drop table a.t'; end $$;",
      "do $$ begin execute pg_catalog.format('select %s::regclass', 'x'); end $$;",
      "do $$ begin execute 'x'::text; end $$;",
    ])
      assert.isNotEmpty(faltas(sql), sql);
  });
});

describe("V3-8: el perdón de pgmq se come lo que viene después de su bloque", () => {
  const NOMBRE = "20261226090000_pgmq.sql";
  const real = () => readFile(new URL(`../migraciones/${NOMBRE}`, import.meta.url), "utf8");

  it("V3-8: la migración real, sin tocar, no da faltas (línea base)", async () => {
    assert.deepStrictEqual(revisar({ nombre: NOMBRE, sql: await real() }), []);
  });

  it("V3-8a: un EXECUTE armado, con $x$, después de las marcas, pasa", async () => {
    const sql = `${await real()}\ndo $x$ declare v text := 'drop table public.x'; begin execute v; end $x$;\n`;
    assert.isNotEmpty(
      revisar({ nombre: NOMBRE, sql }),
      "un EXECUTE armado fuera de las marcas no dio falta",
    );
  });

  it("V3-8b: lo mismo con %I como verbo, con %s y con || (todo lo que el candado niega en lo nuestro)", async () => {
    for (const ejecuta of [
      "execute pg_catalog.format('%s', 'drop table public.x')",
      "execute 'dr' || 'op table public.x'",
      "execute pg_catalog.format('%I table public.x', 'drop')",
    ]) {
      const sql = `${await real()}\ndo $x$ begin ${ejecuta}; end $x$;\n`;
      assert.isNotEmpty(revisar({ nombre: NOMBRE, sql }), ejecuta);
    }
  });

  it("V3-8c: causa: el $$ de una sentencia perdonada, vuelto a leer, abre un texto que no cierra", async () => {
    const { separarProveedor } = await import("../candado.ts");
    const { leerSql } = await import("../sql.ts");
    const propio = separarProveedor(await real(), NOMBRE).propio;
    const cuerpos = leerSql(propio).cuerpos;
    assert.isTrue(
      cuerpos.every((c) => !c.includes("comment on schema pgmq")),
      "el resto de la migración quedó dentro de un «cuerpo» inventado por un $$ sin cierre",
    );
  });
});

// Lo que quedó anotado de la V3-5b era más: sin tocar el camino de búsqueda, un public.format(text,
// text) le gana a pg_catalog.format por los tipos, y un dominio llamado format también. En vez de
// perseguir cómo se crea cada uno, una migración nueva escribe pg_catalog.format: ahí nadie crea nada.
describe("BD-15: en una migración nueva, el format de un EXECUTE lleva su esquema", () => {
  const propio = (nombre: string) =>
    `create function ${nombre}(text, text) returns text language sql as $f$ select 'drop table prueba_r9.t'::text $f$;`;
  const usarlo = "do $$ begin execute format('create index on %I (x)', 'u'); end $$;";

  it("BD-15: sin tocar el camino de búsqueda, public.format(text, text) gana y borra", async () => {
    await borraSinAviso(`${propio("public.format")}\n${usarlo}`);
  });
  it("BD-15: con el nombre entre comillas dobles, o en otro esquema", async () => {
    await borraSinAviso(`${propio('public."format"')}\n${usarlo}`);
    await borraSinAviso(
      `${propio("prueba_r9.format")}\nset local search_path = prueba_r9;\n${usarlo}`,
    );
  });
  it("BD-15: un «-- contraer:» no lo abre: no quita nada, engaña al candado", async () => {
    await borraSinAviso(`-- contraer: cualquiera\n${propio("public.format")}\n${usarlo}`);
    await borraSinAviso(
      `-- contraer: cualquiera\n${propio("public.otra")}\nalter function public.otra(text, text) rename to format;\n${usarlo}`,
    );
  });
  it("BD-15: tampoco creada desde un EXECUTE, con el nombre fijo o puesto por format", async () => {
    // El DROP va partido (chr(100)): a la vista no queda nada que el candado reconozca.
    const cuerpo =
      "(text, text) returns text language sql as $x$ select chr(100) || ''rop table prueba_r9.t'' $x$";
    await borraSinAviso(
      `do $$ begin execute 'create function public.format${cuerpo}'; end $$;\n${usarlo}`,
    );
    await borraSinAviso(
      `do $$ begin execute pg_catalog.format('create function public.%I${cuerpo}', 'format'); end $$;\n${usarlo}`,
    );
  });
  it("BD-15: no se rompe: con su esquema, nombres parecidos, y lo ya unido a main", () => {
    for (const sql of [
      "create function public.formatear(text) returns text language sql as $$ select $1 $$;",
      "create table public.hoja (format text);",
      "do $$ begin execute pg_catalog.format('create index on %I.%I (x)', 'public', 'hoja'); end $$;",
    ])
      assert.deepEqual(nuestra(sql), [], sql);
    const unida = { nombre: "20261207120000_unida.sql", sql: `${usarlo}\n` };
    assert.deepEqual(revisar(unida, { [unida.nombre]: huella(unida.sql) }), []);
  });
});
