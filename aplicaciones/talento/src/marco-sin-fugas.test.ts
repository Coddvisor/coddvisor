// El menú del marco no ofrece lo que no abre ni se rompe con lo que no esperaba (revisión adversaria de R12,
// solicitud 3, fugas F2 y F4): sin acceso al negocio no hay lado del negocio, y una respuesta 200 que no es JSON
// (un portal cautivo) deja el marco de la visita. Dibuja la raíz como HTML con un fetch falso; sin navegador.
import { texto } from "@coddvisor/textos";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loQueFalta } from "./en-camino.ts";
import { router as base } from "./enrutador.ts";
import { Cargando, ErrorDeLaPagina, NoExiste } from "./estados.tsx";

type Tabla = Record<string, { estado: number; cuerpo?: unknown; crudo?: string }>;

function falsoFetch(tabla: () => Tabla) {
  return vi.fn(async (entrada: RequestInfo | URL) => {
    const ruta = new URL(String(entrada), "http://x").pathname;
    const f = tabla()[ruta] ?? {
      estado: 404,
      cuerpo: { clave: "identidad.errores.no_encontrado" },
    };
    return new Response(f.crudo ?? JSON.stringify(f.cuerpo ?? {}), {
      status: f.estado,
      headers: { "content-type": f.crudo === undefined ? "application/json" : "text/html" },
    });
  });
}

const NEGOCIO = "0190f1f0-0000-7000-8000-000000000001";
const cuenta = (nombre: string, negocioActivo: string | null = null) => ({
  estado: 200,
  cuerpo: {
    id: "0190f1f0-0000-7000-8000-0000000000aa",
    nombre,
    correo: "x@example.com",
    negocioActivo,
  },
});

/** Los `<nav ...>...</nav>` de la página: el menú de la cabecera y la barra de abajo. */
const navs = (html: string) => (html.match(/<nav[\s\S]*?<\/nav>/g) ?? []).join("\n");

/** Un enrutador nuevo con las mismas rutas, en memoria (en node el del programa no tiene historial). */
function enrutadorEn(ruta: string) {
  return createRouter({
    routeTree: base.routeTree,
    history: createMemoryHistory({ initialEntries: [ruta] }),
    defaultPendingComponent: Cargando,
    defaultErrorComponent: ErrorDeLaPagina,
    defaultNotFoundComponent: NoExiste,
  });
}

const dibujar = (r: ReturnType<typeof enrutadorEn>) =>
  renderToString(createElement(RouterProvider, { router: r }));

async function pintar(ruta: string): Promise<string> {
  const r = enrutadorEn(ruta);
  await r.load();
  // La portada no espera la cuenta: aquí se mira lo que queda cuando ya llegó.
  await loQueFalta(r.state.matches[0]?.loaderData);
  return dibujar(r);
}

let tabla: Tabla = {};
beforeEach(() => {
  tabla = {};
  vi.stubGlobal(
    "fetch",
    falsoFetch(() => tabla),
  );
  vi.stubGlobal("navigator", { webdriver: false });
});
afterEach(() => vi.unstubAllGlobals());

describe("RF-TAL-19, EX-26: las pestañas de un negocio del que la cuenta ya no es parte", () => {
  it("con el negocio activo pero sin acceso (permisos 404) no ve «Mis avisos» ni «Ir a mi negocio»", async () => {
    tabla = {
      "/api/cuenta": cuenta("Ex Integrante", NEGOCIO),
      "/api/negocio/permisos": {
        estado: 404,
        cuerpo: { clave: "identidad.errores.no_encontrado" },
      },
      "/api/talento/avisos": { estado: 404, cuerpo: { clave: "identidad.errores.no_encontrado" } },
    };
    const html = await pintar("/avisos");
    // Control: la página dice «Ya no tiene acceso a este negocio».
    expect(html).toContain(texto("talento.errores.ya_no_tiene_acceso"));
    // La fuga: el menú del negocio sigue ahí, con su pestaña y el atajo «Ir a mi negocio».
    expect(navs(html)).not.toContain('href="/avisos"');
    expect(html).not.toContain(texto("talento.menu.ir_a_mi_negocio"));
    // Ni en el menú de la cuenta (RF-TAL-59), que sí está, con lo de quien busca trabajo.
    expect(html).toContain('href="/perfil"');
    expect(html).not.toContain('href="/negocio');
  });
});

describe("RF-TAL-19: si /api/cuenta responde 200 sin JSON, la web conserva su marco", () => {
  it("una respuesta 200 con HTML no rompe la raíz: se ve el marco de la visita", async () => {
    tabla = { "/api/cuenta": { estado: 200, crudo: "<!doctype html><html></html>" } };
    const html = await pintar("/");
    expect(html).toContain(texto("talento.marco.linea_privada"));
    expect(navs(html)).toContain(`href="/entrar"`);
  });
  it("permisos 200 sin JSON, con negocio activo, tampoco rompe la raíz", async () => {
    tabla = {
      "/api/cuenta": cuenta("Dueña", NEGOCIO),
      "/api/negocio/permisos": { estado: 200, crudo: "<!doctype html>" },
    };
    const html = await pintar("/");
    expect(html).toContain(texto("talento.marco.linea_privada"));
  });
});
