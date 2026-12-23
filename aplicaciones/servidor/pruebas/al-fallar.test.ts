// RNF-DIS-03 y EX-04: el último lugar donde el servidor atrapa un fallo
// (alFallar, el onError común) es uno solo para Talento y para el sistema. Un
// error de quien pide sale 400 datos_invalidos; un error del servidor, 500
// algo_fallo. Los dos servidores responden igual.
//
// Primero sin base: un error lanzado dentro de rutas montadas con app.route
// (como las de cada módulo) llega a alFallar. Si una versión de Hono o un
// onError dentro de un módulo lo cortara, esta prueba lo dice.
// Después, sobre PGlite: los dos servidores, cada uno sobre su base y con la
// misma persona, ante un cuerpo que no es JSON y ante una base que falla con un
// error cualquiera.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { OpenAPIHono } from "@hono/zod-openapi";
import { HTTPException } from "hono/http-exception";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { alFallar } from "../src/al-fallar.ts";
import { crearApp } from "../src/app.ts";
import type { Conexion } from "../src/conexion.ts";
import { crearAppDelSistema } from "../src/sistema.ts";
import { IDENTIFICADORES_DE_PRUEBA, Navegador } from "./apoyo.ts";
import { escenarioEnPGlite } from "./postulaciones-apoyo.ts";
import {
  escenarioDelSistemaEnPGlite,
  NavegadorDelSistema,
  negocioDeLaFicha,
  personaConCuenta,
} from "./sistema-apoyo.ts";
import { abrirEnTalento, personaDeTalento } from "./sistema-y-talento-apoyo.ts";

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

describe("EX-04 y RNF-DIS-03: alFallar anota todo 5xx sin datos de nadie y no deja guardar el error (P4)", () => {
  /** Un error de la base como lo da postgres.js: su mensaje trae la consulta con sus datos. */
  const deLaBase = (code: string) =>
    Object.assign(new Error(`select ... where correo = 'ana@correo.pe'`), {
      name: "PostgresError",
      code,
    });
  const app = new OpenAPIHono();
  app.get("/de-quien-pide", () => {
    throw new HTTPException(400, { message: "un cuerpo que no es JSON" });
  });
  app.get("/repetible", () => {
    throw new Error("envoltorio de Drizzle", { cause: deLaBase("57014") });
  });
  app.get("/unicidad", () => {
    throw deLaBase("23505");
  });
  app.get("/cortada", () => {
    throw deLaBase("CONNECTION_CLOSED");
  });
  app.get("/aviso/:id", () => {
    throw deLaBase("57014");
  });
  // Como exigirLaPestana del sistema: un intermediario que lee la sesión antes
  // de la ruta, y es ahí donde falla la base.
  app.use("/pestana/*", () => {
    throw new Error("envoltorio de Better Auth", { cause: deLaBase("57014") });
  });
  app.get("/pestana/negocio/:id", (c) => c.json({}));
  app.onError(alFallar);

  /** Lo que el pedido dejó en la consola, como lo guarda el registro del motor. */
  async function pedirYAnotar(ruta: string) {
    const lineas: string[] = [];
    const anotar = (...a: unknown[]) => {
      lineas.push(a.map(String).join(" "));
    };
    const espias = [
      vi.spyOn(console, "error").mockImplementation(anotar),
      vi.spyOn(console, "warn").mockImplementation(anotar),
      vi.spyOn(console, "log").mockImplementation(anotar),
    ];
    try {
      const r = await app.request(ruta);
      return {
        status: r.status,
        clave: ((await r.json()) as { clave: string }).clave,
        cache: r.headers.get("cache-control"),
        lineas,
      };
    } finally {
      for (const e of espias) e.mockRestore();
    }
  }

  it("RNF-DIS-03: un fallo que se repite sale 503 intente_de_nuevo, sin caché, y deja una línea con su prefijo", async () => {
    const r = await pedirYAnotar("/repetible");
    expect({ status: r.status, clave: r.clave, cache: r.cache }).toEqual({
      status: 503,
      clave: "identidad.errores.intente_de_nuevo",
      cache: "private, no-store",
    });
    expect(r.lineas).toEqual(["[servidor] 503 GET /repetible: Error (por PostgresError 57014)"]);
  });

  it.each([
    ["/unicidad", "PostgresError 23505"],
    ["/cortada", "PostgresError CONNECTION_CLOSED"],
  ])(
    "EX-04: lo que no se repite (%s) sigue en 500 algo_fallo, sin caché, y deja su línea",
    async (ruta, resumen) => {
      const r = await pedirYAnotar(ruta);
      expect({ status: r.status, clave: r.clave, cache: r.cache }).toEqual({
        status: 500,
        clave: "identidad.errores.algo_fallo",
        cache: "private, no-store",
      });
      expect(r.lineas).toEqual([`[servidor] 500 GET ${ruta}: ${resumen}`]);
    },
  );

  it("RF-TAL-16: ninguna línea lleva el mensaje del error, que trae datos de la persona", async () => {
    for (const ruta of ["/repetible", "/unicidad", "/cortada"])
      for (const linea of (await pedirYAnotar(ruta)).lineas) {
        expect(linea).not.toContain("ana@correo.pe");
        expect(linea).not.toContain("select");
      }
  });

  it("RF-TAL-16: la línea lleva el patrón de la ruta, nunca el valor que vino en la dirección", async () => {
    const r = await pedirYAnotar("/aviso/ana@correo.pe");
    expect(r.status).toBe(503);
    expect(r.lineas).toEqual(["[servidor] 503 GET /aviso/:id: PostgresError 57014"]);
    expect(r.lineas.join("\n")).not.toContain("ana@correo.pe");
  });

  it("RNF-DIS-03: si falla un intermediario (leer la sesión antes de la ruta), la línea dice la ruta pedida, no «/*»", async () => {
    const r = await pedirYAnotar("/pestana/negocio/ana@correo.pe");
    expect(r.status).toBe(503);
    expect(r.lineas).toEqual([
      "[servidor] 503 GET /pestana/negocio/:id: Error (por PostgresError 57014)",
    ]);
  });

  it("EX-04: un error de quien pide sale 400 sin caché y no cuenta como falla del servidor", async () => {
    const r = await pedirYAnotar("/de-quien-pide");
    expect({ status: r.status, cache: r.cache, lineas: r.lineas }).toEqual({
      status: 400,
      cache: "private, no-store",
      lineas: [],
    });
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
  const t = await escenarioEnPGlite(google);
  const e = await escenarioDelSistemaEnPGlite(google);
  const quePuedeFallar = (conexion: Conexion): Conexion => ({
    ...conexion,
    enTransaccion: (fn) => {
      if (fallaCon === null) return conexion.enTransaccion(fn);
      return Promise.reject(fallaCon);
    },
  });
  const talento = crearApp({
    identificadores: IDENTIFICADORES_DE_PRUEBA,
    entorno: t.s.entorno,
    conexion: quePuedeFallar(t.s.conexion),
  });
  const sistema = crearAppDelSistema({
    entorno: e.s.entornoDelSistema,
    conexion: quePuedeFallar(e.s.conexion),
  });
  // La misma persona, con la misma cuenta, en las dos bases.
  const persona = await personaDeTalento(t);
  await abrirEnTalento(persona);
  await personaConCuenta(e, persona);
  // El sistema solo deja entrar a quien tiene un negocio con el sistema.
  await negocioDeLaFicha(e, persona);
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
