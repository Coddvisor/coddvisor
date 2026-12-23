// RF-TAL-03 (R40, T10): si el sueldo de una opción llega al mínimo, dicho antes de
// publicar. Los valores son los del Perú de octubre de 2026, escritos a mano para que
// la prueba no los tome de donde los toma el programa.
import { assert, describe, it } from "vitest";
import { type ParametrosDelMinimo, revisarMinimo } from "../dominio/publico.ts";

const PERU: ParametrosDelMinimo = {
  monto: "1230",
  moneda: "PEN",
  decimales: 2,
  semana: "7/30",
  umbralHorasAlDia: 4,
  diasMinimos: 5,
  diasMaximos: 6,
  descansoPagado: 1,
  unidades: [
    { codigo: "mes", creceCon: "ninguna", fraccion: "1/1" },
    { codigo: "semana", creceCon: "ninguna", fraccion: "7/30" },
    { codigo: "dia", creceCon: "dias", fraccion: "1/30" },
    { codigo: "hora", creceCon: "horas", fraccion: "1/240" },
  ],
};
const revisar = (
  sueldo: string,
  unidad: string,
  horasPorSemana: number,
  diasPorSemana: number,
  p = PERU,
) => revisarMinimo(p, { sueldo, unidad, horasPorSemana, diasPorSemana });

describe("RF-TAL-03: el mínimo, antes de publicar", () => {
  it("RF-TAL-03: al mes, S/ 1,000 por 48 horas no llega y dice cuánto es lo mínimo", () => {
    assert.deepStrictEqual(revisar("1000", "mes", 48, 6), {
      llega: false,
      minimo: "1230.00",
      moneda: "PEN",
    });
    assert.isTrue(revisar("1230", "mes", 48, 6)?.llega);
    assert.isFalse(revisar("1229.99", "mes", 48, 6)?.llega);
  });

  it("RF-TAL-03: por hora, 40 horas en 5 días piden S/ 5.98", () => {
    assert.isFalse(revisar("5.97", "hora", 40, 5)?.llega);
    assert.isTrue(revisar("5.98", "hora", 40, 5)?.llega);
  });

  it("RF-TAL-03: en el umbral rige el mínimo del mes; con una hora menos, solo el de la hora", () => {
    assert.strictEqual(revisar("5.13", "hora", 20, 5)?.minimo, "11.96");
    assert.deepStrictEqual(revisar("5.13", "hora", 19, 5), {
      llega: true,
      minimo: "5.13",
      moneda: "PEN",
    });
  });

  it("RF-TAL-03: un fin de semana, 16 horas en 2 días, se paga desde S/ 41 el día", () => {
    assert.isTrue(revisar("41", "dia", 16, 2)?.llega);
    assert.isFalse(revisar("40.99", "dia", 16, 2)?.llega);
  });

  it("RF-TAL-03: un sueldo con un cero delante o con decimales de más vale lo mismo que en la base", () => {
    assert.isFalse(revisar("0950", "mes", 48, 6)?.llega);
    assert.isTrue(revisar("01300", "mes", 48, 6)?.llega);
    assert.isTrue(revisar("1300.0000", "mes", 48, 6)?.llega);
  });

  it("RF-TAL-03: una fracción larga del país también se lee", () => {
    const mes = { codigo: "mes", creceCon: "ninguna", fraccion: "1000000000/1000000000" } as const;
    assert.isTrue(revisar("1230", "mes", 48, 6, { ...PERU, unidades: [mes] })?.llega);
  });

  it("RF-TAL-03: lo que no se entiende no dice que llega: no dice nada", () => {
    assert.isNull(revisar("", "mes", 48, 6));
    assert.isNull(revisar("mil", "mes", 48, 6));
    assert.isNull(revisar("1230.123", "mes", 48, 6));
    assert.isNull(revisar("1230", "quincena", 48, 6));
    assert.isNull(revisar("1230", "mes", Number.NaN, 6));
    assert.isNull(revisar("1230", "mes", 48, 6, { ...PERU, monto: "mil" }));
    assert.isNull(revisar("50", "dia", 48, 6, { ...PERU, semana: "siete" }));
  });
});
