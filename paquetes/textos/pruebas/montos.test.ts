// EX-13 y RNF-INT-03: el monto que escribe una persona se lee con los
// separadores de su idioma y perdona el formato, pero nunca redondea: lo que
// no cabe en los decimales de la moneda se rechaza, no se corta.
import { assert, describe, it } from "vitest";
import { leerMonto } from "../publico.ts";

const SOL = { decimales: 2, simbolo: "S/" } as const;

describe("leer el monto escrito (EX-13)", () => {
  it("EX-13: acepta 35, 35.50, S/ 35.50, 35,50 y 1,234.50", () => {
    const leidos = ["35", "35.50", "S/ 35.50", "35,50", "1,234.50", " 35.5 ", "S/35", "1,234"].map(
      (t) => leerMonto(t, SOL),
    );
    assert.deepEqual(
      leidos.map((r) => (r.ok ? r.value : r.error)),
      ["35", "35.50", "35.50", "35.50", "1234.50", "35.5", "35", "1234"],
    );
  });

  it("RNF-INT-03: rechaza 35.505, 0 y abc, cada uno con su motivo", () => {
    const leidos = [
      "35.505",
      "0",
      "0.00",
      "abc",
      "",
      "  ",
      "-5",
      "1,23,4",
      "35.",
      ".5",
      "1.234,50",
    ].map((t) => leerMonto(t, SOL));
    assert.deepEqual(
      leidos.map((r) => (r.ok ? r.value : r.error)),
      [
        "decimales_de_mas",
        "cero",
        "cero",
        "formato_invalido",
        "vacio",
        "vacio",
        "formato_invalido",
        "formato_invalido",
        "formato_invalido",
        "formato_invalido",
        "formato_invalido",
      ],
    );
  });

  it("RNF-INT-03: una moneda sin decimales no acepta centavos", () => {
    const sinDecimales = { decimales: 0, simbolo: "B" } as const;
    const r = leerMonto("35.50", sinDecimales);
    assert.isFalse(r.ok);
    assert.deepEqual(leerMonto("1,500", sinDecimales), { ok: true, value: "1500" });
  });
});
