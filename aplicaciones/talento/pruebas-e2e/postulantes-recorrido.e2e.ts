// El recorrido de Rosa en Postulantes, con el servidor y la base de verdad (R41, «Terminado cuando»; RF-TAL-49,
// RF-TAL-10, RF-TAL-12, RF-TAL-21): en la computadora entra por el menú, abre a quien es nueva, le responde desde su
// tarjeta y la ve pasar de columna; después, en el celular, la encuentra por su nombre y su cupo sigue entero.
import { texto as t } from "@coddvisor/textos/pruebas";
import { expect, type Page, test } from "@playwright/test";
import {
  api,
  type ElencoDelEscenario,
  type Escenario,
  entrarComo,
  sembrarEscenario,
} from "./escenario.ts";
import { ORIGEN, PERSONAS } from "./personas.ts";

const ELENCO: ElencoDelEscenario = {
  duena: PERSONAS.duenaEtapas,
  equipo: PERSONAS.equipoEtapas,
  enviada: PERSONAS.enviadaEtapas,
  interesa: PERSONAS.interesaEtapas,
  proxima: PERSONAS.proximaEtapas,
  noSigue: PERSONAS.noSigueEtapas,
  retirada: PERSONAS.retiradaEtapas,
};
// Una siembra para el archivo: en serie, para que un fallo no la repita con los mismos correos.
test.describe.configure({ mode: "serial" });
let e: Escenario;
test.beforeAll(async ({ browser }) => {
  const contexto = await browser.newContext({ baseURL: ORIGEN, locale: "es-PE" });
  e = await sembrarEscenario(browser, await contexto.newPage(), ELENCO);
  await contexto.close();
});

const etapa = (clave: string) => t(`talento.postulantes.etapa.${clave}`);
const columna = (page: Page, clave: string) =>
  page
    .getByRole("region")
    .filter({
      has: page.getByRole("heading", { level: 2, name: new RegExp(`^${etapa(clave)} \\d`) }),
    })
    .last();
const cuantas = (page: Page, clave: string, n: number) =>
  expect(columna(page, clave).getByRole("heading", { level: 2 })).toHaveText(
    `${etapa(clave)} ${n}`,
  );
/** Los pedidos que abren una postulación: cada una puede gastar una lectura. */
function lecturasDe(page: Page) {
  const leidas: string[] = [];
  page.on("request", (p) => {
    if (p.url().endsWith("/leer")) leidas.push(p.url());
  });
  return leidas;
}

test("RF-TAL-49, RF-TAL-10, RF-TAL-12, EX-22: Rosa abre a una nueva, le responde desde su tarjeta y la ve pasar de columna, con el teclado", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const leidas = lecturasDe(page);
  await entrarComo(page, e.duena);
  await page.goto("/avisos");
  await page
    .getByRole("navigation")
    .getByRole("link", { name: t("talento.postulantes.titulo") })
    .click();
  await expect(page).toHaveURL(new RegExp(`/avisos/${e.aviso}/postulaciones$`));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(t("talento.postulantes.titulo"));
  await page
    .getByRole("radio", { name: t("talento.postulantes.vista.columnas") })
    .check({ force: true });
  // Quien retiró su postulación no está en ninguna.
  for (const [clave, n] of [
    ["nuevos", 1],
    ["me_interesan", 0],
    ["entrevista", 1],
    ["para_la_proxima", 1],
    ["esta_vez_no", 1],
  ] as const)
    await cuantas(page, clave, n);
  const { enviada, meInteresa, retirada } = e.postulaciones;
  await expect(columna(page, "entrevista")).toContainText(meInteresa.persona.name);
  await expect(page.getByRole("main")).not.toContainText(enviada.persona.name);
  await expect(page.getByRole("main")).not.toContainText(retirada.persona.name);
  expect(leidas).toEqual([]);

  // La abre con el teclado; al cerrarla, su tarjeta ya dice quién es y sigue en Nuevos.
  const tarjeta = columna(page, "nuevos").getByRole("link");
  await tarjeta.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog").getByText(enviada.persona.name)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(tarjeta).toHaveText(enviada.persona.name);
  await cuantas(page, "nuevos", 1);
  expect(leidas).toHaveLength(1);

  // Desde la tarjeta: «Responder» y «Me interesa».
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("button", {
      name: t("talento.postulantes.responder_a", { nombre: enviada.persona.name }),
    }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: t("talento.postulante.me_interesa") })
    .press("Enter");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(columna(page, "me_interesan")).toContainText(enviada.persona.name);
  await cuantas(page, "nuevos", 0);
  await cuantas(page, "me_interesan", 1);
  expect(leidas, "responder no la abre otra vez").toHaveLength(1);
});

test("RF-TAL-49, RF-TAL-10, RF-TAL-21: después, en el celular, la encuentra por su nombre y mirar no gasta lecturas", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const leidas = lecturasDe(page);
  await entrarComo(page, e.duena);
  await page.goto("/postulantes");
  const pestana = (clave: string) =>
    page.getByRole("tab", { name: new RegExp(`^${etapa(clave)} `) });
  await expect(pestana("todas")).toHaveText(`${etapa("todas")}4`);
  await pestana("me_interesan").click();
  const { enviada } = e.postulaciones;
  await expect(
    page.getByRole("tabpanel").getByRole("link", { name: enviada.persona.name }),
  ).toBeVisible();
  expect(leidas).toEqual([]);
  // Lo que dice el servidor: las cantidades de las etapas suman la lista.
  type PorEtapa = { etapas: { cuantas: number }[] };
  const ruta = `/api/talento/negocio/avisos/${e.aviso}/postulaciones`;
  const porEtapa = await api<PorEtapa>(page, `${ruta}?por=etapa`);
  const todas = await api<{ postulaciones: unknown[] }>(page, ruta);
  expect(porEtapa.datos.etapas.reduce((n, x) => n + x.cuantas, 0)).toBe(
    todas.datos.postulaciones.length,
  );
});

test("RF-TAL-10, RF-TAL-09: si la persona retira su postulación, su tarjeta y su nombre salen", async ({
  page,
  browser,
}) => {
  const { enviada } = e.postulaciones;
  const contexto = await browser.newContext({ baseURL: ORIGEN, locale: "es-PE" });
  const suya = await contexto.newPage();
  await entrarComo(suya, enviada.persona);
  const r = await api(suya, `/api/talento/mis-postulaciones/${enviada.id}/retirar`, "POST", {
    opId: crypto.randomUUID(),
    desde: "me_interesa",
  });
  expect(r.estado, JSON.stringify(r.datos)).toBe(200);
  await contexto.close();
  await entrarComo(page, e.duena);
  await page.goto(`/avisos/${e.aviso}/postulaciones`);
  await expect(page.getByRole("tab", { name: new RegExp(`^${etapa("todas")} `) })).toHaveText(
    `${etapa("todas")}3`,
  );
  await expect(page.getByRole("main")).not.toContainText(enviada.persona.name);
});
