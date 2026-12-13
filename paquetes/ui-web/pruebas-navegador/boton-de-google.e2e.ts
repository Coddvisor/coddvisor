// El botón de Google en un navegador: sus estados, lo que mide, que trabajando no se toca otra vez y que
// al volver con «atrás» deja de trabajar (T19 de «Entrar con Google»).
import { expect, test } from "@playwright/test";
import { ANCHOS, abrir, historias, sinFaltasDeAxe } from "./historias.ts";

const TITULO = "Entrada/Boton de Google";

test("EX-18: sus historias cubren normal, foco, presionado, trabajando y apagado", async ({
  page,
}) => {
  const nombres = (await historias(page))
    .filter((e) => e.title === TITULO)
    .map((e) => e.exportName);
  expect(nombres).toEqual(
    expect.arrayContaining(["Normal", "ConFoco", "Presionado", "Trabajando", "Apagado"]),
  );
});

test("EX-18: mide 48 píxeles o más de alto, en el teléfono y en la computadora", async ({
  page,
}) => {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    await abrir(page, TITULO, "Normal");
    const caja = await page.getByRole("button", { name: "Continuar con Google" }).boundingBox();
    expect(caja?.height, `a ${ancho.width}`).toBeGreaterThanOrEqual(48);
  }
});

test("EX-10: trabajando no se puede tocar otra vez: dos toques seguidos van una sola vez a Google", async ({
  page,
}) => {
  await abrir(page, TITULO, "Normal");
  await page.evaluate(() => {
    const w = window as unknown as { toques: number };
    w.toques = 0;
    addEventListener("historia:toque", () => {
      w.toques += 1;
    });
  });
  const boton = page.getByRole("button", { name: "Continuar con Google" });
  await boton.dblclick();
  await expect(boton).toHaveAttribute("aria-busy", "true");
  await expect(boton).toBeDisabled();
  await boton.click({ force: true });
  expect(await page.evaluate(() => (window as unknown as { toques: number }).toques)).toBe(1);
});

test("EX-10: al volver con «atrás» desde Google, deja de trabajar y se puede tocar otra vez", async ({
  page,
}) => {
  await abrir(page, TITULO, "Normal");
  const boton = page.getByRole("button", { name: "Continuar con Google" });
  await boton.click();
  await expect(boton).toHaveAttribute("aria-busy", "true");
  // El navegador trae la página de su memoria (bfcache): dispara pageshow con persisted.
  await page.evaluate(() =>
    dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })),
  );
  await expect(boton).not.toHaveAttribute("aria-busy");
  await expect(boton).toBeEnabled();
});

test("EX-10: si no pudo ir a Google, deja de trabajar para que la pantalla diga el error", async ({
  page,
}) => {
  await abrir(page, TITULO, "NoPudoIr");
  const boton = page.getByRole("button", { name: "Continuar con Google" });
  await boton.click();
  await expect(boton).toBeEnabled();
  await expect(boton).not.toHaveAttribute("aria-busy");
});

test("EX-18: con el teclado, el foco se ve y Enter va a Google", async ({ page }) => {
  await abrir(page, TITULO, "Normal");
  await page.keyboard.press("Tab");
  const boton = page.getByRole("button", { name: "Continuar con Google" });
  await expect(boton).toBeFocused();
  const anillo = await boton.evaluate((b) => getComputedStyle(b).outlineStyle);
  expect(anillo).toBe("solid");
  await page.keyboard.press("Enter");
  await expect(boton).toHaveAttribute("aria-busy", "true");
  // Trabajando no suelta el foco: si no pudo ir, la persona sigue donde estaba (WCAG 2.4.3).
  await expect(boton).toBeFocused();
});

test("EX-17: al presionarlo baja apenas; con «reducir movimiento» no se mueve y toma el gris de Google", async ({
  page,
}) => {
  await abrir(page, TITULO, "Presionado");
  const boton = page.getByRole("button", { name: "Continuar con Google" });
  const caja = await boton.boundingBox();
  if (!caja) throw new Error("sin caja");
  const estilo = () =>
    boton.evaluate((b) => {
      const s = getComputedStyle(b);
      return { translate: s.translate, fondo: s.backgroundColor };
    });
  const quieto = await estilo();
  await page.mouse.move(caja.x + caja.width / 2, caja.y + caja.height / 2);
  await page.mouse.down();
  await expect.poll(async () => (await estilo()).translate).not.toBe(quieto.translate);
  await page.mouse.up();

  await page.emulateMedia({ reducedMotion: "reduce" });
  await abrir(page, TITULO, "Presionado");
  // Bajo el puntero ya cambia de fondo: lo que se compara es presionado contra bajo el puntero.
  await page.mouse.move(caja.x + caja.width / 2, caja.y + caja.height / 2);
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState !== "running"),
  );
  const bajoElPuntero = await estilo();
  await page.mouse.down();
  await expect.poll(async () => (await estilo()).fondo).not.toBe(bajoElPuntero.fondo);
  expect((await estilo()).translate).toBe(bajoElPuntero.translate);
  await page.mouse.up();
});

for (const modo of ["claro", "oscuro"]) {
  test(`EX-18: axe no encuentra faltas en sus historias, ${modo}, a 375 y 1280 píxeles`, async ({
    page,
  }) => {
    for (const ancho of ANCHOS) {
      await page.setViewportSize(ancho);
      for (const nombre of ["Normal", "Trabajando", "Apagado"]) {
        await abrir(page, TITULO, nombre, { modo });
        await sinFaltasDeAxe(page, `${nombre}, ${modo}, a ${ancho.width}`);
      }
    }
  });
}
