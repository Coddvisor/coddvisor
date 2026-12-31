// RF-TAL-63 (R56, T11): la campana de quien busca trabajo y su página, sobre el servidor de verdad. Lo que pide
// muchas postulaciones (varias filas, dos páginas) o una falla se pone sobre la respuesta: el servidor ya lo prueba.
import { texto } from "@coddvisor/textos/pruebas";
import { type Browser, expect, type Page, test } from "@playwright/test";
import {
  api,
  type Escenario,
  enDias,
  entrarComo,
  otraPagina,
  sembrarEscenario,
  toca,
} from "./escenario.ts";
import { PERSONAS } from "./personas.ts";
import { ponerModo, revisar } from "./revisar.ts";

test.describe.configure({ mode: "serial" });

let e: Escenario;
test.beforeAll(async ({ browser }) => {
  test.setTimeout(300_000);
  const duena = await otraPagina(browser);
  e = await sembrarEscenario(browser, duena, {
    duena: PERSONAS.duenaNovedades,
    equipo: PERSONAS.equipoNovedades,
    enviada: PERSONAS.enviadaNovedades,
    interesa: PERSONAS.interesaNovedades,
    proxima: PERSONAS.proximaNovedades,
    noSigue: PERSONAS.noSigueNovedades,
    retirada: PERSONAS.retiradaNovedades,
  });
  await duena.context().close();
});

const campana = (page: Page, nombre: string | RegExp) =>
  page.getByRole("banner").getByRole("link", { name: nombre, exact: true });
const UNA = texto("talento.novedades.campana_una");
const SOLA = texto("talento.novedades.titulo");
const lista = (page: Page, cual: "por_hacer" | "lo_que_cambio") =>
  page.getByRole("list", { name: texto(`talento.novedades.${cual}`) });

async function como(browser: Browser, persona: Parameters<typeof entrarComo>[1]) {
  const page = await otraPagina(browser);
  await entrarComo(page, persona);
  return page;
}

test("RF-TAL-63: el resultado cuenta en la campana, sale «sin leer», y al verlo la campana queda sola", async ({
  browser,
}) => {
  const { persona, id } = e.postulaciones.estaVezNo;
  const page = await como(browser, persona);
  await page.goto("/");
  await expect(campana(page, UNA)).toHaveText("1");
  await campana(page, UNA).click();
  await expect(page.getByRole("heading", { level: 1, name: SOLA })).toBeVisible();
  const fila = lista(page, "lo_que_cambio").getByRole("listitem");
  await expect(fila).toHaveCount(1);
  await expect(fila).toContainText(texto("talento.novedades.esta_vez_no.titulo"));
  await expect(fila).toContainText("Pollería de Prueba S.A.C.");
  await expect(fila).toContainText("Hoy, sin leer");
  await expect(campana(page, SOLA)).toHaveAttribute("aria-current", "page");
  await expect(campana(page, SOLA)).toHaveText("");
  // Sigue diciendo «sin leer» mientras la mira.
  await expect(fila).toContainText("sin leer");
  await revisar(page, "Novedades, con lo que cambió");
  await fila.getByRole("link").click();
  await expect(page).toHaveURL(new RegExp(`/mis-postulaciones/${id}$`));
  await page.goBack();
  await expect(fila).toContainText("Hoy");
  await expect(fila).not.toContainText("sin leer");
  await page.context().close();
});

test("RF-TAL-63, EX-15: la entrevista propuesta sigue contando aunque la vea, y al aceptarla deja de contar sin recargar", async ({
  browser,
}) => {
  const { persona, id } = e.postulaciones.enviada;
  const duena = await como(browser, e.duena);
  await toca(duena, id, "me_interesa");
  const propuesta = await api(
    duena,
    `/api/talento/negocio/postulaciones/${id}/entrevistas`,
    "POST",
    { opId: crypto.randomUUID(), fecha: enDias(2), hora: "10:30", modalidad: "por_llamada" },
  );
  expect(propuesta.estado, JSON.stringify(propuesta.datos)).toBe(201);
  await duena.context().close();
  const page = await como(browser, persona);
  await page.goto("/novedades");
  const fila = lista(page, "por_hacer").getByRole("listitem");
  await expect(fila).toHaveCount(1);
  await expect(fila).toContainText(texto("talento.novedades.entrevista.titulo"));
  await expect(fila).toContainText(/a las \d{2}:\d{2}/);
  await expect(campana(page, UNA)).toHaveText("1");
  await fila.getByRole("link").click();
  await expect(page).toHaveURL(new RegExp(`/mis-postulaciones/${id}$`));
  await expect(campana(page, UNA)).toHaveText("1");
  await page.getByRole("button", { name: texto("talento.entrevista.aceptar") }).click();
  await expect(campana(page, SOLA)).toHaveText("");
  await page.context().close();
});

test("RF-TAL-63, EX-14: sin nada, dice que está todo al día y ofrece buscar trabajos", async ({
  browser,
}) => {
  const page = await como(browser, e.postulaciones.retirada.persona);
  await page.goto("/novedades");
  await expect(
    page.getByRole("heading", { name: texto("talento.novedades.vacio_titulo") }),
  ).toBeVisible();
  await expect(
    page.getByText(texto("talento.novedades.vacio_texto", { dias: "30" })),
  ).toBeVisible();
  await expect(campana(page, SOLA)).toHaveText("");
  await revisar(page, "Novedades, sin nada");
  await page.context().close();
});

test("RF-TAL-63, EX-20, EX-04: si el número no llega, la página se ve igual y la campana va sola; si la página falla, lo dice y deja reintentar", async ({
  browser,
}) => {
  const page = await como(browser, e.postulaciones.paraLaProxima.persona);
  await page.route("**/api/talento/mis-novedades/cuenta", () => {});
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(campana(page, SOLA)).toHaveText("");
  await page.unroute("**/api/talento/mis-novedades/cuenta");
  await page.route("**/api/talento/mis-novedades", (r) => r.abort());
  await campana(page, SOLA).click();
  const otraVez = page.getByRole("button", { name: texto("talento.error.reintentar") });
  await expect(otraVez).toBeVisible();
  await page.unroute("**/api/talento/mis-novedades");
  await otraVez.click();
  await expect(lista(page, "lo_que_cambio").getByRole("listitem")).toHaveCount(1);
  await page.context().close();
});

test("RF-TAL-59: la dueña, del lado de su negocio, no tiene la campana de quien busca trabajo ni se pide su número", async ({
  browser,
}) => {
  const page = await otraPagina(browser);
  const pedidos: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("mis-novedades")) pedidos.push(r.url());
  });
  await entrarComo(page, e.duena);
  await page.goto("/avisos");
  await expect(
    page.getByRole("heading", { level: 1, name: texto("talento.avisos.titulo") }),
  ).toBeVisible();
  await expect(campana(page, /^Novedades/)).toHaveCount(0);
  expect(pedidos).toEqual([]);
  await page.context().close();
});

const HACE = (dias: number) =>
  new Date(Date.now() - dias * 86_400_000).toISOString().replace("Z", "000Z");
const IDS = Array.from({ length: 8 }, () => crypto.randomUUID());
const noticia = (tipo: string, n: number, dias: number, sinLeer: boolean) => ({
  tipo,
  postulacionId: IDS[n],
  puesto: n === 2 ? "Reparto de pedidos a domicilio" : "Ayudante de panadería",
  negocio: n === 3 ? null : "Panadería de Prueba",
  ocurridoEn: HACE(dias),
  sinLeer,
});

test("RF-TAL-63, EX-18, EX-19: con muchas filas se lee en claro y en oscuro, a 360, 375 y 1440 y con la letra al doble, y «Ver más» suma sin perder el «sin leer»", async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const page = await como(browser, e.postulaciones.estaVezNo.persona);
  const entrevista = {
    postulacionId: IDS[7],
    puesto: "Ayudante de cocina",
    negocio: "Pollería de Prueba",
    iniciaEn: new Date(Date.now() + 2 * 86_400_000).toISOString(),
    zonaHoraria: "America/Lima",
  };
  const primera = {
    dias: 30,
    porHacer: { total: 23, filas: [entrevista] },
    loQueCambio: {
      filas: [
        noticia("me_interesa", 1, 0, true),
        noticia("mensaje", 1, 1, true),
        noticia("aviso_cerrado", 2, 2, true),
        noticia("esta_vez_no", 3, 5, false),
        noticia("entrevista_cancelada", 4, 6, false),
        noticia("aviso_vencido", 5, 7, false),
      ],
      siguiente: "la-que-sigue",
    },
  };
  await page.route("**/api/talento/mis-novedades/cuenta", (r) =>
    r.fulfill({ json: { cuantas: 10 } }),
  );
  await page.route("**/api/talento/mis-novedades/vistas", (r) => r.fulfill({ status: 204 }));
  await page.route(/\/api\/talento\/mis-novedades(\?.*)?$/, (r) =>
    r.fulfill({
      json: r.request().url().includes("cursor=")
        ? {
            ...primera,
            loQueCambio: { filas: [noticia("para_la_proxima", 6, 20, true)], siguiente: null },
          }
        : primera,
    }),
  );
  const nombre = texto("talento.novedades.campana_muchas", { cuantas: "9" });
  for (const width of [360, 375, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const modo of ["claro", "oscuro"] as const) {
      await page.goto("/novedades");
      await ponerModo(page, modo);
      await expect(campana(page, nombre)).toHaveText("9+");
      await revisar(page, `Novedades con muchas filas, a ${width}, en ${modo}`);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        `a ${width}`,
      ).toBeLessThanOrEqual(width);
    }
  }
  await expect(
    page.getByRole("link", { name: texto("talento.novedades.hay_mas", { cuantas: "22" }) }),
  ).toHaveAttribute("href", "/mis-postulaciones");
  const filas = lista(page, "lo_que_cambio").getByRole("listitem");
  await page.getByRole("button", { name: texto("talento.novedades.mas") }).click();
  await expect(filas).toHaveCount(7);
  await expect(filas.last()).toContainText("sin leer");
  // «Ver más» se fue: el foco sigue en la primera fila nueva.
  await expect(filas.nth(6).getByRole("link")).toBeFocused();
  // Sin nombre público, la frase no lo inventa; y las fechas van como en todo Coddvisor.
  await expect(filas.nth(3)).toContainText("Esta vez no quedó para");
  await expect(filas.nth(0)).toContainText("Hoy");
  await expect(filas.nth(1)).toContainText("Ayer");
  await expect(filas.nth(2)).toContainText(/\d{2}\/\d{2}\/\d{4}/);
  await page.setViewportSize({ width: 360, height: 900 });
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await page.context().close();
});
