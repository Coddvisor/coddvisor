// La tabla (EX-08, EX-18): a 375 px esconde lo secundario, deja fija la primera columna y la página no se
// desliza de lado, con tres y con siete columnas.
import { expect, test } from "@playwright/test";
import { abrir, sinFaltasDeAxe } from "./historias.ts";

const CASOS = [
  { nombre: "TresColumnas", enElTelefono: 2, enLaComputadora: 3 },
  { nombre: "SieteColumnas", enElTelefono: 4, enLaComputadora: 7 },
] as const;

for (const { nombre, enElTelefono, enLaComputadora } of CASOS) {
  test(`EX-08: ${nombre} a 375 y a 1280 px`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await abrir(page, "Composición/Tabla", nombre);
    await expect(page.getByRole("columnheader")).toHaveCount(enElTelefono);
    await expect(page.getByRole("rowheader")).toHaveCSS("position", "sticky");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      375,
    );
    await sinFaltasDeAxe(page, `${nombre}, a 375`);

    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(page.getByRole("columnheader")).toHaveCount(enLaComputadora);
    await sinFaltasDeAxe(page, `${nombre}, a 1280`);
  });
}

test("EX-18: el menú de una fila se cierra cuando el foco sale de él", async ({ page }) => {
  await abrir(page, "Composición/Tabla", "ConMenu");
  const boton = page.getByRole("button", { name: "Opciones de Ayudante de cocina" });
  await boton.press("Enter");
  await page.keyboard.press("Tab");
  await expect(boton).toHaveAttribute("aria-expanded", "true");
  // Volver al botón no la cierra; salir de él, sí.
  await page.keyboard.press("Shift+Tab");
  await expect(boton).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Shift+Tab");
  await expect(boton).toHaveAttribute("aria-expanded", "false");
});

test("EX-18: sin popover, el menú de una fila no queda recortado por la tabla", async ({
  page,
}) => {
  await page.addInitScript(() => Reflect.deleteProperty(HTMLElement.prototype, "popover"));
  await page.setViewportSize({ width: 360, height: 800 });
  await abrir(page, "Composición/Tabla", "ConMenu");
  await page.getByRole("button", { name: "Opciones de Ayudante de cocina" }).click();
  const enlace = page.getByRole("link", { name: "Ver el aviso" });
  await expect(enlace).toBeVisible();
  const seToca = await enlace.evaluate((e) => {
    const r = e.getBoundingClientRect();
    return e.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
  });
  expect(seToca).toBe(true);
});

test("EX-08, EX-29: en una caja de 960 px es una tabla y en una de 420 px, filas", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await abrir(page, "Composición/Tabla", "FilasEnCajaAncha");
  await expect(page.getByRole("columnheader")).toHaveCount(3);
  const izquierdas = () =>
    page
      .locator("#storybook-root tbody tr > *")
      .evaluateAll((es) => new Set(es.map((e) => Math.round(e.getBoundingClientRect().left))).size);
  expect(await izquierdas(), "cada celda en su columna").toBe(3);
  await sinFaltasDeAxe(page, "Tabla en 960");

  await abrir(page, "Composición/Tabla", "FilasEnCajaAngosta");
  await expect(page.getByRole("columnheader")).toHaveCount(0);
  await expect(page.getByRole("row")).toHaveCount(1);
  expect(await izquierdas(), "una celda debajo de otra").toBe(1);
  await sinFaltasDeAxe(page, "Tabla en 420");
});

test("EX-08, EX-18: en una caja ancha, lo corto no se parte palabra por palabra, y solo el nombre pesa", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await abrir(page, "Composición/Tabla", "FilasConDetalleLargo");
  const renglones = await page.locator("#storybook-root tbody td").evaluateAll((es) =>
    es.map((e) => {
      const r = document.createRange();
      r.selectNodeContents(e);
      return new Set([...r.getClientRects()].map((c) => Math.round(c.top))).size;
    }),
  );
  expect(Math.max(...renglones), `renglones por celda: ${renglones}`).toBeLessThanOrEqual(2);
  const caja = page.getByRole("region", { name: "Quienes postulan" });
  expect(await caja.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
  await expect(page.getByRole("link")).toHaveCSS("font-weight", "500");
  await expect(page.getByText("A las 10:30")).toHaveCSS("font-weight", "400");
});

test("EX-18, EX-29: en filas, cada dato dice el nombre de su columna, y la fila que lleva a algo se ve tocable", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const flecha = page.locator('#storybook-root a svg[data-icono="ir"]');
  const nombre = page.locator("#storybook-root tbody").getByText("Abierta por primera vez");

  await abrir(page, "Composición/Tabla", "FilasEnCajaAncha");
  await expect(flecha).toBeVisible();
  await expect(nombre).toBeHidden();

  await abrir(page, "Composición/Tabla", "FilasEnCajaAngosta");
  await expect(flecha).toBeVisible();
  await expect(nombre).toBeVisible();
  const fila = page.getByRole("row");
  const fondo = () => fila.evaluate((e) => getComputedStyle(e).backgroundColor);
  const antes = await fondo();
  await fila.hover();
  await expect.poll(fondo).not.toBe(antes);
});

test("EX-08, EX-18: dentro de una tarjeta de 280 px entra entera, como tabla y con las respuestas al centro", async ({
  page,
}) => {
  await page.setViewportSize({ width: 312, height: 800 });
  for (const modo of ["claro", "oscuro"]) {
    await abrir(page, "Composición/Tabla", "EnUnaTarjeta", { modo });
    await expect(page.getByRole("columnheader")).toHaveCount(3);
    const caja = page.getByRole("region", { name: "Cada dato y quién lo ve" });
    expect(await caja.evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0);
    const celdas = page.getByRole("row").nth(1).locator("th, td");
    const altos = await celdas.evaluateAll((c) => c.map((e) => e.getBoundingClientRect().top));
    expect(new Set(altos).size, "las tres en un renglón").toBe(1);
    await expect(celdas.nth(1)).toHaveCSS("text-align", "center");
    await sinFaltasDeAxe(page, `En una tarjeta, en ${modo}`);
  }
});

test("EX-08, EX-18: dentro de una tarjeta y con la letra al doble, va en filas, con aire y con el título de cada respuesta", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await abrir(page, "Composición/Tabla", "EnUnaTarjeta");
  const fila = page
    .getByRole("region", { name: "Cada dato y quién lo ve" })
    .getByRole("row")
    .nth(1);
  await expect(fila).toHaveCSS("display", "table-row");
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  await expect(fila).toHaveCSS("display", "flex");
  await expect(fila).toHaveCSS("padding-top", "24px");
  await expect(fila.locator("td > span").first()).toBeVisible();
});
