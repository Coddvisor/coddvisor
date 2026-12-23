// RF-TAL-03 (R40, T9): un monto por una fracción exacta, redondeado hacia arriba en la
// unidad de su moneda. Es como el sueldo mínimo del mes se lleva a la hora o al día.
import { assert, describe, it } from "vitest";
import {
  dineroATexto,
  dineroDesdeTexto,
  fraccionHaciaArriba,
  type Moneda,
  monedaDesdeCatalogo,
  type Result,
} from "../publico.ts";

const valor = <T>(r: Result<T, unknown>): T => {
  if (!r.ok) assert.fail(String(r.error));
  return r.value;
};
const moneda = (codigo: string, decimales: number): Moneda =>
  valor(monedaDesdeCatalogo(codigo, decimales));
const soles = moneda("PEN", 2);
const por = (texto: string, a: number, b: number, m: Moneda = soles) =>
  fraccionHaciaArriba(valor(dineroDesdeTexto(m.codigo, texto)), BigInt(a), BigInt(b), m);

describe("RF-TAL-03: un monto por una fracción, hacia arriba", () => {
  it("RF-TAL-03: lo exacto queda igual y lo que sobra sube a la unidad de la moneda", () => {
    const casos: [string, number, number, string][] = [
      ["1230.0000", 1, 1, "1230.0000"],
      ["1230.0000", 1, 30, "41.0000"],
      ["1230.0000", 1, 240, "5.1300"], // 5.125
      ["1.0000", 1, 3, "0.3400"],
      ["0.0000", 1, 3, "0.0000"],
      ["1230.0000", 0, 1, "0.0000"],
      ["-1.0000", 1, 3, "-0.3300"], // hacia arriba, también en un negativo
    ];
    for (const [monto, a, b, esperado] of casos) {
      assert.strictEqual(dineroATexto(valor(por(monto, a, b))), esperado, `${monto} × ${a}/${b}`);
    }
  });

  it("RF-TAL-03: usa los decimales de cada moneda, también sin ninguno", () => {
    assert.strictEqual(dineroATexto(valor(por("1000.0000", 1, 3, moneda("CLP", 0)))), "334.0000");
    assert.strictEqual(dineroATexto(valor(por("1.0000", 1, 3, moneda("KWD", 3)))), "0.3340");
    assert.strictEqual(dineroATexto(valor(por("1.0000", 1, 3, moneda("XTS", 4)))), "0.3334");
  });

  it("RF-TAL-03: lo que no es una fracción, otra moneda o lo que no cabe es un error con nombre", () => {
    const uno = valor(dineroDesdeTexto("USD", "1.0000"));
    assert.deepStrictEqual(por("1.0000", 1, 0), { ok: false, error: "fraccion_invalida" });
    assert.deepStrictEqual(por("1.0000", 1, -3), { ok: false, error: "fraccion_invalida" });
    assert.deepStrictEqual(por("1.0000", -1, 3), { ok: false, error: "fraccion_invalida" });
    assert.deepStrictEqual(fraccionHaciaArriba(uno, BigInt(1), BigInt(1), soles), {
      ok: false,
      error: "monedas_distintas",
    });
    assert.deepStrictEqual(por("900000000000000.0000", 1000, 1), {
      ok: false,
      error: "fuera_de_rango",
    });
    assert.throws(() => fraccionHaciaArriba(uno, 1 as never, BigInt(1), moneda("USD", 2)));
  });
});
