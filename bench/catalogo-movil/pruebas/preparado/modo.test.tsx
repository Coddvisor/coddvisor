// El modo (plan, decisión 7): Uniwind abre siguiendo al aparato, y «Tema» pone
// el modo pedido antes del primer dibujo. Aquí el aparato de mentira está en
// oscuro desde antes de que Uniwind cargue: por eso todo se pide dentro de la
// prueba, después de decirle al aparato su modo. (La librería de pruebas sí se
// importa arriba: no carga Uniwind, y registra sus limpiezas al cargarse.)
import { describe, expect, it, jest } from "@jest/globals";
import { render, screen } from "@testing-library/react-native";
import type * as ReactNative from "react-native";
import type * as Tarjetas from "../../src/Tarjeta";
import type * as Temas from "../../src/Tema";
import type * as Estilos from "../apoyo/estilos";
import type * as Valores from "../apoyo/tema";

describe("con el aparato en oscuro", () => {
  it("Uniwind abre en oscuro, y Tema deja lo de adentro en el modo de fábrica desde su primer dibujo", async () => {
    const { Appearance, StyleSheet } = jest.requireActual<typeof ReactNative>("react-native");
    jest.spyOn(Appearance, "getColorScheme").mockReturnValue("dark");

    const { cargarEstilos } = require("../apoyo/estilos") as typeof Estilos;
    cargarEstilos("global");
    const { Uniwind } = require("uniwind") as { Uniwind: { currentTheme: string } };
    const { color, MODO_DE_FABRICA } = require("../apoyo/tema") as typeof Valores;
    // Sin que nadie le diga nada, Uniwind sigue al aparato.
    expect(Uniwind.currentTheme).toBe("dark");
    expect(MODO_DE_FABRICA.uniwind).not.toBe("dark");

    const { Tema } = require("../../src/Tema") as typeof Temas;
    const { Tarjeta } = require("../../src/Tarjeta") as typeof Tarjetas;

    // Lo que ve cada dibujo de lo de adentro, desde el primero.
    const vistos: string[] = [];
    function Espia() {
      vistos.push(Uniwind.currentTheme);
      return null;
    }

    await render(
      <Tema modo={MODO_DE_FABRICA.nombre}>
        <Tarjeta testID="tarjeta">
          <Espia />
        </Tarjeta>
      </Tema>,
    );

    expect(vistos.length).toBeGreaterThan(0);
    expect(new Set(vistos)).toEqual(new Set([MODO_DE_FABRICA.uniwind]));
    const estilo = StyleSheet.flatten(screen.getByTestId("tarjeta").props.style) as {
      backgroundColor?: string;
    };
    expect(estilo.backgroundColor).toBe(color(MODO_DE_FABRICA.nombre, "--color-card"));
  });
});
