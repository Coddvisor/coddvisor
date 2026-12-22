// RF-TAL-01: el aviso se comparte por Facebook, Instagram y los chats, y quien
// lo abre ahí queda en el navegador de esa aplicación, donde Google no deja
// entrar. Antes de mandar a la persona a Google, la web lo dice y le da el
// enlace para abrirlo en su navegador. El botón de Google se queda: si la
// señal se equivoca, nadie queda fuera. Dibuja las pantallas como HTML, sin
// navegador.
import { texto } from "@coddvisor/textos";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { router as base } from "./enrutador.ts";
import { esNavegadorDeOtraApp } from "./navegador-de-otra-app.ts";

const ANDROID = "Mozilla/5.0 (Linux; Android 10; K";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15";
const CHROME = `${ANDROID}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36`;
const EN_OTRA_APP: ReadonlyArray<readonly [string, string]> = [
  [
    "Facebook en Android",
    `${ANDROID}; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/480.0.0.0;]`,
  ],
  ["Facebook en iPhone", `${IPHONE} Mobile/15E148 [FBAN/FBIOS;FBAV/480.0.0.0;]`],
  ["Instagram en iPhone", `${IPHONE} Mobile/15E148 Instagram 350.0.0.0 (iPhone14,5; iOS 18_0)`],
  ["LINE", `${IPHONE} Mobile/15E148 Safari Line/14.0.0`],
  ["TikTok", `${IPHONE} Mobile/15E148 musical_ly_36.0.0 BytedanceWebview/d8a21c6`],
  [
    "otra aplicación de Android con su navegador",
    `${ANDROID}; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.0.0 Mobile Safari/537.36`,
  ],
];
const EN_SU_NAVEGADOR: ReadonlyArray<readonly [string, string]> = [
  ["Chrome en Android", CHROME],
  [
    "Samsung Internet",
    `${ANDROID}) AppleWebKit/537.36 SamsungBrowser/27.0 Chrome/125.0.0.0 Mobile Safari/537.36`,
  ],
  ["Safari en iPhone", `${IPHONE} Version/18.0 Mobile/15E148 Safari/604.1`],
  ["Chrome en iPhone", `${IPHONE} CriOS/140.0.0.0 Mobile/15E148 Safari/604.1`],
  ["sin decir quién es", ""],
];

const ORIGEN = "https://talento.coddvisor.test";
// Con la forma de un código de verdad: otro «#» no se toma como código.
const CODIGO = `0193f7a2-0000-7000-8000-000000000001.${"a".repeat(43)}`;

async function pintar(ruta: string): Promise<string> {
  const r = createRouter({
    routeTree: base.routeTree,
    history: createMemoryHistory({ initialEntries: [ruta] }),
  });
  await r.load();
  return renderToString(createElement(RouterProvider, { router: r }));
}

/** Una visita sin cuenta, en un navegador que dice ser `agente`. */
function visita(agente: string, hash = "") {
  vi.stubGlobal("navigator", { userAgent: agente, webdriver: false });
  vi.stubGlobal("location", { origin: ORIGEN, pathname: "/invitacion", hash });
  vi.stubGlobal("window", { location: globalThis.location });
  vi.stubGlobal("history", { state: null, replaceState: () => {} });
  vi.stubGlobal("sessionStorage", {
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {},
  });
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response("{}", { status: 401 })),
  );
}
afterEach(() => vi.unstubAllGlobals());

describe("RF-TAL-01: reconocer el navegador de otra aplicación", () => {
  it.each(EN_OTRA_APP)("RF-TAL-01: %s", (_, agente) => {
    expect(esNavegadorDeOtraApp(agente)).toBe(true);
  });
  it.each(EN_SU_NAVEGADOR)("RF-TAL-01: no es otra aplicación %s", (_, agente) => {
    expect(esNavegadorDeOtraApp(agente)).toBe(false);
  });
});

describe("RF-TAL-01: antes de ir a Google desde otra aplicación, se dice y se da el enlace", () => {
  const AGENTE = EN_OTRA_APP[0]?.[1] ?? "";

  it("RF-TAL-01: /entrar explica qué hacer, deja copiar el enlace y conserva el botón", async () => {
    visita(AGENTE);
    const html = await pintar("/entrar");
    expect(html).toContain(texto("talento.entrar.otra_app"));
    expect(html).toContain(`${ORIGEN}/entrar<`);
    expect(html).toContain(texto("talento.entrar.copiar"));
    expect(html).toContain(texto("talento.entrar.boton"));
    expect(html.indexOf(texto("talento.entrar.otra_app"))).toBeLessThan(
      html.indexOf(texto("talento.entrar.boton")),
    );
  });

  // El enlace que se copia es el de «Entrar»: quien venía de un trabajo lee que
  // tiene que buscarlo después.
  it("RF-TAL-01: /entrar avisa que el enlace no lleva al trabajo que miraba; la invitación no", async () => {
    visita(AGENTE);
    expect(await pintar("/entrar")).toContain(texto("talento.entrar.otra_app_trabajo"));
    visita(AGENTE, `#${CODIGO}`);
    expect(await pintar("/invitacion")).not.toContain(texto("talento.entrar.otra_app_trabajo"));
  });

  it("RF-TAL-01 y RF-TAL-18: en la invitación el enlace lleva su código, que la barra ya no tiene", async () => {
    visita(AGENTE, `#${CODIGO}`);
    const html = await pintar("/invitacion");
    expect(html).toContain(texto("talento.entrar.otra_app"));
    expect(html).toContain(`${ORIGEN}/invitacion#${CODIGO}<`);
  });

  it("RF-TAL-01: en su navegador no se dice nada de eso", async () => {
    visita(CHROME);
    const html = await pintar("/entrar");
    expect(html).not.toContain(texto("talento.entrar.otra_app_trabajo"));
    expect(html).toContain(texto("talento.entrar.boton"));
    expect(html).not.toContain(texto("talento.entrar.otra_app"));
    expect(html).not.toContain(texto("talento.entrar.copiar"));
  });
});
