// EX-10 y EX-18: la espera de un botón se lee, conserva el foco y no se anuncia cada segundo; y la línea
// entre dos caminos.
import { expect, test } from "@playwright/test";
import { abrir, sinFaltasDeAxe } from "./historias.ts";

test("EX-18: la espera se lee, no se toca, no se anuncia cada segundo y termina en el botón", async ({
  page,
}) => {
  await abrir(page, "Botones/Boton", "ConEspera");
  const boton = page.getByRole("button");
  await expect(boton).toHaveText(/Puede pedir otro en 0:0[123]/);
  await expect(boton).toHaveAttribute("aria-disabled", "true");
  await boton.focus();
  await page.keyboard.press("Enter");
  await boton.click({ force: true });
  await expect(page.getByText("Toques: 0.")).toBeVisible();
  // Nada de lo que lo contiene es una región viva.
  expect(
    await boton.evaluate((b) => b.closest("[aria-live], [role=status], [role=alert]")),
  ).toBeNull();
  await sinFaltasDeAxe(page, "en espera");
  await expect(boton).toHaveText("Enviarme otro código", { timeout: 5_000 });
  await expect(boton).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Toques: 1.")).toBeVisible();
});

test("EX-10: la línea entre dos caminos dice su palabra, en claro y en oscuro, a 320 px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const modo of ["claro", "oscuro"]) {
    await abrir(page, "Composicion/Separador", "Normal", { modo });
    await expect(page.getByText("o con su correo")).toBeVisible();
    await sinFaltasDeAxe(page, modo);
  }
});
