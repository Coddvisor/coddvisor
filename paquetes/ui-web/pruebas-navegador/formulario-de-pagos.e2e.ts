// Las piezas del formulario de un pago en un navegador (RNF-POR-03, EX-13): a 375
// y a 1280 píxeles, en claro y en oscuro. Que el cuadro elegido no se mueva ni
// crezca, que el teclado elija una sugerencia sin sacar el foco del campo, que lo
// que se toca mida lo que pide EX-18, y axe sin faltas.
import { expect, test } from "@playwright/test";
import { ANCHOS, abrir, historias, sinFaltasDeAxe } from "./historias.ts";

const TITULO = "Formulario/Pagos";
const TODAS = [
  "PeriodoEnPildoras",
  "SelectorGastoYCompra",
  "CategoriasDeGasto",
  "CategoriasDeCompraSinElegir",
  "CampoDeMontoVacio",
  "CampoDeMontoConError",
  "CampoDeFechaDePago",
  "ProveedorConSugerencias",
];

test("RNF-POR-03: sus historias cubren cada pieza", async ({ page }) => {
  const nombres = (await historias(page))
    .filter((e) => e.title === TITULO)
    .map((e) => e.exportName);
  expect(nombres).toEqual(expect.arrayContaining(TODAS));
});

test("RNF-POR-03: el cuadro elegido no se mueve ni crece, y los demás tampoco", async ({
  page,
}) => {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    await abrir(page, TITULO, "CategoriasDeGasto");
    const cuadros = page.locator("#storybook-root label");
    const total = await cuadros.count();
    expect(total).toBe(7);
    const cajas = async () =>
      Promise.all(Array.from({ length: total }, (_, i) => cuadros.nth(i).boundingBox()));
    const antes = await cajas();
    // Elige otra: la que estaba elegida y la nueva cambian de color, no de caja.
    await page.getByRole("radio", { name: "Alquiler" }).check({ force: true });
    expect(await page.getByRole("radio", { name: "Alquiler" }).isChecked()).toBe(true);
    const despues = await cajas();
    expect(despues, `a ${ancho.width} px`).toEqual(antes);
    // Y el cuadro de «Añadir categoría» mide lo mismo que los demás.
    const anadir = await page.getByRole("button", { name: "Añadir categoría" }).boundingBox();
    expect(anadir?.height).toBeCloseTo(antes[0]?.height ?? 0, 0);
  }
});

test("RNF-POR-03: lo que se toca mide 48 píxeles o más de alto", async ({ page }) => {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    for (const [historia, selector] of [
      ["CategoriasDeGasto", "#storybook-root label"],
      ["SelectorGastoYCompra", "#storybook-root label"],
      ["PeriodoEnPildoras", "#storybook-root label"],
    ] as const) {
      await abrir(page, TITULO, historia);
      const cajas = await page
        .locator(selector)
        .evaluateAll((es) => es.map((e) => e.getBoundingClientRect().height));
      for (const alto of cajas)
        expect(alto, `${historia} a ${ancho.width}`).toBeGreaterThanOrEqual(48);
    }
  }
});

test("RNF-POR-03: el selector «Gasto» y «Compra» ocupa todo el ancho y cambia sin saltar", async ({
  page,
}) => {
  await page.setViewportSize(ANCHOS[0]);
  await abrir(page, TITULO, "SelectorGastoYCompra");
  const grupo = page.getByRole("radiogroup", { name: "Tipo de pago" });
  const antes = await grupo.boundingBox();
  const raiz = await page.locator("#storybook-root").boundingBox();
  expect(antes?.width ?? 0).toBeGreaterThan((raiz?.width ?? 0) - 40);
  await page.getByRole("radio", { name: "Compra" }).check({ force: true });
  expect(await grupo.boundingBox()).toEqual(antes);
});

test("EX-13: el monto pide el teclado de decimales y deja escribir lo que la persona escriba", async ({
  page,
}) => {
  await abrir(page, TITULO, "CampoDeMontoVacio");
  const campo = page.getByLabel("Monto");
  await expect(campo).toHaveAttribute("inputmode", "decimal");
  await expect(campo).toHaveAttribute("type", "text");
  for (const escrito of ["35", "S/ 35.50", "35,50", "1,234.50", "abc"]) {
    await campo.fill(escrito);
    await expect(campo).toHaveValue(escrito);
  }
  // Es grande (el token del campo de monto, 3.5 rem) y el símbolo va delante.
  const alto = (await campo.boundingBox())?.height ?? 0;
  expect(alto).toBeGreaterThanOrEqual(56);
});

test("EX-13: la fecha de pago no deja un día que todavía no llega", async ({ page }) => {
  await abrir(page, TITULO, "CampoDeFechaDePago");
  const campo = page.getByLabel("Fecha de pago");
  await expect(campo).toHaveAttribute("type", "date");
  await expect(campo).toHaveAttribute("max", "2026-12-14");
  await campo.fill("2026-12-20");
  expect(await campo.evaluate((e) => (e as HTMLInputElement).validity.rangeOverflow)).toBe(true);
  await campo.fill("2026-12-01");
  expect(await campo.evaluate((e) => (e as HTMLInputElement).validity.valid)).toBe(true);
});

test("EX-13: las sugerencias se eligen con el teclado y el foco no sale del campo", async ({
  page,
}) => {
  await abrir(page, TITULO, "ProveedorConSugerencias");
  const campo = page.getByRole("combobox", { name: "Proveedor (opcional)" });
  await expect(campo).toHaveAttribute("aria-expanded", "false");
  await campo.fill("do");
  await expect(campo).toHaveAttribute("aria-expanded", "true");
  const opciones = page.getByRole("option");
  await expect(opciones).toHaveText(["Doña Rosa", "Don Luis", "Dora Textiles"]);
  await page.keyboard.press("ArrowDown");
  await expect(opciones.nth(0)).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowUp");
  await expect(opciones.nth(0)).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(campo).toHaveValue("Don Luis");
  await expect(campo).toBeFocused();
  await expect(campo).toHaveAttribute("aria-expanded", "false");
  // Escape cierra sin elegir.
  await campo.fill("di");
  await expect(page.getByRole("option")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("option")).toHaveCount(0);
  await expect(campo).toHaveValue("di");
});

test("EX-13: tocar una sugerencia la elige, y escribir otra cosa también vale", async ({
  page,
}) => {
  await abrir(page, TITULO, "ProveedorConSugerencias");
  const campo = page.getByRole("combobox", { name: "Proveedor (opcional)" });
  await campo.fill("dis");
  await page.getByRole("option", { name: "Distribuidora Lima" }).click();
  await expect(campo).toHaveValue("Distribuidora Lima");
  await campo.fill("Un proveedor nuevo");
  await expect(page.getByRole("option")).toHaveCount(0);
  await expect(campo).toHaveValue("Un proveedor nuevo");
});

test("EX-18: axe no encuentra faltas, en claro y en oscuro, a 375 y a 1280 píxeles", async ({
  page,
}) => {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    for (const modo of ["claro", "oscuro"]) {
      for (const historia of TODAS) {
        await abrir(page, TITULO, historia, { modo });
        if (historia === "ProveedorConSugerencias") {
          await page.getByRole("combobox").fill("do");
          await page.keyboard.press("ArrowDown");
        }
        await sinFaltasDeAxe(page, `${historia}, ${modo}, a ${ancho.width}`);
      }
    }
  }
});
