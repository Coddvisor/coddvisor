// EX-19 y RF-CAJ-10: «1 compra» y «5 compras». Una frase con una cantidad tiene
// una clave para el singular y otra para el plural, y la forma la elige el
// idioma (Intl.PluralRules), no un «si es 1» escrito en la pantalla.
import { assert, describe, it } from "vitest";
import { formaDeCantidad } from "../publico.ts";

describe("la forma de una cantidad (EX-19)", () => {
  it("EX-19: uno es singular; cero, dos y doce, plural", () => {
    assert.equal(formaDeCantidad(1), "uno");
    for (const n of [0, 2, 5, 12, 55, 1000]) assert.equal(formaDeCantidad(n), "otros", String(n));
  });

  it("EX-19: una cantidad que no es entera no es singular", () => {
    assert.equal(formaDeCantidad(1.5), "otros");
  });
});
