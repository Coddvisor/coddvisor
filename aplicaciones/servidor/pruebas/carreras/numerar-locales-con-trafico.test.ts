// RF-TAL-32 (R60, revisión adversaria): numerar los locales repetidos y crear el índice que
// los prohíbe van en una sola transacción. En dos, quien sumaba uno repetido entraba entre
// ellas, y la segunda fallaba en cada intento. Corre sobre PostgreSQL 17.
import { migracionesDe } from "@coddvisor/base";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { negocio } from "../postulaciones-apoyo.ts";
import { migrarComoPostgres } from "./supabase.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

const COMPARAR = "20270217090000_como_se_compara_el_nombre_de_un_local.sql";
const NUMERAR = "20270217091000_numerar_los_locales_repetidos.sql";
const INDICE = "20270217092000_nombre_unico_del_local.sql";
let google: GoogleFalso;
let t: TalentoEnSupabase;
let todas: Awaited<ReturnType<typeof migracionesDe>>;
beforeAll(async () => {
  todas = await migracionesDe("talento-comunidad");
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  t = await talentoEnSupabase(
    google,
    todas.filter((m) => m.nombre <= COMPARAR),
  );
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await t?.cerrar();
  await google?.cerrar();
});

it("RF-TAL-32: sumar un local repetido mientras se migra no deja la migración sin poder terminar", async () => {
  const g = await negocio(t);
  const sumar = async () =>
    (
      await g.n.pedir("/api/negocio/locales", {
        method: "POST",
        body: JSON.stringify({
          opId: crypto.randomUUID(),
          nombre: "Taller",
          direccion: "Jr. Dos 2",
          distrito: "Distrito",
          zonaHoraria: "America/Lima",
        }),
      })
    ).status;
  expect(await sumar()).toBe(201);
  // Alguien escribe en la tabla: la migración espera, y quien suma queda detrás de ella.
  const otro = await t.b.dueno.reserve();
  await otro`begin`;
  await otro`lock table nucleo.establecimiento in row exclusive mode`;
  const migracion = migrarComoPostgres(
    t.b.base,
    todas.filter((m) => m.nombre === NUMERAR || m.nombre === INDICE),
  ).then(
    () => "aplicada",
    (e: Error) => `falló: ${e.message} ${(e.cause as { code?: string } | undefined)?.code}`,
  );
  await t.esperarEsperas(1);
  const suma = sumar();
  await t.esperarEsperas(2);
  await otro`commit`;
  otro.release();
  await suma;
  expect(await migracion).toBe("aplicada");
});
