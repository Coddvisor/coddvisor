// EX-18, RF-TAL-19: la revisión de axe de revisar.ts de verdad frena. Una falta de contraste puesta a
// propósito la hace fallar, en cualquiera de los dos modos y de los dos anchos; una página sin faltas pasa.
import { expect, test } from "@playwright/test";
import { revisarConAxe } from "./revisar.ts";

const PAGINA = (estilo: string) =>
  `<!doctype html><html lang="es"><head><title>Prueba</title></head><body><main><h1 style="${estilo}">Su negocio</h1></main></body></html>`;

test("RF-TAL-19 y EX-18: una página con buen contraste pasa la revisión de axe", async ({
  page,
}) => {
  // biome-ignore lint/plugin/vf-03: el contraste es el punto de la prueba: se pide un color exacto
  await page.setContent(PAGINA("color:#000;background:#fff"));
  await revisarConAxe(page, "buen contraste");
});

test("RF-TAL-19 y EX-18: una falta de contraste puesta a propósito hace fallar la revisión de axe", async ({
  page,
}) => {
  // biome-ignore lint/plugin/vf-03: el contraste es el punto de la prueba: se pide un color exacto
  await page.setContent(PAGINA("color:#ccc;background:#fff"));
  await expect(revisarConAxe(page, "falta a propósito")).rejects.toThrow(/color-contrast/);
  // La revisión deja la página como la encontró: el mismo ancho que las pruebas usan.
  expect(page.viewportSize()?.width).toBe(375);
});
