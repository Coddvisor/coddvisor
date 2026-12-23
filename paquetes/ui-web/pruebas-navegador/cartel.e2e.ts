// El cartel al imprimir (R19 T19, RF-TAL-31): en A4 y en A5 sale en una sola
// hoja del tamaño del papel, sin el marco de la pantalla ni los botones, y con
// el código entero. En la pantalla, axe no encuentra faltas en claro ni en
// oscuro.
import { expect, test } from "@playwright/test";
import { abrir, sinFaltasDeAxe } from "./historias.ts";

const TITULO = "Composición/Cartel";
/** Un milímetro en puntos de PDF: la hoja se mide en puntos (72 por pulgada). */
const PUNTOS_POR_MM = 72 / 25.4;

const PAPELES = [
  { historia: "HojaEntera", ancho: 210, alto: 297 },
  { historia: "MediaHoja", ancho: 148, alto: 210 },
] as const;

for (const { historia, ancho, alto } of PAPELES) {
  test(`RF-TAL-31: ${historia} sale en una sola hoja de ${ancho} por ${alto} mm, sin el marco`, async ({
    page,
  }) => {
    await abrir(page, TITULO, historia);
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("[data-cartel]")).toBeVisible();
    await expect(page.getByText("Lo que ve la pantalla y no el papel")).toBeHidden();
    await expect(page.getByRole("img", { name: /Código para abrir el aviso/ })).toBeInViewport({
      ratio: 1,
    });

    const pdf = (await page.pdf({ preferCSSPageSize: true, printBackground: true })).toString(
      "latin1",
    );
    const hojas = [...pdf.matchAll(/\/Type\s*\/Page(?![s\w])/g)];
    expect(hojas, "una sola hoja").toHaveLength(1);
    const caja = /\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/.exec(pdf);
    expect(Number(caja?.[1])).toBeCloseTo(ancho * PUNTOS_POR_MM, 0);
    expect(Number(caja?.[2])).toBeCloseTo(alto * PUNTOS_POR_MM, 0);
  });
}

test("RF-TAL-31: con tres sueldos y un puesto largo, el pie entra entero en la hoja", async ({
  page,
}) => {
  // La hoja A4 a 96 puntos por pulgada: al imprimir, la ventana es la hoja.
  await page.setViewportSize({ width: 794, height: 1123 });
  await abrir(page, TITULO, "TresSueldosYUnPuestoLargo");
  await page.emulateMedia({ media: "print" });
  for (const texto of [
    "S/ 8.00 la hora",
    "La dirección de los avisos de Coddvisor empieza con talento.coddvisor.com.",
  ]) {
    await expect(page.getByText(texto)).toBeInViewport({ ratio: 1 });
  }
});

test("RF-TAL-31: en la pantalla, sin faltas de axe en claro ni en oscuro", async ({ page }) => {
  for (const modo of ["claro", "oscuro"]) {
    await abrir(page, TITULO, "HojaEntera", { modo });
    await sinFaltasDeAxe(page, `el cartel, en ${modo}`);
  }
});

test("RF-TAL-43: el cartel se imprime claro aunque la página esté en oscuro", async ({ page }) => {
  const colores = async (modo: string) => {
    await abrir(page, TITULO, "HojaEntera", { modo });
    await page.emulateMedia({ media: "print" });
    const lee = page.locator("[data-cartel]").evaluate((e) => {
      const de = (x: Element) => getComputedStyle(x);
      const todos = [e, ...e.querySelectorAll("*")];
      return todos.map((x) => `${de(x).color} ${de(x).backgroundColor}`);
    });
    const vistos = await lee;
    await page.emulateMedia({ media: "screen" });
    return vistos;
  };
  expect(await colores("oscuro")).toEqual(await colores("claro"));
});
