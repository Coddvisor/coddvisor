// Si Uniwind.updateCSSVariables repinta lo ya dibujado (plan, decisión 2): con
// el programa del teléfono de Uniwind bajo jest-expo, cambiar las esquinas
// vuelve a dibujar las piezas montadas, sin volver a montarlas. No es un
// aparato: aquí se mide el programa, no la pantalla.
import { afterEach, describe, expect, it } from "@jest/globals";
import { act, render, screen } from "@testing-library/react-native";
import { type ReactNode, useEffect } from "react";
import { StyleSheet } from "react-native";
import { Uniwind } from "uniwind";
import { Boton } from "../../src/Boton";
import { Tarjeta } from "../../src/Tarjeta";
import { ESCALA_DE_FABRICA, ponerRadios } from "../../src/Tema";
import { cargarEstilos } from "../apoyo/estilos";
import { color, ESCALAS, type Escala, MODO_DE_FABRICA, OTRO_MODO } from "../apoyo/tema";

cargarEstilos("global");

const radioDe = (id: string) =>
  (StyleSheet.flatten(screen.getByTestId(id).props.style) as { borderRadius?: unknown }).borderRadius;

let montajes = 0;
let dibujos = 0;

/** Cuenta cuántas veces se monta y cuántas se dibuja lo que envuelve. */
function Vigia({ children }: { readonly children: ReactNode }) {
  dibujos += 1;
  useEffect(() => {
    montajes += 1;
  }, []);
  return children;
}

function Vista() {
  return (
    <Vigia>
      <Tarjeta testID="tarjeta">
        <Boton testID="boton">Guardar</Boton>
      </Tarjeta>
    </Vigia>
  );
}

afterEach(async () => {
  montajes = 0;
  dibujos = 0;
  await act(async () => {
    Uniwind.setTheme(MODO_DE_FABRICA.uniwind as never);
    ponerRadios(ESCALA_DE_FABRICA);
  });
});

const OTRAS = (Object.keys(ESCALAS) as Escala[]).filter((escala) => escala !== ESCALA_DE_FABRICA);

describe("las esquinas, con la vista abierta", () => {
  for (const escala of OTRAS) {
    it(`pasar a ${escala} repinta el botón y la tarjeta ya dibujados, sin volver a montarlos`, async () => {
      await render(<Vista />);
      expect(radioDe("boton")).toBe(ESCALAS[ESCALA_DE_FABRICA]["--radius-button"]);
      expect(radioDe("tarjeta")).toBe(ESCALAS[ESCALA_DE_FABRICA]["--radius-card"]);
      const dibujosAntes = dibujos;

      await act(async () => ponerRadios(escala));

      expect(radioDe("boton")).toBe(ESCALAS[escala]["--radius-button"]);
      expect(radioDe("tarjeta")).toBe(ESCALAS[escala]["--radius-card"]);
      expect(montajes).toBe(1);
      // Solo se vuelve a dibujar lo que lee la variable: quien lo envuelve, no.
      expect(dibujos).toBe(dibujosAntes);
    });
  }

  it("las esquinas siguen al cambiar de modo, porque se escriben en los dos", async () => {
    const [otra] = OTRAS as [Escala];
    await render(<Vista />);
    await act(async () => ponerRadios(otra));
    await act(async () => Uniwind.setTheme(OTRO_MODO.uniwind as never));
    expect(radioDe("boton")).toBe(ESCALAS[otra]["--radius-button"]);
    expect(
      (StyleSheet.flatten(screen.getByTestId("tarjeta").props.style) as { backgroundColor?: string })
        .backgroundColor,
    ).toBe(color(OTRO_MODO.nombre, "--color-card"));
    expect(montajes).toBe(1);
  });

  it("escritas en un solo modo, las esquinas se pierden al pasar al otro", async () => {
    const [otra] = OTRAS as [Escala];
    await render(<Vista />);
    await act(async () => Uniwind.updateCSSVariables(MODO_DE_FABRICA.uniwind as never, ESCALAS[otra]));
    expect(radioDe("boton")).toBe(ESCALAS[otra]["--radius-button"]);
    await act(async () => Uniwind.setTheme(OTRO_MODO.uniwind as never));
    expect(radioDe("boton")).toBe(ESCALAS[ESCALA_DE_FABRICA]["--radius-button"]);
  });

  it("el valor tiene que llegar como número: un texto con «px» queda como texto", async () => {
    await render(<Vista />);
    await act(async () =>
      Uniwind.updateCSSVariables(MODO_DE_FABRICA.uniwind as never, { "--radius-button": "12px" }),
    );
    // React Native no acepta «12px» como esquina: por eso cada escala va en píxeles, como número.
    expect(radioDe("boton")).toBe("12px");
  });
});
