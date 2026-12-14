// RNF-PRO-05, R9 T18 (plan de R9, decisión 6): pg-boss se va. Después de
// todas las migraciones no queda su esquema, trabajos, ni nada suyo; el rol
// coddvisor_trabajos sigue, con los permisos que usa: las funciones
// empleo.trabajo_* (CV083) y la cola de la base (cola y pgmq). La migración
// sellada de pg-boss, 20261211100000_trabajos.sql, no se toca: la quita una
// migración -- contraer: nueva.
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

const uno = async <T>(sql: string) => (await db.query<T>(sql)).rows[0] as T;

describe("RNF-PRO-05: sin pg-boss", () => {
  it("RNF-PRO-05: no queda el esquema trabajos ni nada suyo", async () => {
    const r = await uno<{ esquema: boolean; tipos: number; funciones: number }>(`
      select exists (select 1 from pg_namespace where nspname = 'trabajos') as esquema,
             (select count(*)::int from pg_type t join pg_namespace n on n.oid = t.typnamespace where n.nspname = 'trabajos') as tipos,
             (select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'trabajos') as funciones`);
    assert.deepEqual(r, { esquema: false, tipos: 0, funciones: 0 });
  });

  it("RNF-PRO-05: coddvisor_trabajos sigue, sin entrar solo ni saltar la seguridad por fila", async () => {
    const r = await uno<{ rolsuper: boolean; rolbypassrls: boolean; rolcanlogin: boolean }>(
      "select rolsuper, rolbypassrls, rolcanlogin from pg_roles where rolname = 'coddvisor_trabajos'",
    );
    assert.deepEqual(r, { rolsuper: false, rolbypassrls: false, rolcanlogin: false });
  });

  it("RNF-PRO-05: coddvisor_trabajos conserva lo que usa: empleo.trabajo_*, cola y pgmq", async () => {
    const r = await uno<{
      trabajo: number;
      sin_trabajo: number;
      cola: number;
      sin_cola: number;
      pgmq: boolean;
    }>(`
      select
        (select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
          where n.nspname = 'empleo' and p.proname like 'trabajo\\_%') as trabajo,
        (select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
          where n.nspname = 'empleo' and p.proname like 'trabajo\\_%'
            and not has_function_privilege('coddvisor_trabajos', p.oid, 'execute')) as sin_trabajo,
        (select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
          where n.nspname = 'cola') as cola,
        (select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
          where n.nspname = 'cola' and not has_function_privilege('coddvisor_trabajos', p.oid, 'execute')) as sin_cola,
        has_schema_privilege('coddvisor_trabajos', 'pgmq', 'usage') as pgmq`);
    assert.isAbove(r.trabajo, 0);
    assert.isAbove(r.cola, 0);
    assert.deepEqual(
      { sin_trabajo: r.sin_trabajo, sin_cola: r.sin_cola, pgmq: r.pgmq },
      { sin_trabajo: 0, sin_cola: 0, pgmq: true },
    );
  });
});
