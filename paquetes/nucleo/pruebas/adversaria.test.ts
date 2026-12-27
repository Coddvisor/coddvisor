// Estados que nunca deberían ocurrir, de la revisión adversaria del 5-dic-2026:
// un valor que viene de afuera se revisaba y después se volvía a leer.
import { assert, describe, it } from "vitest";
import {
  cero,
  type Dinero,
  dineroATexto,
  dineroDesdeTexto,
  dineroEnSuMoneda,
  type Moneda,
  monedaDesdeCatalogo,
  partesParaMostrar,
  type Result,
  repartir,
  repartirParaMostrar,
} from "../publico.ts";

const valor = <T>(r: Result<T, unknown>): T => {
  if (!r.ok) assert.fail(String(r.error));
  return r.value;
};
const PEN = valor(monedaDesdeCatalogo("PEN", 2));
const d = (t: string): Dinero => valor(dineroDesdeTexto("PEN", t));
const e4 = (x: Dinero): bigint => BigInt(dineroATexto(x).replace(".", ""));

describe("adversaria: repartir lee los pesos más de una vez", () => {
  it("RNF-INT-03: un peso que cambia mientras se lee no deja partes que no suman el total", () => {
    // Un arreglo de verdad (Array.isArray da true) con un peso que es 1n en las
    // tres primeras lecturas (typeof, suma, signo) y 3n después.
    const pesos: bigint[] = [0n, 1n];
    let lecturas = 0;
    Object.defineProperty(pesos, 0, {
      get: () => (++lecturas <= 3 ? 1n : 3n),
      enumerable: true,
    });
    let r: Result<readonly Dinero[], unknown> | undefined;
    try {
      r = repartir(d("1.0000"), pesos, PEN);
    } catch {
      return; // lanzar sería aceptable
    }
    if (!r.ok) return; // un error con nombre también
    const suma = r.value.reduce((a, p) => a + e4(p), 0n);
    assert.strictEqual(suma, e4(d("1.0000")), `partes: ${r.value.map(dineroATexto).join(", ")}`);
  });
});

describe("adversaria: leer no revisa el tope", () => {
  it("una copia (structuredClone, IndexedDB) con un monto fuera de 64 bits no pasa por Dinero", () => {
    // La prueba de la rama acepta copias de un Dinero, así que la forma basta para entrar.
    const falso = { moneda: "PEN", e4: 10n ** 30n } as unknown as Dinero;
    let texto: string;
    try {
      texto = dineroATexto(falso);
    } catch {
      return; // lanzar es lo esperado
    }
    // Si no lanzó, lo que escribe debe poder leerse de vuelta (y caber en numeric(20,4)).
    assert.ok(
      dineroDesdeTexto("PEN", texto).ok,
      `escribió ${texto}, que no cabe en nucleo.importe`,
    );
  });
});

describe("adversaria: la Moneda se revisa y se vuelve a leer", () => {
  it("cero no entrega un Dinero con un código que el propio Dinero rechaza", () => {
    let n = 0;
    const m = {
      get codigo() {
        n += 1;
        return n === 1 ? "PEN" : "pen";
      },
      decimales: 2,
    } as unknown as Moneda;
    let z: Dinero;
    try {
      z = cero(m);
    } catch {
      return; // lanzar es lo esperado
    }
    // Si cero() entregó algo, tiene que ser un Dinero que el propio Dinero acepta.
    let aceptado = true;
    try {
      dineroATexto(z);
    } catch {
      aceptado = false;
    }
    assert.ok(aceptado, `cero() devolvió ${String(n)} lecturas después algo que no es un Dinero`);
  });
  it("dineroEnSuMoneda no trabaja con decimales fuera de 0 a 4", () => {
    let n = 0;
    const m = {
      codigo: "PEN",
      get decimales() {
        n += 1;
        return n === 1 ? 2 : 7;
      },
    } as unknown as Moneda;
    let r: Result<string, unknown>;
    try {
      r = dineroEnSuMoneda(d("7.5000"), m);
    } catch {
      return;
    }
    // Lo que se revisó (2 decimales) es lo que se usa: o un error, o «7.50».
    if (r.ok) assert.strictEqual(r.value, "7.50", `con 7 decimales mostró «${r.value}»`);
  });
});

describe("adversaria: dineroEnSuMoneda lee el Dinero una sola vez", () => {
  it("un monto que cambia entre lecturas no se corta en silencio a los decimales de la moneda", () => {
    // Una copia con la forma de un Dinero cuyo entero cambia en la tercera lectura:
    // 7.5000 al revisar, 7.5001 al escribir el texto.
    const original = d("7.5000");
    let n = 0;
    const cambiante = Object.defineProperty({ moneda: "PEN" }, "e4", {
      enumerable: true,
      get: () => {
        n += 1;
        return n <= 2 ? e4(original) : e4(original) + 1n;
      },
    }) as unknown as Dinero;
    let r: Result<string, unknown>;
    try {
      r = dineroEnSuMoneda(cambiante, PEN);
    } catch {
      return; // lanzar también sirve
    }
    // Lo que se revisó es lo que se muestra: «7.50» del monto revisado, nunca el
    // 7.5001 cortado a «7.50» después de dar por bueno otro monto.
    assert.strictEqual(n, 1, `leyó el monto ${String(n)} veces`);
    assert.deepStrictEqual(r, { ok: true, value: "7.50" });
  });
});

describe("adversaria: repartirParaMostrar en el borde del rango", () => {
  it("EX-29: el mayor importe guardable, que al redondearse ya no cabe, vuelve como error con nombre y no como otra cifra", () => {
    // De la revisión adversaria del 26-dic-2026 (solicitud 788). El mayor importe
    // que cabe (2^63 - 1 diezmilésimas), en una moneda sin decimales, redondea
    // hacia arriba y deja de caber en un Dinero. Solo, se puede escribir en
    // partes; en una tabla, cada fila vuelve como Dinero: responde fuera_de_rango,
    // el error que su firma declara, nunca una cifra recortada.
    const sinDecimales = valor(monedaDesdeCatalogo("CLP", 0));
    const mayor = valor(dineroDesdeTexto("CLP", "922337203685477.5807"));
    assert.isTrue(partesParaMostrar(mayor, sinDecimales, "mitad-al-par").ok);
    assert.deepStrictEqual(
      repartirParaMostrar([{ importe: mayor }], mayor, sinDecimales, "mitad-al-par"),
      { ok: false, error: "fuera_de_rango" },
    );
    // Una unidad más abajo, donde el redondeo ya cabe, se reparte.
    const cabe = valor(dineroDesdeTexto("CLP", "922337203685476.5807"));
    const r = valor(repartirParaMostrar([{ importe: cabe }], cabe, sinDecimales, "mitad-al-par"));
    assert.strictEqual(dineroATexto(r.total), "922337203685477.0000");
  });
});
