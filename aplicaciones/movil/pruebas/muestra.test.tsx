// La pantalla de muestra («La app arranca», T27): un importe, uno de millones,
// una fecha, «Hoy», «Ayer» y un dato que falta, con sus textos del catálogo de
// la app. El Perú y Chile pasan la misma prueba con otros datos, y esperan los
// mismos textos que la prueba de formatos de paquetes/textos. «Ahora» llega
// como dato: las 00:30 del 13-dic en la zona del local.
import { afterEach, describe, expect, it } from "@jest/globals";
import { renderRouter, screen } from "expo-router/testing-library";
import { filasDeLaMuestra, Muestra } from "../src/muestra/pantalla.tsx";

const NBSP = "\u00a0";

/** Lo que muestra cada fila, por su testID. */
function filas(): Record<string, string> {
  const ids = ["importe", "millones", "fecha", "hoy", "ayer", "falta"];
  return Object.fromEntries(
    ids.map((id) => [id, String(screen.getByTestId(`muestra-${id}`).props.children)]),
  );
}

const variante = process.env.EXPO_PUBLIC_VARIANTE;
afterEach(() => {
  process.env.EXPO_PUBLIC_VARIANTE = variante;
});

describe("EX-19 y PL-04: la pantalla de muestra", () => {
  it("EX-19: el Perú, en la zona de Lima: «S/ 1,234.50», «S/ 1,234,567.89», «11/12/2026», «Hoy», «Ayer» y «—»", async () => {
    await renderRouter({ muestra: Muestra }, { initialUrl: "/muestra?pais=PE" });
    expect(filas()).toEqual({
      importe: `S/${NBSP}1,234.50`,
      millones: `S/${NBSP}1,234,567.89`,
      fecha: "11/12/2026",
      hoy: "Hoy",
      ayer: "Ayer",
      falta: "—",
    });
  });

  it("PL-04: Chile, sin cambiar una línea: «$-1.234», «$1.234.567», «11-12-2026», «Hoy», «Ayer» y «—»", async () => {
    await renderRouter({ muestra: Muestra }, { initialUrl: "/muestra?pais=CL" });
    expect(filas()).toEqual({
      importe: "$-1.234",
      millones: "$1.234.567",
      fecha: "11-12-2026",
      hoy: "Hoy",
      ayer: "Ayer",
      falta: "—",
    });
  });

  it("EX-19: sin país, la muestra usa el primero de sus datos", async () => {
    await renderRouter({ muestra: Muestra }, { initialUrl: "/muestra" });
    expect(filas().millones).toBe(`S/${NBSP}1,234,567.89`);
  });

  it("EX-19: un país que la muestra no tiene es un error, no el Perú", () => {
    expect(() => filasDeLaMuestra("XX")).toThrow(/no tiene datos del país «XX»/);
    expect(filasDeLaMuestra("cl")[1].valor).toBe("$1.234.567");
  });

  it("EX-19: sus títulos salen del catálogo de la app", async () => {
    await renderRouter({ muestra: Muestra }, { initialUrl: "/muestra?pais=PE" });
    expect(screen.getByText("Muestra de formatos")).toBeTruthy();
    expect(screen.getByText("Un dato que falta")).toBeTruthy();
  });

  it("EX-19: en la variante de pruebas, la ruta de la muestra trae su pantalla", async () => {
    // La variante se lee al cargar app/muestra.tsx: por eso se carga aquí, ya
    // con la variante puesta. La de las tiendas está en inicio.test.tsx.
    process.env.EXPO_PUBLIC_VARIANTE = "pruebas";
    const { default: Ruta } = require("../app/muestra.tsx") as { default: () => null };
    await renderRouter({ muestra: Ruta }, { initialUrl: "/muestra?pais=PE" });
    expect(screen.queryByTestId("muestra-importe")).not.toBeNull();
  });
});
