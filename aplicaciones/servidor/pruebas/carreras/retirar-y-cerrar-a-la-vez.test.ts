// RF-TAL-23 y RF-TAL-12: la persona se retira en el mismo instante en que el
// negocio cierra. Su postulación queda en una sola de las dos, la que llegó
// primero, y la otra parte lee cómo quedó. La prueba traba la postulación y
// pone a los dos en fila, en un orden y en el otro. Corre sobre la imagen de
// Supabase.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { avisoVisible, cerrarAviso, negocio, retirarPostulacion } from "../postulaciones-apoyo.ts";
import {
  cierre,
  comoQuedaron,
  conPostulantes,
  enFila,
  LA_POSTULACION,
} from "./cierre-a-la-vez-apoyo.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

let google: GoogleFalso;
let t: TalentoEnSupabase;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  // La prueba suelta el candado: en una máquina cargada, los 3 s del servidor
  // podían rendir al primero antes de que llegara el segundo.
  t = await talentoEnSupabase(google, undefined, false, { esperaPorUnCandado: "60s" });
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await t?.cerrar();
  await google?.cerrar();
});

async function armar() {
  const g = await negocio(t);
  const aviso = await avisoVisible(t, g);
  const [una] = await conPostulantes(t, aviso, 1);
  if (!una) throw new Error("Nadie postuló");
  return { g, aviso, ...una };
}

describe("RF-TAL-23: retirarse y cerrar a la vez", () => {
  it("RF-TAL-23: si la persona se retiró primero, queda retirada y el cierre no le avisa", async () => {
    const { g, aviso, p, id } = await armar();
    const [retiro, cerrado] = await enFila(
      t,
      LA_POSTULACION,
      id,
      () => retirarPostulacion(p, id),
      () => cerrarAviso(g, aviso),
    );
    expect(retiro.status, await retiro.clone().text()).toBe(200);
    expect(await cierre(cerrado)).toMatchObject({ situacion: "cerrado", avisadas: 0 });
    expect(await comoQuedaron(t, aviso)).toEqual([
      { id, situacion: "retirada", pasos: ["enviada", "retirada"] },
    ]);
  });

  it("RF-TAL-23: si el negocio cerró primero, queda cerrada y la persona lee el cierre", async () => {
    const { g, aviso, p, id } = await armar();
    const [cerrado, retiro] = await enFila(
      t,
      LA_POSTULACION,
      id,
      () => cerrarAviso(g, aviso),
      () => retirarPostulacion(p, id),
    );
    expect(await cierre(cerrado)).toMatchObject({ situacion: "cerrado", avisadas: 1 });
    expect(retiro.status, await retiro.clone().text()).toBe(200);
    expect(((await retiro.json()) as { situacion: string }).situacion).toBe("aviso_cerrado");
    expect(await comoQuedaron(t, aviso)).toEqual([
      { id, situacion: "aviso_cerrado", pasos: ["enviada", "aviso_cerrado"] },
    ]);
  });
});
