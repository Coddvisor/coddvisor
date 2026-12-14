// RF-TAL-24: las dos piezas de las cifras del panel del equipo (R13, solicitud
// 4a, T23), dibujadas como HTML. El gráfico de barras no escribe sus cifras:
// muestra una sola, la de la barra elegida, y se recorre con el teclado
// (EX-21); la lista con barras es una lista de verdad, con la barra solo de
// adorno. La revisión de axe con los colores pintados la hace
// pruebas-navegador/graficos.e2e.ts.
import { renderToStaticMarkup } from "react-dom/server";
import { assert, describe, it } from "vitest";
import { GraficoDeBarras, ListaConBarras } from "../src/index.ts";

const BARRAS = [
  { id: "l", valor: 12, texto: "Lunes: 12 visitas" },
  { id: "m", valor: 30, texto: "Martes: 30 visitas" },
  { id: "x", valor: 0, texto: "Miércoles, hoy: 0 visitas" },
];

describe("RF-TAL-24: el gráfico de barras", () => {
  const h = renderToStaticMarkup(
    <GraficoDeBarras nombre="Visitas de la semana" barras={BARRAS} destacada="x" />,
  );

  it("RF-TAL-24, EX-21: es un solo control con su nombre, que se recorre con el teclado", () => {
    assert.match(h, /role="slider"/);
    assert.match(h, /aria-label="Visitas de la semana"/);
    assert.match(h, /tabindex="0"/i);
    assert.include(h, 'aria-valuemax="3"');
  });

  it("RF-TAL-24, EX-21: muestra una sola cifra, la de la barra elegida (de entrada, la destacada)", () => {
    const cifras = [...h.matchAll(/class="[^"]*\bcifra\b[^"]*"[^>]*>([^<]*)</g)].map((m) => m[1]);
    assert.deepEqual(cifras, ["Miércoles, hoy: 0 visitas"]);
    assert.include(h, 'aria-valuetext="Miércoles, hoy: 0 visitas"');
    // Las otras cifras no se escriben, ni escondidas.
    assert.notInclude(h, "Lunes: 12 visitas");
  });

  it("RF-TAL-24, EX-18: la destacada lleva una marca que no es solo su color", () => {
    const marcas = [...h.matchAll(/data-marca="true"/g)];
    assert.lengthOf(marcas, 1);
  });

  it("RF-TAL-24: una barra por dato, la más alta es la más larga y un cero se ve", () => {
    const altos = [...h.matchAll(/data-barra=""[^>]*style="height:\s*([\d.]+)%/g)].map((m) =>
      Number(m[1]),
    );
    assert.lengthOf(altos, BARRAS.length);
    assert.isAbove(altos[1] ?? 0, altos[0] ?? 0);
    // Aire arriba: la más alta no toca el borde.
    assert.isBelow(altos[1] ?? 100, 100);
  });

  it("RF-TAL-24: sin datos, o todos en cero, no divide por cero", () => {
    const vacio = renderToStaticMarkup(<GraficoDeBarras nombre="Nada" barras={[]} />);
    assert.notInclude(vacio, "NaN");
    const ceros = renderToStaticMarkup(
      <GraficoDeBarras nombre="Ceros" barras={[{ id: "a", valor: 0, texto: "A: 0" }]} />,
    );
    assert.notInclude(ceros, "NaN");
    assert.notInclude(ceros, "Infinity");
  });
});

describe("RF-TAL-24: la lista con barras", () => {
  const filas = [
    { id: "avisos", texto: "La lista de avisos", valor: 40, valorTexto: "40" },
    { id: "aviso", texto: "Un aviso", valor: 10, valorTexto: "10" },
  ];
  const h = renderToStaticMarkup(<ListaConBarras nombre="Lo más visto" filas={filas} />);

  it("RF-TAL-24: es una lista con su nombre, y cada fila dice su texto y su cifra", () => {
    assert.match(h, /<ul[^>]*aria-label="Lo más visto"/);
    assert.lengthOf([...h.matchAll(/<li/g)], 2);
    assert.include(h, "La lista de avisos");
    assert.include(h, ">40<");
  });

  it("RF-TAL-24: la barra es de adorno y mide lo suyo frente a la más grande", () => {
    const barras = [
      ...h.matchAll(/<span[^>]*aria-hidden="true"[^>]*style="[^"]*width:\s*([\d.]+)%/g),
    ];
    assert.deepEqual(
      barras.map((m) => Number(m[1])),
      [100, 25],
    );
  });

  it("RF-TAL-24: todas en cero no divide por cero", () => {
    const ceros = renderToStaticMarkup(
      <ListaConBarras nombre="Nada" filas={[{ id: "a", texto: "A", valor: 0, valorTexto: "0" }]} />,
    );
    assert.notInclude(ceros, "NaN");
  });
});
