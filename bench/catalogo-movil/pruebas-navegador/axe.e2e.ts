// axe (plan, decisión 4): cada historia del catálogo, en claro y en oscuro,
// con las mismas reglas que la web (WCAG 2.2 AA). Un caso de control comprueba
// que axe ve lo que pintan React Native Web y Uniwind.
import { expect, test } from "@playwright/test";
import {
  abrir,
  faltasDeAxe,
  HISTORIAS,
  historias,
  MODO_DE_FABRICA,
  tema,
  valorDe,
} from "./historias.ts";

test("la lista de historias que revisa axe es la del catálogo", async ({ page }) => {
  const delCatalogo = (await historias(page)).map((e) => `${e.title}: ${e.exportName}`).sort();
  expect(delCatalogo).toEqual(HISTORIAS.map(([titulo, nombre]) => `${titulo}: ${nombre}`).sort());
});

for (const [titulo, nombre] of HISTORIAS) {
  for (const modo of tema.modos) {
    test(`${titulo}, ${nombre}, en ${modo.nombre}: axe no encuentra faltas`, async ({ page }) => {
      await abrir(page, titulo, nombre, { modo: modo.nombre });
      expect(await faltasDeAxe(page)).toEqual([]);
    });
  }
}

test("caso de control: axe ve una letra que no se lee sobre su fondo", async ({ page }) => {
  await abrir(page, "Teléfono/Boton", "Principal");
  // La letra del botón, del tono del botón presionado: casi el de su fondo. axe
  // tiene que decirlo. (Con el mismo color exacto, axe pide revisarlo a mano.)
  const casiElFondo = valorDe(MODO_DE_FABRICA, "--color-primary-pressed").valor;
  await page.addStyleTag({
    content: `[data-testid="boton"] * { color: ${casiElFondo} !important; }`,
  });
  const faltas = await faltasDeAxe(page);
  // Cada falta empieza por el nombre de su regla.
  expect(faltas.filter((falta) => falta.startsWith("color-contrast:"))).toHaveLength(1);
});

test("caso de control: axe ve un campo sin nombre", async ({ page }) => {
  await abrir(page, "Teléfono/Muestra", "Todo");
  await page.getByTestId("campo").evaluate((campo) => campo.removeAttribute("aria-labelledby"));
  const faltas = await faltasDeAxe(page);
  expect(faltas.filter((falta) => falta.startsWith("label:"))).toHaveLength(1);
});
