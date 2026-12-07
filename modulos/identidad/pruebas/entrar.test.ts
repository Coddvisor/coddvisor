// Entrar con Google por Better Auth 1.7.29, sobre las tablas de verdad de la
// base. Las pruebas que nombran RF-TAL-01 son las de la rebanada R1; las demás
// son el contrato de Better Auth que salió del ensayo de seis condiciones
// (identidad.md, «Entrar»): si una versión nueva lo rompe, falla aquí.
import { readFileSync } from "node:fs";
import { texto } from "@coddvisor/textos";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { claveDelErrorAlEntrar } from "../contratos/publico.ts";
import { resumir } from "../servidor/adaptador.ts";
import type { Autenticacion } from "../servidor/autenticacion.ts";
import {
  autenticacionDePrueba,
  baseDeEntrada,
  comoAdmin,
  entrar,
  NOMBRE_DE_LA_COOKIE,
  ORIGEN,
  pedirEntrada,
  perfil,
  permitirAlta,
  sesionActual,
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

/** Todo lo que hay en control, como texto, para buscar lo que no debe estar. */
const volcado = async () => {
  const tablas = await filas<{ t: string }>(
    "select table_name as t from information_schema.tables where table_schema = 'control'",
  );
  let todo = "";
  for (const { t } of tablas) todo += JSON.stringify(await filas(`select * from control.${t}`));
  return todo;
};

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

  test("RF-TAL-01: la verificación de entrada no se puede usar dos veces y el regreso solo va al origen de Talento", async () => {
    const p = perfil();
    await permitirAlta(pg, p.email);
    const inicio = await pedirEntrada(auth);
    const { url } = (await inicio.json()) as { url: string };
    const state = new URL(url).searchParams.get("state") ?? "";
    const cookie = inicio.headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .join("; ");
    const volver = () =>
      auth.handler(
        new Request(
          `${ORIGEN}/api/auth/callback/google?code=${google.codigoPara(p)}&state=${state}`,
          { headers: { cookie } },
        ),
      );
    const primera = await volver();
    expect(
      primera.headers
        .getSetCookie()
        .some(
          (c) =>
            c.startsWith(`${NOMBRE_DE_LA_COOKIE}=`) && !c.startsWith(`${NOMBRE_DE_LA_COOKIE}=;`),
        ),
    ).toBe(true);
    expect(new URL(primera.headers.get("location") ?? "", ORIGEN).origin).toBe(ORIGEN);
    const segunda = await volver();
    expect(
      segunda.headers
        .getSetCookie()
        .some(
          (c) =>
            c.startsWith(`${NOMBRE_DE_LA_COOKIE}=`) && !c.startsWith(`${NOMBRE_DE_LA_COOKIE}=;`),
        ),
    ).toBe(false);
    expect(await filas("select estado from control.verificacion")).toEqual([
      { estado: "eliminado" },
    ]);
    expect((await filas("select 1 from control.sesion")).length).toBe(1);
    // Un regreso a otro sitio no se acepta: ni siquiera se pide a Google.
    for (const ajeno of ["https://malo.example/robar", "//malo.example/robar"]) {
      const r = await pedirEntrada(auth, ajeno);
      expect(r.status, ajeno).toBeGreaterThanOrEqual(400);
    }
  });
});

describe("Contrato de Better Auth 1.7.29 (el ensayo de las seis condiciones)", () => {
  test("las versiones son las del ensayo", () => {
    expect(version("drizzle-orm")).toMatch(/^0\.45\./);
    expect(version("better-auth")).toBe("1.7.29");
    expect(version("@better-auth/core")).toBe("1.7.29");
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
    for (const t of ["cuenta", "proveedor_cuenta", "sesion", "verificacion"]) {
      expect((await filas(`select 1 from control.${t}`)).length, t).toBe(1);
    }
  });

  test("2. los ids que crea son UUIDv7 y ninguna clave foránea de control es cascade", async () => {
    const p = perfil();
    await permitirAlta(pg, p.email);
    await entrar(auth, google, p);
    for (const t of ["cuenta", "proveedor_cuenta", "sesion", "verificacion"]) {
      const ids = await filas<{ id: string }>(`select id::text as id from control.${t}`);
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
    const sinAdaptador = autenticacionDePrueba(pg, false);
    const p = perfil();
    await permitirAlta(pg, p.email);
    const e = await entrar(sinAdaptador, google, p).catch((error: unknown) => error);
    if (!(e instanceof Error))
      expect((e as { cookieDeSesion: string | null }).cookieDeSesion).toBeNull();
    expect(await filas("select 1 from control.sesion")).toEqual([]);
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
