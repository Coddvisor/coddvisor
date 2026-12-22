// Principio 7: la misma operación repetida, una detrás de otra, responde lo
// mismo que la primera vez. Aquí la repetición llega después de que otra
// operación cambió la fila (el teléfono que vuelve y reenvía su cola):
// - guardar el perfil repetido devuelve la versión de hoy, no la que dejó;
//   quien lo reenvía cree que su cambio es el último y el siguiente guardado
//   pisa, sin CV057, lo que se guardó en medio;
// - responder repetido devuelve la situación de hoy, no el toque que dio.
// Corre sobre la imagen de Supabase.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  avisoVisible,
  entrar,
  guardarPerfil,
  leer,
  negocio,
  PERFIL_COMPLETO,
  personaConPerfil,
  postulada,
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

describe("RF-TAL-08: guardar el perfil repetido después de otro guardado", () => {
  it("RF-TAL-08: el mismo op_id repetido responde la versión que dejó la primera vez", async () => {
    const p = await entrar(t);
    const opA = crypto.randomUUID();
    const a = await guardarPerfil(p, PERFIL_COMPLETO, null, opA);
    expect(a.status).toBe(200);
    const primera = (await a.json()) as { id: string; version: number };
    const b = await guardarPerfil(p, { ...PERFIL_COMPLETO, distrito: "Comas" }, primera.version);
    expect(b.status).toBe(200);

    const repetida = await guardarPerfil(p, PERFIL_COMPLETO, null, opA);
    expect(repetida.status).toBe(200);
    expect(await repetida.json()).toEqual(primera);
  });
});

describe("RF-TAL-12: responder repetido después de que la persona se retiró", () => {
  it("RF-TAL-12: el mismo op_id repetido responde el toque que dio la primera vez", async () => {
    const g = await negocio(t);
    const aviso = await avisoVisible(t, g);
    const p = await personaConPerfil(t);
    const id = await postulada(t, p, aviso);
    const { version } = (await (await leer(g, id)).json()) as { version: number };
    const op = crypto.randomUUID();
    const r1 = await responder(g, id, "me_interesa", version, null, op);
    expect(r1.status).toBe(200);
    const primera = await r1.json();
    const retirada = await p.n.pedir(`/api/talento/mis-postulaciones/${id}/retirar`, {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID(), desde: "me_interesa" }),
    });
    expect(retirada.status).toBe(200);

    const r2 = await responder(g, id, "me_interesa", version, null, op);
    expect(r2.status).toBe(200);
    expect(await r2.json()).toEqual(primera);
  });
});
