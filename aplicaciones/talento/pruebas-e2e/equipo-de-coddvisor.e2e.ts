// «Equipo de Coddvisor» (/equipo/personas), en Chromium a 375 px (RF-TAL-52, RF-TAL-25; R44, T37): quien administra ve
// a cada persona, las invitaciones sin aceptar y el historial; invita, y cambia el nombre, el rol o el acceso. Quien
// revisa no ve la pantalla. Contra el servidor de verdad: lo que decide la base lo prueban la base y el servidor, y
// aquí se mira lo que lee y toca la persona.
import type { InvitacionAlEquipoHecha, InvitacionesAlEquipo } from "@coddvisor/identidad/contratos";
import { texto } from "@coddvisor/textos/pruebas";
import { expect, type Locator, type Page, test } from "@playwright/test";
import {
  type Administra,
  aceptar,
  administra,
  apagar,
  cambiando,
  cancelar,
  codigoDe,
  correoNuevo,
  deATantas,
  encender,
  invitar,
  lugarDe,
  sumar,
} from "./equipo-ayudas.ts";
import { alServidor, api, entrarComo, otraPagina, perfilDe } from "./escenario.ts";
import { ORIGEN, PERSONAS } from "./personas.ts";
import { revisar } from "./revisar.ts";

const RUTA = "/equipo/personas";
const ROL = (codigo: "solo_cifras" | "revisor" | "administrador") =>
  texto(`identidad.roles_del_equipo.${codigo}`);

const titulo = (page: Page) =>
  page.getByRole("heading", {
    level: 1,
    name: texto("talento.equipo_de_coddvisor.titulo"),
    exact: true,
  });
const personas = (page: Page) =>
  page.getByRole("table", { name: texto("talento.equipo_de_coddvisor.personas"), exact: true });
const invitaciones = (page: Page) =>
  page.getByRole("list", { name: texto("talento.integrantes.invitaciones"), exact: true });
const historial = (page: Page) =>
  page.getByRole("table", { name: texto("talento.equipo_de_coddvisor.historial"), exact: true });
/** La fila de una persona, por su correo: es de ella sola. */
const filaDe = (page: Page, correo: string) =>
  personas(page).getByRole("row").filter({ hasText: correo });
const invitacionDe = (page: Page, correo: string) =>
  invitaciones(page).getByRole("listitem").filter({ hasText: correo });
/** El cambio más nuevo: el primero, después de los títulos de las columnas. */
const ultimoCambio = (page: Page) => historial(page).locator("tbody").getByRole("row").first();
const panel = (page: Page, nombre: string) => page.getByRole("dialog", { name: nombre });
const boton = (donde: Page | Locator, nombre: string) =>
  donde.getByRole("button", { name: nombre, exact: true });
const elCodigo = (donde: Locator) =>
  donde.getByRole("textbox", { name: texto("talento.equipo_de_coddvisor.codigo") });

/** Abre la pantalla con todas sus filas a la vista: otra prueba pudo sumar gente. */
async function abrir(page: Page) {
  await deATantas(page, 100);
  await page.goto(RUTA);
  await expect(titulo(page)).toBeVisible();
  await expect(personas(page)).toBeVisible();
}

/** Abre el panel de una persona tocando su nombre. */
async function abrirPersona(page: Page, correo: string, nombre: string): Promise<Locator> {
  await filaDe(page, correo)
    .getByRole("button", { name: new RegExp(`^${nombre}`) })
    .click();
  await expect(panel(page, nombre)).toBeVisible();
  return panel(page, nombre);
}

/** Llena «Invitar a alguien» y toca «Revisar la invitación». */
async function llenar(
  page: Page,
  datos: { nombre: string; correo: string; rol?: "solo_cifras" | "revisor" | "administrador" },
) {
  const p = panel(page, texto("talento.integrantes.invitar"));
  await p
    .getByRole("textbox", { name: texto("talento.equipo_de_coddvisor.nombre") })
    .fill(datos.nombre);
  await p
    .getByRole("textbox", { name: texto("talento.equipo_de_coddvisor.correo_de_google") })
    .fill(datos.correo);
  await p.getByRole("radio", { name: new RegExp(`^${ROL(datos.rol ?? "revisor")}`) }).check();
  await boton(p, texto("talento.equipo_de_coddvisor.revisar")).click();
}

/** Da un código nuevo en el paso abierto y toca su botón. */
async function conCodigo(quien: Administra, p: Locator, nombreDelBoton: string) {
  await elCodigo(p).fill(await quien.codigo());
  await boton(p, nombreDelBoton).click();
}

test.beforeEach(() => encender());
// Las listas se leen aparte del enlace: al terminar puede quedar un pedido en camino.
test.afterEach(({ page }) => page.unrouteAll({ behavior: "ignoreErrors" }));
test.afterAll(() => apagar());

test("RF-TAL-52, RF-TAL-25: quien administra llega desde el menú, da su código y ve a cada persona, y sigue con «Ver más personas»", async ({
  browser,
  page,
}) => {
  test.setTimeout(120_000);
  const persona = PERSONAS.administraConSuCodigo;
  await entrarComo(page, perfilDe(persona));
  await alServidor("/__prueba/equipo", { correo: persona.correo, rol: "administrador" });
  // Dos más, para que la lista tenga una segunda página.
  for (const otra of [PERSONAS.administraDeMas, PERSONAS.administraDeMasDos]) {
    const suya = await otraPagina(browser);
    await entrarComo(suya, perfilDe(otra));
    await alServidor("/__prueba/equipo", { correo: otra.correo, rol: "administrador" });
    await suya.context().close();
  }

  // Entrar con Google abre la revisión de avisos, pero esta pantalla pide el código de la app.
  await deATantas(page, 2);
  await page.goto("/equipo");
  const fila = page.getByRole("link", {
    name: texto("talento.equipo_de_coddvisor.titulo"),
    exact: true,
  });
  await expect(fila).toBeVisible();
  await fila.click();
  await expect(page).toHaveURL(new RegExp(`${RUTA}$`));
  await expect(titulo(page)).toBeVisible();
  await expect(personas(page)).toHaveCount(0);
  await boton(page, texto("talento.equipo.anotar")).click();
  const clave = await page
    .getByText(texto("talento.equipo.clave"), { exact: true })
    .locator("xpath=following-sibling::*[1]")
    .textContent();
  await page
    .getByRole("textbox", { name: texto("talento.equipo.codigo") })
    .fill(codigoDe((clave ?? "").trim()));
  await boton(page, texto("talento.equipo.dar_codigo")).click();

  // De a dos, sin repetir a nadie, hasta que ya no hay más.
  const filas = personas(page).locator("tbody").getByRole("row");
  await expect(filas).toHaveCount(2);
  await expect(page.getByText(texto("talento.equipo_de_coddvisor.bajada"))).toBeVisible();
  const mas = boton(page, texto("talento.integrantes.mas"));
  for (let vistas = 2; await mas.isVisible(); ) {
    await mas.click();
    await expect.poll(() => filas.count()).toBeGreaterThan(vistas);
    vistas = await filas.count();
  }
  const leidas = await filas.allTextContents();
  expect(new Set(leidas).size).toBe(leidas.length);
  await expect(filaDe(page, persona.correo)).toContainText(
    texto("talento.integrantes.usted", { nombre: persona.nombre }),
  );
  await expect(filaDe(page, persona.correo)).toContainText(ROL("administrador"));
  await expect(filaDe(page, persona.correo)).toContainText(
    texto("talento.integrantes.situacion.activa"),
  );
  await expect(filaDe(page, PERSONAS.administraDeMas.correo)).toBeVisible();
  await revisar(page, "el equipo de Coddvisor");
});

test("RF-TAL-52, RF-TAL-25: quien revisa no ve la fila del menú ni la pantalla, y quien no es del equipo tampoco", async ({
  browser,
  page,
}) => {
  const revisa = PERSONAS.revisaSinEquipo;
  await entrarComo(page, perfilDe(revisa));
  await alServidor("/__prueba/equipo", { correo: revisa.correo, rol: "revisor" });
  await page.goto("/equipo");
  await expect(
    page.getByRole("heading", { level: 1, name: texto("talento.equipo.titulo") }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: texto("talento.equipo_de_coddvisor.titulo"), exact: true }),
  ).toHaveCount(0);
  // Pedida a mano: el código no se la abre, así que no se le pide.
  await page.goto(RUTA);
  await expect(page.getByText(texto("talento.equipo_de_coddvisor.sin_su_parte"))).toBeVisible();
  await expect(personas(page)).toHaveCount(0);
  await expect(page.getByRole("textbox", { name: texto("talento.equipo.codigo") })).toHaveCount(0);
  await revisar(page, "el equipo de Coddvisor, para quien revisa");

  const afuera = await otraPagina(browser);
  await entrarComo(afuera, perfilDe(PERSONAS.fueraDelEquipoNuevo));
  await afuera.goto(RUTA);
  await expect(afuera.getByText(texto("talento.equipo.no_es_del_equipo"))).toBeVisible();
  await expect(afuera.getByText(texto("talento.equipo_de_coddvisor.sin_su_parte"))).toHaveCount(0);
});

test("RF-TAL-52: apagada, no ofrece invitar ni cambiar un rol; corregir un nombre y quitar un acceso, sí", async ({
  browser,
  page,
}) => {
  test.setTimeout(120_000);
  const marta = await administra(page, PERSONAS.administraApagado);
  const lucia = await sumar(browser, marta, { nombre: "Lucía Apagada" });
  await apagar();
  await abrir(page);
  await expect(page.getByText(texto("talento.equipo_de_coddvisor.apagado"))).toBeVisible();
  await expect(boton(page, texto("talento.integrantes.invitar"))).toHaveCount(0);
  const suyo = await abrirPersona(page, lucia.correo, lucia.nombre);
  await expect(boton(suyo, texto("talento.integrantes.cambiar_rol"))).toHaveCount(0);
  await expect(boton(suyo, texto("talento.equipo_de_coddvisor.corregir_su_nombre"))).toBeVisible();
  await expect(boton(suyo, texto("talento.equipo_de_coddvisor.quitar"))).toBeVisible();
  await revisar(page, "una persona del equipo, con invitar apagado");
});

test("RF-TAL-52, EX-04: invitar revisa lo escrito, pide un código y muestra el enlace una sola vez, también con el correo apagado", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const marta = await administra(page, PERSONAS.administraInvita);
  const correo = correoNuevo();
  await abrir(page);
  await boton(page, texto("talento.integrantes.invitar")).click();
  const pide = panel(page, texto("talento.integrantes.invitar"));

  // Sin nada escrito, cada campo dice qué falta.
  await boton(pide, texto("talento.equipo_de_coddvisor.revisar")).click();
  await expect(pide.getByText(texto("talento.equipo_de_coddvisor.nombre_falta"))).toBeVisible();
  await expect(pide.getByText(texto("talento.integrantes.correo_falta"))).toBeVisible();
  // Los tres roles, con lo que puede cada uno.
  await expect(pide.getByRole("radio")).toHaveCount(3);
  await revisar(page, "invitar al equipo, con campos vacíos");

  // Antes de enviar se ve el correo tal como se escribió; si está mal, se corrige sin volver a escribir lo demás.
  await llenar(page, { nombre: "Lucía Ramos", correo: "lucia-mal@example.com" });
  const revisa = panel(page, texto("talento.equipo_de_coddvisor.revise"));
  await expect(revisa).toContainText("lucia-mal@example.com");
  await expect(revisa).toContainText(ROL("revisor"));
  await expect(revisa).toContainText(texto("talento.equipo_de_coddvisor.solo_con_google"));
  // Hoy no salen correos (en la prueba está apagado): se dice antes, y no se promete uno.
  await expect(revisa.getByText(texto("talento.equipo_de_coddvisor.hoy_sin_correo"))).toBeVisible();
  await expect(revisa).not.toContainText(texto("talento.equipo_de_coddvisor.le_llegara_a"));
  await revisar(page, "la revisión de la invitación al equipo");
  await boton(revisa, texto("talento.equipo_de_coddvisor.corregir")).click();
  await expect(
    pide.getByRole("textbox", { name: texto("talento.equipo_de_coddvisor.nombre") }),
  ).toHaveValue("Lucía Ramos");
  await llenar(page, { nombre: "Lucía Ramos", correo });

  // Un código que no corresponde se dice, y no se envía nada.
  await elCodigo(revisa).fill("000000");
  await boton(revisa, texto("talento.equipo_de_coddvisor.enviar")).click();
  await expect(revisa.getByText(texto("talento.equipo.codigo_no_vale"))).toBeVisible();
  await expect(revisa).toContainText(correo);
  await conCodigo(marta, revisa, texto("talento.equipo_de_coddvisor.enviar"));

  // El correo está apagado en la prueba: lo dice, y el enlace sirve igual.
  const lista = panel(page, texto("talento.equipo_de_coddvisor.lista"));
  await expect(lista.getByText(texto("talento.equipo_de_coddvisor.correo_no_salio"))).toBeVisible();
  const enlace = lista.getByText(`${ORIGEN}/equipo/invitacion#`);
  await expect(enlace).toBeVisible();
  const escrito = ((await enlace.textContent()) ?? "").trim();
  await expect(
    lista.getByRole("link", { name: texto("talento.integrantes.whatsapp") }),
  ).toHaveAttribute("href", new RegExp(encodeURIComponent(escrito).replaceAll(".", "\\.")));
  await expect(lista.getByText(texto("talento.equipo_de_coddvisor.una_sola_vez"))).toBeVisible();
  await revisar(page, "la invitación al equipo, lista");
  await boton(lista, texto("talento.integrantes.cerrar")).click();

  // Queda en su lista y en el historial. El enlace no vuelve a salir, ni recargando.
  await expect(invitacionDe(page, correo)).toContainText("Lucía Ramos");
  await expect(ultimoCambio(page)).toContainText(
    texto("talento.equipo_de_coddvisor.cambio.invito", {
      nombre: "Lucía Ramos",
      rol: ROL("revisor"),
    }),
  );
  await page.reload();
  await invitacionDe(page, correo).getByRole("button", { name: "Lucía Ramos" }).click();
  await expect(panel(page, "Lucía Ramos")).toBeVisible();
  await expect(page.getByText("/equipo/invitacion#")).toHaveCount(0);
});

test("RF-TAL-52: con el correo encendido, dice a qué correo va en camino", async ({ page }) => {
  const marta = await administra(page, PERSONAS.administraConCorreo);
  const correo = correoNuevo();
  await abrir(page);
  await cambiando<InvitacionAlEquipoHecha>(
    page,
    /\/api\/equipo\/personas\/invitaciones$/,
    "POST",
    (r) => ({ ...r, correoEncendido: true }),
  );
  await cambiando<InvitacionesAlEquipo>(
    page,
    /\/api\/equipo\/personas\/invitaciones(\?.*)?$/,
    "GET",
    (r) => ({ ...r, correoEncendido: true }),
  );
  await page.reload();
  await boton(page, texto("talento.integrantes.invitar")).click();
  await llenar(page, { nombre: "Lucía Ramos", correo });
  await expect(
    page.getByText(texto("talento.equipo_de_coddvisor.le_llegara_a"), { exact: true }),
  ).toBeVisible();
  await conCodigo(
    marta,
    panel(page, texto("talento.equipo_de_coddvisor.revise")),
    texto("talento.equipo_de_coddvisor.enviar"),
  );
  await expect(
    panel(page, texto("talento.equipo_de_coddvisor.lista")).getByText(
      texto("talento.equipo_de_coddvisor.correo_en_camino", { correo }),
    ),
  ).toBeVisible();
});

test("RF-TAL-52, RF-NEG-15: con la app de códigos recién preparada, dice desde cuándo podrá invitar", async ({
  page,
}) => {
  const marta = await administra(page, PERSONAS.administraAppNueva, { appNueva: true });
  await abrir(page);
  await boton(page, texto("talento.integrantes.invitar")).click();
  await llenar(page, { nombre: "Lucía Ramos", correo: correoNuevo() });
  const revisa = panel(page, texto("talento.equipo_de_coddvisor.revise"));
  await conCodigo(marta, revisa, texto("talento.equipo_de_coddvisor.enviar"));
  await expect(revisa.getByRole("alert")).toHaveText(
    /^Su app de códigos es nueva\. .* \d{2}\/\d{2}\/\d{4} a las /,
  );
});

test("RF-TAL-52, EX-04: si la respuesta no llega, tocar otra vez no crea otra invitación y muestra su enlace", async ({
  page,
}) => {
  const marta = await administra(page, PERSONAS.administraSinRed);
  const correo = correoNuevo();
  await abrir(page);
  await boton(page, texto("talento.integrantes.invitar")).click();
  await llenar(page, { nombre: "Lucía Sin Red", correo });
  // El pedido llega al servidor, y la respuesta se pierde en el camino.
  let llegaron = 0;
  await page.route(
    /\/api\/equipo\/personas\/invitaciones$/,
    async (r) => {
      if (r.request().method() !== "POST") return r.fallback();
      expect((await r.fetch()).status()).toBe(201);
      llegaron += 1;
      await r.abort();
    },
    { times: 1 },
  );
  const revisa = panel(page, texto("talento.equipo_de_coddvisor.revise"));
  await conCodigo(marta, revisa, texto("talento.equipo_de_coddvisor.enviar"));
  await expect(revisa.getByRole("alert")).toBeVisible();
  expect(llegaron).toBe(1);
  await expect(revisa).toContainText(correo);
  await boton(revisa, texto("talento.equipo_de_coddvisor.enviar")).click();
  const lista = panel(page, texto("talento.equipo_de_coddvisor.lista"));
  await expect(lista.getByText(`${ORIGEN}/equipo/invitacion#`)).toBeVisible();
  await boton(lista, texto("talento.integrantes.cerrar")).click();
  await expect(invitacionDe(page, correo)).toHaveCount(1);
});

test("RF-TAL-52: a quien ya está se lo dice y ofrece lo que sigue: enviarla otra vez, cambiar su rol o devolverle el acceso", async ({
  browser,
  page,
}) => {
  test.setTimeout(180_000);
  const marta = await administra(page, PERSONAS.administraYaEstan);
  const camila = await invitar(marta, { nombre: "Camila Soto", correo: correoNuevo("camila") });
  const diego = await sumar(browser, marta, { nombre: "Diego Arce" });
  const tomas = await sumar(browser, marta, { nombre: "Tomás Vega" });
  const fuera = await api(
    page,
    `/api/equipo/personas/${await lugarDe(marta, tomas.correo)}/quitar`,
    "POST",
    { opId: crypto.randomUUID() },
  );
  expect(fuera.estado).toBe(204);

  // Con las tres personas ya en la pantalla se dice antes de pedir el código.
  await abrir(page);
  await boton(page, texto("talento.integrantes.invitar")).click();
  const pide = page.getByRole("dialog");
  const revisor = ROL("revisor");
  for (const [quien, titulo, frase, sigue] of [
    [
      camila,
      texto("talento.equipo_de_coddvisor.tiene_invitacion"),
      texto("talento.equipo_de_coddvisor.ya_invitada", { nombre: camila.nombre, rol: revisor }),
      texto("talento.equipo_de_coddvisor.enviarla_otra_vez"),
    ],
    [
      diego,
      texto("talento.equipo_de_coddvisor.es_del_equipo"),
      texto("talento.equipo_de_coddvisor.ya_es", { nombre: diego.nombre, rol: revisor }),
      texto("talento.integrantes.cambiar_rol"),
    ],
    [
      tomas,
      texto("talento.equipo_de_coddvisor.estuvo"),
      texto("identidad.errores.estuvo_en_el_equipo"),
      texto("talento.integrantes.reactivar"),
    ],
  ] as const) {
    await llenar(page, { nombre: "Alguien", correo: quien.correo });
    // Otro título, con el foco: quien no ve la pantalla se entera.
    await expect(pide.getByRole("heading", { name: titulo, exact: true })).toBeFocused();
    await expect(pide.getByText(frase)).toBeVisible();
    await expect(boton(pide, sigue)).toBeVisible();
    await expect(elCodigo(pide)).toHaveCount(0);
    await boton(pide, texto("talento.equipo_de_coddvisor.corregir")).click();
  }
  await revisar(page, "invitar a quien ya está");

  // Si la pantalla no la había cargado, lo dice el servidor al enviar, y ofrece lo mismo.
  await page.unrouteAll();
  await deATantas(page, 1);
  await page.reload();
  await boton(page, texto("talento.integrantes.invitar")).click();
  await llenar(page, { nombre: "Alguien", correo: tomas.correo });
  await conCodigo(
    marta,
    panel(page, texto("talento.equipo_de_coddvisor.revise")),
    texto("talento.equipo_de_coddvisor.enviar"),
  );
  const dice = page.getByRole("dialog");
  await expect(dice.getByText(texto("identidad.errores.estuvo_en_el_equipo"))).toBeVisible();
  await boton(dice, texto("talento.integrantes.reactivar")).click();
  await expect(elCodigo(page.getByRole("dialog"))).toBeVisible();
});

test("RF-TAL-52: con el tope del día, dice desde cuándo podrá enviar otra y no pierde lo escrito", async ({
  page,
}) => {
  const marta = await administra(page, PERSONAS.administraTope);
  await invitar(marta);
  await invitar(marta);
  await encender(2);
  const correo = correoNuevo();
  await abrir(page);
  await boton(page, texto("talento.integrantes.invitar")).click();
  await llenar(page, { nombre: "Lucía Ramos", correo });
  const revisa = panel(page, texto("talento.equipo_de_coddvisor.revise"));
  await conCodigo(marta, revisa, texto("talento.equipo_de_coddvisor.enviar"));
  await expect(revisa.getByRole("alert")).toHaveText(
    /Podrá enviar otra (hoy desde las|desde el \d{2}\/\d{2}\/\d{4} a las) /,
  );
  await expect(revisa).toContainText(correo);
  await revisar(page, "el tope de invitaciones al equipo");
});

test("RF-TAL-52: una invitación sin aceptar dice si el correo salió, se envía otra vez con otro enlace, y cancelarla la saca de la lista", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const marta = await administra(page, PERSONAS.administraEsperan);
  const camila = await invitar(marta, { nombre: "Camila Espera", correo: correoNuevo("camila") });
  await deATantas(page, 100);
  // La del correo la cambia el reloj de los trabajos, que en esta prueba no corre: se mira lo que se lee en cada caso.
  for (const [situacion, intentos, seLee] of [
    ["enviado", 1, texto("talento.equipo_de_coddvisor.correo.enviado")],
    ["pendiente", 0, texto("talento.equipo_de_coddvisor.correo.en_camino")],
    ["pendiente", 2, texto("talento.equipo_de_coddvisor.correo.no_salio")],
    ["fallido", 5, texto("talento.equipo_de_coddvisor.correo.no_salio")],
  ] as const) {
    await cambiando<InvitacionesAlEquipo>(
      page,
      /\/api\/equipo\/personas\/invitaciones(\?.*)?$/,
      "GET",
      (r) => ({
        ...r,
        correoEncendido: true,
        filas: r.filas.map((f) =>
          f.id === camila.id ? { ...f, correoSituacion: situacion, correoIntentos: intentos } : f,
        ),
      }),
    );
    await page.goto(RUTA);
    await expect(invitacionDe(page, camila.correo)).toContainText(seLee);
  }
  await page.unrouteAll();

  // Enviar otra vez pide un código y da un enlace nuevo.
  await abrir(page);
  await invitacionDe(page, camila.correo).getByRole("button", { name: camila.nombre }).click();
  const suya = panel(page, camila.nombre);
  await expect(suya).toContainText(ROL("revisor"));
  await expect(suya).toContainText(PERSONAS.administraEsperan.nombre);
  await revisar(page, "una invitación sin aceptar");
  await boton(suya, texto("talento.equipo_de_coddvisor.enviar_otra_vez")).click();
  const otra = panel(page, texto("talento.equipo_de_coddvisor.enviar_otra_vez"));
  await expect(
    otra.getByText(texto("talento.equipo_de_coddvisor.enlace_nuevo_sin_correo")),
  ).toBeVisible();
  await conCodigo(marta, otra, texto("talento.equipo_de_coddvisor.enviar_otra_vez"));
  const lista = panel(page, texto("talento.equipo_de_coddvisor.lista"));
  const enlace = lista.getByText(`${ORIGEN}/equipo/invitacion#`);
  await expect(enlace).toBeVisible();
  expect(((await enlace.textContent()) ?? "").trim()).not.toBe(camila.enlace);
  await boton(lista, texto("talento.integrantes.cerrar")).click();
  await expect(ultimoCambio(page)).toContainText(
    texto("talento.equipo_de_coddvisor.cambio.reenvio", { nombre: camila.nombre }),
  );

  // Cancelar no pide código. El historial dice que hubo una, y ya no a quién.
  await invitacionDe(page, camila.correo).getByRole("button", { name: camila.nombre }).click();
  await boton(suya, texto("talento.integrantes.cancelar_invitacion")).click();
  await expect(
    page.getByText(texto("talento.equipo_de_coddvisor.invitacion_cancelada")),
  ).toBeVisible();
  await expect(invitacionDe(page, camila.correo)).toHaveCount(0);
  await expect(ultimoCambio(page)).toContainText(
    texto("talento.equipo_de_coddvisor.cambio.cancelo"),
  );
  await expect(page.locator("#contenido")).not.toContainText(camila.nombre);
});

test("RF-TAL-52: corregir un nombre, también el propio, cambia la lista y deja el anterior en el historial", async ({
  browser,
  page,
}) => {
  test.setTimeout(120_000);
  const marta = await administra(page, PERSONAS.administraNombres);
  const lucia = await sumar(browser, marta, { nombre: "Lucia Mal Escrita" });
  await abrir(page);
  for (const [correo, antes, despues, abre] of [
    [
      lucia.correo,
      lucia.nombre,
      "Lucía Bien Escrita",
      texto("talento.equipo_de_coddvisor.corregir_su_nombre"),
    ],
    [
      marta.correo,
      PERSONAS.administraNombres.nombre,
      "Marta Q. Rojas",
      texto("talento.equipo_de_coddvisor.corregir_mi_nombre"),
    ],
  ] as const) {
    const p = await abrirPersona(page, correo, antes);
    await boton(p, abre).click();
    const cambia = page.getByRole("dialog");
    const campo = cambia.getByRole("textbox", {
      name: texto("talento.equipo_de_coddvisor.nombre"),
    });
    await expect(campo).toHaveValue(antes);
    // No pide código: es cómo se muestra, no un acceso.
    await expect(elCodigo(cambia)).toHaveCount(0);
    await campo.fill(" ");
    await boton(cambia, texto("talento.equipo_de_coddvisor.guardar_nombre")).click();
    await expect(cambia.getByText(texto("talento.equipo_de_coddvisor.nombre_falta"))).toBeVisible();
    await campo.fill(despues);
    await boton(cambia, texto("talento.equipo_de_coddvisor.guardar_nombre")).click();
    await expect(
      page.getByText(texto("talento.equipo_de_coddvisor.nombre_guardado")),
    ).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(filaDe(page, correo)).toContainText(despues);
    await expect(ultimoCambio(page)).toContainText(
      texto("talento.equipo_de_coddvisor.cambio.nombre", { antes, despues }),
    );
  }
});

test("RF-TAL-52: cambiar un rol pide un código y vale; el lugar fijo y el propio dicen por qué no se cambian", async ({
  browser,
  page,
}) => {
  test.setTimeout(180_000);
  const marta = await administra(page, PERSONAS.administraRoles);
  const lucia = await sumar(browser, marta, { nombre: "Lucía Cambia" });
  // Alguien más que administra y no es del piso, para mirarse a sí misma.
  const ines = await sumar(browser, marta, { nombre: "Inés Administra", rol: "administrador" });
  await abrir(page);

  // El propio, que además es del piso.
  const suyo = await abrirPersona(page, marta.correo, PERSONAS.administraRoles.nombre);
  await expect(suyo.getByText(texto("talento.equipo_de_coddvisor.es_usted_fijo"))).toBeVisible();
  for (const nombre of [
    texto("talento.integrantes.cambiar_rol"),
    texto("talento.equipo_de_coddvisor.quitar"),
  ])
    await expect(boton(suyo, nombre)).toHaveCount(0);
  await boton(suyo, texto("talento.integrantes.cerrar")).click();

  // El mismo rol no se envía. Uno distinto, con un código, cambia la fila y queda anotado.
  const p = await abrirPersona(page, lucia.correo, lucia.nombre);
  await revisar(page, "una persona del equipo de Coddvisor");
  await boton(p, texto("talento.integrantes.cambiar_rol")).click();
  const cambia = page.getByRole("dialog");
  await conCodigo(marta, cambia, texto("talento.integrantes.guardar_rol"));
  await expect(cambia.getByText(texto("talento.equipo_de_coddvisor.mismo_rol"))).toBeVisible();
  await cambia.getByRole("radio", { name: new RegExp(`^${ROL("solo_cifras")}`) }).check();
  await revisar(page, "cambiar el rol de alguien del equipo");
  await conCodigo(marta, cambia, texto("talento.integrantes.guardar_rol"));
  await expect(
    page.getByText(
      texto("talento.equipo_de_coddvisor.rol_guardado", {
        nombre: lucia.nombre,
        rol: ROL("solo_cifras"),
      }),
    ),
  ).toBeVisible();
  await expect(filaDe(page, lucia.correo)).toContainText(ROL("solo_cifras"));
  await expect(ultimoCambio(page)).toContainText(
    texto("talento.equipo_de_coddvisor.cambio.rol", {
      nombre: lucia.nombre,
      antes: ROL("revisor"),
      despues: ROL("solo_cifras"),
    }),
  );

  // Inés ve que Marta es fija, y que lo suyo lo cambia otra persona.
  await abrir(ines.page);
  const fija = await abrirPersona(ines.page, marta.correo, PERSONAS.administraRoles.nombre);
  await expect(fija.getByText(texto("talento.equipo_de_coddvisor.es_fijo"))).toBeVisible();
  for (const nombre of [
    texto("talento.integrantes.cambiar_rol"),
    texto("talento.equipo_de_coddvisor.quitar"),
  ])
    await expect(boton(fija, nombre)).toHaveCount(0);
  await boton(fija, texto("talento.integrantes.cerrar")).click();
  const deInes = await abrirPersona(ines.page, ines.correo, ines.nombre);
  await expect(deInes.getByText(texto("talento.equipo_de_coddvisor.es_usted"))).toBeVisible();
  await expect(boton(deInes, texto("talento.equipo_de_coddvisor.quitar"))).toHaveCount(0);
});

test("RF-TAL-52: si otra persona la cambió primero, vale lo suyo, y quien llegó segundo ve cómo quedó", async ({
  browser,
  page,
}) => {
  test.setTimeout(120_000);
  const marta = await administra(page, PERSONAS.administraALaVez);
  const lucia = await sumar(browser, marta, { nombre: "Lucía A La Vez" });
  await abrir(page);
  const p = await abrirPersona(page, lucia.correo, lucia.nombre);
  await boton(p, texto("talento.integrantes.cambiar_rol")).click();
  // Mientras tanto, otra pantalla le cambia el rol.
  const antes = await api(
    page,
    `/api/equipo/personas/${await lugarDe(marta, lucia.correo)}/rol`,
    "POST",
    { opId: crypto.randomUUID(), rol: "solo_cifras", codigo: await marta.codigo() },
  );
  expect(antes.estado, JSON.stringify(antes.datos)).toBe(200);
  const cambia = page.getByRole("dialog");
  await cambia.getByRole("radio", { name: new RegExp(`^${ROL("administrador")}`) }).check();
  await conCodigo(marta, cambia, texto("talento.integrantes.guardar_rol"));
  const quedo = panel(page, lucia.nombre);
  await expect(quedo.getByText(texto("talento.equipo_de_coddvisor.cambio_a_la_vez"))).toBeVisible();
  await expect(quedo).toContainText(ROL("solo_cifras"));
  await expect(quedo).not.toContainText(ROL("administrador"));
});

test("RF-TAL-52: quitar el acceso pregunta antes y vale en el momento; devolverlo pide un código y vuelve con su rol", async ({
  browser,
  page,
}) => {
  test.setTimeout(120_000);
  const marta = await administra(page, PERSONAS.administraAccesos);
  const lucia = await sumar(browser, marta, { nombre: "Lucía Sale" });
  await lucia.page.goto("/equipo");
  await expect(lucia.page.getByText(texto("talento.equipo.bajada"))).toBeVisible();

  await abrir(page);
  const p = await abrirPersona(page, lucia.correo, lucia.nombre);
  await boton(p, texto("talento.equipo_de_coddvisor.quitar")).click();
  const pregunta = page.getByRole("dialog", {
    name: texto("talento.equipo_de_coddvisor.quitar_titulo", { nombre: lucia.nombre }),
  });
  await expect(pregunta).toBeVisible();
  await revisar(page, "la pregunta de quitar el acceso");
  await boton(pregunta, texto("talento.equipo_de_coddvisor.quitar")).click();
  await expect(
    page.getByText(texto("talento.equipo_de_coddvisor.quitado", { nombre: lucia.nombre })),
  ).toBeVisible();
  await expect(filaDe(page, lucia.correo)).toContainText(
    texto("talento.equipo_de_coddvisor.sin_acceso"),
  );
  await expect(ultimoCambio(page)).toContainText(
    texto("talento.equipo_de_coddvisor.cambio.quito", { nombre: lucia.nombre }),
  );
  // La persona tenía el panel abierto: lo siguiente que pide ya no trae nada.
  await lucia.page.reload();
  await expect(lucia.page.getByText(texto("talento.equipo.no_es_del_equipo"))).toBeVisible();

  const deNuevo = await abrirPersona(page, lucia.correo, lucia.nombre);
  await boton(deNuevo, texto("talento.integrantes.reactivar")).click();
  await conCodigo(marta, page.getByRole("dialog"), texto("talento.integrantes.reactivar"));
  await expect(
    page.getByText(texto("talento.integrantes.reactivado", { nombre: lucia.nombre })),
  ).toBeVisible();
  await expect(filaDe(page, lucia.correo)).toContainText(ROL("revisor"));
  await expect(filaDe(page, lucia.correo)).toContainText(
    texto("talento.integrantes.situacion.activa"),
  );
  await expect(ultimoCambio(page)).toContainText(
    texto("talento.equipo_de_coddvisor.cambio.devolvio", { nombre: lucia.nombre }),
  );
});

test("RF-TAL-52: el historial sigue de a pocas filas, del más nuevo al más viejo y sin repetir", async ({
  page,
}) => {
  const marta = await administra(page, PERSONAS.administraHistorial);
  for (const nombre of ["Primera Persona", "Segunda Persona", "Tercera Persona"])
    await invitar(marta, { nombre });
  await deATantas(page, 2);
  await page.goto(RUTA);
  const filas = historial(page).locator("tbody").getByRole("row");
  const invito = (nombre: string) =>
    texto("talento.equipo_de_coddvisor.cambio.invito", { nombre, rol: ROL("revisor") });
  await expect(filas).toHaveCount(2);
  await expect(filas.nth(0)).toContainText(invito("Tercera Persona"));
  await expect(filas.nth(1)).toContainText(invito("Segunda Persona"));
  await boton(page, texto("talento.equipo_de_coddvisor.mas_cambios")).click();
  await expect(filas.nth(2)).toContainText(invito("Primera Persona"));
  await expect(filas.filter({ hasText: invito("Tercera Persona") })).toHaveCount(1);
});

test("RF-TAL-52, EX-04: si se guardó y la respuesta se perdió, tocar otra vez con el código nuevo no dice que otra persona lo cambió", async ({
  browser,
  page,
}) => {
  test.setTimeout(120_000);
  const marta = await administra(page, PERSONAS.administraReintenta);
  const lucia = await sumar(browser, marta, { nombre: "Lucía Reintenta" });
  await abrir(page);
  const p = await abrirPersona(page, lucia.correo, lucia.nombre);
  await boton(p, texto("talento.integrantes.cambiar_rol")).click();
  // El panel dice a quién se le cambia: en el teléfono tapa la lista.
  const cambia = panel(page, texto("talento.equipo_de_coddvisor.rol_de", { nombre: lucia.nombre }));
  await cambia.getByRole("radio", { name: new RegExp(`^${ROL("solo_cifras")}`) }).check();
  await page.route(
    /\/rol$/,
    async (r) => {
      expect((await r.fetch()).status()).toBe(200);
      await r.abort();
    },
    { times: 1 },
  );
  await conCodigo(marta, cambia, texto("talento.integrantes.guardar_rol"));
  await expect(cambia.getByRole("alert")).toBeVisible();
  // Pasó medio minuto: su app ya muestra otro.
  await elCodigo(cambia).fill(await marta.codigo(1));
  await boton(cambia, texto("talento.integrantes.guardar_rol")).click();
  await expect(
    page.getByText(
      texto("talento.equipo_de_coddvisor.rol_guardado", {
        nombre: lucia.nombre,
        rol: ROL("solo_cifras"),
      }),
    ),
  ).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("RF-TAL-52, EX-04: si alguien aceptó o canceló primero, dice qué no se hizo, y no lo muestra como hecho", async ({
  browser,
  page,
}) => {
  test.setTimeout(180_000);
  const marta = await administra(page, PERSONAS.administraLlegaTarde);
  const acepta = await invitar(marta, { nombre: "Ana Acepta", correo: correoNuevo("ana") });
  const beto = await invitar(marta, { nombre: "Beto Acepta", correo: correoNuevo("beto") });
  const otra = await invitar(marta, { nombre: "Carla Cancelada", correo: correoNuevo("carla") });
  await abrir(page);

  // Enviar otra vez a quien ya aceptó: no habla de cancelar.
  await invitacionDe(page, acepta.correo).getByRole("button", { name: acepta.nombre }).click();
  await boton(
    page.getByRole("dialog"),
    texto("talento.equipo_de_coddvisor.enviar_otra_vez"),
  ).click();
  await (await aceptar(browser, acepta)).context().close();
  await conCodigo(
    marta,
    page.getByRole("dialog"),
    texto("talento.equipo_de_coddvisor.enviar_otra_vez"),
  );
  await expect(panel(page, acepta.nombre).getByRole("alert")).toHaveText(
    texto("talento.equipo_de_coddvisor.acepto_antes_de_enviar", { nombre: acepta.nombre }),
  );
  await boton(page.getByRole("dialog"), texto("talento.integrantes.cerrar")).click();

  // Cancelar a quien ya aceptó.
  await invitacionDe(page, beto.correo).getByRole("button", { name: beto.nombre }).click();
  await (await aceptar(browser, beto)).context().close();
  await boton(page.getByRole("dialog"), texto("talento.integrantes.cancelar_invitacion")).click();
  await expect(panel(page, beto.nombre).getByRole("alert")).toHaveText(
    texto("talento.equipo_de_coddvisor.acepto_antes", { nombre: beto.nombre }),
  );
  await boton(page.getByRole("dialog"), texto("talento.integrantes.cerrar")).click();

  // Cancelar una que ya se canceló: queda dicho como lo que es, y no se va solo.
  await invitacionDe(page, otra.correo).getByRole("button", { name: otra.nombre }).click();
  await cancelar(marta, otra);
  await boton(page.getByRole("dialog"), texto("talento.integrantes.cancelar_invitacion")).click();
  await expect(page.getByRole("alert")).toHaveText(
    texto("talento.equipo_de_coddvisor.ya_no_esperaba"),
  );
  await expect(invitacionDe(page, otra.correo)).toHaveCount(0);
});

test("RF-TAL-52, EX-11: al quitarle el acceso a quien invitó, avisa que esas invitaciones dejan de valer", async ({
  browser,
  page,
}) => {
  test.setTimeout(120_000);
  const marta = await administra(page, PERSONAS.administraQuita);
  const ines = await sumar(browser, marta, { nombre: "Inés Que Invita", rol: "administrador" });
  await abrir(page);
  // Sin invitaciones suyas, no se dice nada de más.
  const alQuitar = texto("talento.equipo_de_coddvisor.al_quitar");
  const p = await abrirPersona(page, ines.correo, ines.nombre);
  await boton(p, texto("talento.equipo_de_coddvisor.quitar")).click();
  await expect(page.getByText(alQuitar)).toHaveCount(0);
  await cambiando<InvitacionesAlEquipo>(
    page,
    /\/api\/equipo\/personas\/invitaciones(\?.*)?$/,
    "GET",
    (r) => ({ ...r, filas: r.filas.map((f) => ({ ...f, invita: ines.nombre })) }),
  );
  await invitar(marta, { nombre: "Alguien Que Espera" });
  await page.reload();
  await abrirPersona(page, ines.correo, ines.nombre);
  await boton(p, texto("talento.equipo_de_coddvisor.quitar")).click();
  await expect(page.getByText(alQuitar)).toBeVisible();
  await boton(page.getByRole("dialog").last(), texto("talento.equipo_de_coddvisor.quitar")).click();
  // Su fila cambia de lugar, y el foco sigue en ella.
  await expect(filaDe(page, ines.correo).getByRole("button", { name: ines.nombre })).toBeFocused();
});

test("RF-TAL-52, EX-29: «Ver más» lleva el foco a la primera nueva y no repite filas, aunque se toquen dos a la vez", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const marta = await administra(page, PERSONAS.administraVeMas);
  for (const nombre of ["Uno Espera", "Dos Espera", "Tres Espera"])
    await invitar(marta, { nombre });
  await deATantas(page, 1);
  await page.goto(RUTA);
  const deInvitaciones = invitaciones(page).getByRole("listitem");
  const cambios = historial(page).locator("tbody").getByRole("row");
  await expect(deInvitaciones).toHaveCount(1);
  // Las dos listas tardan, y la primera se toca otra vez mientras llega.
  await page.route(/\/api\/equipo\/personas\/(invitaciones|historial)\?.*cursor/, async (r) => {
    await new Promise((l) => setTimeout(l, 400));
    await r.fallback();
  });
  const mas = boton(page, texto("talento.equipo_de_coddvisor.mas_invitaciones"));
  await mas.click();
  await boton(page, texto("talento.equipo_de_coddvisor.mas_cambios")).click();
  await mas.click({ force: true });
  await expect(deInvitaciones).toHaveCount(2);
  await expect(cambios).toHaveCount(2);
  await expect(cambios.nth(1).getByRole("rowheader")).toBeFocused();
  await mas.click();
  await expect(deInvitaciones).toHaveCount(3);
  await expect(deInvitaciones.nth(2).getByRole("button")).toBeFocused();
  const leidas = await deInvitaciones.allTextContents();
  expect(new Set(leidas).size).toBe(3);
});

test("RF-TAL-52, EX-12: si vence el código con el panel abierto, dice que no se guardó y al darlo sigue con lo escrito", async ({
  browser,
  page,
}) => {
  test.setTimeout(120_000);
  const marta = await administra(page, PERSONAS.administraVence);
  const lucia = await sumar(browser, marta, { nombre: "Lucia Vence" });
  await abrir(page);
  const p = await abrirPersona(page, lucia.correo, lucia.nombre);
  await boton(p, texto("talento.equipo_de_coddvisor.corregir_su_nombre")).click();
  await page
    .getByRole("dialog")
    .getByRole("textbox", { name: texto("talento.equipo_de_coddvisor.nombre") })
    .fill("Lucía Vence Bien");
  // Pasaron las horas: el servidor responde como si no existiera.
  await page.route(/\/api\/equipo\/personas/, (r) =>
    r.fulfill({ status: 404, contentType: "application/problem+json", body: "{}" }),
  );
  await boton(
    page.getByRole("dialog"),
    texto("talento.equipo_de_coddvisor.guardar_nombre"),
  ).click();
  await expect(page.getByRole("alert")).toHaveText(texto("talento.equipo_de_coddvisor.vencio"));
  await revisar(page, "el código que venció con el panel abierto");
  await page.unrouteAll();
  await page
    .getByRole("textbox", { name: texto("talento.equipo.codigo") })
    .fill(await marta.codigo());
  await boton(page, texto("talento.equipo.dar_codigo")).click();
  const sigue = page.getByRole("dialog");
  await expect(
    sigue.getByRole("textbox", { name: texto("talento.equipo_de_coddvisor.nombre") }),
  ).toHaveValue("Lucía Vence Bien");
  await boton(sigue, texto("talento.equipo_de_coddvisor.guardar_nombre")).click();
  await expect(filaDe(page, lucia.correo)).toContainText("Lucía Vence Bien");
});

test("RF-TAL-52: el enlace no espera a las listas: el panel se puede cerrar, y si no se pudieron leer se dice", async ({
  page,
}) => {
  const marta = await administra(page, PERSONAS.administraListasLentas);
  await abrir(page);
  await boton(page, texto("talento.integrantes.invitar")).click();
  await llenar(page, { nombre: "Lucía Rápida", correo: correoNuevo() });
  await page.route(/\/api\/equipo\/personas(\?.*)?$/, (r) => r.abort());
  await conCodigo(
    marta,
    panel(page, texto("talento.equipo_de_coddvisor.revise")),
    texto("talento.equipo_de_coddvisor.enviar"),
  );
  const lista = panel(page, texto("talento.equipo_de_coddvisor.lista"));
  await expect(lista.getByText(`${ORIGEN}/equipo/invitacion#`)).toBeVisible();
  await boton(lista, texto("talento.integrantes.cerrar")).click();
  await expect(page.getByRole("alert")).toContainText(
    texto("talento.equipo_de_coddvisor.lista_vieja"),
  );
  await page.unrouteAll();
  await boton(page, texto("talento.error.reintentar")).click();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(invitaciones(page)).toContainText("Lucía Rápida");
});

test("RF-TAL-52, EX-18: en el teléfono, los cuatro nombres de la barra de abajo entran, y ningún ícono toca la raya", async ({
  page,
}) => {
  await administra(page, PERSONAS.administraVeLaBarra);
  await abrir(page);
  const barra = page.locator("[data-barra-de-abajo]");
  await expect(barra.getByRole("link")).toHaveCount(3);
  const medidas = await barra.evaluate((b) => {
    const { top, bottom } = b.getBoundingClientRect();
    // Lo que se ve: el menú de la cuenta, cerrado, también vive aquí.
    const lugares = [...b.querySelectorAll("a, button")].filter((p) => p.checkVisibility());
    return lugares.map((p) => ({
      nombre: p.textContent,
      arriba: (p.querySelector("svg")?.getBoundingClientRect().top ?? 0) - top,
      abajo: bottom - (p.querySelector("span")?.getBoundingClientRect().bottom ?? 0),
    }));
  });
  expect(medidas).toHaveLength(4);
  for (const m of medidas) {
    // La raya de la marcada mide 2.
    expect(m.arriba, `el ícono de «${m.nombre}»`).toBeGreaterThan(3);
    expect(m.abajo, `el nombre «${m.nombre}»`).toBeGreaterThan(3);
  }
});
