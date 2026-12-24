// RF-TAL-10 y RF-TAL-13: el seguimiento lee la postulación sin trabarla y arma su respuesta con una foto posterior.
// Si la persona se retira en medio, el negocio no recibe su retiro: para él, ya no está (revisión adversaria de R41).
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  avisoVisible,
  leer,
  negocio,
  personaConPerfil,
  postulada,
} from "../postulaciones-apoyo.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

let google: GoogleFalso;
let t: TalentoEnSupabase;
beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  t = await talentoEnSupabase(google, undefined, false, { esperaPorUnCandado: "20s" });
}, 240_000);
afterAll(async () => {
  vi.unstubAllGlobals();
  await t?.cerrar();
  await google?.cerrar();
});

describe("RF-TAL-10: el seguimiento a la vez que la persona se retira", () => {
  it("RF-TAL-10: si se retira mientras el negocio pide el seguimiento, no recibe el paso «retirada»", async () => {
    const g = await negocio(t);
    const aviso = await avisoVisible(t, g);
    const p = await personaConPerfil(t);
    const id = await postulada(t, p, aviso);
    const leida = (await (await leer(g, id)).json()) as { version: number };
    const toque = await g.n.pedir(`/api/talento/negocio/postulaciones/${id}/toques`, {
      method: "POST",
      body: JSON.stringify({
        opId: crypto.randomUUID(),
        toque: "me_interesa",
        motivo: null,
        version: leida.version,
      }),
    });
    expect(toque.status).toBe(200);
    // El seguimiento ya leyó la postulación y espera en la tabla que mira después.
    const candado = await t.b.dueno.reserve();
    await candado`begin`;
    await candado`lock table control.revision_del_equipo in access exclusive mode`;
    const seguimiento = g.n.pedir(`/api/talento/negocio/postulaciones/${id}/seguimiento`);
    await t.esperarEsperas(1);
    const retiro = await p.n.pedir(`/api/talento/mis-postulaciones/${id}/retirar`, {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID(), desde: "me_interesa" }),
    });
    expect(retiro.status, await retiro.clone().text()).toBe(200);
    await candado`commit`;
    candado.release();
    const r = await seguimiento;
    const texto = await r.text();
    expect(texto, `${r.status}`).not.toContain("retirada");
    expect(r.status).toBe(404);
  });
});
