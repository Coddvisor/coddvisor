// La tarjeta con su cifra en un navegador (EX-08, EX-18): sin faltas de axe en claro ni en oscuro, a 375 y a
// 1280 px; se toca entera y su enlace mide 48 px; el título de 120 caracteres no se sale de la tarjeta.
import { expect, test } from "@playwright/test";
import { ANCHOS, abrir, sinFaltasDeAxe } from "./historias.ts";

const TITULO = "Composición/Tarjeta con su cifra";

test("EX-18: sin faltas de axe, en claro y en oscuro, a 375 y a 1280", async ({ page }) => {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    for (const nombre of ["UnaParte", "VeintePartes", "Elegida", "TituloLargo"])
      for (const modo of ["claro", "oscuro"]) {
        await abrir(page, TITULO, nombre, { modo });
        await sinFaltasDeAxe(page, `${nombre}, en ${modo}, a ${ancho.width}`);
      }
  }
});

test("EX-18: el enlace mide 48 px y tocar cualquier parte de la tarjeta lo abre", async ({
  page,
}) => {
  await abrir(page, TITULO, "UnaParte");
  const enlace = page.getByRole("link", { name: "Cajera" });
  expect((await enlace.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(48);
  const tarjeta = page.locator("article");
  const caja = await tarjeta.boundingBox();
  // Lo que está encima del borde de abajo de la tarjeta es el enlace, por su ::after.
  const encima = await page.evaluate(
    ({ x, y }) => document.elementFromPoint(x, y)?.closest("a")?.textContent ?? null,
    { x: (caja?.x ?? 0) + 8, y: (caja?.y ?? 0) + (caja?.height ?? 0) - 8 },
  );
  expect(encima).toBe("Cajera");
});

test("EX-18: el título de 120 caracteres no se sale de la tarjeta a 375", async ({ page }) => {
  await abrir(page, TITULO, "TituloLargo");
  const tarjeta = await page.locator("article").boundingBox();
  const titulo = await page.getByRole("heading", { level: 2 }).boundingBox();
  expect((titulo?.x ?? 0) + (titulo?.width ?? 0)).toBeLessThanOrEqual(
    (tarjeta?.x ?? 0) + (tarjeta?.width ?? 0),
  );
  const corre = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(corre).toBe(false);
});
