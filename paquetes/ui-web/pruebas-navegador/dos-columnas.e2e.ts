// Dos columnas y el aviso fijo con tono, en un navegador (EX-08, EX-18): sin faltas de axe en claro ni en
// oscuro, a 375 y a 1280 px; en el teléfono el lado va debajo de lo principal y ocupa el mismo ancho; en la
// computadora va al lado, con el ancho de la maqueta (size.aside, 360 px).
import { expect, test } from "@playwright/test";
import { ANCHOS, abrir, sinFaltasDeAxe } from "./historias.ts";

const TITULO = "Marco/Dos columnas";

test("EX-18: sin faltas de axe, en claro y en oscuro, a 375 y a 1280", async ({ page }) => {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    for (const nombre of ["ComoMiPerfil", "LosTonosDelAvisoFijo"])
      for (const modo of ["claro", "oscuro"]) {
        await abrir(page, TITULO, nombre, { modo });
        await sinFaltasDeAxe(page, `${nombre}, en ${modo}, a ${ancho.width}`);
      }
  }
});

test("EX-08: lo que va al lado en la computadora se ve una sola vez, también en el teléfono", async ({
  page,
}) => {
  await abrir(page, TITULO, "ElLadoDentroEnElTelefono");
  for (const [ancho, donde] of [
    [375, "Dentro"],
    [1280, "Al lado"],
  ] as const) {
    await page.setViewportSize({ width: ancho, height: 800 });
    const muestra = page.getByRole("region", { name: "Así se verá" });
    await expect(muestra).toHaveCount(1);
    await expect(muestra).toContainText(donde);
  }
});

test("EX-08: el lado va debajo en el teléfono y al lado en la computadora, con 360 px", async ({
  page,
}) => {
  await abrir(page, TITULO, "ComoMiPerfil");
  const principal = page.getByRole("heading", { name: "Sus datos" });
  const lado = page.getByRole("complementary", { name: "Así le ven los negocios" });
  const p = await principal.boundingBox();
  const l = await lado.boundingBox();
  expect(l?.y ?? 0).toBeGreaterThan(p?.y ?? 0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);

  await page.setViewportSize({ width: 1280, height: 800 });
  const p2 = await principal.boundingBox();
  const l2 = await lado.boundingBox();
  expect(l2?.width).toBe(360);
  expect(l2?.x ?? 0).toBeGreaterThan(p2?.x ?? 0);
});

test("EX-08: en el teléfono, los bloques de un formulario van a 24 px y no a 16; en la computadora, igual en los dos", async ({
  page,
}) => {
  /** Cuánto separa a un bloque del siguiente, de arriba abajo. */
  const separaciones = () =>
    page
      .getByRole("complementary")
      .locator("..")
      .evaluate((raiz) => {
        const cajas = [...raiz.children].map((h) => h.getBoundingClientRect());
        return cajas.slice(1).map((c, i) => Math.round(c.top - (cajas[i]?.bottom ?? 0)));
      });
  await page.setViewportSize({ width: 375, height: 812 });
  await abrir(page, TITULO, "ConAlgoArriba");
  expect(await separaciones()).toEqual([16, 16]);
  await abrir(page, TITULO, "UnFormularioConSuMuestra");
  expect(await separaciones()).toEqual([24, 24]);
  const rotulo = page.getByRole("complementary").getByText("Así se verá", { exact: true });
  const peso = (e: Element) => getComputedStyle(e).fontWeight + getComputedStyle(e).fontSize;
  expect(await rotulo.evaluate(peso)).toBe(
    await page.getByText("Distrito", { exact: true }).evaluate(peso),
  );
  await sinFaltasDeAxe(page, "el formulario con su muestra, a 375");

  await page.setViewportSize({ width: 1280, height: 800 });
  for (const historia of ["ConAlgoArriba", "UnFormularioConSuMuestra"]) {
    await abrir(page, TITULO, historia);
    const raiz = page.getByRole("complementary").locator("..");
    expect(await raiz.evaluate((e) => getComputedStyle(e).gap), historia).toBe("24px");
  }
});
