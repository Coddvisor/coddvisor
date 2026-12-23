// R12, T55: el diálogo con formulario (EX-08, EX-11, EX-18). El foco entra por el título, Escape y «Volver»
// lo cierran y lo devuelven a quien lo abrió, el botón de enviar queda a la vista aunque lo de arriba se
// corra, y en una pantalla muy baja lo de arriba se puede ver.
import { expect, test } from "@playwright/test";
import { ANCHOS, abrir, sinFaltasDeAxe } from "./historias.ts";

const TITULO = "Mensajes/Diálogo";

test("EX-18: sin faltas de axe, en claro y en oscuro, a 375 y a 1280", async ({ page }) => {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    for (const modo of ["claro", "oscuro"]) {
      await abrir(page, TITULO, "ConFormulario", { modo });
      await page.getByRole("button", { name: "Reportar" }).click();
      await sinFaltasDeAxe(page, `diálogo, en ${modo}, a ${ancho.width}`);
    }
  }
});

test("EX-11, EX-18: el foco entra por el título, y al cerrar vuelve a quien lo abrió", async ({
  page,
}) => {
  await abrir(page, TITULO, "ConFormulario");
  const abre = page.getByRole("button", { name: "Reportar" });
  const dialogo = page.getByRole("dialog", { name: "¿Por qué reporta este aviso?" });
  await abre.click();
  await expect(dialogo.getByRole("heading", { level: 2 })).toBeFocused();
  await dialogo.getByRole("button", { name: "Volver" }).click();
  await expect(dialogo).toHaveCount(0);
  await expect(abre).toBeFocused();
  await abre.click();
  await page.keyboard.press("Escape");
  await expect(dialogo).toHaveCount(0);
  await expect(abre).toBeFocused();
});

test("EX-11: mientras envía, Escape no lo cierra", async ({ page }) => {
  await abrir(page, TITULO, "Enviando");
  const dialogo = page.getByRole("dialog");
  await expect(dialogo).toBeVisible();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await expect(dialogo).toBeVisible();
});

test("EX-08, EX-10: cabe entre los márgenes, enviar queda a la vista y no hay ámbar", async ({
  page,
}) => {
  await abrir(page, TITULO, "ConFormulario");
  await page.getByRole("button", { name: "Reportar" }).click();
  const dialogo = page.getByRole("dialog");
  const caja = await dialogo.boundingBox();
  expect(caja?.width).toBeLessThan(375);
  expect((caja?.y ?? -1) + (caja?.height ?? 0)).toBeLessThanOrEqual(812);
  await expect(dialogo.locator(".bg-primary")).toHaveCount(0);
  const enviar = dialogo.getByRole("button", { name: "Enviar" });
  await expect(enviar).toBeInViewport({ ratio: 1 });
  await dialogo.getByRole("radio").last().scrollIntoViewIfNeeded();
  await expect(enviar).toBeInViewport({ ratio: 1 });
});

test("EX-18: en una pantalla muy baja queda alto para leer entre el borde y el botón", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 256 });
  await abrir(page, TITULO, "ConFormulario");
  await page.getByRole("button", { name: "Reportar" }).click();
  const dialogo = page.getByRole("dialog");
  const libre = await dialogo.evaluate((d) => {
    const pie = d.querySelector("[data-pie]");
    return d.clientHeight - (pie?.clientHeight ?? 0);
  });
  expect(libre).toBeGreaterThanOrEqual(100);
});

test("EX-18: al pasar por las opciones con las flechas, ninguna queda tapada por el pie", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 480 });
  await abrir(page, TITULO, "ConFormulario");
  await page.getByRole("button", { name: "Reportar" }).click();
  const dialogo = page.getByRole("dialog");
  await dialogo.getByRole("radio").first().focus();
  for (let i = 0; i < 6; i++) {
    const [opcion, pie] = await dialogo.evaluate((d) => [
      document.activeElement?.closest("label")?.getBoundingClientRect().bottom ?? 0,
      d.querySelector("[data-pie]")?.getBoundingClientRect().top ?? 0,
    ]);
    expect(opcion, `la opción ${i + 1}`).toBeLessThanOrEqual(pie ?? 0);
    await page.keyboard.press("ArrowDown");
  }
});
