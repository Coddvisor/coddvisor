// EX-18: contraste según WCAG 2.2 nivel AA, en los dos modos. 4.5 a 1 para el
// texto y 3 a 1 para lo que no es texto pero hay que ver: el anillo de foco, el
// borde que dice dónde está un control y las barras de un gráfico.
import { assert, describe, it } from "vitest";
import { temas } from "../generado/nombres.ts";
import { contraste, hex, tokens } from "./apoyo.ts";

const TEXTO = 4.5;
const NO_TEXTO = 3;

/** [lo de adelante, lo de atrás, lo que pide] */
const PAREJAS: [string, string, number][] = [
  ["color.foreground", "color.background", TEXTO],
  ["color.foreground", "color.card", TEXTO],
  ["color.foreground", "color.muted", TEXTO],
  ["color.subtle-foreground", "color.background", TEXTO],
  ["color.subtle-foreground", "color.card", TEXTO],
  ["color.muted-foreground", "color.background", TEXTO],
  ["color.muted-foreground", "color.card", TEXTO],
  ["color.muted-foreground", "color.muted", TEXTO],
  // La píldora elegida: rellena en la tinta, con su texto en el fondo (EX-08).
  ["color.background", "color.foreground", TEXTO],
  ["color.primary-foreground", "color.primary", TEXTO],
  ["color.primary-foreground", "color.primary-pressed", TEXTO],
  ["color.secondary-foreground", "color.secondary", TEXTO],
  ["color.link", "color.background", TEXTO],
  ["color.link", "color.card", TEXTO],
  ["color.emphasis", "color.card", TEXTO],
  ["color.success", "color.success-surface", TEXTO],
  ["color.warning", "color.warning-surface", TEXTO],
  ["color.error", "color.error-surface", TEXTO],
  ["color.error", "color.card", TEXTO],
  ["color.qr", "color.qr-background", TEXTO],
  ["color.ring", "color.background", NO_TEXTO],
  ["color.ring", "color.card", NO_TEXTO],
  ["color.border-control", "color.card", NO_TEXTO],
  ["color.border-control", "color.background", NO_TEXTO],
  // La línea que separa la franja del bloque cobalto: sin ella, su primer tono, también cobalto, se pierde.
  ["color.brand-stripe-line", "color.brand-stripe-1", NO_TEXTO],
  ["color.avatar-foreground", "color.avatar-1", TEXTO],
  ["color.avatar-foreground", "color.avatar-2", TEXTO],
  ["color.avatar-foreground", "color.avatar-3", TEXTO],
  ["color.avatar-foreground", "color.avatar-4", TEXTO],
  ["color.chart", "color.card", NO_TEXTO],
  ["color.chart-today", "color.card", NO_TEXTO],
];

describe("EX-18: cada pareja llega a su contraste en los dos modos", () => {
  for (const tema of temas) {
    for (const [adelante, atras, pide] of PAREJAS) {
      it(`${tema}: ${adelante} sobre ${atras} llega a ${pide} a 1`, async () => {
        const t = await tokens(tema);
        const razon = contraste(hex(t, adelante), hex(t, atras));
        assert.isAtLeast(razon, pide, `${razon.toFixed(2)} a 1`);
      });
    }
  }

  it("el borde fuerte no llega a 3 a 1: por eso un control usa border-control", async () => {
    const t = await tokens();
    assert.isBelow(contraste(hex(t, "color.border-strong"), hex(t, "color.card")), NO_TEXTO);
  });

  it("el código QR es oscuro sobre claro también en el modo oscuro", async () => {
    for (const tema of temas) {
      const t = await tokens(tema);
      assert.equal(hex(t, "color.qr"), hex(t, "palette.cobalt"));
      assert.equal(hex(t, "color.qr-background"), hex(t, "palette.white"));
    }
  });
});
