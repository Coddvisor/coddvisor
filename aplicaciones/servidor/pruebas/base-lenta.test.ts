// RNF-DIS-03: la base es una dependencia y también se pone lenta. Cuando un
// pedido de Talento no alcanza a terminar por tiempo, la persona ve
// «inténtelo de nuevo» (503), nunca «algo falló» (500): la base deshizo el
// pedido entero o ni siquiera lo empezó, y repetirlo con el mismo op_id es
// seguro.
//
// Aquí se comprueba por HTTP, sobre PGlite, que la ruta traduce los errores de
// tiempo de la base; que la base de verdad los produce con su tope lo
// comprueba carreras/tope-por-consulta.test.ts sobre la imagen de Supabase.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { crearApp } from "../src/app.ts";
import type { Conexion } from "../src/conexion.ts";
import { Navegador, perfil, permitirAlta, servidorEnPGlite } from "./apoyo.ts";

/** Si dice un código, la siguiente transacción de la app falla con él. */
let fallaCon: string | null = null;

let google: GoogleFalso;
let n: Navegador;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  const s = await servidorEnPGlite();
  const conexion: Conexion = {
    ...s.conexion,
    enTransaccion: (fn) => {
      if (fallaCon === null) return s.conexion.enTransaccion(fn);
      const code = fallaCon;
      return Promise.reject(Object.assign(new Error(`${code}: la base tardó`), { code }));
    },
  };
  const app = crearApp({ entorno: s.entorno, conexion });
  const p = perfil();
  await s.pg.exec("reset role");
  try {
    await permitirAlta((q, v) => s.pg.query(q, v), p.email);
  } finally {
    await s.pg.exec("set role coddvisor_autenticacion");
  }
  n = new Navegador(app);
  await n.entrar(google, p);
});

afterAll(async () => {
  vi.unstubAllGlobals();
  await google?.cerrar();
});

describe("RNF-DIS-03: con la base lenta, un pedido de Talento responde 503 y se puede repetir", () => {
  it.each([
    ["57014", "la base cortó una consulta que pasó su tope"],
    ["QUEUE_TIMEOUT", "el pedido esperó demasiado una conexión libre"],
  ])("RNF-DIS-03: %s (%s) responde 503 intente_de_nuevo, no 500", async (code) => {
    fallaCon = code;
    let r: Response;
    try {
      r = await n.pedir("/api/talento/perfil");
    } finally {
      fallaCon = null;
    }
    expect(r.status).toBe(503);
    const cuerpo = (await r.json()) as { clave: string };
    expect(cuerpo.clave).toBe("talento.errores.intente_de_nuevo");
    // El mensaje de la base nunca sale.
    expect(JSON.stringify(cuerpo)).not.toContain("la base tardó");
    // Con la base de vuelta, el mismo pedido pasa.
    expect((await n.pedir("/api/talento/perfil")).status).toBe(200);
  });
});
