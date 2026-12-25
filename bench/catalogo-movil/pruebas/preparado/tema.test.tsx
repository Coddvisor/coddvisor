// «Tema» pone el modo y las esquinas en un efecto, antes de dibujar lo de
// adentro, y no durante su propio dibujo: Uniwind avisa del cambio a las
// piezas ya montadas, y React se queja si eso pasa mientras dibuja otra pieza
// («Cannot update a component while rendering a different component»). Aquí
// ya hay una pieza de Uniwind montada cuando se monta otro Tema, como hará la
// ruta del catálogo con la app abierta.
import { expect, it, jest } from "@jest/globals";
import { act, render, screen } from "@testing-library/react-native";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { ESCALA_DE_FABRICA, Tema } from "../../src/Tema";
import { cargarEstilos } from "../apoyo/estilos";
import { color, ESCALAS, type Escala, MODO_DE_FABRICA, OTRO_MODO } from "../apoyo/tema";

cargarEstilos("global");

it("montar un Tema con otra pieza ya dibujada cambia el modo y las esquinas sin que React avise", async () => {
  const avisos: string[] = [];
  const espia = jest.spyOn(console, "error").mockImplementation((...partes: unknown[]) => {
    avisos.push(partes.map(String).join(" "));
  });
  const [otra] = (Object.keys(ESCALAS) as Escala[]).filter((e) => e !== ESCALA_DE_FABRICA) as [Escala];
  let abrir = () => {};
  function Raiz() {
    const [abierto, setAbierto] = useState(false);
    abrir = () => setAbierto(true);
    return (
      <Tema modo={MODO_DE_FABRICA.nombre}>
        <View testID="ya-dibujada" className="rounded-button bg-card" />
        {abierto ? (
          <Tema modo={OTRO_MODO.nombre} radios={otra}>
            <View testID="nueva" className="rounded-card bg-card" />
          </Tema>
        ) : null}
      </Tema>
    );
  }
  try {
    await render(<Raiz />);
    await act(async () => abrir());
    const estilo = (id: string) =>
      StyleSheet.flatten(screen.getByTestId(id).props.style) as Record<string, unknown>;
    // El modo y las esquinas de Uniwind son de toda la app: la pieza de antes también cambia.
    expect(estilo("nueva").backgroundColor).toBe(color(OTRO_MODO.nombre, "--color-card"));
    expect(estilo("nueva").borderRadius).toBe(ESCALAS[otra]["--radius-card"]);
    expect(estilo("ya-dibujada").backgroundColor).toBe(color(OTRO_MODO.nombre, "--color-card"));
    expect(estilo("ya-dibujada").borderRadius).toBe(ESCALAS[otra]["--radius-button"]);
  } finally {
    espia.mockRestore();
  }
  expect(avisos).toEqual([]);
});
