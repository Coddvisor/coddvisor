// RF-TAL-01: «Una vuelta de Google abre una sola sesión». En la web se entra
// solo por el flujo con código de Google y PKCE: el state y el code_verifier
// viajan cifrados en una cookie que el navegador suelta al volver (R32), y
// Google da cada código para una sola vez. Better Auth 1.7.30 abre además
// POST /api/auth/sign-in/social con un pase de Google suelto (idToken): un
// pase válido, para el cliente de Coddvisor y de menos de una hora, sirve
// tantas veces como se mande, sin PKCE ni nada que se gaste. Lo encontró el
// subagente arquitecto al planear R16 (plan.md, «Antes de esta ronda», 2).
// Las dos entradas web, la de Talento y la del sistema, lo rechazan siempre:
// aquí se prueba cada una sobre su base, la pública y la del ERP.
// La misma puerta existía en POST /api/auth/link-social, con una sesión
// abierta (lo encontró la revisión adversaria del arreglo). Desde el
// 22-dic-2026 esa ruta no existe (R32: unir otra cuenta de Google no existe,
// unir-otra-cuenta.test.ts), y esta prueba lo deja dicho también con un pase.
import {
  CLIENTE,
  type GoogleFalso,
  iniciarGoogleFalso,
  type Perfil,
} from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { COOKIE_DEL_SISTEMA } from "../src/sistema.ts";
import { COOKIE, Navegador, perfil, permitirAlta } from "./apoyo.ts";
import { type Escenario, escenarioEnPGlite } from "./postulaciones-apoyo.ts";
import {
  escenarioDelSistemaEnPGlite,
  NavegadorDelSistema,
  type NegocioDelSistema,
  negocioDelSistema,
} from "./sistema-apoyo.ts";

let google: GoogleFalso;
/** Talento, sobre la base pública. */
let t: Awaited<ReturnType<typeof escenarioEnPGlite>>;
/** El sistema, sobre la base del ERP. */
let e: Awaited<ReturnType<typeof escenarioDelSistemaEnPGlite>>;
beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  t = await escenarioEnPGlite(google);
  e = await escenarioDelSistemaEnPGlite(google);
});
afterAll(async () => {
  await t?.s.pg.close();
  await e?.s.pg.close();
  vi.unstubAllGlobals();
  await google.cerrar();
});

/**
 * Un pase de Google (id_token) válido: firmado por el Google falso, para el
 * cliente de Coddvisor y recién emitido. Es lo que un atacante tendría con un
 * pase ajeno que vio pasar.
 */
async function paseDeGoogle(p: Perfil): Promise<string> {
  const r = await google.fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({ code: google.codigoPara(p) }),
  });
  return ((await r.json()) as { id_token: string }).id_token;
}

/** Cuenta en la base de ese servidor. */
const contar = async (en: Escenario, desde: string): Promise<number> =>
  (await en.dueno<{ n: number }>(`select count(*)::int as n ${desde}`))[0]?.n ?? 0;

/** Manda el pase suelto a la entrada, como lo haría cualquiera que lo tenga. */
const conElPase = (n: Navegador, pase: string) =>
  n.pedir("/api/auth/sign-in/social", {
    method: "POST",
    body: JSON.stringify({ provider: "google", callbackURL: "/", idToken: { token: pase } }),
  });

/** Lo que tiene que pasar cuando llega un pase suelto: nada nace. */
async function rechaza(en: Escenario, origen: "talento" | "sistema", p: Perfil, cookie: string) {
  const cuentas = await contar(en, "from control.cuenta");
  const sesiones = await contar(en, "from control.sesion");
  const pase = await paseDeGoogle(p);
  // Control: el pase es de esta persona, para el cliente de Coddvisor y vigente.
  const datos = JSON.parse(Buffer.from(pase.split(".")[1] ?? "", "base64url").toString()) as {
    aud: string;
    sub: string;
    exp: number;
  };
  expect(datos).toMatchObject({ aud: CLIENTE, sub: p.sub });
  expect(datos.exp * 1000).toBeGreaterThan(Date.now());
  // Dos veces el mismo pase: ni la primera ni la segunda abren nada.
  for (let vez = 0; vez < 2; vez++) {
    const n = origen === "talento" ? new Navegador(en.app) : new NavegadorDelSistema(en.app);
    const r = await conElPase(n, pase);
    // La puerta está cerrada, no es que el pase haya salido malo: un pase que
    // no pasara la verificación respondería INVALID_TOKEN con la puerta abierta.
    expect(r.status, `${origen}, vez ${vez + 1}`).toBe(404);
    expect(await r.json()).toMatchObject({ code: "ID_TOKEN_NOT_SUPPORTED" });
    expect(n.cookies.has(cookie), `${origen}: no nace la cookie de la sesión`).toBe(false);
  }
  expect(await contar(en, "from control.cuenta"), "no nace ninguna cuenta").toBe(cuentas);
  expect(await contar(en, "from control.sesion"), "no nace ninguna sesión").toBe(sesiones);
}

describe("RF-TAL-01: la entrada web no acepta un pase de Google suelto", () => {
  it("RF-TAL-01: control: en Talento se entra por el flujo con código y nace la sesión", async () => {
    const p = perfil();
    await permitirAlta((q, v) => t.dueno(q, v), p.email);
    const n = new Navegador(t.app);
    const r = await n.entrar(google, p);
    expect(r.status).toBe(302);
    expect(n.cookies.has(COOKIE)).toBe(true);
  });

  it("RF-TAL-01: en Talento, un pase suelto de quien tiene alta permitida no crea la cuenta ni la sesión", async () => {
    const p = perfil();
    await permitirAlta((q, v) => t.dueno(q, v), p.email);
    await rechaza(t, "talento", p, COOKIE);
  });

  it("RF-TAL-01: en Talento, un pase suelto de quien ya tiene cuenta no abre una sesión", async () => {
    const p = perfil();
    await permitirAlta((q, v) => t.dueno(q, v), p.email);
    expect((await new Navegador(t.app).entrar(google, p)).status).toBe(302);
    await rechaza(t, "talento", p, COOKIE);
  });

  it("RF-TAL-01: en Talento, con una sesión abierta, un pase suelto tampoco entra por /link-social", async () => {
    const p = perfil();
    await permitirAlta((q, v) => t.dueno(q, v), p.email);
    const n = new Navegador(t.app);
    // Control: la sesión nace por el flujo con código.
    expect((await n.entrar(google, p)).status).toBe(302);
    expect(n.cookies.has(COOKIE)).toBe(true);
    const sesiones = await contar(t, "from control.sesion");
    const pase = await paseDeGoogle(p);
    for (let vez = 0; vez < 2; vez++) {
      const r = await n.pedir("/api/auth/link-social", {
        method: "POST",
        body: JSON.stringify({ provider: "google", callbackURL: "/", idToken: { token: pase } }),
      });
      // La ruta no existe: responde antes de leer el pase. Con la ruta
      // abierta, el pase volvería con 404 ID_TOKEN_NOT_SUPPORTED.
      expect(r.status, `vez ${vez + 1}`).toBe(404);
      expect(await r.text()).toBe("Not Found");
    }
    expect(await contar(t, "from control.sesion"), "no nace ninguna sesión").toBe(sesiones);
  });

  describe("en el sistema", () => {
    let duena: NegocioDelSistema;
    beforeAll(async () => {
      duena = await negocioDelSistema(e);
    });

    it("RF-TAL-01: control: quien tiene el sistema entra por el flujo con código y nace la sesión", async () => {
      const n = new NavegadorDelSistema(e.app);
      const r = await n.entrarAlSistema(google, duena.p);
      expect(r.status).toBe(302);
      expect(n.cookies.has(COOKIE_DEL_SISTEMA)).toBe(true);
      expect(n.cuenta).toBe(duena.cuenta);
    });

    it("RF-TAL-01: un pase suelto de quien tiene el sistema no abre una sesión", async () => {
      await rechaza(e, "sistema", duena.p, COOKIE_DEL_SISTEMA);
    });
  });
});
