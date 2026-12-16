// Entrar con el diseño aprobado (R12, solicitud 4, T43; RF-TAL-19, EX-08). A 375 y a 1280 px:
// - la página es la tarjeta centrada de la maqueta, con su título, y entra solo con Google: no pide el
//   celular ni ningún otro dato;
// - si Google devuelve un error, se dice dentro de la tarjeta en palabras del dueño, antes del botón, y
//   el mismo botón deja reintentar. El código del error nunca se muestra.
//
// Nacieron como falla esperada (`test.fail`): la Entrar de entonces era la columna sin tarjeta. T43 les
// quitó la marca.
import { texto } from "@coddvisor/textos";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { revisarReglasVisuales } from "./revisar.ts";

const ANCHOS = [
  { width: 375, height: 812 },
  { width: 1280, height: 800 },
] as const;

/** La tarjeta de Entrar: la región que nombra su título. */
function laTarjeta(page: Page): Locator {
  return page.getByRole("region", { name: texto("talento.entrar.titulo") });
}

/** La tarjeta cabe en la pantalla y, en la computadora, queda en el centro y no la ocupa toda. */
async function revisarQueEstaCentrada(page: Page, tarjeta: Locator, ancho: number): Promise<void> {
  const caja = await tarjeta.boundingBox();
  expect(caja, "la tarjeta se ve").not.toBeNull();
  if (!caja) return;
  expect(caja.x, "no se sale por la izquierda").toBeGreaterThanOrEqual(0);
  expect(caja.x + caja.width, "no se sale por la derecha").toBeLessThanOrEqual(ancho);
  if (ancho < 980) return;
  const izquierda = caja.x;
  const derecha = ancho - (caja.x + caja.width);
  expect(Math.abs(izquierda - derecha), "centrada a lo ancho").toBeLessThanOrEqual(2);
  expect(caja.width, "una tarjeta, no la página entera").toBeLessThan(ancho / 2);
  await expect(page.locator("main")).toBeVisible();
}

for (const tamano of ANCHOS) {
  test.describe(`a ${tamano.width} px`, () => {
    test.use({ viewport: tamano });

    test("RF-TAL-19, EX-08: Entrar es la tarjeta centrada, solo con Google", async ({ page }) => {
      await page.goto("/entrar");
      const tarjeta = laTarjeta(page);
      await expect(tarjeta).toBeVisible();
      await expect(
        tarjeta.getByRole("button", { name: texto("talento.entrar.boton") }),
      ).toBeVisible();
      await expect(page.getByRole("textbox"), "no pide el celular ni otro dato").toHaveCount(0);
      await revisarQueEstaCentrada(page, tarjeta, tamano.width);
      await revisarReglasVisuales(page, `Entrar a ${tamano.width} px`);
    });

    test("RF-TAL-19: el error de Google se dice en la tarjeta, y el mismo botón reintenta", async ({
      page,
    }) => {
      await page.goto("/entrar?error=invalid_code");
      const tarjeta = laTarjeta(page);
      const aviso = tarjeta.getByText(texto("identidad.entrar.errores.google_no_responde"));
      const boton = tarjeta.getByRole("button", { name: texto("talento.entrar.boton") });
      await expect(aviso).toBeVisible();
      await expect(page.getByRole("button", { name: texto("talento.entrar.boton") })).toHaveCount(
        1,
      );
      const delAviso = await aviso.boundingBox();
      const delBoton = await boton.boundingBox();
      expect(delAviso && delBoton && delAviso.y < delBoton.y, "el error va antes del botón").toBe(
        true,
      );
      await expect(page.locator("body")).not.toContainText("invalid_code");
    });
  });
}
