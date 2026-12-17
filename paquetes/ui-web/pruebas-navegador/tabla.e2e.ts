// La tabla (EX-08, EX-18): a 375 px esconde lo secundario, deja fija la primera columna y la página no se
// desliza de lado, con tres y con siete columnas.
import { expect, test } from "@playwright/test";
import { abrir, sinFaltasDeAxe } from "./historias.ts";

const CASOS = [
  { nombre: "TresColumnas", enElTelefono: 2, enLaComputadora: 3 },
  { nombre: "SieteColumnas", enElTelefono: 4, enLaComputadora: 7 },
] as const;

for (const { nombre, enElTelefono, enLaComputadora } of CASOS) {
  test(`EX-08: ${nombre} a 375 y a 1280 px`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await abrir(page, "Composición/Tabla", nombre);
    await expect(page.getByRole("columnheader")).toHaveCount(enElTelefono);
    await expect(page.getByRole("rowheader")).toHaveCSS("position", "sticky");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      375,
    );
    await sinFaltasDeAxe(page, `${nombre}, a 375`);

    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(page.getByRole("columnheader")).toHaveCount(enLaComputadora);
    await sinFaltasDeAxe(page, `${nombre}, a 1280`);
  });
}
