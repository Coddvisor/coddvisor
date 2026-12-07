// Los tokens: los colores son los de la marca, lo generado está al día y cada
// pareja de texto y fondo se lee en claro y en oscuro (RF-TAL-19, sin faltas de
// accesibilidad; EX-17 y EX-18).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { assert, describe, it } from "vitest";
import { colorDelPapel, generarTemaWeb, leerTokens, primitivos } from "../generar.ts";

const AQUI = join(import.meta.dirname, "..");
const MARCA = readFileSync(join(AQUI, "..", "..", "marca", "colores.css"), "utf8");

/** Las propiedades «--nombre: #hex» de un bloque de marca/colores.css. */
function coloresDelBloque(bloque: string): Map<string, string> {
  return new Map(
    [...bloque.matchAll(/--([a-z0-9-]+):\s*(#[0-9A-Fa-f]{6})/g)].map((m) => [
      m[1] as string,
      (m[2] as string).toUpperCase(),
    ]),
  );
}
const claro = coloresDelBloque(MARCA.slice(0, MARCA.indexOf("@media")));
const oscuro = coloresDelBloque(MARCA.slice(MARCA.lastIndexOf('[data-tema="oscuro"]')));

/** Contraste WCAG 2.2 entre dos colores #RRGGBB. */
function contraste(a: string, b: string): number {
  const luz = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    }) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
}

describe("tokens: la marca, en tres niveles", () => {
  const tokens = leerTokens();

  it("RF-TAL-19: los colores primitivos son los de marca/colores.css, en claro y en oscuro", () => {
    for (const [nombre, hex] of primitivos(tokens)) {
      if (nombre.startsWith("oscuro.")) {
        const propio = nombre.slice("oscuro.".length);
        assert.strictEqual(hex, oscuro.get(propio), nombre);
      } else {
        assert.strictEqual(hex, claro.get(nombre), nombre);
      }
    }
  });

  it("RF-TAL-19: tema.web.css está al día con tokens.json", () => {
    const generado = readFileSync(join(AQUI, "tema.web.css"), "utf8");
    assert.strictEqual(
      generado,
      generarTemaWeb(tokens),
      "Corra «pnpm --filter @coddvisor/tokens generar»",
    );
  });

  it("RF-TAL-19: cada pareja de texto y fondo llega a AA, en claro y en oscuro", () => {
    const parejas: [string, string, number][] = [
      ["foreground", "background", 4.5],
      ["foreground", "card", 4.5],
      ["muted-foreground", "card", 4.5],
      ["muted-foreground", "background", 4.5],
      ["subtle-foreground", "card", 4.5],
      ["primary-foreground", "primary", 4.5],
      ["secondary-foreground", "secondary", 4.5],
      ["link", "background", 4.5],
      ["link", "card", 4.5],
      ["danger", "danger-surface", 4.5],
      ["danger", "card", 4.5],
      ["brand-foreground", "brand", 4.5],
      ["ring", "background", 3],
      ["input", "card", 3],
      ["input", "background", 3],
    ];
    for (const modo of ["claro", "oscuro"] as const) {
      for (const [texto, fondo, minimo] of parejas) {
        const c = contraste(colorDelPapel(tokens, texto, modo), colorDelPapel(tokens, fondo, modo));
        assert.isAtLeast(c, minimo, `${texto} sobre ${fondo}, en ${modo}: ${c.toFixed(2)}`);
      }
    }
  });

  it("RF-TAL-19: las letras van en dos pesos, 400 y 500 (design-taste-frontend)", () => {
    const pesos = Object.entries(tokens.weight as Record<string, unknown>)
      .filter(([nombre]) => !nombre.startsWith("$"))
      .map(([, t]) => (t as { $value: number }).$value);
    assert.isNotEmpty(pesos);
    for (const peso of pesos) assert.include([400, 500], peso);
  });

  it("RF-TAL-19: la tarjeta lleva su luz de arriba en oscuro, distinta de su fondo", () => {
    assert.notStrictEqual(
      colorDelPapel(tokens, "card-edge-top", "oscuro"),
      colorDelPapel(tokens, "card", "oscuro"),
    );
  });
});
