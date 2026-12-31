// Dejar un negocio (RF-TAL-60) frente a lo que la persona elige en otra pestaña.
import { ENCABEZADO_DE_LA_CUENTA } from "@coddvisor/identidad/contratos/pestana";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  codigoDelEnlace,
  conPlan,
  darSegundoPaso,
  invitada,
  invitar,
} from "../integrantes-apoyo.ts";
import { type Negocio, negocio, type Persona } from "../postulaciones-apoyo.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

let google: GoogleFalso;
let t: TalentoEnSupabase;
let a: Negocio;
let b: Negocio;
let otro: Negocio;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  t = await talentoEnSupabase(google);
  [a, b, otro] = [await negocio(t), await negocio(t), await negocio(t)];
  for (const g of [a, b, otro]) {
    await conPlan(t, g);
    await darSegundoPaso(t, g.n);
  }
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await t?.cerrar();
  await google?.cerrar();
});

const mandar = (p: Persona, ruta: string, cuerpo: unknown) =>
  p.n.pedir(ruta, {
    method: "POST",
    headers: { [ENCABEZADO_DE_LA_CUENTA]: p.cuenta },
    body: JSON.stringify(cuerpo),
  });
const cuenta = async (p: Persona) =>
  (await (await p.n.pedir("/api/cuenta")).json()) as {
    correo: string;
    negocioActivo: string | null;
  };
const bien = async (r: Response, estado = 200) =>
  expect(r.status, await r.clone().text()).toBe(estado);

async function sumar(p: Persona, g: Negocio) {
  const r = await invitar(g, (await cuenta(p)).correo, "vendedor", g.localId);
  await bien(r, 201);
  const codigo = codigoDelEnlace(((await r.json()) as { enlace: string }).enlace);
  await bien(await mandar(p, "/api/invitaciones/aceptar", { codigo }));
}
/** Trabaja en los tres, con el primero abierto: al dejar uno le quedan dos y nada elige por ella. */
async function enLosTres() {
  const p = await invitada(t, a, "vendedor", a.localId);
  await sumar(p, b);
  await sumar(p, otro);
  await bien(await mandar(p, "/api/sesion/negocio", { negocioId: a.negocioId }));
  expect((await cuenta(p)).negocioActivo).toBe(a.negocioId);
  const { negocios } = (await (await p.n.pedir("/api/cuenta/negocios")).json()) as {
    negocios: { id: string; version: number }[];
  };
  const version = negocios.find((n) => n.id === a.negocioId)?.version ?? 0;
  return { p, pedido: { opId: crypto.randomUUID(), version } };
}
const dejarA = (p: Persona, pedido: unknown) =>
  mandar(p, `/api/cuenta/negocios/${a.negocioId}/dejar`, pedido);

describe("RF-TAL-60: dejar un negocio no pisa el que la persona eligió después", () => {
  it("RF-TAL-60: elige el otro negocio en otra pestaña mientras dejar espera: se queda con el que eligió", async () => {
    const { p, pedido } = await enLosTres();
    const c = await t.b.dueno.reserve();
    let salida: Promise<Response>;
    try {
      await c`begin`;
      await c.unsafe("select identidad.trabar_integrantes($1)", [a.negocioId]);
      salida = dejarA(p, pedido);
      await t.esperarEsperas(1);
      await bien(await mandar(p, "/api/sesion/negocio", { negocioId: b.negocioId }));
      expect((await cuenta(p)).negocioActivo).toBe(b.negocioId);
    } finally {
      await c`commit`;
      c.release();
    }
    await bien(await salida);
    expect(await enLaSesion(p)).toEqual([b.negocioId]);
    await bien(await p.n.pedir("/api/negocio"));
  });
});

const enLaSesion = async (p: Persona) =>
  (
    await t.dueno<{ n: string | null }>(
      "select negocio_activo_id as n from control.sesion where cuenta_id = $1 and estado = 'activo'",
      [p.cuenta],
    )
  ).map((f) => f.n);
