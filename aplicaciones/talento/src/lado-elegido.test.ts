// RF-TAL-59 (R52): el lado que eligió quien tiene un negocio. Es de esta pestaña y de esa cuenta: sigue al
// recargar, no vale para otra y se olvida al salir.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const ANA = "0190f1f0-0000-7000-8000-0000000000aa";
const ROSA = "0190f1f0-0000-7000-8000-0000000000bb";

/** Lo que guarda la pestaña del navegador: sigue ahí al recargar la página. */
let pestana: Map<string, string>;
const almacen = () => ({
  getItem: (k: string) => pestana.get(k) ?? null,
  setItem: (k: string, v: string) => void pestana.set(k, v),
  removeItem: (k: string) => void pestana.delete(k),
});

/** El programa recién abierto, como al recargar. */
async function recargar() {
  vi.resetModules();
  return import("./lado-elegido.ts");
}

beforeEach(() => {
  pestana = new Map();
  vi.stubGlobal("sessionStorage", almacen());
});
afterEach(() => vi.unstubAllGlobals());

describe("RF-TAL-59: el lado elegido", () => {
  it("RF-TAL-59: sin elegir, nadie pasó a buscar trabajo; al elegir, sigue al recargar, y volver lo deshace", async () => {
    const antes = await recargar();
    expect(antes.pasoABuscarTrabajo(ANA)).toBe(false);
    antes.elegirLado(ANA, "persona");
    expect(antes.pasoABuscarTrabajo(ANA)).toBe(true);
    const despues = await recargar();
    expect(despues.pasoABuscarTrabajo(ANA)).toBe(true);
    despues.elegirLado(ANA, "negocio");
    expect(despues.pasoABuscarTrabajo(ANA)).toBe(false);
    expect((await recargar()).pasoABuscarTrabajo(ANA)).toBe(false);
  });

  it("RF-TAL-59: lo que eligió una cuenta no vale para otra, ni para quien no entró", async () => {
    const { elegirLado, pasoABuscarTrabajo } = await recargar();
    elegirLado(ANA, "persona");
    expect(pasoABuscarTrabajo(ROSA)).toBe(false);
    expect(pasoABuscarTrabajo(null)).toBe(false);
    // Que Rosa esté en su negocio no le cambia nada a Ana.
    elegirLado(ROSA, "negocio");
    expect(pasoABuscarTrabajo(ANA)).toBe(true);
  });

  it("RF-TAL-59: se olvida al salir, y no deja nada escrito", async () => {
    const { elegirLado, olvidarLado, pasoABuscarTrabajo } = await recargar();
    elegirLado(ANA, "persona");
    olvidarLado();
    expect(pasoABuscarTrabajo(ANA)).toBe(false);
    expect(pestana.size).toBe(0);
    expect((await recargar()).pasoABuscarTrabajo(ANA)).toBe(false);
  });

  it("RF-TAL-59: si el navegador no deja guardar, vale hasta recargar y nada se rompe", async () => {
    const falla = () => {
      throw new Error("SecurityError");
    };
    vi.stubGlobal("sessionStorage", { getItem: falla, setItem: falla, removeItem: falla });
    const { elegirLado, olvidarLado, pasoABuscarTrabajo } = await recargar();
    expect(pasoABuscarTrabajo(ANA)).toBe(false);
    elegirLado(ANA, "persona");
    expect(pasoABuscarTrabajo(ANA)).toBe(true);
    olvidarLado();
    expect(pasoABuscarTrabajo(ANA)).toBe(false);
    expect((await recargar()).pasoABuscarTrabajo(ANA)).toBe(false);
  });
});
