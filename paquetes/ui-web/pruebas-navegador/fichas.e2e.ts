// Las fichas de un grupo de casillas, en un navegador (EX-08, EX-18): sin faltas de axe en claro ni en
// oscuro, a 375 y a 1280 px; cada ficha se toca en 48 px; varias caben en una fila y se envuelven sin
// salirse del teléfono; y tocarla marca su casilla, que sigue siendo lo que se envía.
import { expect, test } from "@playwright/test";
import { ANCHOS, abrir, sinFaltasDeAxe } from "./historias.ts";

const TITULO = "Campos/CampoDeTexto";

test("EX-18: sin faltas de axe, en claro y en oscuro, a 375 y a 1280", async ({ page }) => {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    for (const modo of ["claro", "oscuro"]) {
      await abrir(page, TITULO, "FichasDeOficios", { modo });
      await sinFaltasDeAxe(page, `fichas, en ${modo}, a ${ancho.width}`);
    }
  }
});

test("EX-08, EX-18: cada ficha mide 48 px, van varias por fila y tocarla marca su casilla", async ({
  page,
}) => {
  await abrir(page, TITULO, "FichasDeOficios");
  const cocina = page.getByRole("checkbox", { name: "Cocina" });
  const reparto = page.getByRole("checkbox", { name: "Reparto" });
  await expect(cocina).toBeChecked();
  await expect(reparto).not.toBeChecked();
  const fichaDe = (nombre: string) => page.locator("label", { hasText: nombre });
  for (const nombre of ["Cocina", "Caja", "Reparto"])
    expect((await fichaDe(nombre).boundingBox())?.height).toBeGreaterThanOrEqual(48);
  const a = await fichaDe("Tienda o bodega").boundingBox();
  const b = await fichaDe("Cocina").boundingBox();
  expect(b?.y).toBe(a?.y);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await fichaDe("Reparto").click();
  await expect(reparto).toBeChecked();
});

test("EX-18: la ficha elegida no se hunde en el modo oscuro: su fondo es más claro que el de las demás, y su borde es más grueso", async ({
  page,
}) => {
  for (const modo of ["claro", "oscuro"]) {
    await abrir(page, TITULO, "FichasDeOficios", { modo });
    const estilo = (nombre: string) =>
      page.locator("label", { hasText: nombre }).evaluate((e) => {
        const c = getComputedStyle(e);
        const canales = c.backgroundColor.match(/[\d.]+/g)?.map(Number) ?? [];
        return {
          fondo: c.backgroundColor,
          luz: (canales[0] ?? 0) + (canales[1] ?? 0) + (canales[2] ?? 0),
          borde: c.borderColor,
          porDentro: c.boxShadow,
        };
      });
    const elegida = await estilo("Cocina");
    const otra = await estilo("Reparto");
    expect(elegida.fondo, modo).not.toBe(otra.fondo);
    if (modo === "oscuro") expect(elegida.luz).toBeGreaterThan(otra.luz);
    expect(elegida.borde, modo).not.toBe(otra.borde);
    // No depende solo del color: la elegida suma un borde por dentro y las demás no.
    expect(elegida.porDentro, modo).toMatch(/inset/);
    expect(otra.porDentro, modo).not.toMatch(/ 1px inset/);
  }
});
