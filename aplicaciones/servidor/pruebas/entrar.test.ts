// Entrar por el servidor, de punta a punta: la cookie, el regreso, el origen y
// la cuenta sin negocio.

import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { texto } from "@coddvisor/textos";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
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
const alta = (correo: string) => comoDueno(() => permitirAlta((q, p) => s.pg.query(q, p), correo));

describe("RF-TAL-01: entrar por el servidor", () => {
  it("RF-TAL-01: entrar crea la cuenta, deja la cookie __Host-coddvisor-talento HttpOnly, Secure, SameSite=Lax, Path=/ y sin Domain, y no abre negocio", async () => {
    const p = perfil();
    await alta(p.email);
    const n = new Navegador(s.app);
    const r = await n.entrar(google, p);
    expect(r.status).toBe(302);
    expect(new URL(r.headers.get("location") ?? "", ORIGEN).origin).toBe(ORIGEN);
    const cookie = n.ultimasCookies.find((c) => c.startsWith(`${COOKIE}=`)) ?? "";
    const atributos = cookie.split(";").map((a) => a.trim().toLowerCase());
    expect(atributos).toEqual(
      expect.arrayContaining(["httponly", "secure", "samesite=lax", "path=/"]),
    );
    expect(atributos.some((a) => a.startsWith("domain"))).toBe(false);
    // Nació la cuenta y nada más: ningún negocio ni membresía.
    expect(await contar("from control.cuenta")).toBe(1);
    expect(await contar("from nucleo.tenant")).toBe(0);
    expect(await contar("from identidad.membresia")).toBe(0);
    // Y la cuenta responde quién es, sin negocio activo.
    const cuenta = await n.pedir("/api/cuenta");
    expect(cuenta.status).toBe(200);
    expect(await cuenta.json()).toMatchObject({ correo: p.email, negocioActivo: null });
  });

  it("RF-TAL-01: la misma vuelta de Google, presentada otra vez, no abre otra sesión y el regreso solo va al origen de Talento", async () => {
    const p = perfil();
    await alta(p.email);
    const n = new Navegador(s.app);
    const inicio = await n.pedir("/api/auth/sign-in/social", {
      method: "POST",
      body: JSON.stringify({ provider: "google", callbackURL: "/", disableRedirect: true }),
    });
    const state = new URL(((await inicio.json()) as { url: string }).url).searchParams.get("state");
    const cookiesDeInicio = new Map(n.cookies);
    // Una sola vuelta de Google: el mismo código y el mismo state.
    const vuelta = `/api/auth/callback/google?code=${google.codigoPara(p)}&state=${state}`;
    const abreSesion = (r: Response) =>
      r.headers
        .getSetCookie()
        .some((c) => c.startsWith(`${COOKIE}=`) && !c.startsWith(`${COOKIE}=;`));
    expect(abreSesion(await n.pedir(vuelta))).toBe(true);
    // Otra vez con el navegador: al volver soltó la cookie de la entrada.
    expect(n.cookies.has(COOKIE_DE_LA_ENTRADA)).toBe(false);
    expect(abreSesion(await n.pedir(vuelta))).toBe(false);
    // Y con la cookie copiada a mano: Google da cada código para una sola vez.
    expect(cookiesDeInicio.has(COOKIE_DE_LA_ENTRADA)).toBe(true);
    n.cookies.clear();
    for (const [k, v] of cookiesDeInicio) n.cookies.set(k, v);
    const segunda = await n.pedir(vuelta);
    expect(abreSesion(segunda)).toBe(false);
    expect(n.cookies.has(COOKIE)).toBe(false);
    expect(new URL(segunda.headers.get("location") ?? "", ORIGEN).origin).toBe(ORIGEN);
    expect(await contar("from control.sesion")).toBe(1);
    // Pedir volver a otro sitio se rechaza antes de ir a Google.
    for (const ajeno of ["https://malo.example/robar", "//malo.example/robar"]) {
      const r = await new Navegador(s.app).pedir("/api/auth/sign-in/social", {
        method: "POST",
        body: JSON.stringify({ provider: "google", callbackURL: ajeno, disableRedirect: true }),
      });
      expect(r.status, ajeno).toBe(403);
    }
  });

  // R30: quien tocó Postular sin cuenta vuelve a ese aviso, también si Google falla.
  it("RF-TAL-08 y RF-TAL-01: vuelve al aviso con el paso de postular, y con un error, a la entrada con su aviso", async () => {
    const aviso = "0193f7a2-0000-7000-8000-000000000001";
    const p = perfil();
    await alta(p.email);
    const pedir = async (n: Navegador, cuerpo: Record<string, string>) =>
      n.pedir("/api/auth/sign-in/social", {
        method: "POST",
        body: JSON.stringify({
          provider: "google",
          callbackURL: `/trabajos/${aviso}?postular=1`,
          errorCallbackURL: `/entrar?aviso=${aviso}`,
          disableRedirect: true,
          ...cuerpo,
        }),
      });
    const estadoDe = async (r: Response) =>
      new URL(((await r.json()) as { url: string }).url).searchParams.get("state");
    const destino = (r: Response) => new URL(r.headers.get("location") ?? "", ORIGEN);

    const n = new Navegador(s.app);
    const state = await estadoDe(await pedir(n, {}));
    const bien = destino(
      await n.pedir(`/api/auth/callback/google?code=${google.codigoPara(p)}&state=${state}`),
    );
    expect(bien.origin + bien.pathname + bien.search).toBe(
      `${ORIGEN}/trabajos/${aviso}?postular=1`,
    );
    expect(n.cookies.has(COOKIE)).toBe(true);

    const otro = new Navegador(s.app);
    const cancelado = destino(
      await otro.pedir(
        `/api/auth/callback/google?error=access_denied&state=${await estadoDe(await pedir(otro, {}))}`,
      ),
    );
    expect(cancelado.origin + cancelado.pathname).toBe(`${ORIGEN}/entrar`);
    expect(cancelado.searchParams.get("aviso")).toBe(aviso);
    expect(cancelado.searchParams.get("error")).toBeTruthy();

    // Aunque la web se equivocara, el servidor no vuelve a otro sitio, ni con error.
    for (const ajeno of ["https://malo.example/robar", "//malo.example/robar", "/\\malo.example"])
      for (const campo of ["callbackURL", "errorCallbackURL"])
        expect((await pedir(new Navegador(s.app), { [campo]: ajeno })).status, ajeno).toBe(403);
  });

  it("RF-TAL-01: un pedido que cambia algo sin el origen de Talento se rechaza; sin sesión, /api/cuenta responde 401 con su clave", async () => {
    const sinSesion = await new Navegador(s.app).pedir("/api/cuenta");
    expect(sinSesion.status).toBe(401);
    expect(sinSesion.headers.get("content-type")).toContain("application/problem+json");
    const problema = (await sinSesion.json()) as { clave: string; status: number };
    expect(problema).toMatchObject({ status: 401, clave: "identidad.errores.sin_sesion" });
    expect(texto(problema.clave)).toBeTruthy();

    const p = perfil();
    await alta(p.email);
    const n = new Navegador(s.app);
    await n.entrar(google, p);
    for (const origen of [undefined, "https://malo.example", "null"]) {
      const r = await n.pedir("/api/negocios", {
        method: "POST",
        body: JSON.stringify({}),
        sinOrigen: origen === undefined,
        ...(origen === undefined ? {} : { headers: { origin: origen } }),
      });
      expect(r.status, String(origen)).toBe(403);
      expect(((await r.json()) as { clave: string }).clave).toBe("identidad.errores.otro_origen");
    }
    // Salir también es un cambio: sin el origen, tampoco.
    const salir = await n.pedir("/api/auth/sign-out", { method: "POST", sinOrigen: true });
    expect(salir.status).toBe(403);
  });

  it("RF-TAL-01: lo privado no se guarda en caché", async () => {
    for (const ruta of ["/api/cuenta", "/api/salud", "/api/auth/get-session"]) {
      const r = await new Navegador(s.app).pedir(ruta);
      expect(r.headers.get("cache-control"), ruta).toBe("private, no-store");
    }
  });
});
