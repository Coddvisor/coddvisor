// RF-TAL-24: las piezas de las cifras del panel del equipo en un navegador (R13,
// solicitud 4a, T23): axe sin faltas en claro y en oscuro, en el teléfono y en
// la computadora, con los colores ya pintados.
import { test } from "@playwright/test";
import { ANCHOS, abrir, sinFaltasDeAxe } from "./historias.ts";

const PIEZAS = [
  { titulo: "Cifras/Grafico de barras", nombre: "Semana" },
  { titulo: "Cifras/Lista con barras", nombre: "LoMasVisto" },
] as const;

for (const { titulo, nombre } of PIEZAS) {
  test(`RF-TAL-24: «${titulo}» no tiene faltas de axe en claro y en oscuro`, async ({ page }) => {
    for (const modo of ["claro", "oscuro"]) {
      for (const ancho of ANCHOS) {
        await page.setViewportSize(ancho);
        await abrir(page, titulo, nombre, { modo });
        await sinFaltasDeAxe(page, `${titulo}, ${modo}, a ${ancho.width}`);
      }
    }
  });
}
