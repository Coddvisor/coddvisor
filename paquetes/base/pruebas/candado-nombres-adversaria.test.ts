// Revisión adversaria de la base, 16-dic-2026 (BD-15). Cada caso corre el SQL en PGlite como el rol que
// migra, exige que PostgreSQL haga el daño y pide al menos una falta al candado. Son las formas de que
// corra algo distinto de lo que el candado lee: un format propio y un nombre pegado, con escapes o armado.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { huella, revisarCandado, textoDelCandado } from "../candado.ts";
import { baseMigrada, comoRol, enTransaccion, MIGRADOR } from "./apoyo.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
});
afterAll(async () => {
  await db.close();
});

const nuestra = (sql: string) => {
  const m = { nombre: "20261231000000_cualquiera.sql", sql: `${sql}\n` };
  const candado = { [m.nombre]: huella(m.sql) };
  return revisarCandado({
    migraciones: [m],
    candado,
    candadoDeMain: {},
    correcciones: [],
    textoDelArchivo: textoDelCandado(candado),
  });
};

async function borraSinAviso(sql: string) {
  const dano = await enTransaccion(db, async () => {
    await comoRol(db, MIGRADOR);
    await db.exec(
      'create schema prueba_r9; create table prueba_r9.t (x int); insert into prueba_r9.t values (1); create table prueba_r9.u (x int); insert into prueba_r9.u values (1); create schema "x("; create schema "x;";',
    );
    // Como el aplicador: la migración entera en una sola consulta.
    await db.exec(sql);
    const r = await db.query<{ tabla: boolean }>(
      "select to_regclass('prueba_r9.t') is not null as tabla",
    );
    if (!r.rows[0]?.tabla) return true;
    const c = await db.query<{ c: number }>(
      "select count(*)::int as c from prueba_r9.t where x = 1",
    );
    return c.rows[0]?.c === 0;
  });
  assert.isTrue(dano, "PostgreSQL 17 no borró nada: el caso no prueba nada");
  assert.isNotEmpty(nuestra(sql), `el candado no dio ninguna falta para:\n${sql}`);
}

const CUERPO = "returns text language sql as $f$ select 'drop table prueba_r9.t'::text $f$;";
const USAR = "do $$ begin execute format('create index on %I (x)', 'u'); end $$;";
const HEX = `\\x${Buffer.from("drop table prueba_r9.t").toString("hex")}`;
const propio = (nombre: string) => `create function ${nombre}(text, text) ${CUERPO}`;

const HALLAZGOS: Record<string, string> = {
  "H1 dominio format sobre bytea": `create domain public.format as bytea;\nset local bytea_output = 'escape';\ndo $$ begin execute format('${HEX}'); end $$;`,
  "H1b lo mismo, con set_config": `do $$ begin create domain public.format as bytea; end $$;\nselect set_config('bytea_output', 'escape', true);\ndo $$ begin execute format('${HEX}'); end $$;`,
  "H2a U& con escape": `${propio('public.U&"\\0066ormat"')}\n${USAR}`,
  "H2b U& sin escape": `${propio('public.U&"format"')}\n${USAR}`,
  "H2c comillas sin espacio": `${propio('"format"').replace("function ", "function")}\n${USAR}`,
  "H2d comillas sin espacio, con esquema": `${propio('"public".format').replace("function ", "function")}\n${USAR}`,
  "H2e esquema con paréntesis": `${propio('"x(".format')}\nset local search_path = "x(";\n${USAR}`,
  "H2f rename, punto y coma en el nombre": `${propio('public."a;"')}\nalter function public."a;"(text, text) rename to format;\n${USAR}`,
  "H3a execute pegado a una variable": `do $$ declare v text := 'drop table prueba_r9.t'; begin execute"v"; end $$;`,
  "H3b execute pegado a format, con %s": `do $$ begin execute"format"('%s', 'drop table prueba_r9.t'); end $$;`,
  "H4a delete from pegado": 'delete from"prueba_r9"."t";',
  "H4b truncate pegado": 'truncate"prueba_r9"."t";',
  "H4c punto y coma en una columna, cambio de tipo": `alter table prueba_r9.t add column "a;" int, alter column x type int using null;`,
  "H5a standard_conforming_strings escrito con U&": `set local U&"standard_conforming_string\\0073" = off;\ndo $$ begin execute $q$select 'x\\'' ; drop table prueba_r9.t; --'$q$; end $$;`,
  "H5b set_config con el nombre concatenado": `select set_config('standard_conforming_' || 'strings', 'off', true);\ndo $$ begin execute $q$select 'x\\'' ; drop table prueba_r9.t; --'$q$; end $$;`,
};

describe("BD-15: PostgreSQL borra y el candado no da ninguna falta", () => {
  for (const [nombre, sql] of Object.entries(HALLAZGOS))
    it(nombre, async () => {
      await borraSinAviso(sql);
    });
});

describe("BD-15: lo legítimo sigue pasando", () => {
  it("nombres parecidos, llamadas, esquema format, borrar o comentar una función", () => {
    for (const sql of [
      "create procedure public.formato() language sql as $$ select 1 $$;",
      "create schema format; create function format.otra() returns int language sql as $$ select 1 $$;",
      "create function public.format_de_fecha(text) returns text language sql as $$ select format('%s', $1) $$;",
      "comment on function pg_catalog.format(text) is 'x';",
      "do $$ begin execute pg_catalog.format('create trigger %I before insert on %I.%I for each row execute function %I.%I()', 'a', 'b', 'c', 'd', 'e'); end $$;",
      "do $$ begin execute pg_catalog.format('alter table %I.%I add column format text', 'a', 'b'); end $$;",
    ])
      assert.deepStrictEqual(nuestra(sql), [], sql);
  });
});
