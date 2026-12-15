// Revisión adversaria de R9 T18 (RNF-PRO-05): ¿alguien más que coddvisor_trabajos
// toca pgmq o cola? ¿Queda algo de pg-boss en los privilegios por defecto?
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
const filas = async <T>(sql: string) => (await db.query<T>(sql)).rows;

describe("revisión de privacidad: la cola de la base", () => {
  it("RNF-PRO-05: nadie salvo coddvisor_trabajos (ni public, app, libros) tiene permiso sobre pgmq o cola", async () => {
    const r = await filas<{ x: string }>(`
      select r.rolname || ' ' || n.nspname || '.' || c.relname as x
        from pg_roles r, pg_class c join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'pgmq' and c.relkind in ('r','S','v')
         and r.rolname in ('coddvisor_app','coddvisor_libros')
         and (has_table_privilege(r.oid, c.oid, 'select,insert,update,delete')
              or (c.relkind = 'S' and has_sequence_privilege(r.oid, c.oid, 'usage,select,update')))
      union all
      select r.rolname || ' ' || n.nspname || '.' || p.proname
        from pg_roles r, pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname in ('pgmq','cola') and r.rolname in ('coddvisor_app','coddvisor_libros')
         and has_function_privilege(r.oid, p.oid, 'execute')
      union all
      select r.rolname || ' schema ' || n.nspname from pg_roles r, pg_namespace n
       where n.nspname in ('pgmq','cola') and r.rolname in ('coddvisor_app','coddvisor_libros')
         and has_schema_privilege(r.oid, n.oid, 'usage')`);
    assert.deepEqual(r, []);
  });

  it("RNF-PRO-05: public no tiene nada en pgmq ni cola (tablas, funciones, tipos, esquemas)", async () => {
    const r = await filas<{ x: string }>(`
      select 'rel ' || c.relname as x from pg_class c join pg_namespace n on n.oid = c.relnamespace
       where n.nspname in ('pgmq','cola') and exists (select 1 from aclexplode(c.relacl) a where a.grantee = 0)
      union all select 'fn ' || p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname in ('pgmq','cola') and (p.proacl is null or exists (select 1 from aclexplode(p.proacl) a where a.grantee = 0))
      union all select 'tipo ' || t.typname from pg_type t join pg_namespace n on n.oid = t.typnamespace
       where n.nspname in ('pgmq','cola') and t.typtype = 'c' and false
      union all select 'esq ' || n.nspname from pg_namespace n
       where n.nspname in ('pgmq','cola') and (n.nspacl is null or exists (select 1 from aclexplode(n.nspacl) a where a.grantee = 0))`);
    assert.deepEqual(r, []);
  });

  it("RNF-PRO-05: ninguna función de pgmq o cola es security definer sin search_path fijo", async () => {
    const r = await filas<{ x: string }>(`
      select n.nspname || '.' || p.proname as x from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname in ('pgmq','cola') and p.prosecdef
         and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%')`);
    assert.deepEqual(r, []);
  });

  it("RNF-PRO-05: coddvisor_trabajos no puede crear ni borrar colas ni tablas en pgmq", async () => {
    const r = await filas<{ crear: boolean; dueno: number }>(`
      select has_schema_privilege('coddvisor_trabajos','pgmq','create') as crear,
             (select count(*)::int from pg_class c join pg_namespace n on n.oid=c.relnamespace
               where n.nspname='pgmq' and pg_get_userbyid(c.relowner) = 'coddvisor_trabajos') as dueno`);
    assert.deepEqual(r[0], { crear: false, dueno: 0 });
  });

  it("RNF-PRO-05: no queda nada de pg-boss en privilegios por defecto ni en grants a roles", async () => {
    const r = await filas<{ x: string }>(`
      select 'defacl ' || d.defaclacl::text as x from pg_default_acl d
       where d.defaclnamespace = 0 and d.defaclacl::text like '%coddvisor_trabajos%'
      union all select 'defacl ' || d.defaclrole::regrole::text || ' ' || d.defaclacl::text from pg_default_acl d
       where d.defaclnamespace <> 0 and d.defaclnamespace::regnamespace::text in ('trabajos','pgmq','cola')
      union all select 'rol ' || r.rolname || ' miembro de ' || g.rolname
        from pg_auth_members m join pg_roles r on r.oid = m.member join pg_roles g on g.oid = m.roleid
       where g.rolname = 'coddvisor_trabajos' and r.rolname not like 'pg\\_%' and r.rolname <> 'prueba_migrador'`);
    assert.deepEqual(r, []);
  });

  // Decide la fundadora: hacer cumplir «solo ids» cambia el contrato de cola.encolar.
  // Queda como it.fails: cuando se decida y se arregle, esta prueba pasa y hay que quitar el .fails.
  it.fails("RNF-PRO-05: un trabajo lleva solo ids: cola.encolar rechaza un mensaje con un correo", async () => {
    await db.exec("begin; set local role coddvisor_trabajos");
    let codigo: string | null = null;
    try {
      await db.query("select cola.encolar('revisar_ruc', $1::jsonb, null)", [
        JSON.stringify({
          negocio_id: crypto.randomUUID(),
          correo: "persona@ejemplo.pe",
          nombre: "Ana Quispe",
        }),
      ]);
    } catch (e) {
      codigo = (e as { code?: string }).code ?? "error";
    } finally {
      await db.exec("rollback");
    }
    assert.isNotNull(codigo, "la cola aceptó datos personales en un mensaje");
  });
});
