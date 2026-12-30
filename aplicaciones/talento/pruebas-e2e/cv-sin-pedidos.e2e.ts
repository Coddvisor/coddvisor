// RF-TAL-29, RF-TAL-24 (R17, T11): abierto el CV, lo escrito no sale del teléfono. Tras el contador de visitas no sale
// ningún pedido: ni al llenarlo, ni al ir a otra pestaña y volver, ni al bajar el PDF, ni si algo de la página falla. Y sin
// red sigue igual, también el PDF.
import { texto } from "@coddvisor/textos/cv";
import { expect, type Page, test } from "@playwright/test";
import {
  atras,
  boton,
  datos,
  elegirYSeguir,
  enLaPregunta,
  leerElPdf,
  opcion,
  RUTA,
  rosaHastaElFinal,
  seguir,
} from "./cv-ayudas.ts";

/** Desde la entrada ya abierta: `empezar` cargaría la página otra vez. */
async function tocarEmpezar(page: Page) {
  await boton(page, "talento.cv.inicio.empezar").click();
  await enLaPregunta(page, "talento.cv.antes.pregunta");
}

async function bajar(page: Page) {
  const [bajada] = await Promise.all([
    page.waitForEvent("download"),
    boton(page, "talento.cv.listo.bajar").click(),
  ]);
  return leerElPdf(bajada);
}

/** Entra al CV y espera a que cargue entero. */
async function entrar(page: Page) {
  // Playwright se anuncia como un programa, y el contador no lo contaría.
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false });
  });
  await page.goto(RUTA);
  await page.waitForLoadState("networkidle");
}

test("RF-TAL-29, RF-TAL-24: abierto el CV, llenarlo, ir y volver, bajarlo y que algo falle no manda ningún pedido", async ({
  page,
  context,
}) => {
  test.setTimeout(60_000);
  const salieron: string[] = [];
  // De todo el navegador: también lo que sale de un trabajador, una señal al cerrar (sendBeacon) o una conexión abierta.
  context.on("request", (r) => salieron.push(`${r.method()} ${new URL(r.url()).pathname}`));
  page.on("websocket", (w) => salieron.push(`WS ${w.url()}`));
  await entrar(page);
  // El control: la visita sí salió, así que esta prueba ve lo que sale.
  expect(salieron.filter((s) => s.startsWith("POST"))).toEqual(["POST /api/talento/visitas"]);
  salieron.length = 0;

  await rosaHastaElFinal(page, tocarEmpezar);
  // Va a otra pestaña y vuelve: el foco y la vista cambian, como al mirar un mensaje.
  const otra = await context.newPage();
  await otra.bringToFront();
  await page.bringToFront();
  await page.evaluate(() => {
    for (const e of ["blur", "focus", "online"]) window.dispatchEvent(new Event(e));
    document.dispatchEvent(new Event("visibilitychange"));
  });
  // Algo de la página falla: nadie se entera por la red.
  await page.evaluate(() => {
    setTimeout(() => {
      throw new Error("algo falló");
    });
    void Promise.reject(new Error("algo más falló"));
  });
  expect((await bajar(page)).dice).toContain("Rosa Quispe Huamán");
  await boton(page, "talento.cv.guardar.boton").click();
  await expect(page.getByText(texto("talento.cv.guardar.guardado"))).toBeVisible();
  await boton(page, "talento.cv.guardar.borrar").click();
  await atras(page);
  await enLaPregunta(page, "talento.cv.revisa.pregunta");
  await page.waitForTimeout(500);
  expect(salieron).toEqual([]);
});

test("RF-TAL-29: abierto y sin red, cambia de oficio y baja el PDF", async ({ page, context }) => {
  test.setTimeout(60_000);
  await entrar(page);
  await context.setOffline(true);
  await rosaHastaElFinal(page, tocarEmpezar);
  await atras(page);
  const que = `${datos.nombres.cocina}, Restaurante de prueba`;
  await page
    .getByRole("button", { name: texto("talento.cv.revisa.corregir_que", { que }), exact: true })
    .click();
  await elegirYSeguir(page, datos.nombres.caja);
  for (let i = 0; i < 2; i++) await seguir(page);
  await enLaPregunta(page, "talento.cv.tareas.pregunta");
  await opcion(page, datos.oficios.caja[1]?.texto ?? "").check();
  await boton(page, "talento.cv.volver_a_mi_cv").click();
  await boton(page, "talento.cv.revisa.seguir").click();
  const { hojas, dice } = await bajar(page);
  expect(hojas).toBe(1);
  expect(dice).toContain(datos.oficios.caja[1]?.texto);
  expect(dice).not.toContain(datos.oficios.cocina[0]?.texto);
});
