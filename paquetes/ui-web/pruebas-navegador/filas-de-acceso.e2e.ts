// Las filas de acceso en un navegador (EX-08, EX-18, R36): el ícono, el nombre y la flecha de una lista que
// lleva a otras pantallas. Sin faltas de axe en claro ni en oscuro, a 375 y a 1280 px; cada fila se toca en
// cualquier punto, también en su ícono, su flecha y sus bordes; y se recorre con el teclado, con su foco.
import { expect, test } from "@playwright/test";
import { ANCHOS, abrir, sinFaltasDeAxe } from "./historias.ts";

const TITULO = "Composición/Lista de filas";

test("EX-18: sin faltas de axe, en claro y en oscuro, a 375 y a 1280", async ({ page }) => {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    for (const modo of ["claro", "oscuro"]) {
      await abrir(page, TITULO, "Accesos", { modo });
      await sinFaltasDeAxe(page, `accesos, en ${modo}, a ${ancho.width}`);
    }
  }
});

test("EX-18: tocar cualquier punto de la fila lleva a su pantalla", async ({ page }) => {
  for (const ancho of [{ width: 320, height: 700 }, ...ANCHOS]) {
    await page.setViewportSize(ancho);
    await abrir(page, TITULO, "Accesos");
    const filas = page.getByRole("listitem");
    await expect(filas).toHaveCount(2);
    for (const [i, destino] of ["#perfil", "#postulaciones"].entries()) {
      const caja = await filas.nth(i).boundingBox();
      if (!caja) throw new Error(`la fila ${i} no se pinta`);
      expect(caja.height).toBeGreaterThanOrEqual(48);
      // El ícono, el medio, la flecha y las cuatro esquinas: a 2 px del borde, que es de la fila.
      const { x, y, width: w, height: h } = caja;
      for (const [dx, dy] of [
        [10, h / 2],
        [w / 2, h / 2],
        [w - 10, h / 2],
        [2, 2],
        [w - 2, 2],
        [2, h - 2],
        [w - 2, h - 2],
      ] as const) {
        await page.evaluate(() => {
          window.location.hash = "";
        });
        await page.mouse.click(x + dx, y + dy);
        await expect
          .poll(() => new URL(page.url()).hash, {
            message: `${destino}, a ${ancho.width}, en ${dx}, ${dy}`,
          })
          .toBe(destino);
      }
    }
  }
});

test("EX-18: con el teclado, una parada por fila, y el foco se ve en la fila entera", async ({
  page,
}) => {
  await abrir(page, TITULO, "Accesos");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Mi perfil", exact: true })).toBeFocused();
  const primera = page.getByRole("listitem").first();
  await expect(primera).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Mis postulaciones", exact: true })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect.poll(() => new URL(page.url()).hash).toBe("#postulaciones");
});

test("EX-08: la flecha queda en el borde derecho y el nombre largo baja de renglón sin empujarla", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await abrir(page, TITULO, "AccesosConNombreLargo");
  const fila = page.getByRole("listitem").first();
  const caja = await fila.boundingBox();
  const flecha = await fila.locator("[data-icono='ir']").boundingBox();
  expect(flecha?.width).toBe(20);
  expect(Math.round((flecha?.x ?? 0) + (flecha?.width ?? 0))).toBe(
    Math.round((caja?.x ?? 0) + (caja?.width ?? 0)),
  );
  const ancho = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho).toBeLessThanOrEqual(320);
});

test("RF-TAL-63, EX-18: las filas de noticias: la flecha mide un ícono y va al lado, el día a la derecha o debajo, y se tocan enteras", async ({
  page,
}) => {
  for (const ancho of [{ width: 320, height: 700 }, ...ANCHOS]) {
    await page.setViewportSize(ancho);
    for (const modo of ["claro", "oscuro"]) {
      const donde = `a ${ancho.width}, en ${modo}`;
      await abrir(page, TITULO, "Noticias", { modo });
      await sinFaltasDeAxe(page, donde);
      const [porHacer, paso] = [
        page.getByRole("listitem").nth(0),
        page.getByRole("listitem").nth(1),
      ];
      const flecha = await porHacer.locator("svg").boundingBox();
      const fila = await porHacer.boundingBox();
      expect(flecha?.width, donde).toBe(20);
      expect(flecha?.x ?? 0, donde).toBeGreaterThan((fila?.x ?? 0) + (fila?.width ?? 0) - 60);
      // El título y su frase van juntos: el alto del enlace no los separa.
      const titulo = await porHacer.getByText("Le proponen una entrevista").boundingBox();
      const frase = await porHacer.getByText("Bodega de muestra, para Reponedor.").boundingBox();
      const medioDelTitulo = (titulo?.y ?? 0) + (titulo?.height ?? 0) / 2;
      expect((frase?.y ?? 0) - medioDelTitulo, donde).toBeLessThan(24);
      expect(titulo?.height, donde).toBeGreaterThanOrEqual(48);
      const cuando = await paso.locator("time").boundingBox();
      const cuerpo = await paso.getByText(/le escribió por/).boundingBox();
      if (ancho.width < 600)
        expect(cuando?.y ?? 0, donde).toBeGreaterThanOrEqual(
          (cuerpo?.y ?? 0) + (cuerpo?.height ?? 0),
        );
      else expect(cuando?.x ?? 0, donde).toBeGreaterThan((cuerpo?.x ?? 0) + (cuerpo?.width ?? 0));
      await paso.click({ position: { x: 3, y: 3 } });
      await expect(page, donde).toHaveURL(/#mensaje$/);
    }
  }
});
