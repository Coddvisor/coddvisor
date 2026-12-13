// La lista para elegir en un navegador (T21 de «Entrar con Google»; EX-18): se usa solo con el teclado,
// cada opción mide 48 píxeles o más, mientras abre una no se toca otra, y axe no encuentra faltas.
import { expect, test } from "@playwright/test";
import { ANCHOS, abrir, sinFaltasDeAxe } from "./historias.ts";

const TITULO = "Entrada/Lista para elegir";

/** Lo que eligió la persona, según la historia (avisa con «historia:elegir»). */
async function escuchar(page: import("@playwright/test").Page) {
  await page.evaluate(() => {
    const w = window as unknown as { elegidas: string[] };
    w.elegidas = [];
    addEventListener("historia:elegir", (e) => {
      w.elegidas.push((e as CustomEvent<string>).detail);
    });
  });
}
const elegidas = (page: import("@playwright/test").Page) =>
  page.evaluate(() => (window as unknown as { elegidas: string[] }).elegidas);

test("EX-18: se usa solo con el teclado: Tab entra, las flechas recorren y Enter elige", async ({
  page,
}) => {
  await abrir(page, TITULO, "TresNegocios");
  await escuchar(page);
  const opciones = page.getByRole("list", { name: "Sus negocios" }).getByRole("button");
  await page.keyboard.press("Tab");
  await expect(opciones.nth(0)).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(opciones.nth(1)).toBeFocused();
  await page.keyboard.press("End");
  await expect(opciones.nth(2)).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(opciones.nth(2)).toBeFocused();
  await page.keyboard.press("Home");
  await expect(opciones.nth(0)).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  expect(await elegidas(page)).toEqual(["b"]);
  await expect(opciones.nth(1)).toHaveAttribute("aria-busy", "true");
  // La que abre no suelta el foco: si no pudo abrir, la persona sigue en ella (WCAG 2.4.3).
  await expect(opciones.nth(1)).toBeFocused();
});

test("EX-18: también elige con la barra espaciadora, y con Tab pasa de una a otra", async ({
  page,
}) => {
  await abrir(page, TITULO, "TresNegocios");
  await escuchar(page);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Space");
  expect(await elegidas(page)).toEqual(["c"]);
});

test("EX-18: mientras abre una, las demás no se tocan, y al volver con «atrás» se puede elegir otra vez", async ({
  page,
}) => {
  await abrir(page, TITULO, "TresNegocios");
  await escuchar(page);
  const opciones = page.getByRole("list", { name: "Sus negocios" }).getByRole("button");
  await opciones.nth(0).dblclick();
  await opciones.nth(1).click({ force: true });
  expect(await elegidas(page)).toEqual(["a"]);
  await expect(opciones.nth(1)).toBeDisabled();
  await page.evaluate(() =>
    dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })),
  );
  await expect(opciones.nth(1)).toBeEnabled();
  await expect(opciones.nth(0)).not.toHaveAttribute("aria-busy");
});

test("EX-18: cada opción mide 48 píxeles o más, y un nombre largo no se sale en el teléfono", async ({
  page,
}) => {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    await abrir(page, TITULO, "NombreLargo");
    const altos = await page
      .getByRole("button")
      .evaluateAll((bs) => bs.map((b) => b.getBoundingClientRect().height));
    for (const alto of altos) expect(alto, `a ${ancho.width}`).toBeGreaterThanOrEqual(48);
    const desborde = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(desborde, `a ${ancho.width}`).toBe(false);
  }
});

for (const modo of ["claro", "oscuro"]) {
  test(`EX-18: axe no encuentra faltas, ${modo}, a 375 y 1280 píxeles`, async ({ page }) => {
    for (const ancho of ANCHOS) {
      await page.setViewportSize(ancho);
      for (const nombre of ["TresNegocios", "Abriendo", "NombreLargo"]) {
        await abrir(page, TITULO, nombre, { modo });
        await sinFaltasDeAxe(page, `${nombre}, ${modo}, a ${ancho.width}`);
      }
    }
  });
}

test("EX-18: en la entrada, sobre la tarjeta de vidrio, axe no encuentra faltas de noche ni de día", async ({
  page,
}) => {
  await abrir(page, "Entrada/Marco de entrada", "EligiendoNegocio");
  await page.evaluate(() => localStorage.clear());
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    await abrir(page, "Entrada/Marco de entrada", "EligiendoNegocio");
    await sinFaltasDeAxe(page, `noche, a ${ancho.width}`);
    await page.getByRole("button", { name: "Modo día" }).click();
    await sinFaltasDeAxe(page, `día, a ${ancho.width}`);
    await page.evaluate(() => localStorage.clear());
  }
});
