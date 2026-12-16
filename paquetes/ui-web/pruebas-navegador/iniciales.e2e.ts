// Las iniciales en un navegador: axe no encuentra faltas en claro ni en oscuro, y el círculo mide lo
// mismo de ancho que de alto aunque el nombre tenga una sola letra (EX-08, EX-18).
import { expect, test } from "@playwright/test";
import { abrir, sinFaltasDeAxe } from "./historias.ts";

const TITULO = "Composición/Iniciales";

for (const nombre of ["UnNombre", "UnaLetra", "SinNombre", "Grande"]) {
  test(`EX-18: ${nombre}, sin faltas de axe en claro ni en oscuro, y redondo`, async ({ page }) => {
    for (const modo of ["claro", "oscuro"]) {
      await abrir(page, TITULO, nombre, { modo });
      await sinFaltasDeAxe(page, `${nombre}, en ${modo}`);
      const caja = await page.locator("#storybook-root span[aria-hidden]").first().boundingBox();
      expect(caja?.width, `${nombre}, en ${modo}`).toBe(caja?.height);
    }
  });
}
