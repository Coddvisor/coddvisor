// El menú en un navegador (EX-08, EX-18): se abre con el botón y se maneja con el teclado, como el
// patrón de divulgación: Tab entra a la lista, Escape la cierra y devuelve el foco al botón. Elegir algo
// o tocar fuera también lo cierra. Sin el atributo popover (un navegador anterior a 2023), el menú se
// abre dentro de la página y se cierra igual.
import { expect, type Page, test } from "@playwright/test";
import { ANCHOS, abrir, sinFaltasDeAxe } from "./historias.ts";

const TITULO = "Composición/Menú";

const boton = (page: Page, nombre = "Su cuenta") =>
  page.getByRole("button", { name: nombre, exact: true });
const lista = async (page: Page) =>
  page.locator(`[id="${await boton(page).getAttribute("aria-controls")}"]`);

/** Un navegador que no conoce el atributo popover. */
async function sinPopover(page: Page) {
  await page.addInitScript(() => {
    for (const nombre of ["popover", "showPopover", "hidePopover", "togglePopover"])
      delete (HTMLElement.prototype as unknown as Record<string, unknown>)[nombre];
  });
}

for (const caso of ["con popover", "sin popover"] as const) {
  test.describe(caso, () => {
    test.beforeEach(async ({ page }) => {
      if (caso === "sin popover") await sinPopover(page);
    });

    test("EX-18: con el teclado: Enter lo abre, Tab entra a la lista y Escape devuelve el foco", async ({
      page,
    }) => {
      await abrir(page, TITULO, "DeLaCuenta");
      const b = boton(page);
      await expect(b).toHaveAttribute("aria-expanded", "false");
      await expect(await lista(page)).toBeHidden();
      await b.focus();
      await page.keyboard.press("Enter");
      await expect(b).toHaveAttribute("aria-expanded", "true");
      await expect(await lista(page)).toBeVisible();
      await page.keyboard.press("Tab");
      await expect(page.getByRole("link", { name: "Mi perfil" })).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(page.getByRole("link", { name: "Mi cuenta" })).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(b).toHaveAttribute("aria-expanded", "false");
      await expect(await lista(page)).toBeHidden();
      await expect(b).toBeFocused();
      // Escape también lo cierra con el foco en el botón.
      await page.keyboard.press("Enter");
      await expect(b).toHaveAttribute("aria-expanded", "true");
      await page.keyboard.press("Escape");
      await expect(b).toHaveAttribute("aria-expanded", "false");
      await expect(b).toBeFocused();
    });

    test("EX-18: elegir algo o tocar fuera lo cierra, y el botón lo abre y lo cierra", async ({
      page,
    }) => {
      await abrir(page, TITULO, "DeLaCuenta");
      const b = boton(page);
      await b.click();
      await expect(await lista(page)).toBeVisible();
      await b.click();
      await expect(b).toHaveAttribute("aria-expanded", "false");
      await expect(await lista(page)).toBeHidden();

      await b.click();
      await page.getByRole("button", { name: "Salir" }).click();
      await expect(b).toHaveAttribute("aria-expanded", "false");
      await expect(page.getByText("Eligió: Salir")).toBeVisible();

      await b.click();
      await expect(await lista(page)).toBeVisible();
      await page.mouse.click(5, 300);
      await expect(b).toHaveAttribute("aria-expanded", "false");
      await expect(await lista(page)).toBeHidden();
    });

    test("EX-18: abierto, cabe en la pantalla, lo que se toca mide 48 y axe no encuentra faltas", async ({
      page,
    }) => {
      for (const ancho of ANCHOS) {
        await page.setViewportSize(ancho);
        for (const modo of ["claro", "oscuro"]) {
          await abrir(page, TITULO, "DeLaCuenta", { modo });
          await boton(page).click();
          // Se mide quieto: mientras entra, corre medio píxel.
          await page.waitForFunction(() =>
            document.getAnimations().every((a) => a.playState !== "running"),
          );
          const caja = await (await lista(page)).boundingBox();
          expect(caja, `a ${ancho.width}, en ${modo}`).not.toBeNull();
          expect(caja?.x ?? -1, `a ${ancho.width}`).toBeGreaterThanOrEqual(0);
          expect((caja?.x ?? 0) + (caja?.width ?? 0), `a ${ancho.width}`).toBeLessThanOrEqual(
            ancho.width,
          );
          const bajos = await (await lista(page))
            .locator("a, button")
            .evaluateAll((es) =>
              es
                .map((e) => ({ texto: e.textContent, alto: e.getBoundingClientRect().height }))
                .filter((e) => e.alto < 48),
            );
          expect(bajos, `a ${ancho.width}`).toEqual([]);
          await sinFaltasDeAxe(page, `abierto, a ${ancho.width}, en ${modo}`);
        }
      }
    });
  });
}

test("EX-08: con popover, el menú va encima de la página; sin popover, dentro de ella", async ({
  page,
  browser,
}) => {
  await abrir(page, TITULO, "DeLaCuenta");
  await boton(page).click();
  expect(await (await lista(page)).evaluate((e) => e.matches(":popover-open"))).toBe(true);

  const otra = await browser.newPage({ viewport: { width: 375, height: 812 } });
  await sinPopover(otra);
  await abrir(otra, TITULO, "DeLaCuenta");
  await boton(otra).click();
  const panel = await lista(otra);
  await expect(panel).toBeVisible();
  expect(await panel.evaluate((e) => e.hasAttribute("popover"))).toBe(false);
  expect(await panel.evaluate((e) => getComputedStyle(e).position)).toBe("absolute");
  await otra.close();
});

test("EX-18: abajo de la pantalla, el menú se abre hacia arriba", async ({ page }) => {
  await abrir(page, TITULO, "DesdeAbajo");
  const b = boton(page, "Cuenta");
  await b.click();
  const caja = await page.locator(`[id="${await b.getAttribute("aria-controls")}"]`).boundingBox();
  const deBoton = await b.boundingBox();
  expect((caja?.y ?? 0) + (caja?.height ?? 0)).toBeLessThanOrEqual(deBoton?.y ?? 0);
});
