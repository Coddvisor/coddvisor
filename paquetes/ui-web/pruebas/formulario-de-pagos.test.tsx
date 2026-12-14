// EX-13 y RNF-POR-03: las piezas del formulario de un pago, dibujadas como HTML:
// las píldoras (el período y el selector «Gasto» y «Compra»), los cuadros de
// categorías, el campo de monto, el de fecha y el de sugerencias. Lo que se
// mide y se teclea, en un navegador: pruebas-navegador/formulario-de-pagos.e2e.ts.
import { renderToStaticMarkup } from "react-dom/server";
import { assert, describe, it } from "vitest";
import {
  CampoConSugerencias,
  CampoDeFecha,
  CampoDeMonto,
  CuadrosDeCategorias,
  IconoCasa,
  IconoMas,
  Pildoras,
} from "../src/index.ts";

const html = (nodo: React.ReactNode) => renderToStaticMarkup(nodo);
const noop = () => {};

describe("RNF-POR-03: las píldoras", () => {
  const opciones = [
    { valor: "hoy", texto: "Hoy" },
    { valor: "mes", texto: "Mes" },
    { valor: "todo", texto: "Todo" },
  ];

  it("RNF-POR-03: son un grupo de radios con nombre, y la elegida está marcada", () => {
    const h = html(<Pildoras nombre="Período" opciones={opciones} valor="mes" alCambiar={noop} />);
    assert.match(h, /role="radiogroup"[^>]*aria-label="Período"/);
    assert.equal((h.match(/type="radio"/g) ?? []).length, 3);
    assert.match(h, /value="mes"[^>]*checked=""|checked=""[^>]*value="mes"/);
    assert.notMatch(h, /value="hoy"[^>]*checked=""|checked=""[^>]*value="hoy"/);
  });

  it("RNF-POR-03: el selector «Gasto» y «Compra» lleva su ícono en cada opción", () => {
    const h = html(
      <Pildoras
        forma="selector"
        nombre="Tipo de pago"
        opciones={[
          { valor: "gasto", texto: "Gasto", icono: <IconoCasa /> },
          { valor: "compra", texto: "Compra", icono: <IconoMas /> },
        ]}
        valor="gasto"
        alCambiar={noop}
      />,
    );
    assert.match(h, /<svg[^>]*data-icono="casa"[^>]*>.*Gasto/s);
    assert.match(h, /<svg[^>]*data-icono="mas"[^>]*>.*Compra/s);
  });
});

describe("RNF-POR-03: los cuadros de categorías", () => {
  const categorias = [
    { valor: "alquiler", texto: "Alquiler", icono: <IconoCasa /> },
    { valor: "otros", texto: "Otros", icono: <IconoMas /> },
  ];

  it("EX-13: son radios con nombre y la elegida marcada; al tocar una se elige", () => {
    const h = html(
      <CuadrosDeCategorias
        nombre="Categoría"
        categorias={categorias}
        valor="alquiler"
        alElegir={noop}
      />,
    );
    assert.match(h, /role="radiogroup"[^>]*aria-label="Categoría"/);
    assert.match(h, /value="alquiler"[^>]*checked=""|checked=""[^>]*value="alquiler"/);
    assert.include(h, "Otros");
  });

  it("EX-13: «Añadir categoría» es un cuadro más, al final, y no es un radio", () => {
    const h = html(
      <CuadrosDeCategorias
        nombre="Categoría"
        categorias={categorias}
        valor={null}
        alElegir={noop}
        anadir={{ texto: "Añadir categoría", icono: <IconoMas />, alAnadir: noop }}
      />,
    );
    assert.equal((h.match(/type="radio"/g) ?? []).length, 2);
    assert.match(h, /<button[^>]*type="button"[^>]*>.*Añadir categoría<\/span><\/button><\/div>$/s);
  });

  it("RNF-POR-03: el cuadro elegido no cambia de tamaño: el borde es el mismo, elegido o no", () => {
    const h = html(
      <CuadrosDeCategorias
        nombre="Categoría"
        categorias={categorias}
        valor="otros"
        alElegir={noop}
      />,
    );
    const clases = [...h.matchAll(/<label[^>]*class="([^"]*)"/g)].map((m) => m[1] ?? "");
    assert.lengthOf(clases, 2);
    for (const c of clases) {
      assert.match(c, /\bborder\b/);
      // Elegir cambia el color, nunca el grosor, el margen ni la escala.
      assert.notMatch(
        c,
        /has-checked:(?:border-\d|border-\[|scale|m[trblxy]?-|p[trblxy]?-|size-|w-|h-|min-h)/,
      );
    }
  });
});

describe("EX-13: el campo de monto", () => {
  it("EX-13: pide el teclado de números con decimales y deja escribir «S/ 35,50»", () => {
    const h = html(<CampoDeMonto etiqueta="Monto" simbolo="S/" value="" onChange={noop} />);
    assert.match(h, /<label[^>]*>Monto<\/label>/);
    assert.match(h, /inputMode="decimal"|inputmode="decimal"/i);
    assert.match(h, /autoComplete="off"|autocomplete="off"/i);
    assert.notMatch(h, /type="number"/);
    assert.include(h, "S/");
  });

  it("EX-13: el error se lee con el campo y lo marca inválido", () => {
    const h = html(
      <CampoDeMonto
        etiqueta="Monto"
        simbolo="S/"
        value=""
        onChange={noop}
        error="Ingrese el monto, por ejemplo 35 o 35.50."
      />,
    );
    const id = /<input[^>]*aria-describedby="([^"]+)"/.exec(h)?.[1];
    assert.isString(id);
    assert.match(h, new RegExp(`id="${id}"[^>]*>.*Ingrese el monto`, "s"));
    assert.match(h, /aria-invalid="true"/);
  });
});

describe("EX-13: el campo de fecha", () => {
  it("EX-13: es una fecha del navegador, con su tope: no pasa de hoy", () => {
    const h = html(
      <CampoDeFecha etiqueta="Fecha de pago" max="2026-12-14" value="2026-12-14" onChange={noop} />,
    );
    assert.match(h, /<label[^>]*>Fecha de pago<\/label>/);
    assert.match(h, /type="date"/);
    assert.match(h, /max="2026-12-14"/);
  });
});

describe("EX-13: el campo con sugerencias", () => {
  it("EX-13: es un combobox con su lista; cerrado, sin lista a la vista", () => {
    const h = html(
      <CampoConSugerencias
        etiqueta="Proveedor (opcional)"
        value="Do"
        onChange={noop}
        sugerencias={["Doña Rosa"]}
        alElegir={noop}
      />,
    );
    assert.match(h, /role="combobox"/);
    assert.match(h, /aria-expanded="false"/);
    assert.match(h, /aria-autocomplete="list"/);
    assert.notMatch(h, /role="option"/);
  });
});
