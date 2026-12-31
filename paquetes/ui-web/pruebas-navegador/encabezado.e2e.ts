// El encabezado en un navegador (EX-08, EX-10, EX-18): sin faltas de axe en claro ni en oscuro, a 375 y a
// 1280 px; «Volver» se toca en sus 48 px, sin que el título le tape un borde; en el teléfono las acciones van a todo el ancho y en la computadora
// junto al título; la portada es oscura también en el modo claro, y su franja muestra los siete tonos en
// los dos modos (R36).
import { expect, type Page, test } from "@playwright/test";
import { ANCHOS, abrir, sinFaltasDeAxe } from "./historias.ts";

const TITULO = "Marco/Encabezado";
const PORTADAS = ["Portada", "PortadaBaja", "PortadaDeUnaPersona"];

test("EX-18: sin faltas de axe, en claro y en oscuro, a 375 y a 1280", async ({ page }) => {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    for (const nombre of ["Completo", "SoloElTitulo", ...PORTADAS])
      for (const modo of ["claro", "oscuro"]) {
        await abrir(page, TITULO, nombre, { modo });
        await sinFaltasDeAxe(page, `${nombre}, en ${modo}, a ${ancho.width}`);
      }
  }
});

test("EX-18: «Volver» se toca en sus 48 px, de borde a borde, también sobre el título de una portada", async ({
  page,
}) => {
  for (const [historia, nombre, destino] of [
    ["Completo", "Volver a su cuenta", "#cuenta"],
    ["PortadaBaja", "Volver a los trabajos", "#trabajos"],
  ] as const)
    for (const ancho of [{ width: 320, height: 700 }, { width: 800, height: 700 }, ...ANCHOS]) {
      await page.setViewportSize(ancho);
      await abrir(page, TITULO, historia);
      const caja = await page.getByRole("link", { name: nombre }).boundingBox();
      if (!caja) throw new Error(`${historia}: «Volver» no se pinta`);
      expect(caja.height).toBeGreaterThanOrEqual(48);
      // Medir la caja no basta: el título podría estar encima. Se toca a 2 px de cada borde y en el medio.
      for (const dy of [2, caja.height / 2, caja.height - 2]) {
        await page.evaluate(() => {
          window.location.hash = "";
        });
        await page.mouse.click(caja.x + caja.width / 2, caja.y + dy);
        await expect
          .poll(() => new URL(page.url()).hash, {
            message: `${historia}, a ${ancho.width}, en ${dy} de ${caja.height}`,
          })
          .toBe(destino);
      }
    }
});

test("EX-08: en el teléfono las acciones van a todo el ancho; en la computadora, junto al título", async ({
  page,
}) => {
  await abrir(page, TITULO, "Completo");
  const titulo = page.getByRole("heading", { level: 1 });
  const accion = page.getByRole("button", { name: "Invitar a alguien" });
  const enTelefono = await accion.boundingBox();
  const fila = await titulo.evaluate((h) => h.parentElement?.getBoundingClientRect().width ?? 0);
  expect(enTelefono?.width).toBe(fila);
  await page.setViewportSize({ width: 1280, height: 800 });
  const t = await titulo.boundingBox();
  const a = await accion.boundingBox();
  expect(a?.x ?? 0).toBeGreaterThan((t?.x ?? 0) + (t?.width ?? 0));
});

test("RF-TAL-66, EX-08: el título y su bajada van juntos, y la acción, a la derecha de los dos y centrada; en el teléfono, debajo", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await abrir(page, TITULO, "Completo");
  const titulo = page.getByRole("heading", { level: 1 });
  const bajada = page.getByText("Lo que publicó su negocio", { exact: false });
  const accion = page.getByRole("button", { name: "Invitar a alguien" });
  const cajas = async () => {
    const [t, b, a] = [
      await titulo.boundingBox(),
      await bajada.boundingBox(),
      await accion.boundingBox(),
    ];
    if (!t || !b || !a) throw new Error("algo del encabezado no se pinta");
    return { t, b, a };
  };
  const letra = (e: Element) => Number.parseFloat(getComputedStyle(e).fontSize);
  const enTelefono = await cajas();
  expect(await titulo.evaluate(letra)).toBe(24);
  expect(enTelefono.b.y - (enTelefono.t.y + enTelefono.t.height)).toBeLessThanOrEqual(4);
  expect(enTelefono.a.y).toBeGreaterThanOrEqual(enTelefono.b.y + enTelefono.b.height);
  await page.setViewportSize({ width: 1440, height: 900 });
  const { t, b, a } = await cajas();
  expect(await titulo.evaluate(letra)).toBe(30);
  expect(b.y - (t.y + t.height)).toBeLessThanOrEqual(4);
  expect(a.x).toBeGreaterThan(b.x + b.width - 1);
  const centroDeLosDos = (t.y + b.y + b.height) / 2;
  expect(Math.abs(a.y + a.height / 2 - centroDeLosDos)).toBeLessThanOrEqual(1);
});

test("EX-22: la portada de una persona se titula como su página, y su nombre es lo que más se ve", async ({
  page,
}) => {
  await abrir(page, TITULO, "PortadaDeUnaPersona");
  const titulo = page.getByRole("heading");
  await expect(titulo).toHaveCount(1);
  await expect(titulo).toHaveText("Mi cuenta");
  const nombre = page.getByText("Ana Flores Rojas", { exact: true });
  const letra = (e: Element) => Number.parseFloat(getComputedStyle(e).fontSize);
  expect(await nombre.evaluate(letra)).toBeGreaterThan(1.5 * (await titulo.evaluate(letra)));
});

test("EX-08: la portada es oscura también en el modo claro", async ({ page }) => {
  for (const nombre of PORTADAS) {
    await abrir(page, TITULO, nombre, { modo: "claro" });
    const bloque = page.locator("#storybook-root [data-tema='oscuro']").first();
    await expect(bloque).toBeVisible();
    const fondo = await bloque.evaluate((e) => getComputedStyle(e).backgroundColor);
    const pagina = await page.evaluate(
      () => getComputedStyle(document.documentElement).backgroundColor,
    );
    expect(fondo, nombre).not.toBe(pagina);
  }
});

/** Los colores de la portada, de arriba abajo, en una columna de la pantalla: uno por cada cambio. */
async function coloresDeArribaAbajo(page: Page, x: number, desde: number, hasta: number) {
  const foto = await page.screenshot({ clip: { x, y: desde, width: 1, height: hasta - desde } });
  return page.evaluate(
    async (datos) => {
      const imagen = await createImageBitmap(await (await fetch(datos)).blob());
      const lienzo = new OffscreenCanvas(imagen.width, imagen.height);
      const pincel = lienzo.getContext("2d");
      if (!pincel) throw new Error("sin lienzo");
      pincel.drawImage(imagen, 0, 0);
      const { data } = pincel.getImageData(0, 0, imagen.width, imagen.height);
      const colores: string[] = [];
      for (let i = 0; i < data.length; i += 4) {
        const color = `${data[i]},${data[i + 1]},${data[i + 2]}`;
        if (colores.at(-1) !== color) colores.push(color);
      }
      return colores;
    },
    `data:image/png;base64,${foto.toString("base64")}`,
  );
}

test("EX-17, RF-TAL-19: al pie de la portada se ven los siete tonos de la franja, en claro y en oscuro", async ({
  page,
}) => {
  for (const nombre of PORTADAS)
    for (const modo of ["claro", "oscuro"]) {
      const donde = `${nombre}, en ${modo}`;
      await abrir(page, TITULO, nombre, { modo });
      const tonos = page.locator("[data-portada] > [aria-hidden='true'] > span");
      await expect(tonos, donde).toHaveCount(7);
      const vistos = new Set<string>();
      for (const tono of await tonos.all()) {
        const caja = await tono.boundingBox();
        if (!caja) throw new Error(`${donde}: un tono no se pinta`);
        expect(caja.height, donde).toBe(4);
        expect(caja.width, donde).toBeGreaterThan(40);
        // Lo que se pinta de verdad: el bloque, la línea que los separa y el tono, que son tres colores.
        const x = Math.round(caja.x + caja.width / 2);
        const [bloque, linea, elTono] = await coloresDeArribaAbajo(
          page,
          x,
          caja.y - 6,
          caja.y + caja.height,
        );
        expect(linea, `${donde}: la línea se ve contra el bloque`).not.toBe(bloque);
        expect(elTono, `${donde}: el tono se ve contra la línea`).toBeTruthy();
        vistos.add(elTono as string);
      }
      expect(vistos.size, donde).toBe(7);
    }
});

test("EX-18: con colores forzados, la franja de la portada se va entera, sin dejar sus líneas vacías", async ({
  page,
}) => {
  const franja = page.locator("[data-portada] > [aria-hidden='true']");
  for (const nombre of PORTADAS) {
    await page.emulateMedia({ forcedColors: "none" });
    await abrir(page, TITULO, nombre);
    await expect(franja, nombre).toBeVisible();
    await page.emulateMedia({ forcedColors: "active" });
    await expect(franja, nombre).toBeHidden();
  }
});

test("EX-08: la portada alta pone a un lado lo que explica la página solo en la computadora, y a 320 px nada se sale", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const nombre of PORTADAS) {
    await abrir(page, TITULO, nombre);
    const ancho = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(ancho, nombre).toBeLessThanOrEqual(320);
  }
  await abrir(page, TITULO, "Portada");
  const pasos = page.getByText("Registre su negocio", { exact: true });
  await expect(pasos).toBeHidden();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(pasos).toBeVisible();
  const titulo = await page.getByRole("heading", { level: 1 }).boundingBox();
  const lado = await pasos.boundingBox();
  expect(lado?.x ?? 0).toBeGreaterThan((titulo?.x ?? 0) + (titulo?.width ?? 0));
});

test("EX-08, EX-18: el de un negocio lleva sus iniciales y la firma, que no se anuncian, y su título es solo el de la página", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 800 });
  for (const modo of ["claro", "oscuro"]) {
    await abrir(page, "Marco/Encabezado", "DeUnNegocio", { modo });
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Mi negocio");
    await expect(
      page.locator("[data-con-luz] span[aria-hidden=true]", { hasText: /^PT$/ }),
    ).toBeVisible();
    // La firma: los siete tonos, todos del mismo ancho.
    const tonos = page.locator("[data-con-luz] [aria-hidden=true] > span:empty");
    await expect(tonos).toHaveCount(7);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      375,
    );
    await sinFaltasDeAxe(page, `De un negocio, en ${modo}`);
  }
});
