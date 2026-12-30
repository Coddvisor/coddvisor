// Arreglo de Talento (RF-TAL-09, RF-TAL-14): lo que la ficha de la postulación ofrece en una invitación
// que ya no se puede aceptar. El escenario se siembra por las rutas; lo que solo pasa con el tiempo o
// desde el otro lado (la hora, la dirección cambiada, el proceso detenido) se pone sobre la respuesta del
// servidor, que sus pruebas ya comprueban. El nombre la hace correr después de recorrido.e2e.ts.
import { texto } from "@coddvisor/textos/pruebas";
import { expect, type Page, test } from "@playwright/test";
import { type Escenario, entrarComo, otraPagina, sembrarEscenario } from "./escenario.ts";
import { PERSONAS } from "./personas.ts";
import { revisar } from "./revisar.ts";

test.describe.configure({ mode: "serial" });

let e: Escenario;

test.beforeAll(async ({ browser }) => {
  test.setTimeout(300_000);
  const duena = await otraPagina(browser);
  e = await sembrarEscenario(browser, duena, {
    duena: PERSONAS.duenaInvitacion,
    equipo: PERSONAS.equipoInvitacion,
    enviada: PERSONAS.enviadaInvitacion,
    interesa: PERSONAS.interesaInvitacion,
    proxima: PERSONAS.proximaInvitacion,
    noSigue: PERSONAS.noSigueInvitacion,
    retirada: PERSONAS.retiradaInvitacion,
  });
  await duena.context().close();
});

const celularAlAceptar = /Si acepta, el negocio podrá ver su celular/;

/** La ficha con su entrevista propuesta y los cambios que cada caso pida en esa lectura. */
async function abrirPropuesta(page: Page, cambios: () => Record<string, unknown>) {
  const { persona, id } = e.postulaciones.meInteresa;
  await entrarComo(page, persona);
  await page.route(new RegExp(`/api/talento/mis-postulaciones/${id}$`), async (ruta) => {
    const respuesta = await ruta.fetch();
    const cuerpo = (await respuesta.json()) as { entrevista: Record<string, unknown> };
    cuerpo.entrevista = {
      ...cuerpo.entrevista,
      situacion: "propuesta",
      direccion: null,
      aceptadaEn: null,
      horasCelularDespues: 48,
      yaPaso: false,
      direccionPorRevisar: false,
      procesoDetenido: false,
      ...cambios(),
    };
    await ruta.fulfill({ response: respuesta, json: cuerpo });
  });
  await page.goto(`/mis-postulaciones/${id}`);
  await expect(
    page.getByRole("heading", { name: texto("talento.entrevista.titulo") }),
  ).toBeVisible();
}

const aceptar = (page: Page) =>
  page.getByRole("button", { name: texto("talento.entrevista.aceptar") });
const cancelar = (page: Page) =>
  page.getByRole("button", { name: texto("talento.entrevista.cancelar") });

test("RF-TAL-14: con la hora ya pasada lo dice, y no ofrece aceptar ni habla del celular", async ({
  browser,
}) => {
  const page = await otraPagina(browser);
  await abrirPropuesta(page, () => ({ yaPaso: true }));
  await expect(page.getByText(texto("talento.entrevista.ya_paso"))).toBeVisible();
  await expect(
    page.getByText(texto("talento.entrevista.situacion.realizada"), { exact: true }),
  ).toBeVisible();
  await expect(aceptar(page)).toHaveCount(0);
  await expect(page.getByText(celularAlAceptar)).toHaveCount(0);
  // La invitación sigue vigente: cancelarla se puede, y hace falta para acordar otra.
  await expect(cancelar(page)).toBeVisible();
  await revisar(page, "Una postulación, con la invitación ya pasada");
  await page.context().close();
});

test("RF-TAL-14: con la dirección por revisar no promete el celular «al aceptar»", async ({
  browser,
}) => {
  const page = await otraPagina(browser);
  await abrirPropuesta(page, () => ({ modalidad: "en_local", direccionPorRevisar: true }));
  await expect(page.getByText(texto("talento.entrevista.direccion_por_revisar"))).toBeVisible();
  await expect(aceptar(page)).toHaveCount(0);
  await expect(page.getByText(celularAlAceptar)).toHaveCount(0);
  await page.context().close();
});

test("RF-TAL-14: si aceptar falla, la ficha se vuelve a leer y deja de ofrecerlo", async ({
  browser,
}) => {
  const page = await otraPagina(browser);
  let detenido = false;
  await page.route(/\/api\/talento\/entrevistas\/[^/]+\/aceptar$/, async (ruta) => {
    detenido = true;
    await ruta.fulfill({
      status: 409,
      contentType: "application/problem+json",
      json: {
        type: "about:blank",
        title: "talento.entrevista.proceso_detenido",
        status: 409,
        clave: "talento.entrevista.proceso_detenido",
      },
    });
  });
  await abrirPropuesta(page, () => ({ procesoDetenido: detenido }));
  await aceptar(page).click();
  await expect(aceptar(page)).toHaveCount(0);
  // Se dice una sola vez, como aviso.
  await expect(page.getByText(texto("talento.entrevista.proceso_detenido"))).toHaveCount(1);
  await expect(page.getByRole("alert")).toContainText(texto("talento.entrevista.proceso_detenido"));
  await page.context().close();
});

/** Niega «Aceptar» con la clave dada, y avisa que ya lo hizo. */
async function negarAceptar(page: Page, status: number, clave: string, alNegar: () => void) {
  await page.route(/\/api\/talento\/entrevistas\/[^/]+\/aceptar$/, async (ruta) => {
    alNegar();
    await ruta.fulfill({
      status,
      contentType: "application/problem+json",
      json: { type: "about:blank", title: clave, status, clave },
    });
  });
}

test("RF-TAL-14: pasada y detenida, no manda acordar otra, que el negocio no puede proponer", async ({
  browser,
}) => {
  const page = await otraPagina(browser);
  await abrirPropuesta(page, () => ({ yaPaso: true, procesoDetenido: true }));
  await expect(page.getByText(texto("talento.entrevista.ya_paso_y_detenido"))).toBeVisible();
  await expect(page.getByText(texto("talento.entrevista.ya_paso"))).toHaveCount(0);
  await expect(cancelar(page)).toBeVisible();
  await page.context().close();
});

test("RF-TAL-14: con la hora pasada, el camino no dice que está en la entrevista", async ({
  browser,
}) => {
  const page = await otraPagina(browser);
  await abrirPropuesta(page, () => ({ yaPaso: true }));
  const actual = page.locator("[aria-current=step]");
  await expect(actual).toContainText(texto("talento.camino.etapa.le_interesa"));
  await page.context().close();
});

test("RF-TAL-14: si la hora pasó con la ficha abierta, tocar «Aceptar» lo anuncia una vez", async ({
  browser,
}) => {
  const page = await otraPagina(browser);
  let paso = false;
  await negarAceptar(page, 422, "talento.errores.entrevista_ya_paso", () => {
    paso = true;
  });
  await abrirPropuesta(page, () => ({ yaPaso: paso }));
  await aceptar(page).click();
  await expect(page.getByRole("alert")).toContainText(texto("talento.entrevista.ya_paso"));
  await expect(page.getByText(texto("talento.entrevista.ya_paso"))).toHaveCount(1);
  await expect(page.getByText(texto("talento.errores.entrevista_ya_paso"))).toHaveCount(0);
  await page.context().close();
});

test("RF-TAL-14: si la dirección cambió con la ficha abierta, se dice una sola vez", async ({
  browser,
}) => {
  const page = await otraPagina(browser);
  let cambio = false;
  await negarAceptar(page, 422, "talento.errores.entrevista_direccion_por_revisar", () => {
    cambio = true;
  });
  await abrirPropuesta(page, () => ({ modalidad: "en_local", direccionPorRevisar: cambio }));
  await aceptar(page).click();
  await expect(page.getByRole("alert")).toContainText(
    texto("talento.entrevista.direccion_por_revisar"),
  );
  await expect(
    page.getByText(texto("talento.errores.entrevista_direccion_por_revisar")),
  ).toHaveCount(0);
  await page.context().close();
});
