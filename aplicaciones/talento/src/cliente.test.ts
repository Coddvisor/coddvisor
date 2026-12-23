// La web de Talento le dice al servidor en qué persona y en qué negocio está su
// pestaña (R24, decisiones 4 y 9; RNF-SEG-01), con los encabezados y las claves
// que usa el servidor. Hasta que alguien lo ponga, no manda nada: todo sigue
// como antes.
import {
  CLAVE_DE_OTRA_PERSONA,
  CLAVE_DE_OTRO_NEGOCIO,
  ENCABEZADO_DE_LA_CUENTA,
  ENCABEZADO_DEL_NEGOCIO,
} from "@coddvisor/identidad/contratos/pestana";
import { existe } from "@coddvisor/textos";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let salieron: { ruta: string; headers: Headers }[] = [];
let respuesta = () => Response.json({});
beforeEach(() => {
  vi.resetModules();
  salieron = [];
  respuesta = () => Response.json({});
  vi.stubGlobal("fetch", async (ruta: string, init: RequestInit) => {
    salieron.push({ ruta, headers: new Headers(init.headers) });
    return respuesta();
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
});
const PESTANA = { cuenta: "cuenta-de-ana", negocio: "la-panaderia" };
const loQueDijo = (i: number) => [
  salieron[i]?.headers.get(ENCABEZADO_DE_LA_CUENTA) ?? null,
  salieron[i]?.headers.get(ENCABEZADO_DEL_NEGOCIO) ?? null,
];

describe("RNF-SEG-01: la pestaña de Talento dice en qué negocio está", () => {
  it("RF-TAL-02, RNF-SEG-01: no dice nada hasta saberlo, y deja de decirlo al olvidarlo", async () => {
    const { pedir, ponerLaPestana } = await import("./cliente.ts");
    await pedir("/api/negocio");
    ponerLaPestana(PESTANA);
    await pedir("/api/negocio");
    ponerLaPestana(null);
    await pedir("/api/negocio");
    expect([0, 1, 2].map(loQueDijo)).toEqual([
      [null, null],
      [PESTANA.cuenta, PESTANA.negocio],
      [null, null],
    ]);
  });

  it("RF-TAL-02, RNF-SEG-01: lo público y lo de entrar salen sin decir quién es", async () => {
    const { pedir, ponerLaPestana } = await import("./cliente.ts");
    ponerLaPestana(PESTANA);
    await pedir("/api/talento/publico/avisos");
    await pedir("/api/auth/sign-out", { metodo: "POST", cuerpo: {} });
    expect([0, 1].map(loQueDijo)).toEqual([
      [null, null],
      [null, null],
    ]);
  });

  it("RF-TAL-02, EX-12: avisa por la clave del servidor, y las dos claves tienen su texto", async () => {
    const { alNoCoincidirLaPestana, pedir, ponerLaPestana } = await import("./cliente.ts");
    ponerLaPestana(PESTANA);
    const avisos: string[] = [];
    alNoCoincidirLaPestana((motivo) => avisos.push(motivo));
    for (const clave of [
      CLAVE_DE_OTRO_NEGOCIO,
      CLAVE_DE_OTRA_PERSONA,
      "talento.errores.no_encontrado",
    ]) {
      respuesta = () => Response.json({ clave }, { status: 409 });
      expect(await pedir("/api/negocio")).toEqual({ ok: false, estado: 409, clave });
    }
    expect(avisos).toEqual(["otro_negocio", "otra_persona"]);
    for (const clave of [CLAVE_DE_OTRO_NEGOCIO, CLAVE_DE_OTRA_PERSONA])
      expect(existe(clave), clave).toBe(true);
  });
});
