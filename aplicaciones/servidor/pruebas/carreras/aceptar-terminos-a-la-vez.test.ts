// RF-TAL-34 (R21, T22): aceptar los términos dos veces a la vez. Dos integrantes
// aceptan por el mismo negocio, o la misma persona toca dos veces: queda una
// sola aceptación, y las dos respuestas son 200 y nombran la misma, nunca un
// 23505 ni un 500. La prueba carga antes esa aceptación sin confirmar, para que
// las dos esperen de verdad, y la deshace. Corre sobre la imagen de Supabase.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { entrar, integrante, negocio, type Persona } from "../postulaciones-apoyo.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

let google: GoogleFalso;
let t: TalentoEnSupabase;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  t = await talentoEnSupabase(google);
  await t.dueno(
    `insert into empleo.terminos_version (id, parte, pais_codigo, numero, vigente_desde, es_de_fondo, huella)
       select nucleo.uuid_nuevo(), parte, 'ZA', 1, now() - interval '1 day', true, repeat('a', 64)
         from unnest(array['persona', 'negocio']) parte`,
  );
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await t?.cerrar();
  await google?.cerrar();
});

const aceptar = (quien: Persona, ruta: string) =>
  quien.n.pedir(ruta, {
    method: "POST",
    body: JSON.stringify({ opId: crypto.randomUUID(), pais: "ZA", numero: 1 }),
  });

/** Las dos respuestas son 200 y nombran la misma aceptación. Devuelve su id. */
async function laMisma(respuestas: readonly Response[]): Promise<string> {
  const ids: string[] = [];
  for (const r of respuestas) {
    expect(r.status, await r.clone().text()).toBe(200);
    ids.push(((await r.json()) as { id: string }).id);
  }
  expect(new Set(ids).size).toBe(1);
  return ids[0] ?? "";
}

describe("RF-TAL-34: aceptar los términos a la vez", () => {
  it("RF-TAL-34: dos integrantes por el mismo negocio dejan una sola, con quién la dio", async () => {
    const g = await negocio(t);
    const otra = await integrante(t, g, "encargado");
    // Las dos llegan a escribir y esperan: la tabla está trabada para anexar.
    const candado = await t.b.dueno.reserve();
    await candado`begin`;
    await candado`lock table empleo.terminos_aceptados_por_negocio in share row exclusive mode`;
    const ambas = Promise.all(
      [g, otra].map((p) => aceptar(p, "/api/talento/negocio/terminos/aceptar")),
    );
    await t.esperarEsperas(2);
    await candado`commit`;
    candado.release();
    const id = await laMisma(await ambas);
    const filas = await t.dueno<{ id: string; quien: string }>(
      "select id, creado_por as quien from empleo.terminos_aceptados_por_negocio where tenant_id = $1",
      [g.negocioId],
    );
    expect(filas).toHaveLength(1);
    expect(filas[0]?.id).toBe(id);
    expect([g.cuenta, otra.cuenta]).toContain(filas[0]?.quien);
  });

  it("RF-TAL-34: la misma persona dos veces deja una sola", async () => {
    const p = await entrar(t);
    const candado = await t.b.dueno.reserve();
    await candado`begin`;
    await candado`select empleo.trabar_persona(${p.cuenta}::uuid)`;
    const ambas = Promise.all([1, 2].map(() => aceptar(p, "/api/talento/terminos/aceptar")));
    await t.esperarEsperas(2);
    await candado`commit`;
    candado.release();
    const id = await laMisma(await ambas);
    const filas = await t.dueno<{ id: string }>(
      "select id from empleo.terminos_aceptados where cuenta_id = $1",
      [p.cuenta],
    );
    expect(filas).toEqual([{ id }]);
  });
});
