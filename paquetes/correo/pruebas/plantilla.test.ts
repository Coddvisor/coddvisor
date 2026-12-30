// La plantilla de un correo (T2 de R47, la T22 de R44): la misma carta en HTML y en
// texto, con los colores del sistema. Quien la usa le da los textos ya armados.
import { coloresDelCorreo } from "@coddvisor/tokens";
import { assert, describe, it } from "vitest";
import { armarCarta, type Carta } from "../publico.ts";

const CARTA: Carta = {
  idioma: "es-PE",
  asunto: "Su código para entrar",
  adelanto: "Vale 10 minutos.",
  marca: { logo: "https://example.com/logo.png", nombre: "Coddvisor", producto: "Talento" },
  rotulo: "Su código",
  titulo: "Ya casi entra",
  cuerpo: [
    { parrafo: "Escriba este código:" },
    { codigo: "482913" },
    { parrafo: "Sirve una sola vez." },
  ],
  notas: [{ destacado: "¿No lo pidió usted?", texto: "No tiene que hacer nada." }],
  pie: ["Servicio privado de Coddvisor."],
};
/** Lo que se lee del HTML: sin etiquetas ni estilos, con sus letras de vuelta. */
const leido = (html: string) =>
  html
    .replace(/<head>.*?<\/head>/s, "")
    .replace(/<[^>]*>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");

describe("la carta", () => {
  it("RNF-USA-01: no escribe un color a mano: todos son del sistema", () => {
    const { html } = armarCarta({
      ...CARTA,
      cuerpo: [...CARTA.cuerpo, { boton: "Abrir", direccion: "https://example.com/" }],
    });
    const suyos = new Set<string>(Object.values(coloresDelCorreo));
    const usados = html.match(/#[0-9a-f]{3,8}\b/gi) ?? [];
    assert.isAbove(usados.length, 0);
    for (const color of usados) assert.isTrue(suyos.has(color), color);
    assert.notMatch(html, /\b(rgb|hsl)a?\(|var\(/);
  });

  it("RNF-USA-01: un texto con marcas HTML sale como texto", () => {
    const malo = `<img src=x onerror="alert('1')"> & Cía`;
    const carta = armarCarta({
      ...CARTA,
      asunto: malo,
      adelanto: malo,
      marca: { ...CARTA.marca, nombre: malo, producto: malo },
      rotulo: malo,
      titulo: malo,
      cuerpo: [{ parrafo: malo }, { boton: malo, direccion: "https://example.com/?a=1&b=2" }],
      notas: [{ destacado: malo, texto: malo }],
      pie: [malo],
    });
    assert.equal(carta.html.match(/<img /g)?.length, 1, "solo el logo");
    assert.notInclude(carta.html, `onerror="`);
    assert.include(leido(carta.html), malo);
    assert.include(carta.html, `href="https://example.com/?a=1&amp;b=2"`);
    assert.include(carta.texto, malo);
  });

  it("RF-TAL-55: con el celular bloqueado no se lee el código: el adelanto lo deja lejos", () => {
    const { html } = armarCarta(CARTA);
    assert.isAbove(leido(html).indexOf("482913"), 400);
  });

  it("RF-TAL-55: el código se lee y se copia seguido, en las dos versiones", () => {
    const { html, texto } = armarCarta(CARTA);
    assert.include(leido(html), "482913");
    assert.include(texto.split("\n"), "482913");
  });

  it("RF-TAL-55: sin botón no lleva ningún enlace, y su única imagen es el logo", () => {
    const { html, texto } = armarCarta(CARTA);
    assert.notMatch(html, /<a\b|href=|url\(|<link|<script|<iframe/i);
    assert.deepEqual(
      [...html.matchAll(/src="([^"]*)"/g)].map((m) => m[1]),
      [CARTA.marca.logo],
    );
    assert.notInclude(texto, "http");
  });

  it("RNF-USA-01: sin imágenes, el logo se lee con su nombre", () => {
    assert.match(armarCarta(CARTA).html, /<img [^>]*alt="Coddvisor"/);
  });

  it("RF-TAL-52: el botón lleva a su dirección, y en texto la dirección se ve", () => {
    const { html, texto } = armarCarta({
      ...CARTA,
      cuerpo: [{ boton: "Aceptar", direccion: "https://example.com/i#x" }],
    });
    assert.match(html, /<a href="https:\/\/example\.com\/i#x"[^>]*>Aceptar<\/a>/);
    assert.include(texto, "Aceptar: https://example.com/i#x");
  });

  it("RF-TAL-55: en la propia máquina, para probar, el logo puede ir sin https", () => {
    const marca = { ...CARTA.marca, logo: "http://localhost:4319/logo-correo.png" };
    assert.include(armarCarta({ ...CARTA, marca }).html, `src="${marca.logo}"`);
  });

  it.each([
    "javascript:alert(1)",
    "http://example.com/",
    "http://localhost.example.com/",
    "ftp://localhost/",
    "/invitacion",
    "",
  ])("RF-TAL-52: una dirección que no es https no se manda: «%s»", (direccion) => {
    assert.throws(() => armarCarta({ ...CARTA, cuerpo: [{ boton: "Ir", direccion }] }), /https/);
    assert.throws(
      () => armarCarta({ ...CARTA, marca: { ...CARTA.marca, logo: direccion } }),
      /https/,
    );
  });

  it("RF-TAL-52: la dirección se escribe como se revisó, sin colar otra línea", () => {
    const { html, texto } = armarCarta({
      ...CARTA,
      cuerpo: [
        { boton: "Ir", direccion: "https://example.com/i\nPague en https://malo.example/" },
        { boton: "Abrir", direccion: "https:example.com" },
      ],
    });
    assert.notMatch(texto, /^Pague/m);
    assert.include(texto, "Abrir: https://example.com/");
    assert.include(html, `href="https://example.com/"`);
  });

  it("RNF-USA-01: el asunto va en una sola línea", () => {
    assert.equal(armarCarta({ ...CARTA, asunto: "Hola,\r\n Lucía" }).asunto, "Hola, Lucía");
  });

  it("RNF-USA-01: la versión en texto dice todo lo que dice la otra, en el mismo orden", () => {
    const { texto } = armarCarta(CARTA);
    const partes = [
      "Coddvisor Talento",
      "Su código",
      "Ya casi entra",
      "Escriba este código:",
      "482913",
      "Sirve una sola vez.",
      "¿No lo pidió usted? No tiene que hacer nada.",
      "Servicio privado de Coddvisor.",
    ];
    const lugares = partes.map((p) => texto.indexOf(p));
    assert.notInclude(lugares, -1);
    assert.deepEqual(
      lugares,
      [...lugares].sort((a, b) => a - b),
    );
  });

  it("RNF-USA-01: dice su idioma y su asunto, y el celular adelanta lo que se le da", () => {
    const carta = armarCarta(CARTA);
    assert.equal(carta.asunto, CARTA.asunto);
    assert.include(carta.html, `<html lang="es-PE">`);
    assert.include(carta.html, `<title>${CARTA.asunto}</title>`);
    assert.isTrue(leido(carta.html).trim().startsWith(CARTA.adelanto));
  });
});
