// El marco de cada página en un navegador (RF-TAL-19, EX-17, EX-18): la cabecera y el pie son oscuros
// en los dos modos; la firma dice «Coddvisor Talento» en texto en el teléfono y lleva el logotipo y el
// producto desde la tableta; nada se sale a 320 px; lo que se toca mide 48; y axe no encuentra faltas,
// en claro ni en oscuro, a 375 ni a 1280.
import { expect, type Page, test } from "@playwright/test";
import { ANCHOS, abrir, sinFaltasDeAxe } from "./historias.ts";

const TITULO = "Marco/Marco";

/** Lo que se toca y mide menos de 48 de alto; lo oculto hasta el foco mide 1 px y no cuenta. */
const bajos = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("#storybook-root a, #storybook-root button")]
      .map((e) => ({ texto: e.textContent?.trim(), caja: e.getBoundingClientRect() }))
      .filter((e) => e.caja.width > 1 && e.caja.height > 1 && e.caja.height < 48)
      .map((e) => `${e.texto}: ${e.caja.height}`),
  );

test("RF-TAL-19: sin faltas de axe, en claro y en oscuro, a 375 y a 1280, y lo que se toca mide 48", async ({
  page,
}) => {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    for (const modo of ["claro", "oscuro"]) {
      await abrir(page, TITULO, "ConContenido", { modo });
      await sinFaltasDeAxe(page, `en ${modo}, a ${ancho.width}`);
      expect(await bajos(page), `en ${modo}, a ${ancho.width}`).toEqual([]);
    }
  }
});

test("EX-17: la cabecera y el pie son oscuros también en el modo claro, y la franja mide su línea", async ({
  page,
}) => {
  await abrir(page, TITULO, "ConContenido", { modo: "claro" });
  const fondo = (selector: string) =>
    page.locator(selector).evaluate((e) => getComputedStyle(e).backgroundColor);
  const pagina = await page.evaluate(
    () => getComputedStyle(document.documentElement).backgroundColor,
  );
  expect(await fondo("header")).not.toBe(pagina);
  expect(await fondo("footer")).toBe(await fondo("header"));
  const franja = page.locator("header > [aria-hidden='true']");
  expect((await franja.boundingBox())?.height).toBe(4);
  await expect(franja.locator("span")).toHaveCount(7);
});

test("RF-TAL-19: la firma dice «Coddvisor Talento» en texto en el teléfono, y el logotipo y «Talento» en la computadora", async ({
  page,
}) => {
  await abrir(page, TITULO, "ConContenido");
  const firma = page.getByRole("link", { name: "Coddvisor Talento", exact: true });
  await expect(firma).toBeVisible();
  await expect(firma.getByText("Coddvisor Talento", { exact: true })).toBeVisible();
  await expect(firma.getByText("Talento", { exact: true })).toBeHidden();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(firma.getByText("Coddvisor Talento", { exact: true })).toBeHidden();
  await expect(firma.getByText("Talento", { exact: true })).toBeVisible();
  await expect(firma.locator("img").first()).toBeVisible();
});

test("RF-TAL-19: la línea privada va arriba de la firma, en la cabecera", async ({ page }) => {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    await abrir(page, TITULO, "ConContenido");
    const banner = page.getByRole("banner");
    const linea = await banner.getByText("Servicio privado de Coddvisor.").boundingBox();
    const firma = await banner.getByRole("link", { name: "Coddvisor Talento" }).boundingBox();
    expect((linea?.y ?? 0) + (linea?.height ?? 0), `a ${ancho.width}`).toBeLessThanOrEqual(
      firma?.y ?? 0,
    );
  }
});

test("EX-18: a 320 px nada se sale de la pantalla", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await abrir(page, TITULO, "ConContenido");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
