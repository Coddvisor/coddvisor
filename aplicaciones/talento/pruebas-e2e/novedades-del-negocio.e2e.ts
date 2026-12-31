// RF-TAL-63 y RF-TAL-59 (R56, T18): la campana y Novedades de un negocio, sobre el servidor de verdad: el recorrido de
// Rosa, el de su encargado y el paso de un lado al otro. Lo que pide muchas filas se pone sobre la respuesta: el servidor
// ya lo prueba.
import type { NovedadesDelNegocio } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos/negocio";
import { texto as deNovedades } from "@coddvisor/textos/novedades";
import { type Browser, expect, type Page, test } from "@playwright/test";
import {
  alServidor,
  api,
  type Escenario,
  entrarComo,
  otraPagina,
  perfilDe,
  segundoPaso,
  sembrarEscenario,
  toca,
} from "./escenario.ts";
import { PERSONAS } from "./personas.ts";
import { ponerModo, revisar } from "./revisar.ts";

test.describe.configure({ mode: "serial" });

// Una sola vez: es la misma cuenta de Google cada vez que entra.
const ENCARGADO = perfilDe(PERSONAS.encargadoSusNovedades);
let e: Escenario;
test.beforeAll(async ({ browser }) => {
  test.setTimeout(300_000);
  const duena = await otraPagina(browser);
  e = await sembrarEscenario(browser, duena, {
    duena: PERSONAS.duenaSusNovedades,
    equipo: PERSONAS.equipoSusNovedades,
    enviada: PERSONAS.enviadaSusNovedades,
    interesa: PERSONAS.interesaSusNovedades,
    proxima: PERSONAS.proximaSusNovedades,
    noSigue: PERSONAS.noSigueSusNovedades,
    retirada: PERSONAS.retiradaSusNovedades,
  });
  // Invitar pide el plan con más personas y el segundo paso dado.
  const { correo } = PERSONAS.duenaSusNovedades;
  await alServidor("/__prueba/plan", { correo, plan: "varias_sedes" });
  await segundoPaso(duena, "/api/cuenta");
  await alServidor("/__prueba/app-que-vale", { correo });
  const negocio = await api<{ locales: { id: string }[] }>(duena, "/api/negocio");
  const invitacion = await api<{ enlace: string }>(duena, "/api/negocio/invitaciones", "POST", {
    opId: crypto.randomUUID(),
    correo: PERSONAS.encargadoSusNovedades.correo,
    rol: "encargado",
    localId: negocio.datos.locales[0]?.id,
  });
  expect(invitacion.estado, JSON.stringify(invitacion.datos)).toBe(201);
  const suya = await otraPagina(browser);
  await entrarComo(suya, ENCARGADO);
  const aceptada = await api(suya, "/api/invitaciones/aceptar", "POST", {
    codigo: invitacion.datos.enlace.split("#")[1],
  });
  expect(aceptada.estado, JSON.stringify(aceptada.datos)).toBe(200);
  await suya.context().close();
  await duena.context().close();
});

const campana = (page: Page) => page.getByRole("banner").getByRole("link", { name: /^Novedades/ });
const lista = (page: Page, cual: "por_hacer" | "lo_que_cambio") =>
  page.getByRole("list", { name: deNovedades(`talento.novedades.${cual}`) }).getByRole("listitem");
const titulo = (page: Page) =>
  page.getByRole("heading", { level: 1, name: texto("talento.novedades.titulo") });
const ACEPTO = texto("talento.novedades_del_negocio.entrevista_aceptada.titulo", {
  nombre: "Ana",
});
async function como(browser: Browser, persona: Parameters<typeof entrarComo>[1]) {
  const page = await otraPagina(browser);
  await entrarComo(page, persona);
  return page;
}

test("RF-TAL-63, RF-TAL-58: Rosa lee quién aceptó y lo mismo que en Inicio; al verla y al responder, su campana baja sin recargar", async ({
  browser,
}) => {
  const page = await como(browser, e.duena);
  await page.goto("/negocio/inicio");
  const enInicio = page
    .getByRole("list", { name: texto("talento.inicio_del_negocio.por_resolver") })
    .getByRole("listitem");
  await expect(enInicio).toHaveCount(2);
  const suyas = [
    texto("talento.inicio_del_negocio.esperan.una"),
    texto("talento.inicio_del_negocio.escribieron.una"),
  ];
  for (const [i, dice] of suyas.entries()) await expect(enInicio.nth(i)).toContainText(dice);
  await expect(campana(page)).toHaveText("4");

  await campana(page).click();
  await expect(titulo(page)).toBeVisible();
  await expect(campana(page)).toHaveAttribute("aria-current", "page");
  await expect(lista(page, "por_hacer")).toHaveCount(2);
  for (const [i, dice] of suyas.entries())
    await expect(lista(page, "por_hacer").nth(i)).toContainText(dice);
  const cambios = lista(page, "lo_que_cambio");
  await expect(cambios).toHaveCount(2);
  await expect(cambios.nth(0)).toContainText(ACEPTO);
  await expect(cambios.nth(0)).toContainText("Hoy, sin leer");
  await expect(cambios.nth(1)).toContainText(
    texto("talento.novedades_del_negocio.aviso_aprobado.titulo"),
  );
  // Ni el apellido de quien postuló, ni el local: solo tiene uno.
  await expect(page.getByRole("main")).not.toContainText("Ana de Prueba");
  await expect(campana(page)).toHaveText("2");
  await revisar(page, "Novedades del negocio");

  // Cada fila lleva a donde se resuelve.
  const { id } = e.postulaciones.meInteresa;
  await cambios.nth(0).getByRole("link").click();
  await expect(page).toHaveURL(new RegExp(`/avisos/${e.aviso}/postulaciones/${id}$`));
  await page.goBack();
  await lista(page, "por_hacer").nth(0).getByRole("link").click();
  await expect(page).toHaveURL(new RegExp(`/avisos/${e.aviso}/postulaciones$`));
  await page.goBack();
  await expect(cambios.nth(0)).not.toContainText("sin leer");
  await cambios.nth(1).getByRole("link").click();
  await expect(page).toHaveURL(new RegExp(`/avisos/${e.aviso}$`));

  await toca(page, e.postulaciones.enviada.id, "me_interesa");
  await page.goto("/novedades");
  await expect(lista(page, "por_hacer")).toHaveCount(1);
  await expect(campana(page)).toHaveText("1");
  await page.context().close();
});

test("RF-TAL-18: que la dueña la haya visto no toca el número del encargado", async ({
  browser,
}) => {
  const page = await como(browser, ENCARGADO);
  await page.goto("/avisos");
  await expect(campana(page)).toHaveText("3");
  await campana(page).click();
  await expect(lista(page, "lo_que_cambio").nth(0)).toContainText("sin leer");
  await expect(campana(page)).toHaveText("1");
  await page.context().close();
});

test("RF-TAL-59: al pasar a buscar trabajo, la campana y la página cambian de lado, y nada de uno se ve ni se pide en el otro", async ({
  browser,
}) => {
  const page = await otraPagina(browser);
  await entrarComo(page, e.duena);
  await page.goto("/novedades");
  await expect(lista(page, "por_hacer")).toHaveCount(1);
  const pedidos: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("novedades") && r.url().includes("/api/")) pedidos.push(r.url());
  });
  await page.goto("/cuenta");
  await expect(campana(page)).toHaveText("1");
  await page.getByRole("link", { name: texto("talento.menu.buscar_trabajo") }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(campana(page)).toHaveText("");
  pedidos.length = 0;
  await campana(page).click();
  await expect(
    page.getByRole("heading", { name: deNovedades("talento.novedades.vacio_titulo") }),
  ).toBeVisible();
  await expect(page.getByRole("main")).not.toContainText("Ana");
  expect(pedidos.filter((u) => u.includes("/negocio/"))).toEqual([]);
  // Y de vuelta en su negocio, lo suyo.
  await page.goto("/avisos");
  await expect(campana(page)).toHaveText("1");
  pedidos.length = 0;
  await campana(page).click();
  await expect(lista(page, "por_hacer")).toHaveCount(1);
  expect(pedidos.filter((u) => u.includes("mis-novedades"))).toEqual([]);
  await page.context().close();
});

const LOCALES = [crypto.randomUUID(), crypto.randomUUID()] as const;
const HACE = (dias: number) =>
  new Date(Date.now() - dias * 86_400_000).toISOString().replace("Z", "000Z");
const delAviso = (puesto: string, local: 0 | 1 = 0) => ({
  avisoId: crypto.randomUUID(),
  puesto,
  establecimientoId: LOCALES[local],
});
const deHace = (dias: number, sinLeer: boolean) => ({
  id: crypto.randomUUID(),
  ocurridoEn: HACE(dias),
  sinLeer,
});
const ACEPTADA = {
  tipo: "entrevista_aceptada" as const,
  ...deHace(0, true),
  ...delAviso("Ayudante de panadería"),
  postulacionId: crypto.randomUUID(),
  primerNombre: "Ana",
};
const CANCELADA = {
  tipo: "entrevista_cancelada" as const,
  ...deHace(1, true),
  ...delAviso("Caja", 1),
  postulacionId: crypto.randomUUID(),
  primerNombre: null,
};
const APROBADO = {
  tipo: "aviso_aprobado" as const,
  ...deHace(3, false),
  ...delAviso("Ayudante de panadería"),
};
const LLENA: NovedadesDelNegocio = {
  dias: 30,
  porHacer: {
    total: 24,
    filas: [
      { tipo: "pausado", ...delAviso("Reparto") },
      { tipo: "no_publicado", ...delAviso("Caja", 1), motivo: null },
      {
        tipo: "esperan",
        ...delAviso("Ayudante de panadería"),
        cuantas: 4,
        hasta: null,
        dias: 10,
        zonaHoraria: "America/Lima",
      },
      {
        tipo: "por_vencer",
        ...delAviso("Limpieza del local"),
        diasParaVencer: 1,
        venceEn: HACE(-1),
        zonaHoraria: "America/Lima",
      },
    ],
  },
  loQueCambio: {
    siguiente: null,
    filas: [
      ACEPTADA,
      CANCELADA,
      APROBADO,
      { tipo: "ficha_aprobada", ...deHace(4, false), cambiaNombre: true, cambiaFrase: true },
      { tipo: "ficha_no_aprobada", ...deHace(5, false), cambiaNombre: false, cambiaFrase: true },
      { tipo: "ficha_aprobada", ...deHace(6, false), cambiaNombre: true, cambiaFrase: false },
    ],
  },
};

test("RF-TAL-63, EX-18: cada tipo de fila se lee en claro y en oscuro, a 360, 375 y 1440 y con la letra al doble; con dos locales dice cuál", async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const page = await como(browser, e.duena);
  await page.route("**/api/talento/negocio/novedades/cuenta", (r) =>
    r.fulfill({ json: { cuantas: 10 } }),
  );
  await page.route("**/api/talento/negocio/novedades/vistas", (r) => r.fulfill({ status: 204 }));
  await page.route("**/api/talento/negocio/novedades", (r) => r.fulfill({ json: LLENA }));
  await page.route("**/api/negocio", (r) =>
    r.fulfill({
      json: {
        id: crypto.randomUUID(),
        nombre: "Panadería Trigo Dorado",
        empresa: { identificadorTributario: null, paisCodigo: "PE" },
        locales: ["Principal", "Segundo local"].map((nombre, i) => ({
          id: LOCALES[i],
          nombre,
          direccion: "Calle 1",
          distrito: "Los Olivos",
        })),
      },
    }),
  );
  const ancho = () => page.evaluate(() => document.documentElement.scrollWidth);
  for (const width of [360, 375, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const modo of ["claro", "oscuro"] as const) {
      await page.goto("/novedades");
      await ponerModo(page, modo);
      await expect(campana(page)).toHaveText("9+");
      await revisar(page, `Novedades del negocio con todo, a ${width}, en ${modo}`);
      expect(await ancho(), `a ${width}`).toBeLessThanOrEqual(width);
    }
  }
  const hacer = lista(page, "por_hacer");
  await expect(hacer.nth(0)).toContainText("Principal");
  await expect(hacer.nth(1)).toContainText("Segundo local");
  await expect(
    page.getByRole("link", {
      name: texto("talento.inicio_del_negocio.hay_mas.varias", { n: "20" }),
    }),
  ).toHaveAttribute("href", "/avisos");
  const cambios = lista(page, "lo_que_cambio");
  const enlaces = await cambios
    .getByRole("link")
    .evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  expect(enlaces).toEqual([
    `/avisos/${ACEPTADA.avisoId}/postulaciones/${ACEPTADA.postulacionId}`,
    // Sin nombre no se puede abrir: va a la lista.
    `/avisos/${CANCELADA.avisoId}/postulaciones`,
    `/avisos/${APROBADO.avisoId}`,
    "/negocio",
    "/negocio",
    "/negocio",
  ]);
  await expect(cambios.nth(1)).toContainText(
    texto("talento.novedades_del_negocio.entrevista_cancelada.titulo_sin_nombre"),
  );
  await page.setViewportSize({ width: 360, height: 900 });
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  expect(await ancho()).toBeLessThanOrEqual(360);
  await page.context().close();
});

test("RF-TAL-63, EX-04, EX-20: si el número no llega, la página se ve igual; si Novedades falla, lo dice y deja reintentar", async ({
  browser,
}) => {
  const page = await como(browser, e.duena);
  await page.route("**/api/talento/negocio/novedades/cuenta", () => {});
  await page.goto("/avisos");
  await expect(
    page.getByRole("heading", { level: 1, name: texto("talento.avisos.titulo") }),
  ).toBeVisible();
  await expect(campana(page)).toHaveText("");
  await page.route("**/api/talento/negocio/novedades", (r) => r.abort());
  await campana(page).click();
  const otraVez = page.getByRole("button", { name: texto("talento.error.reintentar") });
  await expect(otraVez).toBeVisible();
  await page.unroute("**/api/talento/negocio/novedades");
  await otraVez.click();
  await expect(lista(page, "por_hacer")).toHaveCount(1);
  await page.context().close();
});
