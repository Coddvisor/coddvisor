// La base de las pruebas sale de una copia ya migrada (baseMigrada), no de
// correr las migraciones en cada archivo. Esta prueba exige que esa copia sea
// la misma base que deja migrar desde cero: mismos objetos, mismos permisos,
// mismas filas de fábrica y el mismo registro de migraciones.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it, vi } from "vitest";
import { aplicarMigraciones, migracionesDe, NOMBRES_DE_BASES } from "../publico.ts";
import { baseMigrada, baseVacia, crearMigrador, MIGRADOR } from "./apoyo.ts";

const FOTO = `
  select 'objeto' as clase, n.nspname || '.' || c.relname || ':' || c.relkind::text as que,
         coalesce(array_to_string(c.relacl, ','), '') as detalle
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname not in ('pg_catalog', 'information_schema', 'pg_toast')
  union all
  select 'funcion', n.nspname || '.' || p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')',
         md5(pg_get_functiondef(p.oid)) || coalesce(array_to_string(p.proacl, ','), '')
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname not in ('pg_catalog', 'information_schema') and p.prokind in ('f', 'p')
  union all
  select 'rol', r.rolname, r.rolsuper::text || r.rolbypassrls::text || r.rolcanlogin::text
    from pg_roles r
  union all
  select 'politica', schemaname || '.' || tablename || '.' || policyname, coalesce(qual, '') || coalesce(with_check, '')
    from pg_policies
  order by 1, 2, 3`;

async function foto(db: PGlite) {
  return (await db.query<{ clase: string; que: string; detalle: string }>(FOTO)).rows;
}

// Cada base tiene su copia guardada (plan del paso 7, D6): la de la base
// pública y la del ERP, cada una con sus migraciones.
for (const base of NOMBRES_DE_BASES)
  describe(`HAB-05, BD-15: la base de las pruebas sale de una copia ya migrada (${base})`, () => {
    let deCero: PGlite;
    let copia: PGlite;
    beforeAll(async () => {
      deCero = await baseVacia();
      await crearMigrador(deCero);
      await aplicarMigraciones((sql) => deCero.exec(sql), await migracionesDe(base), MIGRADOR);
      copia = await baseMigrada(base);
    });
    afterAll(async () => {
      await deCero?.close();
      await copia?.close();
    });

    it("la copia tiene los mismos objetos, funciones, roles y políticas que migrar de cero", async () => {
      const [a, b] = [await foto(deCero), await foto(copia)];
      assert.isAbove(a.length, 0);
      assert.deepStrictEqual(b, a);
    });

    it("la copia tiene el mismo registro de migraciones que migrar de cero", async () => {
      const registro = async (db: PGlite) =>
        (
          await db.query<{ tabla: string }>(
            "select n.nspname || '.' || c.relname as tabla from pg_class c join pg_namespace n on n.oid = c.relnamespace where c.relkind = 'r' and n.nspname not in ('pg_catalog', 'information_schema') order by 1",
          )
        ).rows;
      const tablas = await registro(deCero);
      assert.deepStrictEqual(await registro(copia), tablas);
      for (const { tabla } of tablas) {
        const cuenta = async (db: PGlite) =>
          (await db.query<{ n: number }>(`select count(*)::int as n from ${tabla}`)).rows[0]?.n;
        assert.strictEqual(await cuenta(copia), await cuenta(deCero), tabla);
      }
    });

    // Una migración puede guardar la fecha del día en lo que siembra (los sellos
    // de cada fila; hasta R9, además, las particiones diarias de pg-boss): una
    // copia guardada antes de las 00 UTC deja de ser la de migrar de cero
    // pasada esa hora. PGlite lee el reloj de Node,
    // así que atrasar Date un día basta para guardar una copia de ayer. Migra dos
    // veces, en una carpeta propia: por eso espera hasta 60 s.
    it("una copia guardada otro día no se reusa: la base es la de migrar hoy", async () => {
      const carpeta = await mkdtemp(join(tmpdir(), "coddvisor-plantilla-"));
      try {
        vi.useFakeTimers({ toFake: ["Date"] });
        try {
          vi.setSystemTime(Date.now() - 24 * 60 * 60 * 1000);
          await (await baseMigrada(base, carpeta)).close();
        } finally {
          vi.useRealTimers();
        }
        const hoy = await baseMigrada(base, carpeta);
        try {
          assert.deepStrictEqual(await foto(hoy), await foto(deCero));
        } finally {
          await hoy.close();
        }
      } finally {
        await rm(carpeta, { recursive: true, force: true });
      }
    }, 60_000);

    it("cada llamada da una base aparte: lo que cambia una no lo ve la otra", async () => {
      const otra = await baseMigrada(base);
      try {
        await otra.exec("create table nucleo.solo_en_esta (id int)");
        const r = await copia.query("select to_regclass('nucleo.solo_en_esta') as t");
        assert.isNull((r.rows[0] as { t: string | null }).t);
      } finally {
        await otra.close();
      }
    });
  });
