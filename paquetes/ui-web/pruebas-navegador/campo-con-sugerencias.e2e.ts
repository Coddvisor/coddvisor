// El campo que sugiere, en un navegador (RF-TAL-48, EX-10, EX-18): se usa con el dedo, con
// el teclado y con un lector de pantalla; elegir no envía el formulario, y lo escrito que
// no está en la lista también vale. A 375 y a 1280, en claro y en oscuro, sin faltas de axe.
import { expect, test } from "@playwright/test";
import { ANCHOS, abrir, sinFaltasDeAxe } from "./historias.ts";

const TITULO = "Campos/Campo con sugerencias";

for (const ancho of ANCHOS)
  for (const modo of ["claro", "oscuro"])
    test(`EX-18: sin faltas de axe, cerrado y abierto, en ${modo}, a ${ancho.width}`, async ({
      page,
    }) => {
      await page.setViewportSize(ancho);
      await abrir(page, TITULO, "ConError", { modo });
      await sinFaltasDeAxe(page, `cerrado, en ${modo}, a ${ancho.width}`);
      await page.getByRole("combobox").fill("caj");
      await page.getByRole("combobox").press("ArrowDown");
      await expect(page.getByRole("option")).toHaveCount(7);
      await sinFaltasDeAxe(page, `abierto, en ${modo}, a ${ancho.width}`);
    });

test("RF-TAL-48: con el teclado se baja, se elige con Enter y el formulario no se envía", async ({
  page,
}) => {
  await abrir(page, TITULO, "AlEscribir");
  const campo = page.getByRole("combobox", { name: "¿Qué puesto busca?" });
  await campo.fill("caj");
  await expect(campo).toHaveAttribute("aria-expanded", "true");
  await campo.press("ArrowDown");
  const primera = page.getByRole("option", { name: "Cajero", exact: true });
  await expect(primera).toHaveAttribute("aria-selected", "true");
  await expect(campo).toHaveAttribute(
    "aria-activedescendant",
    (await primera.getAttribute("id")) ?? "",
  );
  // Hacia arriba desde la primera va a la última, que está fuera de la caja: se tiene que ver.
  await campo.press("ArrowUp");
  await expect(page.getByRole("option", { name: "Cajetero" })).toBeInViewport();
  await campo.press("ArrowDown");
  await campo.press("Enter");
  await expect(campo).toHaveValue("Cajero");
  await expect(campo).toBeFocused();
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await expect(page.getByText("Enviado 0 veces")).toBeVisible();
  // Sin ninguna marcada, Enter hace lo del formulario.
  await campo.press("Enter");
  await expect(page.getByText("Enviado 1 veces")).toBeVisible();
});

test("RF-TAL-48: Escape cierra la lista y deja lo escrito; salir del campo también", async ({
  page,
}) => {
  await abrir(page, TITULO, "AlEscribir");
  const campo = page.getByRole("combobox");
  await campo.fill("caj");
  await campo.press("Escape");
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await expect(campo).toHaveValue("caj");
  await campo.press("ArrowDown");
  await expect(page.getByRole("listbox")).toBeVisible();
  await campo.press("Tab");
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await expect(page.getByLabel("Lo que sigue")).toBeFocused();
});

test("RF-TAL-48: cuántas hay se anuncia, y si no hay ninguna se lee qué hacer", async ({
  page,
}) => {
  await abrir(page, TITULO, "AlEscribir");
  await page.getByRole("combobox").fill("caj");
  await expect(page.getByRole("status")).toHaveText("7 puestos");
  await page.getByRole("combobox").fill("astronauta");
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await expect(page.getByRole("status")).toHaveText(/No está en la lista/);
  expect((await page.getByRole("status").boundingBox())?.height).toBeGreaterThan(10);
  // Al salir del campo no se va: si no, el botón que se toca se movería justo en ese momento.
  await page.getByRole("button", { name: "Siguiente" }).click();
  await expect(page.getByRole("status")).toHaveText(/No está en la lista/);
  await expect(page.getByText("Enviado 1 veces")).toBeVisible();
});

test.describe("con el dedo", () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true });
  test("EX-18: cada opción mide 48 px o más, y tocarla la elige", async ({ page }) => {
    await abrir(page, TITULO, "AlEscribir");
    await page.getByRole("combobox").fill("caj");
    for (const opcion of await page.getByRole("option").all())
      expect((await opcion.boundingBox())?.height).toBeGreaterThanOrEqual(48);
    await page.getByRole("option", { name: "Cajero de banco" }).tap();
    await expect(page.getByRole("combobox")).toHaveValue("Cajero de banco");
    await expect(page.getByRole("combobox")).toBeFocused();
    await expect(page.getByRole("listbox")).toHaveCount(0);
  });
});
