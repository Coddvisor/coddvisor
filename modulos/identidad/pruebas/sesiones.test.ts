// RNF-SEG-01: cerrar sesiones cierra de verdad. El adaptador envuelto guarda el
// token resumido; listar las sesiones no devuelve un resumen que después se
// resuma otra vez al cerrarlas (revisión adversaria de R1).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import type { Autenticacion } from "../servidor/autenticacion.ts";
import {
  autenticacionDePrueba,
  baseDeEntrada,
  comoAdmin,
  entrar,
  ORIGEN,
  perfil,
  permitirAlta,
  sesionActual,
} from "./apoyo.ts";
import { type GoogleFalso, iniciarGoogleFalso } from "./google-falso.ts";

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

const pedir = (ruta: string, cookie: string, cuerpo?: unknown) =>
  auth.handler(
    new Request(
      `${ORIGEN}/api/auth/${ruta}`,
      cuerpo === undefined
        ? { headers: { cookie } }
        : {
            method: "POST",
            headers: { cookie, origin: ORIGEN, "content-type": "application/json" },
            body: JSON.stringify(cuerpo),
          },
    ),
  );

async function dosSesiones() {
  const p = perfil();
  await permitirAlta(pg, p.email);
  const a = (await entrar(auth, google, p)).cookieDeSesion ?? "";
  const b = (await entrar(auth, google, p)).cookieDeSesion ?? "";
  expect(await sesionActual(auth, a)).not.toBeNull();
  expect(await sesionActual(auth, b)).not.toBeNull();
  return { a, b };
}

describe("RNF-SEG-01: cerrar sesiones", () => {
  test("RNF-SEG-01: revoke-other-sessions cierra la otra sesión de la misma cuenta y deja la propia", async () => {
    const { a, b } = await dosSesiones();
    expect((await pedir("revoke-other-sessions", a, {})).status).toBe(200);
    expect(await sesionActual(auth, a)).not.toBeNull();
    expect(await sesionActual(auth, b)).toBeNull();
  });

  test("RNF-SEG-01: revoke-session con el token que da list-sessions cierra esa sesión", async () => {
    const { a, b } = await dosSesiones();
    const deA = (await sesionActual(auth, a))?.session.token;
    const lista = (await (await pedir("list-sessions", a)).json()) as { token: string }[];
    expect(lista).toHaveLength(2);
    const otra = lista.find((x) => x.token !== deA);
    expect(otra).toBeDefined();
    expect((await pedir("revoke-session", a, { token: otra?.token })).status).toBe(200);
    expect(await sesionActual(auth, a)).not.toBeNull();
    expect(await sesionActual(auth, b)).toBeNull();
  });
});

describe("RF-TAL-55: la sesión dice cómo nació", () => {
  const comoNacieron = () =>
    comoAdmin(
      pg,
      async () =>
        (
          await pg.query<{ entro: string | null }>(
            "select entro_con as entro from control.sesion order by creado_en",
          )
        ).rows,
    );

  test("RF-TAL-55: entrar con Google deja google", async () => {
    await dosSesiones();
    expect(await comoNacieron()).toEqual([{ entro: "google" }, { entro: "google" }]);
  });

  test("RF-TAL-55: Better Auth no puede cambiarlo: ni por su ruta ni por el adaptador", async () => {
    const { a } = await dosSesiones();
    const r = await pedir("update-session", a, { entroCon: "codigo" });
    expect(r.status).not.toBe(200);
    const contexto = await auth.$context;
    const token = (await sesionActual(auth, a))?.session.token ?? "";
    const quedo = await contexto.adapter.update<{ entroCon: string }>({
      model: "session",
      where: [{ field: "token", value: token }],
      update: { entroCon: "codigo", updatedAt: new Date() },
    });
    expect(quedo?.entroCon).toBe("google");
    expect(await comoNacieron()).toEqual([{ entro: "google" }, { entro: "google" }]);
  });
});
