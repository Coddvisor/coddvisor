// El código para escanear del cartel (R19 T18, RF-TAL-31): se dibuja como SVG
// propio y un decodificador de verdad (jsqr, solo de desarrollo) lee la misma
// dirección que se le dio. La prueba pinta el SVG en píxeles a mano, módulo por
// módulo, para no depender de un navegador.
import { createRequire } from "node:module";
import { renderToStaticMarkup } from "react-dom/server";
import { assert, describe, it } from "vitest";
import { CodigoQR } from "../src/para-imprimir.ts";

// jsqr se publica para CommonJS y sus tipos dicen `export default`: con require se obtiene la función
// misma, que es lo que el paquete entrega de verdad.
const jsQR = createRequire(import.meta.url)("jsqr") as typeof import("jsqr").default;

const PIXELES_POR_MODULO = 6;

/** Lee el SVG dibujado: su lado en módulos y cada módulo oscuro. */
function modulosDe(svg: string): { lado: number; oscuros: [number, number][] } {
  const caja = /viewBox="0 0 (\d+) (\d+)"/.exec(svg);
  assert.isNotNull(caja, "el SVG dice su tamaño");
  const lado = Number(caja?.[1]);
  assert.strictEqual(Number(caja?.[2]), lado, "el código es cuadrado");
  const d = /<path[^>]* d="([^"]+)"/.exec(svg)?.[1] ?? "";
  const oscuros = [...d.matchAll(/M(\d+) (\d+)h1v1h-1z/g)].map(
    (m) => [Number(m[1]), Number(m[2])] as [number, number],
  );
  return { lado, oscuros };
}

/** Pinta los módulos en píxeles: fondo claro y módulos oscuros, como en el papel. */
function leer(svg: string): string | null {
  const { lado, oscuros } = modulosDe(svg);
  const ancho = lado * PIXELES_POR_MODULO;
  const pixeles = new Uint8ClampedArray(ancho * ancho * 4).fill(255);
  for (const [x, y] of oscuros) {
    for (let dy = 0; dy < PIXELES_POR_MODULO; dy++) {
      for (let dx = 0; dx < PIXELES_POR_MODULO; dx++) {
        const i = ((y * PIXELES_POR_MODULO + dy) * ancho + (x * PIXELES_POR_MODULO + dx)) * 4;
        pixeles[i] = 0;
        pixeles[i + 1] = 0;
        pixeles[i + 2] = 0;
      }
    }
  }
  return jsQR(pixeles, ancho, ancho)?.data ?? null;
}

const dibujar = (direccion: string) =>
  renderToStaticMarkup(
    <CodigoQR direccion={direccion} etiqueta="Código para abrir el aviso en el teléfono" />,
  );

describe("RF-TAL-31: el código para escanear del cartel", () => {
  it("RF-TAL-31: un decodificador lee la dirección que se le dio, con ?de=cartel", () => {
    const direccion = "https://talento.coddvisor.com/aviso/k7m2qx-cocinero-la-victoria?de=cartel";
    assert.strictEqual(leer(dibujar(direccion)), direccion);
  });

  it("RF-TAL-31: una dirección con letras del español se lee como la misma dirección", () => {
    const direccion = "https://talento.coddvisor.com/aviso/k7m2qx-panadería-breña?de=cartel";
    assert.strictEqual(leer(dibujar(direccion)), new URL(direccion).href);
  });

  it("RF-TAL-31: deja el margen claro de cuatro módulos alrededor, que el lector necesita", () => {
    const { lado, oscuros } = modulosDe(
      dibujar("https://talento.coddvisor.com/aviso/k7m2qx?de=cartel"),
    );
    assert.isNotEmpty(oscuros);
    for (const [x, y] of oscuros) {
      assert.isAtLeast(x, 4);
      assert.isAtLeast(y, 4);
      assert.isBelow(x, lado - 4);
      assert.isBelow(y, lado - 4);
    }
  });

  it("RF-TAL-31: se anuncia como una imagen con su nombre, y pinta con los colores del código", () => {
    const svg = dibujar("https://talento.coddvisor.com/aviso/k7m2qx?de=cartel");
    assert.match(svg, /<svg[^>]* role="img"/);
    assert.match(svg, /aria-label="Código para abrir el aviso en el teléfono"/);
    assert.match(svg, /class="[^"]*\bbg-qr-background\b/);
    assert.match(svg, /fill="currentColor"/);
    assert.notMatch(svg, /#[0-9a-f]{3,6}\b|rgb\(/i, "ningún color escrito a mano");
  });

  it("control: un SVG sin módulos no se lee", () => {
    assert.isNull(leer('<svg viewBox="0 0 29 29"><path d=""/></svg>'));
  });
});
