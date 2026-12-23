// RF-NEG-01, «Cuántos entran», y EX-04: cada vuelta de Google se cuenta por
// cómo terminó, vuelva a la ruta sola que manda la web (paquetes/cliente-web,
// «/entrar») o a la dirección completa; cancelar vuelve sin error; y lo que no
// es la vuelta de una entrada que empezó aquí no se cuenta. Lo encontró la
// revisión adversaria de R32.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import type { Autenticacion } from "../servidor/autenticacion.ts";
import {
  autenticacionDePrueba,
  baseDeEntrada,
  comoAdmin,
  cuentaDe,
  entrar,
  negocioDePrueba,
  ORIGEN_DEL_SISTEMA,
  pedirEntrada,
  perfil,
  permitirAlta,
  SISTEMA,
  TALENTO,
} from "./apoyo.ts";
import { type GoogleFalso, iniciarGoogleFalso } from "./google-falso.ts";

let google: GoogleFalso;
let pg: PGlite;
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
  sistema = autenticacionDePrueba(pg, true, SISTEMA);
});

const VUELTA = `${ORIGEN_DEL_SISTEMA}/api/auth/callback/google`;

const deHoy = () =>
  comoAdmin(pg, async () =>
    Object.fromEntries(
      (
        await pg.query<{ resultado: string; veces: number }>(
          "select resultado, veces from control.entrada_por_dia where sistema_codigo = 'sistema' and fecha_utc = (now() at time zone 'UTC')::date",
        )
      ).rows.map((f) => [f.resultado, f.veces]),
    ),
  );

/** Empieza a entrar: el state y la cookie que el navegador trae al volver. */
async function empezar(siFalla?: string) {
  const inicio = await pedirEntrada(sistema, "/", SISTEMA, siFalla);
  expect(inicio.status).toBe(200);
  const { url } = (await inicio.json()) as { url: string };
  return {
    state: encodeURIComponent(new URL(url).searchParams.get("state") ?? ""),
    cookie: inicio.headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .join("; "),
  };
}

/** La vuelta de Google. Con el origen: sin él, Better Auth rechaza un POST con cookie. */
const volver = (consulta: string, cookie = "", method = "GET") =>
  sistema.handler(
    new Request(`${VUELTA}?${consulta}`, {
      method,
      headers: { cookie, origin: ORIGEN_DEL_SISTEMA },
    }),
  );

const errorDe = (ubicacion: string | null) =>
  new URL(ubicacion ?? "", ORIGEN_DEL_SISTEMA).searchParams.get("error");

const COMPLETO = `${ORIGEN_DEL_SISTEMA}/entrar`;

describe.each([
  ["la ruta sola, como la manda la web", "/entrar"],
  ["la dirección completa", COMPLETO],
  ["otra ruta propia", "/pedir-acceso"],
])("RF-NEG-01: el conteo cuando el regreso con error es %s", (_nombre, siFalla) => {
  test("EX-04, RF-NEG-01: cancelar vuelve sin error y suma «canceló»", async () => {
    const e = await empezar(siFalla);
    const r = await volver(`error=access_denied&state=${e.state}`, e.cookie);
    expect.soft(r.status).toBe(302);
    expect.soft(r.headers.get("location")).toBe(siFalla);
    expect.soft(await deHoy()).toEqual({ cancelo: 1 });
  });

  test("RF-NEG-01: sin acceso suma «sin acceso»", async () => {
    const r = await entrar(sistema, google, perfil(), SISTEMA, { siFalla });
    expect.soft(r.ubicacion).toBe(`${siFalla}?error=sin_acceso`);
    expect.soft(await deHoy()).toEqual({ sin_acceso: 1 });
  });

  test("RF-NEG-01: la pestaña vieja no se cuenta", async () => {
    const vieja = await empezar(siFalla);
    const nueva = await empezar(siFalla);
    const r = await volver(`code=x&state=${vieja.state}`, nueva.cookie);
    expect.soft(errorDe(r.headers.get("location"))).toBe("state_mismatch");
    expect.soft(await deHoy()).toEqual({});
  });

  test("RF-NEG-01: un código que Google no acepta suma «Google falló»", async () => {
    const e = await empezar(siFalla);
    const r = await volver(`code=no-existe&state=${e.state}`, e.cookie);
    expect.soft(errorDe(r.headers.get("location"))).not.toBeNull();
    expect.soft(await deHoy()).toEqual({ google_fallo: 1 });
  });
});

describe("RF-NEG-01: lo que decide el conteo", () => {
  test.each([
    "/entrar?volver=%2Fcaja#abajo",
    `${COMPLETO}?volver=%2Fcaja#abajo`,
    "/entrar?q=a%20b&x&error_description=mia",
  ])("EX-04: cancelar deja lo demás del regreso tal como llegó: %s", async (siFalla) => {
    const e = await empezar(siFalla);
    const r = await volver(
      `error=access_denied&error_description=The+user+cancelled&state=${e.state}`,
      e.cookie,
    );
    expect(r.headers.get("location")).toBe(siFalla);
    expect(await deHoy()).toEqual({ cancelo: 1 });
  });

  test("RF-NEG-01: quien entra suma «entró», aunque su regreso lleve escrito un error", async () => {
    const p = perfil();
    await permitirAlta(pg, p.email);
    await entrar(autenticacionDePrueba(pg, true, TALENTO), google, p);
    await negocioDePrueba(pg, await cuentaDe(pg, p.email));
    const bien = "/entrar?error=access_denied";
    const r = await entrar(sistema, google, p, SISTEMA, { bien, siFalla: "/entrar" });
    expect(r.cookieDeSesion).not.toBeNull();
    expect(r.ubicacion).toBe(bien);
    expect(await deHoy()).toEqual({ entro: 1 });
  });
});

describe("RF-NEG-01: con la cookie de la entrada", () => {
  test("RF-NEG-01: si el regreso ya traía escrito un error, vale el de esta vuelta", async () => {
    const siFalla = "/entrar?error=access_denied";
    const r = await entrar(sistema, google, perfil(), SISTEMA, { siFalla });
    expect(r.ubicacion).toBe(`${siFalla}&error=sin_acceso`);
    expect(await deHoy()).toEqual({ sin_acceso: 1 });
  });

  test("RF-NEG-01: una dirección sin state, con dos o que no existe no se cuenta, y la entrada sigue sirviendo", async () => {
    const e = await empezar("/entrar");
    const sinState = await volver("code=x", e.cookie);
    expect(errorDe(sinState.headers.get("location"))).toBe("state_not_found");
    expect((await volver(`code=x&state=${e.state}&state=otro`, e.cookie)).status).toBe(400);
    const otra = `${ORIGEN_DEL_SISTEMA}/api/auth/otra/callback/google?code=x&state=${e.state}`;
    await sistema.handler(new Request(otra, { headers: { cookie: e.cookie } }));
    expect(await deHoy()).toEqual({});
    await volver(`error=access_denied&state=${e.state}`, e.cookie);
    expect(await deHoy()).toEqual({ cancelo: 1 });
  });
});

describe("RF-NEG-01: solo se cuenta la vuelta de una entrada que empezó aquí", () => {
  test.each(["POST", "HEAD"])("RF-NEG-01: un %s sin entrada no se cuenta", async (metodo) => {
    await volver("", "", metodo);
    await volver("code=x&state=x", "", metodo);
    await volver("error=access_denied&state=x", "", metodo);
    expect(await deHoy()).toEqual({});
  });

  test("RF-NEG-01: un GET mal formado sin entrada no se cuenta", async () => {
    await volver("state=a&state=b&code=x");
    // La cookie de otra cosa, o la de la entrada vacía, no es una entrada.
    await volver("state=a&state=b&code=x", "otra=1; __Host-coddvisor-gestion.oauth_state=");
    expect(await deHoy()).toEqual({});
  });

  test.each(["POST", "HEAD"])(
    "RF-NEG-01: un %s con la cookie tampoco se cuenta",
    async (metodo) => {
      const e = await empezar("/entrar");
      await volver(`error=access_denied&state=${e.state}`, e.cookie, metodo);
      expect(await deHoy()).toEqual({});
    },
  );

  test("RF-NEG-01: el POST que Better Auth manda a volver por GET conserva lo que dijo Google, y se cuenta una vez", async () => {
    const e = await empezar("/entrar");
    const r = await volver(`error=access_denied&state=${e.state}`, e.cookie, "POST");
    const otraVez = new URL(r.headers.get("location") ?? "", ORIGEN_DEL_SISTEMA);
    expect(otraVez.pathname).toBe("/api/auth/callback/google");
    expect(otraVez.searchParams.get("error")).toBe("access_denied");
    const fin = await volver(otraVez.search.slice(1), e.cookie);
    expect(fin.headers.get("location")).toBe("/entrar");
    expect(await deHoy()).toEqual({ cancelo: 1 });
  });
});
