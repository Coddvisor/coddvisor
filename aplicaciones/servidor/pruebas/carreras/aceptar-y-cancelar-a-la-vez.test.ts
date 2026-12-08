// RF-TAL-14: la persona acepta la entrevista mientras el negocio la cancela,
// los dos sobre la misma versión. Las dos puertas traban primero la
// postulación y después la entrevista: una pasa y la otra ve la versión
// cambiada (CV076). Nunca queda aceptada y cancelada a la vez. La prueba traba
// antes la postulación y la suelta cuando las dos esperan. Corre sobre la
// imagen de Supabase.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  aceptar,
  cancelarDelNegocio,
  miEntrevista,
  postulacionCon,
  propuesta,
} from "../entrevistas-apoyo.ts";
import { problema } from "../postulaciones-apoyo.ts";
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

describe("RF-TAL-14: aceptar y cancelar a la vez", () => {
  it("RF-TAL-14: si la persona acepta mientras el negocio cancela, una gana y la otra es CV076", async () => {
    const { g, p, id } = await postulacionCon(t);
    const entrevista = await propuesta(g, id);
    const version = (await miEntrevista(p, id))?.version ?? 0;

    const candado = await t.b.dueno.reserve();
    await candado`begin`;
    await candado`select 1 from empleo.postulacion where id = ${id} for update`;
    const ambas = Promise.all([
      aceptar(p, entrevista, version),
      cancelarDelNegocio(g, entrevista, version),
    ]);
    await t.esperarEsperas(2);
    await candado`commit`;
    candado.release();
    const [acepto, cancelo] = await ambas;

    expect([acepto.status, cancelo.status].sort()).toEqual([200, 409]);
    const perdio = acepto.status === 409 ? acepto : cancelo;
    expect((await problema(perdio)).clave).toBe("talento.errores.entrevista_cambio");
    const [f] = await t.dueno<{ situacion: string }>(
      "select situacion from empleo.entrevista where id = $1",
      [entrevista],
    );
    expect(f?.situacion).toBe(acepto.status === 200 ? "aceptada" : "cancelada");
    const [pasos] = await t.dueno<{ n: number }>(
      "select count(*)::int as n from empleo.postulacion_evento where entrevista_id = $1 and hacia in ('entrevista_aceptada', 'entrevista_cancelada')",
      [entrevista],
    );
    expect(pasos?.n).toBe(1);
  });
});
