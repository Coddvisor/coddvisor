// Una captura a 375 píxeles (plan, decisión 4), en claro y en oscuro, de la
// vista con todas las piezas. Queda en bench/resultados/, como evidencia. Solo
// con la escritura resuelta del tema, que es la que decidió el plan.
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import { abrir, tema } from "./historias.ts";

const ANCHO = 375;

/** El ancho y el alto de un PNG, que van en su cabecera. */
function tamano(png: Buffer) {
  return { ancho: png.readUInt32BE(16), alto: png.readUInt32BE(20) };
}

for (const modo of tema.modos) {
  test(`la captura a ${ANCHO} en ${modo.nombre}`, async ({ page }, prueba) => {
    test.skip(prueba.project.name !== "resuelto", "La evidencia es la de la escritura resuelta");
    await abrir(page, "Teléfono/Muestra", "Todo", { modo: modo.nombre });
    expect(page.viewportSize()?.width).toBe(ANCHO);
    // Nada se sale por el costado: la vista no tiene desplazamiento horizontal.
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(ANCHO);
    const destino = fileURLToPath(
      new URL(`../../resultados/catalogo-movil-${ANCHO}-${modo.nombre}.png`, import.meta.url),
    );
    const primera = await page.screenshot({ path: destino });
    expect(tamano(primera).ancho).toBe(ANCHO);
    // Dos capturas seguidas salen iguales: sirven para comparar en la misma máquina.
    const segunda = await page.screenshot();
    expect(segunda.equals(primera)).toBe(true);
  });
}
