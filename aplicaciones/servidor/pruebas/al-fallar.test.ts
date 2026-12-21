// RNF-DIS-03 y EX-04: el último lugar donde el servidor atrapa un fallo
// (alFallar, el onError común) es uno solo para Talento y para el sistema. Un
// error de quien pide sale 400 datos_invalidos; un error del servidor, 500
// algo_fallo. Los dos servidores responden igual.
//
// Primero sin base: un error lanzado dentro de rutas montadas con app.route
// (como las de cada módulo) llega a alFallar. Si una versión de Hono o un
// onError dentro de un módulo lo cortara, esta prueba lo dice.
// Después, sobre PGlite: los dos servidores, con la misma persona, ante un
// cuerpo que no es JSON y ante una base que falla con un error cualquiera.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { OpenAPIHono } from "@hono/zod-openapi";
import { HTTPException } from "hono/http-exception";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { alFallar } from "../src/al-fallar.ts";
import { crearApp } from "../src/app.ts";
import type { Conexion } from "../src/conexion.ts";
import { crearAppDelSistema } from "../src/sistema.ts";
import { Navegador } from "./apoyo.ts";
import {
  abrirEnTalento,
  darElSistema,
  escenarioDelSistemaEnPGlite,
  NavegadorDelSistema,
  personaConCuenta,
} from "./sistema-apoyo.ts";

const leer = async (r: Response) => ({
  status: r.status,
  clave: ((await r.json()) as { clave: string }).clave,
});

describe("RNF-DIS-03: un error lanzado en las rutas de un módulo llega a alFallar", () => {
  const app = new OpenAPIHono();
  const modulo = new OpenAPIHono();
  modulo.get("/de-quien-pide", () => {
    throw new HTTPException(400, { message: "un cuerpo que no es JSON" });
  });
  modulo.get("/del-servidor", () => {
    throw new Error("algo del servidor");
  });
  app.route("/", modulo);
  app.onError(alFallar);

  it("RNF-DIS-03: un error de quien pide (HTTPException 4xx) sale 400 datos_invalidos", async () => {
    expect(await leer(await app.request("/de-quien-pide"))).toEqual({
      status: 400,
      clave: "identidad.errores.datos_invalidos",
    });
  });

  it("RNF-DIS-03: un error del servidor sale 500 algo_fallo, sin su mensaje", async () => {
    const r = await app.request("/del-servidor");
    const texto = await r.clone().text();
    expect(await leer(r)).toEqual({ status: 500, clave: "identidad.errores.algo_fallo" });
    expect(texto).not.toContain("algo del servidor");
  });
});

/** Si dice un error, la siguiente transacción de la app falla con él. */
let fallaCon: Error | null = null;
let google: GoogleFalso;
let enTalento: Navegador;
let enElSistema: NavegadorDelSistema;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  const e = await escenarioDelSistemaEnPGlite(google);
  const conexion: Conexion = {
    ...e.s.conexion,
    enTransaccion: (fn) => {
      if (fallaCon === null) return e.s.conexion.enTransaccion(fn);
      return Promise.reject(fallaCon);
    },
  };
  const talento = crearApp({ entorno: e.s.entorno, conexion });
  const sistema = crearAppDelSistema({ entorno: e.s.entornoDelSistema, conexion });
  const persona = await personaConCuenta(e);
  // El sistema solo deja entrar a quien tiene un negocio con el sistema.
  await darElSistema(e, (await abrirEnTalento(persona)).negocioId);
  enTalento = new Navegador(talento);
  await enTalento.entrar(google, persona.p);
  enElSistema = new NavegadorDelSistema(sistema);
  await enElSistema.entrarAlSistema(google, persona.p);
  expect(enElSistema.cuenta, "entró al sistema").toBe(persona.cuenta);
});

afterAll(async () => {
  vi.unstubAllGlobals();
  await google?.cerrar();
});

/** Lo mismo en los dos servidores. */
async function enLosDos(pedir: (n: Navegador) => Promise<Response>) {
  return {
    talento: await leer(await pedir(enTalento)),
    sistema: await leer(await pedir(enElSistema)),
  };
}

describe("RNF-DIS-03: Talento y el sistema responden igual ante un fallo", () => {
  it("RNF-DIS-03: un cuerpo que no es JSON sale 400 datos_invalidos en los dos", async () => {
    const r = await enLosDos((n) =>
      n.pedir(n === enTalento ? "/api/negocios" : "/api/sesion/negocio", {
        method: "POST",
        body: "{ esto no es json",
      }),
    );
    const esperado = { status: 400, clave: "identidad.errores.datos_invalidos" };
    expect(r).toEqual({ talento: esperado, sistema: esperado });
  });

  it("RNF-DIS-03: una base que falla con un error cualquiera sale 500 algo_fallo en los dos", async () => {
    fallaCon = new Error("la base se cayó a mitad");
    let r: Awaited<ReturnType<typeof enLosDos>>;
    try {
      r = await enLosDos((n) => n.pedir("/api/cuenta"));
    } finally {
      fallaCon = null;
    }
    const esperado = { status: 500, clave: "identidad.errores.algo_fallo" };
    expect(r).toEqual({ talento: esperado, sistema: esperado });
    // Con la base de vuelta, el mismo pedido pasa.
    expect((await enTalento.pedir("/api/cuenta")).status).toBe(200);
  });
});
