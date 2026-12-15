// R9, T11 (RNF-PRO-05): el bloque de pgmq es, tal cual, el SQL de pgmq 1.5.1
// que trae la imagen de la base real, salvo sus permisos a pg_monitor (plan de
// R9, decisión 4, cambio del 14-dic-2026). Por eso el candado no revisa el
// cuerpo de sus funciones: esta prueba fija ese texto por su huella.
//
// El original es /nix/store/x3w2pbkm8qs7639pjp5f0q8cbf73338v-pgmq/share/postgresql/extension/pgmq--1.5.1.sql
// de la imagen ghcr.io/supabase/postgres:17.12.0.005@sha256:df59ef0172dec80053ea186542ba12c8719bb5ca38abbecffd6b7cd6b4075994,
// la misma de aplicaciones/servidor/pruebas/carreras/supabase.ts. Subir de
// versión es una migración nueva, con su huella nueva aquí.
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { leerEsquemaDeProveedor, OBJETOS_DE_PROVEEDOR } from "../verificador.ts";
import { baseMigrada } from "./apoyo.ts";

const MIGRACION = new URL("../migraciones/20261226090000_pgmq.sql", import.meta.url);
/** La huella (sha256) del archivo original de la imagen. */
const HUELLA_DEL_ORIGINAL = "65b9302faa660539584769a572b57f2df76ccf1b3a2153c37cefc57b8db633e9";
/** Lo único que no entra al bloque: los permisos a pg_monitor, con su comentario. */
const LO_QUE_SE_QUITA = [
  "-- Grant permission to pg_monitor to all tables and sequences",
  "GRANT USAGE ON SCHEMA pgmq TO pg_monitor;",
  "GRANT SELECT ON ALL TABLES IN SCHEMA pgmq TO pg_monitor;",
  "GRANT SELECT ON ALL SEQUENCES IN SCHEMA pgmq TO pg_monitor;",
  "ALTER DEFAULT PRIVILEGES IN SCHEMA pgmq GRANT SELECT ON TABLES TO pg_monitor;",
  "ALTER DEFAULT PRIVILEGES IN SCHEMA pgmq GRANT SELECT ON SEQUENCES TO pg_monitor;",
  "",
  "",
].join("\n");
/** Dónde estaba: justo después de la tabla pgmq.meta. */
const DESPUES_DE = "    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL\n);\n\n";

async function bloque(): Promise<string> {
  const sql = await readFile(MIGRACION, "utf8");
  const desde = "-- proveedor: pgmq, desde aquí\n";
  const hasta = "-- proveedor: pgmq, hasta aquí\n";
  const i = sql.indexOf(desde);
  const j = sql.indexOf(hasta);
  assert.isAbove(i, -1, "la migración no tiene la marca de inicio del bloque de pgmq");
  assert.isAbove(j, i, "la migración no tiene la marca de fin del bloque de pgmq");
  assert.strictEqual(sql.indexOf(desde, i + 1), -1, "la migración tiene más de un bloque de pgmq");
  return sql.slice(i + desde.length, j);
}

describe("RNF-PRO-05: el bloque de pgmq es el SQL de su versión", () => {
  it("RNF-PRO-05: con los permisos a pg_monitor de vuelta en su lugar, tiene la huella del original", async () => {
    const b = await bloque();
    assert.strictEqual(
      b.split(DESPUES_DE).length,
      2,
      "no se encuentra, una sola vez, dónde iban los permisos",
    );
    const original = b.replace(DESPUES_DE, `${DESPUES_DE}${LO_QUE_SE_QUITA}`);
    assert.strictEqual(createHash("sha256").update(original).digest("hex"), HUELLA_DEL_ORIGINAL);
  });

  it("RNF-PRO-05: el bloque no da nada a pg_monitor", async () => {
    assert.notMatch(await bloque(), /pg_monitor/i);
  });
});

describe("RNF-PRO-05: pgmq queda solo para su dueño", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await baseMigrada();
  });
  afterAll(async () => {
    await db.close();
  });

  it("RNF-PRO-05: la cola trabajos existe, con su tabla y su archivo", async () => {
    const r = await db.query<{ tabla: string }>(
      "select c.relname as tabla from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid = c.relnamespace where n.nspname = 'pgmq' and c.relkind in ('r', 'p') order by 1",
    );
    assert.deepEqual(
      r.rows.map((f) => f.tabla),
      ["a_trabajos", "meta", "q_trabajos"],
    );
  });

  it("RNF-PRO-05: ni PUBLIC, ni la aplicación, ni pg_monitor tocan pgmq", async () => {
    for (const rol of ["public", "coddvisor_app", "pg_monitor"]) {
      const r = await db.query<{ esquema: boolean; tablas: number; funciones: number }>(
        `select
           has_schema_privilege($1, 'pgmq', 'usage') as esquema,
           (select count(*)::int from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid = c.relnamespace
             where n.nspname = 'pgmq' and c.relkind in ('r', 'p', 'S')
               and has_table_privilege($1, c.oid, 'select, insert, update, delete')) as tablas,
           (select count(*)::int from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid = p.pronamespace
             where n.nspname = 'pgmq' and has_function_privilege($1, p.oid, 'execute')) as funciones`,
        [rol],
      );
      assert.deepEqual(r.rows[0], { esquema: false, tablas: 0, funciones: 0 }, rol);
    }
  });

  // Cambio del 14-dic-2026 (T12): como con pg-boss, el rol de los trabajos usa
  // su esquema de proveedor, pero solo en lo que usan las funciones cola.*: su
  // cola entera y, del archivo de los abandonados, leer y anotar. La lista de
  // las colas (meta) y lo ya archivado no los cambia (revisión de la base).
  it("RNF-PRO-05: el rol de los trabajos usa la cola trabajos, y no reescribe meta ni el archivo", async () => {
    const r = await db.query<Record<string, boolean>>(
      `select
         has_schema_privilege('coddvisor_trabajos', 'pgmq', 'usage') as esquema,
         has_table_privilege('coddvisor_trabajos', 'pgmq.q_trabajos', 'select, insert, update, delete') as cola,
         has_table_privilege('coddvisor_trabajos', 'pgmq.a_trabajos', 'select') as archivo_leer,
         has_table_privilege('coddvisor_trabajos', 'pgmq.a_trabajos', 'insert') as archivo_anotar,
         has_table_privilege('coddvisor_trabajos', 'pgmq.a_trabajos', 'update, delete, truncate') as archivo_cambiar,
         has_table_privilege('coddvisor_trabajos', 'pgmq.meta', 'insert, update, delete, truncate') as meta_cambiar`,
    );
    assert.deepEqual(r.rows[0], {
      esquema: true,
      cola: true,
      archivo_leer: true,
      archivo_anotar: true,
      archivo_cambiar: false,
      meta_cambiar: false,
    });
  });

  // Lo que hacía trabajos-sql.test.ts para pg-boss (borrada con él en T18):
  // la lista del verificador es justo lo que pgmq crea, ni más ni menos.
  it("RNF-PRO-05: lo que pgmq deja en la base es justo la lista del verificador", async () => {
    const consultar = async <T>(q: string) => (await db.query<T>(q)).rows;
    const hay = await leerEsquemaDeProveedor(consultar, "pgmq");
    const lista = OBJETOS_DE_PROVEEDOR.pgmq;
    assert.isNotEmpty(hay.relaciones);
    assert.deepStrictEqual(hay.relaciones, [...(lista?.relaciones ?? [])].sort());
    assert.deepStrictEqual(hay.funciones, [...(lista?.funciones ?? [])].sort());
    assert.deepStrictEqual(hay.disparadores, [...(lista?.disparadores ?? [])].sort());
  });
});
