// Entrar y «Para negocios» (R12, T43 y T44): una tarjeta centrada, solo con Google, con el error dicho en
// palabras del dueño y el mismo botón para reintentar (RF-TAL-19, EX-08). «Para negocios» dice lo que antes
// decía la portada al negocio, y la lista de avisos ya no lo repite al final.
import { texto } from "@coddvisor/textos";
import { expect, type Page, test } from "@playwright/test";

/** La tarjeta: lo que envuelve al título de la página. */
const laTarjeta = (page: Page) => page.getByRole("heading", { level: 1 }).locator("xpath=..");

/** El centro de la tarjeta, frente al centro de la página. */
async function centrada(page: Page) {
  const caja = await laTarjeta(page).boundingBox();
  const ancho = page.viewportSize()?.width ?? 0;
  expect(caja).not.toBeNull();
  if (!caja) return;
  expect(Math.abs(caja.x + caja.width / 2 - ancho / 2)).toBeLessThanOrEqual(1);
  expect(caja.width).toBeLessThanOrEqual(520);
}

for (const [ruta, titulo] of [
  ["/entrar", "talento.entrar.titulo"],
  ["/para-negocios", "talento.menu.para_negocios"],
] as const) {
  test(`EX-08: ${ruta} es una tarjeta centrada, con un solo botón para entrar`, async ({
    page,
  }) => {
    for (const ancho of [375, 1280]) {
      await page.setViewportSize({ width: ancho, height: 812 });
      await page.goto(ruta);
      const tarjeta = laTarjeta(page);
      await expect(tarjeta.getByRole("heading", { level: 1 })).toHaveText(texto(titulo));
      await expect(
        tarjeta.getByRole("button", { name: texto("talento.entrar.boton") }),
      ).toBeVisible();
      await centrada(page);
    }
  });
}

test("RF-TAL-19: la portada ya no le habla al negocio al final de la lista; lo dice «Para negocios»", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(
    page.getByRole("main").getByText(texto("talento.para_negocios.subtitulo")),
  ).toHaveCount(0);
  await page.goto("/para-negocios");
  await expect(page.getByRole("main")).toContainText(texto("talento.para_negocios.subtitulo"));
  await expect(page.getByRole("main")).toContainText(texto("talento.para_negocios.texto"));
});
