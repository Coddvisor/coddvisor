// Lo que la web ya leyó no se pide otra vez en cada pantalla (RF-TAL-07). El servidor dice que los catálogos
// valen un minuto, pero a la web le llega «no guardar» (el repartidor reescribe toda /api), así que los
// recuerda ella. Y el inicio usa lo que el marco ya sabe de quien mira.
import { texto } from "@coddvisor/textos";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** El servidor de mentira: anota cada pedido y responde lo mínimo. */
function servidor() {
  const pedidos: string[] = [];
  const estado = { falla: false };
  vi.stubGlobal("fetch", async (entrada: RequestInfo | URL) => {
    const ruta = new URL(String(entrada), "http://x").pathname;
    pedidos.push(ruta);
    if (estado.falla)
      return Response.json({ clave: "identidad.errores.algo_fallo" }, { status: 503 });
    if (ruta === "/api/cuenta")
      return Response.json({ id: "1", nombre: "Ana", correo: "x@x.pe", negocioActivo: null });
    if (ruta === "/api/talento/publico/avisos")
      return Response.json({ avisos: [], siguiente: null });
    return Response.json({ oficios: [], unidades: [], motivos: [], consentimiento: null });
  });
  return { estado, pedidos, veces: (r: string) => pedidos.filter((p) => p === r).length };
}

const CATALOGOS = "/api/talento/publico/catalogos";

// Cada prueba con su memoria vacía.
beforeEach(() => {
  vi.resetModules();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("RF-TAL-07: los catálogos se piden una vez y valen un rato", () => {
  it("RF-TAL-07: pedirlos dos veces seguidas pide una; pasado el minuto, otra", async () => {
    const s = servidor();
    let ahora = 1_000_000;
    vi.spyOn(Date, "now").mockImplementation(() => ahora);
    const { catalogos } = await import("./catalogos.ts");
    await catalogos();
    await catalogos();
    expect(s.veces(CATALOGOS)).toBe(1);
    ahora += 60_001;
    await catalogos();
    expect(s.veces(CATALOGOS)).toBe(2);
  });

  it("RF-TAL-07: pedirlos sin caché va al servidor, y lo nuevo es lo que se recuerda", async () => {
    const s = servidor();
    const { catalogos } = await import("./catalogos.ts");
    await catalogos();
    const nuevos = await catalogos({ sinCache: true });
    expect(s.veces(CATALOGOS)).toBe(2);
    expect(await catalogos()).toBe(nuevos);
    expect(s.veces(CATALOGOS)).toBe(2);
  });

  it("RF-TAL-07: un fallo no se recuerda: el siguiente intento pregunta otra vez", async () => {
    const s = servidor();
    const { catalogos } = await import("./catalogos.ts");
    s.estado.falla = true;
    await expect(catalogos()).rejects.toThrow("identidad.errores.algo_fallo");
    s.estado.falla = false;
    await catalogos();
    expect(s.veces(CATALOGOS)).toBe(2);
  });
});

describe("RF-TAL-07: el inicio no pregunta dos veces quién mira", () => {
  it("RF-TAL-07: con cuenta, pide la cuenta una vez y muestra el menú de su cuenta", async () => {
    const s = servidor();
    const { router: base } = await import("./enrutador.ts");
    const router = createRouter({
      routeTree: base.routeTree,
      history: createMemoryHistory({ initialEntries: ["/"] }),
    });
    await router.load();
    // La portada no espera la cuenta: el menú sale cuando llega.
    const { loQueFalta } = await import("./en-camino.ts");
    await loQueFalta(router.state.matches[0]?.loaderData);
    const html = renderToString(createElement(RouterProvider, { router }));
    expect(s.veces("/api/cuenta")).toBe(1);
    expect(html).toContain(texto("talento.menu.su_cuenta"));
  });
});
