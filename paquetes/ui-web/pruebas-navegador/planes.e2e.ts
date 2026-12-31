// Lo que el catálogo suma para la página de los planes (R55, EX-08, EX-18, EX-26): la tarjeta oscura, la elegida y la
// suave, tres que se comparan con lo último al pie, la columna destacada y la fila del menú de un solo ancho.
import { expect, test } from "@playwright/test";
import { ANCHOS, abrir, sinFaltasDeAxe } from "./historias.ts";

const HISTORIAS = [
  ["Composición/Pila y formulario", "UnaTarjetaOscura"],
  ["Composición/Rejilla", "TresQueSeComparan"],
  ["Composición/Tabla", "ConUnaColumnaDestacada"],
  ["Marco/Encabezado", "ConLuz"],
  ["Marco/Marco", "EnUnaPestanaDeLaComputadora"],
] as const;

test("RF-TAL-62, EX-18: sin faltas de axe y sin salirse, en claro y en oscuro, a 375 y a 1280", async ({
  page,
}) => {
  test.setTimeout(90_000);
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    for (const [titulo, nombre] of HISTORIAS)
      for (const modo of ["claro", "oscuro"]) {
        await abrir(page, titulo, nombre, { modo });
        const donde = `${nombre}, en ${modo}, a ${ancho.width}`;
        await sinFaltasDeAxe(page, donde);
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
          donde,
        ).toBeLessThanOrEqual(ancho.width);
      }
  }
});

test("RF-TAL-62, EX-08: la tarjeta oscura es oscura también de día", async ({ page }) => {
  const fondo = async (modo: string) => {
    await abrir(page, "Composición/Pila y formulario", "UnaTarjetaOscura", { modo });
    return page
      .getByRole("region", { name: "Su plan hoy" })
      .evaluate((e) => getComputedStyle(e).backgroundColor);
  };
  expect(await fondo("claro")).toBe(await fondo("oscuro"));
});

test("RF-TAL-62, EX-08: tres que se comparan van en una fila en la computadora, con su pie a la misma altura; en el teléfono, una debajo de otra", async ({
  page,
}) => {
  const cajas = async () => {
    await abrir(page, "Composición/Rejilla", "TresQueSeComparan");
    const de = async (l: ReturnType<typeof page.locator>) =>
      Promise.all((await l.all()).map(async (e) => Math.round((await e.boundingBox())?.y ?? -1)));
    return {
      tarjetas: await de(page.getByRole("region")),
      pies: await de(page.getByText("Al pie")),
    };
  };
  await page.setViewportSize(ANCHOS[1]);
  const ancha = await cajas();
  expect(ancha.tarjetas).toHaveLength(3);
  expect(new Set(ancha.tarjetas).size).toBe(1);
  expect(new Set(ancha.pies).size).toBe(1);
  await page.setViewportSize(ANCHOS[0]);
  expect(new Set((await cajas()).tarjetas).size).toBe(3);
});

test("RF-TAL-62, EX-08: el título de la columna destacada va en el color del texto, y los otros, en el apagado", async ({
  page,
}) => {
  await abrir(page, "Composición/Tabla", "ConUnaColumnaDestacada");
  const color = (nombre: string) =>
    page
      .getByRole("columnheader", { name: nombre, exact: true })
      .evaluate((e) => getComputedStyle(e).color);
  const cuerpo = await page.getByRole("heading").evaluate((e) => getComputedStyle(e).color);
  expect(await color("Uno, su plan")).toBe(cuerpo);
  expect(await color("Dos")).not.toBe(cuerpo);
});

test("RF-TAL-59, EX-22, EX-26: hay una sola marca arriba y una sola abajo, y «Planes» sale una vez en cada ancho", async ({
  page,
}) => {
  const marcadas = page.locator('nav [aria-current="page"]:visible');
  // En el teléfono, la barra marca «Cuenta» y la fila está en su menú.
  await page.setViewportSize(ANCHOS[0]);
  await abrir(page, "Marco/Marco", "EnUnaPestanaDeLaComputadora");
  await expect(marcadas).toHaveCount(1);
  await expect(marcadas).toContainText("Cuenta");
  await expect(page.getByRole("link", { name: "Planes" })).toHaveCount(0);
  await marcadas.click();
  await expect(page.getByRole("link", { name: "Planes" })).toHaveCount(1);
  // En la computadora, la pestaña, y no otra vez en la cuenta.
  await page.setViewportSize(ANCHOS[1]);
  await abrir(page, "Marco/Marco", "EnUnaPestanaDeLaComputadora");
  await expect(marcadas).toHaveCount(1);
  await expect(marcadas).toHaveText("Planes");
  await page.getByRole("button", { name: "Su cuenta" }).click();
  await expect(page.getByRole("link", { name: "Mi cuenta" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Planes" })).toHaveCount(1);
});
