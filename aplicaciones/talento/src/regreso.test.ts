// R30, T4 (RF-TAL-08 y RF-TAL-01): quien toca Postular sin cuenta entra y vuelve
// a ese aviso. La entrada solo cree un número de aviso y arma ella misma el
// regreso: nada de lo que venga escrito en el enlace lleva a otro lugar. Dibuja
// las pantallas como HTML, sin navegador; el recorrido entero está en
// pruebas-e2e/postular.e2e.ts.
import { texto } from "@coddvisor/textos";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { entrarConGoogle } from "./cliente.ts";
import { router as base } from "./enrutador.ts";
import {
  DESDE_PARA_NEGOCIOS,
  type NumeroDeAviso,
  numeroDeAviso,
  regresoDe,
  siguePostulando,
  tocaSeguir,
} from "./regreso.ts";

const ORIGEN = "https://talento.coddvisor.test";
const AVISO = "0193f7a2-0000-7000-8000-000000000001";
const PUESTO = "Ayudante de panadería";
const FICHA = {
  id: AVISO,
  puesto: PUESTO,
  oficio: "cocina",
  distrito: "Comas",
  publicadoEn: "2026-12-01T12:00:00Z",
  venceEn: "2027-01-15T12:00:00Z",
  direccion: "ayudante-de-panaderia-abc234",
  numeroDeVersion: 1,
  tareas: "Ayudar.",
  pideExperiencia: false,
  nombrePublico: null,
  rucActivoYHabido: false,
  opciones: [],
};
const CATALOGOS = { oficios: [], motivosDeReporte: [], consentimiento: null };

/** Todo lo que se puede escribir donde va el número de un aviso y no lo es. */
const NO_ES_UN_AVISO: readonly unknown[] = [
  "",
  "//malo.example",
  "///malo.example/robar",
  "https://malo.example/robar",
  "HTTPS://malo.example",
  "https:malo.example",
  "javascript:alert(1)",
  "JaVaScRiPt:alert(1)",
  "data:text/html,<script>alert(1)</script>",
  "\\\\malo.example",
  "/\\malo.example",
  "\\/malo.example",
  "%2F%2Fmalo.example",
  "%5C%5Cmalo.example",
  "%252F%252Fmalo.example",
  "/cuenta",
  "../cuenta",
  `${AVISO}/../../equipo`,
  `${AVISO}?postular=1&de=x`,
  `${AVISO}#x`,
  `${AVISO}@malo.example`,
  `${AVISO}.malo.example`,
  `//malo.example/${AVISO}`,
  `${AVISO}\n`,
  `\n${AVISO}`,
  ` ${AVISO}`,
  `${AVISO}\u0000`,
  `${AVISO}\t//malo.example`,
  AVISO.slice(0, -1),
  AVISO.replaceAll("-", ""),
  "-".repeat(36),
  "0".repeat(36),
  "ayudante-de-panaderia-abc234",
  [AVISO],
  [AVISO, "//malo.example"],
  { toString: () => AVISO },
  123,
  true,
  null,
  undefined,
];

function visita(agente = "", respuestas: Readonly<Record<string, unknown>> = {}) {
  vi.stubGlobal("navigator", { userAgent: agente, webdriver: false });
  vi.stubGlobal("location", { origin: ORIGEN, pathname: "/", hash: "" });
  vi.stubGlobal("window", { location: { ...globalThis.location, assign: () => {} } });
  vi.stubGlobal("history", { state: null, replaceState: () => {} });
  vi.stubGlobal("sessionStorage", { getItem: () => null, setItem: () => {}, removeItem: () => {} });
  const pedidos: { ruta: string; cuerpo: unknown }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (ruta: string, o?: { body?: string }) => {
      pedidos.push({ ruta, cuerpo: o?.body ? JSON.parse(o.body) : null });
      const r = respuestas[ruta];
      return r === undefined
        ? new Response("{}", { status: 401 })
        : new Response(JSON.stringify(r), { status: 200 });
    }),
  );
  return pedidos;
}
const CON_FICHA = {
  [`/api/talento/publico/avisos/${AVISO}`]: FICHA,
  "/api/talento/publico/catalogos": CATALOGOS,
};

/** Sin navegador, el enrutador responde la redirección como un servidor: a dónde manda, o null. */
function aDondeManda(r: { readonly _serverResult?: unknown }): URL | null {
  const { redirect } = (r._serverResult ?? {}) as { redirect?: { headers: Headers } };
  const a = redirect?.headers.get("location");
  return a ? new URL(a, ORIGEN) : null;
}

async function abrir(ruta: string) {
  const r = createRouter({
    routeTree: base.routeTree,
    history: createMemoryHistory({ initialEntries: [ruta] }),
  });
  await r.load();
  return { r, html: renderToString(createElement(RouterProvider, { router: r })) };
}

/** La entrada en esa dirección. Lo que la ruta no acepta lo quita de la dirección y vuelve a abrirse. */
async function abrirLaEntrada(ruta: string) {
  const primera = await abrir(ruta);
  const limpia = aDondeManda(primera.r);
  if (!limpia) return primera;
  expect(limpia.origin, ruta).toBe(ORIGEN);
  expect(limpia.pathname, ruta).toBe("/entrar");
  const segunda = await abrir(limpia.pathname + limpia.search);
  expect(aDondeManda(segunda.r), ruta).toBeNull();
  return segunda;
}

/** A dónde manda a volver, y a dónde si Google falla, quien toca el botón en esa dirección. */
async function regresoDesde(ruta: string) {
  const { r } = await abrirLaEntrada(ruta);
  const pedidos = visita("", { "/api/auth/sign-in/social": {} });
  // Lo mismo que hace la pantalla: usa lo que la ruta le da, sin revisarlo otra vez.
  const entrada = r.state.matches.at(-1);
  expect(entrada?.routeId, ruta).toBe("/entrar");
  const { aviso } = (entrada?.search ?? {}) as { aviso?: NumeroDeAviso };
  await entrarConGoogle(regresoDe(aviso));
  const { callbackURL, errorCallbackURL } = (pedidos.at(-1)?.cuerpo ?? {}) as Record<
    string,
    string
  >;
  return { callbackURL, errorCallbackURL };
}

beforeEach(() => {
  visita();
});
afterEach(() => vi.unstubAllGlobals());

describe("RF-TAL-01 y RF-TAL-08: el regreso de la entrada", () => {
  it("RF-TAL-08: con el número de un aviso, vuelve a ese aviso a seguir postulando; si Google falla, a la entrada con el aviso", async () => {
    expect(await regresoDesde(`/entrar?aviso=${AVISO}`)).toEqual({
      callbackURL: `/trabajos/${AVISO}?postular=1`,
      errorCallbackURL: `/entrar?aviso=${AVISO}`,
    });
  });

  it("RF-TAL-01 y RF-TAL-08: con otra cosa que un número de aviso, el regreso es /cuenta", async () => {
    const A_CUENTA = { callbackURL: "/cuenta", errorCallbackURL: "/entrar" };
    expect(await regresoDesde("/entrar")).toEqual(A_CUENTA);
    for (const malo of NO_ES_UN_AVISO) {
      expect(numeroDeAviso(malo), String(JSON.stringify(malo))).toBeUndefined();
      // Escrito tal cual en la dirección, y también codificado.
      if (typeof malo !== "string") continue;
      expect(await regresoDesde(`/entrar?aviso=${encodeURIComponent(malo)}`), malo).toEqual(
        A_CUENTA,
      );
    }
    for (const escrito of [
      "aviso=//malo.example",
      "aviso=https://malo.example",
      "aviso=\\\\malo.example",
      "aviso=%2F%2Fmalo.example",
      "aviso=%255C%255Cmalo.example",
      `aviso=${AVISO}&aviso=//malo.example`,
      `aviso=["${AVISO}"]`,
      "volver=//malo.example",
      "callbackURL=https://malo.example",
    ])
      expect(await regresoDesde(`/entrar?${escrito}`), escrito).toEqual(A_CUENTA);
  });

  it("RF-TAL-01: desde «Para negocios» vuelve a su cuenta y, si Google falla, a ese lado", async () => {
    const pedidos = visita("", { "/api/auth/sign-in/social": {} });
    await entrarConGoogle(DESDE_PARA_NEGOCIOS);
    expect(pedidos.at(-1)?.cuerpo).toMatchObject({
      callbackURL: "/cuenta",
      errorCallbackURL: "/para-negocios",
    });
  });

  it("RF-TAL-08 y RF-TAL-01: el perfil tampoco cree lo escrito en su dirección: solo el número de un aviso", async () => {
    visita("", {
      "/api/cuenta": {
        id: "0193f7a2-0000-7000-8000-0000000000c1",
        nombre: "Persona de Prueba",
        correo: "persona@example.com",
      },
      "/api/talento/perfil": { perfil: null },
      "/api/talento/publico/catalogos": CATALOGOS,
    });
    // Lo que la pantalla recibe es lo que manda a la ficha al terminar.
    const elAviso = async (ruta: string) => {
      const primera = await abrir(ruta);
      const limpia = aDondeManda(primera.r);
      const { r } =
        limpia?.pathname === "/perfil" ? await abrir(limpia.pathname + limpia.search) : primera;
      const pagina = r.state.matches.at(-1);
      expect(pagina?.routeId, ruta).toBe("/perfil");
      return ((pagina?.search ?? {}) as { aviso?: unknown }).aviso;
    };
    expect(await elAviso(`/perfil?aviso=${AVISO}`)).toBe(AVISO);
    for (const malo of NO_ES_UN_AVISO)
      if (typeof malo === "string")
        expect(await elAviso(`/perfil?aviso=${encodeURIComponent(malo)}`), malo).toBeUndefined();
  });

  it("RF-TAL-01: el regreso armado, leído como lo lee un navegador, queda siempre en Talento", () => {
    for (const x of [...NO_ES_UN_AVISO, AVISO, AVISO.toUpperCase()]) {
      const { volverA, siFalla } = regresoDe(numeroDeAviso(x));
      for (const camino of [volverA, siFalla]) {
        const u = new URL(camino, ORIGEN);
        expect(u.origin, String(JSON.stringify(x))).toBe(ORIGEN);
        expect(u.pathname).toMatch(/^\/(cuenta|entrar|trabajos\/[0-9a-f-]{36})$/i);
      }
    }
  });
});

describe("RF-TAL-08: lo que dice la entrada", () => {
  it("RF-TAL-08: con un aviso a la vista, dice a qué puesto va a postular", async () => {
    visita("", CON_FICHA);
    const { html } = await abrirLaEntrada(`/entrar?aviso=${AVISO}`);
    expect(html).toContain(texto("talento.entrar.para_postular", { puesto: PUESTO }));
    // Sin perder que se entra con el correo y no con el celular (arreglo del 18-dic-2026).
    expect(html).toContain(texto("talento.entrar.texto"));
  });

  it("RF-TAL-08: si Google falló, sigue diciendo el puesto junto al error", async () => {
    visita("", CON_FICHA);
    const { html } = await abrirLaEntrada(`/entrar?aviso=${AVISO}&error=access_denied`);
    expect(html).toContain(texto("talento.entrar.para_postular", { puesto: PUESTO }));
    expect(html).toContain('role="alert"');
  });

  it("RF-TAL-08: si el aviso no está a la vista o no responde, dice su texto de siempre", async () => {
    const { html } = await abrirLaEntrada(`/entrar?aviso=${AVISO}`);
    expect(html).toContain(texto("talento.entrar.texto"));
    expect(html).not.toContain("Para postular a");
    expect(html).toContain(texto("talento.entrar.boton"));
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Promise.reject(new TypeError("sin red"))),
    );
    expect((await abrirLaEntrada(`/entrar?aviso=${AVISO}`)).html).toContain(
      texto("talento.entrar.texto"),
    );
  });

  it("RF-TAL-01: con otra cosa que un número de aviso no pregunta por ningún aviso ni repite lo escrito", async () => {
    const pedidos = visita("", CON_FICHA);
    const { html } = await abrirLaEntrada("/entrar?aviso=https%3A%2F%2Fmalo.example%2Frobar");
    expect(html).toContain(texto("talento.entrar.texto"));
    expect(html).not.toContain("malo.example");
    expect(pedidos.map((p) => p.ruta).filter((x) => x.includes("/publico/"))).toEqual([]);
  });

  it("RF-TAL-08: el puesto es un texto: lo que parezca código no lo es", async () => {
    visita("", {
      ...CON_FICHA,
      [`/api/talento/publico/avisos/${AVISO}`]: {
        ...FICHA,
        puesto: "<img src=x onerror=alert(1)>",
      },
    });
    expect((await abrirLaEntrada(`/entrar?aviso=${AVISO}`)).html).not.toContain("<img src=x");
  });

  it("RF-TAL-08 y RF-TAL-01: dentro de otra aplicación, el enlace que copia lleva al mismo aviso", async () => {
    visita(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 [FBAN/FBIOS;FBAV/480.0.0.0;]",
      CON_FICHA,
    );
    const { html } = await abrirLaEntrada(`/entrar?aviso=${AVISO}`);
    expect(html).toContain(`${ORIGEN}/entrar?aviso=${AVISO}<`);
    expect(html).not.toContain(texto("talento.entrar.otra_app_trabajo"));
  });
});

describe("RF-TAL-08: al volver, la ficha sigue el paso una sola vez", () => {
  it("RF-TAL-08: postular=1 llega a la ficha, no queda en la dirección y conserva de dónde venía", async () => {
    visita("", CON_FICHA);
    const { r } = await abrir(`/trabajos/${AVISO}?postular=1&de=cartel`);
    const a = aDondeManda(r);
    expect(`${a?.pathname}${a?.search}`).toBe(`/aviso/${FICHA.direccion}?de=cartel`);
    expect(tocaSeguir(AVISO)).toBe(true);
    // Volver atrás o repintar no la abre otra vez.
    expect(tocaSeguir(AVISO)).toBe(false);
  });

  it("RF-TAL-08: sin postular=1, o con otra cosa, la ficha se abre como siempre", async () => {
    visita("", CON_FICHA);
    for (const b of ["", "?postular=2", "?postular=si", "?postular=", "?postular=[1]"]) {
      expect(aDondeManda((await abrir(`/trabajos/${AVISO}${b}`)).r)?.pathname, b).toBe(
        `/aviso/${FICHA.direccion}`,
      );
      expect(tocaSeguir(AVISO), b).toBe(false);
    }
  });

  it("RF-TAL-08: lo pedido para un aviso no abre la hoja de otro", () => {
    siguePostulando(AVISO);
    expect(tocaSeguir("0193f7a2-0000-7000-8000-000000000002")).toBe(false);
    expect(tocaSeguir(AVISO)).toBe(false);
  });
});
