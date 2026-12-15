// La ruta de inicio: en la versión para las tiendas no lleva a la muestra
// («La app arranca», decisión 11). En la de pruebas, la prueba de la muestra
// lo comprueba con la pantalla entera.
import { afterEach, describe, expect, it } from "@jest/globals";
import { renderRouter } from "expo-router/testing-library";
import Raiz from "../app/_layout.tsx";
import Inicio from "../app/index.tsx";

const variante = process.env.EXPO_PUBLIC_VARIANTE;
afterEach(() => {
  process.env.EXPO_PUBLIC_VARIANTE = variante;
});

describe("EX-19: la app abre", () => {
  it("EX-19: en la versión para las tiendas, la ruta de inicio no lleva a la muestra", async () => {
    delete process.env.EXPO_PUBLIC_VARIANTE;
    const app = await renderRouter(
      { _layout: Raiz, index: Inicio, muestra: () => null },
      { initialUrl: "/" },
    );
    expect(app).toHavePathname("/");
  });
});
