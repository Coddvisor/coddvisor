// RF-TAL-55 y EX-18: el campo del código es uno solo. Se pega entero, se escribe y se borra con el teclado,
// un lector lo encuentra una vez, cabe a 320 px y cuántos números lleva llega como dato.
import { expect, test } from "@playwright/test";
import { abrir, sinFaltasDeAxe } from "./historias.ts";

const TITULO = "Campos/CampoDeCodigo";

test("RF-TAL-55: el código se pega entero, también con espacios o guiones", async ({ page }) => {
  await abrir(page, TITULO, "Vacio");
  const campo = page.getByLabel("Su código");
  await campo.focus();
  for (const pegado of ["482913", " 482 913 ", "482-913", "Su código: 482913"]) {
    await campo.fill("");
    await page.evaluate((texto) => {
      document.execCommand("insertText", false, texto);
    }, pegado);
    await expect(campo, pegado).toHaveValue("482913");
  }
  // Lo que se ve es lo que hay.
  await expect(page.locator('span[aria-hidden="true"]').filter({ hasText: /^\d$/ })).toHaveText([
    "4",
    "8",
    "2",
    "9",
    "1",
    "3",
  ]);
});

test("RF-TAL-55: se escribe solo con números y Retroceso borra el último, se toque donde se toque", async ({
  page,
}) => {
  await abrir(page, TITULO, "Vacio");
  const campo = page.getByLabel("Su código");
  await campo.pressSequentially("4a8.2");
  await expect(campo).toHaveValue("482");
  const caja = await campo.boundingBox();
  await page.mouse.click((caja?.x ?? 0) + 10, (caja?.y ?? 0) + 10);
  await page.keyboard.press("Backspace");
  await expect(campo).toHaveValue("48");
  await page.keyboard.type("29137777");
  await expect(campo).toHaveValue("482913");
});

test("EX-18: un lector encuentra un solo campo, con su ayuda y su error", async ({ page }) => {
  await abrir(page, TITULO, "ConError");
  await expect(page.getByRole("textbox")).toHaveCount(1);
  const campo = page.getByRole("textbox", { name: "Su código" });
  await expect(campo).toHaveAttribute("autocomplete", "one-time-code");
  await expect(campo).toHaveAttribute("inputmode", "numeric");
  await expect(campo).toHaveAttribute("aria-invalid", "true");
  await expect(campo).toHaveAccessibleDescription(/Vale 10 minutos.*Le quedan 4 intentos/);
});

test("RF-TAL-55, EX-12: con un código equivocado, escribir o pegar otro empieza de nuevo sin borrar antes", async ({
  page,
}) => {
  await abrir(page, TITULO, "ConError");
  const campo = page.getByLabel("Su código");
  await campo.click();
  await page.keyboard.insertText("482913");
  await expect(campo).toHaveValue("482913");
  await page.keyboard.press("Backspace");
  await expect(campo).toHaveValue("48291");
  await page.keyboard.type("37");
  await expect(campo).toHaveValue("7");
});

test("RF-TAL-55: cuántos números lleva es un dato", async ({ page }) => {
  await abrir(page, TITULO, "DeOchoNumeros");
  await expect(page.locator('div > span[aria-hidden="true"]')).toHaveCount(8);
  // Elegirlo todo y escribir lo reemplaza, como en cualquier campo.
  const campo = page.getByLabel("Su código");
  await campo.click();
  await page.keyboard.press("Control+A");
  await page.keyboard.insertText("1234567890");
  await expect(campo).toHaveValue("12345678");
});

for (const historia of ["Vacio", "AMedias", "ConError", "DeOchoNumeros"])
  test(`EX-18: ${historia} cabe a 320 px, se toca entero y axe no da faltas en claro ni en oscuro`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    for (const modo of ["claro", "oscuro"]) {
      await abrir(page, TITULO, historia, { modo });
      const campo = page.getByRole("textbox");
      await campo.focus();
      const caja = await campo.boundingBox();
      expect(caja?.height).toBeGreaterThanOrEqual(48);
      expect((caja?.x ?? 0) + (caja?.width ?? 999)).toBeLessThanOrEqual(320);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        320,
      );
      await sinFaltasDeAxe(page, `${historia}, ${modo}`);
    }
  });
