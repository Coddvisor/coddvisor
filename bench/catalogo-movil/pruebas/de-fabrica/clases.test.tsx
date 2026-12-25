// jest-expo de fábrica, como está hoy en aplicaciones/movil, sin preparar nada
// para Uniwind. Estas dos pruebas dejan escrito lo que pasa: si un día fallan,
// es que jest-expo o Uniwind ya resuelven className solos, y la preparación de
// jest.preparado.config.cjs sobra.
import { expect, it } from "@jest/globals";
import { render, screen } from "@testing-library/react-native";
import { StyleSheet, View } from "react-native";

it("de fábrica, className pasa como una opción más y no da ningún estilo", async () => {
  await render(<View testID="caja" className="bg-primary rounded-button min-h-control" />);
  const caja = screen.getByTestId("caja");
  expect(caja.props.className).toBe("bg-primary rounded-button min-h-control");
  expect(StyleSheet.flatten(caja.props.style)).toBeUndefined();
});

it("de fábrica, Uniwind no carga: llega al teléfono como TypeScript y jest-expo no lo transforma", () => {
  expect(() => require("uniwind")).toThrow(/uniwind\/src\/index\.ts/);
});
