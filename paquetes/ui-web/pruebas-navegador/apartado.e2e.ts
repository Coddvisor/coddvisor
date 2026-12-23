// El apartado, el campo del RUC y el párrafo con su ícono, en un navegador (EX-08, EX-10, EX-18, R36): sin
// faltas de axe en claro ni en oscuro, a 375 y a 1280 px. Lo que se hace con un apartado va a su lado en la
// computadora y debajo, a todo el ancho, en el teléfono; el campo del RUC mide 240 px y no se sale con la letra
// grande; el ícono de un párrafo queda a la altura de su primer renglón.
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
    for (const nombre of [
      "UnApartadoConSuAccion",
      "UnApartadoAparte",
      "GruposDeUnFormulario",
      "ParrafosConIcono",
    ])
      for (const modo of ["claro", "oscuro"]) {
        await abrir(page, TITULO, nombre, { modo });
        await sinFaltasDeAxe(page, `${nombre}, en ${modo}, a ${ancho.width}`);
      }
  }
});

test("EX-08, EX-10: el botón de un apartado va a su lado en la computadora y debajo, a todo el ancho, en el teléfono", async ({
  page,
}) => {
  await abrir(page, TITULO, "UnApartadoConSuAccion");
  const region = page.getByRole("region", { name: "Olvidar mis datos" });
  const texto = region.getByText("Borramos su perfil");
  const boton = region.getByRole("button");
  const enTelefono = await cajaDe(boton);
  expect(enTelefono.width).toBeCloseTo((await cajaDe(region)).width, 0);
  expect(enTelefono.y).toBeGreaterThan((await cajaDe(texto)).y);

  await page.setViewportSize({ width: 1280, height: 800 });
  const caja = await cajaDe(boton);
  const delTexto = await cajaDe(texto);
  expect(caja.x).toBeGreaterThanOrEqual(delTexto.x + delTexto.width);
  expect(caja.width).toBeLessThan(260);
});

test("EX-08, RF-TAL-16: lo que va aparte lleva encima mucho más aire que un bloque cualquiera", async ({
  page,
}) => {
  for (const [ancho, aire] of [
    [375, 32],
    [1280, 48],
  ] as const) {
    await page.setViewportSize({ width: ancho, height: 800 });
    await abrir(page, TITULO, "UnaPila");
    const [uno, dos] = await page.getByRole("region").all();
    if (!uno || !dos) throw new Error("no hay dos bloques");
    const entreBloques = (await cajaDe(dos)).y - (await cajaDe(uno)).y - (await cajaDe(uno)).height;
    await abrir(page, TITULO, "UnApartadoAparte");
    const antes = await cajaDe(page.getByRole("region", { name: "Cómo se ve" }));
    const aparte = await cajaDe(page.getByRole("region", { name: "Olvidar mis datos" }));
    expect(aparte.y - antes.y - antes.height, `a ${ancho}`).toBeCloseTo(entreBloques + aire, 0);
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
