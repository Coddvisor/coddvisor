// El ancho de cada página, medido a 1280 px (EX-08, EX-17): la ancha, la común, la angosta y la de entrar son los
// anchos con nombre de la maqueta (size.content-*), y la columna, la de hoy (size.column), mientras dura
// la ronda. En el teléfono, todas ocupan la pantalla sin salirse.
import { expect, test } from "@playwright/test";
import { abrir, sinFaltasDeAxe } from "./historias.ts";

const TITULO = "Marco/Página";
const ANCHOS = { Ancha: 1240, Comun: 1024, Angosta: 880, DeEntrar: 520, Columna: 448 } as const;

for (const [nombre, px] of Object.entries(ANCHOS)) {
  test(`EX-17: la página ${nombre} mide ${px} px a 1280, y ocupa el teléfono sin salirse`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await abrir(page, TITULO, nombre);
    const pagina = page.locator("#storybook-root > *").first();
    expect((await pagina.boundingBox())?.width).toBe(px);
    await sinFaltasDeAxe(page, `${nombre}, a 1280`);

    await page.setViewportSize({ width: 375, height: 812 });
    expect((await pagina.boundingBox())?.width).toBe(375);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      375,
    );
  });
}
