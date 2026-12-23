// RF-TAL-34 y RF-TAL-16 (R21, T20): la persona acepta los términos mientras pide
// que la olviden (dos pestañas). Aceptar y olvidar toman el mismo candado, el de
// la persona: si acepta primero, olvidar vacía también esa aceptación; si la
// olvidan primero, aceptar responde que ya no tiene sesión. Nunca queda una
// aceptación con la cuenta de una persona olvidada. Corre sobre la imagen de
// Supabase.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { type Persona, personaConPerfil, problema } from "../postulaciones-apoyo.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

let google: GoogleFalso;
let t: TalentoEnSupabase;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  t = await talentoEnSupabase(google);
  await t.dueno(
    `insert into empleo.terminos_version (id, parte, pais_codigo, numero, vigente_desde, es_de_fondo, huella)
       values (nucleo.uuid_nuevo(), 'persona', 'ZA', 1, now() - interval '1 day', true, repeat('a', 64))`,
  );
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await t?.cerrar();
  await google?.cerrar();
});

const aceptar = (p: Persona) =>
  p.n.pedir("/api/talento/terminos/aceptar", {
    method: "POST",
    body: JSON.stringify({ opId: crypto.randomUUID(), pais: "ZA", numero: 1 }),
  });
const olvidar = (p: Persona) =>
  p.n.pedir("/api/talento/olvidarme", {
    method: "POST",
    body: JSON.stringify({ opId: crypto.randomUUID() }),
  });

type Pedir = (p: Persona) => Promise<Response>;
/** Pone a los dos pedidos en fila, en ese orden, detrás del candado de la persona, y lo suelta. */
async function enFila(p: Persona, [primero, segundo]: [Pedir, Pedir]) {
  const candado = await t.b.dueno.reserve();
  await candado`begin`;
  await candado`select empleo.trabar_persona(${p.cuenta}::uuid)`;
  const uno = primero(p);
  await t.esperarEsperas(1);
  const dos = segundo(p);
  await t.esperarEsperas(2);
  await candado`commit`;
  candado.release();
  return Promise.all([uno, dos]);
}

const conSuCuenta = async (p: Persona) =>
  (
    await t.dueno<{ n: number }>(
      "select count(*)::int as n from empleo.terminos_aceptados where cuenta_id = $1",
      [p.cuenta],
    )
  )[0]?.n;
const olvidadas = async () =>
  (
    await t.dueno<{ n: number }>(
      `select count(*)::int as n from empleo.terminos_aceptados
        where cuenta_id is null and estado = 'eliminado' and olvidado_en is not null`,
    )
  )[0]?.n ?? 0;

describe("RF-TAL-34, RF-TAL-16: aceptar los términos y olvidar a la vez", () => {
  it("RF-TAL-34, RF-TAL-16: si acepta primero, olvidar vacía también esa aceptación", async () => {
    const p = await personaConPerfil(t);
    const antes = await olvidadas();
    const [aceptada, olvidada] = await enFila(p, [aceptar, olvidar]);
    expect(aceptada.status, await aceptada.clone().text()).toBe(200);
    expect(olvidada.status, await olvidada.clone().text()).toBe(200);
    expect(await conSuCuenta(p)).toBe(0);
    expect(await olvidadas()).toBe(antes + 1);
  });

  it("RF-TAL-34, RF-TAL-16: si la olvidan primero, aceptar se rechaza y no queda nada", async () => {
    const p = await personaConPerfil(t);
    const antes = await olvidadas();
    const [olvidada, aceptada] = await enFila(p, [olvidar, aceptar]);
    expect(olvidada.status, await olvidada.clone().text()).toBe(200);
    expect(aceptada.status).toBe(403);
    expect((await problema(aceptada)).clave).toBe("talento.errores.sin_sesion");
    expect(await conSuCuenta(p)).toBe(0);
    expect(await olvidadas()).toBe(antes);
  });
});
