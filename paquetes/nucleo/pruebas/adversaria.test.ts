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
  type Result,
  repartir,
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
