// Entrar con Google por Better Auth 1.7.30, sobre las tablas de verdad de la
// base. Las pruebas que nombran RF-TAL-01 son las de la rebanada R1; las demás
// son el contrato de Better Auth que salió del ensayo de seis condiciones
// (identidad.md, «Entrar»): si una versión nueva lo rompe, falla aquí.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { texto } from "@coddvisor/textos";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { claveDelErrorAlEntrar } from "../contratos/publico.ts";
import { resumir } from "../servidor/adaptador.ts";
import type { Autenticacion, EntradaDeLaAplicacion } from "../servidor/autenticacion.ts";
import {
  autenticacionDePrueba,
  baseDeEntrada,
  comoAdmin,
  cuentaDe,
  entrar,
  NOMBRE_DE_LA_COOKIE,
  negocioDePrueba,
  ORIGEN,
  pedirEntrada,
  perfil,
  permitirAlta,
  SISTEMA,
  sesionActual,
  TALENTO,
} from "./apoyo.ts";
import { type GoogleFalso, iniciarGoogleFalso } from "./google-falso.ts";

const version = (p: string) =>
  (
    JSON.parse(
      readFileSync(new URL(`../node_modules/${p}/package.json`, import.meta.url), "utf8"),
    ) as { version: string }
  ).version;
const UUIDV7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

let google: GoogleFalso;
let pg: PGlite;
let auth: Autenticacion;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});
beforeEach(async () => {
  pg = await baseDeEntrada();
  auth = autenticacionDePrueba(pg);
});

const filas = <T = Record<string, unknown>>(sql: string, p: unknown[] = []) =>
  comoAdmin(pg, async () => (await pg.query<T>(sql, p)).rows);

/** Una verificación vigente, puesta por el dueño de la base. */
const sembrarVerificacion = (identificador: string) =>
  filas(
    "insert into control.verificacion (id, identificador, valor, vence_en) values (nucleo.uuid_nuevo(), $1, 'valor', now() + interval '10 minutes')",
    [identificador],
  );
/** Como Better Auth guarda el identificador con storeIdentifier: "hashed": SHA-256 en base64url. */
const resumirIdentificador = (identificador: string) =>
  createHash("sha256").update(identificador).digest("base64url");

/** Todo lo que hay en control, como texto, para buscar lo que no debe estar. */
const volcado = async () => {
  const tablas = await filas<{ t: string }>(
    "select table_name as t from information_schema.tables where table_schema = 'control'",
  );
  let todo = "";
  for (const { t } of tablas) todo += JSON.stringify(await filas(`select * from control.${t}`));
  return todo;
};

/** Lo que deja empezar a entrar: la única cookie y lo que dice de ella. */
const COOKIE_DE_LA_ENTRADA = `__Host-${TALENTO.cookie.prefijo}.oauth_state`;

/** Empieza a entrar con los regresos más largos que manda la web y revisa la cookie que queda. */
async function revisarLaCookieDeLaEntrada(aplicacion: EntradaDeLaAplicacion) {
  const inicio = await autenticacionDePrueba(pg, true, aplicacion).handler(
    new Request(`${aplicacion.origen}/api/auth/sign-in/social`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: aplicacion.origen },
      body: JSON.stringify({
        provider: "google",
        callbackURL: "/invitacion",
        errorCallbackURL: "/para-negocios",
        disableRedirect: true,
      }),
    }),
  );
  expect(inicio.status).toBe(200);
  const state = new URL(((await inicio.json()) as { url: string }).url).searchParams.get("state");
  const cookies = inicio.headers.getSetCookie();
  expect(cookies.map((c) => c.split("=")[0])).toEqual([
    `__Host-${aplicacion.cookie.prefijo}.oauth_state`,
  ]);
  const [par = "", ...atributos] = (cookies[0] ?? "").split(";").map((a) => a.trim());
  expect(new Set(atributos.map((a) => a.toLowerCase()))).toEqual(
    new Set(["max-age=600", "path=/", "httponly", "secure", "samesite=lax"]),
  );
  // El navegador descarta una cookie de más de 4096.
  expect(par.length).toBeLessThan(4096);
  // Va cifrada: ni tal cual ni en hexadecimal se lee lo que lleva.
  const valor = decodeURIComponent(par.slice(par.indexOf("=") + 1));
  expect(state).toBeTruthy();
  for (const v of [valor, Buffer.from(valor, "hex").toString("latin1"), deBase64(valor)])
    for (const secreto of [state ?? "", "codeVerifier", "oauthState", "/invitacion"])
      expect(v.includes(secreto)).toBe(false);
}
const deBase64 = (v: string) => Buffer.from(v, "base64url").toString("latin1");

describe("R32: empezar a entrar no escribe en la base", () => {
  test("RF-TAL-01: en Talento, empezar a entrar, termine o no, no deja ninguna verificación en la base", async () => {
    // Quien empieza y se arrepiente.
    expect((await pedirEntrada(auth)).status).toBe(200);
    expect(await filas("select 1 from control.verificacion")).toEqual([]);
    // Quien entra entero.
    const p = perfil();
    await permitirAlta(pg, p.email);
    expect((await entrar(auth, google, p)).cookieDeSesion).not.toBeNull();
    expect(await filas("select 1 from control.verificacion")).toEqual([]);
  });

  test("RF-NEG-01: en el sistema, empezar a entrar, termine o no, no deja ninguna verificación en la base", async () => {
    const p = perfil();
    await permitirAlta(pg, p.email);
    await entrar(auth, google, p); // la cuenta nace en Talento
    await negocioDePrueba(pg, await cuentaDe(pg, p.email));
    const sistema = autenticacionDePrueba(pg, true, SISTEMA);
    expect((await pedirEntrada(sistema, "/", SISTEMA)).status).toBe(200);
    expect((await entrar(sistema, google, p, SISTEMA)).cookieDeSesion).not.toBeNull();
    expect(await filas("select 1 from control.verificacion")).toEqual([]);
  });

  test("RF-TAL-01: la cookie de la entrada de Talento es __Host-, HttpOnly, Secure, SameSite=Lax, sin Domain, dura 10 minutos y va cifrada", () =>
    revisarLaCookieDeLaEntrada(TALENTO));

  test("RF-NEG-01: la cookie de la entrada del sistema es igual, con su propio nombre", () =>
    revisarLaCookieDeLaEntrada(SISTEMA));
});

describe("RF-TAL-01: entrar con Google", () => {
  test("RF-TAL-01: el mismo id de Google con otro correo es la misma cuenta", async () => {
    const p = perfil();
    await permitirAlta(pg, p.email);
    const a = await entrar(auth, google, p);
    const b = await entrar(auth, google, { ...p, email: `otro-${p.email}` });
    expect(b.cookieDeSesion).not.toBeNull();
    const ua = await sesionActual(auth, a.cookieDeSesion ?? "");
    const ub = await sesionActual(auth, b.cookieDeSesion ?? "");
    expect(ub?.user.id).toBe(ua?.user.id);
    expect((await filas("select 1 from control.cuenta")).length).toBe(1);
  });

  test("RF-TAL-01: el mismo correo con otro id de Google no se une", async () => {
    const p = perfil();
    await permitirAlta(pg, p.email);
    await entrar(auth, google, p);
    const otro = await entrar(auth, google, { ...p, sub: `sub-otro-${crypto.randomUUID()}` });
    expect(otro.cookieDeSesion).toBeNull();
    // Vuelve a la pantalla de entrar de Talento con su código...
    const ubicacion = new URL(otro.ubicacion ?? "", ORIGEN);
    expect(ubicacion.origin).toBe(ORIGEN);
    expect(ubicacion.pathname).toBe("/entrar");
    const codigo = ubicacion.searchParams.get("error");
    expect(codigo).toBe("account_not_linked");
    // ...y la pantalla tiene un texto claro que le dice que escriba a soporte.
    expect(texto(claveDelErrorAlEntrar(codigo))).toMatch(/soporte/i);
    // No se creó otra cuenta ni se unió el nuevo identificador.
    expect(await filas("select id_en_proveedor from control.proveedor_cuenta")).toEqual([
      { id_en_proveedor: p.sub },
    ]);
    expect((await filas("select 1 from control.cuenta")).length).toBe(1);
    expect((await filas("select 1 from control.sesion")).length).toBe(1);
  });

  test("RF-TAL-01: sin alta permitida, con el alta vencida o con el correo sin verificar, no nace la cuenta", async () => {
    const e = await entrar(auth, google, perfil());
    expect(e.cookieDeSesion).toBeNull();
    expect(new URL(e.ubicacion ?? "", ORIGEN).searchParams.get("error")).toBe(
      "unable_to_create_user",
    );
    const vencida = perfil();
    await permitirAlta(
      pg,
      vencida.email,
      new Date(Date.now() - 86_400_000),
      new Date(Date.now() - 60_000),
    );
    expect((await entrar(auth, google, vencida)).cookieDeSesion).toBeNull();
    const sinVerificar = perfil({ email_verified: false });
    await permitirAlta(pg, sinVerificar.email);
    expect((await entrar(auth, google, sinVerificar)).cookieDeSesion).toBeNull();
    expect(await filas("select 1 from control.cuenta")).toEqual([]);
    expect(await filas("select 1 from control.proveedor_cuenta")).toEqual([]);
  });

  test("RF-TAL-01: no se guarda ningún token de Google y la sesión se guarda resumida", async () => {
    const p = perfil();
    await permitirAlta(pg, p.email);
    const e = await entrar(auth, google, p);
    await entrar(auth, google, p); // la segunda entrada: el camino que actualiza
    const todo = await volcado();
    expect(todo).not.toMatch(/acceso-|renovacion-|eyJ/); // access, refresh e id_token
    const columnasDeToken = await filas(
      "select column_name from information_schema.columns where table_schema = 'control' and column_name like '%token%' and column_name <> 'token_resumido'",
    );
    expect(columnasDeToken).toEqual([]);
    // La base guarda el SHA-256 del token y nunca el token.
    const token = decodeURIComponent(e.cookieDeSesion?.split("=")[1] ?? "").split(".")[0] ?? "";
    expect(token).not.toBe("");
    const resumenes = await filas<{ token_resumido: string }>(
      "select token_resumido from control.sesion",
    );
    expect(resumenes.map((s) => s.token_resumido)).toContain(resumir(token));
    expect(todo).not.toContain(token);
    // Con la cookie verdadera, la sesión sirve; con el resumen robado, no.
    expect((await sesionActual(auth, e.cookieDeSesion ?? ""))?.user.email).toBe(p.email);
    const ctx = await auth.$context;
    expect(await ctx.internalAdapter.findSession(resumir(token))).toBeNull();
  });

  test("RF-TAL-01: la cookie de la sesión es __Host-coddvisor-talento, HttpOnly, Secure, SameSite=Lax, Path=/ y sin Domain", async () => {
    const p = perfil();
    await permitirAlta(pg, p.email);
    const e = await entrar(auth, google, p);
    const cookie = e.cookies.find((c) => c.startsWith(`${NOMBRE_DE_LA_COOKIE}=`)) ?? "";
    const atributos = cookie.split(";").map((a) => a.trim().toLowerCase());
    expect(atributos).toContain("httponly");
    expect(atributos).toContain("secure");
    expect(atributos).toContain("samesite=lax");
    expect(atributos).toContain("path=/");
    expect(atributos.some((a) => a.startsWith("domain"))).toBe(false);
    // Ninguna cookie de la entrada lleva Domain ni sale sin Secure.
    for (const c of e.cookies) {
      const a = c.toLowerCase();
      expect(a, c).not.toMatch(/;\s*domain=/);
      expect(a, c).toMatch(/;\s*secure/);
    }
  });

  test("RF-TAL-01: la misma vuelta de Google no abre otra sesión y el regreso solo va al origen de Talento", async () => {
    const p = perfil();
    await permitirAlta(pg, p.email);
    const inicio = await pedirEntrada(auth);
    const { url } = (await inicio.json()) as { url: string };
    const state = new URL(url).searchParams.get("state") ?? "";
    const cookie = inicio.headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .join("; ");
    // Una sola vuelta: el mismo código y el mismo state, las veces que se presente.
    const vuelta = `${ORIGEN}/api/auth/callback/google?code=${google.codigoPara(p)}&state=${state}`;
    const volver = (headers: Record<string, string>) =>
      auth.handler(new Request(vuelta, { headers }));
    const abre = (r: Response) =>
      r.headers
        .getSetCookie()
        .some(
          (c) =>
            c.startsWith(`${NOMBRE_DE_LA_COOKIE}=`) && !c.startsWith(`${NOMBRE_DE_LA_COOKIE}=;`),
        );
    const primera = await volver({ cookie });
    expect(abre(primera)).toBe(true);
    expect(new URL(primera.headers.get("location") ?? "", ORIGEN).origin).toBe(ORIGEN);
    // Al volver, la cookie de la entrada se quita del navegador.
    expect(
      primera.headers
        .getSetCookie()
        .some((c) => c.startsWith(`${COOKIE_DE_LA_ENTRADA}=;`) && /max-age=0/i.test(c)),
    ).toBe(true);
    // Con el navegador, que ya no la tiene; y con la cookie copiada a mano, que
    // Google rechaza porque da cada código para una sola vez (R32, decisión 2).
    expect(abre(await volver({}))).toBe(false);
    const copiada = await volver({ cookie });
    expect(abre(copiada)).toBe(false);
    expect(new URL(copiada.headers.get("location") ?? "", ORIGEN).searchParams.get("error")).toBe(
      "invalid_code",
    );
    expect((await filas("select 1 from control.sesion")).length).toBe(1);
    // Un regreso a otro sitio no se acepta: ni siquiera se pide a Google.
    for (const ajeno of ["https://malo.example/robar", "//malo.example/robar"]) {
      const r = await pedirEntrada(auth, ajeno);
      expect(r.status, ajeno).toBeGreaterThanOrEqual(400);
    }
  });
});

describe("Contrato de Better Auth 1.7.30 (el ensayo de las seis condiciones)", () => {
  test("las versiones son las del ensayo", () => {
    expect(version("drizzle-orm")).toMatch(/^0\.45\./);
    expect(version("better-auth")).toBe("1.7.30");
    expect(version("@better-auth/core")).toBe("1.7.30");
  });

  test("1. escribe solo en control, en tablas y columnas en español", async () => {
    const p = perfil();
    await permitirAlta(pg, p.email);
    const e = await entrar(auth, google, p);
    expect(e.cookieDeSesion).not.toBeNull();
    const columnas = await filas<{ t: string; c: string }>(
      "select table_name as t, column_name as c from information_schema.columns where table_schema = 'control' order by 1, 2",
    );
    const ingles =
      /(^|_)(user|session|account|verification|token|email|name|image|created|updated|expires|provider|identifier|value|scope|password|ip|userid|access|refresh|at|id_token)(_|$)/i;
    const permitidas = new Set(["token_resumido", "direccion_ip"]);
    expect(
      columnas.filter(({ c }) => !permitidas.has(c) && (ingles.test(c) || /[A-Z]/.test(c))),
    ).toEqual([]);
    for (const t of ["cuenta", "proveedor_cuenta", "sesion"]) {
      expect((await filas(`select 1 from control.${t}`)).length, t).toBe(1);
    }
    // La entrada web no usa la tabla de las verificaciones (R32).
    expect(await filas("select 1 from control.verificacion")).toEqual([]);
  });

  test("2. los ids que crea son UUIDv7 y ninguna clave foránea de control es cascade", async () => {
    const p = perfil();
    await permitirAlta(pg, p.email);
    await entrar(auth, google, p);
    // control.verificacion no va: entrar no deja filas en ella (R32).
    for (const t of ["cuenta", "proveedor_cuenta", "sesion"]) {
      const ids = await filas<{ id: string }>(`select id::text as id from control.${t}`);
      expect(ids.length, t).toBe(1);
      for (const { id } of ids) expect(id).toMatch(UUIDV7);
    }
    const claves = await filas<{ al_borrar: string }>(
      "select confdeltype as al_borrar from pg_constraint where contype = 'f' and connamespace = 'control'::regnamespace",
    );
    expect(claves.length).toBeGreaterThan(0);
    expect(claves.filter((c) => c.al_borrar !== "r")).toEqual([]);
  });

  test("3. pide solo openid, email y profile, con PKCE S256 y sin acceso sin conexión", async () => {
    const p = perfil();
    await permitirAlta(pg, p.email);
    const e = await entrar(auth, google, p);
    const q = e.urlDeGoogle.searchParams;
    expect(new Set(q.get("scope")?.split(" "))).toEqual(new Set(["openid", "email", "profile"]));
    expect(q.get("code_challenge_method")).toBe("S256");
    expect(q.get("code_challenge")).toBeTruthy();
    expect(q.get("access_type")).toBeNull();
    expect(q.get("include_granted_scopes")).toBeNull();
    expect(google.pedidosDeToken.at(-1)?.get("code_verifier")).toBeTruthy();
  });

  test("4. al salir, la sesión pasa a eliminada y la cookie deja de servir", async () => {
    const p = perfil();
    await permitirAlta(pg, p.email);
    const e = await entrar(auth, google, p);
    const salir = await auth.handler(
      new Request(`${ORIGEN}/api/auth/sign-out`, {
        method: "POST",
        headers: { cookie: e.cookieDeSesion ?? "", origin: ORIGEN },
      }),
    );
    expect(salir.status).toBe(200);
    expect(await filas("select estado from control.sesion")).toEqual([{ estado: "eliminado" }]);
    expect(await sesionActual(auth, e.cookieDeSesion ?? "")).toBeNull();
  });

  test("4. cerrar todas las sesiones las deja eliminadas, sin borrar filas", async () => {
    const p = perfil();
    await permitirAlta(pg, p.email);
    const a = await entrar(auth, google, p);
    await entrar(auth, google, p);
    const r = await auth.handler(
      new Request(`${ORIGEN}/api/auth/revoke-sessions`, {
        method: "POST",
        headers: { cookie: a.cookieDeSesion ?? "", origin: ORIGEN },
      }),
    );
    expect(r.status).toBe(200);
    expect(await filas("select estado from control.sesion")).toEqual([
      { estado: "eliminado" },
      { estado: "eliminado" },
    ]);
  });

  test("6. delete falla en cada tabla, con el rol de Better Auth y con el dueño", async () => {
    const p = perfil();
    await permitirAlta(pg, p.email);
    await entrar(auth, google, p);
    // Entrar ya no deja una verificación (R32), y el candado mira fila por fila.
    await sembrarVerificacion("sembrada");
    for (const t of ["cuenta", "proveedor_cuenta", "sesion", "verificacion"]) {
      await expect(pg.query(`delete from control.${t}`)).rejects.toMatchObject({ code: "42501" });
      await comoAdmin(pg, () =>
        expect(pg.query(`delete from control.${t}`)).rejects.toMatchObject({ code: "CV033" }),
      );
    }
  });

  test("6. deleteUser está apagado: la ruta se niega y la cuenta sigue activa", async () => {
    const p = perfil();
    await permitirAlta(pg, p.email);
    const e = await entrar(auth, google, p);
    const r = await auth.handler(
      new Request(`${ORIGEN}/api/auth/delete-user`, {
        method: "POST",
        headers: {
          cookie: e.cookieDeSesion ?? "",
          origin: ORIGEN,
          "content-type": "application/json",
        },
        body: "{}",
      }),
    );
    expect(r.status).toBeGreaterThanOrEqual(400);
    expect(await filas("select estado from control.cuenta")).toEqual([{ estado: "activo" }]);
  });

  test("6. sin el adaptador envuelto, Better Auth intenta borrar y la base lo detiene", async () => {
    // Entrar ya no borra ninguna verificación (R32): se le pide el borrado directo.
    const borrarCon = async (a: Autenticacion, identificador: string) =>
      (await a.$context).internalAdapter.deleteVerificationByIdentifier(identificador);
    await sembrarVerificacion(resumirIdentificador("una-entrada"));
    const error = await borrarCon(autenticacionDePrueba(pg, false), "una-entrada").catch(
      (e: unknown) => e,
    );
    expect((error as { cause?: unknown }).cause ?? error).toMatchObject({ code: "42501" });
    expect(await filas("select estado from control.verificacion")).toEqual([{ estado: "activo" }]);
    // Con el adaptador envuelto, el mismo borrado cambia el estado y la fila queda.
    await borrarCon(auth, "una-entrada");
    expect(await filas("select estado from control.verificacion")).toEqual([
      { estado: "eliminado" },
    ]);
  });
});

describe("RF-TAL-01: el error al entrar culpa a quien corresponde", () => {
  test("RF-TAL-01: si Google no entrega a la persona, dice que Google no respondió", () => {
    for (const codigo of ["invalid_code", "unable_to_get_user_info"])
      expect(claveDelErrorAlEntrar(codigo)).toBe("identidad.entrar.errores.google_no_responde");
  });

  test("RF-TAL-01: un error que no se conoce es nuestro, no de Google ni de su internet", () => {
    for (const codigo of [null, "", "otro_error", "no_callback_url"])
      expect(claveDelErrorAlEntrar(codigo)).toBe("identidad.errores.algo_fallo");
  });
});
