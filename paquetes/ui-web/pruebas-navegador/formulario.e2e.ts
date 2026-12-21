// El formulario en un navegador (EX-04, EX-18): cuando aparece un error, el
// foco va al primer campo marcado, para que el lector de pantalla lo lea con su
// error. Sin eso, quien no ve la pantalla no se entera de que algo falló.
import { expect, test } from "@playwright/test";
import { abrir } from "./historias.ts";

const TITULO = "Composición/Formulario";

test("RF-TAL-19: el error que llega del servidor se lleva el foco a su campo", async ({ page }) => {
  await abrir(page, TITULO, "ConErrorDelServidor");
  const boton = page.getByRole("button", { name: "Enviar" });
  await boton.click();
  await expect(page.getByText("Ese código no vale.")).toBeVisible();
  await expect(page.getByLabel("Código")).toBeFocused();
});

test("RF-TAL-19: enviar con Enter desde el mismo campo vuelve a anunciar el error", async ({
  page,
}) => {
  await abrir(page, TITULO, "ConErrorDelServidor");
  const campo = page.getByLabel("Código");
  await campo.fill("000000");
  await campo.press("Enter");
  await expect(campo).toBeFocused();
  // Con el foco ya en el campo, pedirlo otra vez no dice nada: tiene que salir y volver.
  const vueltas = campo.evaluate(
    (c) =>
      new Promise<boolean>((listo) => {
        c.addEventListener("focus", () => listo(true), { once: true });
        setTimeout(() => listo(false), 3000);
      }),
  );
  await campo.press("Enter");
  expect(await vueltas).toBe(true);
});

test("RF-TAL-19: al primer campo que falta, también si se repite el mismo error", async ({
  page,
}) => {
  await abrir(page, TITULO, "ConCamposQueFaltan");
  await page.getByLabel("Nombre").fill("Rosa");
  await page.getByRole("button", { name: "Enviar" }).click();
  await expect(page.getByLabel("Correo")).toBeFocused();
  await page.getByRole("button", { name: "Enviar" }).click();
  await expect(page.getByLabel("Correo")).toBeFocused();
});

test("RF-TAL-19: con el botón fuera del formulario, el foco también va al campo", async ({
  page,
}) => {
  await abrir(page, TITULO, "ConElBotonFuera");
  await page.getByRole("button", { name: "Reportar" }).click();
  await expect(page.getByLabel("Motivo")).toBeFocused();
});

test("RF-TAL-19: escribir en otro campo no se lleva el foco al marcado", async ({ page }) => {
  await abrir(page, TITULO, "ConCamposQueFaltan");
  await page.getByRole("button", { name: "Enviar" }).click();
  await expect(page.getByLabel("Nombre")).toBeFocused();
  await page.getByLabel("Correo").fill("rosa@example.com");
  await expect(page.getByLabel("Correo")).toBeFocused();
});
