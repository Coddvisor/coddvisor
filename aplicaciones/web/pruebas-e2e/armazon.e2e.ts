// El armazón de la web: arma, abre y muestra una página en palabras, con su letra.
import { expect, test } from "@playwright/test";

test("RNF-POR-01: la web abre en el navegador y muestra la entrada, con la letra Outfit", async ({
  page,
}) => {
  const fallas: string[] = [];
  page.on("pageerror", (e) => fallas.push(String(e)));
  await page.goto("/entrar");
  const titulo = page.getByRole("heading", { level: 1 });
  await expect(titulo).toHaveText("Entre a su negocio");
  await expect(page.locator("html")).toHaveAttribute("lang", "es-PE");
  // La letra llegó de verdad: con solo su nombre, el navegador pone otra sin avisar.
  await page.evaluate(() => document.fonts.ready);
  const letras = await page.evaluate(() =>
    [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family.replace(/"/g, "")),
  );
  expect(letras).toContain("Outfit");
  expect(await titulo.evaluate((n) => getComputedStyle(n).fontFamily)).toMatch(/^"?Outfit/);
  expect(fallas).toEqual([]);
});

test("RNF-POR-02: la página cabe en la pantalla, sin moverse de lado", async ({ page }) => {
  await page.goto("/entrar");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const sobra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(sobra).toBe(0);
});

test("EX-04: una dirección que no existe lo dice en palabras y lleva al inicio, que sin sesión es la entrada", async ({
  page,
}) => {
  await page.goto("/no-existe");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Esta página no existe");
  await page.getByRole("link", { name: "Ir al inicio" }).click();
  await expect(page).toHaveURL(/\/entrar$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Entre a su negocio");
});
