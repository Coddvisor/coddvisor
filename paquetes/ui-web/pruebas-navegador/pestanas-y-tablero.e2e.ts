// Las pestañas y el tablero de Postulantes, en un navegador (EX-08, EX-18; R41, T12): sin faltas de axe en claro
// ni en oscuro, a 375 y a 1280 px; se manejan enteros con el teclado, y lo que no cabe se desliza sin mover la página.
import { expect, type Page, test } from "@playwright/test";
import { ANCHOS, abrir, sinFaltasDeAxe } from "./historias.ts";

const PESTANAS = "Navegación/Pestañas";
const TABLERO = "Composición/Tablero";
const anchoDeLaPagina = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

test("EX-18: sin faltas de axe, en claro y en oscuro, a 375 y a 1280", async ({ page }) => {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    for (const modo of ["claro", "oscuro"])
      for (const [titulo, nombre] of [
        [PESTANAS, "Seis"],
        [TABLERO, "CincoColumnas"],
        [TABLERO, "SeisColumnas"],
      ] as const) {
        await abrir(page, titulo, nombre, { modo });
        await sinFaltasDeAxe(page, `${titulo}, ${nombre}, en ${modo}, a ${ancho.width}`);
        expect(await anchoDeLaPagina(page), `${nombre} a ${ancho.width}`).toBeLessThanOrEqual(0);
      }
  }
});

test("EX-18: las pestañas se recorren con las flechas, Inicio y Fin, y Tab llega solo a la elegida", async ({
  page,
}) => {
  await abrir(page, PESTANAS, "Seis");
  const elegida = page.getByRole("tab", { selected: true });
  await page.keyboard.press("Tab");
  await expect(page.getByRole("tab", { name: "Todas" })).toBeFocused();
  for (const [tecla, nombre] of [
    ["ArrowRight", "Nuevos"],
    ["End", "Esta vez no"],
    ["ArrowRight", "Todas"],
    ["ArrowLeft", "Esta vez no"],
    ["Home", "Todas"],
  ] as const) {
    await page.keyboard.press(tecla);
    await expect(page.getByRole("tab", { name: nombre }), tecla).toBeFocused();
    await expect(elegida, tecla).toHaveText(new RegExp(`^${nombre}`));
    await expect(page.getByRole("tabpanel", { name: nombre })).toContainText(nombre);
  }
  await expect(elegida).toHaveCount(1);
});

test("EX-18: en el teléfono cada pestaña mide 48 px, y la elegida queda a la vista sin mover la página", async ({
  page,
}) => {
  await abrir(page, PESTANAS, "LaUltimaElegida");
  const caja = await page.getByRole("tab", { selected: true }).boundingBox();
  expect(caja?.height).toBeGreaterThanOrEqual(48);
  expect((caja?.x ?? 999) + (caja?.width ?? 0)).toBeLessThanOrEqual(375);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("EX-08, EX-18: con seis columnas a 1024 px se desliza el tablero, también con las flechas, y no la página", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await abrir(page, TABLERO, "SeisColumnas");
  const tablero = page.getByRole("region", { name: "Postulantes por etapa" });
  await expect(page.getByRole("region", { name: "Cerradas" })).toBeAttached();
  expect(await tablero.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeGreaterThan(0);
  expect(await anchoDeLaPagina(page)).toBeLessThanOrEqual(0);
  await page.keyboard.press("Tab");
  await expect(tablero).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => tablero.evaluate((e) => e.scrollLeft)).toBeGreaterThan(0);
});

test("EX-08, EX-18: una tarjeta se toca entera, y su botón, aparte y en 48 px", async ({
  page,
}) => {
  await page.setViewportSize(ANCHOS[1]);
  await abrir(page, TABLERO, "CincoColumnas");
  const tarjeta = page.getByRole("listitem").filter({ hasText: "Carlos Mendoza" });
  const c = await tarjeta.boundingBox();
  const b = await tarjeta.getByRole("button", { name: "Responder" }).boundingBox();
  if (!c || !b) throw new Error("No está la tarjeta");
  expect(b.height).toBeGreaterThanOrEqual(48);
  const alli = (x: number, y: number) =>
    page.evaluate(([a, o]) => document.elementFromPoint(a, o)?.tagName, [x, y] as const);
  expect(await alli(c.x + c.width - 8, c.y + 8)).toBe("A");
  expect(await alli(b.x + b.width / 2, b.y + b.height / 2)).toBe("BUTTON");
});
