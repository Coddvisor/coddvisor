// R12: las píldoras que llevan de una página a otra y el lema con su franja (EX-08, EX-18). Son enlaces,
// no opciones: cambian de página al tocarlos, no al pasar con las flechas. La actual lo dice para quien no
// ve el color, y cada una mide 48 px.
import { expect, test } from "@playwright/test";
import { ANCHOS, abrir, sinFaltasDeAxe } from "./historias.ts";

const TITULO = "Composición/Entrada";

test("EX-18: sin faltas de axe, en claro y en oscuro, a 375 y a 1280", async ({ page }) => {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    for (const modo of ["claro", "oscuro"]) {
      await abrir(page, TITULO, "DosLados", { modo });
      await sinFaltasDeAxe(page, `píldoras de enlaces, en ${modo}, a ${ancho.width}`);
      await abrir(page, TITULO, "UnLema", { modo });
      await sinFaltasDeAxe(page, `lema, en ${modo}, a ${ancho.width}`);
    }
  }
});

test("EX-08, EX-18: dos enlaces de 48 px, y el actual lo dice", async ({ page }) => {
  await abrir(page, TITULO, "DosLados");
  const menu = page.getByRole("group", { name: "¿Qué busca?" });
  const enlaces = menu.getByRole("link");
  await expect(enlaces).toHaveCount(2);
  for (const enlace of await enlaces.all())
    expect((await enlace.boundingBox())?.height).toBeGreaterThanOrEqual(48);
  await expect(menu.getByRole("link", { name: "Busco trabajo" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(menu.getByRole("link", { name: "Busco gente" })).not.toHaveAttribute("aria-current");
});

test("EX-18: el lema no se sale del teléfono y su franja no se lee", async ({ page }) => {
  await abrir(page, TITULO, "UnLema");
  await expect(page.getByText("Muestre su talento")).toBeVisible();
  await expect(page.locator("#storybook-root [aria-hidden='true']")).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test("EX-18: con los colores forzados, el enlace actual se sigue distinguiendo", async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: "active" });
  await abrir(page, TITULO, "DosLados");
  const borde = (nombre: string) =>
    page.getByRole("link", { name: nombre }).evaluate((e) => getComputedStyle(e).borderTopWidth);
  expect(await borde("Busco trabajo")).not.toBe(await borde("Busco gente"));
});
