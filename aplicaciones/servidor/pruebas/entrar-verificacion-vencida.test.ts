// RF-TAL-01, el caso que faltaba: una verificación de entrada vencida no abre la
// sesión. La ya usada la prueba entrar.test.ts; aquí, la que pasó sus 10 minutos
// sin usarse (alguien dejó la pestaña de Google abierta y volvió después).
// Va en un archivo aparte, y por el servidor entero, para que la prueba falle si
// cualquier capa (Better Auth, el adaptador o la tabla) deja de mirar el plazo.

import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  COOKIE,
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

describe("RF-TAL-01: una verificación de entrada vencida no abre la sesión", () => {
  it("RF-TAL-01: la verificación vigente abre la sesión (control) y la que venció no la abre ni crea la cuenta", async () => {
    // Control: el mismo camino, sin dejar vencer la verificación, sí entra.
    // Sin este control, la prueba de abajo pasaría también si la entrada
    // estuviera rota por cualquier otro motivo.
    const vigente = perfil();
    const a = await empezar(vigente.email, vigente);
    await a.volver();
    expect(a.n.cookies.has(COOKIE)).toBe(true);
    expect(await contar("from control.sesion")).toBe(1);

    // La que venció: pasaron 11 minutos entre pedir la entrada y volver de
    // Google. Better Auth mira el plazo que lleva el valor guardado (su
    // «expiresAt», en milisegundos), y la base guarda el mismo plazo en
    // vence_en: la prueba corre los dos hacia atrás, como lo haría el reloj.
    const vencida = perfil();
    const b = await empezar(vencida.email, vencida);
    expect(await contar("from control.verificacion where estado = 'activo'")).toBe(1);
    await comoDueno(() =>
      s.pg.query(
        `update control.verificacion
            set vence_en = vence_en - interval '11 minutes',
                valor = (valor::jsonb || jsonb_build_object(
                  'expiresAt', ((valor::jsonb ->> 'expiresAt')::bigint - 660000))
                )::text
          where estado = 'activo'`,
      ),
    );
    const regreso = await b.volver();

    // No abre sesión: ni cookie de la sesión en el navegador ni en la respuesta.
    expect(b.n.cookies.has(COOKIE)).toBe(false);
    expect(
      regreso.headers
        .getSetCookie()
        .some((c) => c.startsWith(`${COOKIE}=`) && !c.startsWith(`${COOKIE}=;`)),
    ).toBe(false);
    // Y el regreso sigue yendo al origen de Talento, nunca a otro sitio.
    expect(new URL(regreso.headers.get("location") ?? "", ORIGEN).origin).toBe(ORIGEN);
    // No nació la cuenta de la segunda persona ni quedó una segunda sesión.
    expect(await contar("from control.sesion")).toBe(1);
    expect(await contar("from control.cuenta")).toBe(1);
    // Y sin sesión, lo privado sigue cerrado para ese navegador.
    expect((await b.n.pedir("/api/cuenta")).status).toBe(401);
  });
});
