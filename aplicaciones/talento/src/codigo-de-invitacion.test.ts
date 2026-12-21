// RF-TAL-18: el código de la invitación llega después de «#». Un «#» que no es
// un código (el de «Ir al contenido») no puede pisar el código guardado.
import { afterEach, describe, expect, it, vi } from "vitest";
import { codigoDelEnlace, GUARDADO } from "./codigo-de-invitacion.ts";

const CODIGO = `0193f7a2-0000-7000-8000-000000000001.${"a".repeat(43)}`;
const OTRO = `0193f7a2-0000-7000-8000-000000000002.${"b".repeat(43)}`;

/** La barra de direcciones y la memoria de la pestaña, de mentira. */
function pestana(hash: string, guardado: string | null) {
  const memoria = new Map<string, string>(guardado ? [[GUARDADO, guardado]] : []);
  const location = { hash, pathname: "/invitacion" };
  const replaceState = vi.fn(() => {
    location.hash = "";
  });
  vi.stubGlobal("window", { location });
  vi.stubGlobal("history", { state: null, replaceState });
  vi.stubGlobal("sessionStorage", {
    getItem: (k: string) => memoria.get(k) ?? null,
    setItem: (k: string, v: string) => memoria.set(k, v),
  });
  return { memoria, replaceState };
}

describe("RF-TAL-18: el código del enlace de invitación", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("RF-TAL-18: el del enlace se guarda y sale de la barra", () => {
    const p = pestana(`#${CODIGO}`, null);
    expect(codigoDelEnlace()).toBe(CODIGO);
    expect(p.memoria.get(GUARDADO)).toBe(CODIGO);
    expect(p.replaceState).toHaveBeenCalledOnce();
  });

  it("RF-TAL-18: un enlace nuevo reemplaza al guardado", () => {
    const p = pestana(`#${OTRO}`, CODIGO);
    expect(codigoDelEnlace()).toBe(OTRO);
    expect(p.memoria.get(GUARDADO)).toBe(OTRO);
  });

  it("RF-TAL-18: «Ir al contenido» deja #contenido en la barra y no pisa el código", () => {
    const p = pestana("#contenido", CODIGO);
    expect(codigoDelEnlace()).toBe(CODIGO);
    expect(p.memoria.get(GUARDADO)).toBe(CODIGO);
    expect(p.replaceState).not.toHaveBeenCalled();
  });

  it("RF-TAL-18: sin código en la barra ni guardado, no hay código", () => {
    pestana("#contenido", null);
    expect(codigoDelEnlace()).toBeNull();
  });
});
