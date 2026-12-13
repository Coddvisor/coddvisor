// El marco de la entrada en un navegador: el cielo, la tarjeta, noche y día a un toque, y el botón que
// detiene el fondo (T20 de «Entrar con Google»; EX-17, EX-18 y WCAG 2.2.2).
import { expect, type Page, test } from "@playwright/test";
import { ANCHOS, abrir, sinFaltasDeAxe } from "./historias.ts";

const TITULO = "Entrada/Marco de entrada";

/** Abre la historia sin nada recordado de antes: la primera vez en ese equipo. */
async function abrirLimpio(page: Page, nombre = "ConGoogle") {
  await abrir(page, TITULO, nombre);
  await page.evaluate(() => localStorage.clear());
  await abrir(page, TITULO, nombre);
}

/** Cómo van las luces del cielo: cuántas se mueven y cuántas quedaron quietas. */
const luces = (page: Page) =>
  page.evaluate(() => {
    const animaciones = document
      .getAnimations()
      .filter((a) => (a as CSSAnimation).animationName?.startsWith("cielo-"));
    return {
      corren: animaciones.filter((a) => a.playState === "running").length,
      quietas: animaciones.filter((a) => a.playState === "paused").length,
    };
  });

const raiz = (page: Page) => page.locator("[data-radio='redondo']").first();

test("EX-18: abre de noche la primera vez, y el día queda a un toque", async ({ page }) => {
  await abrirLimpio(page);
  await expect(raiz(page)).toHaveAttribute("data-tema", "oscuro");
  await page.getByRole("button", { name: "Modo día" }).click();
  await expect(raiz(page)).toHaveAttribute("data-tema", "claro");
  // La raíz de la página también: con el equipo en oscuro, «claro» solo vale en la raíz.
  await expect(page.locator("html")).toHaveAttribute("data-tema", "claro");
  await expect(page.getByRole("button", { name: "Modo noche" })).toBeVisible();
});

test("EX-18: el modo y la pausa se recuerdan en ese equipo", async ({ page }) => {
  await abrirLimpio(page);
  await page.getByRole("button", { name: "Modo día" }).click();
  await page.getByRole("button", { name: "Detener el fondo" }).click();
  await abrir(page, TITULO, "ConGoogle");
  await expect(raiz(page)).toHaveAttribute("data-tema", "claro");
  await expect(page.getByRole("button", { name: "Mover el fondo" })).toBeVisible();
  expect((await luces(page)).corren).toBe(0);
});

test("EX-17: el botón de la cabecera detiene el fondo y lo vuelve a mover (WCAG 2.2.2)", async ({
  page,
}) => {
  await abrirLimpio(page);
  expect(await luces(page)).toEqual({ corren: 3, quietas: 0 });
  await page.getByRole("button", { name: "Detener el fondo" }).click();
  await expect.poll(() => luces(page)).toEqual({ corren: 0, quietas: 3 });
  await page.getByRole("button", { name: "Mover el fondo" }).click();
  await expect.poll(() => luces(page)).toEqual({ corren: 3, quietas: 0 });
});

test("EX-17: con «reducir movimiento» el fondo está quieto y no ofrece detenerlo", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await abrirLimpio(page);
  expect((await luces(page)).corren).toBe(0);
  await expect(page.getByRole("button", { name: "Detener el fondo" })).toBeHidden();
});

test("EX-18: lo que se toca mide 48 píxeles o más, en el teléfono y en la computadora", async ({
  page,
}) => {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    await abrirLimpio(page);
    const bajos = await page.evaluate(() =>
      [...document.querySelectorAll("#storybook-root button, #storybook-root a")]
        .map((e) => ({ texto: e.textContent?.trim(), alto: e.getBoundingClientRect().height }))
        .filter((e) => e.alto < 48),
    );
    expect(bajos, `a ${ancho.width}`).toEqual([]);
  }
});

test("EX-18: nada se sale de la pantalla del teléfono", async ({ page }) => {
  await abrirLimpio(page);
  const ancho = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho).toBeLessThanOrEqual(375);
});

test("EX-18: axe no encuentra faltas de noche ni de día, a 375 y 1280 píxeles", async ({
  page,
}) => {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    await abrirLimpio(page);
    await sinFaltasDeAxe(page, `noche, a ${ancho.width}`);
    await page.getByRole("button", { name: "Modo día" }).click();
    await sinFaltasDeAxe(page, `día, a ${ancho.width}`);
  }
});

test("EX-17: la pausa está a la vista al abrir y entre los primeros Tab, también en pantallas bajas (WCAG 2.2.2)", async ({
  page,
}) => {
  for (const tamano of [
    { width: 375, height: 667 },
    { width: 360, height: 640 },
    { width: 1280, height: 600 },
  ]) {
    await page.setViewportSize(tamano);
    await abrirLimpio(page);
    const pausa = page.getByRole("button", { name: "Detener el fondo" });
    const caja = await pausa.boundingBox();
    expect(
      (caja?.y ?? 0) + (caja?.height ?? 0),
      `a ${tamano.width}×${tamano.height}`,
    ).toBeLessThanOrEqual(tamano.height);
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    const nombres = await page.evaluate(() => document.activeElement?.textContent ?? "");
    const primero = await page
      .getByRole("button", { name: "Modo día" })
      .evaluate((b) => b === document.activeElement);
    expect(nombres.includes("Detener el fondo") || primero, `a ${tamano.width}`).toBe(true);
  }
});

test("EX-18: a 320 píxeles la cabecera cabe sin salirse", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await abrirLimpio(page);
  const ancho = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho).toBeLessThanOrEqual(320);
});

test("EX-18: un enlace suelto en la tarjeta mide lo suyo, no todo el ancho", async ({ page }) => {
  await abrirLimpio(page);
  const enlace = await page.getByRole("button", { name: "Pida su acceso" }).boundingBox();
  const google = await page.getByRole("button", { name: "Continuar con Google" }).boundingBox();
  expect(enlace?.width ?? 0).toBeLessThan((google?.width ?? 0) / 2);
});
