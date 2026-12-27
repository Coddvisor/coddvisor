// El modelo de la tabla (EX-29), lógica pura que usan la tabla de la web y la
// del teléfono. Dos formas: la tabla entera, con todas sus filas, puede llevar
// total, calculado de sus filas y repartido para que sumen lo que se ve; la
// tabla por páginas pide una página a la vez a su fuente, y su total llega de
// la fuente. Lo anulado no cuenta, la primera columna mide a lo más el 40 % y
// cuántas filas lleva una página es un dato, el mismo en todas las tablas.

import { readFileSync } from "node:fs";
import {
  type Dinero,
  dineroDesdeTexto,
  dineroEnSuMoneda,
  type Moneda,
  monedaDesdeCatalogo,
  type Result,
} from "@coddvisor/nucleo";
import { assert, describe, it } from "vitest";
import {
  anchoDeLaPrimeraColumna,
  barraDePaginas,
  type FuenteDePaginas,
  filasPorPagina,
  type Pagina,
  pedidoDePagina,
  primeraColumnaALoMas,
  type TablaEntera,
  totalRepartido,
} from "../publico.ts";

const valor = <T>(r: Result<T, unknown>): T => {
  if (!r.ok) assert.fail(String(r.error));
  return r.value;
};
const PEN: Moneda = valor(monedaDesdeCatalogo("PEN", 2));
const d = (texto: string, codigo = "PEN"): Dinero => valor(dineroDesdeTexto(codigo, texto));
const visto = (importe: Dinero): string => valor(dineroEnSuMoneda(importe, PEN));

/** Una línea de un documento: su prenda, su importe y si se anuló. */
interface Linea {
  readonly prenda: string;
  readonly importe: Dinero;
  readonly anulada?: boolean;
}
const tablaDe = (lineas: readonly Linea[]): TablaEntera<Linea> & { total: object } => ({
  forma: "entera",
  filas: lineas,
  total: { importeDe: (linea) => linea.importe, anuladaSi: (linea) => linea.anulada === true },
});

/** Una fuente de 5,000 ventas, que entrega por partes: el cursor es la posición de la primera. */
const VENTAS = 5000;
const pedidos: { cursor: string | null; limite: number }[] = [];
const fuente: FuenteDePaginas<{ numero: number }> = async (pedido) => {
  pedidos.push({ ...pedido });
  const desde = pedido.cursor === null ? 1 : Number(pedido.cursor);
  const hasta = Math.min(desde + pedido.limite - 1, VENTAS);
  return {
    filas: Array.from({ length: hasta - desde + 1 }, (_, i) => ({ numero: desde + i })),
    desde,
    de: VENTAS,
    anterior: desde > 1 ? String(Math.max(1, desde - pedido.limite)) : null,
    siguiente: hasta < VENTAS ? String(hasta + 1) : null,
  };
};

describe("EX-29: el modelo de la tabla", () => {
  it("EX-29: una tabla entera de S/ 100.00 en tres filas muestra 33.34 + 33.33 + 33.33", () => {
    const lote = tablaDe([
      { prenda: "Polo", importe: d("33.3334") },
      { prenda: "Blusa", importe: d("33.3333") },
      { prenda: "Short", importe: d("33.3333") },
    ]);
    const r = valor(totalRepartido(lote, PEN, "mitad-lejos-del-cero"));
    assert.deepStrictEqual(r.importes.map(visto), ["33.34", "33.33", "33.33"]);
    assert.strictEqual(visto(r.total), "100.00");
  });

  it("EX-29: el total se calcula de sus filas, y lo anulado no cuenta", () => {
    const venta = tablaDe([
      { prenda: "Polo", importe: d("33.3333") },
      { prenda: "Casaca", importe: d("50.0050"), anulada: true },
      { prenda: "Blusa", importe: d("33.3333") },
      { prenda: "Short", importe: d("33.3333") },
    ]);
    const r = valor(totalRepartido(venta, PEN, "mitad-lejos-del-cero"));
    // Lo anulado se ve con su propio redondeo, para tacharlo; el total no lo suma.
    assert.deepStrictEqual(r.importes.map(visto), ["33.34", "50.01", "33.33", "33.33"]);
    assert.strictEqual(visto(r.total), "100.00");
  });

  it("EX-29: una tabla sin filas tiene total cero, y dos monedas en una tabla es un error con nombre", () => {
    const vacia = valor(totalRepartido(tablaDe([]), PEN, "mitad-lejos-del-cero"));
    assert.deepStrictEqual(vacia.importes, []);
    assert.strictEqual(visto(vacia.total), "0.00");
    const mezclada = tablaDe([
      { prenda: "Polo", importe: d("10.0000") },
      { prenda: "Blusa", importe: d("10.0000", "USD") },
    ]);
    assert.deepStrictEqual(totalRepartido(mezclada, PEN, "mitad-lejos-del-cero"), {
      ok: false,
      error: "monedas_distintas",
    });
  });

  it("EX-29: cuántas filas lleva una página es un dato, el mismo en todas las tablas", () => {
    const datos = JSON.parse(
      readFileSync(new URL("../logica/tabla.datos.json", import.meta.url), "utf8"),
    ) as { filasPorPagina: number; primeraColumnaALoMas: number };
    assert.strictEqual(filasPorPagina, datos.filasPorPagina);
    assert.isTrue(Number.isInteger(filasPorPagina) && filasPorPagina > 0);
    // Lo que se le pide a la fuente lleva ese dato, y nada más que el cursor.
    assert.deepStrictEqual(pedidoDePagina(null), { cursor: null, limite: filasPorPagina });
    assert.deepStrictEqual(pedidoDePagina("51"), { cursor: "51", limite: filasPorPagina });
  });

  it("EX-29: una tabla con 5,000 filas pide una página, y la barra dice cuáles se ven de cuántas", async () => {
    pedidos.length = 0;
    const primera = await fuente(pedidoDePagina(null));
    assert.lengthOf(pedidos, 1);
    assert.lengthOf(primera.filas, filasPorPagina);
    assert.deepStrictEqual(barraDePaginas(primera), {
      desde: 1,
      hasta: filasPorPagina,
      de: VENTAS,
      hayAnterior: false,
      haySiguiente: true,
    });
    const segunda = await fuente(pedidoDePagina(primera.siguiente));
    assert.deepStrictEqual(barraDePaginas(segunda), {
      desde: filasPorPagina + 1,
      hasta: 2 * filasPorPagina,
      de: VENTAS,
      hayAnterior: true,
      haySiguiente: true,
    });
  });

  it("EX-29: en los extremos, «Anterior» y «Siguiente» quedan sin dónde ir; con todo en una página, no hay barra", () => {
    const pagina = (
      desde: number,
      cuantas: number,
      de: number,
      anterior: string | null,
      siguiente: string | null,
    ): Pagina<number> => ({
      filas: Array.from({ length: cuantas }, (_, i) => i),
      desde,
      de,
      anterior,
      siguiente,
    });
    // La última página, con menos filas que las demás.
    assert.deepStrictEqual(barraDePaginas(pagina(1451, 30, 1480, "1401", null)), {
      desde: 1451,
      hasta: 1480,
      de: 1480,
      hayAnterior: true,
      haySiguiente: false,
    });
    assert.isNull(barraDePaginas(pagina(1, 12, 12, null, null)));
    assert.isNull(barraDePaginas(pagina(1, 0, 0, null, null)));
  });

  it("EX-29: la primera columna mide lo que pide, y a lo más el 40 % del ancho de la tabla", () => {
    assert.strictEqual(primeraColumnaALoMas, 0.4);
    assert.strictEqual(anchoDeLaPrimeraColumna(375, 104), 104);
    assert.strictEqual(anchoDeLaPrimeraColumna(375, 150), 150);
    // Un nombre largo no ensancha la columna: baja a un segundo renglón.
    assert.strictEqual(anchoDeLaPrimeraColumna(375, 260), 150);
    assert.strictEqual(anchoDeLaPrimeraColumna(1280, 900), 512);
    // Nunca pasa del 40 %, tampoco por un píxel partido.
    assert.strictEqual(anchoDeLaPrimeraColumna(376, 999), 150);
    // Sin ancho todavía, o con una medida que no es un número, no ocupa nada.
    assert.strictEqual(anchoDeLaPrimeraColumna(0, 104), 0);
    assert.strictEqual(anchoDeLaPrimeraColumna(Number.NaN, 104), 0);
    assert.strictEqual(anchoDeLaPrimeraColumna(375, -1), 0);
  });
});
