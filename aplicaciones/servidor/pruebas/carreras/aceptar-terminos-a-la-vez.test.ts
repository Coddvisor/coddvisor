// RF-TAL-34 (R21, T22): aceptar los términos dos veces a la vez. Dos integrantes
// aceptan por el mismo negocio, o la misma persona toca dos veces: queda una
// sola aceptación, y las dos respuestas son 200 y nombran la misma, nunca un
// 23505 ni un 500. Y a quien dan de baja mientras su pedido espera, ya no acepta
// por el negocio. La prueba toma antes el candado donde esperan los pedidos y lo
// suelta cuando todos esperan. Corre sobre la imagen de Supabase.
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

const aceptar = (quien: Persona, ruta: string, opId: string = crypto.randomUUID()) =>
  quien.n.pedir(ruta, {
    method: "POST",
    body: JSON.stringify({ opId, pais: "ZA", numero: 1 }),
  });

/** Un negocio con su empresa en el país inventado de estas versiones. */
async function negocioEnZA() {
  const g = await negocio(t);
  await t.dueno("update nucleo.empresa set pais_codigo = 'ZA' where tenant_id = $1", [g.negocioId]);
  return g;
}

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
    const g = await negocioEnZA();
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

  it("RF-TAL-34: a quien dan de baja mientras su pedido espera ya no acepta por el negocio", async () => {
    const g = await negocioEnZA();
    const otra = await integrante(t, g, "encargado");
    const [m] = await t.dueno<{ id: string; version: number }>(
      "select id, version from identidad.membresia where tenant_id = $1 and cuenta_id = $2",
      [g.negocioId, otra.cuenta],
    );
    // El primer envío de ese op_id todavía no termina: el segundo lo espera.
    const op = crypto.randomUUID();
    const candado = await t.b.dueno.reserve();
    await candado`begin`;
    await candado`select pg_advisory_xact_lock(hashtextextended(${`empleo.operacion|${g.negocioId}|${op}`}, 0))`;
    const repetido = aceptar(otra, "/api/talento/negocio/terminos/aceptar", op);
    await t.esperarEsperas(1);
    const baja = await g.n.pedir(`/api/negocio/integrantes/${m?.id}/dar-de-baja`, {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID(), version: m?.version }),
    });
    await candado`rollback`;
    candado.release();
    expect(baja.status, await baja.clone().text()).toBe(200);
    expect((await repetido).status).toBe(404);
    const filas = await t.dueno(
      "select 1 from empleo.terminos_aceptados_por_negocio where tenant_id = $1",
      [g.negocioId],
    );
    expect(filas).toHaveLength(0);
  });

  it("RF-TAL-34: tampoco la acepta quien fue suspendida mientras esperaba a otra que no terminó", async () => {
    const g = await negocioEnZA();
    const encargada = await integrante(t, g, "encargado");
    // La dueña acepta y todavía no confirma: la encargada espera la misma clave única.
    const duena = await t.b.dueno.reserve();
    await duena`begin`;
    await duena`select nucleo.firmar_contexto(${g.negocioId}::uuid, ${g.cuenta}::uuid)`;
    await duena`select empleo.aceptar_terminos_del_negocio(gen_random_uuid(), 'ZA', 1)`;
    const pedido = aceptar(encargada, "/api/talento/negocio/terminos/aceptar");
    await t.esperarEsperas(1);
    await t.dueno(
      "update identidad.membresia set situacion = 'suspendida' where tenant_id = $1 and cuenta_id = $2",
      [g.negocioId, encargada.cuenta],
    );
    // Lo de la dueña se deshace: se le cortó la conexión.
    await duena`rollback`;
    duena.release();
    expect((await pedido).status).toBe(404);
    const filas = await t.dueno(
      "select 1 from empleo.terminos_aceptados_por_negocio where tenant_id = $1",
      [g.negocioId],
    );
    expect(filas).toHaveLength(0);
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
