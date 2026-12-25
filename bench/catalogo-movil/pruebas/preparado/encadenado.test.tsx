// Si Uniwind entiende «@theme inline reference» y las variables encadenadas
// (plan, «Lo que todavía no se sabe»): la escritura encadenada del tema
// (tema/tema.movil.encadenado.css), compilada para el teléfono, da los mismos
// estilos que la resuelta. Cada clase lee su variable (bg-primary lee
// --primary) y esa variable lee otra (--primary lee --palette-amber).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "@jest/globals";
import { act, render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { Uniwind } from "uniwind";
import { Boton } from "../../src/Boton";
import cadenas from "../../src/Cadenas.stories";
import { Tarjeta } from "../../src/Tarjeta";
import { ESCALA_DE_FABRICA, ponerRadios } from "../../src/Tema";
import { cargarEstilos } from "../apoyo/estilos";
import {
  color,
  ESCALAS,
  type Escala,
  MODO_DE_FABRICA,
  MODOS,
  pixeles,
  valor,
} from "../apoyo/tema";

cargarEstilos("global.encadenado");

const estiloDe = (pieza: { props: { style?: unknown } }) =>
  StyleSheet.flatten(pieza.props.style as never) as Record<string, unknown>;

// La historia se usa tal cual, sin cargar Storybook: es un componente.
const Cadenas = cadenas.component;

afterEach(async () => {
  await act(async () => {
    Uniwind.setTheme(MODO_DE_FABRICA.uniwind as never);
    ponerRadios(ESCALA_DE_FABRICA);
  });
});

for (const modo of MODOS) {
  describe(`la escritura encadenada, en ${modo.nombre}`, () => {
    it("las clases leen su variable y llegan al color de los tokens", async () => {
      await act(async () => Uniwind.setTheme(modo.uniwind as never));
      await render(
        <Tarjeta testID="tarjeta">
          <Boton testID="guardar">Guardar</Boton>
        </Tarjeta>,
      );
      const m = modo.nombre;
      // Dos eslabones: --color-card lee --card, que lee un valor de la paleta.
      expect(estiloDe(screen.getByTestId("tarjeta"))).toMatchObject({
        backgroundColor: color(m, "--color-card"),
        borderColor: color(m, "--color-border"),
      });
      expect(estiloDe(screen.getByTestId("guardar")).backgroundColor).toBe(color(m, "--color-primary"));
      expect(estiloDe(screen.getByText("Guardar")).color).toBe(color(m, "--color-primary-foreground"));
    });

    it("las cadenas largas llegan a su color", async () => {
      await act(async () => Uniwind.setTheme(modo.uniwind as never));
      await render(<Cadenas />);
      const m = modo.nombre;
      // Cuatro eslabones: la clase, --brand-stripe-line, --background (o
      // --border-control en oscuro) y el valor de la paleta.
      expect(estiloDe(screen.getByTestId("franja")).backgroundColor).toBe(
        color(m, "--color-brand-stripe-line"),
      );
      expect(estiloDe(screen.getByTestId("flota")).backgroundColor).toBe(color(m, "--color-popover"));
      expect(estiloDe(screen.getByTestId("sobre-lo-que-flota")).color).toBe(
        color(m, "--color-popover-foreground"),
      );
    });
  });
}

describe("la escritura encadenada", () => {
  it("caso de control: la hoja que cargan estas pruebas es de verdad la encadenada", () => {
    // Si src/global.encadenado.css importara el tema resuelto, todo lo demás
    // seguiría pasando. Aquí se mira la hoja compilada: en la encadenada,
    // --primary lee --palette-amber con la app abierta; en la resuelta, nadie.
    const hoja = (nombre: string) =>
      readFileSync(join(process.cwd(), ".estilos-del-telefono", `${nombre}.ios.js`), "utf8");
    expect(hoja("global.encadenado")).toContain('"--primary": vars => vars["--palette-amber"]');
    expect(hoja("global")).not.toContain('vars["--palette-amber"]');
  });

  it("las medidas también llegan por su cadena, ya en píxeles", async () => {
    await render(<Boton testID="guardar">Guardar</Boton>);
    expect(estiloDe(screen.getByTestId("guardar"))).toMatchObject({
      // --spacing-control lee --size-control; --radius-button lee --radius-scale-8.
      minHeight: pixeles("--spacing-control"),
      paddingHorizontal: pixeles("--spacing-6"),
      borderRadius: pixeles("--radius-button"),
    });
    expect(estiloDe(screen.getByText("Guardar"))).toMatchObject({
      fontFamily: valor("--font-sans").replaceAll('"', ""),
      fontSize: pixeles("--text-body"),
    });
  });

  it("cambiar las esquinas repinta igual: la variable nueva le gana a la cadena", async () => {
    const [otra] = (Object.keys(ESCALAS) as Escala[]).filter((e) => e !== ESCALA_DE_FABRICA) as [Escala];
    await render(<Boton testID="guardar">Guardar</Boton>);
    await act(async () => ponerRadios(otra));
    expect(estiloDe(screen.getByTestId("guardar")).borderRadius).toBe(ESCALAS[otra]["--radius-button"]);
  });
});
