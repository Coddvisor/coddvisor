// La barra de pasos en un navegador (EX-08, EX-18): sin faltas de axe en claro ni en oscuro, a 375 y a 1280,
// un tramo por paso con los hechos en tinta, y en el encabezado el nombre de la página y la pregunta del paso
// son dos títulos.
import { expect, test } from "@playwright/test";
import { ANCHOS, abrir, sinFaltasDeAxe } from "./historias.ts";

const TITULO = "Composición/Barra de pasos";

for (const ancho of ANCHOS)
  test(`EX-18: sin faltas de axe, en claro y en oscuro, a ${ancho.width}`, async ({ page }) => {
    await page.setViewportSize(ancho);
    for (const nombre of ["LosTresPasos", "EnElEncabezado"])
      for (const modo of ["claro", "oscuro"]) {
        await abrir(page, TITULO, nombre, { modo });
        await sinFaltasDeAxe(page, `${nombre}, en ${modo}, a ${ancho.width}`);
      }
  });

test("EX-08: cada barra tiene un tramo por paso, y en el segundo hay dos en tinta", async ({
  page,
}) => {
  await abrir(page, TITULO, "LosTresPasos");
  const segunda = page.getByText("Paso 2 de 3").locator("xpath=preceding-sibling::span/span");
  await expect(segunda).toHaveCount(3);
  const colores = await segunda.evaluateAll((es) =>
    es.map((e) => getComputedStyle(e).backgroundColor),
  );
  expect(colores[0]).toBe(colores[1]);
  expect(colores[2]).not.toBe(colores[0]);
});

test("EX-08: el encabezado por pasos dice el nombre de la página y la pregunta del paso", async ({
  page,
}) => {
  await abrir(page, TITULO, "EnElEncabezado");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Publicar un aviso");
  await expect(page.getByRole("heading", { level: 2 })).toHaveText("¿Qué puesto busca?");
});
