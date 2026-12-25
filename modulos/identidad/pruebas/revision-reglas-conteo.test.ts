// Revisión de las reglas del proyecto sobre «Entrar con Google», solicitud 1
// (06, «Datos»; especificación, «¿Qué mide?»: entró, no tenía acceso, Google no
// respondió). Una vuelta de Google que no dejó a nadie adentro no se cuenta
// como «entró».
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { claveDelErrorAlEntrar } from "../contratos/publico.ts";
import type { Autenticacion } from "../servidor/autenticacion.ts";
import {
  autenticacionDePrueba,
  baseDeEntrada,
  comoAdmin,
  ORIGEN_DEL_SISTEMA,
  pedirEntrada,
  perfil,
  SISTEMA,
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

const deHoy = async () =>
  comoAdmin(pg, async () =>
    Object.fromEntries(
      (
        await pg.query<{ resultado: string; veces: number }>(
          "select resultado, veces from control.entrada_por_dia where sistema_codigo = 'sistema' and fecha_utc = (now() at time zone 'UTC')::date",
        )
      ).rows.map((f) => [f.resultado, f.veces]),
    ),
  );

describe("RF-NEG-01: cuántos entran", () => {
  test("RF-NEG-01: una vuelta de Google sin sesión no suma «entró»", async () => {
    // Better Auth responde a un POST a la vuelta con un 302 a la misma vuelta
    // por GET: no es un error, y antes se contaba como «entró».
    const r = await sistema.handler(
      new Request(`${ORIGEN_DEL_SISTEMA}/api/auth/callback/google`, { method: "POST" }),
    );
    // Nadie quedó adentro: no hay cookie de sesión.
    expect(r.headers.getSetCookie().some((c) => c.startsWith(`${SISTEMA.cookie.nombre}=`))).toBe(
      false,
    );
    expect((await deHoy()).entro ?? 0).toBe(0);
  });

  test("RF-NEG-01: lo que la pantalla dice que es nuestro no se cuenta como «Google falló»", async () => {
    // Sin el state (un enlace viejo, otra pestaña, un robot), Better Auth vuelve
    // con ?error=state_not_found. La pantalla dice «Algo falló de nuestro lado»
    // (contratos/errores.ts: «para no culpar a Google»), y el conteo dice que
    // falló Google.
    const r = await sistema.handler(new Request(`${ORIGEN_DEL_SISTEMA}/api/auth/callback/google`));
    const error = new URL(r.headers.get("location") ?? "").searchParams.get("error");
    expect(claveDelErrorAlEntrar(error)).toBe("identidad.errores.algo_fallo");
    expect((await deHoy()).google_fallo ?? 0).toBe(0);
  });

  test("RF-NEG-01: si el secreto del servidor cambia a mitad de entrar, vuelve a la entrada sin sesión y no se cuenta como «Google falló»", async () => {
    // Lo de la entrada va cifrado con el secreto (R32): con otro, la cookie no
    // se puede abrir. No es de Google, y la persona solo vuelve a empezar.
    const inicio = await pedirEntrada(sistema, "/", SISTEMA);
    expect(inicio.status).toBe(200);
    const state = new URL(((await inicio.json()) as { url: string }).url).searchParams.get("state");
    const cookie = inicio.headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .join("; ");
    const conOtroSecreto = autenticacionDePrueba(
      pg,
      true,
      SISTEMA,
      "otro-secreto-de-prueba-que-no-es-de-nadie-9876543210",
    );
    const r = await conOtroSecreto.handler(
      new Request(
        `${ORIGEN_DEL_SISTEMA}/api/auth/callback/google?code=${google.codigoPara(perfil())}&state=${state}`,
        { headers: { cookie } },
      ),
    );
    const ubicacion = new URL(r.headers.get("location") ?? "");
    expect(`${ubicacion.origin}${ubicacion.pathname}`).toBe(SISTEMA.urlDeError);
    expect(ubicacion.searchParams.get("error")).toBe("state_invalid");
    expect(claveDelErrorAlEntrar("state_invalid")).toBe("identidad.errores.algo_fallo");
    expect(r.headers.getSetCookie().some((c) => c.startsWith(`${SISTEMA.cookie.nombre}=`))).toBe(
      false,
    );
    expect(await deHoy()).toEqual({});
  });
});
