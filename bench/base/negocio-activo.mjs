// Prueba las afirmaciones «probado» de
// arquitectura/research_notes/skills-y-agentes-2026-12-01.md (sección 5) y de
// su anexo 04-base-de-datos.md, en PostgreSQL 17 (PGlite 0.4.6, como Supabase)
// y en PostgreSQL 18 (PGlite 0.5.17).
//
//   node base/negocio-activo.mjs
//
// Escribe bench/resultados/base.json.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const motores = {
  "pglite-0.4.6": { PGlite: (await import("pglite-17")).PGlite, btree_gist: (await import("pglite-17/contrib/btree_gist")).btree_gist },
  "pglite-0.5.17": { PGlite: (await import("@electric-sql/pglite")).PGlite, btree_gist: (await import("@electric-sql/pglite/contrib/btree_gist")).btree_gist },
};

const NEGOCIO_A = "11111111-1111-1111-1111-111111111111";
const NEGOCIO_B = "22222222-2222-2222-2222-222222222222";
const salida = {};

for (const [nombre, { PGlite, btree_gist }] of Object.entries(motores)) {
  const db = new PGlite({ extensions: { btree_gist } });
  const q = async (s) => {
    try { return (await db.query(s)).rows; } catch (e) { return `ERROR: ${e.message}`; }
  };
  const r = {};

  r.version = await q("show server_version");

  // El negocio activo vive solo dentro de la transacción, y después queda ''.
  await db.exec(`begin; select set_config('app.tenant_id', '${NEGOCIO_A}', true); commit;`);
  r.despues_del_commit = await q("select current_setting('app.tenant_id', true) as valor");
  r.cast_directo = await q("select current_setting('app.tenant_id', true)::uuid as v");
  r.con_nullif = await q("select nullif(current_setting('app.tenant_id', true), '')::uuid as v");

  // Lo que PostgreSQL 18 acepta y Supabase (17) rechaza.
  r.uuidv7_nativo = await q("select uuidv7() is not null as ok");
  await db.exec("create extension if not exists btree_gist");
  r.without_overlaps = await q(
    "create table precio (tenant_id uuid, id uuid, vigencia tstzrange, primary key (tenant_id, id, vigencia without overlaps))",
  );

  // numeric con dominio: Infinity y NaN.
  r.infinity_numeric_20_4 = await q("select 'Infinity'::numeric(20,4) as v");
  r.nan_numeric_20_4 = await q("select 'NaN'::numeric(20,4) as v");
  await db.exec("create domain importe as numeric(20,4) check (value <> 'NaN')");
  r.nan_en_dominio = await q("select 'NaN'::importe as v");

  // Seguridad por fila forzada: el superusuario se la salta; la aplicación no.
  await db.exec(`
    create role app nologin;
    create table t (tenant_id uuid not null, id uuid not null, primary key (tenant_id, id));
    alter table t enable row level security;
    alter table t force row level security;
    create policy aislamiento on t
      using (tenant_id = (select nullif(current_setting('app.tenant_id', true), '')::uuid))
      with check (tenant_id = (select nullif(current_setting('app.tenant_id', true), '')::uuid));
    grant select, insert on t to app;
    insert into t values ('${NEGOCIO_A}', gen_random_uuid());
  `);
  r.es_superusuario = await q("select rolsuper from pg_roles where rolname = current_user");
  r.superusuario_sin_negocio_ve = await q("select count(*)::int as filas from t");
  await db.exec(`begin; set local role app; select set_config('app.tenant_id', '${NEGOCIO_A}', true);`);
  r.app_con_negocio_ve = await q("select count(*)::int as filas from t");
  await db.exec("commit");
  await db.exec("begin; set local role app;");
  r.app_sin_negocio_ve = await q("select count(*)::int as filas from t");
  r.app_inserta_en_otro_negocio = await q(`insert into t values ('${NEGOCIO_B}', gen_random_uuid())`);
  await db.exec("rollback");

  salida[nombre] = r;
  await db.close();
}

const ruta = fileURLToPath(new URL("../resultados/base.json", import.meta.url));
writeFileSync(ruta, JSON.stringify(salida, null, 2));
console.log(JSON.stringify(salida, null, 2));
