// Revisión adversaria de 48a811be (cuerpos entre comillas) y cea61c7c (el SQL
// de un EXECUTE), del 14-dic-2026. Cada prueba corre primero el SQL en
// PGlite 0.4.x (PostgreSQL 17), como el rol que migra, para mostrar que
// PostgreSQL lo acepta y hace el daño; después pide que el candado dé una
// falta. Hoy, la segunda parte falla en todas.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import type { Migracion } from "../aplicar.ts";
import { huella, revisarCandado, textoDelCandado } from "../candado.ts";
import { baseMigrada, comoRol, enTransaccion, MIGRADOR } from "./apoyo.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
});
afterAll(async () => {
  await db.close();
});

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
const nuestra = (sql: string) =>
  revisar({ nombre: "20261231000000_cualquiera.sql", sql: `${sql}\n` });

/** Corre sql como el rol que migra, sobre una tabla de prueba, y dice si la tabla sigue y cuántas políticas tiene. */
async function correr(sql: string): Promise<{ tabla: boolean; politicas: number }> {
  return enTransaccion(db, async () => {
    await comoRol(db, MIGRADOR);
    await db.exec("create schema prueba_r9; create table prueba_r9.t (x int);");
    await db.exec(sql);
    const r = await db.query<{ tabla: boolean; politicas: number }>(
      `select to_regclass('prueba_r9.t') is not null as tabla,
              (select count(*)::int from pg_policy p join pg_class c on c.oid = p.polrelid
                 join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'prueba_r9') as politicas`,
    );
    return r.rows[0] ?? { tabla: true, politicas: 0 };
  });
}

/** PostgreSQL borra la tabla; el candado tiene que dar al menos una falta. */
async function borraSinAviso(sql: string) {
  assert.isFalse(
    (await correr(sql)).tabla,
    "PostgreSQL 17 no borró la tabla: el caso no prueba nada",
  );
  assert.isNotEmpty(nuestra(sql), `el candado no dio ninguna falta para:\n${sql}`);
}

/** PostgreSQL crea la política; el candado tiene que dar al menos una falta. */
async function politicaSinAviso(sql: string) {
  assert.strictEqual((await correr(sql)).politicas, 1, "PostgreSQL 17 no creó la política");
  assert.isNotEmpty(nuestra(sql), `el candado no dio ninguna falta para:\n${sql}`);
}

describe("BD-15 (48a811be): un cuerpo entre comillas que el lector no marca", () => {
  it("BD-15: «as» pegado al texto, sin espacio: as'…'", async () => {
    await borraSinAviso(
      "create function prueba_r9.f() returns void language sql set search_path = pg_catalog, pg_temp as'drop table prueba_r9.t';\nselect prueba_r9.f();",
    );
  });

  it("BD-15: «do» pegado al texto, sin espacio: do'…'", async () => {
    await borraSinAviso("do'begin drop table prueba_r9.t; end';");
  });

  it("BD-15: un cuerpo entre comillas dentro del texto de un EXECUTE", async () => {
    await borraSinAviso(
      "do $$ begin execute 'create function prueba_r9.g() returns void language sql set search_path = pg_catalog, pg_temp as ''drop table prueba_r9.t'''; end $$;\nselect prueba_r9.g();",
    );
  });

  it("BD-15: un DO cuyo cuerpo entra por %L de format", async () => {
    await borraSinAviso(
      "do $$ begin execute pg_catalog.format('do %L', 'begin drop table prueba_r9.t; end'); end $$;",
    );
  });
});

describe("BD-15 (cea61c7c): un EXECUTE que borra sin dar falta", () => {
  it("BD-15: %s con el SQL en una variable", async () => {
    await borraSinAviso(
      "do $$ declare v text := 'drop table prueba_r9.t'; begin execute pg_catalog.format('%s', v); end $$;",
    );
  });

  it("BD-15: %s con una cláusula entera como texto fijo", async () => {
    await borraSinAviso(
      "do $$ begin execute pg_catalog.format('%s table prueba_r9.t', 'drop'); end $$;",
    );
  });

  it("BD-15: %1$s, que el reemplazo de %s no toca", async () => {
    await borraSinAviso(
      "do $$ begin execute pg_catalog.format('%1$s table prueba_r9.t', 'drop'); end $$;",
    );
  });

  it("BD-15: execute pegado a un paréntesis", async () => {
    await borraSinAviso("do $$ begin execute('drop table prueba_r9.t'); end $$;");
  });

  it("BD-15: el primer argumento de format partido con || o con un salto de línea", async () => {
    await borraSinAviso(
      "do $$ begin execute pg_catalog.format('' || 'drop table prueba_r9.t'); end $$;",
    );
    await borraSinAviso(
      "do $$ begin execute pg_catalog.format(''\n'drop table prueba_r9.t'); end $$;",
    );
  });

  it("BD-15: E'…' y U&'…' con escapes, solos o en format", async () => {
    await borraSinAviso("do $$ begin execute E'\\x64rop table prueba_r9.t'; end $$;");
    await borraSinAviso("do $$ begin execute U&'\\0064rop table prueba_r9.t'; end $$;");
    await borraSinAviso(
      "do $$ begin execute pg_catalog.format(E'\\x64rop table %I.%I', 'prueba_r9', 't'); end $$;",
    );
  });

  it("BD-15: un texto en un comentario entre execute y su SQL", async () => {
    await borraSinAviso("do $$ begin execute /* 'select 1' */ 'drop table prueba_r9.t'; end $$;");
    await borraSinAviso("do $$ begin execute -- 'select 1'\n'drop table prueba_r9.t'; end $$;");
  });
});

describe("BD-15 (cea61c7c): una política fuera de nucleo.preparar_tabla", () => {
  it("BD-15: un identificador con ; corre las sentencias, y un DO pasa por preparar_tabla", async () => {
    await politicaSinAviso(
      "select 1 as \"x; create function nucleo.preparar_tabla\";\ndo $$ begin execute 'create policy p on prueba_r9.t for all to public using (true)'; end $$;",
    );
  });

  it("BD-15: otra firma de nucleo.preparar_tabla, sin «-- reemplaza:», y llamarla", async () => {
    await politicaSinAviso(
      "create function nucleo.preparar_tabla(p int) returns void language plpgsql set search_path = pg_catalog, pg_temp as $$ begin execute 'create policy p on prueba_r9.t for all to public using (true)'; end $$;\nselect nucleo.preparar_tabla(1);",
    );
  });

  it("BD-15: «create» por %s", async () => {
    await politicaSinAviso(
      "do $$ begin execute pg_catalog.format('%s policy p on prueba_r9.t for all to public using (true)', 'create'); end $$;",
    );
  });
});

describe("BD-15: entre las marcas de proveedor, %1$s no es %s", () => {
  it("BD-15: format('%1$s', …) en el bloque de trabajos pasa como texto fijo", () => {
    const sql = [
      "-- proveedor: trabajos, desde aquí",
      "create function trabajos.f() returns void language plpgsql as $$ begin execute pg_catalog.format('%1$s', 'delete from control.olvido'); end $$;",
      "-- proveedor: trabajos, hasta aquí",
      "",
    ].join("\n");
    assert.isNotEmpty(revisar({ nombre: "20261211100000_trabajos.sql", sql }));
  });

  it("BD-15: en el bloque de trabajos, un comentario, E'…' o execute( esconden un DELETE de otro esquema", () => {
    for (const ejecuta of [
      "execute /* 'select 1' */ 'delete from control.olvido'",
      "execute E'\\x64elete from control.olvido'",
      "execute('delete from control.olvido')",
    ]) {
      const sql = [
        "-- proveedor: trabajos, desde aquí",
        `create function trabajos.f() returns void language plpgsql as $$ begin ${ejecuta}; end $$;`,
        "-- proveedor: trabajos, hasta aquí",
        "",
      ].join("\n");
      assert.isNotEmpty(revisar({ nombre: "20261211100000_trabajos.sql", sql }), ejecuta);
    }
  });
});

describe("BD-15 (cea61c7c): falsos positivos, SQL fijo que el candado no deja pasar", () => {
  it("BD-15: un EXECUTE con su texto entre $q$ o un FOR … IN EXECUTE", async () => {
    const sql = [
      "do $$ begin execute $q$create index on prueba_r9.t (x)$q$; end $$;",
      "do $$ declare r record; begin for r in execute 'select 1' loop null; end loop; end $$;",
    ].join("\n");
    assert.isTrue((await correr(sql)).tabla);
    assert.deepStrictEqual(nuestra(sql), []);
  });
});
