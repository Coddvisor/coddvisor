// RF-TAL-49: Talento recuerda en este equipo si Postulantes se ve en lista o en columnas.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CLAVE_DE_LA_VISTA } from "./vista-de-postulantes.ts";

/** Como al abrir la página otra vez: sin nada en la memoria. */
async function alAbrir() {
  vi.resetModules();
  return import("./vista-de-postulantes.ts");
}
const guardado = new Map<string, string>();
beforeEach(() => {
  guardado.clear();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => guardado.get(k) ?? null,
    setItem: (k: string, v: string) => void guardado.set(k, v),
  });
});
afterEach(() => vi.unstubAllGlobals());

describe("RF-TAL-49: cómo se ve Postulantes", () => {
  it("RF-TAL-49: de fábrica, en columnas, como la maqueta; lo elegido sigue al volver a entrar", async () => {
    const antes = await alAbrir();
    expect(antes.vistaElegida()).toBe("columnas");
    antes.recordarVista("lista");
    expect((await alAbrir()).vistaElegida()).toBe("lista");
  });

  it("RF-TAL-49: lo que no es una vista no vale, y sin poder guardar dura lo que la página", async () => {
    guardado.set(CLAVE_DE_LA_VISTA, "mosaico");
    expect((await alAbrir()).vistaElegida()).toBe("columnas");
    const falla = () => {
      throw new Error("sin permiso");
    };
    vi.stubGlobal("localStorage", { getItem: falla, setItem: falla });
    const sinGuardar = await alAbrir();
    expect(sinGuardar.vistaElegida()).toBe("columnas");
    sinGuardar.recordarVista("lista");
    expect(sinGuardar.vistaElegida()).toBe("lista");
  });
});
