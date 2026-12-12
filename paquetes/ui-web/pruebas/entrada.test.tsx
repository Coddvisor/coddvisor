// Los componentes de las pantallas de entrada, dibujados como HTML: el botón de Google, el marco con su
// cielo, la escena del gato y la lista para elegir. Lo que pide un navegador (el foco, el teclado, el
// tamaño, «reducir movimiento», axe) lo revisan las pruebas de pruebas-navegador/.
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { assert, describe, it } from "vitest";
import { BotonDeGoogle } from "../src/index.ts";

const html = (nodo: React.ReactNode) => renderToStaticMarkup(nodo);

describe("EX-10, EX-18: el botón de Google", () => {
  it("es un botón que no envía formularios, con el logo de Google y su texto del catálogo", () => {
    const h = html(<BotonDeGoogle>Continuar con Google</BotonDeGoogle>);
    assert.match(h, /^<button type="button"/);
    assert.match(h, /<img[^>]*alt=""[^>]*>/, "el logo es decorativo: el texto ya dice Google");
    // Vite lo pone en la página como data: (pesa menos de 1 KiB): sin pedido aparte, y la «G» tal cual.
    const src = decodeURIComponent(/<img[^>]*src="([^"]+)"/.exec(h)?.[1] ?? "").replaceAll(
      "&#x27;",
      "'",
    );
    for (const color of ["#EA4335", "#4285F4", "#FBBC05", "#34A853"]) assert.include(src, color);
    assert.include(h, "Continuar con Google");
    assert.notMatch(h, /aria-busy="/);
  });

  it("trabajando, se anuncia, no se toca y muestra el reloj de arena en vez del logo", () => {
    const h = html(<BotonDeGoogle cargando>Continuar con Google</BotonDeGoogle>);
    assert.match(h, /aria-busy="true"/);
    assert.match(h, /disabled=""/);
    assert.include(h, 'data-icono="espera"');
    assert.notMatch(h, /<img/);
    assert.include(h, "Continuar con Google");
  });

  it("lleva los colores de Google, nunca el ámbar del botón principal", () => {
    const h = html(<BotonDeGoogle>Continuar con Google</BotonDeGoogle>);
    const clases = /class="([^"]+)"/.exec(h)?.[1]?.split(" ") ?? [];
    assert.includeMembers(clases, [
      "bg-google",
      "text-google-foreground",
      "border-google-border",
      "font-google",
    ]);
    assert.notInclude(clases, "bg-primary");
  });

  it("el logo es la «G» oficial de cuatro colores, tal cual: un archivo aparte que nadie recolorea", () => {
    const svg = readFileSync(new URL("../src/recursos/google-g.svg", import.meta.url), "utf8");
    assert.include(svg, 'viewBox="0 0 48 48"');
    const colores = [...svg.matchAll(/fill="(#[0-9A-F]{6})"/g)].map((m) => m[1]);
    assert.sameMembers(colores, ["#EA4335", "#4285F4", "#FBBC05", "#34A853"]);
    assert.notMatch(svg, /currentColor|var\(/, "el logo no toma el color del texto ni del tema");
  });
});
