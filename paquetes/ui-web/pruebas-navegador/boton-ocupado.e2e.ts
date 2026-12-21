// Lo que trabaja no suelta el foco (RF-TAL-19; WCAG 2.4.3): un control apagado
// lo manda al principio de la página, y quien usa teclado o lector de pantalla
// tendría que volver a recorrerla. Tampoco se toca dos veces.
import { expect, test } from "@playwright/test";
import { abrir } from "./historias.ts";

test.beforeEach(async ({ page }) => {
  await abrir(page, "Botones/Boton", "AlTrabajar");
});

test("RF-TAL-19: el botón que trabaja conserva el foco y no envía otra vez", async ({ page }) => {
  const boton = page.getByRole("button", { name: "Publicar" });
  await boton.focus();
  await page.keyboard.press("Enter");
  await expect(boton).toHaveAttribute("aria-busy", "true");
  await expect(boton).toBeFocused();
  await expect(boton).toBeDisabled();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Space");
  await boton.click({ force: true });
  // Con Enter desde un campo tampoco.
  await page.getByLabel("Puesto").press("Enter");
  await expect(page.getByText("Envíos: 1.")).toBeVisible();
});

test("RF-TAL-19: la casilla que trabaja conserva el foco y no cambia otra vez", async ({
  page,
}) => {
  const casilla = page.getByRole("checkbox", { name: "Silenciar" });
  await casilla.focus();
  await page.keyboard.press("Space");
  await expect(casilla).toHaveAttribute("aria-busy", "true");
  await expect(casilla).toBeFocused();
  // Se ve que trabaja (EX-20): el reloj en su fila y el cursor de espera.
  await expect(page.locator('label:has([aria-busy="true"]) [data-icono="espera"]')).toBeVisible();
  await expect(casilla).toHaveCSS("cursor", "progress");
  await page.keyboard.press("Space");
  await casilla.click({ force: true });
  await expect(casilla).not.toBeChecked();
  await expect(page.getByText("Marcas: 1.")).toBeVisible();
});
