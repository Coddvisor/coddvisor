// Si Uniwind.updateCSSVariables repinta lo ya dibujado (plan, decisión 2): con
// el programa del teléfono de Uniwind bajo jest-expo, cambiar las esquinas
// vuelve a dibujar las piezas montadas, sin volver a montarlas. No es un
// aparato: aquí se mide el programa, no la pantalla.
import { afterEach, describe, expect, it } from "@jest/globals";
import { act, render, screen } from "@testing-library/react-native";
import { type ReactNode, useEffect } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Uniwind } from "uniwind";
import { Boton } from "../../src/Boton";
import { Tarjeta } from "../../src/Tarjeta";
import { ESCALA_DE_FABRICA, ponerRadios } from "../../src/Tema";
import { cargarEstilos } from "../apoyo/estilos";
import { color, ESCALAS, type Escala, MODO_DE_FABRICA, OTRO_MODO } from "../apoyo/tema";

cargarEstilos("global");

const radioDe = (id: string) =>
  (StyleSheet.flatten(screen.getByTestId(id).props.style) as { borderRadius?: unknown }).borderRadius;

let montajesDeAdentro = 0;
let dibujosDeAfuera = 0;

/** Va dentro de la pieza: si la pieza se volviera a montar, él también. */
function VigiaDeAdentro() {
  useEffect(() => {
    montajesDeAdentro += 1;
  }, []);
  return null;
}

/** Envuelve a las piezas: cuenta cuántas veces se dibuja quien no lee ninguna variable. */
function Envoltura({ children }: { readonly children: ReactNode }) {
  dibujosDeAfuera += 1;
  return children;
}

function Vista() {
  return (
    <Tarjeta testID="tarjeta">
      <Boton testID="boton">Guardar</Boton>
    </Tarjeta>
  );
}

afterEach(async () => {
  montajesDeAdentro = 0;
  dibujosDeAfuera = 0;
  await act(async () => {
    Uniwind.setTheme(MODO_DE_FABRICA.uniwind as never);
    ponerRadios(ESCALA_DE_FABRICA);
  });
});

const OTRAS = (Object.keys(ESCALAS) as Escala[]).filter((escala) => escala !== ESCALA_DE_FABRICA);

describe("las esquinas, con la vista abierta", () => {
  for (const escala of OTRAS) {
    it(`pasar a ${escala} repinta el botón y la tarjeta ya dibujados, sin volver a montarlos`, async () => {
      // Las piezas de React Native con las clases de la tarjeta y del botón. React
      // le entrega cada pieza a su «ref» una vez al montarla; si la volviera a
      // montar, se la entregaría otra vez.
      const tarjetas: unknown[] = [];
      const botones: unknown[] = [];
      await render(
        <Envoltura>
          <View
            ref={(pieza) => void tarjetas.push(pieza)}
            testID="tarjeta"
            className="flex-col gap-4 rounded-card border border-border bg-card p-6"
          >
            <Pressable
              ref={(pieza) => void botones.push(pieza)}
              testID="boton"
              className="min-h-control rounded-button bg-primary px-6"
            >
              <Text className="font-sans text-body text-primary-foreground">Guardar</Text>
              <VigiaDeAdentro />
            </Pressable>
          </View>
        </Envoltura>,
      );
      expect(radioDe("boton")).toBe(ESCALAS[ESCALA_DE_FABRICA]["--radius-button"]);
      expect(radioDe("tarjeta")).toBe(ESCALAS[ESCALA_DE_FABRICA]["--radius-card"]);
      const dibujosAntes = dibujosDeAfuera;

      await act(async () => ponerRadios(escala));

      expect(radioDe("boton")).toBe(ESCALAS[escala]["--radius-button"]);
      expect(radioDe("tarjeta")).toBe(ESCALAS[escala]["--radius-card"]);
      // Ni la tarjeta ni el botón se montaron otra vez, ni lo que llevan adentro.
      expect(tarjetas).toHaveLength(1);
      expect(botones).toHaveLength(1);
      expect(montajesDeAdentro).toBe(1);
      // Solo se vuelve a dibujar lo que lee la variable: quien lo envuelve, no.
      expect(dibujosDeAfuera).toBe(dibujosAntes);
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
