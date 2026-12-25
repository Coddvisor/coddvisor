// La página de un aviso, con la cuenta en camino (EX-20, RF-TAL-10): no ofrece postular ni reportar hasta
// saber quién mira. Nació con el aviso al lado de la lista (R12); desde R36 es la página del aviso, a la que
// también lleva una dirección con `?aviso=` (aviso-al-lado.e2e.ts).
import { texto } from "@coddvisor/textos";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { router as base } from "./enrutador.ts";

afterEach(() => vi.unstubAllGlobals());

const FICHA = {
  id: "x1",
  direccion: "ayudante-x",
  puesto: "Ayudante",
  oficio: "cocina",
  distrito: "Comas, Lima",
  tareas: "Ayudar.",
  pideExperiencia: false,
  publicadoEn: "2026-12-01T12:00:00Z",
  venceEn: "2026-12-31T12:00:00Z",
  nombrePublico: null,
  razonSocial: null,
  rucActivoYHabido: false,
  numeroDeVersion: 1,
  opciones: [],
};

it("EX-20, RF-TAL-10: con la cuenta en camino, la página del aviso no ofrece postular ni reportar; al llegar, sí", async () => {
  let responder = () => {};
  const suelta = new Promise<void>((listo) => {
    responder = listo;
  });
  vi.stubGlobal("navigator", { webdriver: false });
  vi.stubGlobal("fetch", async (entrada: RequestInfo | URL) => {
    const ruta = new URL(String(entrada), "http://x").pathname;
    if (ruta === "/api/cuenta") {
      await suelta;
      return Response.json({ clave: "identidad.errores.sin_sesion" }, { status: 401 });
    }
    if (ruta === "/api/talento/publico/avisos")
      return Response.json({ avisos: [FICHA], siguiente: null });
    if (ruta.startsWith("/api/talento/publico/avisos/")) return Response.json(FICHA);
    return Response.json({ oficios: [], unidades: [], motivos: [], motivosDeReporte: [] });
  });
  const r = createRouter({
    routeTree: base.routeTree,
    history: createMemoryHistory({ initialEntries: ["/aviso/ayudante-x"] }),
  });
  const cargando = r.load();
  await new Promise((listo) => setTimeout(listo, 50));
  const dibujar = () => renderToString(createElement(RouterProvider, { router: r as never }));
  const antes = dibujar();
  expect(antes).not.toContain(texto("talento.postular.boton"));
  expect(antes).not.toContain(texto("talento.reportes.boton"));
  responder();
  await cargando;
  await vi.waitFor(() => expect(dibujar()).toContain(texto("talento.postular.boton")));
  expect(dibujar()).toContain(texto("talento.reportes.boton"));
});
