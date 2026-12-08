// RF-TAL-13 y 16: el negocio escribe en la conversación mientras la persona
// pide que la olviden. Olvidar traba sus postulaciones y escribir traba la
// misma postulación: si escribir pasa primero, olvidar vacía también ese
// mensaje; si olvidar pasa primero, la postulación ya no está para el negocio
// (CV064). Nunca queda un mensaje con texto. La prueba traba antes la
// postulación y la suelta cuando las dos esperan. Corre sobre la imagen de
// Supabase.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { escribir, postulacionCon } from "../entrevistas-apoyo.ts";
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

describe("RF-TAL-13: escribir y olvidar a la vez", () => {
  it("RF-TAL-13: si el negocio escribe mientras la persona pide que la olviden, no sobrevive ningún texto", async () => {
    const { g, p, id } = await postulacionCon(t);
    expect((await escribir(p, "persona", id, "Hola, sigo interesada.")).status).toBe(201);
    expect((await escribir(g, "negocio", id, "¿Puede venir el lunes?")).status).toBe(201);

    const candado = await t.b.dueno.reserve();
    await candado`begin`;
    await candado`select 1 from empleo.postulacion where id = ${id} for update`;
    const ambas = Promise.all([
      escribir(g, "negocio", id, "¿Sigue ahí?"),
      p.n.pedir("/api/talento/olvidarme", {
        method: "POST",
        body: JSON.stringify({ opId: crypto.randomUUID() }),
      }),
    ]);
    await t.esperarEsperas(2);
    await candado`commit`;
    candado.release();
    const [escrito, olvidada] = await ambas;

    expect(olvidada.status, await olvidada.clone().text()).toBe(200);
    expect([201, 404]).toContain(escrito.status);
    const [f] = await t.dueno<{ con_texto: number; todos: number }>(
      "select count(*) filter (where texto is not null or cuenta_id is not null)::int as con_texto, count(*)::int as todos from empleo.mensaje where postulacion_id = $1",
      [id],
    );
    expect(f?.con_texto).toBe(0);
    expect(f?.todos).toBe(escrito.status === 201 ? 3 : 2);
  });
});
