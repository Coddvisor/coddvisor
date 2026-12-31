// El apartado, el campo del RUC y el párrafo con su ícono, en un navegador (EX-08, EX-18, R36): sin faltas de
// axe en claro ni en oscuro, a 375 y a 1280 px. El campo del RUC mide 240 px y no se sale con la letra grande;
// el ícono de un párrafo queda a la altura de su primer renglón.
import { expect, type Locator, test } from "@playwright/test";
import { ANCHOS, abrir, sinFaltasDeAxe } from "./historias.ts";

const TITULO = "Composición/Pila y formulario";

async function cajaDe(l: Locator) {
  const caja = await l.boundingBox();
  if (!caja) throw new Error("no está a la vista");
  return caja;
}

test("EX-18: sin faltas de axe, en claro y en oscuro, a 375 y a 1280", async ({ page }) => {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    for (const nombre of ["GruposDeUnFormulario", "UnaFichaPorPartes", "ParrafosConIcono"])
      for (const modo of ["claro", "oscuro"]) {
        await abrir(page, TITULO, nombre, { modo });
        await sinFaltasDeAxe(page, `${nombre}, en ${modo}, a ${ancho.width}`);
      }
  }
});

test("EX-08, RF-TAL-02: el campo del RUC mide 240 px y, con la letra al doble, nunca más que su lugar", async ({
  page,
}) => {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    await abrir(page, TITULO, "GruposDeUnFormulario");
    const ruc = page.getByRole("textbox", { name: "RUC" });
    expect((await cajaDe(ruc)).width).toBe(240);
    const otro = page.getByRole("textbox", { name: "Nombre de su negocio" });
    expect((await cajaDe(otro)).width).toBeGreaterThan(240);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    expect((await cajaDe(ruc)).width).toBe(Math.min(480, (await cajaDe(otro)).width));
  }
});

test("EX-18: el ícono de un párrafo queda a la altura de su primer renglón, y el texto no se mete debajo", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await abrir(page, TITULO, "ParrafosConIcono");
  const largo = page.getByText("La dirección exacta solo la ve");
  const icono = page.locator("[data-icono='candado']");
  const delIcono = await cajaDe(icono);
  const delTexto = await cajaDe(largo);
  const renglon = await largo.evaluate((e) => Number.parseFloat(getComputedStyle(e).lineHeight));
  expect(delTexto.height).toBeGreaterThan(renglon * 1.5);
  expect(delIcono.y).toBeCloseTo(delTexto.y, 0);
  expect(delIcono.height).toBeCloseTo(renglon, 0);
  expect(delTexto.x).toBeGreaterThanOrEqual(delIcono.x + delIcono.width);
  const ancho = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho).toBeLessThanOrEqual(320);
});

test("EX-08, EX-18: con su título en rótulo, sigue siendo una región con ese nombre, y sin faltas de axe", async ({
  page,
}) => {
  for (const modo of ["claro", "oscuro"]) {
    await abrir(page, "Composición/Pila y formulario", "UnaMuestraConSuRotulo", { modo });
    const bloque = page.getByRole("region", {
      name: "Uno de sus avisos, en la lista",
      exact: true,
    });
    const letra = (l: Locator) =>
      l.evaluate((e) => Number.parseFloat(getComputedStyle(e).fontSize));
    const rotulo = bloque.getByRole("heading", { level: 2 }).first();
    expect(await letra(rotulo)).toBeLessThan(await letra(bloque.getByText("Ayudante de cocina")));
    await expect(bloque).toHaveCSS("border-top-width", "0px");
    await sinFaltasDeAxe(page, `Una muestra con su rótulo, en ${modo}`);
  }
});
