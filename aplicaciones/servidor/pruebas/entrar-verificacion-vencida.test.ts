// RF-TAL-01, el caso que faltaba: una verificación de entrada vencida no abre la
// sesión. La ya usada la prueba entrar.test.ts; aquí, la que pasó sus 10 minutos
// sin usarse (alguien dejó la pestaña de Google abierta y volvió después).
// Va en un archivo aparte, y por el servidor entero, para que la prueba falle si
// cualquier capa deja de mirar el plazo. Desde R32 la verificación viaja cifrada
// en una cookie y no en la base: la prueba adelanta el reloj.

import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import {
  COOKIE,
  COOKIE_DE_LA_ENTRADA,
  Navegador,
  ORIGEN,
  perfil,
  permitirAlta,
  type Servidor,
  servidorEnPGlite,
} from "./apoyo.ts";

let google: GoogleFalso;
let s: Servidor & { pg: PGlite };

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});
beforeEach(async () => {
  s = await servidorEnPGlite();
});

/** Como dueño de la base: PGlite es superusuario, y el servidor deja su sesión en el rol de Better Auth. */
async function comoDueno<T>(fn: () => Promise<T>): Promise<T> {
  await s.pg.exec("reset role");
  try {
    return await fn();
  } finally {
    await s.pg.exec("set role coddvisor_autenticacion");
  }
}
const contar = (sql: string) =>
  comoDueno(async () =>
    Number((await s.pg.query<{ n: string }>(`select count(*) as n ${sql}`)).rows[0]?.n),
  );

/** Empieza la entrada y devuelve cómo volver de Google: el navegador con sus cookies y el state. */
async function empezar(correo: string, perfilDeGoogle: ReturnType<typeof perfil>) {
  await comoDueno(() => permitirAlta((q, p) => s.pg.query(q, p), correo));
  const n = new Navegador(s.app);
  const inicio = await n.pedir("/api/auth/sign-in/social", {
    method: "POST",
    body: JSON.stringify({ provider: "google", callbackURL: "/", disableRedirect: true }),
  });
  expect(inicio.status).toBe(200);
  const state = new URL(((await inicio.json()) as { url: string }).url).searchParams.get("state");
  const volver = () =>
    n.pedir(
      `/api/auth/callback/google?code=${encodeURIComponent(google.codigoPara(perfilDeGoogle))}&state=${encodeURIComponent(state ?? "")}`,
    );
  return { n, volver };
}

/** Adelanta el reloj: todo lo que mira la hora (el servidor, el Google falso) ve la misma. */
const pasanMinutos = (minutos: number) => {
  vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + minutos * 60_000 });
  onTestFinished(() => void vi.useRealTimers());
};

describe("RF-TAL-01: una verificación de entrada vencida no abre la sesión", () => {
  it("RF-TAL-01: a los 9 minutos de empezar, quien vuelve de Google entra", async () => {
    // Es también el control de la de abajo: el mismo camino, con el reloj
    // adelantado, entra si no venció. Sin él, la otra pasaría también si la
    // entrada estuviera rota por cualquier otro motivo.
    const vigente = perfil();
    const a = await empezar(vigente.email, vigente);
    pasanMinutos(9);
    await a.volver();
    expect(a.n.cookies.has(COOKIE)).toBe(true);
    expect(await contar("from control.sesion")).toBe(1);
  });

  it("RF-TAL-01: a los 11 minutos no abre la sesión ni crea la cuenta, aunque la cookie siga puesta", async () => {
    const vencida = perfil();
    const b = await empezar(vencida.email, vencida);
    pasanMinutos(11);
    // Un navegador ya la habría soltado a los 10 (Max-Age). El plazo va también
    // adentro, cifrado: guardarla a mano no lo alarga.
    expect(b.n.cookies.has(COOKIE_DE_LA_ENTRADA)).toBe(true);
    const regreso = await b.volver();

    // No abre sesión: ni cookie de la sesión en el navegador ni en la respuesta.
    expect(b.n.cookies.has(COOKIE)).toBe(false);
    expect(
      regreso.headers
        .getSetCookie()
        .some((c) => c.startsWith(`${COOKIE}=`) && !c.startsWith(`${COOKIE}=;`)),
    ).toBe(false);
    // Vuelve a entrar, en el origen de Talento, con el código de una entrada que ya no vale.
    const ubicacion = new URL(regreso.headers.get("location") ?? "", ORIGEN);
    expect(ubicacion.origin).toBe(ORIGEN);
    expect(ubicacion.searchParams.get("error")).toBe("state_mismatch");
    // No nació la cuenta ni ninguna sesión.
    expect(await contar("from control.sesion")).toBe(0);
    expect(await contar("from control.cuenta")).toBe(0);
    // Y sin sesión, lo privado sigue cerrado para ese navegador.
    expect((await b.n.pedir("/api/cuenta")).status).toBe(401);
  });
});
