// Mostrar un importe redondea; cobrar y guardar no («La app arranca», decisión 3).
// Las partes de un importe para mostrarlo, redondeadas a los decimales de su
// moneda con enteros, con un modo de una lista cerrada que dice el país.
import { assert, describe, it } from "vitest";
import {
  type Dinero,
  dineroATexto,
  dineroDesdeTexto,
  MODOS_DE_REDONDEO,
  type ModoDeRedondeo,
  type Moneda,
  monedaDesdeCatalogo,
  partesParaMostrar,
  type Result,
} from "../publico.ts";

const valor = <T>(r: Result<T, unknown>): T => {
  if (!r.ok) assert.fail(String(r.error));
  return r.value;
};
const moneda = (codigo: string, decimales: number): Moneda =>
  valor(monedaDesdeCatalogo(codigo, decimales));
const d = (texto: string, codigo = "PEN"): Dinero => valor(dineroDesdeTexto(codigo, texto));

/** Cómo se ve, en texto simple, para comparar: «-1.01», «1», «0.00». */
function visto(monto: Dinero, m: Moneda, modo: ModoDeRedondeo): string {
  const p = valor(partesParaMostrar(monto, m, modo));
  return `${p.negativo ? "-" : ""}${p.enteros}${p.fraccion === "" ? "" : `.${p.fraccion}`}`;
}

// Lo que da cada monto, por modo y por decimales de la moneda.
const ESPERADO: Record<ModoDeRedondeo, Record<number, [string, string, string]>> = {
  //                        1.0050    1.0049    -1.0050
  "mitad-lejos-del-cero": {
    0: ["1", "1", "-1"],
    2: ["1.01", "1.00", "-1.01"],
    3: ["1.005", "1.005", "-1.005"],
    4: ["1.0050", "1.0049", "-1.0050"],
  },
  "mitad-hacia-arriba": {
    0: ["1", "1", "-1"],
    2: ["1.01", "1.00", "-1.00"],
    3: ["1.005", "1.005", "-1.005"],
    4: ["1.0050", "1.0049", "-1.0050"],
  },
  "mitad-al-par": {
    0: ["1", "1", "-1"],
    2: ["1.00", "1.00", "-1.00"],
    3: ["1.005", "1.005", "-1.005"],
    4: ["1.0050", "1.0049", "-1.0050"],
  },
};

describe("PL-04: las partes de un importe para mostrarlo", () => {
  it("PL-04: 1.0050 da 1.01, 1.0049 da 1.00 y -1.0050 da -1.01, con 0, 2, 3 y 4 decimales y con los tres modos", () => {
    assert.deepStrictEqual([...MODOS_DE_REDONDEO].sort(), Object.keys(ESPERADO).sort());
    for (const modo of MODOS_DE_REDONDEO) {
      for (const decimales of [0, 2, 3, 4]) {
        const m = moneda("PEN", decimales);
        const vistos = ["1.0050", "1.0049", "-1.0050"].map((t) => visto(d(t), m, modo));
        assert.deepStrictEqual(vistos, ESPERADO[modo][decimales], `${modo} con ${decimales}`);
      }
    }
    // El caso del Perú, «mitad, lejos del cero» con dos decimales.
    const soles = moneda("PEN", 2);
    assert.strictEqual(visto(d("1.0050"), soles, "mitad-lejos-del-cero"), "1.01");
    assert.strictEqual(visto(d("1.0049"), soles, "mitad-lejos-del-cero"), "1.00");
    assert.strictEqual(visto(d("-1.0050"), soles, "mitad-lejos-del-cero"), "-1.01");
  });

  it("PL-04: la mitad de verdad: al par mira el dígito de antes, y hacia arriba sube también a los negativos", () => {
    const soles = moneda("PEN", 2);
    assert.strictEqual(visto(d("1.0150"), soles, "mitad-al-par"), "1.02");
    assert.strictEqual(visto(d("1.0250"), soles, "mitad-al-par"), "1.02");
    assert.strictEqual(visto(d("-1.0250"), soles, "mitad-al-par"), "-1.02");
    assert.strictEqual(visto(d("-1.0051"), soles, "mitad-hacia-arriba"), "-1.01");
    assert.strictEqual(visto(d("-1.0049"), soles, "mitad-lejos-del-cero"), "-1.00");
  });

  it("PL-04: un negativo que redondea a cero se ve sin signo", () => {
    const soles = moneda("PEN", 2);
    for (const modo of MODOS_DE_REDONDEO) {
      assert.strictEqual(visto(d("-0.0049"), soles, modo), "0.00", modo);
    }
    assert.strictEqual(visto(d("-0.4000", "CLP"), moneda("CLP", 0), "mitad-lejos-del-cero"), "0");
  });

  it("PL-04: los montos grandes no pierden cifras, y lo guardado no cambia", () => {
    const soles = moneda("PEN", 2);
    const grande = d("922337203685477.5807");
    const p = valor(partesParaMostrar(grande, soles, "mitad-lejos-del-cero"));
    assert.deepStrictEqual(p, { negativo: false, enteros: "922337203685477", fraccion: "58" });
    assert.strictEqual(dineroATexto(grande), "922337203685477.5807");
  });

  it("PL-04: con otra moneda, es un error con nombre", () => {
    const r = partesParaMostrar(d("1.0000", "USD"), moneda("PEN", 2), "mitad-lejos-del-cero");
    assert.deepStrictEqual(r, { ok: false, error: "monedas_distintas" });
  });

  it("PL-04: un modo que no es de la lista lanza: es un error de quien programa", () => {
    assert.throws(() =>
      partesParaMostrar(d("1.0000"), moneda("PEN", 2), "truncar" as ModoDeRedondeo),
    );
  });
});
