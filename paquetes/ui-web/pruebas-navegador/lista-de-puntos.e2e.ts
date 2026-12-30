// La lista de puntos, en un navegador (EX-08, EX-18, R17): con viñeta o con su ícono, sin faltas de axe en claro ni en
// oscuro, a 375 y a 1280 px. El ícono queda a la altura del primer renglón, también cuando el punto ocupa varios.
import { expect, test } from "@playwright/test";
import { ANCHOS, abrir, sinFaltasDeAxe } from "./historias.ts";

const TITULO = "Composición/Lista de puntos";

test("EX-18: sin faltas de axe, en claro y en oscuro, a 375 y a 1280", async ({ page }) => {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    for (const nombre of ["ConVineta", "ConIcono"])
      for (const modo of ["claro", "oscuro"]) {
        await abrir(page, TITULO, nombre, { modo });
        await sinFaltasDeAxe(page, `${nombre}, en ${modo}, a ${ancho.width}`);
      }
  }
});

test("EX-08: el ícono de un punto largo queda junto a su primer renglón, y el texto no pasa debajo", async ({
  page,
}) => {
  await page.setViewportSize(ANCHOS[0]);
  await abrir(page, TITULO, "ConIcono");
  const largo = page.getByRole("listitem").last();
  const icono = await largo.locator("svg").boundingBox();
  const texto = await largo.locator("span").boundingBox();
  if (!icono || !texto) throw new Error("no está a la vista");
  expect(texto.height).toBeGreaterThan(icono.height * 1.5);
  expect(icono.y).toBeCloseTo(texto.y, 0);
  expect(texto.x).toBeGreaterThanOrEqual(icono.x + icono.width);
});
