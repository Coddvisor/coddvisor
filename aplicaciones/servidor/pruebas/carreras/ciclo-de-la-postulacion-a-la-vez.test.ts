// R28, T3 (RF-TAL-12): dos escrituras a la misma postulación a la vez. La
// regla de la base compara con la fila que dejó la primera, no con la que la
// segunda vio al empezar: si no, las dos pasarían cada una por su lado y
// quedaría un estado imposible (una retirada en Me interesa, o un motivo
// cambiado debajo de la persona). Escribe directo en la tabla, sin las puertas,
// que además traban la fila y comparan la versión. Corre sobre la imagen de
// Supabase.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { avisoVisible, negocio, personaConPerfil, postulada } from "../postulaciones-apoyo.ts";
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

const RETIRAR = "situacion = 'retirada', copia = null, celular_enviado = null";
const INTERES = "situacion = 'me_interesa'";
const NO = (motivo: string) => `situacion = 'esta_vez_no', motivo_codigo = '${motivo}'`;

/** La primera escribe y no confirma; la segunda llega y espera; la primera confirma. Devuelve el código de la segunda y cómo quedó la fila. */
async function aLaVez(primera: string, segunda: string) {
  const id = await postulada(t, await personaConPerfil(t), await avisoVisible(t, await negocio(t)));
  const escribir = (cambio: string) => `update empleo.postulacion set ${cambio} where id = $1`;
  const una = await t.b.dueno.reserve();
  let codigo: Promise<string | null>;
  try {
    await una`begin`;
    await una.unsafe(escribir(primera), [id]);
    codigo = t.dueno(escribir(segunda), [id]).then(
      () => null,
      (e: { code?: string }) => e.code ?? "sin código",
    );
    await t.esperarEsperas(1);
    await una`commit`;
  } finally {
    una.release();
  }
  const resultado = await codigo;
  const [fila] = await t.dueno<{ situacion: string; motivo_codigo: string | null }>(
    "select situacion, motivo_codigo from empleo.postulacion where id = $1",
    [id],
  );
  return { codigo: resultado, situacion: fila?.situacion, motivo: fila?.motivo_codigo };
}

describe("RF-TAL-12: dos escrituras a la misma postulación a la vez", () => {
  it("RF-TAL-12: la persona se retira mientras llega un Me interesa, y queda retirada", async () => {
    expect(await aLaVez(RETIRAR, INTERES)).toEqual({
      codigo: "23514",
      situacion: "retirada",
      motivo: null,
    });
  });

  it("RF-TAL-12: la persona se retira mientras llega un Esta vez no, y queda sin motivo", async () => {
    expect(await aLaVez(RETIRAR, NO("otra_persona"))).toEqual({
      codigo: "23514",
      situacion: "retirada",
      motivo: null,
    });
  });

  it("RF-TAL-12: de dos Esta vez no con motivos distintos, queda el de la primera", async () => {
    expect(await aLaVez(NO("otra_persona"), NO("experiencia"))).toEqual({
      codigo: "23514",
      situacion: "esta_vez_no",
      motivo: "otra_persona",
    });
  });

  it("RF-TAL-12: un Esta vez no y la persona que se retira a la vez pasan los dos, y el motivo se conserva", async () => {
    expect(await aLaVez(NO("otra_persona"), RETIRAR)).toEqual({
      codigo: null,
      situacion: "retirada",
      motivo: "otra_persona",
    });
  });
});
