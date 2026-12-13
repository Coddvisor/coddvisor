// Una sesión es de un solo sistema, también en el servidor (RF-NEG-01,
// RNF-SEG-01; plan de «Entrar con Google», «Una sesión es de un solo
// sistema»). Las dos aplicaciones pueden firmar con la misma llave y la cookie
// de una puede llegar con el nombre de la otra: el adaptador de Better Auth de
// cada una solo ve sus sesiones, al leer y al cambiar. Better Auth no cambia el
// sistema ni el último uso de una sesión.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import type { Autenticacion } from "../servidor/autenticacion.ts";
import {
  autenticacionDePrueba,
  baseDeEntrada,
  COOKIE_DEL_SISTEMA,
  comoAdmin,
  cuentaDe,
  entrar,
  NOMBRE_DE_LA_COOKIE,
  negocioDePrueba,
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
  // Las dos con la misma llave (autenticacionDePrueba usa el mismo secreto).
  talento = autenticacionDePrueba(pg, true, TALENTO);
  sistema = autenticacionDePrueba(pg, true, SISTEMA);
});

/** El valor de una cookie de sesión, con el nombre de la cookie de la otra aplicación. */
const renombrar = (cookie: string, nombre: string) =>
  `${nombre}=${cookie.slice(cookie.indexOf("=") + 1)}`;

/** Una persona que ya entró a Talento y trabaja en un negocio con el sistema. Devuelve su cookie de Talento. */
async function personaConElSistema() {
  const p = perfil();
  await permitirAlta(pg, p.email);
  const deTalento = (await entrar(talento, google, p)).cookieDeSesion ?? "";
  expect(deTalento).not.toBe("");
  const cuenta = await cuentaDe(pg, p.email);
  await negocioDePrueba(pg, cuenta);
  return { p, cuenta, deTalento };
}

const sesionesDe = (cuenta: string) =>
  comoAdmin(
    pg,
    async () =>
      (
        await pg.query<{ sistema: string; vence: string; uso: string | null }>(
          "select sistema_codigo as sistema, vence_en::text as vence, ultimo_uso_en::text as uso from control.sesion where cuenta_id = $1 and estado = 'activo' order by sistema_codigo",
          [cuenta],
        )
      ).rows,
  );

describe("RF-NEG-01: la sesión de una aplicación no abre la otra", () => {
  test("RF-NEG-01: la de Talento no abre el sistema, aunque la persona tenga el sistema", async () => {
    const { deTalento } = await personaConElSistema();
    expect(await sesionActual(talento, deTalento, TALENTO)).not.toBeNull();
    expect(
      await sesionActual(sistema, renombrar(deTalento, COOKIE_DEL_SISTEMA), SISTEMA),
    ).toBeNull();
  });

  test("RF-NEG-01: la del sistema no abre Talento ni se alarga ahí", async () => {
    const { p, cuenta } = await personaConElSistema();
    const delSistema = (await entrar(sistema, google, p, SISTEMA)).cookieDeSesion ?? "";
    expect(delSistema).not.toBe("");
    expect(await sesionActual(sistema, delSistema, SISTEMA)).not.toBeNull();
    const antes = await sesionesDe(cuenta);
    expect(antes.map((s) => s.sistema)).toEqual(["sistema", "talento"]);
    expect(
      await sesionActual(talento, renombrar(delSistema, NOMBRE_DE_LA_COOKIE), TALENTO),
    ).toBeNull();
    expect(await sesionesDe(cuenta)).toEqual(antes);
  });

  test("RF-NEG-01: cerrar las otras sesiones en una aplicación no cierra las de la otra", async () => {
    const { p, cuenta, deTalento } = await personaConElSistema();
    const delSistema = (await entrar(sistema, google, p, SISTEMA)).cookieDeSesion ?? "";
    const r = await sistema.handler(
      new Request(`${SISTEMA.origen}/api/auth/revoke-other-sessions`, {
        method: "POST",
        headers: { cookie: delSistema, origin: SISTEMA.origen, "content-type": "application/json" },
        body: "{}",
      }),
    );
    expect(r.status).toBe(200);
    expect(await sesionActual(talento, deTalento, TALENTO)).not.toBeNull();
    expect((await sesionesDe(cuenta)).map((s) => s.sistema)).toEqual(["sistema", "talento"]);
  });
});

describe("RF-NEG-01: Better Auth no cambia el sistema ni el último uso", () => {
  test("RF-NEG-01: /api/auth/update-session no cambia el sistema ni el último uso", async () => {
    const { p, cuenta, deTalento } = await personaConElSistema();
    const delSistema = (await entrar(sistema, google, p, SISTEMA)).cookieDeSesion ?? "";
    const antes = await sesionesDe(cuenta);
    for (const [auth, entrada, cookie] of [
      [sistema, SISTEMA, delSistema],
      [talento, TALENTO, deTalento],
    ] as const) {
      const r = await auth.handler(
        new Request(`${entrada.origen}/api/auth/update-session`, {
          method: "POST",
          headers: { cookie, origin: entrada.origen, "content-type": "application/json" },
          body: JSON.stringify({
            sistemaCodigo: entrada === SISTEMA ? "talento" : "sistema",
            ultimoUsoEn: "2030-01-01T00:00:00Z",
          }),
        }),
      );
      expect(r.status).not.toBe(200);
    }
    expect(await sesionesDe(cuenta)).toEqual(antes);
  });
});
