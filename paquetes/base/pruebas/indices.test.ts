// RNF-SEG-01 (BD-11): toda relación entre datos de un cliente tiene su índice
// completo, y todo índice de una tabla de un cliente empieza por tenant_id.
// Las excepciones van en una lista cerrada, con su porqué (revisión adversaria
// de R1).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada } from "./apoyo.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
});
afterAll(async () => {
  await db.close();
});

const DE_UN_CLIENTE = "('negocio', 'libro', 'custodia')";

/**
 * Índices que no empiezan por tenant_id, a propósito:
 * - identidad.membresia_cuenta: una cuenta lista sus negocios, que son de
 *   varios clientes; la búsqueda va por cuenta, no por negocio.
 */
const SIN_TENANT_ID = [
  "identidad.membresia_cuenta",
  // Un RUC, un negocio (R10, decisión 10): compara entre negocios a propósito.
  "nucleo.empresa_un_negocio_por_identificador",
];

describe("RNF-SEG-01: índices de las tablas de un cliente (BD-11)", () => {
  it("RNF-SEG-01: toda clave foránea entre datos de un cliente tiene un índice que empieza por sus columnas", async () => {
    const faltas = (
      await db.query<{ falta: string }>(`
        select n.nspname || '.' || c.relname || ' ' || k.conname as falta
        from pg_constraint k
        join pg_class c on c.oid = k.conrelid join pg_namespace n on n.oid = c.relnamespace
        join pg_class fc on fc.oid = k.confrelid join pg_namespace fn on fn.oid = fc.relnamespace
        join nucleo.tabla_registrada t on t.esquema = n.nspname and t.tabla = c.relname
        join nucleo.tabla_registrada ft on ft.esquema = fn.nspname and ft.tabla = fc.relname
        where k.contype = 'f' and t.clase in ${DE_UN_CLIENTE} and ft.clase in ('raiz', 'negocio', 'libro', 'custodia')
          and not exists (
            select 1 from pg_index i
            where i.indrelid = k.conrelid and i.indpred is null
              and (i.indkey::int2[])[0:array_length(k.conkey, 1) - 1] = k.conkey)
        order by 1`)
    ).rows.map((f) => f.falta);
    assert.deepStrictEqual(faltas, []);
  });

  it("RNF-SEG-01: todo índice de una tabla de un cliente empieza por tenant_id, salvo la lista cerrada", async () => {
    const faltas = (
      await db.query<{ falta: string }>(`
        select n.nspname || '.' || ic.relname as falta
        from pg_index i
        join pg_class c on c.oid = i.indrelid join pg_namespace n on n.oid = c.relnamespace
        join pg_class ic on ic.oid = i.indexrelid
        join nucleo.tabla_registrada t on t.esquema = n.nspname and t.tabla = c.relname
        where t.clase in ${DE_UN_CLIENTE}
          and (i.indkey[0] = 0 or (select a.attname from pg_attribute a
                                   where a.attrelid = c.oid and a.attnum = i.indkey[0]) <> 'tenant_id')
        order by 1`)
    ).rows
      .map((f) => f.falta)
      .filter((f) => !SIN_TENANT_ID.includes(f));
    assert.deepStrictEqual(faltas, []);
  });

  it("BD-11: toda clave de una tabla de persona hacia la cuenta tiene un índice que empieza por sus columnas", async () => {
    // Las tablas de persona no llevan tenant_id: se buscan por cuenta, y olvidar
    // a la persona recorre todo lo que cuelga de su cuenta. Un índice parcial
    // sirve si solo deja fuera las filas sin cuenta (la clave solo busca
    // cuentas que existen).
    const faltas = (
      await db.query<{ falta: string }>(`
        select n.nspname || '.' || c.relname || ' ' || k.conname as falta
        from pg_constraint k
        join pg_class c on c.oid = k.conrelid join pg_namespace n on n.oid = c.relnamespace
        join pg_class fc on fc.oid = k.confrelid join pg_namespace fn on fn.oid = fc.relnamespace
        join nucleo.tabla_registrada t on t.esquema = n.nspname and t.tabla = c.relname
        where k.contype = 'f' and t.clase = 'persona'
          and fn.nspname = 'control' and fc.relname = 'cuenta'
          and not exists (
            select 1 from pg_index i
            where i.indrelid = k.conrelid
              and (i.indpred is null or pg_get_expr(i.indpred, i.indrelid) ~ 'IS NOT NULL')
              and (i.indkey::int2[])[0:array_length(k.conkey, 1) - 1] = k.conkey)
        order by 1`)
    ).rows.map((f) => f.falta);
    assert.deepStrictEqual(faltas, []);
  });
});
