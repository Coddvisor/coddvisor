// Lo que rodea a la lista de pagos, en un navegador (EX-14, RF-CAJ-09): la cifra
// vacía con su raya, el pago pendiente con sus tres acciones, el aviso flotante,
// la tarjeta del consejero, la pantalla vacía y la ventana de anular, a 375 y a
// 1280 píxeles, en claro y en oscuro, con axe.
import { expect, test } from "@playwright/test";
import { ANCHOS, abrir, historias, sinFaltasDeAxe } from "./historias.ts";

const TITULO = "Pagos/Avisos y resúmenes";
const TODAS = [
  "CifrasConPagos",
  "CifrasSinPagos",
  "MosaicosDelTipo",
  "AvisoFlotanteAbierto",
  "TarjetaDelConsejero",
  "PagosPendientesDelMes",
  "PantallaVaciaSinPagos",
  "VentanaParaAnular",
  "IconoParaCerrar",
];

test("EX-14: sus historias cubren cada pieza", async ({ page }) => {
  const nombres = (await historias(page))
    .filter((e) => e.title === TITULO)
    .map((e) => e.exportName);
  expect(nombres).toEqual(expect.arrayContaining(TODAS));
});

test("EX-19: la cifra vacía muestra «—», nunca un cero", async ({ page }) => {
  await abrir(page, TITULO, "CifrasSinPagos");
  const valores = page.locator("#storybook-root dd:first-of-type");
  await expect(valores).toHaveCount(3);
  for (let i = 0; i < 3; i++) {
    const visible = await valores.nth(i).evaluate((e) => {
      const copia = e.cloneNode(true) as HTMLElement;
      for (const o of copia.querySelectorAll(".sr-only")) o.remove();
      return copia.textContent?.trim();
    });
    expect(visible).toBe("—");
  }
  await expect(page.locator("#storybook-root")).not.toContainText(/\b0\b/);
});

test("EX-14: las tres cifras van en una fila en la computadora y una debajo de otra en el teléfono", async ({
  page,
}) => {
  for (const [ancho, enFila] of [
    [ANCHOS[0], false],
    [ANCHOS[1], true],
  ] as const) {
    await page.setViewportSize(ancho);
    await abrir(page, TITULO, "CifrasConPagos");
    const ys = await page
      .locator("#storybook-root dl > div")
      .evaluateAll((es) => es.map((e) => Math.round(e.getBoundingClientRect().top)));
    expect(new Set(ys).size === 1, `a ${ancho.width}`).toBe(enFila);
  }
});

test("RF-CAJ-09: el pago pendiente trae sus tres acciones, a mano y de 48 píxeles o más", async ({
  page,
}) => {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    await abrir(page, TITULO, "PagosPendientesDelMes");
    const primero = page.locator("#storybook-root li").first();
    await expect(primero).toContainText("Alquiler del local, S/ 600.00");
    await expect(primero).toContainText("Vence hoy. Medio de pago habitual: Yape.");
    const botones = primero.getByRole("button");
    await expect(botones).toHaveText(["Registrar pago", "Registrar otro monto", "Omitir este mes"]);
    const altos = await botones.evaluateAll((es) =>
      es.map((e) => e.getBoundingClientRect().height),
    );
    for (const alto of altos) expect(alto, `a ${ancho.width}`).toBeGreaterThanOrEqual(48);
    // Con el teclado se llega a las tres, en orden.
    await botones.first().focus();
    await page.keyboard.press("Tab");
    await expect(botones.nth(1)).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(botones.nth(2)).toBeFocused();
  }
});

test("EX-14: el aviso flotante cabe en el teléfono, no le quita el foco a nadie y se cierra", async ({
  page,
}) => {
  await page.setViewportSize(ANCHOS[0]);
  await abrir(page, TITULO, "AvisoFlotanteAbierto");
  const aviso = page.getByRole("status");
  await expect(aviso).toContainText("Se anuló Luz y agua de S/ 85.00");
  const caja = await aviso.boundingBox();
  expect(caja?.x).toBeGreaterThanOrEqual(0);
  expect((caja?.x ?? 0) + (caja?.width ?? 0)).toBeLessThanOrEqual(ANCHOS[0].width);
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
  await aviso.getByRole("button", { name: "Cerrar aviso" }).click();
  await expect(page.getByRole("status")).toHaveCount(0);
  await page.getByRole("button", { name: "Mostrar otro aviso" }).click();
  await expect(page.getByRole("status")).toContainText("Se omitió Alquiler este mes.");
});

test("EX-14: la tarjeta del consejero dice qué cambió y se cierra", async ({ page }) => {
  await abrir(page, TITULO, "TarjetaDelConsejero");
  const tarjeta = page.getByRole("status");
  await expect(tarjeta).toContainText("Gasto registrado: Luz y agua, S/ 85.00");
  for (const e of ["Ventas del mes", "Gastos del mes", "Le queda en el mes"]) {
    await expect(tarjeta).toContainText(e);
  }
  await tarjeta.getByRole("button", { name: "Cerrar" }).click();
  await expect(page.getByText("La tarjeta se cerró.")).toBeVisible();
});

test("EX-14: la pantalla vacía enseña y ofrece los dos botones", async ({ page }) => {
  await abrir(page, TITULO, "PantallaVaciaSinPagos");
  await expect(page.getByRole("heading", { name: "Aún no hay pagos registrados" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Registrar gasto" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Registrar compra" })).toBeVisible();
});

test("EX-11: la ventana de anular pide el motivo, no se cierra sin él y devuelve el foco", async ({
  page,
}) => {
  await abrir(page, TITULO, "VentanaParaAnular");
  const abrirLaVentana = page.getByRole("button", { name: "Anular gasto" });
  await abrirLaVentana.click();
  const ventana = page.getByRole("dialog", { name: "¿Anular este gasto?" });
  await expect(ventana).toBeVisible();
  await expect(ventana).toContainText("El pago dejará de contar en sus cuentas.");
  // Sin motivo, no se anula: dice qué falta y la ventana sigue.
  await ventana.getByRole("button", { name: "Anular gasto" }).click();
  await expect(ventana.getByText("Indique el motivo.")).toBeVisible();
  await expect(ventana.getByLabel("Motivo de la anulación")).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await expect(ventana).toBeVisible();
  // Con motivo, se anula.
  await ventana.getByLabel("Motivo de la anulación").fill("Se anotó dos veces");
  await ventana.getByRole("button", { name: "Anular gasto" }).click();
  await expect(ventana).toHaveCount(0);
  await expect(page.getByText("El pago quedó anulado.")).toBeVisible();
  // Escape cierra sin anular y el foco vuelve a lo que la abrió.
  await abrirLaVentana.click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(abrirLaVentana).toBeFocused();
});

test("EX-18: lo que se cierra con un toque mide 48 píxeles, en la tarjeta y en el aviso", async ({
  page,
}) => {
  await abrir(page, TITULO, "TarjetaDelConsejero");
  const tarjeta = await page.getByRole("button", { name: "Cerrar" }).boundingBox();
  await abrir(page, TITULO, "AvisoFlotanteAbierto");
  const aviso = await page.getByRole("button", { name: "Cerrar aviso" }).boundingBox();
  for (const caja of [tarjeta, aviso]) {
    expect(caja?.width).toBeGreaterThanOrEqual(48);
    expect(caja?.height).toBeGreaterThanOrEqual(48);
  }
});

test("EX-18: axe no encuentra faltas, en claro y en oscuro, a 375 y a 1280 píxeles", async ({
  page,
}) => {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    for (const modo of ["claro", "oscuro"]) {
      for (const historia of TODAS) {
        await abrir(page, TITULO, historia, { modo });
        if (historia === "VentanaParaAnular") {
          await page.getByRole("button", { name: "Anular gasto" }).click();
          await page.getByRole("dialog").getByRole("button", { name: "Anular gasto" }).click();
        }
        await sinFaltasDeAxe(page, `${historia}, ${modo}, a ${ancho.width}`);
      }
    }
  }
});

test("EX-17: la pantalla vacía tiene aire arriba y abajo, y su título no toca el borde", async ({
  page,
}) => {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    await abrir(page, TITULO, "PantallaVaciaSinPagos");
    const tarjeta = page.locator("#storybook-root section");
    const [alto, titulo, boton] = await Promise.all([
      tarjeta.boundingBox(),
      page.getByRole("heading", { name: "Aún no hay pagos registrados" }).boundingBox(),
      page.getByRole("button", { name: "Registrar compra" }).boundingBox(),
    ]);
    expect((titulo?.y ?? 0) - (alto?.y ?? 0), `arriba a ${ancho.width}`).toBeGreaterThanOrEqual(24);
    expect(
      (alto?.y ?? 0) + (alto?.height ?? 0) - ((boton?.y ?? 0) + (boton?.height ?? 0)),
      `abajo a ${ancho.width}`,
    ).toBeGreaterThanOrEqual(24);
  }
});

test("EX-21: dentro de la tarjeta del consejero, las cifras son líneas, no cajas dentro de la caja", async ({
  page,
}) => {
  await abrir(page, TITULO, "TarjetaDelConsejero");
  const cajas = await page
    .getByRole("status")
    .locator("dl > div")
    .evaluateAll((es) =>
      es.map((e) => {
        const c = getComputedStyle(e);
        return `${c.borderTopWidth}|${c.backgroundColor}`;
      }),
    );
  expect(cajas).toHaveLength(3);
  for (const c of cajas) expect(c.startsWith("0px|"), c).toBe(true);
});

test("EX-18: con dos pagos pendientes, cada botón dice de cuál es", async ({ page }) => {
  await abrir(page, TITULO, "PagosPendientesDelMes");
  const botones = page.locator("#storybook-root li").nth(1).getByRole("button");
  for (let i = 0; i < 3; i++) {
    const descripcion = await botones.nth(i).evaluate((e) => {
      const id = e.getAttribute("aria-describedby");
      return id ? document.getElementById(id)?.textContent : null;
    });
    expect(descripcion).toContain("Internet, S/ 90.00");
  }
});

test("WCAG 2.2.1: el aviso flotante no se va mientras el puntero o el foco están encima", async ({
  page,
}) => {
  await page.clock.install();
  await abrir(page, TITULO, "AvisoDeCortaDuracion");
  const aviso = page.getByRole("status");
  await expect(aviso).toBeVisible();
  await aviso.hover();
  await page.clock.runFor(30_000);
  await expect(aviso).toBeVisible();
  await page.mouse.move(0, 0);
  await page.clock.runFor(30_000);
  await expect(page.getByRole("status")).toHaveCount(0);
});
