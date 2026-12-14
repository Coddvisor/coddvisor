// RF-TAL-24: las piezas de las cifras del panel del equipo en un navegador (R13,
// solicitud 4a, T23): axe sin faltas en claro y en oscuro, en el teléfono y en
// la computadora, con los colores ya pintados.
import { expect, test } from "@playwright/test";
import { ANCHOS, abrir, sinFaltasDeAxe } from "./historias.ts";

const PIEZAS = [
  { titulo: "Cifras/Grafico de barras", nombre: "Semana" },
  { titulo: "Cifras/Grafico de barras", nombre: "SinVisitas" },
  { titulo: "Cifras/Lista con barras", nombre: "LoMasVisto" },
] as const;

for (const { titulo, nombre } of PIEZAS) {
  test(`RF-TAL-24: «${titulo}, ${nombre}» no tiene faltas de axe en claro y en oscuro`, async ({
    page,
  }) => {
    for (const modo of ["claro", "oscuro"]) {
      for (const ancho of ANCHOS) {
        await page.setViewportSize(ancho);
        await abrir(page, titulo, nombre, { modo });
        await sinFaltasDeAxe(page, `${titulo}, ${modo}, a ${ancho.width}`);
      }
    }
  });
}

const GRAFICO = "Cifras/Grafico de barras";

test("RF-TAL-24, EX-21: con el teclado se llega al gráfico y las flechas muestran, de a una, la cifra de cada barra", async ({
  page,
}) => {
  await abrir(page, GRAFICO, "Semana");
  const grafico = page.getByRole("slider", { name: "Visitas de los últimos 7 días" });
  const cifra = page.locator(".cifra");
  await page.keyboard.press("Tab");
  await expect(grafico).toBeFocused();
  await expect(cifra).toHaveCount(1);
  await expect(cifra).toHaveText("Domingo, hoy: 25 visitas");
  await page.keyboard.press("ArrowLeft");
  await expect(cifra).toHaveText("Sábado: 12 visitas");
  await expect(grafico).toHaveAttribute("aria-valuetext", "Sábado: 12 visitas");
  await page.keyboard.press("Home");
  await expect(cifra).toHaveText("Lunes: 42 visitas");
  await page.keyboard.press("End");
  await expect(cifra).toHaveText("Domingo, hoy: 25 visitas");
});

test("RF-TAL-24, EX-21: al tocar una barra se ve su cifra, y solo esa", async ({ page }) => {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    await abrir(page, GRAFICO, "Semana");
    const barras = page.locator("[data-barra]");
    await barras.nth(3).click();
    await expect(page.locator(".cifra")).toHaveText("Jueves: 77 visitas");
    await expect(page.locator(".cifra")).toHaveCount(1);
  }
});
