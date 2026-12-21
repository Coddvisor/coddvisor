// BD-05 y BD-14: la migración que pone search_path = pg_catalog, pg_temp en
// toda función propia se aplica en la imagen de Supabase, la de la base real,
// migrando con su «postgres», que no es superusuario. Y no toca las funciones
// de la plataforma: la imagen trae pgbouncer.get_auth(text) (la que usa el
// repartidor para autenticar), con el search_path vacío y de supabase_admin;
// «postgres» no puede cambiarla, y antes la migración entera fallaba con 42501.
// Lo halló la revisión adversaria de la rama claude/nada-antes-que-pg-catalog.
// Corre sobre la imagen de Supabase (PostgreSQL 17).
import { migracionesDe } from "@coddvisor/base";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { entornoDePrueba } from "../apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase, migrarComoPostgres } from "./supabase.ts";

const NUEVA = "20261223090000_nada_antes_que_pg_catalog.sql";

let b: BaseDeSupabase;
let todas: Awaited<ReturnType<typeof migracionesDe>>;

beforeAll(async () => {
  todas = await migracionesDe("talento-comunidad");
  expect(todas.some((m) => m.nombre === NUEVA)).toBe(true);
  b = await baseDeSupabase(
    entornoDePrueba(),
    undefined,
    todas.filter((m) => m.nombre < NUEVA),
  );
}, 300_000);
afterAll(async () => {
  await b?.dueno.end();
  await b?.contenedor.stop();
});

describe("BD-14: la migración de pg_catalog primero en la imagen de Supabase", () => {
  it("BD-14: se aplica con el «postgres» de Supabase y deja como estaba la función del repartidor", async () => {
    const [antes] = await b.dueno<{ config: string[] | null }[]>`
      select proconfig as config from pg_proc where oid = 'pgbouncer.get_auth(text)'::regprocedure`;
    const migracion = await migrarComoPostgres(
      b.base,
      todas.filter((m) => m.nombre >= NUEVA),
    ).then(
      () => "aplicada",
      (e: unknown) => `falló: ${String((e as Error).cause ?? e)}`,
    );
    const [despues] = await b.dueno<{ config: string[] | null }[]>`
      select proconfig as config from pg_proc where oid = 'pgbouncer.get_auth(text)'::regprocedure`;
    expect({ migracion: migracion.slice(0, 200), repartidor: despues?.config }).toEqual({
      migracion: "aplicada",
      repartidor: antes?.config,
    });
  });
});
