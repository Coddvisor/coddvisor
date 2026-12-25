// Con jest-expo preparado (jest.preparado.config.cjs): className da en el
// teléfono el estilo de los tokens, en claro y en oscuro. El estilo lo arma
// Uniwind con su programa del teléfono, desde la hoja compilada por su
// transformador de Metro. No es un aparato: no hay Hermes ni pantalla.
import { afterEach, describe, expect, it } from "@jest/globals";
import { act, render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { Uniwind } from "uniwind";
import { Boton } from "../../src/Boton";
import historiasDelBoton, { Secundario } from "../../src/Boton.stories";
import { CampoDeTexto } from "../../src/CampoDeTexto";
import { Tarjeta } from "../../src/Tarjeta";
import { Parrafo, Titulo } from "../../src/Texto";
import { cargarEstilos } from "../apoyo/estilos";
import {
  color,
  MODO_DE_FABRICA,
  MODOS,
  pixeles,
  pixelesSinClase,
  sinClase,
  sombraPropia,
  valor,
} from "../apoyo/tema";

cargarEstilos("global");

const estiloDe = (pieza: { props: { style?: unknown } }) =>
  StyleSheet.flatten(pieza.props.style as never) as Record<string, unknown>;

function Vista() {
  return (
    <Tarjeta testID="tarjeta">
      <Titulo>Productos</Titulo>
      <Parrafo tono="suave">Se guarda en su teléfono.</Parrafo>
      <CampoDeTexto etiqueta="Nombre del producto" valor="Polos" alCambiar={() => {}} testID="campo" />
      <Boton testID="guardar">Guardar</Boton>
      <Boton intent="secundario" testID="cancelar">
        Cancelar
      </Boton>
      <Boton deshabilitado testID="apagado">
        Enviar
      </Boton>
    </Tarjeta>
  );
}

afterEach(async () => {
  await act(async () => Uniwind.setTheme(MODO_DE_FABRICA.uniwind as never));
});

for (const modo of MODOS) {
  describe(`en ${modo.nombre}`, () => {
    it("cada pieza lleva el color de los tokens", async () => {
      await act(async () => Uniwind.setTheme(modo.uniwind as never));
      await render(<Vista />);
      const m = modo.nombre;
      expect(estiloDe(screen.getByTestId("tarjeta"))).toMatchObject({
        backgroundColor: color(m, "--color-card"),
        borderColor: color(m, "--color-border"),
      });
      expect(estiloDe(screen.getByText("Productos")).color).toBe(color(m, "--color-foreground"));
      expect(estiloDe(screen.getByText("Se guarda en su teléfono.")).color).toBe(
        color(m, "--color-muted-foreground"),
      );
      expect(estiloDe(screen.getByTestId("guardar")).backgroundColor).toBe(color(m, "--color-primary"));
      expect(estiloDe(screen.getByText("Guardar")).color).toBe(color(m, "--color-primary-foreground"));
      expect(estiloDe(screen.getByTestId("cancelar")).backgroundColor).toBe(color(m, "--color-secondary"));
      expect(estiloDe(screen.getByText("Cancelar")).color).toBe(color(m, "--color-secondary-foreground"));
      expect(estiloDe(screen.getByTestId("campo"))).toMatchObject({
        backgroundColor: color(m, "--color-card"),
        borderColor: color(m, "--color-border-control"),
        color: color(m, "--color-foreground"),
      });
    });

    it("la luz de la tarjeta lee su medida y su color de variables con su nombre de la web", async () => {
      await act(async () => Uniwind.setTheme(modo.uniwind as never));
      await render(<Vista />);
      // La receta la escribe «shadow-[inset_0_var(--line-width)_0_var(--card-highlight)]».
      const linea = pixelesSinClase("--line-width");
      expect(sombraPropia(estiloDe(screen.getByTestId("tarjeta")))).toBe(
        `inset 0px ${linea}px 0px ${color(modo.nombre, "--card-highlight", { conOpacidad: true })}`,
      );
    });
  });
}

describe("las medidas", () => {
  it("son las de los tokens, ya en píxeles", async () => {
    await render(<Vista />);
    expect(estiloDe(screen.getByTestId("guardar"))).toMatchObject({
      minHeight: pixeles("--spacing-control"),
      paddingHorizontal: pixeles("--spacing-6"),
      gap: pixeles("--spacing-2"),
      borderRadius: pixeles("--radius-button"),
    });
    const cuerpo = pixeles("--text-body");
    expect(estiloDe(screen.getByText("Guardar"))).toMatchObject({
      // Un solo nombre de letra: React Native no acepta una lista.
      fontFamily: valor("--font-sans").replaceAll('"', ""),
      fontSize: cuerpo,
      lineHeight: cuerpo * Number(valor("--leading-body")),
      fontWeight: Number(valor("--font-weight-medium")),
    });
    expect(estiloDe(screen.getByTestId("tarjeta"))).toMatchObject({
      padding: pixeles("--spacing-6"),
      gap: pixeles("--spacing-4"),
      borderRadius: pixeles("--radius-card"),
      borderWidth: 1,
    });
    expect(estiloDe(screen.getByTestId("campo"))).toMatchObject({
      minHeight: pixeles("--spacing-control"),
      borderRadius: pixeles("--radius-control"),
    });
    // Lo principal se toca sin esfuerzo: 48 de alto como mínimo (EX-18).
    expect(estiloDe(screen.getByTestId("guardar")).minHeight).toBeGreaterThanOrEqual(
      pixeles("--spacing-touch"),
    );
  });

  it("una historia se arma con sus opciones, sin cargar Storybook", async () => {
    // Lo que hará la ruta del catálogo en el teléfono (plan, decisión 4): el
    // componente de la historia, con las opciones que la historia le da.
    const Pieza = historiasDelBoton.component;
    const opciones = Secundario.args as Parameters<typeof Pieza>[0];
    await render(<Pieza {...opciones} />);
    expect(estiloDe(screen.getByTestId(String(opciones.testID))).backgroundColor).toBe(
      color(MODO_DE_FABRICA.nombre, "--color-secondary"),
    );
    expect(screen.getByText(opciones.children)).toBeTruthy();
  });

  it("lo apagado se ve apagado, con el valor que las recetas leen por su variable", async () => {
    await render(<Vista />);
    expect(estiloDe(screen.getByTestId("apagado")).opacity).toBe(Number(sinClase("--opacity-disabled")));
    expect(estiloDe(screen.getByTestId("guardar")).opacity).toBeUndefined();
  });
});
