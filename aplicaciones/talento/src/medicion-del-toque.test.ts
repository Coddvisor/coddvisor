// RF-TAL-41 y EX-20 (R12, T83): las cuentas de herramientas/medir.ts, que no necesitan navegador. La mediana y el
// 95 % de cada toque, la meta de 200 ms y las condiciones en que se midió (decisión 13 del plan).

import { describe, expect, it } from "vitest";
import {
  CONDICIONES,
  META_EN_MS,
  mediana,
  percentil95,
  redDelProtocolo,
  resumir,
  tablaDeResultados,
} from "../herramientas/medicion.ts";

describe("RF-TAL-41 y EX-20: la mediana y el 95 % de un toque", () => {
  it("EX-20: la mediana es el valor del medio, y con un número par de medidas, el promedio de los dos del medio", () => {
    expect(mediana([30, 10, 20])).toBe(20);
    expect(mediana([40, 10, 30, 20])).toBe(25);
    expect(mediana([7])).toBe(7);
  });

  it("EX-20: el 95 % es el valor que deja por debajo al 95 % de las medidas, el de rango más cercano", () => {
    const cien = Array.from({ length: 100 }, (_, i) => i + 1);
    expect(percentil95(cien)).toBe(95);
    // Con 20 medidas, la 19.ª de menor a mayor: la peor de todas no cuenta como el 95 %.
    const veinte = Array.from({ length: 20 }, (_, i) => (i + 1) * 10);
    expect(percentil95(veinte)).toBe(190);
    expect(percentil95([5])).toBe(5);
  });

  it("EX-20: el orden en que llegan las medidas no cambia el resultado, y la lista que se pasa no se toca", () => {
    const llegaron = [90, 10, 50, 30, 70];
    const copia = [...llegaron];
    expect(mediana(llegaron)).toBe(50);
    expect(percentil95(llegaron)).toBe(90);
    expect(llegaron).toEqual(copia);
  });

  it("EX-20: sin ninguna medida no hay mediana ni 95 %: se dice, no se inventa un cero", () => {
    expect(() => mediana([])).toThrow(/ninguna medida/);
    expect(() => percentil95([])).toThrow(/ninguna medida/);
  });

  it("EX-20: una medida que no es un número o es negativa se rechaza", () => {
    expect(() => mediana([10, Number.NaN])).toThrow(/medida/);
    expect(() => percentil95([10, -1])).toThrow(/medida/);
  });
});

describe("RF-TAL-41 y EX-20: el resumen frente a la meta de 200 ms", () => {
  it("EX-20: la meta son 200 ms o menos, y 200 justos la cumplen", () => {
    expect(META_EN_MS).toBe(200);
    const justa = resumir(Array.from({ length: 20 }, () => 200));
    expect(justa.cumpleLaMediana).toBe(true);
    expect(justa.cumpleElNoventaYCinco).toBe(true);
    const pasada = resumir(Array.from({ length: 20 }, () => 201));
    expect(pasada.cumpleLaMediana).toBe(false);
    expect(pasada.cumpleElNoventaYCinco).toBe(false);
  });

  it("EX-20: la mediana puede cumplir y el 95 % no: se dicen aparte, y se redondean a milisegundos enteros", () => {
    // 18 toques rápidos y 2 lentos: la mediana es 120, el 95 % (la 19.ª) cae en un lento.
    const r = resumir([...Array.from({ length: 18 }, () => 120.4), 480.6, 700]);
    expect(r.n).toBe(20);
    expect(r.mediana).toBe(120);
    expect(r.noventaYCinco).toBe(481);
    expect(r.maximo).toBe(700);
    expect(r.cumpleLaMediana).toBe(true);
    expect(r.cumpleElNoventaYCinco).toBe(false);
  });
});

describe("RF-TAL-41 y EX-20: las condiciones de la medición", () => {
  it("EX-20: Chromium a 360 px, la CPU frenada cuatro veces, a 1,6 Mbps y 150 ms de ida y vuelta (decisión 13)", () => {
    expect(CONDICIONES.ancho).toBe(360);
    expect(CONDICIONES.frenoDeCpu).toBe(4);
    expect(CONDICIONES.red).toEqual({ megabitsPorSegundo: 1.6, idaYVueltaEnMs: 150 });
  });

  it("EX-20: la red se le pasa a Chromium en bytes por segundo, no en bits", () => {
    expect(redDelProtocolo(CONDICIONES.red)).toEqual({
      offline: false,
      latency: 150,
      downloadThroughput: 200_000,
      uploadThroughput: 200_000,
    });
  });
});

describe("RF-TAL-41 y EX-20: la tabla que se anota", () => {
  const TOQUES = [
    { nombre: "Abrir un aviso", resumen: resumir([100, 120, 140]) },
    { nombre: "Enviar un mensaje", resumen: resumir([300, 320, 340]) },
  ];

  it("EX-20: lleva una fila por toque, con la mediana, el 95 % y si cumple la meta", () => {
    const tabla = tablaDeResultados(TOQUES);
    const lineas = tabla.split("\n");
    // Encabezado, separador y una fila por toque.
    expect(lineas).toHaveLength(2 + TOQUES.length);
    expect(lineas[2]).toBe("| Abrir un aviso | 3 | 120 ms | 140 ms | Sí |");
    expect(lineas[3]).toBe("| Enviar un mensaje | 3 | 320 ms | 340 ms | No |");
  });

  it("EX-20: un toque cumple solo si la mediana y el 95 % cumplen los dos", () => {
    // Nueve toques de 100 ms y uno de 900: la mediana cumple y el 95 % no.
    const mixto = resumir([100, 100, 100, 100, 100, 100, 100, 100, 100, 900]);
    expect(tablaDeResultados([{ nombre: "Mixto", resumen: mixto }])).toContain(
      "| Mixto | 10 | 100 ms | 900 ms | No |",
    );
  });
});
