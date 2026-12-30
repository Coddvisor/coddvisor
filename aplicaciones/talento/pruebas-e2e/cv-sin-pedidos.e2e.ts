// RF-TAL-29, RF-TAL-24 (R17, T11): abierto el CV, lo escrito no sale del teléfono. Tras el contador de visitas no sale
// ningún pedido: ni al llenarlo, ni al ir a otra pestaña y volver, ni al bajar el PDF, ni si algo de la página falla, ni al
// cerrarla. Y sin red sigue igual, también el PDF.
//
// Lo que sale se mira en dos sitios. El navegador lo dice todo, también lo que va a otro lugar, menos lo que manda una
// página que se está cerrando: eso solo se ve desde un intermediario entre ella y el servidor.
import { createServer, request } from "node:http";
import type { AddressInfo } from "node:net";
import { texto } from "@coddvisor/textos/cv";
import { expect, type Page, test } from "@playwright/test";
import {
  atras,
  boton,
  datos,
  elegirYSeguir,
  enLaPregunta,
  leerElPdf,
  loDeTodos,
  opcion,
  pregunta,
  propia,
  RUTA,
  rosaHastaElFinal,
  seguir,
} from "./cv-ayudas.ts";
import { ORIGEN } from "./personas.ts";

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

/** Un servidor delante del de verdad, que anota en `llego` cada pedido y lo pasa. */
async function ponerIntermediario(llego: string[]) {
  const web = createServer((q, s) => {
    const donde = new URL(q.url ?? "/", ORIGEN);
    llego.push(`${q.method} ${donde.pathname}`);
    q.pipe(
      request(
        donde,
        { method: q.method ?? "GET", headers: { ...q.headers, host: donde.host } },
        (r) => {
          s.writeHead(r.statusCode ?? 500, r.headers);
          r.pipe(s);
        },
      ).on("error", () => s.destroy()),
    );
  });
  await new Promise<void>((listo) => web.listen(0, "localhost", listo));
  return {
    direccion: `http://localhost:${(web.address() as AddressInfo).port}${RUTA}`,
    quitar() {
      web.closeAllConnections();
      web.close();
    },
  };
}

/** Entra al CV y espera a que cargue entero. */
async function entrar(page: Page, direccion = RUTA) {
  // Playwright se anuncia como un programa, y el contador no lo contaría.
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false });
  });
  await page.goto(direccion);
  if (direccion === RUTA) await page.waitForLoadState("networkidle");
}

test("RF-TAL-29, RF-TAL-24: abierto el CV, llenarlo, ir y volver, bajarlo y que algo falle no manda ningún pedido", async ({
  page,
  context,
}) => {
  test.setTimeout(60_000);
  const salieron: string[] = [];
  // De todo el navegador: también lo que sale de un trabajador, una señal (sendBeacon) o una conexión abierta.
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
    // El navegador de las pruebas nunca esconde la página: se le dice, porque quien mide suele mandar justo ahí.
    const estado = (oculta: boolean) => {
      Object.defineProperty(document, "visibilityState", {
        configurable: true,
        get: () => (oculta ? "hidden" : "visible"),
      });
      Object.defineProperty(document, "hidden", { configurable: true, get: () => oculta });
      document.dispatchEvent(new Event("visibilitychange"));
    };
    window.dispatchEvent(new Event("blur"));
    estado(true);
    estado(false);
    for (const e of ["focus", "online"]) window.dispatchEvent(new Event(e));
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

test("RF-TAL-29, RF-TAL-24: «Mi primer trabajo» tampoco manda ningún pedido, ni al responder cada pregunta", async ({
  page,
  context,
}) => {
  const salieron: string[] = [];
  context.on("request", (r) => salieron.push(`${r.method()} ${new URL(r.url()).pathname}`));
  await entrar(page);
  salieron.length = 0;
  await tocarEmpezar(page);
  await elegirYSeguir(page, texto("talento.cv.antes.todavia"));
  for (const p of datos.primerTrabajo) {
    await pregunta(page, p.pregunta);
    await elegirYSeguir(page, texto("talento.cv.hecho.si"));
    await elegirYSeguir(page, p.tareas[0]?.texto ?? "");
  }
  await propia(page, 1).fill("Cuidé el orden de mi barrio");
  await seguir(page);
  await loDeTodos(page, { celular: "987 654 321" });
  await boton(page, "talento.cv.revisa.seguir").click();
  expect((await bajar(page)).dice).toContain(datos.primerTrabajo[3]?.tareas[0]?.texto);
  expect(salieron).toEqual([]);
});

for (const como of ["cerrar la pestaña", "ir a otra página"])
  test(`RF-TAL-29, RF-TAL-24: al ${como} con el CV lleno y guardado, al servidor no le llega nada`, async ({
    page,
    context,
  }) => {
    test.setTimeout(60_000);
    const llego: string[] = [];
    const intermediario = await ponerIntermediario(llego);
    try {
      await entrar(page, intermediario.direccion);
      // El control: la visita, que es lo último que sale al entrar, pasó por aquí.
      await expect.poll(() => llego).toContain("POST /api/talento/visitas");
      await rosaHastaElFinal(page, tocarEmpezar);
      await boton(page, "talento.cv.guardar.boton").click();
      llego.length = 0;
      const queda = await context.newPage();
      if (como === "cerrar la pestaña") await page.close();
      else await page.goto("about:blank");
      await queda.waitForTimeout(800);
      expect(llego).toEqual([]);
    } finally {
      intermediario.quitar();
    }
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
