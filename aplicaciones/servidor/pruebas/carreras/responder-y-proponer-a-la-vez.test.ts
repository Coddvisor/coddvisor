// RF-TAL-14: alguien del equipo responde desde Me interesa mientras otra
// persona del equipo propone una entrevista, o mientras la persona acepta la que
// ya había. Las puertas traban primero la postulación: la que llega primero pasa
// y la respuesta, que esperó, ve que la entrevista no es la que se vio (CV076)
// y no la cancela. La prueba traba antes la postulación, forma la fila en orden
// y la suelta. Corre sobre la imagen de Supabase.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { aceptar, postulacionCon, proponer, propuesta, seguimiento } from "../entrevistas-apoyo.ts";
import {
  type EntrevistaVista,
  integrante,
  type Negocio,
  problema,
  responder,
} from "../postulaciones-apoyo.ts";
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

interface EnQueVa {
  readonly situacion: string;
  readonly version: number;
  readonly entrevista: (EntrevistaVista & { readonly situacion: string }) | null;
}
const enQueVa = async (g: Negocio, id: string) =>
  (await (await seguimiento(g, id)).json()) as EnQueVa;

/** Las dos esperan la postulación en este orden, y se sueltan juntas. */
async function enFila(
  id: string,
  primera: () => Promise<Response>,
  segunda: () => Promise<Response>,
): Promise<[Response, Response]> {
  const candado = await t.b.dueno.reserve();
  await candado`begin`;
  await candado`select 1 from empleo.postulacion where id = ${id} for update`;
  const una = primera();
  await t.esperarEsperas(1);
  const otra = segunda();
  await t.esperarEsperas(2);
  await candado`commit`;
  candado.release();
  return Promise.all([una, otra]);
}

describe("RF-TAL-14: responder mientras la entrevista cambia", () => {
  it("RF-TAL-14: si otra persona del equipo la propone justo antes, la respuesta no la cancela", async () => {
    const { g, id } = await postulacionCon(t);
    const socio = await integrante(t, g, "dueno");
    const { version } = await enQueVa(g, id);
    const [propuso, respondio] = await enFila(
      id,
      () => proponer(socio, id),
      () => responder(g, id, "para_la_proxima", version),
    );
    expect(propuso.status, await propuso.clone().text()).toBe(201);
    expect(respondio.status).toBe(409);
    expect((await problema(respondio)).clave).toBe("talento.errores.entrevista_cambio");
    expect(await enQueVa(g, id)).toMatchObject({
      situacion: "me_interesa",
      entrevista: { situacion: "propuesta" },
    });
  });

  it("RF-TAL-14: si la persona la acepta justo antes, la respuesta no la cancela ni cuenta como cancelación", async () => {
    const { g, p, id } = await postulacionCon(t);
    const entrevista = await propuesta(g, id);
    const vio = await enQueVa(g, id);
    const vista = vio.entrevista && { id: vio.entrevista.id, version: vio.entrevista.version };
    const [acepto, respondio] = await enFila(
      id,
      () => aceptar(p, entrevista, vista?.version ?? 0),
      () => responder(g, id, "para_la_proxima", vio.version, null, undefined, vista),
    );
    expect(acepto.status, await acepto.clone().text()).toBe(200);
    expect(respondio.status).toBe(409);
    expect((await problema(respondio)).clave).toBe("talento.errores.entrevista_cambio");
    expect((await enQueVa(g, id)).entrevista?.situacion).toBe("aceptada");
    const [f] = await t.dueno<{ n: number }>(
      "select count(*)::int as n from control.cancelacion_del_negocio where entrevista_id = $1",
      [entrevista],
    );
    expect(f?.n).toBe(0);
  });
});
