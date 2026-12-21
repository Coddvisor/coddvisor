// RNF-PRO-05, R9 T18 (plan de R9, decisión 6): pg-boss se va. Después de
// todas las migraciones no queda su esquema, trabajos, ni nada suyo; el rol
// coddvisor_trabajos sigue, con los permisos que usa: las funciones
// empleo.trabajo_* (CV083) y la cola de la base (cola y pgmq). La migración
// sellada de pg-boss, 20261211100000_trabajos.sql, no se toca: la quita una
// migración -- contraer: nueva.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { aplicarMigraciones } from "../aplicar.ts";
import { migracionesDe } from "../bases.ts";
import { baseMigrada, baseVacia, crearMigrador, MIGRADOR } from "./apoyo.ts";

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

// Lo encontró el revisor de la base en T18: «drop schema trabajos cascade»
// tiene que dejar todo lo de fuera igual, y en una base que se apartó de la
// cadena (algo de fuera que use trabajos) no se lo puede llevar en silencio.
const ULTIMA = "20261228090000_sin_pg_boss.sql";

/** Todo lo que vive fuera de trabajos, como texto ordenado. */
const FOTO = `
with fuera as (select oid, nspname from pg_namespace
               where nspname not in ('trabajos', 'pg_toast', 'information_schema') and nspname not like 'pg_temp%' and nspname not like 'pg_toast_temp%')
select x from (
  select 'esquema ' || n.nspname || ' ' || coalesce(n.nspacl::text, '') || ' ' || n.nspowner::regrole::text as x from fuera f join pg_namespace n on n.oid = f.oid
  union all select 'rel ' || f.nspname || '.' || c.relname || ' ' || c.relkind::text || ' ' || coalesce(c.relacl::text, '') || ' ' || c.relowner::regrole::text
    from pg_class c join fuera f on f.oid = c.relnamespace
  union all select 'col ' || f.nspname || '.' || c.relname || '.' || a.attname || ' ' || a.atttypid::regtype::text || ' ' || a.attisdropped::text || ' ' || coalesce(a.attacl::text, '')
    from pg_attribute a join pg_class c on c.oid = a.attrelid join fuera f on f.oid = c.relnamespace where a.attnum > 0
  union all select 'fun ' || p.oid::regprocedure::text || ' ' || coalesce(p.proacl::text, '') || ' ' || p.proowner::regrole::text || ' ' || p.prorettype::regtype::text
    from pg_proc p join fuera f on f.oid = p.pronamespace
  union all select 'tipo ' || f.nspname || '.' || t.typname from pg_type t join fuera f on f.oid = t.typnamespace
  union all select 'regla ' || conrelid::regclass::text || ' ' || conname from pg_constraint k join fuera f on f.oid = k.connamespace
  union all select 'disparador ' || tgrelid::regclass::text || ' ' || tgname || ' ' || tgenabled::text from pg_trigger g join pg_class c on c.oid = g.tgrelid join fuera f on f.oid = c.relnamespace
  union all select 'politica ' || polrelid::regclass::text || ' ' || polname from pg_policy y join pg_class c on c.oid = y.polrelid join fuera f on f.oid = c.relnamespace
  union all select 'acl_por_defecto ' || defaclrole::regrole::text || ' ' || defaclnamespace::text || ' ' || defaclobjtype::text || ' ' || defaclacl::text from pg_default_acl
  union all select 'miembro ' || roleid::regrole::text || ' ' || member::regrole::text from pg_auth_members
  union all select 'rol ' || rolname || ' ' || rolsuper::text || rolbypassrls::text || rolcanlogin::text || rolcreaterole::text || rolinherit::text from pg_roles
  union all select 'evento ' || evtname || ' ' || evtenabled::text from pg_event_trigger
) t order by x`;

/** Una base con todas las migraciones menos la que quita pg-boss. */
async function antesDeQuitarlo(): Promise<PGlite> {
  const base = await baseVacia();
  await crearMigrador(base);
  const todas = await migracionesDe("talento-comunidad");
  await aplicarMigraciones(
    (s) => base.exec(s),
    todas.filter((m) => m.nombre !== ULTIMA),
    MIGRADOR,
  );
  return base;
}

async function laUltima() {
  const [ultima] = (await migracionesDe("talento-comunidad")).filter((m) => m.nombre === ULTIMA);
  if (!ultima) throw new Error(`Falta ${ULTIMA}`);
  return ultima;
}

describe("RNF-PRO-05: quitar trabajos no se lleva nada de fuera", () => {
  it("RNF-PRO-05: todo lo de fuera de trabajos queda igual después de quitarlo", async () => {
    const base = await antesDeQuitarlo();
    try {
      const antes = (await base.query<{ x: string }>(FOTO)).rows.map((r) => r.x);
      await aplicarMigraciones((s) => base.exec(s), [await laUltima()], MIGRADOR);
      const despues = (await base.query<{ x: string }>(FOTO)).rows.map((r) => r.x);
      assert.deepStrictEqual(
        {
          falta: antes.filter((x) => !despues.includes(x)),
          sobra: despues.filter((x) => !antes.includes(x)),
        },
        { falta: [], sobra: [] },
      );
    } finally {
      await base.close();
    }
  }, 300_000);

  it("RNF-PRO-05: si algo de fuera usa trabajos, la migración se niega y no se lo lleva", async () => {
    const base = await antesDeQuitarlo();
    try {
      await base.exec(
        "create table public.deriva (id uuid primary key, estado_del_trabajo trabajos.job_state)",
      );
      let codigo: unknown = null;
      try {
        await aplicarMigraciones((s) => base.exec(s), [await laUltima()], MIGRADOR);
      } catch (e) {
        // El aplicador envuelve el error de la base: su código va en cause.
        codigo = (e as { cause?: { code?: unknown } }).cause?.code;
      }
      assert.strictEqual(codigo, "2BP01");
      const columna = await base.query<{ n: number }>(
        "select count(*)::int as n from pg_attribute where attrelid = 'public.deriva'::regclass and attname = 'estado_del_trabajo' and not attisdropped",
      );
      assert.strictEqual(columna.rows[0]?.n, 1);
    } finally {
      await base.close();
    }
  }, 300_000);

  // Lo encontró el revisor de la base en T18, segunda vuelta: la guardia
  // dejaba pasar las dependencias que vienen de pg_type, y un dominio de
  // fuera sobre un tipo de trabajos se iba con el cascade, y su columna con él.
  it("RNF-PRO-05: si un dominio de fuera se apoya en un tipo de trabajos, la migración se niega y no se lo lleva", async () => {
    const base = await antesDeQuitarlo();
    try {
      await base.exec(`
        create domain public.estado_ajeno as trabajos.job_state;
        create table public.deriva_dominio (id uuid primary key, e public.estado_ajeno)`);
      let codigo: unknown = null;
      try {
        await aplicarMigraciones((s) => base.exec(s), [await laUltima()], MIGRADOR);
      } catch (e) {
        codigo = (e as { cause?: { code?: unknown } }).cause?.code;
      }
      assert.strictEqual(codigo, "2BP01");
      const quedan = await base.query<{ n: number }>(
        "select (select count(*) from pg_type where typname = 'estado_ajeno')::int + (select count(*) from pg_attribute where attrelid = 'public.deriva_dominio'::regclass and attname = 'e' and not attisdropped)::int as n",
      );
      assert.strictEqual(quedan.rows[0]?.n, 2);
    } finally {
      await base.close();
    }
  }, 300_000);

  // Lo encontró el revisor de estados imposibles: la guardia dejaba pasar lo
  // que depende de trabajos si su nombre contenía « trabajos.».
  it("RNF-PRO-05: un objeto de fuera con « trabajos.» en su nombre no esconde su dependencia", async () => {
    const base = await antesDeQuitarlo();
    try {
      await base.exec(
        'create table public."x trabajos.y" (q text references trabajos.queue(name))',
      );
      let codigo: unknown = null;
      try {
        await aplicarMigraciones((s) => base.exec(s), [await laUltima()], MIGRADOR);
      } catch (e) {
        codigo = (e as { cause?: { code?: unknown } }).cause?.code;
      }
      assert.strictEqual(codigo, "2BP01");
    } finally {
      await base.close();
    }
  }, 300_000);

  // También del revisor de estados imposibles: en una base que ya perdió
  // trabajos, la migración pasa en vez de atascar la cadena (3F000).
  it("RNF-PRO-05: en una base donde trabajos ya no existe, la migración pasa", async () => {
    const base = await antesDeQuitarlo();
    try {
      await base.exec("drop schema trabajos cascade");
      await aplicarMigraciones((s) => base.exec(s), [await laUltima()], MIGRADOR);
      const r = await base.query<{ n: number }>(
        "select count(*)::int as n from pg_namespace where nspname = 'trabajos'",
      );
      assert.strictEqual(r.rows[0]?.n, 0);
    } finally {
      await base.close();
    }
  }, 300_000);
});
