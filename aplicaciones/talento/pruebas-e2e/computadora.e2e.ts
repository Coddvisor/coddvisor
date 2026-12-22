// Postulantes en la computadora (R12, solicitud 6b): a 1280 px la lista y la ficha van lado a lado.
// Ninguna ficha se abre sola ni al pasar el puntero, porque abrir una gasta una lectura del día
// (RF-TAL-10), y el orden es de la más reciente a la más antigua, sin otra forma de ordenar (RF-TAL-21).
import type { PostulacionesDelAviso } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos";
import { expect, type Page, test } from "@playwright/test";
import {
  api,
  type ElencoDelEscenario,
  type Escenario,
  entrarComo,
  sembrarEscenario,
} from "./escenario.ts";
import { ORIGEN, PERSONAS } from "./personas.ts";

const COMPUTADORA = { width: 1280, height: 800 } as const;

const ELENCO_DE_POSTULANTES: ElencoDelEscenario = {
  duena: PERSONAS.duenaPostulantes,
  equipo: PERSONAS.equipoPostulantes,
  enviada: PERSONAS.enviadaPostulantes,
  interesa: PERSONAS.interesaPostulantes,
  proxima: PERSONAS.proximaPostulantes,
  noSigue: PERSONAS.noSiguePostulantes,
  retirada: PERSONAS.retiradaPostulantes,
};

// Una siembra para todo el archivo: la base de la prueba es una sola, y una cuenta ya creada no vuelve a
// nacer. En serie, para que un fallo no siembre otra vez con los mismos correos.
test.describe.configure({ mode: "serial" });
let e: Escenario;
test.beforeAll(async ({ browser }) => {
  const contexto = await browser.newContext({ baseURL: ORIGEN, locale: "es-PE" });
  e = await sembrarEscenario(browser, await contexto.newPage(), ELENCO_DE_POSTULANTES);
  await contexto.close();
});

/** La dueña adentro, en la lista de quienes postulan, con lo que se pide a /leer anotado. */
async function enLaLista(page: Page) {
  await entrarComo(page, e.duena);
  const leidas: string[] = [];
  page.on("request", (p) => {
    if (p.url().endsWith("/leer")) leidas.push(p.url());
  });
  await page.setViewportSize(COMPUTADORA);
  await page.goto(`/avisos/${e.aviso}/postulaciones`);
  await expect(filas(page)).toHaveCount(5);
  return leidas;
}

const filas = (page: Page) =>
  page.getByRole("list", { name: texto("talento.postulantes.titulo") }).getByRole("listitem");
const enlaces = (page: Page) => filas(page).getByRole("link");
const alLado = (page: Page) =>
  page.getByRole("complementary", { name: texto("talento.postulantes.elegida") });
const fichaDe = (id: string) => `/avisos/${e.aviso}/postulaciones/${id}`;

test("RF-TAL-10: a 1280 px ninguna ficha se abre sola", async ({ page }) => {
  test.fail();
  const leidas = await enLaLista(page);
  await expect(alLado(page)).toContainText(texto("talento.postulantes.elija"));
  await page.waitForTimeout(800);
  expect(leidas).toEqual([]);
});

test("RF-TAL-10: pasar el puntero por una fila no gasta una lectura; tocarla abre su ficha", async ({
  page,
}) => {
  test.fail();
  const leidas = await enLaLista(page);
  for (const enlace of await enlaces(page).all()) {
    await enlace.hover();
    await enlace.focus();
  }
  await page.waitForTimeout(800);
  expect(leidas).toEqual([]);
  const { id } = e.postulaciones.enviada;
  await page.locator(`a[href="${fichaDe(id)}"]`).click();
  await expect(page).toHaveURL(`${ORIGEN}${fichaDe(id)}`);
});

test("RF-TAL-21: de la más reciente a la más antigua, sin «Ordenar por», con la ficha al lado", async ({
  page,
}) => {
  test.fail();
  await enLaLista(page);
  const { datos } = await api<PostulacionesDelAviso>(
    page,
    `/api/talento/negocio/avisos/${e.aviso}/postulaciones`,
  );
  const recientes = [...datos.postulaciones]
    .sort((a, b) => b.enviadaEn.localeCompare(a.enviadaEn))
    .map((p) => fichaDe(p.id));
  expect(await enlaces(page).evaluateAll((as) => as.map((a) => a.getAttribute("href")))).toEqual(
    recientes,
  );
  await expect(page.getByRole("combobox")).toHaveCount(0);

  await enlaces(page).first().click();
  await expect(alLado(page).getByRole("heading").first()).toBeVisible();
  await expect(filas(page)).toHaveCount(5);
  await expect(filas(page).first()).toBeVisible();
});
