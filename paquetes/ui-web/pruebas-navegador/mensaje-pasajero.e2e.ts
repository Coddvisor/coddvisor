// El mensaje pasajero en un navegador (EX-08, EX-11, EX-18): se anuncia como estado, se va solo, no se va
// mientras la persona lo está usando (el foco en «Deshacer» o el puntero encima), «Deshacer» hace lo suyo
// y cierra el mensaje, Escape lo cierra, y a 375 y 1280 px cabe, lo que se toca mide 48 y axe no encuentra
// faltas. El reloj es el de la prueba: no se espera de verdad.
import { expect, type Page, test } from "@playwright/test";
import { ANCHOS, abrir, esperarQueSeAquiete, sinFaltasDeAxe } from "./historias.ts";

const TITULO = "Composición/Mensaje pasajero";
const region = (page: Page) => page.getByRole("status");

test.beforeEach(async ({ page }) => {
  await page.clock.install();
  await abrir(page, TITULO, "EnSuRegion");
});

test("EX-11: se anuncia como estado, queda a la vista y se va solo", async ({ page }) => {
  await expect(region(page)).toHaveAttribute("aria-live", "polite");
  await expect(region(page)).toBeEmpty();
  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(region(page)).toContainText("Su aviso ya está publicado.");
  await page.clock.fastForward(4000);
  await expect(region(page)).toContainText("Su aviso ya está publicado.");
  await page.clock.fastForward(1000);
  await expect(region(page)).toBeEmpty();
});

test("EX-11: uno a la vez: el nuevo reemplaza al viejo", async ({ page }) => {
  await page.getByRole("button", { name: "Publicar" }).click();
  await page.getByRole("button", { name: "Renovar" }).click();
  await expect(region(page)).toContainText("Renovado por 30 días más.");
  await expect(region(page)).not.toContainText("Su aviso ya está publicado.");
});

test("EX-18: no se va mientras tiene el foco, y corre entero cuando lo suelta", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Renovar" }).click();
  const deshacer = region(page).getByRole("button", { name: "Deshacer" });
  await deshacer.focus();
  await page.clock.fastForward(20000);
  await expect(deshacer).toBeVisible();
  await expect(deshacer).toBeFocused();
  // Suelta el foco: el tiempo corre de nuevo, entero.
  await page.getByRole("button", { name: "Publicar" }).focus();
  await page.clock.fastForward(6000);
  await expect(deshacer).toBeVisible();
  await page.clock.fastForward(1500);
  await expect(region(page)).toBeEmpty();
});

test("EX-18: no se va mientras el puntero está encima", async ({ page }) => {
  await page.getByRole("button", { name: "Renovar" }).click();
  await region(page).getByRole("button", { name: "Deshacer" }).hover();
  await page.clock.fastForward(20000);
  await expect(region(page)).toContainText("Renovado por 30 días más.");
  await page.mouse.move(5, 5);
  await page.clock.fastForward(7000);
  await expect(region(page)).toBeEmpty();
});

test("EX-11: «Deshacer» hace lo suyo y cierra el mensaje; sin él, no hay botón", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(region(page).getByRole("button")).toHaveCount(0);
  await page.getByRole("button", { name: "Renovar" }).click();
  await region(page).getByRole("button", { name: "Deshacer" }).click();
  await expect(page.getByText("Se deshizo.")).toBeVisible();
  await expect(region(page)).toBeEmpty();
});

test("EX-18: Escape lo cierra aunque tenga el foco", async ({ page }) => {
  await page.getByRole("button", { name: "Renovar" }).click();
  await region(page).getByRole("button", { name: "Deshacer" }).focus();
  await page.keyboard.press("Escape");
  await expect(region(page)).toBeEmpty();
});

for (const ancho of ANCHOS) {
  test(`EX-18: a ${ancho.width} px cabe, lo que se toca mide 48 y axe no encuentra faltas`, async ({
    page,
  }) => {
    await page.setViewportSize(ancho);
    await page.getByRole("button", { name: "Renovar" }).click();
    const deshacer = region(page).getByRole("button", { name: "Deshacer" });
    await expect(deshacer).toBeVisible();
    // El mensaje entra deslizándose: se mide cuando ya llegó.
    await esperarQueSeAquiete(page);
    const caja = await region(page).locator("div").first().boundingBox();
    const boton = await deshacer.boundingBox();
    if (!caja || !boton) throw new Error("El mensaje no tiene caja: no se pintó");
    expect(caja.x).toBeGreaterThanOrEqual(0);
    expect(caja.x + caja.width).toBeLessThanOrEqual(ancho.width);
    expect(boton.height).toBeGreaterThanOrEqual(48);
    await sinFaltasDeAxe(page, `mensaje pasajero a ${ancho.width}`);
  });
}
