// RF-TAL-19, EX-08 (R36): la portada la pone cada página, y la raíz ya no la envuelve. Lo que se ve cuando esa
// página no llega a ponerla (falla o no existe) lleva igual su Marco, su título y los márgenes de una página, y la
// franja sigue en la cabecera. Dibuja la raíz como HTML, con una página de prueba; sin navegador.
import { texto } from "@coddvisor/textos";
import { Encabezado, Pagina } from "@coddvisor/ui-web";
import {
  createMemoryHistory,
  createRoute,
  createRouter,
  notFound,
  RouterProvider,
} from "@tanstack/react-router";
import { createElement, Fragment } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Cargando, ErrorDeLaPagina, NoExiste } from "./estados.tsx";
import type { DatosDeLaRuta } from "./menu.ts";
import { raiz } from "./rutas/raiz.tsx";

// Angosta, aunque en la web una página con portada es la ancha (menu.test.ts): la ancha es también la de fábrica de
// Pagina, y con ella no se vería si el error o lo que no existe dejan de leer el ancho de su ruta.
const CON_PORTADA: DatosDeLaRuta = {
  lado: "ninguno",
  pestana: null,
  ancho: "angosta",
  portada: true,
};

function PaginaDePrueba() {
  return createElement(
    Fragment,
    null,
    createElement(Encabezado, { portada: "baja", titulo: "Su página", bajada: "De qué trata" }),
    createElement(Pagina, { ancho: "angosta", children: "Lo de adentro" }),
  );
}

const ruta = <Camino extends string>(
  path: Camino,
  loader: () => unknown,
  staticData = CON_PORTADA,
) =>
  createRoute({ getParentRoute: () => raiz, path, staticData, loader, component: PaginaDePrueba });

const arbol = raiz.addChildren([
  ruta("/bien", () => null),
  ruta("/falla", () => {
    throw new Error("identidad.errores.algo_fallo");
  }),
  ruta("/no-esta", () => {
    throw notFound();
  }),
  // La misma falla en una página que no pone portada: la raíz la envuelve como siempre.
  ruta(
    "/falla-sin-portada",
    () => {
      throw new Error("identidad.errores.algo_fallo");
    },
    { lado: "ninguno", pestana: null, ancho: "angosta" },
  ),
]);

async function pintar(camino: string): Promise<string> {
  const router = createRouter({
    routeTree: arbol,
    history: createMemoryHistory({ initialEntries: [camino] }),
    defaultPendingComponent: Cargando,
    defaultErrorComponent: ErrorDeLaPagina,
    defaultNotFoundComponent: NoExiste,
  });
  await router.load();
  // La página de prueba no es una ruta de la web: sus tipos no son los del enrutador.
  return renderToString(createElement(RouterProvider, { router: router as never }));
}

/** Lo que va dentro de <main>, sin las marcas que React deja entre sus piezas. */
const contenido = (h: string) =>
  (/<main[^>]*>([\s\S]*)<\/main>/.exec(h)?.[1] ?? "").replaceAll(/<!--.*?-->/g, "");
/** Los anchos de las cajas de Pagina que hay dentro de <main>. */
const paginas = (h: string) =>
  [...contenido(h).matchAll(/class="mx-auto w-full flex flex-col max-w-([a-z-]+)/g)].map(
    (m) => m[1],
  );
const titulos = (h: string) => [...h.matchAll(/<h1[^>]*>(.*?)<\/h1>/g)].map((m) => m[1]);

beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response("{}", { status: 401 })),
  );
  vi.stubGlobal("navigator", { webdriver: false });
});
afterEach(() => vi.unstubAllGlobals());

describe("RF-TAL-19, EX-08: una página con portada, cuando se ve y cuando no llega", () => {
  it("bien: su portada va antes de su Pagina, no dentro", async () => {
    const h = await pintar("/bien");
    expect(contenido(h)).toMatch(/^<div data-portada="baja"/);
    expect(titulos(h)).toEqual(["Su página"]);
    expect(paginas(h)).toEqual(["content-narrow"]);
  });

  it("si falla o no existe: sin portada, con su título, en una sola Pagina del ancho de su ruta y con el paso que sigue", async () => {
    for (const [camino, titulo, paso] of [
      ["/falla", "talento.error.titulo", "talento.error.reintentar"],
      ["/no-esta", "talento.no_existe.titulo", "talento.no_existe.ir_a_los_avisos"],
    ] as const) {
      const h = await pintar(camino);
      expect(contenido(h), camino).not.toContain("data-portada");
      expect(titulos(h), camino).toEqual([texto(titulo)]);
      expect(paginas(h), camino).toEqual(["content-narrow"]);
      expect(contenido(h), camino).toContain(texto(paso));
      expect(h, camino).toContain(texto("talento.marco.linea_privada"));
    }
  });

  it("en una página sin portada, la Pagina de la raíz es la única: la del error no suma otra", async () => {
    const h = await pintar("/falla-sin-portada");
    expect(titulos(h)).toEqual([texto("talento.error.titulo")]);
    expect(paginas(h)).toEqual(["content-narrow"]);
    // Una dirección que nadie tiene: la pone el enrutador, en la columna de la raíz.
    const nada = await pintar("/no-hay-nada-aqui");
    expect(titulos(nada)).toEqual([texto("talento.no_existe.titulo")]);
    expect(paginas(nada)).toEqual(["column"]);
  });
});
