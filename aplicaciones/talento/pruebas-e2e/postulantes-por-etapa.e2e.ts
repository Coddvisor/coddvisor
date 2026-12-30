// R41, Postulantes por etapa (RF-TAL-49, RF-TAL-10, RF-TAL-12, EX-08, EX-18, EX-22): la lista con sus pestañas en el
// celular, las columnas en la computadora, «Responder» desde la tarjeta, el menú y el cambio de aviso. Con el servidor
// simulado (postulantes-simulados.ts) lo que cuesta armar; el recorrido con el de verdad está en postulantes-recorrido.e2e.ts.
import AxeBuilder from "@axe-core/playwright";
import { texto as t } from "@coddvisor/textos/negocio";
import { expect, type Locator, type Page, test } from "@playwright/test";
import {
  DISTRITO,
  haceDias,
  otraPersonaRespondio,
  type Postulante,
  PUESTO,
  postulante,
  prefiereLaLista,
  responderle,
  type Servidor,
  servirPostulantes,
} from "./postulantes-simulados.ts";

const etapa = (clave: string) => t(`talento.postulantes.etapa.${clave}`);
const pestana = (page: Page, clave: string) =>
  page.getByRole("tab", { name: new RegExp(`^${etapa(clave)} `) });
const tabla = (page: Page) =>
  page.getByRole("table", { name: t("talento.postulantes.titulo"), exact: true });
const filas = (page: Page) => tabla(page).getByRole("rowheader");
/** Las tarjetas de una etapa, en su columna o en su pestaña. */
const tarjetas = (donde: Page | Locator, clave: string) =>
  donde.getByRole("list", { name: etapa(clave), exact: true }).locator(":scope > li");
/** Lo que dice una tarjeta arriba, y lo que la abre. */
const suTitulo = (tarjeta: Locator) => tarjeta.getByRole("link").first();
const cerrarLaFicha = (page: Page) =>
  page.getByRole("button", { name: t("talento.postulantes.cerrar_ficha"), exact: true }).click();
const abrir = async (page: Page, s: Servidor) => {
  await page.goto(`/avisos/${s.aviso}/postulaciones`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(PUESTO);
};
const sinFaltasDeAxe = async (page: Page, donde: string) => {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
    donde,
  ).toEqual([]);
};

/** Las de la panadería de Rosa: cuatro nuevas, una de ellas suya de antes, y una en cada etapa de después. */
const deRosa = (): Postulante[] => [
  postulante("Carlos Mendoza", "nuevos", { enviadaEn: haceDias(0) }),
  postulante("Ana Torres", "nuevos", { enviadaEn: haceDias(1) }),
  postulante("Jorge Rojas", "nuevos", { enviadaEn: haceDias(3) }),
  postulante("Rosa Quispe", "nuevos", { enviadaEn: haceDias(4), esSuya: true }),
  postulante("Lucía Paredes", "me_interesan", { enviadaEn: haceDias(5) }),
  postulante("Marco Huamán", "entrevista", { enviadaEn: haceDias(6) }),
  postulante("Sara Quispe", "para_la_proxima", { enviadaEn: haceDias(7) }),
];

test("RF-TAL-49, RF-TAL-10, EX-18: en el celular, cada pestaña dice cuántas tiene y ninguna sin abrir dice quién es", async ({
  page,
}) => {
  const s = await servirPostulantes(page, deRosa());
  await abrir(page, s);
  // Abre en Nuevos, que es a quienes falta responder.
  await expect(pestana(page, "nuevos")).toHaveAttribute("aria-selected", "true");
  for (const [clave, n] of [
    ["todas", 7],
    ["nuevos", 4],
    ["me_interesan", 1],
    ["entrevista", 1],
    ["para_la_proxima", 1],
    ["esta_vez_no", 0],
  ] as const)
    await expect(pestana(page, clave), clave).toHaveText(`${etapa(clave)}${n}`);
  // Cerradas solo aparece si hay alguien.
  await expect(page.getByRole("tab")).toHaveCount(6);
  const nuevas = tarjetas(page, "nuevos");
  await expect(nuevas).toHaveCount(4);
  for (const p of s.personas.filter((x) => !x.abierta))
    await expect(page.getByRole("main")).not.toContainText(p.nombre);
  // Cuándo postuló, hace cuánto espera y a qué opción; de la más reciente a la más antigua.
  await expect(nuevas.nth(0)).toContainText(t("talento.postulantes.tarjeta_hoy"));
  await expect(nuevas.nth(0)).toContainText(t("talento.postulantes.espera_hoy"));
  await expect(nuevas.nth(1)).toContainText(t("talento.postulantes.espera_ayer"));
  await expect(nuevas.nth(2)).toContainText(t("talento.postulantes.espera", { n: "3" }));
  await expect(nuevas.nth(2)).toContainText("1,250.00");
  // La suya, de antes de sumarse al equipo: se ve, y no se abre.
  await expect(nuevas.nth(3).getByRole("link")).toHaveCount(0);
  await expect(nuevas.nth(3)).toContainText(t("talento.postulantes.es_suya_texto"));
  // Sin abrir, solo se puede abrir: responder viene después de conocerla (RF-TAL-10).
  await expect(nuevas.nth(0).getByRole("button")).toHaveCount(0);
  await expect(
    nuevas.nth(0).getByRole("link", { name: t("talento.postulantes.abrir"), exact: false }),
  ).toHaveText(t("talento.postulantes.abrir"));
  // Una etapa sin nadie lo dice.
  await pestana(page, "esta_vez_no").click();
  await expect(page.getByRole("tabpanel")).toContainText(
    t("talento.postulantes.nadie_en_la_etapa"),
  );
  await sinFaltasDeAxe(page, "la lista en el celular");
  expect(
    s.personas.reduce((n, p) => n + p.lecturas, 0),
    "mirar no gasta lecturas",
  ).toBe(0);
});

test("RF-TAL-10, RF-TAL-49: abierta, su tarjeta dice su nombre, sigue en su etapa y verla ahí no gasta otra lectura", async ({
  page,
}) => {
  const s = await servirPostulantes(page, deRosa());
  await abrir(page, s);
  const ana = tarjetas(page, "nuevos").nth(1);
  await suTitulo(ana).click();
  await expect(page.getByRole("heading", { level: 2, name: "Ana Torres" })).toBeVisible();
  await cerrarLaFicha(page);
  // Con el nombre llegan sus datos y un botón por cada respuesta.
  await expect(ana).toContainText("Ana Torres");
  await expect(ana).toContainText(DISTRITO);
  await expect(toqueA(page, "Ana Torres", "me_interesa")).toBeVisible();
  await expect(pestana(page, "nuevos")).toHaveText(`${etapa("nuevos")}4`);
  // Al volver a entrar, otro día o en otro equipo, su nombre viene con la lista.
  await page.reload();
  await expect(ana).toContainText("Ana Torres");
  await expect(page.getByRole("main")).not.toContainText("Carlos Mendoza");
  expect(s.personas.map((p) => p.lecturas)).toEqual([0, 1, 0, 0, 0, 0, 0]);
});

test("RF-TAL-49, RF-TAL-21: cada etapa sigue por páginas, y su cantidad las cuenta todas desde el principio", async ({
  page,
}) => {
  const nuevas = Array.from({ length: 5 }, (_, i) =>
    postulante(`Persona ${i}`, "nuevos", { enviadaEn: haceDias(i) }),
  );
  const s = await servirPostulantes(page, [...nuevas, postulante("Otra", "me_interesan")], {
    porPagina: 2,
  });
  await abrir(page, s);
  await expect(pestana(page, "nuevos")).toHaveText(`${etapa("nuevos")}5`);
  const mas = page.getByRole("button", { name: t("talento.postulantes.mas") });
  for (const n of [2, 4]) {
    await expect(tarjetas(page, "nuevos")).toHaveCount(n);
    await mas.click();
  }
  await expect(tarjetas(page, "nuevos")).toHaveCount(5);
  await expect(mas).toHaveCount(0);
  const adonde = await tarjetas(page, "nuevos").evaluateAll((ls) =>
    ls.map((l) => l.querySelector("a")?.getAttribute("href")?.split("/").at(-1)),
  );
  expect(adonde).toEqual(nuevas.map((p) => p.id));
});

test("RF-TAL-49: con un servidor de antes, que no sabe las etapas, se ve la lista de siempre", async ({
  page,
}) => {
  const s = await servirPostulantes(page, deRosa(), { deAntes: true });
  await abrir(page, s);
  await expect(tarjetas(page, "todas")).toHaveCount(7);
  await expect(page.getByRole("tab")).toHaveCount(0);
});

test("RF-TAL-49, RF-TAL-10: si nadie postuló se ve lo de siempre, y sin permiso de revisar se dice", async ({
  page,
}) => {
  const s = await servirPostulantes(page, []);
  await abrir(page, s);
  await expect(page.getByRole("main")).toContainText(t("talento.postulantes.vacio"));
  await expect(page.getByRole("tab")).toHaveCount(0);
  s.revisa = false;
  await page.reload();
  await expect(page.getByRole("alert")).toContainText(t("talento.errores.sin_permiso_revisar"));
});

test("EX-04, RF-TAL-49: sin internet, la pantalla dice que no pudo leer y ofrece reintentar", async ({
  page,
}) => {
  const s = await servirPostulantes(page, deRosa());
  await abrir(page, s);
  // La ficha abierta avisa que cambió algo, y al leer otra vez se cortó la conexión.
  await page.route("**/postulaciones?por=etapa", (r) => r.abort());
  const lucia = s.personas[4] as Postulante;
  await pestana(page, "me_interesan").click();
  lucia.situacion = "para_la_proxima";
  lucia.etapa = "para_la_proxima";
  await suTitulo(tarjetas(page, "me_interesan").first()).click();
  await expect(page.getByRole("heading", { level: 2, name: lucia.nombre })).toBeVisible();
  await cerrarLaFicha(page);
  const otraVez = page.getByRole("button", { name: t("talento.error.reintentar") });
  await expect(otraVez).toBeVisible();
  await page.unroute("**/postulaciones?por=etapa");
  await otraVez.click();
  await expect(pestana(page, "para_la_proxima")).toHaveText(`${etapa("para_la_proxima")}2`);
  await expect(otraVez).toHaveCount(0);
});

// ---------- Las columnas, en la computadora ----------

const columna = (page: Page, clave: string) =>
  page.getByRole("region", { name: etapa(clave), exact: false }).filter({
    has: page.getByRole("heading", { level: 2, name: new RegExp(`^${etapa(clave)} `) }),
  });
const comoVer = (page: Page, vista: string) =>
  page.getByRole("radio", { name: t(`talento.postulantes.vista.${vista}`) });
const verEnColumnas = (page: Page) => comoVer(page, "columnas").check({ force: true });
const COMPUTADORA = { width: 1280, height: 900 };

test("RF-TAL-49, EX-08: en la computadora se elige entre lista y columnas, y volver a entrar abre la misma vista", async ({
  page,
}) => {
  await page.setViewportSize(COMPUTADORA);
  const s = await servirPostulantes(page, deRosa());
  await abrir(page, s);
  await expect(comoVer(page, "columnas")).toBeChecked();
  await expect(tarjetas(columna(page, "nuevos"), "nuevos")).toHaveCount(4);
  await expect(tabla(page)).toHaveCount(0);
  // En las columnas no se pide además la lista entera.
  expect(s.pedidos).toEqual(["?por=etapa"]);
  // Con el teclado: las píldoras se recorren con las flechas (EX-18). En la lista, sí: están todas.
  await comoVer(page, "columnas").focus();
  await page.keyboard.press("ArrowRight");
  await expect(filas(page)).toHaveCount(7);
  expect(s.pedidos).toEqual(["?por=etapa", "?por=etapa", ""]);
  await page.reload();
  await expect(comoVer(page, "lista")).toBeChecked();
  await expect(filas(page)).toHaveCount(7);
  await verEnColumnas(page);
  await page.reload();
  await expect(tarjetas(columna(page, "me_interesan"), "me_interesan")).toHaveCount(1);
});

test("RF-TAL-49, RF-TAL-10, EX-18: cada columna dice su etapa, cuántas tiene y sus tarjetas; una vacía lo dice", async ({
  page,
}) => {
  await page.setViewportSize(COMPUTADORA);
  const s = await servirPostulantes(page, [
    ...deRosa(),
    postulante("Pedro Díaz", "cerradas", { enviadaEn: haceDias(9), abierta: false }),
  ]);
  await abrir(page, s);
  for (const [clave, n] of [
    ["nuevos", 4],
    ["me_interesan", 1],
    ["entrevista", 1],
    ["para_la_proxima", 1],
    ["esta_vez_no", 0],
    ["cerradas", 1],
  ] as const) {
    await expect(columna(page, clave).getByRole("heading"), clave).toHaveText(
      `${etapa(clave)} ${n}`,
    );
    await expect(tarjetas(columna(page, clave), clave), clave).toHaveCount(n);
  }
  await expect(columna(page, "esta_vez_no")).toContainText(
    t("talento.postulantes.nadie_en_la_etapa"),
  );
  await expect(columna(page, "nuevos")).not.toContainText("Carlos");
  await expect(columna(page, "me_interesan")).toContainText("Lucía Paredes");
  await expect(columna(page, "entrevista")).toContainText("Marco Huamán");
  await expect(columna(page, "nuevos")).toContainText(t("talento.postulantes.es_suya"));
  // Con seis columnas, a 1280 y a 1024 px, la página no se corre de lado: se corre el tablero.
  for (const width of [1280, 1024]) {
    await page.setViewportSize({ width, height: 900 });
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(sobra, `a ${width}`).toBeLessThanOrEqual(0);
    await sinFaltasDeAxe(page, `las columnas a ${width}`);
  }
});

test("RF-TAL-49, EX-08: en las columnas la ficha se abre en un panel, y las columnas siguen detrás", async ({
  page,
}) => {
  for (const width of [1280, 1024]) {
    await page.setViewportSize({ width, height: 900 });
    const s = await servirPostulantes(page, deRosa());
    await abrir(page, s);
    const primera = columna(page, "nuevos").getByRole("link").first();
    await primera.focus();
    await page.keyboard.press("Enter");
    const panel = page.getByRole("dialog", { name: t("talento.postulantes.ficha") });
    await expect(panel.getByRole("heading", { name: "Carlos Mendoza" })).toBeVisible();
    await expect(columna(page, "me_interesan")).toBeAttached();
    // Escape la cierra, y el foco vuelve a su tarjeta, que ya dice quién es.
    await page.keyboard.press("Escape");
    await expect(panel).toHaveCount(0);
    await expect(primera).toBeFocused();
    await expect(primera).toHaveText("Carlos Mendoza");
    await page.unrouteAll({ behavior: "ignoreErrors" });
  }
});

test("RF-TAL-49, EX-08: en la lista la ficha se abre al lado; al pasar a columnas se cierra, y en el celular no hay columnas", async ({
  page,
}) => {
  await page.setViewportSize(COMPUTADORA);
  const s = await servirPostulantes(page, deRosa());
  await abrir(page, s);
  await comoVer(page, "lista").check({ force: true });
  await filas(page).nth(4).getByRole("link").click();
  await expect(page.getByRole("heading", { level: 2, name: "Lucía Paredes" })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(filas(page)).toHaveCount(7);
  await verEnColumnas(page);
  await expect(page).toHaveURL(new RegExp(`/avisos/${s.aviso}/postulaciones$`));
  await expect(tarjetas(columna(page, "nuevos"), "nuevos")).toHaveCount(4);
  // Con las columnas elegidas, una ventana angosta muestra las pestañas, y no ofrece cambiar.
  await page.setViewportSize({ width: 375, height: 812 });
  await pestana(page, "nuevos").click();
  await expect(tarjetas(page, "nuevos")).toHaveCount(4);
  await expect(comoVer(page, "columnas")).toHaveCount(0);
});

// ---------- «Responder» desde la tarjeta ----------

const responderA = (page: Page, nombre: string) =>
  page.getByRole("button", { name: t("talento.postulantes.responder_a", { nombre }) });
/** El botón de una respuesta en la tarjeta de una persona. */
const toqueA = (page: Page, nombre: string, toque: string) =>
  page.getByRole("button", {
    name: t("talento.postulantes.toque_a", { toque: t(`talento.postulante.${toque}`), nombre }),
    exact: true,
  });
const elDialogo = (page: Page, nombre: string) =>
  page.getByRole("dialog", { name: t("talento.postulantes.responder_a", { nombre }) });
const respuesta = (page: Page, toque: string) =>
  page.getByRole("dialog").getByRole("button", { name: t(`talento.postulante.${toque}`) });
/** Las de Rosa, con dos de las nuevas ya abiertas otro día. */
const conDosAbiertas = () => {
  const personas = deRosa();
  for (const p of personas.slice(0, 2)) p.abierta = true;
  return personas;
};

test("RF-TAL-49, RF-TAL-12: una abierta otro día se responde desde su tarjeta sin gastar lecturas, y pasa a su etapa con las dos cantidades", async ({
  page,
}) => {
  await page.setViewportSize(COMPUTADORA);
  const s = await servirPostulantes(page, conDosAbiertas());
  await abrir(page, s);
  // Solo las que quedan: ni en la que nadie abrió, ni en la suya, ni en la ya respondida.
  for (const [nombre, toques] of [
    ["Ana Torres", ["me_interesa", "para_la_proxima", "esta_vez_no"]],
    ["Lucía Paredes", ["para_la_proxima", "esta_vez_no"]],
    ["Marco Huamán", ["para_la_proxima", "esta_vez_no"]],
    ["Sara Quispe", []],
  ] as const) {
    const suya = page
      .getByRole("listitem")
      .filter({ has: page.getByRole("link", { name: nombre, exact: true }) });
    await expect(suya.getByRole("button"), nombre).toHaveCount(toques.length);
    for (const toque of toques) await expect(toqueA(page, nombre, toque)).toBeVisible();
  }
  // Un solo toque: no pregunta nada (RF-TAL-12).
  await toqueA(page, "Ana Torres", "me_interesa").focus();
  await page.keyboard.press("Enter");
  await expect(columna(page, "me_interesan")).toContainText("Ana Torres");
  await expect(columna(page, "nuevos")).not.toContainText("Ana Torres");
  await expect(columna(page, "nuevos").getByRole("heading")).toHaveText(`${etapa("nuevos")} 3`);
  await expect(columna(page, "me_interesan").getByRole("heading")).toHaveText(
    `${etapa("me_interesan")} 2`,
  );
  await expect(
    page.getByText(t("talento.postulantes.respuesta_enviada", { nombre: "Ana Torres" })),
  ).toBeVisible();
  // El foco queda en quien ocupó su lugar, para seguir con la siguiente persona.
  await expect(suTitulo(tarjetas(columna(page, "nuevos"), "nuevos").nth(1))).toBeFocused();
  expect(s.toques).toMatchObject([{ toque: "me_interesa", motivo: null, version: 1 }]);
  expect(s.personas.reduce((n, p) => n + p.lecturas, 0)).toBe(0);
});

test("RF-TAL-49, RF-TAL-12, EX-18: en el celular, «Esta vez no» pide su motivo, y la tarjeta sale de su pestaña", async ({
  page,
}) => {
  const s = await servirPostulantes(page, conDosAbiertas());
  await abrir(page, s);
  const boton = toqueA(page, "Carlos Mendoza", "esta_vez_no");
  expect((await boton.boundingBox())?.height).toBeGreaterThanOrEqual(48);
  await boton.click();
  await expect(elDialogo(page, "Carlos Mendoza")).toBeVisible();
  await sinFaltasDeAxe(page, "el diálogo del motivo");
  const enviar = page.getByRole("button", { name: t("talento.postulante.enviar_no") });
  await enviar.click();
  await expect(page.getByText(t("talento.postulante.elija_motivo"))).toBeVisible();
  expect(s.toques).toEqual([]);
  await page.getByRole("radio", { name: t("talento.motivos.otra_persona") }).check();
  await enviar.click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(tarjetas(page, "nuevos")).toHaveCount(3);
  await expect(page.getByRole("tabpanel")).not.toContainText("Carlos Mendoza");
  await expect(pestana(page, "esta_vez_no")).toHaveText(`${etapa("esta_vez_no")}1`);
  await expect(pestana(page, "todas")).toHaveText(`${etapa("todas")}7`);
  // La tarjeta ya no está en esta pestaña: el foco va a la que ocupó su lugar.
  await expect(suTitulo(tarjetas(page, "nuevos").first())).toBeFocused();
  expect(s.toques).toMatchObject([{ toque: "esta_vez_no", motivo: "otra_persona" }]);
});

test("RF-TAL-49, EX-04: una respuesta que no salió no mueve la tarjeta, lo dice, y se puede mandar otra vez", async ({
  page,
}) => {
  const s = await servirPostulantes(page, conDosAbiertas(), { alResponder: (r) => r.abort() });
  await abrir(page, s);
  await toqueA(page, "Ana Torres", "para_la_proxima").click();
  const dialogo = elDialogo(page, "Ana Torres");
  await expect(dialogo.getByRole("alert")).toContainText(t("identidad.errores.sin_red"));
  await expect(pestana(page, "nuevos")).toHaveText(`${etapa("nuevos")}4`);
  s.alResponder = null;
  await respuesta(page, "para_la_proxima").click();
  await expect(dialogo).toHaveCount(0);
  await expect(pestana(page, "nuevos")).toHaveText(`${etapa("nuevos")}3`);
  // El mismo pedido, con su mismo número: si el primero hubiera llegado, no contaría dos veces.
  const numeros = s.toques.map((x) => (x as { opId: string }).opId);
  expect(numeros).toHaveLength(2);
  expect(new Set(numeros).size).toBe(1);
});

test("RF-TAL-49, RF-TAL-12: si otra persona del equipo respondió antes, se dice y se ve dónde quedó", async ({
  page,
}) => {
  const s = await servirPostulantes(page, conDosAbiertas(), {
    alResponder: otraPersonaRespondio("para_la_proxima"),
  });
  await abrir(page, s);
  await toqueA(page, "Ana Torres", "me_interesa").click();
  const dialogo = elDialogo(page, "Ana Torres");
  await expect(dialogo.getByRole("alert")).toContainText(t("talento.postulantes.ya_respondida"));
  await expect(dialogo).toContainText(
    t("talento.postulantes.ahora_esta_en", { etapa: etapa("para_la_proxima") }),
  );
  await expect(respuesta(page, "me_interesa")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(pestana(page, "para_la_proxima")).toHaveText(`${etapa("para_la_proxima")}2`);
  await expect(pestana(page, "me_interesan")).toHaveText(`${etapa("me_interesan")}1`);
  await expect(toqueA(page, "Ana Torres", "me_interesa")).toHaveCount(0);

  // Y si respondió antes de tocar el botón, se sabe al tocarlo, y no sale nada.
  responderle(s.personas[0] as Postulante, "esta_vez_no");
  await toqueA(page, "Carlos Mendoza", "me_interesa").click();
  await expect(elDialogo(page, "Carlos Mendoza").getByRole("alert")).toContainText(
    t("talento.postulantes.ya_respondida"),
  );
  // Y al cerrar, la lista ya lo sabe.
  await expect(elDialogo(page, "Carlos Mendoza")).toContainText(
    t("talento.postulantes.ahora_esta_en", { etapa: etapa("esta_vez_no") }),
  );
  await page.keyboard.press("Escape");
  await expect(toqueA(page, "Carlos Mendoza", "me_interesa")).toHaveCount(0);
  await expect(pestana(page, "nuevos")).toHaveText(`${etapa("nuevos")}2`);
  expect(s.toques).toHaveLength(1);
});

test("RF-TAL-14, RF-TAL-49: responder a quien tiene entrevista pregunta antes, porque la cancela", async ({
  page,
}) => {
  const s = await servirPostulantes(page, deRosa());
  await abrir(page, s);
  await pestana(page, "entrevista").click();
  await expect(toqueA(page, "Marco Huamán", "me_interesa")).toHaveCount(0);
  await toqueA(page, "Marco Huamán", "para_la_proxima").click();
  const pregunta = page
    .getByRole("alertdialog")
    .or(page.getByRole("dialog", { name: t("talento.postulante.cancela_entrevista_titulo") }));
  await expect(pregunta).toBeVisible();
  expect(s.toques).toEqual([]);
  await page.getByRole("button", { name: t("talento.postulante.cancela_entrevista_si") }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(pestana(page, "entrevista")).toHaveText(`${etapa("entrevista")}0`);
  expect(s.toques).toMatchObject([{ entrevista: { version: 1 } }]);
});

test("RF-TAL-49: responder desde la ficha también la pasa de columna y cambia las dos cantidades", async ({
  page,
}) => {
  await page.setViewportSize(COMPUTADORA);
  const s = await servirPostulantes(page, deRosa());
  await abrir(page, s);
  await columna(page, "nuevos").getByRole("link").first().click();
  await respuesta(page, "me_interesa").click();
  await expect(page.getByText(t("talento.postulante.respondida"))).toBeVisible();
  await cerrarLaFicha(page);
  await expect(columna(page, "me_interesan")).toContainText("Carlos Mendoza");
  await expect(columna(page, "nuevos").getByRole("heading")).toHaveText(`${etapa("nuevos")} 3`);
});

// ---------- El menú y el cambio de aviso ----------

const otroAviso = (puesto: string, esperanRespuesta: number, publicadoEn = haceDias(2)) => ({
  id: crypto.randomUUID(),
  establecimientoId: crypto.randomUUID(),
  puesto,
  situacion: "publicado" as const,
  publicadoEn,
  esperanRespuesta,
});
const enElMenu = (page: Page) =>
  page.getByRole("navigation").getByRole("link", { name: t("talento.postulantes.titulo") });
const selector = (page: Page) => page.getByLabel(t("talento.postulantes.aviso"), { exact: true });

test("RF-TAL-49, EX-22, EX-26: «Postulantes» del menú abre el aviso que dice el servidor, y el menú y la pestaña del navegador dicen lo mismo", async ({
  page,
}) => {
  const s = await servirPostulantes(page, deRosa(), { otros: [otroAviso("Cajera", 1)] });
  for (const tamano of [{ width: 375, height: 812 }, COMPUTADORA]) {
    await page.setViewportSize(tamano);
    await page.goto("/cuenta");
    await page.goto(`/avisos/${s.otros[0]?.id}/postulaciones`);
    await enElMenu(page).click();
    await expect(page).toHaveURL(new RegExp(`/avisos/${s.aviso}/postulaciones$`));
    // El título es el puesto, como en la maqueta; el menú y la pestaña del navegador dicen «Postulantes».
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(PUESTO);
    await expect(enElMenu(page)).toHaveAttribute("aria-current", "page");
    await expect(page).toHaveTitle(new RegExp(t("talento.postulantes.titulo")));
    await expect(tarjetas(page, "nuevos")).toHaveCount(4);
    // «Atrás» vuelve a donde estaba, no a la dirección de paso del menú.
    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`/avisos/${s.otros[0]?.id}/postulaciones$`));
  }
});

test("RF-TAL-49, RF-TAL-18: sin ningún aviso, el menú lleva a Mis avisos; quien no revisa no lo ve", async ({
  page,
}) => {
  const s = await servirPostulantes(page, []);
  await page.route("**/api/talento/negocio/postulantes", (r) =>
    r.fulfill({ json: { avisos: [] } }),
  );
  await page.goto("/postulantes");
  await expect(page).toHaveURL(/\/avisos(\?|$)/);
  await expect(enElMenu(page)).toHaveCount(1);
  s.revisa = false;
  await page.reload();
  await expect(page.getByRole("navigation").getByRole("link").first()).toBeVisible();
  await expect(enElMenu(page)).toHaveCount(0);
});

test("RF-TAL-49: con un servidor de antes, el menú lleva a Mis avisos y no a un error", async ({
  page,
}) => {
  await servirPostulantes(page, deRosa(), { deAntes: true });
  await page.goto("/postulantes");
  await expect(page).toHaveURL(/\/avisos(\?|$)/);
});

test("RF-TAL-49, EX-18: se cambia a otro aviso desde aquí, y el foco sigue en el selector", async ({
  page,
}) => {
  const s = await servirPostulantes(page, deRosa(), {
    otros: [
      otroAviso("Cajera", 2, "2026-12-01T15:00:00Z"),
      otroAviso("Cajera", 0, "2026-11-20T15:00:00Z"),
    ],
  });
  await abrir(page, s);
  await expect(selector(page).locator("option")).toHaveText([
    t("talento.postulantes.aviso_esperan", { aviso: PUESTO, n: "4" }),
    // Dos del mismo puesto se distinguen por su fecha.
    t("talento.postulantes.aviso_esperan", {
      aviso: t("talento.postulantes.aviso_del", { puesto: "Cajera", fecha: "01/12/2026" }),
      n: "2",
    }),
    t("talento.postulantes.aviso_del", { puesto: "Cajera", fecha: "20/11/2026" }),
  ]);
  await sinFaltasDeAxe(page, "con el selector");
  await selector(page).selectOption(s.otros[0]?.id ?? "");
  await expect(page).toHaveURL(new RegExp(`/avisos/${s.otros[0]?.id}/postulaciones$`));
  await expect(page.getByRole("main")).toContainText(t("talento.postulantes.vacio"));
  await expect(selector(page)).toBeFocused();
  await page.goBack();
  await expect(tarjetas(page, "nuevos")).toHaveCount(4);
});

test("RF-TAL-49: con un solo aviso no hay a cuál cambiar", async ({ page }) => {
  const s = await servirPostulantes(page, deRosa());
  await abrir(page, s);
  await expect(tarjetas(page, "nuevos")).toHaveCount(4);
  await expect(selector(page)).toHaveCount(0);
});

// ---------- Lo que halló la revisión ----------

test("RF-TAL-49, RF-TAL-12: con su ficha al lado, responder desde la fila cambia también la ficha", async ({
  page,
}) => {
  await page.setViewportSize(COMPUTADORA);
  await prefiereLaLista(page);
  const s = await servirPostulantes(page, conDosAbiertas());
  await abrir(page, s);
  await filas(page).nth(1).getByRole("link").click();
  const ficha = page.getByRole("complementary", { name: t("talento.postulantes.elegida") });
  await expect(
    ficha.getByRole("button", { name: t("talento.postulante.me_interesa") }),
  ).toBeVisible();
  await responderA(page, "Ana Torres").click();
  await respuesta(page, "me_interesa").click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    ficha.getByRole("button", { name: t("talento.postulante.me_interesa") }),
  ).toHaveCount(0);
  await expect(ficha.getByText(t("talento.situacion_negocio.me_interesa"))).toBeVisible();
});

test("EX-04, EX-20, RF-TAL-49: al cambiar de aviso con la red lenta, se dice que carga y no quedan los de antes", async ({
  page,
}) => {
  const s = await servirPostulantes(page, deRosa(), { otros: [otroAviso("Cajera", 2)] });
  await abrir(page, s);
  const otro = s.otros[0]?.id ?? "";
  let soltar = () => {};
  const espera = new Promise<void>((r) => {
    soltar = r;
  });
  await page.route(`**/api/talento/negocio/avisos/${otro}/postulaciones*`, async (r) => {
    await espera;
    await r.fallback();
  });
  await selector(page).selectOption(otro);
  await expect(page.getByRole("main")).toContainText(t("talento.cargando"));
  await expect(selector(page)).toHaveValue(otro);
  await expect(tarjetas(page, "nuevos")).toHaveCount(0);
  // Si se arrepiente, vuelve a los de antes.
  await page.goBack();
  await expect(tarjetas(page, "nuevos")).toHaveCount(4);
  await selector(page).selectOption(otro);
  soltar();
  await expect(page.getByRole("main")).toContainText(t("talento.postulantes.vacio"));
});

/** La persona se retiró o bloqueó: el servidor responde 404 a todo lo suyo. */
async function seRetira(page: Page, s: Servidor, nombre: string) {
  const [p] = s.personas.splice(
    s.personas.findIndex((x) => x.nombre === nombre),
    1,
  );
  await page.route(`**/api/talento/negocio/postulaciones/${p?.id}/**`, (r) =>
    r.fulfill({
      status: 404,
      contentType: "application/problem+json",
      body: JSON.stringify({ clave: "talento.errores.postulacion_no_encontrada" }),
    }),
  );
}

for (const donde of [
  "al abrir «Responder»",
  "al enviar la respuesta",
  "al abrir su ficha",
] as const)
  test(`RF-TAL-10: si la persona se retiró con la lista abierta, ${donde} su nombre sale`, async ({
    page,
  }) => {
    await page.setViewportSize(COMPUTADORA);
    await prefiereLaLista(page);
    const s = await servirPostulantes(page, conDosAbiertas());
    await abrir(page, s);
    if (donde === "al enviar la respuesta") {
      await responderA(page, "Ana Torres").click();
      await expect(respuesta(page, "para_la_proxima")).toBeVisible();
      await seRetira(page, s, "Ana Torres");
      await respuesta(page, "para_la_proxima").click();
    } else {
      await seRetira(page, s, "Ana Torres");
      if (donde === "al abrir su ficha")
        await page.getByRole("link", { name: "Ana Torres" }).click();
      else await responderA(page, "Ana Torres").click();
    }
    await expect(tabla(page).getByText("Ana Torres")).toHaveCount(0);
    await expect(pestana(page, "nuevos")).toHaveText(`${etapa("nuevos")}3`);
    if (donde === "al abrir su ficha") return;
    await expect(page.getByRole("dialog").getByRole("alert")).toBeVisible();
    // El botón que se tocó ya no está: el foco sigue en el diálogo (EX-18).
    await expect(page.getByRole("dialog").locator(":focus")).toHaveCount(1);
  });

test("RF-TAL-10: el nombre de a quién se respondió no se le dice a la cuenta que entra después", async ({
  page,
}) => {
  const s = await servirPostulantes(page, conDosAbiertas());
  await abrir(page, s);
  const entraOtra = async () => {
    const id = crypto.randomUUID();
    await page.route("**/api/cuenta", (r) =>
      r.fulfill({
        json: {
          id,
          nombre: "Beto Salas",
          correo: "beto@ejemplo.pe",
          negocioActivo: id,
          partesDelEquipo: [],
        },
      }),
    );
    s.revisa = false;
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  };
  // Uno que ya está a la vista, con el puntero encima para que no se vaya solo.
  await toqueA(page, "Ana Torres", "para_la_proxima").click();
  const dicho = page.getByText(
    t("talento.postulantes.respuesta_enviada", { nombre: "Ana Torres" }),
  );
  await dicho.hover();
  // Y otro que todavía viaja: la lista tarda en leerse otra vez.
  let soltar = () => {};
  const espera = new Promise<void>((r) => {
    soltar = r;
  });
  await page.route("**/postulaciones?por=etapa", async (r) => {
    await espera;
    await r.fallback();
  });
  await toqueA(page, "Carlos Mendoza", "para_la_proxima").click();
  await expect.poll(() => s.toques.length).toBe(2);
  await entraOtra();
  await expect(dicho).toHaveCount(0);
  soltar();
  await page.waitForTimeout(800);
  for (const nombre of ["Ana Torres", "Carlos Mendoza"])
    expect(await page.getByText(nombre).count()).toBe(0);
});

test("RF-TAL-49: una lectura de la lista que salió antes y llega después no devuelve la tarjeta a su etapa de antes", async ({
  page,
}) => {
  await page.setViewportSize(COMPUTADORA);
  const s = await servirPostulantes(page, conDosAbiertas());
  await abrir(page, s);
  await expect(tarjetas(columna(page, "nuevos"), "nuevos")).toHaveCount(4);
  // Pasar a la lista la pide otra vez: esa respuesta, con lo de ahora, tarda.
  let soltar = () => {};
  const espera = new Promise<void>((r) => {
    soltar = r;
  });
  let primera = true;
  await page.route("**/postulaciones?por=etapa", async (r) => {
    if (!primera) return r.fallback();
    primera = false;
    const vieja = structuredClone(s.personas);
    await espera;
    const ahora = s.personas.splice(0, s.personas.length, ...vieja);
    await r.fallback();
    setTimeout(() => s.personas.splice(0, s.personas.length, ...ahora), 100);
  });
  await comoVer(page, "lista").check({ force: true });
  await verEnColumnas(page);
  await toqueA(page, "Ana Torres", "me_interesa").click();
  await expect(columna(page, "me_interesan")).toContainText("Ana Torres");
  soltar();
  await page.waitForTimeout(600);
  await expect(columna(page, "me_interesan")).toContainText("Ana Torres");
  await expect(columna(page, "nuevos").getByRole("heading")).toHaveText(`${etapa("nuevos")} 3`);
});

test("RF-TAL-10, RF-TAL-49: pasar a columnas después de abrir a dos personas no vuelve a abrir a la primera", async ({
  page,
}) => {
  await page.setViewportSize(COMPUTADORA);
  const s = await servirPostulantes(page, conDosAbiertas());
  await abrir(page, s);
  await comoVer(page, "lista").check({ force: true });
  for (const nombre of ["Carlos Mendoza", "Ana Torres"]) {
    await page.getByRole("link", { name: nombre }).click();
    await expect(page.getByRole("heading", { level: 2, name: nombre })).toBeVisible();
  }
  await verEnColumnas(page);
  await expect(tarjetas(columna(page, "nuevos"), "nuevos")).toHaveCount(4);
  await page.waitForTimeout(400);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(s.personas.slice(0, 2).map((p) => p.lecturas)).toEqual([1, 1]);
});

test("EX-04, RF-TAL-12: si se va de la página con la respuesta en camino y no sale, se le dice a quién era", async ({
  page,
}) => {
  let soltar = () => {};
  const espera = new Promise<void>((r) => {
    soltar = r;
  });
  const s = await servirPostulantes(page, conDosAbiertas(), {
    alResponder: async (r) => {
      await espera;
      await r.fulfill({ status: 500, json: { clave: "identidad.errores.algo_fallo" } });
    },
  });
  await page.goto("/avisos");
  await enElMenu(page).click();
  await toqueA(page, "Ana Torres", "me_interesa").click();
  await expect.poll(() => s.toques.length).toBe(1);
  await page.goBack();
  await expect(page).toHaveURL(/\/avisos(\?|$)/);
  soltar();
  await expect(page.getByRole("status").getByText(/Ana Torres/)).toBeVisible();
});

test("RF-TAL-10: con una ficha abierta, si entra otra cuenta del negocio en otra pestaña queda en la lista, y nadie se abre solo", async ({
  page,
}) => {
  const s = await servirPostulantes(page, conDosAbiertas());
  await abrir(page, s);
  await page.getByRole("link", { name: "Ana Torres", exact: true }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Ana Torres" })).toBeVisible();
  const antes = s.personas.map((p) => p.lecturas);
  await page.route("**/api/cuenta", (r) =>
    r.fulfill({
      json: {
        id: crypto.randomUUID(),
        nombre: "Beto Salas",
        correo: "beto@ejemplo.pe",
        negocioActivo: crypto.randomUUID(),
        partesDelEquipo: [],
      },
    }),
  );
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(page).toHaveURL(new RegExp(`/avisos/${s.aviso}/postulaciones$`));
  await expect(tarjetas(page, "nuevos").first()).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Ana Torres" })).toHaveCount(0);
  await page.waitForTimeout(400);
  expect(s.personas.map((p) => p.lecturas)).toEqual(antes);
});

for (const ancho of [375, 1280])
  test(`RF-TAL-49, EX-18: a ${ancho} px, responder a alguien de más abajo no mueve la página, y el foco pasa a la siguiente persona`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: ancho, height: 812 });
    const muchas = Array.from({ length: 15 }, (_, i) =>
      postulante(`Persona ${i + 1}`, "nuevos", { enviadaEn: haceDias(i), abierta: true }),
    );
    const s = await servirPostulantes(page, muchas);
    await abrir(page, s);
    await toqueA(page, "Persona 12", "me_interesa").scrollIntoViewIfNeeded();
    const antes = await page.evaluate(() => window.scrollY);
    expect(antes).toBeGreaterThan(500);
    await toqueA(page, "Persona 12", "me_interesa").click();
    await expect(tarjetas(page, "nuevos")).toHaveCount(14);
    await expect(page.getByRole("link", { name: "Persona 13", exact: true })).toBeFocused();
    expect(Math.abs((await page.evaluate(() => window.scrollY)) - antes)).toBeLessThan(5);
    // La última: queda en la de antes. Y si no queda nadie, en un lugar de la página.
    await toqueA(page, "Persona 15", "me_interesa").click();
    await expect(page.getByRole("link", { name: "Persona 14", exact: true })).toBeFocused();
  });

test("RF-TAL-14, EX-11: arrepentirse de cancelar la entrevista, o del motivo, vuelve a la tarjeta de una vez", async ({
  page,
}) => {
  const s = await servirPostulantes(page, deRosa());
  await abrir(page, s);
  await pestana(page, "entrevista").click();
  for (const toque of ["para_la_proxima", "esta_vez_no"]) {
    await toqueA(page, "Marco Huamán", toque).click();
    // Lo que se pregunta: el motivo o, sin él, si se cancela la entrevista.
    const pregunta =
      toque === "esta_vez_no"
        ? elDialogo(page, "Marco Huamán")
        : page.getByRole("dialog", { name: t("talento.postulante.cancela_entrevista_titulo") });
    await expect(pregunta).toBeVisible();
    // Una sola forma de salir: sin «Ahora no», que mostraba las otras respuestas.
    await expect(
      page.getByRole("button", { name: t("talento.postulante.cancelar"), exact: true }),
    ).toHaveCount(0);
    await pregunta
      .getByRole("button", { name: t("talento.mis_postulaciones.volver_sin_cambios"), exact: true })
      .click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(toqueA(page, "Marco Huamán", toque)).toBeFocused();
  }
  expect(s.toques).toEqual([]);
});

test("RF-TAL-49, EX-18: en la tableta, los botones de la tarjeta conservan el alto que pide el dedo", async ({
  page,
}) => {
  await page.setViewportSize({ width: 820, height: 1180 });
  const s = await servirPostulantes(page, conDosAbiertas());
  await abrir(page, s);
  const alto = (await toqueA(page, "Ana Torres", "me_interesa").boundingBox())?.height;
  expect(alto).toBeGreaterThanOrEqual(48);
});

test("RF-TAL-49, EX-22: «Cerrar aviso» sale solo a quien puede cerrarlo", async ({ page }) => {
  const s = await servirPostulantes(page, deRosa());
  const cerrar = page.getByRole("link", { name: t("talento.postulantes.cerrar_aviso") });
  const compartir = page.getByRole("link", { name: t("talento.postulantes.compartir") });
  await abrir(page, s);
  await expect(cerrar).toHaveCount(1);
  s.publica = false;
  await page.reload();
  await expect(compartir).toHaveCount(1);
  await expect(cerrar).toHaveCount(0);
});

test("RF-TAL-49, EX-22: un aviso cerrado no se comparte ni se cierra otra vez, y uno pausado solo se cierra", async ({
  page,
}) => {
  const s = await servirPostulantes(page, deRosa());
  const cerrar = page.getByRole("link", { name: t("talento.postulantes.cerrar_aviso") });
  const compartir = page.getByRole("link", { name: t("talento.postulantes.compartir") });
  for (const [situacion, comparte, cierra] of [
    ["publicado", 1, 1],
    ["pausado", 0, 1],
    ["cerrado", 0, 0],
  ] as const) {
    s.situacion = situacion;
    await abrir(page, s);
    await expect(compartir, situacion).toHaveCount(comparte);
    await expect(cerrar, situacion).toHaveCount(cierra);
    await expect(page).toHaveTitle(new RegExp(t("talento.postulantes.titulo")));
  }
});

test("RF-TAL-49, EX-18: en el celular, con la letra al doble, nada se sale de la página y se responde igual", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const s = await servirPostulantes(page, conDosAbiertas());
  await abrir(page, s);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  const sobra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(sobra).toBeLessThanOrEqual(0);
  await toqueA(page, "Ana Torres", "me_interesa").click();
  await expect(pestana(page, "me_interesan")).toHaveText(`${etapa("me_interesan")}2`);
});
