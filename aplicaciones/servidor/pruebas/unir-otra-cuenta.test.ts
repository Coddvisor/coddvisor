// RF-TAL-01 (R32, punto 4): unir otra cuenta de Google no existe. Ninguna
// pantalla la usa y unir cuentas por correo ya está apagado
// (accountLinking), pero la ruta de Better Auth seguía abierta: con la sesión
// abierta respondía 200 y dejaba una verificación de entrada, con el correo de
// la persona, que nunca se borraba (desde R32, lo de una entrada va en una
// cookie y no en la base). Talento y el sistema montan la misma
// identidad: la ruta no existe en ninguno de los dos (el sistema lo cubre
// RF-NEG-01, como dice R32). Si una función une cuentas a propósito (el plan
// de correo y contraseña deja para otra función sumarle Google a una cuenta
// de contraseña), esta prueba cambia a la vista, con esa función.

import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { COOKIE_DEL_SISTEMA } from "../src/sistema.ts";
import { COOKIE, Navegador, perfil, permitirAlta } from "./apoyo.ts";
import { escenarioDelSistemaEnPGlite, negocioDelSistema } from "./sistema-apoyo.ts";

let google: GoogleFalso;
let e: Awaited<ReturnType<typeof escenarioDelSistemaEnPGlite>>;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  e = await escenarioDelSistemaEnPGlite(google);
});
afterAll(async () => {
  await e?.s.pg.close();
  vi.unstubAllGlobals();
  await google.cerrar();
});

/** Las verificaciones de entrada, leídas como dueño de la base. */
const verificaciones = () => e.dueno<{ valor: string }>("select valor from control.verificacion");

/** Pide unir otra cuenta de Google con la sesión abierta y dice qué quedó en la base y en el navegador. */
async function unirOtraCuenta(n: Navegador, correo: string) {
  const antes = (await verificaciones()).length;
  const r = await n.pedir("/api/auth/link-social", {
    method: "POST",
    body: JSON.stringify({ provider: "google", callbackURL: "/", disableRedirect: true }),
  });
  const despues = await verificaciones();
  return {
    estado: r.status,
    nuevas: despues.length - antes,
    conSuCorreo: despues.filter((v) => v.valor.includes(correo)).length,
    // Desde R32 lo de una entrada va en su cookie: si la ruta volviera a abrirse,
    // la base no lo mostraría y la cookie sí.
    empezo: r.headers.getSetCookie().some((c) => c.includes(".oauth_state=")),
  };
}

describe("RF-TAL-01: unir otra cuenta de Google no existe", () => {
  it("RF-TAL-01: en Talento, con la sesión abierta, POST /api/auth/link-social responde 404 y no guarda ninguna verificación", async () => {
    const p = perfil();
    await permitirAlta((q, v) => e.dueno(q, v), p.email);
    const n = new Navegador(e.talento);
    // Control: la sesión está abierta.
    expect((await n.entrar(google, p)).status).toBe(302);
    expect(n.cookies.has(COOKIE)).toBe(true);

    expect(await unirOtraCuenta(n, p.email)).toEqual({
      estado: 404,
      nuevas: 0,
      conSuCorreo: 0,
      empezo: false,
    });
  });
});

describe("RF-NEG-01: en el sistema tampoco existe unir otra cuenta de Google", () => {
  it("RF-NEG-01: en el sistema, con la sesión abierta, POST /api/auth/link-social responde 404 y no guarda ninguna verificación", async () => {
    const duena = await negocioDelSistema(e);
    // Control: la sesión del sistema está abierta.
    expect(duena.n.cookies.has(COOKIE_DEL_SISTEMA)).toBe(true);
    expect((await duena.n.pedir("/api/cuenta")).status).toBe(200);

    expect(await unirOtraCuenta(duena.n, duena.p.email)).toEqual({
      estado: 404,
      nuevas: 0,
      conSuCorreo: 0,
      empezo: false,
    });
  });
});
