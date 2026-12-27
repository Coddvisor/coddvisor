// RF-TAL-13: el seguimiento lee la postulación sin trabarla y arma su respuesta después. Si la
// persona bloquea al negocio en medio, sus pasos dirían «entrevista cancelada por la persona»
// sin un retiro, y eso delata el bloqueo. Para el negocio, ya no está, como con un retiro.
// Corre sobre la imagen de Supabase.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { postulacionCon, proponer } from "../entrevistas-apoyo.ts";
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

/** Lo que responde el seguimiento si la persona hace algo mientras se arma. */
async function seguimientoMientras(accion: "retirar" | "bloquear") {
  const { g, p, id } = await postulacionCon(t);
  expect((await proponer(g, id)).status).toBe(201);
  // El seguimiento ya leyó la postulación y espera en la tabla que mira después.
  const candado = await t.b.dueno.reserve();
  await candado`begin`;
  await candado`lock table control.revision_del_equipo in access exclusive mode`;
  const seguimiento = g.n.pedir(`/api/talento/negocio/postulaciones/${id}/seguimiento`);
  await t.esperarEsperas(1);
  const r = await p.n.pedir(`/api/talento/mis-postulaciones/${id}/${accion}`, {
    method: "POST",
    body: JSON.stringify({
      opId: crypto.randomUUID(),
      ...(accion === "retirar" ? { desde: "me_interesa" } : {}),
    }),
  });
  expect(r.status, await r.clone().text()).toBe(200);
  await candado`commit`;
  candado.release();
  const s = await seguimiento;
  return { status: s.status, texto: await s.text() };
}

describe("RF-TAL-13: el seguimiento a la vez que la persona se va", () => {
  it("RF-TAL-13: si bloquea al negocio mientras se arma, el negocio lee lo mismo que si se hubiera retirado", async () => {
    const bloqueo = await seguimientoMientras("bloquear");
    expect(bloqueo.texto).not.toContain("entrevista_cancelada");
    expect(bloqueo.status).toBe(404);
    expect(bloqueo).toEqual(await seguimientoMientras("retirar"));
  });
});
