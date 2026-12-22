// Las rutas de cada variante («La app arranca», decisión 11): en la de pruebas,
// la ruta de inicio lleva a la muestra; en la de las tiendas, la guarda de
// app/_layout.tsx cierra la ruta de la muestra, y app/muestra.tsx ni siquiera
// trae su pantalla. La de pruebas con la pantalla entera está en
// muestra.test.tsx.
import { afterEach, describe, expect, it } from "@jest/globals";
import { renderRouter, screen } from "expo-router/testing-library";
import Raiz from "../app/_layout.tsx";
import Inicio from "../app/index.tsx";

const variante = process.env.EXPO_PUBLIC_VARIANTE;
afterEach(() => {
  process.env.EXPO_PUBLIC_VARIANTE = variante;
});

const RUTAS = { _layout: Raiz, index: Inicio, muestra: () => null };

describe("EX-19: la app abre", () => {
  it("EX-19: en la variante de pruebas, la ruta de inicio lleva a la muestra", async () => {
    process.env.EXPO_PUBLIC_VARIANTE = "pruebas";
    const app = await renderRouter(RUTAS, { initialUrl: "/" });
    expect(app).toHavePathname("/muestra");
  });

  it("EX-19: en la versión para las tiendas, la ruta de inicio no lleva a la muestra", async () => {
    delete process.env.EXPO_PUBLIC_VARIANTE;
    const app = await renderRouter(RUTAS, { initialUrl: "/" });
    expect(app).toHavePathname("/");
  });

  it("EX-19: en la versión para las tiendas, la guarda cierra la ruta de la muestra", async () => {
    delete process.env.EXPO_PUBLIC_VARIANTE;
    const app = await renderRouter(RUTAS, { initialUrl: "/muestra?pais=PE" });
    expect(app).not.toHavePathname("/muestra");
  });

  it("EX-19: en la versión para las tiendas, la ruta de la muestra no trae su pantalla", async () => {
    // La variante se lee al cargar app/muestra.tsx: por eso se carga aquí, ya
    // sin variante. La de pruebas está en muestra.test.tsx.
    delete process.env.EXPO_PUBLIC_VARIANTE;
    const { default: Ruta } = require("../app/muestra.tsx") as { default: () => null };
    await renderRouter({ muestra: Ruta }, { initialUrl: "/muestra?pais=PE" });
    expect(screen.queryByTestId("muestra-pantalla")).toBeNull();
  });
});
