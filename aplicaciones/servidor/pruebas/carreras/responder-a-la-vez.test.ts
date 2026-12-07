// RF-TAL-12: dos integrantes del mismo negocio responden a la vez la misma
// postulación, sobre la misma versión que leyeron. La fila trabada las pone en
// fila: la primera responde y la segunda recibe que otra persona del equipo
// ya respondió. La prueba traba antes la fila y la suelta cuando las dos
// esperan. Corre sobre la imagen de Supabase.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  avisoVisible,
  integrante,
  leer,
  negocio,
  personaConPerfil,
  postulada,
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

describe("RF-TAL-12: dos respuestas a la vez", () => {
  it("RF-TAL-12: de dos toques a la vez sobre la misma versión, uno responde y el otro sabe que ya se respondió", async () => {
    const duena = await negocio(t);
    const aviso = await avisoVisible(t, duena);
    const id = await postulada(t, await personaConPerfil(t), aviso);
    const socio = await integrante(t, duena, "dueno");
    const { version } = (await (await leer(duena, id)).json()) as { version: number };
    expect((await leer(socio, id)).status).toBe(200);

    const candado = await t.b.dueno.reserve();
    await candado`begin`;
    await candado`select 1 from empleo.postulacion where id = ${id} for update`;
    const ambas = Promise.all([
      responder(duena, id, "me_interesa", version),
      responder(socio, id, "para_la_proxima", version),
    ]);
    await t.esperarEsperas(2);
    await candado`commit`;
    candado.release();
    const [r1, r2] = await ambas;

    expect([r1.status, r2.status].sort()).toEqual([200, 409]);
    const segunda = r1.status === 409 ? r1 : r2;
    expect((await problema(segunda)).clave).toBe("talento.errores.postulacion_cambio");
    const eventos = await t.dueno<{ hacia: string }>(
      "select hacia from empleo.postulacion_evento where postulacion_id = $1 and quien = 'negocio'",
      [id],
    );
    expect(eventos).toHaveLength(1);
    const [fila] = await t.dueno<{ situacion: string }>(
      "select situacion from empleo.postulacion where id = $1",
      [id],
    );
    expect(fila?.situacion).toBe(eventos[0]?.hacia);
  });
});
