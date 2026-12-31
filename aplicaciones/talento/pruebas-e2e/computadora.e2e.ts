// Postulantes en la computadora (R12, solicitud 6b): a 1280 px la lista y la ficha van lado a lado.
// Ninguna ficha se abre sola ni al pasar el puntero, porque abrir una gasta una lectura del día
// (RF-TAL-10), y el orden es de la más reciente a la más antigua, sin otra forma de ordenar (RF-TAL-21).
import type { PostulacionesDelAviso } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos/negocio";
import { expect, type Page, test } from "@playwright/test";
import {
  api,
  type ElencoDelEscenario,
  type Escenario,
  entrarComo,
  otraPagina,
  sembrarEscenario,
} from "./escenario.ts";
import { ORIGEN, PERSONAS } from "./personas.ts";
import { prefiereLaLista } from "./postulantes-simulados.ts";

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

/** La dueña adentro, que prefiere la lista a las columnas, donde están quienes postulan, con lo que se pide a /leer anotado. */
async function enLaLista(page: Page) {
  await prefiereLaLista(page);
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
  page
    .getByRole("table", { name: texto("talento.postulantes.titulo") })
    .getByRole("row")
    .filter({ has: page.locator("a") });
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
  await page
    .locator(`a[href="${fichaDe(id)}"]`)
    .first()
    .click();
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
  await expect(
    page.getByRole("heading", { name: e.postulaciones.enviada.persona.name }),
  ).toBeVisible();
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
  await expect(
    page.getByRole("heading", { name: e.postulaciones.enviada.persona.name }),
  ).toBeVisible();
  expect(listas).toEqual([]);
  await page.getByRole("button", { name: texto("talento.postulantes.cerrar_ficha") }).click();
  // En el celular abre en Nuevos: la suya, que se acaba de abrir, sigue ahí, con su nombre y su «Ver».
  await expect(
    page
      .getByRole("tabpanel")
      .getByRole("link", { name: e.postulaciones.enviada.persona.name, exact: true }),
  ).toBeVisible();
  // Una vez: las de cada etapa con cuántas son, y las de todas juntas.
  expect(listas.map((u) => new URL(u).search).sort()).toEqual(["", "?por=etapa"]);
});

test("RF-TAL-10: en el teléfono la ficha va en un panel, y Escape en su confirmación no lo cierra", async ({
  page,
}) => {
  await entrarComo(page, e.duena);
  await page.goto(`/avisos/${e.aviso}/postulaciones`);
  await page
    .getByRole("tab", { name: new RegExp(`^${texto("talento.postulantes.etapa.entrevista")} `) })
    .click();
  await page
    .locator(`a[href="${fichaDe(e.postulaciones.meInteresa.id)}"]`)
    .first()
    .click();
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

test("RF-TAL-10: cada fila dice la opción a la que postuló, por su identificador, y si no se sabe no la dice", async ({
  page,
}) => {
  // Todas postularon a la primera (S/ 1,300.00). Aquí una pasa a la segunda y otra a una que ya no está.
  await page.route(`**/negocio/avisos/${e.aviso}/postulaciones*`, async (r) => {
    const resp = await r.fetch();
    const cuerpo = await resp.json();
    // Las de cada etapa llegan aparte y van como están: aquí se mira la lista con todas.
    if ("etapas" in cuerpo) return r.fulfill({ response: resp, json: cuerpo });
    const datos = cuerpo as PostulacionesDelAviso;
    const publica = await page.request.get(`/api/talento/publico/avisos/${e.aviso}`);
    const { opciones } = (await publica.json()) as { opciones: { id: string }[] };
    const [una, otra] = datos.postulaciones;
    if (una) una.opcionId = opciones[1]?.id ?? "";
    if (otra) otra.opcionId = crypto.randomUUID();
    await r.fulfill({ response: resp, json: datos });
  });
  const leidas = await enLaLista(page);
  await expect(filas(page).nth(0)).toContainText("S/ 60.00 por día");
  await expect(filas(page).nth(1)).not.toContainText("por semana");
  await expect(filas(page).nth(2)).toContainText("S/ 1,300.00 al mes");
  expect(leidas).toEqual([]);
});

test("RF-TAL-10: si el aviso quedó después con una sola opción, la fila no dice ese sueldo", async ({
  page,
}) => {
  const conUna = (json: { opciones: object[] }) => ({
    ...json,
    opciones: [{ ...json.opciones[0], id: crypto.randomUUID(), sueldo: "2000.00" }],
  });
  for (const ruta of [
    new RegExp(`/api/talento/avisos/${e.aviso}$`),
    new RegExp(`/api/talento/publico/avisos/${e.aviso}$`),
  ])
    await page.route(ruta, async (r) => {
      const resp = await r.fetch();
      await r.fulfill({ response: resp, json: conUna(await resp.json()) });
    });
  await enLaLista(page);
  await expect(filas(page)).toHaveCount(4);
  for (const fila of await filas(page).all()) await expect(fila).not.toContainText("por semana");
});

test("RF-TAL-10, EX-08: la ficha dice quién es, después su respuesta y después sus datos", async ({
  page,
}) => {
  await enLaLista(page);
  const { id, persona } = e.postulaciones.enviada;
  await page
    .locator(`a[href="${fichaDe(id)}"]`)
    .first()
    .click();
  const ficha = alLado(page);
  const nombreDe = ficha.getByRole("heading", { name: persona.name });
  const respuesta = ficha.getByRole("region", { name: texto("talento.postulante.responder") });
  const experiencia = ficha.getByText(texto("talento.copia.escribio"), { exact: true });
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
  await prefiereLaLista(page);
  await page.setViewportSize(TABLETA_PARADA);
  await page.goto(fichaDe(e.postulaciones.enviada.id));
  await expect(
    page.getByRole("heading", { name: e.postulaciones.enviada.persona.name }),
  ).toBeVisible();
  expect(leidas).toHaveLength(1);
  await page.setViewportSize(TABLETA_ECHADA);
  // La lista, que no se había pedido, llega, en la etapa en que estaba; la ficha no se pide otra vez.
  await expect(
    page.getByRole("tab", { name: new RegExp(`^${texto("talento.postulantes.etapa.todas")} `) }),
  ).toHaveText(`${texto("talento.postulantes.etapa.todas")}4`);
  await expect(filas(page)).toHaveCount(1);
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
    enlace.evaluate((a) => getComputedStyle(a.closest("tr") as HTMLElement).boxShadow);
  await expect.poll(sombra).not.toBe("none");
});

test("RF-TAL-10, EX-08: en la computadora, las piezas de la ficha al lado van separadas", async ({
  page,
}) => {
  await enLaLista(page);
  await page
    .locator(`a[href="${fichaDe(e.postulaciones.enviada.id)}"]`)
    .first()
    .click();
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
  await page
    .locator(`a[href="${fichaDe(id)}"]`)
    .first()
    .click();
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

test("RF-TAL-10: al elegir a otra persona, su ficha al lado empieza arriba", async ({ page }) => {
  await enLaLista(page);
  await page.setViewportSize({ width: 1280, height: 500 });
  await page
    .locator(`a[href="${fichaDe(e.postulaciones.meInteresa.id)}"]`)
    .first()
    .click();
  const lado = alLado(page);
  await expect(lado.getByText(e.postulaciones.meInteresa.persona.name)).toBeVisible();
  await lado.evaluate((a) => a.scrollTo(0, a.scrollHeight));
  expect(await lado.evaluate((a) => a.scrollTop)).toBeGreaterThan(0);
  await page
    .locator(`a[href="${fichaDe(e.postulaciones.enviada.id)}"]`)
    .first()
    .click();
  await expect(lado.getByText(e.postulaciones.enviada.persona.name)).toBeAttached();
  await expect.poll(() => lado.evaluate((a) => a.scrollTop)).toBe(0);
});

test("RF-TAL-10, EX-04: si la lista no se puede volver a leer, lo dice y deja reintentar", async ({
  page,
}) => {
  await entrarComo(page, e.duena);
  await page.goto(fichaDe(e.postulaciones.enviada.id));
  const panel = page.getByRole("dialog", { name: texto("talento.postulantes.ficha") });
  const cerrar = panel.getByRole("button", { name: texto("talento.postulantes.cerrar_ficha") });
  await cerrar.click();
  await expect(page.getByRole("tabpanel").getByRole("link").first()).toHaveText(
    e.postulaciones.enviada.persona.name,
  );
  await page
    .locator(`a[href="${fichaDe(e.postulaciones.enviada.id)}"]`)
    .first()
    .click();
  await expect(panel).toBeVisible();
  // La lista se vuelve a leer tras responder; aquí esa lectura falla.
  await page.route(`**/negocio/avisos/${e.aviso}/postulaciones*`, (r) => r.abort());
  // Sin responder de verdad: las pruebas que siguen la necesitan como está.
  await page.route("**/toques", (r) => r.fulfill({ json: {} }));
  await panel.getByRole("button", { name: texto("talento.postulante.me_interesa") }).click();
  await expect(panel.getByText(texto("talento.postulante.respondida"))).toBeVisible();
  await cerrar.click();
  await expect(page.getByText(texto("identidad.errores.sin_red"))).toBeVisible();
  await expect(page.getByRole("button", { name: texto("talento.error.reintentar") })).toBeVisible();
});

test("RF-TAL-10, RF-TAL-18: si la lista que faltaba ya no existe para la cuenta, la página lo dice", async ({
  page,
}) => {
  await entrarComo(page, e.duena);
  await page.goto(fichaDe(e.postulaciones.enviada.id));
  const panel = page.getByRole("dialog", { name: texto("talento.postulantes.ficha") });
  await expect(panel).toBeVisible();
  await page.route(`**/negocio/avisos/${e.aviso}/postulaciones*`, (r) =>
    r.fulfill({ status: 404, json: { clave: "identidad.errores.no_encontrado" } }),
  );
  await panel.getByRole("button", { name: texto("talento.postulantes.cerrar_ficha") }).click();
  await expect(
    page.getByRole("heading", { name: texto("talento.no_existe.titulo") }),
  ).toBeVisible();
});

test("RF-TAL-10: en el teléfono, con la red lenta, tocar una fila y luego otra: «Cerrar» vuelve a la lista", async ({
  page,
}) => {
  await entrarComo(page, e.duena);
  await page.goto(`/avisos/${e.aviso}/postulaciones`);
  await page.route("**/postulaciones/*/leer", async (r) => {
    await new Promise((f) => setTimeout(f, 700));
    await r.continue().catch(() => {});
  });
  const { enviada, paraLaProxima } = e.postulaciones;
  // Las dos están en etapas distintas: se tocan en la pestaña que las tiene a todas.
  await page
    .getByRole("tab", { name: new RegExp(`^${texto("talento.postulantes.etapa.todas")} `) })
    .click();
  await page
    .locator(`a[href="${fichaDe(enviada.id)}"]`)
    .first()
    .click();
  await page.waitForTimeout(150);
  await page
    .locator(`a[href="${fichaDe(paraLaProxima.id)}"]`)
    .first()
    .click();
  const panel = page.getByRole("dialog", { name: texto("talento.postulantes.ficha") });
  await expect(panel.getByRole("heading", { name: paraLaProxima.persona.name })).toBeVisible();
  await panel.getByRole("button", { name: texto("talento.postulantes.cerrar_ficha") }).click();
  await page.waitForTimeout(1500);
  await expect(panel).toBeHidden();
  await expect(page).toHaveURL(`${ORIGEN}/avisos/${e.aviso}/postulaciones`);
});

test("RF-TAL-12: si se pasa a otra ficha y la respuesta no entra, se dice, y no se lee otra vez a nadie", async ({
  page,
}) => {
  const leidas = await enLaLista(page);
  const { enviada, estaVezNo } = e.postulaciones;
  await page
    .locator(`a[href="${fichaDe(enviada.id)}"]`)
    .first()
    .click();
  const boton = alLado(page).getByRole("button", {
    name: texto("talento.postulante.me_interesa"),
  });
  await expect(boton).toBeVisible();
  // Otra persona del negocio ya respondió: el servidor lo dice cuando ya se está en la otra ficha.
  let soltar = () => {};
  const retenida = new Promise<void>((r) => {
    soltar = r;
  });
  await page.route(`**/${enviada.id}/toques`, async (r) => {
    await retenida;
    await r.fulfill({ status: 409, json: { clave: "talento.errores.postulacion_cambio" } });
  });
  await boton.click();
  await page
    .locator(`a[href="${fichaDe(estaVezNo.id)}"]`)
    .first()
    .click();
  await expect(alLado(page).getByText(estaVezNo.persona.name)).toBeVisible();
  const antes = leidas.length;
  soltar();
  await expect(
    page.getByText(
      texto("talento.postulante.no_se_envio", {
        nombre: enviada.persona.name,
        motivo: texto("talento.errores.postulacion_cambio"),
      }),
    ),
  ).toBeVisible();
  expect(leidas).toHaveLength(antes);
});

// Las que siguen cambian el escenario: van al final.
test("RF-TAL-12: responder y pasar a otra ficha pone al día la fila sin volver a leer a la otra persona", async ({
  page,
}) => {
  const leidas = await enLaLista(page);
  const { enviada, estaVezNo } = e.postulaciones;
  const enlace = page.locator(`a[href="${fichaDe(enviada.id)}"]`);
  await enlace.click();
  await page.route(`**/${enviada.id}/toques`, async (r) => {
    await new Promise((f) => setTimeout(f, 1200));
    await r.continue();
  });
  await alLado(page)
    .getByRole("button", { name: texto("talento.postulante.me_interesa") })
    .click();
  await page
    .locator(`a[href="${fichaDe(estaVezNo.id)}"]`)
    .first()
    .click();
  await expect(alLado(page).getByText(estaVezNo.persona.name)).toBeVisible();
  const antes = leidas.length;
  await expect(
    filas(page)
      .filter({ has: enlace })
      .getByText(texto("talento.situacion_negocio.me_interesa"), { exact: true }),
  ).toBeVisible();
  expect(leidas).toHaveLength(antes);
});

test("RF-TAL-14: abrir la ficha no le quita a la fila «Entrevista cancelada»", async ({
  browser,
  page,
}) => {
  const { id, persona, entrevista } = e.postulaciones.meInteresa;
  const suya = await otraPagina(browser);
  await entrarComo(suya, persona);
  const mia = await api<{ entrevista: { version: number } }>(
    suya,
    `/api/talento/mis-postulaciones/${id}`,
  );
  const r = await api(suya, `/api/talento/entrevistas/${entrevista}/cancelar`, "POST", {
    opId: crypto.randomUUID(),
    version: mia.datos.entrevista.version,
  });
  expect(r.estado, JSON.stringify(r.datos)).toBe(200);
  await suya.context().close();

  await enLaLista(page);
  const enlace = page.locator(`a[href="${fichaDe(id)}"]`);
  const cancelada = filas(page)
    .filter({ has: enlace })
    .getByText(texto("talento.postulantes.entrevista_cancelada"));
  await expect(cancelada).toBeVisible();
  await enlace.click();
  await expect(alLado(page).getByText(persona.name)).toBeVisible();
  await page.waitForTimeout(500);
  await expect(cancelada).toBeVisible();
});

test("RF-TAL-09, RF-TAL-21: la que retira su postulación sale de la lista al volver a leerla", async ({
  browser,
  page,
}) => {
  await enLaLista(page);
  // La más antigua de las cuatro retira la suya mientras la dueña mira la lista.
  const { id, persona } = e.postulaciones.enviada;
  const suya = await otraPagina(browser);
  await entrarComo(suya, persona);
  const { datos } = await api<{ situacion: string }>(suya, `/api/talento/mis-postulaciones/${id}`);
  const r = await api(suya, `/api/talento/mis-postulaciones/${id}/retirar`, "POST", {
    opId: crypto.randomUUID(),
    desde: datos.situacion,
  });
  expect(r.estado, JSON.stringify(r.datos)).toBe(200);
  await suya.context().close();

  // La dueña responde a otra: la lista se vuelve a leer.
  await page
    .locator(`a[href="${fichaDe(e.postulaciones.meInteresa.id)}"]`)
    .first()
    .click();
  await alLado(page)
    .getByRole("button", { name: texto("talento.postulante.para_la_proxima") })
    .click();
  await expect(filas(page)).toHaveCount(3);
  await expect(page.locator(`a[href="${fichaDe(id)}"]`)).toHaveCount(0);
});
