// Las piezas de un aviso en un navegador (EX-08, EX-10, EX-18): la barra de acción, los bloques con ícono y
// la cifra grande, sin faltas de axe en claro ni en oscuro, a 375 y a 1280 px. La barra queda fija abajo al bajar por la página; en el teléfono la
// nota se esconde y el botón va a todo el ancho, y en la computadora la nota va al lado. El ícono de un
// bloque va a la izquierda de su título, en su columna.
import { expect, test } from "@playwright/test";
import { ANCHOS, abrir, sinFaltasDeAxe } from "./historias.ts";

const BARRA = "Composición/Barra de acción";
const PILA = "Composición/Pila y formulario";
const CIFRA = "Texto/Cifra";

test("EX-18: sin faltas de axe, en claro y en oscuro, a 375 y a 1280", async ({ page }) => {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    for (const [titulo, nombre] of [
      [BARRA, "EnLaPagina"],
      [BARRA, "EnElPanel"],
      [PILA, "BloquesConIcono"],
      [PILA, "PorPasos"],
      [CIFRA, "ConUnidad"],
      [CIFRA, "MontoLargo"],
      [CIFRA, "EnPartes"],
      [CIFRA, "NueveCifras"],
    ] as const)
      for (const modo of ["claro", "oscuro"]) {
        await abrir(page, titulo, nombre, { modo });
        await sinFaltasDeAxe(page, `${nombre}, en ${modo}, a ${ancho.width}`);
      }
  }
});

test("EX-08: la barra queda fija abajo al bajar, con el botón a todo el ancho en el teléfono", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await abrir(page, BARRA, "EnLaPagina");
  const boton = page.getByRole("button", { name: "Quiero postular" });
  const barra = page.locator("[data-barra-de-accion]");
  await expect(barra).toHaveCSS("position", "sticky");
  // Antes de bajar, el botón ya se ve: la barra se pega al borde de abajo.
  await expect(boton).toBeInViewport();
  await page.mouse.wheel(0, 400);
  await expect(boton).toBeInViewport();
  await expect(page.getByText("Postular no le cuesta nada.")).toBeHidden();
  const caja = await barra.boundingBox();
  const delBoton = await boton.boundingBox();
  expect(delBoton?.width ?? 0).toBeGreaterThan((caja?.width ?? 0) - 64);
  expect(delBoton?.height ?? 0).toBeGreaterThanOrEqual(48);

  await page.setViewportSize({ width: 1280, height: 700 });
  await expect(page.getByText("Postular no le cuesta nada.")).toBeVisible();
  const nota = await page.getByText("Postular no le cuesta nada.").boundingBox();
  const boton2 = await boton.boundingBox();
  expect(boton2?.x ?? 0).toBeGreaterThan((nota?.x ?? 0) + (nota?.width ?? 0));
});

test("EX-08: el ícono de un bloque va a la izquierda de su título", async ({ page }) => {
  await abrir(page, PILA, "BloquesConIcono");
  const bloque = page.getByRole("region", { name: "Lo que hará" });
  const icono = await bloque.locator("svg[data-icono]").boundingBox();
  const titulo = await bloque.getByRole("heading", { name: "Lo que hará" }).boundingBox();
  expect((icono?.x ?? 0) + (icono?.width ?? 0)).toBeLessThanOrEqual(titulo?.x ?? 0);
});

test("EX-08, EX-18: la cifra es más grande que el texto corrido, y un monto largo no se sale a 375", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await abrir(page, CIFRA, "MontoLargo");
  const numero = page.getByText("S/ 1,234,567,890.00");
  const tamano = await numero.evaluate((e) => Number.parseFloat(getComputedStyle(e).fontSize));
  expect(tamano).toBeGreaterThan(16);
  const caja = await numero.boundingBox();
  expect((caja?.x ?? 0) + (caja?.width ?? 0)).toBeLessThanOrEqual(375);
});

test("EX-08: en partes, la cifra manda: es más grande que la moneda y los decimales", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await abrir(page, CIFRA, "EnPartes");
  const letra = (e: Element) => Number.parseFloat(getComputedStyle(e).fontSize);
  const numeros = page.getByText("S/ 1,300.00", { exact: true });
  // Los tres tamaños, de la chica a la grande.
  await expect(numeros).toHaveCount(3);
  const tamanos: number[] = [];
  for (const n of await numeros.all()) tamanos.push(await n.evaluate(letra));
  expect(tamanos).toEqual([...tamanos].sort((a, b) => a - b));
  expect(new Set(tamanos).size).toBe(3);
  // La moneda, su espacio y los decimales, en los tres.
  const chicos = await numeros.locator("span").evaluateAll((es) => es.map((e) => e.textContent));
  expect(chicos).toHaveLength(9);
  for (const chico of await numeros.locator("span").all())
    expect(await chico.evaluate(letra)).toBeLessThan(tamanos[0] ?? 0);
});

test("EX-08, EX-18: un monto de nueve cifras no se sale a 320 px, en sus tres tamaños", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await abrir(page, CIFRA, "NueveCifras");
  const numeros = page.getByText("S/ 123,456,789.00", { exact: true });
  await expect(numeros).toHaveCount(3);
  // El número es una sola caja aunque baje de renglón (va en un flex): los renglones se cuentan por su alto.
  const renglones = (e: Element) =>
    Math.round(
      e.getBoundingClientRect().height / Number.parseFloat(getComputedStyle(e).lineHeight),
    );
  for (const n of await numeros.all()) {
    const caja = await n.boundingBox();
    expect((caja?.x ?? 0) + (caja?.width ?? 0)).toBeLessThanOrEqual(320);
    // Entero en un renglón: partido, se lee como dos montos.
    expect(await n.evaluate(renglones)).toBe(1);
  }
  const ancho = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho).toBeLessThanOrEqual(320);
  // Control: apretado a la mitad, la cuenta ve que bajó de renglón.
  const apretado = numeros.last();
  await apretado.evaluate((e) => {
    (e as HTMLElement).style.maxWidth = `${e.getBoundingClientRect().width / 2}px`;
  });
  expect(await apretado.evaluate(renglones)).toBeGreaterThan(1);
});
