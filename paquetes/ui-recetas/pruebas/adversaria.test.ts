// Estados que nunca deberían ocurrir en el modelo de la tabla, de la revisión
// adversaria del 26-dic-2026 (solicitud 788). Cada prueba falló antes de su
// arreglo: la barra decía «101 a 100 de 100», la primera columna quedaba más
// angosta que su texto y una fila anulada con algo que no era un sí entraba al
// total.
import {
  type Dinero,
  dineroDesdeTexto,
  type Moneda,
  monedaDesdeCatalogo,
  type Result,
} from "@coddvisor/nucleo";
import { assert, describe, it } from "vitest";
import {
  anchoDeLaPrimeraColumna,
  barraDePaginas,
  type Pagina,
  primeraColumnaALoMas,
  type TablaEntera,
  type TotalDeSusFilas,
  totalRepartido,
} from "../publico.ts";

const valor = <T>(r: Result<T, unknown>): T => {
  if (!r.ok) assert.fail(String(r.error));
  return r.value;
};
const PEN: Moneda = valor(monedaDesdeCatalogo("PEN", 2));
const d = (texto: string): Dinero => valor(dineroDesdeTexto("PEN", texto));

/** Lo que nunca debería decir la barra: «101 a 100 de 100» ni «99 a 101 de 100». */
function exigirBarraPosible(pagina: Pagina<unknown>) {
  const barra = barraDePaginas(pagina);
  if (barra === null) assert.fail("esta página lleva barra");
  assert.isAtMost(barra.desde, barra.hasta, `«${barra.desde} a ${barra.hasta} de ${barra.de}»`);
  assert.isAtMost(barra.hasta, barra.de, `«${barra.desde} a ${barra.hasta} de ${barra.de}»`);
  return barra;
}

describe("EX-29 (adversaria): la barra de una tabla por páginas no dice un rango imposible", () => {
  it("EX-29: una página que llega vacía no dice «101 a 100 de 100»", () => {
    // Había 101 registros; mientras la persona veía la página 2 se quitó uno, y
    // «Siguiente» trae una tercera página sin filas.
    const barra = exigirBarraPosible({
      filas: [],
      desde: 101,
      de: 100,
      anterior: "51",
      siguiente: null,
    });
    // Sin filas no hay «desde» ni «hasta», y se puede volver.
    assert.deepStrictEqual(barra, {
      desde: 0,
      hasta: 0,
      de: 100,
      hayAnterior: true,
      haySiguiente: false,
    });
  });

  it("EX-29: una página que se quedó sin filas mientras se pedía no dice «51 a 50 de 50»", () => {
    // Había 60 y se veía «1 a 50 de 60». Mientras se tocaba «Siguiente», las diez últimas
    // salieron de la lista. La fuente responde bien: no hay nada después del cursor.
    const barra = exigirBarraPosible({
      filas: [],
      desde: 51,
      de: 50,
      anterior: "1",
      siguiente: null,
    });
    // Hay a dónde volver: la barra no se esconde.
    assert.isTrue(barra.hayAnterior);
  });

  it("EX-29: una página con más filas de las que dice el conteo no dice «99 a 101 de 100»", () => {
    // El conteo y las filas salieron en dos momentos: entró una venta entre los dos.
    const barra = exigirBarraPosible({
      filas: [1, 2, 3],
      desde: 99,
      de: 100,
      anterior: "49",
      siguiente: null,
    });
    // Mandan las filas que se ven.
    assert.deepStrictEqual([barra.desde, barra.hasta, barra.de], [99, 101, 101]);
  });
});

describe("EX-29 (adversaria): el ancho de la primera columna", () => {
  it("EX-29: un texto que cabe en el 40 % recibe el ancho que pide, también con un píxel partido", () => {
    // Un texto de 104.6 px en una tabla de 375: el tope es 150, así que cabe entero.
    const pide = 104.6;
    const ancho = anchoDeLaPrimeraColumna(375, pide);
    assert.isAtMost(ancho, 375 * primeraColumnaALoMas);
    // Con menos de lo que pide, el texto bajaría de renglón sin haber llegado al tope.
    assert.isAtLeast(ancho, pide, "la columna quedó más angosta que su texto");
    // El tope sí va en píxeles enteros, hacia abajo.
    assert.strictEqual(anchoDeLaPrimeraColumna(376, 150.4), 150);
  });
});

describe("EX-29 (adversaria): lo anulado se dice con un sí o un no", () => {
  it("EX-29: una fila anulada con algo que no es un sí o un no se lanza, y no entra al total", () => {
    interface Linea {
      readonly importe: Dinero;
      readonly anuladaEl?: string;
    }
    const lineas: readonly Linea[] = [
      { importe: d("60.0000") },
      { importe: d("40.0000"), anuladaEl: "2026-12-26" },
    ];
    // Un descuido: se devuelve la fecha de anulación donde va un sí o un no.
    const conFecha = {
      importeDe: (linea: Linea) => linea.importe,
      anuladaSi: (linea: Linea) => linea.anuladaEl,
    } as unknown as TotalDeSusFilas<Linea>;
    const tabla: TablaEntera<Linea> & { total: TotalDeSusFilas<Linea> } = {
      forma: "entera",
      filas: lineas,
      total: conFecha,
    };
    assert.throws(() => totalRepartido(tabla, PEN, "mitad-lejos-del-cero"));
  });
});
