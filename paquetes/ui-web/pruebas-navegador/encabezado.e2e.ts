// El encabezado en un navegador (EX-08, EX-10, EX-18): sin faltas de axe en claro ni en oscuro, a 375 y a
// 1280 px; «Volver» se toca en 48 px; en el teléfono las acciones van a todo el ancho y en la computadora
// junto al título; la portada es oscura también en el modo claro.
import { expect, test } from "@playwright/test";
import { ANCHOS, abrir, sinFaltasDeAxe } from "./historias.ts";

const TITULO = "Marco/Encabezado";

test("EX-18: sin faltas de axe, en claro y en oscuro, a 375 y a 1280", async ({ page }) => {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    for (const nombre of ["Completo", "SoloElTitulo", "Portada"])
      for (const modo of ["claro", "oscuro"]) {
        await abrir(page, TITULO, nombre, { modo });
        await sinFaltasDeAxe(page, `${nombre}, en ${modo}, a ${ancho.width}`);
      }
  }
});

test("EX-18: «Volver» se toca en 48 px", async ({ page }) => {
  await abrir(page, TITULO, "Completo");
  const volver = await page.getByRole("link", { name: "Volver a su cuenta" }).boundingBox();
  expect(volver?.height).toBeGreaterThanOrEqual(48);
});

test("EX-08: en el teléfono las acciones van a todo el ancho; en la computadora, junto al título", async ({
  page,
}) => {
  await abrir(page, TITULO, "Completo");
  const titulo = page.getByRole("heading", { level: 1 });
  const accion = page.getByRole("button", { name: "Invitar a alguien" });
  const enTelefono = await accion.boundingBox();
  const fila = await titulo.evaluate((h) => h.parentElement?.getBoundingClientRect().width ?? 0);
  expect(enTelefono?.width).toBe(fila);
  await page.setViewportSize({ width: 1280, height: 800 });
  const t = await titulo.boundingBox();
  const a = await accion.boundingBox();
  expect(a?.x ?? 0).toBeGreaterThan((t?.x ?? 0) + (t?.width ?? 0));
});

test("EX-08: la portada es oscura también en el modo claro", async ({ page }) => {
  await abrir(page, TITULO, "Portada", { modo: "claro" });
  const bloque = page.locator("#storybook-root [data-tema='oscuro']").first();
  await expect(bloque).toBeVisible();
  const fondo = await bloque.evaluate((e) => getComputedStyle(e).backgroundColor);
  const pagina = await page.evaluate(
    () => getComputedStyle(document.documentElement).backgroundColor,
  );
  expect(fondo).not.toBe(pagina);
});
