// RF-TAL-18: para invitar a alguien, el dueño prepara su app de códigos en el
// mismo celular en que está. La clave no se copia a mano: la abre con un toque
// o la copia con un botón. Dibuja la pieza como HTML, sin navegador.
import { texto } from "@coddvisor/textos";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ClaveParaLaApp } from "./piezas/clave-para-la-app.tsx";

const SECRETO = "JBSWY3DPEHPK3PXP";
const DIRECCION = `otpauth://totp/Coddvisor:duena%40ejemplo.pe?secret=${SECRETO}&issuer=Coddvisor`;

describe("RF-TAL-18: la clave de la app de códigos, sin copiarla a mano", () => {
  const html = renderToStaticMarkup(createElement(ClaveParaLaApp, { direccion: DIRECCION }));

  it("RF-TAL-18: un enlace abre la app de códigos con la dirección que dio el servidor", () => {
    const enlace = /<a [^>]*href="([^"]+)"[^>]*>(?:(?!<\/a>).)*<\/a>/.exec(html);
    expect(enlace?.[1]?.replaceAll("&amp;", "&")).toBe(DIRECCION);
    expect(enlace?.[0]).toContain(texto("talento.equipo.abrir_app"));
  });

  it("RF-TAL-18: la clave sigue escrita a la vista, sola, y con su botón de copiar", () => {
    expect(html).toMatch(new RegExp(`>${SECRETO}<`));
    expect(html).toContain(texto("talento.equipo.clave"));
    expect(html).toContain(texto("talento.equipo.copiar_clave"));
  });

  // En la computadora no hay app que abrir ni se puede pegar en el celular: el
  // texto tiene que decir también que la clave se escribe.
  it("RF-TAL-18: el texto nombra las tres salidas, también escribir la clave en otro equipo", () => {
    const dicho = texto("talento.equipo.anotar_texto");
    expect(dicho).toContain(`«${texto("talento.equipo.abrir_app")}»`);
    expect(dicho).toMatch(/copie la clave/);
    expect(dicho).toMatch(/otro equipo, escriba [^.]*la clave/);
    for (const frase of dicho.split(/\.\s+/)) expect(frase.split(/\s+/).length).toBeLessThan(26);
  });
});
