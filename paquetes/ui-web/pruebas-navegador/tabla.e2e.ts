// La Tabla en un navegador (EX-29): a 375 píxeles la tabla corre de lado, y la
// primera columna y el monto quedan donde están; la fila apagada, la marcada y
// el teclado; y axe sin faltas en claro y en oscuro.
import { expect, test } from "@playwright/test";
import { ANCHOS, abrir, historias, sinFaltasDeAxe } from "./historias.ts";

const TITULO = "Composición/Tabla";

test("EX-29: sus historias cubren los pagos, la fila marcada, las páginas y las filas que se abren", async ({
  page,
}) => {
  const nombres = (await historias(page))
    .filter((e) => e.title === TITULO)
    .map((e) => e.exportName);
  expect(nombres).toEqual(
    expect.arrayContaining(["ConPagos", "ConLaFilaMarcada", "ConPaginas", "QueSeAbren"]),
  );
});

test("EX-29: a 375 píxeles la tabla corre de lado, y la primera columna y el monto no se mueven", async ({
  page,
}) => {
  await page.setViewportSize(ANCHOS[0]);
  await abrir(page, TITULO, "ConPagos");
  const desplazable = page.locator("#storybook-root table").locator("xpath=..");
  const cabe = await desplazable.evaluate((e) => e.scrollWidth > e.clientWidth);
  expect(cabe, "a 375 px no cabe: tiene que correr de lado").toBe(true);

  const primera = page.getByRole("rowheader", { name: "Ropa" });
  const monto = page.getByRole("cell", { name: "S/ 650.00" });
  const antes = { primera: await primera.boundingBox(), monto: await monto.boundingBox() };
  await desplazable.evaluate((e) => e.scrollTo({ left: e.scrollWidth }));
  const despues = { primera: await primera.boundingBox(), monto: await monto.boundingBox() };
  expect(despues.primera?.x).toBeCloseTo(antes.primera?.x ?? -1, 0);
  expect(despues.monto?.x).toBeCloseTo(antes.monto?.x ?? -1, 0);
  // Lo demás sí corrió: el proveedor ya no está donde estaba.
  const proveedor = page.getByRole("cell", { name: "Doña Rosa" });
  await desplazable.evaluate((e) => e.scrollTo({ left: 0 }));
  const x0 = (await proveedor.boundingBox())?.x ?? 0;
  await desplazable.evaluate((e) => e.scrollTo({ left: e.scrollWidth }));
  expect((await proveedor.boundingBox())?.x ?? 0).toBeLessThan(x0);
});

test("EX-29: a 1280 píxeles cabe sin correr de lado", async ({ page }) => {
  await page.setViewportSize(ANCHOS[1]);
  await abrir(page, TITULO, "ConPagos");
  const desplazable = page.locator("#storybook-root table").locator("xpath=..");
  expect(await desplazable.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
});

test("EX-29: la fila anulada se ve apagada y la marcada, pintada", async ({ page }) => {
  await abrir(page, TITULO, "ConLaFilaMarcada");
  const color = (fila: string) =>
    page.getByRole("row", { name: new RegExp(fila) }).evaluate((e) => getComputedStyle(e).color);
  const fondo = (fila: string) =>
    page
      .getByRole("row", { name: new RegExp(fila) })
      .evaluate((e) => getComputedStyle(e).backgroundColor);
  expect(await color("Luz y agua")).not.toBe(await color("Alquiler"));
  expect(await fondo("Ropa")).not.toBe(await fondo("Alquiler"));
});

test("EX-29: con el teclado se llega a cada fila por su primera columna y Enter la abre", async ({
  page,
}) => {
  await abrir(page, TITULO, "QueSeAbren");
  await page.evaluate(() => {
    const w = window as unknown as { abiertas: number };
    w.abiertas = 0;
    document.addEventListener("click", () => {
      w.abiertas += 1;
    });
  });
  const primera = page.getByRole("button", { name: "Ropa" });
  await primera.focus();
  await expect(primera).toBeFocused();
  await page.keyboard.press("Enter");
  expect(await page.evaluate(() => (window as unknown as { abiertas: number }).abiertas)).toBe(1);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Pasajes" })).toBeFocused();
});

test("EX-18: axe no encuentra faltas, en claro y en oscuro, a 375 y a 1280 píxeles", async ({
  page,
}) => {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    for (const modo of ["claro", "oscuro"]) {
      for (const historia of ["ConPagos", "ConLaFilaMarcada", "ConPaginas", "QueSeAbren"]) {
        await abrir(page, TITULO, historia, { modo });
        await sinFaltasDeAxe(page, `${historia}, ${modo}, a ${ancho.width}`);
      }
    }
  }
});
