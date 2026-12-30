// RF-TAL-55: cómo se dice la espera, y qué se hace cuando el servidor no contesta lo que se espera.
import { texto } from "@coddvisor/textos";
import { afterEach, describe, expect, it, vi } from "vitest";
import { comoSeEntra, cuantoEsperar, pedirCodigo, reloj } from "./entrada.ts";
import { textoDelFallo } from "./fallo.ts";

afterEach(() => vi.unstubAllGlobals());

describe("RF-TAL-55 y EX-04: cuánto esperar", () => {
  it.each([
    [1, "1 segundo"],
    [42, "42 segundos"],
    [60, "1 minuto"],
    [61, "2 minutos"],
    [2400, "40 minutos"],
    [3600, "1 hora"],
    [30_000, "9 horas"],
    [0, "1 segundo"],
  ])("RF-TAL-55: %i segundos se dicen «%s»", (segundos, dice) => {
    expect(cuantoEsperar(segundos)).toBe(dice);
  });
  it("RF-TAL-55: la cuenta atrás lleva siempre dos cifras en los segundos", () => {
    expect([60, 42, 5].map(reloj)).toEqual(["1:00", "0:42", "0:05"]);
  });
  it("RF-TAL-55: con el tope del día dice las horas, no «1380:00»", () => {
    expect([599, 2400, 82_800].map(reloj)).toEqual(["9:59", "40 minutos", "23 horas"]);
  });
  it.each([
    ["identidad.codigo.errores.tope", "2400", { espera: "40 minutos" }],
    ["identidad.codigo.errores.espera", "42", { espera: "42 segundos" }],
    ["identidad.codigo.errores.no_coincide", "4", { quedan: "4" }],
    ["identidad.codigo.errores.agotado", "5", { veces: "5" }],
  ])("EX-04: %s llega con su dato puesto", (clave, dato, datos) => {
    expect(textoDelFallo({ clave, detalle: [dato] })).toBe(texto(clave, datos));
  });
});

describe("RF-TAL-55: con el correo apagado o sin respuesta, solo Google", () => {
  it.each([
    ["apagado", () => Response.json({ conCorreo: null, pendiente: null })],
    ["un 500", () => new Response("", { status: 500 })],
    ["un portal cautivo", () => new Response("<h1>wifi</h1>")],
    ["un servidor de antes", () => Response.json({ clave: "x" }, { status: 404 })],
  ])("RF-TAL-55: %s", async (_, responde) => {
    vi.stubGlobal("fetch", async () => responde());
    expect(await comoSeEntra()).toEqual({ conCorreo: null, pendiente: null });
  });
});

describe("RF-TAL-55: pedir un código", () => {
  const enviado = { minutos: 10, cifras: 6, segundos: 60 };
  function servidor(...respuestas: (() => Response)[]) {
    const numeros: string[] = [];
    vi.stubGlobal("fetch", async (_: string, o: { body: string }) => {
      numeros.push(JSON.parse(o.body).opId);
      const r = respuestas.shift();
      if (!r) throw new TypeError("sin red");
      return r();
    });
    return numeros;
  }

  it("RF-TAL-55: sin respuesta, repetir lleva el mismo número: no sale otro correo", async () => {
    const numeros = servidor();
    await pedirCodigo("rosa@example.com");
    await pedirCodigo("rosa@example.com");
    expect(numeros[1]).toBe(numeros[0]);
  });
  it("RF-TAL-55: si el correo no pudo salir, pedir de nuevo es otro pedido", async () => {
    const noSalio = () =>
      Response.json({ clave: "identidad.codigo.errores.no_salio" }, { status: 503 });
    const numeros = servidor(noSalio, () => Response.json(enviado, { status: 202 }));
    // Lo que haya quedado de la prueba anterior no cuenta: es otro correo.
    expect((await pedirCodigo("marta@example.com")).ok).toBe(false);
    expect((await pedirCodigo("marta@example.com")).ok).toBe(true);
    expect(numeros[1]).not.toBe(numeros[0]);
  });
  it("RF-TAL-55: si el número ya se gastó, pide otro código sin decírselo a la persona", async () => {
    const gastado = () =>
      Response.json({ clave: "identidad.codigo.errores.ya_no_sirve" }, { status: 410 });
    const numeros = servidor(gastado, () => Response.json(enviado, { status: 202 }));
    expect((await pedirCodigo("luis@example.com")).ok).toBe(true);
    expect(new Set(numeros).size).toBe(2);
  });
});
