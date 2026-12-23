// La lista y el detalle en un navegador (EX-08, EX-18): en la computadora, lado a lado y sin nada elegido
// de entrada; en el teléfono, la lista sola o, con algo elegido, el detalle solo. Sin faltas de axe en claro
// ni en oscuro, a 375 y a 1280 px.
import { expect, test } from "@playwright/test";
import { ANCHOS, abrir, sinFaltasDeAxe } from "./historias.ts";

const TITULO = "Composición/Lista y detalle";

test("EX-18: sin faltas de axe, en claro y en oscuro, a 375 y a 1280", async ({ page }) => {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    for (const nombre of ["SinElegir", "ConElegido"])
      for (const modo of ["claro", "oscuro"]) {
        await abrir(page, TITULO, nombre, { modo });
        await sinFaltasDeAxe(page, `${nombre}, en ${modo}, a ${ancho.width}`);
      }
  }
});

test("EX-08: en la computadora, la lista a la izquierda y el lado sin elegir dice qué hacer", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await abrir(page, TITULO, "SinElegir");
  const lista = page.getByRole("list", { name: "Avisos" });
  const lado = page.getByRole("complementary", { name: "El aviso elegido" });
  await expect(lado).toContainText("Elija un aviso de la lista para verlo aquí.");
  const l = await lista.boundingBox();
  const d = await lado.boundingBox();
  expect(d?.x ?? 0).toBeGreaterThan((l?.x ?? 0) + (l?.width ?? 0));
  // Ninguna tarjeta va elegida de entrada.
  await expect(page.locator("a[aria-current]")).toHaveCount(0);
});

test("EX-08: con algo elegido, en la computadora va al lado; en el teléfono, solo el detalle", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await abrir(page, TITULO, "ConElegido");
  const lista = page.getByRole("list", { name: "Avisos" });
  const lado = page.getByRole("complementary", { name: "El aviso elegido" });
  await expect(lista).toBeVisible();
  await expect(lado.getByRole("heading", { name: "Cajera" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Cajera" })).toHaveAttribute("aria-current", "true");

  await page.setViewportSize({ width: 375, height: 812 });
  await expect(lista).toBeHidden();
  await expect(lado.getByRole("heading", { name: "Cajera" })).toBeVisible();
});

test("EX-08: en el teléfono, sin nada elegido, solo la lista", async ({ page }) => {
  await abrir(page, TITULO, "SinElegir");
  await expect(page.getByRole("list", { name: "Avisos" })).toBeVisible();
  await expect(page.getByRole("complementary", { name: "El aviso elegido" })).toBeHidden();
});

test("EX-18: con los colores forzados, la fila elegida se sigue distinguiendo y su título no se corre", async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: "active" });
  await abrir(page, "Composición/Lista de filas", "ConUnaElegida");
  const filas = page.getByRole("listitem");
  const borde = (n: number) =>
    filas.nth(n).evaluate((e) => Number.parseFloat(getComputedStyle(e).borderLeftWidth));
  expect(await borde(0)).toBeGreaterThan(await borde(1));
  const izquierda = (n: number) =>
    page
      .getByRole("link")
      .nth(n)
      .evaluate((e) => e.getBoundingClientRect().left);
  expect(await izquierda(0)).toBe(await izquierda(1));
});
