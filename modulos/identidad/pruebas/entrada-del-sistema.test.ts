// La entrada del sistema con Google (RF-NEG-01, RF-NEG-13, EX-04; plan de
// «Entrar con Google», decisiones 2 y 4). La misma identidad que monta Talento,
// con lo que el sistema le pide: sin acceso no queda nada (ni cuenta ni
// sesión) y vuelve a la entrada con su propio código; la sesión nace con su
// vencimiento, Better Auth no la renueva ni la guarda en la cookie; Google
// siempre pide elegir la cuenta, y cancelar allá vuelve sin error. Con el
// Google falso. Talento sigue igual: lo prueban sus pruebas, sin tocarlas.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { claveDelErrorAlEntrar } from "../contratos/publico.ts";
import type { Autenticacion } from "../servidor/autenticacion.ts";
import {
  autenticacionDePrueba,
  baseDeEntrada,
  comoAdmin,
  cuentaDe,
  entrar,
  negocioDePrueba,
  ORIGEN,
  ORIGEN_DEL_SISTEMA,
  pedirEntrada,
  perfil,
  permitirAlta,
  SISTEMA,
  sesionActual,
  TALENTO,
} from "./apoyo.ts";
import { type GoogleFalso, iniciarGoogleFalso } from "./google-falso.ts";

let google: GoogleFalso;
let pg: PGlite;
let talento: Autenticacion;
let sistema: Autenticacion;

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
  talento = autenticacionDePrueba(pg, true, TALENTO);
  sistema = autenticacionDePrueba(pg, true, SISTEMA);
});

const filas = <T = Record<string, unknown>>(sql: string, p: unknown[] = []) =>
  comoAdmin(pg, async () => (await pg.query<T>(sql, p)).rows);

/** Una persona que ya entró a Talento. Devuelve su perfil y su cuenta. */
async function deTalento() {
  const p = perfil();
  await permitirAlta(pg, p.email);
  expect((await entrar(talento, google, p)).cookieDeSesion).not.toBeNull();
  return { p, cuenta: await cuentaDe(pg, p.email) };
}

const sesionesDelSistema = (cuenta: string) =>
  filas<{ n: number }>(
    "select count(*)::int as n from control.sesion where cuenta_id = $1 and sistema_codigo = 'sistema'",
    [cuenta],
  ).then((f) => f[0]?.n);

describe("RF-NEG-01: sin acceso no queda nada", () => {
  test("RF-NEG-01: un Google sin acceso no deja cuenta ni sesión, aunque tenga un alta permitida", async () => {
    for (const conAlta of [false, true]) {
      const p = perfil();
      if (conAlta) await permitirAlta(pg, p.email);
      const r = await entrar(sistema, google, p, SISTEMA);
      expect(r.ubicacion).toBe(`${ORIGEN_DEL_SISTEMA}/entrar?error=sin_acceso`);
      expect(r.cookieDeSesion).toBeNull();
      expect(
        await filas("select 1 from control.cuenta where correo = $1", [p.email.toLowerCase()]),
      ).toEqual([]);
    }
  });

  test("RF-NEG-01: la dueña y el encargado de un negocio que solo está en Talento no entran", async () => {
    const duena = await deTalento();
    const negocio = await negocioDePrueba(pg, duena.cuenta, { conElSistema: false });
    const encargado = await deTalento();
    await comoAdmin(pg, async () => {
      const m = crypto.randomUUID();
      await pg.query(
        "insert into identidad.membresia (tenant_id, id, cuenta_id, situacion) values ($1, $2, $3, 'activa')",
        [negocio, m, encargado.cuenta],
      );
      await pg.query(
        "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo) values ($1, gen_random_uuid(), $2, 'encargado')",
        [negocio, m],
      );
    });
    for (const quien of [duena, encargado]) {
      const r = await entrar(sistema, google, quien.p, SISTEMA);
      expect(r.ubicacion).toBe(`${ORIGEN_DEL_SISTEMA}/entrar?error=sin_acceso`);
      expect(r.cookieDeSesion).toBeNull();
      expect(await sesionesDelSistema(quien.cuenta)).toBe(0);
    }
  });

  test("RF-NEG-01: la cuenta que ya no trabaja en ninguno lee su propio mensaje", async () => {
    const quien = await deTalento();
    const negocio = await negocioDePrueba(pg, quien.cuenta, { rol: "vendedor" });
    await comoAdmin(pg, () =>
      pg.query(
        "update identidad.membresia set situacion = 'de_baja' where tenant_id = $1 and cuenta_id = $2",
        [negocio, quien.cuenta],
      ),
    );
    const r = await entrar(sistema, google, quien.p, SISTEMA);
    expect(r.ubicacion).toBe(`${ORIGEN_DEL_SISTEMA}/entrar?error=sin_negocio`);
    expect(r.cookieDeSesion).toBeNull();
    expect(await sesionesDelSistema(quien.cuenta)).toBe(0);
  });

  test("EX-04: cada código dice en palabras qué pasó", () => {
    expect(claveDelErrorAlEntrar("sin_acceso")).toBe("identidad.entrar.errores.sin_acceso");
    expect(claveDelErrorAlEntrar("sin_negocio")).toBe("identidad.entrar.errores.sin_negocio");
  });
});

describe("RF-NEG-13: la sesión del sistema", () => {
  test("RF-NEG-13: la sesión nace con su vencimiento, y la cookie dura más que ella", async () => {
    const quien = await deTalento();
    await negocioDePrueba(pg, quien.cuenta);
    const r = await entrar(sistema, google, quien.p, SISTEMA);
    expect(r.cookieDeSesion).not.toBeNull();
    const [s] = await filas<{ horas: number }>(
      "select round(extract(epoch from vence_en - now()) / 3600)::int as horas from control.sesion where cuenta_id = $1 and sistema_codigo = 'sistema'",
      [quien.cuenta],
    );
    expect(s?.horas).toBe(12);
    const cookie = r.cookies.find((c) => c.startsWith(`${SISTEMA.cookie.nombre}=`)) ?? "";
    const maxAge = Number(/Max-Age=(\d+)/i.exec(cookie)?.[1]);
    expect(maxAge).toBe(31 * 24 * 60 * 60);
  });

  test("RF-NEG-13: Better Auth no la renueva ni la guarda en la cookie", async () => {
    const quien = await deTalento();
    await negocioDePrueba(pg, quien.cuenta);
    const r = await entrar(sistema, google, quien.p, SISTEMA);
    const cookie = r.cookieDeSesion ?? "";
    expect(r.cookies.some((c) => c.includes("session_data"))).toBe(false);
    const antes = await filas<{ vence: string }>(
      "select vence_en::text as vence from control.sesion where cuenta_id = $1 and sistema_codigo = 'sistema'",
      [quien.cuenta],
    );
    const respuesta = await sistema.handler(
      new Request(`${ORIGEN_DEL_SISTEMA}/api/auth/get-session`, { headers: { cookie } }),
    );
    expect(respuesta.status).toBe(200);
    expect(respuesta.headers.getSetCookie()).toEqual([]);
    expect(await sesionActual(sistema, cookie, SISTEMA)).not.toBeNull();
    expect(
      await filas(
        "select vence_en::text as vence from control.sesion where cuenta_id = $1 and sistema_codigo = 'sistema'",
        [quien.cuenta],
      ),
    ).toEqual(antes);
  });

  test("RF-NEG-13: una sesión vencida en la base ya no abre", async () => {
    const quien = await deTalento();
    await negocioDePrueba(pg, quien.cuenta);
    const cookie = (await entrar(sistema, google, quien.p, SISTEMA)).cookieDeSesion ?? "";
    await filas(
      "update control.sesion set vence_en = now() - interval '1 second' where cuenta_id = $1 and sistema_codigo = 'sistema'",
      [quien.cuenta],
    );
    expect(await sesionActual(sistema, cookie, SISTEMA)).toBeNull();
  });
});

describe("RF-NEG-01: lo que pide la entrada a Google", () => {
  test("RF-NEG-01: la entrada siempre pide elegir la cuenta de Google; la de Talento, como siempre", async () => {
    const delSistema = (await (await pedirEntrada(sistema, "/", SISTEMA)).json()) as {
      url: string;
    };
    expect(new URL(delSistema.url).searchParams.get("prompt")).toBe("select_account");
    const deTalentoUrl = (await (await pedirEntrada(talento, "/", TALENTO)).json()) as {
      url: string;
    };
    expect(new URL(deTalentoUrl.url).searchParams.get("prompt")).toBeNull();
  });

  test("EX-04: cancelar en Google vuelve a la entrada sin error; en Talento, como siempre", async () => {
    const volver = async (auth: Autenticacion, origen: string) => {
      const inicio = await pedirEntrada(
        auth,
        "/",
        origen === ORIGEN_DEL_SISTEMA ? SISTEMA : TALENTO,
      );
      const { url } = (await inicio.json()) as { url: string };
      const state = new URL(url).searchParams.get("state") ?? "";
      const cookies = inicio.headers
        .getSetCookie()
        .map((c) => c.split(";")[0])
        .join("; ");
      const r = await auth.handler(
        new Request(
          `${origen}/api/auth/callback/google?error=access_denied&state=${encodeURIComponent(state)}`,
          { headers: { cookie: cookies } },
        ),
      );
      return r.headers.get("location");
    };
    expect(await volver(sistema, ORIGEN_DEL_SISTEMA)).toBe(`${ORIGEN_DEL_SISTEMA}/entrar`);
    expect(await volver(talento, ORIGEN)).toBe(`${ORIGEN}/entrar?error=access_denied`);
  });
});

describe("RF-NEG-01: cuántos entran", () => {
  const deHoy = async () =>
    Object.fromEntries(
      (
        await filas<{ resultado: string; veces: number }>(
          "select resultado, veces from control.entrada_por_dia where sistema_codigo = 'sistema' and fecha_utc = (now() at time zone 'UTC')::date",
        )
      ).map((f) => [f.resultado, f.veces]),
    ) as Record<string, number>;

  test("RF-NEG-01: el conteo del día suma cada resultado y no dice de quién", async () => {
    const quien = await deTalento();
    await negocioDePrueba(pg, quien.cuenta);
    await entrar(sistema, google, quien.p, SISTEMA);
    await entrar(sistema, google, perfil(), SISTEMA);
    const inicio = await pedirEntrada(sistema, "/", SISTEMA);
    const { url } = (await inicio.json()) as { url: string };
    const state = new URL(url).searchParams.get("state") ?? "";
    await sistema.handler(
      new Request(
        `${ORIGEN_DEL_SISTEMA}/api/auth/callback/google?error=access_denied&state=${encodeURIComponent(state)}`,
        {
          headers: {
            cookie: inicio.headers
              .getSetCookie()
              .map((c) => c.split(";")[0])
              .join("; "),
          },
        },
      ),
    );
    expect(await deHoy()).toEqual({ entro: 1, sin_acceso: 1, cancelo: 1 });
    // Talento no cuenta: no pide el acceso.
    await entrar(talento, google, quien.p);
    expect(await deHoy()).toEqual({ entro: 1, sin_acceso: 1, cancelo: 1 });
  });
});
