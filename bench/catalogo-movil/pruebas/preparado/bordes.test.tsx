// El borde tostado del botón principal en el teléfono (receta «boton»). En la
// web, las dos maneras de escribirlo valen lo mismo
// (pruebas-navegador/bordes.e2e.ts). En el programa del teléfono de Uniwind
// 1.14.0, la de la receta de hoy sale mal: Uniwind pega al «-1» el valor que le
// sigue en la sombra («-1» y «0» quedan «-10»), y el borde mide diez veces lo
// que debe. Con los factores al revés sale bien.
//
// La primera prueba deja escrito el defecto: pasa mientras exista. Si un día
// falla, Uniwind lo arregló, y la receta puede quedar como está.
import { expect, it } from "@jest/globals";
import { render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import bordes from "../../src/Bordes.stories";
import { cargarEstilos } from "../apoyo/estilos";
import { color, MODO_DE_FABRICA, pixelesSinClase, sombraPropia } from "../apoyo/tema";

cargarEstilos("global");

const Bordes = bordes.component;
const sombraDe = (id: string) =>
  sombraPropia(StyleSheet.flatten(screen.getByTestId(id).props.style) as { boxShadow?: unknown });

const borde = pixelesSinClase("--line-primary-edge");
const tostado = color(MODO_DE_FABRICA.nombre, "--primary-edge");

it("defecto de Uniwind 1.14.0: el borde como está en la receta mide diez veces lo que debe", async () => {
  await render(<Bordes />);
  expect(sombraDe("como-la-receta")).toBe(`inset 0px -${borde * 10}px ${tostado}`);
});

it("con los factores al revés, el borde sale con su medida y su color", async () => {
  await render(<Bordes />);
  expect(sombraDe("factores-al-reves")).toBe(`inset 0px -${borde}px 0px ${tostado}`);
});
