// RNF-DIS-03: la base es una dependencia y también se pone lenta. Cuando un
// pedido de Talento o del sistema no alcanza a terminar por tiempo, la persona
// ve «inténtelo de nuevo» (503), nunca «algo falló» (500): la base deshizo el
// pedido entero o ni siquiera lo empezó, y repetirlo con el mismo op_id es
// seguro. Una respuesta de error nunca queda guardada en el camino (EX-04),
// tampoco la de un aviso público.
//
// Aquí se comprueba por HTTP, sobre PGlite, que el servidor traduce los errores
// de tiempo de la base en las rutas que no los traducen (P2) y al leer quién
// entró (P3); que la base de verdad los produce con su tope lo comprueba
// carreras/tope-por-consulta.test.ts sobre la imagen de Supabase.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { crearApp } from "../src/app.ts";
import type { Conexion } from "../src/conexion.ts";
import { crearAppDelSistema } from "../src/sistema.ts";
import { Navegador, type QuienAtiende } from "./apoyo.ts";
import {
  abrirEnTalento,
  darElSistema,
  escenarioDelSistemaEnPGlite,
  NavegadorDelSistema,
  personaConCuenta,
} from "./sistema-apoyo.ts";

/** Si dice un código, la siguiente transacción de la app falla con él. */
let fallaCon: string | null = null;
const deLaBase = (code: string) => Object.assign(new Error(`${code}: la base tardó`), { code });

let google: GoogleFalso;
let pg: PGlite;
let talento: QuienAtiende;
let n: Navegador;
let enElSistema: NavegadorDelSistema;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  const e = await escenarioDelSistemaEnPGlite(google);
  pg = e.s.pg;
  const conexion: Conexion = {
    ...e.s.conexion,
    enTransaccion: (fn) => {
      if (fallaCon === null) return e.s.conexion.enTransaccion(fn);
      return Promise.reject(deLaBase(fallaCon));
    },
  };
  talento = crearApp({ entorno: e.s.entorno, conexion });
  const sistema = crearAppDelSistema({ entorno: e.s.entornoDelSistema, conexion });
  const persona = await personaConCuenta(e);
  // El sistema solo deja entrar a quien tiene un negocio con el sistema.
  await darElSistema(e, (await abrirEnTalento(persona)).negocioId);
  n = new Navegador(talento);
  await n.entrar(google, persona.p);
  enElSistema = new NavegadorDelSistema(sistema);
  await enElSistema.entrarAlSistema(google, persona.p);
  expect(enElSistema.cuenta, "entró al sistema").toBe(persona.cuenta);
});

afterAll(async () => {
  vi.unstubAllGlobals();
  await google?.cerrar();
});

/** Pide con la base fallando con code y la devuelve después. */
async function conLaBaseLenta(code: string, pedir: () => Promise<Response>): Promise<Response> {
  fallaCon = code;
  try {
    return await pedir();
  } finally {
    fallaCon = null;
  }
}

/** El estado, la clave y la orden de caché de una respuesta de error, y que no lleva el mensaje de la base. */
async function leer(r: Response) {
  const texto = await r.text();
  expect(texto).not.toContain("la base tardó");
  return {
    status: r.status,
    clave: (JSON.parse(texto) as { clave: string }).clave,
    cache: r.headers.get("cache-control"),
  };
}

const REPETIR = {
  status: 503,
  clave: "identidad.errores.intente_de_nuevo",
  cache: "private, no-store",
};

const CODIGOS = [
  ["57014", "la base cortó una consulta que pasó su tope"],
  ["QUEUE_TIMEOUT", "el pedido esperó demasiado una conexión libre"],
] as const;

describe("RNF-DIS-03: con la base lenta, un pedido de Talento responde 503 y se puede repetir", () => {
  it.each(CODIGOS)("RNF-DIS-03: %s (%s) responde 503 intente_de_nuevo, no 500", async (code) => {
    const r = await conLaBaseLenta(code, () => n.pedir("/api/talento/perfil"));
    expect(r.status).toBe(503);
    const cuerpo = (await r.json()) as { clave: string };
    expect(cuerpo.clave).toBe("identidad.errores.intente_de_nuevo");
    // El mensaje de la base nunca sale.
    expect(JSON.stringify(cuerpo)).not.toContain("la base tardó");
    // Con la base de vuelta, el mismo pedido pasa.
    expect((await n.pedir("/api/talento/perfil")).status).toBe(200);
  });
});

describe("RNF-DIS-03: una ruta que no traduce los fallos de la base también responde 503 (P2)", () => {
  it.each(CODIGOS)(
    "RNF-DIS-03: %s en GET /api/cuenta de Talento responde 503 sin caché",
    async (code) => {
      expect(await leer(await conLaBaseLenta(code, () => n.pedir("/api/cuenta")))).toEqual(REPETIR);
      expect((await n.pedir("/api/cuenta")).status).toBe(200);
    },
  );

  it.each(CODIGOS)(
    "RNF-DIS-03: %s en GET /api/cuenta del sistema responde 503 sin caché",
    async (code) => {
      expect(
        await leer(await conLaBaseLenta(code, () => enElSistema.pedir("/api/cuenta"))),
      ).toEqual(REPETIR);
      expect((await enElSistema.pedir("/api/cuenta")).status).toBe(200);
    },
  );

  it.each(CODIGOS)(
    "RNF-DIS-03: %s en una ruta pública de Talento responde 503 sin caché",
    async (code) => {
      const anonimo = new Navegador(talento);
      expect(
        await leer(
          await conLaBaseLenta(code, () => anonimo.pedir("/api/talento/publico/catalogos")),
        ),
      ).toEqual(REPETIR);
      // Con la base de vuelta, la misma ruta pública sí se guarda en el camino.
      const bien = await anonimo.pedir("/api/talento/publico/catalogos");
      expect(bien.status).toBe(200);
      expect(bien.headers.get("cache-control")).toMatch(/^public/);
    },
  );

  it.each(CODIGOS)(
    "RNF-DIS-03: %s al reportar un aviso (bajo /publico, sin sesión) responde 503 sin caché",
    async (code) => {
      const anonimo = new Navegador(talento);
      const reportar = () =>
        anonimo.pedir(`/api/talento/publico/avisos/${crypto.randomUUID()}/reportes`, {
          method: "POST",
          headers: { "cf-connecting-ip": "203.0.113.9" },
          body: JSON.stringify({ opId: crypto.randomUUID(), motivo: "posible_trata" }),
        });
      expect(await leer(await conLaBaseLenta(code, reportar))).toEqual(REPETIR);
    },
  );

  it("EX-04: un error que una ruta pública devuelve (404, ese aviso ya no existe) tampoco se guarda en el camino", async () => {
    const r = await n.pedir(`/api/talento/publico/avisos/${crypto.randomUUID()}`);
    expect(r.status).toBe(404);
    expect(r.headers.get("cache-control")).toBe("private, no-store");
  });
});

describe("RNF-DIS-03: si falla leer quién entró, también responde 503 (P3)", () => {
  /** La base de PGlite rechaza toda consulta con code, como postgres.js con la base lenta. */
  async function conLaSesionLenta(code: string, pedir: () => Promise<Response>) {
    const query = pg.query.bind(pg);
    const transaction = pg.transaction.bind(pg);
    const falla = () => Promise.reject(Object.assign(deLaBase(code), { name: "PostgresError" }));
    Object.assign(pg, { query: falla, transaction: falla });
    try {
      return await pedir();
    } finally {
      Object.assign(pg, { query, transaction });
    }
  }

  it.each(CODIGOS)(
    "RNF-DIS-03: %s al leer la sesión en Talento responde 503, no 500",
    async (code) => {
      expect(await leer(await conLaSesionLenta(code, () => n.pedir("/api/cuenta")))).toEqual(
        REPETIR,
      );
      expect((await n.pedir("/api/cuenta")).status).toBe(200);
    },
  );

  it.each(CODIGOS)(
    "RNF-DIS-03: %s al leer la sesión en el sistema responde 503, no 500",
    async (code) => {
      expect(
        await leer(await conLaSesionLenta(code, () => enElSistema.pedir("/api/cuenta"))),
      ).toEqual(REPETIR);
      expect((await enElSistema.pedir("/api/cuenta")).status).toBe(200);
    },
  );
});
