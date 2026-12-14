// RF-TAL-24: las dos piezas de las cifras del panel del equipo (R13, solicitud
// 4a, T23), dibujadas como HTML. El gráfico de barras dice lo mismo en texto a
// quien no lo ve; la lista con barras es una lista de verdad, con la barra solo
// de adorno. La revisión de axe con los colores pintados la hace
// pruebas-navegador/graficos.e2e.ts.
import { renderToStaticMarkup } from "react-dom/server";
import { assert, describe, it } from "vitest";
import { GraficoDeBarras, ListaConBarras } from "../src/index.ts";

const BARRAS = [
  { id: "l", etiqueta: "Lunes", valor: 12, texto: "Lunes: 12 visitas" },
  { id: "m", etiqueta: "Martes", valor: 30, texto: "Martes: 30 visitas" },
  { id: "x", etiqueta: "Miércoles", valor: 0, texto: "Miércoles: 0 visitas" },
];

describe("RF-TAL-24: el gráfico de barras", () => {
  const h = renderToStaticMarkup(
    <GraficoDeBarras nombre="Visitas de la semana" barras={BARRAS} destacada="x" />,
  );

  it("RF-TAL-24: el dibujo es una imagen con su nombre, y su texto lo dice barra por barra", () => {
    assert.match(h, /<svg[^>]*role="img"/);
    assert.match(h, /<svg[^>]*aria-label="Visitas de la semana"/);
    for (const b of BARRAS) assert.include(h, b.texto);
    // El texto va en una lista, para que el lector diga cuántas son.
    assert.match(h, /<ul[^>]*>.*Lunes: 12 visitas.*<\/ul>/s);
  });

  it("RF-TAL-24: una barra por dato, la más alta llena el alto y la destacada se marca", () => {
    const barras = [...h.matchAll(/<rect[^>]*>/g)].map((m) => m[0]);
    assert.lengthOf(barras, BARRAS.length);
    const altos = barras.map((b) => Number(/height="([\d.]+)"/.exec(b)?.[1]));
    assert.isAbove(altos[1] ?? 0, altos[0] ?? 0);
    // Un cero se ve como una línea, no desaparece.
    assert.isAbove(altos[2] ?? 0, 0);
    assert.include(barras[2], 'data-destacada="true"');
    assert.notInclude(barras[0], "data-destacada");
  });

  it("RF-TAL-24: sin datos, o todos en cero, no divide por cero", () => {
    const vacio = renderToStaticMarkup(<GraficoDeBarras nombre="Nada" barras={[]} />);
    assert.notInclude(vacio, "NaN");
    const ceros = renderToStaticMarkup(
      <GraficoDeBarras
        nombre="Ceros"
        barras={[{ id: "a", etiqueta: "A", valor: 0, texto: "A: 0" }]}
      />,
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
