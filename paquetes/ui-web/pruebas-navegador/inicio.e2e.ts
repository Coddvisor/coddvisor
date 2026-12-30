// Las piezas de un inicio en un navegador (EX-07, EX-10, EX-15, EX-18, R51): sin faltas de axe en claro ni en oscuro, a
// 375 y a 1280 px; una sola principal; se manejan con el teclado, y nada mueve la página de lado con el texto más largo.
import { expect, test } from "@playwright/test";
import { ANCHOS, abrir, sinFaltasDeAxe } from "./historias.ts";

const TITULO = "Composición/Inicio";
const HISTORIAS = [
  "Completo",
  "SinPrincipal",
  "TresAccesosYCuatroCifras",
  "DosPorRevisar",
  "TextoLargo",
];

for (const ancho of ANCHOS)
  test(`EX-07 y EX-18: sin faltas de axe, en claro y en oscuro, a ${ancho.width}`, async ({
    page,
  }) => {
    await page.setViewportSize(ancho);
    for (const nombre of HISTORIAS)
      for (const modo of ["claro", "oscuro"]) {
        await abrir(page, TITULO, nombre, { modo });
        await sinFaltasDeAxe(page, `${nombre}, en ${modo}, a ${ancho.width}`);
      }
  });

test("EX-18: a 320, 360, 375 y 1280 px nada mueve la página de lado, y cada enlace, botón y acceso mide 48 px", async ({
  page,
}) => {
  for (const width of [320, 360, 375, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    for (const nombre of HISTORIAS) {
      await abrir(page, TITULO, nombre);
      const corre = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(corre, `${nombre}, a ${width}`).toBeLessThanOrEqual(0);
      for (const enlace of await page.getByRole("listitem").getByRole("link").all())
        expect((await enlace.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(48);
    }
  }
});

test("EX-15: el botón de una tarea no tapa su texto, ni con el más largo a 360 px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await abrir(page, TITULO, "TextoLargo");
  const fila = page.getByRole("list", { name: "Por resolver" }).getByRole("listitem");
  const detalle = await fila.getByText("Responda hasta el").boundingBox();
  const boton = await fila.getByRole("link", { name: "Revisar" }).boundingBox();
  expect(boton?.y ?? 0).toBeGreaterThanOrEqual((detalle?.y ?? 0) + (detalle?.height ?? 0));
});

test("EX-10: un solo acceso en ámbar, el primero, y sin principal ninguno", async ({ page }) => {
  const fondos = async () =>
    page
      .getByRole("list", { name: "Lo que más hace" })
      .getByRole("link")
      .evaluateAll((l) => l.map((x) => getComputedStyle(x).backgroundColor));
  await abrir(page, TITULO, "TresAccesosYCuatroCifras");
  const [ambar, ...otros] = await fondos();
  expect(new Set(otros).size).toBe(1);
  expect(otros).not.toContain(ambar);
  await abrir(page, TITULO, "SinPrincipal");
  expect(await fondos()).toEqual([otros[0]]);
});

test("EX-18: con el teclado, una parada por acceso y por tarea, y el nombre dice cómo va", async ({
  page,
}) => {
  await abrir(page, TITULO, "Completo");
  for (const nombre of [
    "Publicar un aviso Le queda 1 este mes",
    "Revisar postulantes 6 esperan respuesta",
    "Ver avisos",
    "Revisar",
    "Contestar",
    "Abrir el aviso",
  ]) {
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: nombre, exact: true })).toBeFocused();
  }
});

test("EX-18: el foco de una tarea va en su botón, sin otro anillo en la fila, y dos «Revisar» se distinguen", async ({
  page,
}) => {
  await abrir(page, TITULO, "DosPorRevisar");
  const filas = page.getByRole("list", { name: "Por resolver" }).getByRole("listitem");
  const botones = filas.getByRole("link", { name: "Revisar", exact: true });
  await expect(botones).toHaveCount(2);
  await expect(botones.nth(0)).toHaveAccessibleDescription(/Limpieza del local/);
  await expect(botones.nth(1)).toHaveAccessibleDescription(/Ayudante de panadería/);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(botones.nth(0)).toBeFocused();
  const contorno = (e: Element) => getComputedStyle(e).outlineStyle;
  expect(await botones.nth(0).evaluate(contorno)).toBe("solid");
  expect(await filas.nth(0).evaluate(contorno)).toBe("none");
});

test("EX-30: la nota de cada cifra cabe en un renglón, también a 375 px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await abrir(page, TITULO, "Completo");
  const nota = page.getByText("Por responder");
  const alto = await nota.evaluate((e) => e.getClientRects().length);
  expect(alto).toBe(1);
  const renglon = await nota.evaluate((e) => Number.parseFloat(getComputedStyle(e).lineHeight));
  expect((await nota.boundingBox())?.height ?? 0).toBeLessThan(renglon * 1.9);
});
