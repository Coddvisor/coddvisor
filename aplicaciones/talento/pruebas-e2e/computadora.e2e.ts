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
  await expect(enlaces(page)).toHaveCount(4);
  return leidas;
}

const filas = (page: Page) =>
  page.getByRole("list", { name: texto("talento.postulantes.titulo") }).getByRole("listitem");
// Los enlaces a las fichas, por su dirección: valen con la lista armada de cualquier forma.
const enlaces = (page: Page) => page.locator(`a[href^="/avisos/${e.aviso}/postulaciones/"]`);
const alLado = (page: Page) =>
  page.getByRole("complementary", { name: texto("talento.postulantes.elegida") });
const fichaDe = (id: string) => `/avisos/${e.aviso}/postulaciones/${id}`;

test("RF-TAL-10: a 1280 px ninguna ficha se abre sola", async ({ page }) => {
  const leidas = await enLaLista(page);
  await expect(alLado(page)).toContainText(texto("talento.postulantes.elija"));
  await page.waitForTimeout(800);
  expect(leidas).toEqual([]);
});

test("RF-TAL-10: pasar el puntero por una fila no gasta una lectura; tocarla abre su ficha", async ({
  page,
}) => {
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
  await expect(filas(page)).toHaveCount(4);
  await expect(filas(page).first()).toBeVisible();
});

test("RF-TAL-10: la dirección de antes lleva a la ficha de su aviso, pidiéndola una sola vez", async ({
  page,
}) => {
  const leidas = await enLaLista(page);
  const { id } = e.postulaciones.enviada;
  await page.goto(`/postulaciones/${id}`);
  await expect(page).toHaveURL(`${ORIGEN}${fichaDe(id)}`);
  await expect(page.getByText(e.postulaciones.enviada.persona.name)).toBeVisible();
  expect(leidas).toHaveLength(1);
});

test("RF-TAL-10: en el teléfono, entrar directo a una ficha no pide la lista; se pide al volver a ella", async ({
  page,
}) => {
  await entrarComo(page, e.duena);
  const listas: string[] = [];
  page.on("request", (p) => {
    if (p.url().includes(`/negocio/avisos/${e.aviso}/postulaciones`)) listas.push(p.url());
  });
  await page.goto(fichaDe(e.postulaciones.enviada.id));
  await expect(page.getByText(e.postulaciones.enviada.persona.name)).toBeVisible();
  expect(listas).toEqual([]);
  await page.getByRole("button", { name: texto("talento.postulantes.cerrar_ficha") }).click();
  await expect(enlaces(page)).toHaveCount(4);
  expect(listas).toHaveLength(1);
});

test("RF-TAL-10: en el teléfono la ficha va en un panel, y Escape en su confirmación no lo cierra", async ({
  page,
}) => {
  await entrarComo(page, e.duena);
  await page.goto(`/avisos/${e.aviso}/postulaciones`);
  await page.locator(`a[href="${fichaDe(e.postulaciones.meInteresa.id)}"]`).click();
  const panel = page.getByRole("dialog", { name: texto("talento.postulantes.ficha") });
  await expect(panel).toBeVisible();
  // Con la entrevista aceptada, responder pregunta antes.
  await panel.getByRole("button", { name: texto("talento.postulante.esta_vez_no") }).click();
  await panel.getByRole("radio").first().check();
  await panel.getByRole("button", { name: texto("talento.postulante.enviar_no") }).click();
  const confirmacion = page.getByRole("heading", {
    name: texto("talento.postulante.cancela_entrevista_titulo"),
  });
  await expect(confirmacion).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(confirmacion).toBeHidden();
  await expect(panel).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(page).toHaveURL(`${ORIGEN}/avisos/${e.aviso}/postulaciones`);
});

test("RF-TAL-10: con varias opciones, cada fila dice a cuál postuló, sin gastar lecturas", async ({
  page,
}) => {
  const leidas = await enLaLista(page);
  await expect(filas(page)).toHaveCount(4);
  for (const fila of await filas(page).all())
    await expect(fila).toContainText("S/ 1,300.00 al mes");
  expect(leidas).toEqual([]);
});

test("RF-TAL-10, EX-08: la ficha dice quién es, después su respuesta y después sus datos", async ({
  page,
}) => {
  await enLaLista(page);
  const { id, persona } = e.postulaciones.enviada;
  await page.locator(`a[href="${fichaDe(id)}"]`).click();
  const ficha = alLado(page);
  const nombreDe = ficha.getByRole("heading", { name: persona.name });
  const respuesta = ficha.getByRole("region", { name: texto("talento.postulante.responder") });
  const experiencia = ficha.getByText(texto("talento.publico.experiencia"), { exact: true });
  await expect(nombreDe).toBeVisible();
  const arriba = async (l: typeof nombreDe) => (await l.boundingBox())?.y ?? Number.NaN;
  expect(await arriba(nombreDe)).toBeLessThan(await arriba(respuesta));
  expect(await arriba(respuesta)).toBeLessThan(await arriba(experiencia));
});

const TABLETA_PARADA = { width: 820, height: 1180 } as const;
const TABLETA_ECHADA = { width: 1180, height: 820 } as const;

test("RF-TAL-10: girar la tableta con una ficha abierta no la vuelve a leer", async ({ page }) => {
  await entrarComo(page, e.duena);
  const leidas: string[] = [];
  page.on("request", (p) => {
    if (p.url().endsWith("/leer")) leidas.push(p.url());
  });
  await page.setViewportSize(TABLETA_PARADA);
  await page.goto(fichaDe(e.postulaciones.enviada.id));
  await expect(page.getByText(e.postulaciones.enviada.persona.name)).toBeVisible();
  expect(leidas).toHaveLength(1);
  await page.setViewportSize(TABLETA_ECHADA);
  // La lista, que no se había pedido, llega; la ficha no se pide otra vez.
  await expect(enlaces(page)).toHaveCount(4);
  await page.waitForTimeout(800);
  expect(leidas).toHaveLength(1);
});

test("RF-TAL-10, EX-18: la fila elegida se marca con un filete, no solo con color", async ({
  page,
}) => {
  await enLaLista(page);
  const enlace = page.locator(`a[href="${fichaDe(e.postulaciones.enviada.id)}"]`);
  await enlace.click();
  await expect(enlace).toHaveAttribute("aria-current", "true");
  const sombra = () =>
    enlace.evaluate((a) => getComputedStyle(a.closest("li") as HTMLElement).boxShadow);
  await expect.poll(sombra).not.toBe("none");
});

test("RF-TAL-10, EX-08: en la computadora, las piezas de la ficha al lado van separadas", async ({
  page,
}) => {
  await enLaLista(page);
  await page.locator(`a[href="${fichaDe(e.postulaciones.enviada.id)}"]`).click();
  const ficha = alLado(page);
  const respuesta = ficha.getByRole("region", { name: texto("talento.postulante.responder") });
  const estado = ficha.getByText(texto("talento.situacion_negocio.enviada"), { exact: true });
  const caja = await respuesta.boundingBox();
  const antes = await estado.boundingBox();
  expect((caja?.y ?? 0) - ((antes?.y ?? 0) + (antes?.height ?? 0))).toBeGreaterThanOrEqual(8);
});

test("RF-TAL-10, EX-08: en el teléfono, cerrar la ficha y volver atrás no la abre otra vez", async ({
  page,
}) => {
  await entrarComo(page, e.duena);
  const { id } = e.postulaciones.enviada;
  await page.goto(`/avisos/${e.aviso}/postulaciones`);
  await page.locator(`a[href="${fichaDe(id)}"]`).click();
  const panel = page.getByRole("dialog", { name: texto("talento.postulantes.ficha") });
  await expect(panel).toBeVisible();
  await panel.getByRole("button", { name: texto("talento.postulantes.cerrar_ficha") }).click();
  await expect(panel).toBeHidden();
  await page.goBack();
  await page.waitForTimeout(800);
  await expect(page).not.toHaveURL(`${ORIGEN}${fichaDe(id)}`);
  await expect(panel).toBeHidden();
});

test("RF-TAL-10, EX-08: en el teléfono, «Cerrar» sigue a la vista al bajar por la ficha", async ({
  page,
}) => {
  await entrarComo(page, e.duena);
  await page.goto(fichaDe(e.postulaciones.meInteresa.id));
  const panel = page.getByRole("dialog", { name: texto("talento.postulantes.ficha") });
  const cerrar = panel.getByRole("button", { name: texto("talento.postulantes.cerrar_ficha") });
  await panel
    .getByRole("heading", { name: texto("talento.mis_postulaciones.que_paso") })
    .scrollIntoViewIfNeeded();
  await expect(cerrar).toBeInViewport();
});
