// RF-TAL-14: dos integrantes del mismo negocio proponen a la vez una entrevista
// para la misma postulación, con op_id distintos. La postulación trabada con
// «for update» las pone en fila: la primera la propone y la segunda ve la
// vigente y responde CV075. La prueba traba antes la postulación y la suelta
// cuando las dos esperan. Corre sobre la imagen de Supabase.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { enDias, postulacionCon, proponer } from "../entrevistas-apoyo.ts";
import { integrante, problema } from "../postulaciones-apoyo.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

let google: GoogleFalso;
let t: TalentoEnSupabase;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  t = await talentoEnSupabase(google);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await t?.cerrar();
  await google?.cerrar();
});

describe("RF-TAL-14: dos propuestas a la vez", () => {
  it("RF-TAL-14: de dos propuestas a la vez para la misma postulación, una queda y la otra es CV075", async () => {
    const { g, id } = await postulacionCon(t);
    const socio = await integrante(t, g, "dueno");

    const candado = await t.b.dueno.reserve();
    await candado`begin`;
    await candado`select 1 from empleo.postulacion where id = ${id} for update`;
    const ambas = Promise.all([
      proponer(g, id, enDias(1), "10:00"),
      proponer(socio, id, enDias(2), "16:00"),
    ]);
    await t.esperarEsperas(2);
    await candado`commit`;
    candado.release();
    const [r1, r2] = await ambas;

    expect([r1.status, r2.status].sort()).toEqual([201, 409]);
    const perdio = r1.status === 409 ? r1 : r2;
    expect((await problema(perdio)).clave).toBe("talento.errores.entrevista_vigente");
    const [f] = await t.dueno<{ n: number }>(
      "select count(*)::int as n from empleo.entrevista where postulacion_id = $1 and situacion in ('propuesta', 'aceptada')",
      [id],
    );
    expect(f?.n).toBe(1);
  });
});
