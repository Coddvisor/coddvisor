// Si en otra pestaña entra otra cuenta, lo que leyó la anterior no vuelve a la vista con «Atrás»
// (RF-TAL-10): la memoria del enrutador se vacía al cambiar quién mira.

import { texto as delNegocio } from "@coddvisor/textos/negocio";
import { texto } from "@coddvisor/textos/pruebas";
import { expect, type Page, test } from "@playwright/test";
import {
  type ElencoDelEscenario,
  type Escenario,
  entrarComo,
  sembrarEscenario,
} from "./escenario.ts";
import { ORIGEN, PERSONAS } from "./personas.ts";
import { prefiereLaLista } from "./postulantes-simulados.ts";

const ELENCO_DE_ATRAS: ElencoDelEscenario = {
  duena: PERSONAS.duenaAtras,
  equipo: PERSONAS.equipoAtras,
  enviada: PERSONAS.enviadaAtras,
  interesa: PERSONAS.interesaAtras,
  proxima: PERSONAS.proximaAtras,
  noSigue: PERSONAS.noSigueAtras,
  retirada: PERSONAS.retiradaAtras,
};

/** El servidor tarda, como en una red lenta: se ve lo que la web pinta antes de que responda. */
// Una siembra para el archivo: en serie, para que un fallo no la repita con los mismos correos.
test.describe.configure({ mode: "serial" });
let e: Escenario;
test.beforeAll(async ({ browser }) => {
  const contexto = await browser.newContext({ baseURL: ORIGEN, locale: "es-PE" });
  e = await sembrarEscenario(browser, await contexto.newPage(), ELENCO_DE_ATRAS);
  await contexto.close();
});

async function redLenta(page: Page) {
  await page.route(/\/api\/talento\//, async (ruta) => {
    await new Promise((r) => setTimeout(r, 4000));
    await ruta.continue();
  });
}

test("RF-TAL-10: tras entrar otra cuenta en otra pestaña, «Atrás» no muestra la ficha que abrió la anterior", async ({
  browser,
}) => {
  test.setTimeout(180_000);
  const contexto = await browser.newContext({
    baseURL: ORIGEN,
    locale: "es-PE",
    viewport: { width: 1280, height: 800 },
  });
  const a = await contexto.newPage();
  await prefiereLaLista(a);
  await entrarComo(a, e.duena);
  const { id, persona } = e.postulaciones.enviada;

  await a.goto(`/avisos/${e.aviso}/postulaciones`);
  await a.locator(`a[href="/avisos/${e.aviso}/postulaciones/${id}"]`).first().click();
  // Su nombre está en la ficha y, desde que se abrió, también en la lista (R41).
  await expect(a.getByRole("heading", { name: persona.name })).toBeVisible();
  await expect(a.getByRole("link", { name: persona.name, exact: true })).toBeVisible();
  // La ficha queda en el historial: de ella se va a otra página por el menú, sin recargar.
  await a
    .getByRole("navigation")
    .first()
    .getByRole("link", { name: texto("talento.avisos.titulo") })
    .click();
  await expect(a.getByText(persona.name)).toHaveCount(0);

  // La misma sesión del navegador pasa a ser de otra cuenta, en otra pestaña.
  const b = await contexto.newPage();
  await entrarComo(b, e.postulaciones.paraLaProxima.persona);

  await redLenta(a);
  await a.bringToFront();
  const releida = a.waitForResponse((r) => r.url().endsWith("/api/cuenta"));
  await a.evaluate(() => window.dispatchEvent(new Event("focus")));
  await releida;
  await a.waitForTimeout(500);
  await a.goBack();
  // Mientras el servidor no responde, no hay nada de la cuenta anterior a la vista.
  for (let i = 0; i < 6; i++) {
    await a.waitForTimeout(250);
    expect(await a.getByText(persona.name).count()).toBe(0);
  }
  await contexto.close();
});

test("RF-TAL-10: tras «Salir» desde Mi cuenta, «Atrás» no muestra la ficha que se había abierto", async ({
  browser,
}) => {
  test.setTimeout(180_000);
  const contexto = await browser.newContext({
    baseURL: ORIGEN,
    locale: "es-PE",
    viewport: { width: 1280, height: 800 },
  });
  const a = await contexto.newPage();
  await prefiereLaLista(a);
  await entrarComo(a, e.duena);
  const { id, persona } = e.postulaciones.enviada;

  await a.goto(`/avisos/${e.aviso}/postulaciones`);
  await a.locator(`a[href="/avisos/${e.aviso}/postulaciones/${id}"]`).first().click();
  // Su nombre está en la ficha y, desde que se abrió, también en la lista (R41).
  await expect(a.getByRole("heading", { name: persona.name })).toBeVisible();
  await expect(a.getByRole("link", { name: persona.name, exact: true })).toBeVisible();
  // Sin recargar la web: por el menú de la cuenta hasta Mi cuenta, y allí «Salir».
  await a.getByRole("button", { name: texto("talento.menu.su_cuenta") }).click();
  await a.getByRole("link", { name: texto("talento.menu.mi_cuenta") }).click();
  await a
    .getByRole("main")
    .getByRole("button", { name: texto("talento.cuenta.salir") })
    .click();
  await expect(a).toHaveURL(`${ORIGEN}/`);

  await redLenta(a);
  // Atrás: Mi cuenta, la ficha y la lista.
  for (let i = 0; i < 3; i++) {
    await a.goBack();
    await a.waitForTimeout(400);
    expect(await a.getByText(persona.name).count()).toBe(0);
  }
  await contexto.close();
});

test("RF-TAL-10, RF-TAL-49: con la lista abierta, al entrar otra cuenta en otra pestaña no queda ningún nombre", async ({
  browser,
}) => {
  test.setTimeout(180_000);
  const contexto = await browser.newContext({
    baseURL: ORIGEN,
    locale: "es-PE",
    viewport: { width: 1280, height: 800 },
  });
  const a = await contexto.newPage();
  await prefiereLaLista(a);
  await entrarComo(a, e.duena);
  await a.goto(`/avisos/${e.aviso}/postulaciones`);
  // A estas tres ya se les respondió: la lista dice sus nombres sin abrir a nadie.
  const nombres = [
    e.postulaciones.meInteresa,
    e.postulaciones.paraLaProxima,
    e.postulaciones.estaVezNo,
  ].map((p) => p.persona.name);
  for (const nombre of nombres) await expect(a.getByRole("link", { name: nombre })).toBeVisible();

  const b = await contexto.newPage();
  await entrarComo(b, e.postulaciones.retirada.persona);
  await redLenta(a);
  await a.bringToFront();
  await a.evaluate(() => window.dispatchEvent(new Event("focus")));
  for (const nombre of nombres) await expect(a.getByText(nombre)).toHaveCount(0);
  await a.waitForTimeout(500);
  for (const nombre of nombres) expect(await a.getByText(nombre).count()).toBe(0);
  await contexto.close();
});

test("RF-TAL-10, RF-TAL-58: si entra otra cuenta con Inicio abierto, el nombre de la próxima entrevista se va", async ({
  browser,
}) => {
  test.setTimeout(180_000);
  const contexto = await browser.newContext({
    baseURL: ORIGEN,
    locale: "es-PE",
    viewport: { width: 1280, height: 800 },
  });
  const a = await contexto.newPage();
  await entrarComo(a, e.duena);
  await a.goto("/negocio/inicio");
  // El escenario deja una entrevista aceptada: su primer nombre es lo único de una persona que hay en Inicio.
  const primerNombre = e.postulaciones.meInteresa.persona.name.split(" ")[0] ?? "";
  expect(primerNombre).not.toBe("");
  const cifras = a.getByRole("list", {
    name: delNegocio("talento.inicio_del_negocio.cifras"),
    exact: true,
  });
  await expect(cifras).toContainText(primerNombre);

  // La misma sesión del navegador pasa a ser de quien postuló, en otra pestaña.
  const b = await contexto.newPage();
  await entrarComo(b, e.postulaciones.paraLaProxima.persona);
  await a.bringToFront();
  await a.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(cifras).toHaveCount(0);

  await contexto.close();
});

test("RF-TAL-10, RF-TAL-58: tras «Salir», «Atrás» a Inicio no muestra el nombre de la próxima entrevista", async ({
  browser,
}) => {
  test.setTimeout(180_000);
  const contexto = await browser.newContext({
    baseURL: ORIGEN,
    locale: "es-PE",
    viewport: { width: 1280, height: 800 },
  });
  const a = await contexto.newPage();
  await entrarComo(a, e.duena);
  await a.goto("/negocio/inicio");
  const cifras = a.getByRole("list", {
    name: delNegocio("talento.inicio_del_negocio.cifras"),
    exact: true,
  });
  await expect(cifras).toBeVisible();
  await a.getByRole("button", { name: texto("talento.menu.su_cuenta") }).click();
  await a.getByRole("link", { name: texto("talento.menu.mi_cuenta") }).click();
  await a
    .getByRole("main")
    .getByRole("button", { name: texto("talento.cuenta.salir") })
    .click();
  await expect(a).toHaveURL(`${ORIGEN}/`);

  await redLenta(a);
  // Atrás: Mi cuenta e Inicio.
  for (let i = 0; i < 2; i++) {
    await a.goBack();
    for (let j = 0; j < 4; j++) {
      await a.waitForTimeout(200);
      expect(await cifras.count()).toBe(0);
    }
  }
  await contexto.close();
});
