// EX-29: la Tabla del catálogo, dibujada como HTML. Una lista de registros con
// su nombre, encabezados con scope, la primera columna como encabezado de cada
// fila, las páginas con su texto, la fila apagada y la fila marcada. Que la
// primera columna y el monto queden fijos a 375 px y el teclado, en un navegador:
// pruebas-navegador/tabla.e2e.ts.
import { renderToStaticMarkup } from "react-dom/server";
import { assert, describe, it } from "vitest";
import { type ColumnaDeTabla, Tabla } from "../src/index.ts";

interface Pago {
  readonly id: string;
  readonly concepto: string;
  readonly proveedor: string;
  readonly monto: string;
  readonly anulado?: boolean;
}
const PAGOS: readonly Pago[] = [
  { id: "1", concepto: "Alquiler", proveedor: "Don Luis", monto: "S/ 600.00" },
  { id: "2", concepto: "Pasajes", proveedor: "", monto: "S/ 6.00", anulado: true },
];
const COLUMNAS: readonly ColumnaDeTabla<Pago>[] = [
  { id: "concepto", encabezado: "Concepto", celda: (p) => p.concepto },
  { id: "proveedor", encabezado: "Proveedor", celda: (p) => p.proveedor },
  { id: "monto", encabezado: "Monto", celda: (p) => p.monto, alineada: "derecha", fija: true },
];
const PAGINAS = {
  texto: "1 a 2 de 55 pagos",
  anterior: "Anterior",
  siguiente: "Siguiente",
  hayAnterior: false,
  haySiguiente: true,
  alAnterior: () => {},
  alSiguiente: () => {},
};

const html = (extra: Partial<Parameters<typeof Tabla<Pago>>[0]> = {}) =>
  renderToStaticMarkup(
    <Tabla<Pago>
      nombre="Pagos de este mes"
      columnas={COLUMNAS}
      filas={PAGOS}
      idDeFila={(p) => p.id}
      {...extra}
    />,
  );

describe("EX-29: la Tabla", () => {
  it("EX-29: es una tabla con nombre, y cada encabezado dice a qué columna es (th scope)", () => {
    const h = html();
    assert.match(h, /<table[^>]*aria-label="Pagos de este mes"/);
    for (const e of ["Concepto", "Proveedor", "Monto"]) {
      assert.match(h, new RegExp(`<th[^>]*scope="col"[^>]*>${e}</th>`));
    }
  });

  it("EX-29: la región que corre de lado se enfoca con el teclado", () => {
    assert.match(html(), /<div[^>]*tabindex="0"[^>]*><table/);
  });

  it("EX-29: la primera columna es el encabezado de su fila (th scope=row), y fija", () => {
    const h = html();
    assert.match(h, /<th[^>]*scope="row"[^>]*data-fija="inicio"[^>]*>.*Alquiler/s);
    assert.match(h, /<th[^>]*scope="row"[^>]*>.*Pasajes/s);
  });

  it("EX-29: el monto queda fijo al final y se alinea a la derecha", () => {
    const h = html();
    assert.match(h, /<th[^>]*scope="col"[^>]*data-fija="fin"[^>]*>Monto/);
    assert.match(h, /<td[^>]*data-fija="fin"[^>]*>S\/ 600\.00/);
  });

  it("EX-29: la fila apagada (un pago anulado) lo dice y se ve apagada", () => {
    const h = html({ apagada: (p) => p.anulado === true });
    const filas = h.split("<tr").filter((t) => t.includes('scope="row"'));
    assert.notMatch(filas[0] ?? "", /data-apagada/);
    assert.match(filas[1] ?? "", /data-apagada="true"/);
  });

  it("EX-29: la fila marcada lleva su marca, solo ella", () => {
    const h = html({ marcada: "1" });
    const filas = h.split("<tr").filter((t) => t.includes('scope="row"'));
    assert.match(filas[0] ?? "", /data-marcada="true"/);
    assert.notMatch(filas[1] ?? "", /data-marcada/);
  });

  it("EX-29: las páginas dicen «1 a 2 de 55 pagos», con Anterior apagado y Siguiente a mano", () => {
    const h = html({ paginas: PAGINAS });
    assert.include(h, "1 a 2 de 55 pagos");
    assert.match(h, /<button[^>]*\sdisabled=""[^>]*>Anterior<\/button>/);
    assert.notMatch(h, /<button[^>]*\sdisabled=""[^>]*>Siguiente<\/button>/);
    assert.match(h, />Siguiente<\/button>/);
    // Sin páginas, sin pie.
    assert.notInclude(html(), "Siguiente");
  });

  it("EX-29: con «alAbrir», la primera celda es un botón: con teclado también se abre la ficha", () => {
    const h = html({ alAbrir: () => {} });
    assert.match(h, /<th[^>]*scope="row"[^>]*><button[^>]*type="button"[^>]*>Alquiler<\/button>/);
    assert.notMatch(html(), /<button/);
  });

  it("EX-29: la Tabla no escribe colores ni medidas: solo clases de token", () => {
    const h = html({ paginas: PAGINAS, alAbrir: () => {} });
    assert.notMatch(h, /style=|#[0-9a-f]{3,6}\b|rgb\(|oklch\(/i);
  });
});
