// La escena del gato en un navegador (T21 de «Entrar con Google»; EX-17, su segunda excepción): la
// pantalla se usa entera sin ella; el gato mira lo que tiene el foco, parpadea y flota solo mientras se
// ve; se detiene fuera de la vista, con la pestaña oculta y con el fondo detenido; y con «reducir
// movimiento» queda quieto.
import { expect, type Page, test } from "@playwright/test";
import { ANCHOS, abrir, sinFaltasDeAxe } from "./historias.ts";

const MARCO = "Entrada/Marco de entrada";

/** Parpadeos rápidos para no esperar segundos: los tiempos salen de variables, y aquí se acortan desde
 * antes de que la página abra, para que también el primer parpadeo sea corto. */
async function parpadeosRapidos(page: Page) {
  await page.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => {
      const estilo = document.createElement("style");
      estilo.textContent = ":root{--scene-cycle-blink-min:40ms;--scene-cycle-blink-max:60ms}";
      document.head.append(estilo);
    });
  });
}

/** Cuenta los parpadeos y los cuadros de movimiento del gato desde ahora. */
async function contar(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as { parpadeos: number };
    w.parpadeos = 0;
    document.addEventListener("animationstart", (e) => {
      if (e.animationName === "gato-parpadea") w.parpadeos += 1;
    });
  });
}
const parpadeos = (page: Page) =>
  page.evaluate(() => (window as unknown as { parpadeos: number }).parpadeos);

/** Las animaciones del gato que se repiten (flotar), y cómo van. */
const flota = (page: Page) =>
  page.evaluate(() =>
    document
      .getAnimations()
      .filter((a) => (a as CSSAnimation).animationName === "gato-flota")
      .map((a) => a.playState),
  );

const pupilas = (page: Page) =>
  page.locator("[data-escena] [data-mirada]").evaluate((g) => getComputedStyle(g).translate);

async function abrirLimpio(page: Page, nombre = "ConElGato") {
  await abrir(page, MARCO, nombre);
  await page.evaluate(() => localStorage.clear());
  await abrir(page, MARCO, nombre);
}

test("EX-17: la pantalla se usa entera sin la escena", async ({ page }) => {
  await abrirLimpio(page, "ConGoogle");
  await expect(page.locator("[data-escena]")).toHaveCount(0);
  // Con el teclado se llega a Google: después del modo y de la pausa de la cabecera.
  for (let i = 0; i < 3; i++) await page.keyboard.press("Tab");
  const google = page.getByRole("button", { name: "Continuar con Google" });
  await expect(google).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(google).toHaveAttribute("aria-busy", "true");
});

test("EX-17: el gato no tapa el título de la tarjeta", async ({ page }) => {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    await abrirLimpio(page);
    const gato = await page.locator("[data-escena] svg").boundingBox();
    const titulo = await page.getByRole("heading", { name: "Entre a su negocio" }).boundingBox();
    expect(titulo?.y ?? 0, `a ${ancho.width}`).toBeGreaterThanOrEqual(
      (gato?.y ?? 0) + (gato?.height ?? 0),
    );
  }
});

test("EX-17: el gato mira lo que tiene el foco, y parpadea y flota mientras se ve", async ({
  page,
}) => {
  await parpadeosRapidos(page);
  await abrirLimpio(page);
  await contar(page);
  const antes = await pupilas(page);
  await page.getByRole("button", { name: "Continuar con Google" }).focus();
  await expect.poll(() => pupilas(page)).not.toBe(antes);
  await expect.poll(() => parpadeos(page)).toBeGreaterThan(0);
  expect(await flota(page)).toEqual(["running"]);
});

test("EX-17: fuera de la vista se detiene: no parpadea ni flota", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 360 });
  await parpadeosRapidos(page);
  await abrirLimpio(page);
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect(page.locator("[data-escena]")).toHaveAttribute("data-quieta", "");
  await contar(page);
  await page.waitForTimeout(300);
  expect(await parpadeos(page)).toBe(0);
  expect(await flota(page)).toEqual(["paused"]);
  await page.evaluate(() => scrollTo(0, 0));
  await expect(page.locator("[data-escena]")).not.toHaveAttribute("data-quieta");
  await expect.poll(() => parpadeos(page)).toBeGreaterThan(0);
});

test("EX-17: con la pestaña oculta se detiene, y sigue al volver", async ({ page }) => {
  await parpadeosRapidos(page);
  await abrirLimpio(page);
  const ocultar = (oculta: boolean) =>
    page.evaluate((o) => {
      Object.defineProperty(document, "hidden", { configurable: true, get: () => o });
      Object.defineProperty(document, "visibilityState", {
        configurable: true,
        get: () => (o ? "hidden" : "visible"),
      });
      document.dispatchEvent(new Event("visibilitychange"));
    }, oculta);
  await ocultar(true);
  await expect(page.locator("[data-escena]")).toHaveAttribute("data-quieta", "");
  await contar(page);
  await page.waitForTimeout(300);
  expect(await parpadeos(page)).toBe(0);
  expect(await flota(page)).toEqual(["paused"]);
  await ocultar(false);
  await expect.poll(() => parpadeos(page)).toBeGreaterThan(0);
});

test("EX-17: con el fondo detenido, el gato tampoco se mueve solo (WCAG 2.2.2)", async ({
  page,
}) => {
  await parpadeosRapidos(page);
  await abrirLimpio(page);
  await page.getByRole("button", { name: "Detener el fondo" }).click();
  await contar(page);
  await page.waitForTimeout(300);
  expect(await parpadeos(page)).toBe(0);
  expect(await flota(page)).toEqual(["paused"]);
});

test("EX-17: con «reducir movimiento» no se mueve, ni para mirar", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await parpadeosRapidos(page);
  await abrirLimpio(page);
  await contar(page);
  const antes = await pupilas(page);
  await page.getByRole("button", { name: "Continuar con Google" }).focus();
  await page.waitForTimeout(300);
  expect(await pupilas(page)).toBe(antes);
  expect(await parpadeos(page)).toBe(0);
  expect(await flota(page)).toEqual([]);
  const corren = await page.evaluate(
    () =>
      document
        .getAnimations()
        .filter((a) => a.playState === "running" && a.effect?.getTiming().iterations === Infinity)
        .length,
  );
  expect(corren).toBe(0);
});

test("EX-17: en el teléfono, cuando el paso pide escribir, el gato se achica; en la computadora no", async ({
  page,
}) => {
  const anchoDelGato = () =>
    page.locator("[data-escena]").evaluate((e) => e.getBoundingClientRect().width);
  await abrirLimpio(page, "ConElGatoChico");
  const chico = await anchoDelGato();
  await abrirLimpio(page, "ConElGato");
  const normal = await anchoDelGato();
  expect(chico).toBeLessThan(normal);
  await page.setViewportSize({ width: 1280, height: 800 });
  await abrirLimpio(page, "ConElGatoChico");
  const enLaComputadora = await anchoDelGato();
  expect(enLaComputadora).toBeGreaterThanOrEqual(normal);
});

test("EX-18: axe no encuentra faltas con el gato, de noche ni de día, a 375 y 1280 píxeles", async ({
  page,
}) => {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    await abrirLimpio(page);
    await sinFaltasDeAxe(page, `noche, a ${ancho.width}`);
    await page.getByRole("button", { name: "Modo día" }).click();
    await sinFaltasDeAxe(page, `día, a ${ancho.width}`);
  }
});

for (const movimiento of ["no-preference", "reduce"] as const) {
  test(`EX-17: ante una contraseña cierra los ojos (${movimiento === "reduce" ? "con «reducir movimiento», de una vez" : "con movimiento"})`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: movimiento });
    await abrirLimpio(page, "ConContrasena");
    const escena = page.locator("[data-escena]");
    await expect(escena).not.toHaveAttribute("data-tapa");
    await page.getByLabel("Contraseña").focus();
    await expect(escena).toHaveAttribute("data-tapa", "");
    await expect
      .poll(() =>
        page
          .locator("[data-escena] circle[class*='origin-top']")
          .first()
          .evaluate((c) => getComputedStyle(c).scale),
      )
      .toBe("1");
    await page.getByRole("button", { name: "Continuar con Google" }).focus();
    await expect(escena).not.toHaveAttribute("data-tapa");
  });
}
