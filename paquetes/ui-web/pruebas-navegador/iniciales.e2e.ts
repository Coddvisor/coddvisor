// Las iniciales en un navegador: axe no encuentra faltas en claro ni en oscuro, y el círculo mide lo
// mismo de ancho que de alto (también el cuadro de un negocio) aunque el nombre tenga una sola letra (EX-08, EX-18).
import { expect, test } from "@playwright/test";
import { abrir, sinFaltasDeAxe } from "./historias.ts";

const TITULO = "Composición/Iniciales";

for (const nombre of ["UnNombre", "UnaLetra", "SinNombre", "Grande", "DeUnNegocio"]) {
  test(`EX-18: ${nombre}, sin faltas de axe en claro ni en oscuro, y del mismo ancho que alto`, async ({
    page,
  }) => {
    for (const modo of ["claro", "oscuro"]) {
      await abrir(page, TITULO, nombre, { modo });
      await sinFaltasDeAxe(page, `${nombre}, en ${modo}`);
      const caja = await page.locator("#storybook-root span[aria-hidden]").first().boundingBox();
      expect(caja?.width, `${nombre}, en ${modo}`).toBe(caja?.height);
    }
  });
}

test("EX-08, EX-18: las iniciales de un negocio van en su cuadro, y las de una persona en su círculo", async ({
  page,
}) => {
  const esquina = async (nombre: string) => {
    await abrir(page, TITULO, nombre);
    const caja = page.locator("#storybook-root span[aria-hidden]").first();
    const radio = await caja.evaluate((e) => Number.parseFloat(getComputedStyle(e).borderRadius));
    return { radio, mitad: ((await caja.boundingBox())?.width ?? 0) / 2, caja };
  };
  const persona = await esquina("Grande");
  expect(persona.radio).toBeGreaterThanOrEqual(persona.mitad);
  const negocio = await esquina("DeUnNegocio");
  expect(negocio.radio).toBeGreaterThan(0);
  expect(negocio.radio).toBeLessThan(negocio.mitad);
  await expect(negocio.caja).toHaveText("PT");
  const sinNombre = await esquina("DeUnNegocioSinNombre");
  await expect(sinNombre.caja.locator("svg")).toHaveCount(1);
});
