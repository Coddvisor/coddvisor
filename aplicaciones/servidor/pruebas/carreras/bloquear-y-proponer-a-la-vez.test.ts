// RF-TAL-13 y 14: la persona bloquea al negocio mientras un integrante le
// propone una entrevista. Las dos puertas traban la postulación con «for
// update»: si la propuesta pasa primero, bloquear la cancela; si bloquear
// pasa primero, la propuesta ve el bloqueo y responde CV064, como si
// la persona se hubiera retirado. Nunca queda una
// entrevista vigente después del bloqueo. La prueba traba antes la
// postulación y la suelta cuando las dos esperan. Corre sobre la imagen de Supabase.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { postulacionCon, proponer } from "../entrevistas-apoyo.ts";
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

describe("RF-TAL-13: bloquear y proponer a la vez", () => {
  it("RF-TAL-13: bloquear y proponer a la vez no dejan una entrevista vigente después del bloqueo", async () => {
    const { g, p, id } = await postulacionCon(t);

    const candado = await t.b.dueno.reserve();
    await candado`begin`;
    await candado`select 1 from empleo.postulacion where id = ${id} for update`;
    const ambas = Promise.all([
      p.n.pedir(`/api/talento/mis-postulaciones/${id}/bloquear`, {
        method: "POST",
        body: JSON.stringify({ opId: crypto.randomUUID() }),
      }),
      proponer(g, id),
    ]);
    await t.esperarEsperas(2);
    await candado`commit`;
    candado.release();
    const [bloqueo, propuesta] = await ambas;

    expect(bloqueo.status, await bloqueo.clone().text()).toBe(200);
    expect([201, 404]).toContain(propuesta.status);
    if (propuesta.status === 404)
      expect((await problema(propuesta)).clave).toBe("talento.errores.postulacion_no_encontrada");
    const [f] = await t.dueno<{ n: number }>(
      "select count(*)::int as n from empleo.entrevista where postulacion_id = $1 and situacion in ('propuesta', 'aceptada')",
      [id],
    );
    expect(f?.n).toBe(0);
  });
});
