// Revisión adversaria de «Entrar con Google», solicitud 1: el conteo de
// entradas del día suma entradas que nunca ocurrieron. Cada prueba falla hoy.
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

const deHoy = async () =>
  Object.fromEntries(
    (
      await comoAdmin(
        pg,
        async () =>
          (
            await pg.query<{ resultado: string; veces: number }>(
              "select resultado, veces from control.entrada_por_dia where sistema_codigo = 'sistema' and fecha_utc = (now() at time zone 'UTC')::date",
            )
          ).rows,
      )
    ).map((f) => [f.resultado, f.veces]),
  ) as Record<string, number>;

describe("RF-NEG-01: el conteo del día cuenta solo entradas que ocurrieron", () => {
  test("RF-NEG-01: una vuelta de Google que nadie pidió (sin state, sin cookie) no es una entrada", async () => {
    for (const q of ["?error=access_denied", "?error=access_denied", "", "?code=x"]) {
      const r = await sistema.handler(
        new Request(`${ORIGEN_DEL_SISTEMA}/api/auth/callback/google${q}`),
      );
      expect(r.status).toBe(302);
    }
    expect(await deHoy()).toEqual({});
  });

  test("RF-NEG-01: volver a cargar la vuelta de Google de una entrada que ya entró no suma otra entrada", async () => {
    const p = perfil();
    await permitirAlta(pg, p.email);
    expect((await entrar(talento, google, p)).cookieDeSesion).not.toBeNull();
    await negocioDePrueba(pg, await cuentaDe(pg, p.email));
    // La entrada, a mano, para poder repetir la misma vuelta.
    const inicio = await pedirEntrada(sistema, "/", SISTEMA);
    const { url } = (await inicio.json()) as { url: string };
    const state = new URL(url).searchParams.get("state") ?? "";
    const cookies = inicio.headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .join("; ");
    const vuelta = `${ORIGEN_DEL_SISTEMA}/api/auth/callback/google?code=${encodeURIComponent(google.codigoPara(p))}&state=${encodeURIComponent(state)}`;
    const primera = await sistema.handler(new Request(vuelta, { headers: { cookie: cookies } }));
    expect(primera.headers.get("location")).not.toContain("error=");
    // Recargar, como un navegador: la primera vuelta quitó la cookie de la entrada (R32).
    expect(
      primera.headers
        .getSetCookie()
        .some((c) => c.startsWith("__Host-coddvisor-gestion.oauth_state=;")),
    ).toBe(true);
    const segunda = await sistema.handler(new Request(vuelta));
    expect(segunda.status).toBe(302);
    expect(segunda.headers.get("location")).toContain("error=state_mismatch");
    // Una sola persona entró una sola vez.
    expect(await deHoy()).toEqual({ entro: 1 });
  });
});
