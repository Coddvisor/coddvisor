// La invitación al equipo de Coddvisor (/equipo/invitacion), en Chromium a 375 px (RF-TAL-52, EX-04; R44, T37): lo que
// ve quien la recibió. Entra con el Google de ese correo, prepara su app de códigos y acepta. Con otra cuenta no entra
// ni se entera de a qué correo se envió; y una que ya no vale dice qué pasó y qué hacer. Contra el servidor de verdad.
import { codigoDelPaso, deBase32, pasoDe } from "@coddvisor/identidad/servidor";
import { texto } from "@coddvisor/textos/pruebas";
import { expect, type Page, test } from "@playwright/test";
import {
  aceptar,
  administra,
  apagar,
  cancelar,
  codigoDe,
  conSuApp,
  encender,
  enviarOtraVez,
  googleDe,
  invitar,
} from "./equipo-ayudas.ts";
import { alServidor, entrarComo, otraPagina, type Perfil, perfilDe } from "./escenario.ts";
import { PERSONAS } from "./personas.ts";
import { revisar, revisarBotonDeGoogle } from "./revisar.ts";

const conGoogle = (page: Page) =>
  page.getByRole("button", { name: texto("talento.entrar.boton"), exact: true });
const aceptarla = (page: Page) =>
  page.getByRole("button", { name: texto("identidad.invitacion.aceptar"), exact: true });
const elCodigo = (page: Page) =>
  page.getByRole("textbox", { name: texto("talento.equipo.codigo") });
const titulo = (page: Page, dice: string) =>
  page.getByRole("heading", { level: 1, name: dice, exact: true });

/** El Google que responde cuando la página lo abre: el falso, con este perfil. */
async function googleResponde(page: Page, perfil: Perfil) {
  await page.unroute("https://accounts.google.com/**");
  await page.route("https://accounts.google.com/**", async (ruta) => {
    const pedido = new URL(ruta.request().url());
    const { codigo } = (await alServidor("/__prueba/codigo", perfil)) as { codigo: string };
    const vuelta = new URL(pedido.searchParams.get("redirect_uri") ?? "");
    vuelta.searchParams.set("code", codigo);
    vuelta.searchParams.set("state", pedido.searchParams.get("state") ?? "");
    await ruta.fulfill({ status: 302, headers: { location: vuelta.toString() } });
  });
}

test.beforeEach(() => encender());
test.afterAll(() => apagar());

test("RF-TAL-52: quien no tenía cuenta entra con su invitación, prepara su app, acepta y ya revisa avisos", async ({
  browser,
  page,
}) => {
  test.setTimeout(120_000);
  const marta = await administra(page, PERSONAS.administraAcepta);
  const lucia = await invitar(marta, { nombre: "Lucía Ramos" });
  const suya = await otraPagina(browser);
  await googleResponde(suya, googleDe(lucia.correo, "Lucy R. de Google"));

  // Lo que ve antes de entrar llega con la primera bajada; lo que pide su cuenta, después (RF-TAL-27).
  const aparte: string[] = [];
  suya.on("request", (r) => {
    if (/\/assets\/(?!index-|antes-de-pintar-).*\.js$/.test(r.url())) aparte.push(r.url());
  });
  // Sin haber entrado: hay una invitación, y nada más. El código sale de la barra.
  await suya.goto(lucia.enlace);
  await expect(titulo(suya, texto("talento.invitacion_al_equipo.titulo"))).toBeVisible();
  await expect(suya.getByText(texto("talento.invitacion_al_equipo.entrar_texto"))).toBeVisible();
  await expect(suya).toHaveURL(/\/equipo\/invitacion$/);
  for (const secreto of [lucia.correo, lucia.nombre, PERSONAS.administraAcepta.nombre])
    await expect(suya.locator("body")).not.toContainText(secreto);
  await revisarBotonDeGoogle(conGoogle(suya), "la invitación al equipo");
  await revisar(suya, "la invitación al equipo, sin haber entrado");
  expect(aparte, "sin haber entrado no baja lo que pide cuenta").toEqual([]);

  // Vuelve de Google a su invitación: quién la invita, con qué rol y hasta cuándo.
  await conGoogle(suya).click();
  await expect(suya).toHaveURL(/\/equipo\/invitacion$/);
  await expect(
    suya.getByText(texto("talento.invitacion_al_equipo.le_invita"), { exact: true }),
  ).toBeVisible();
  await expect(suya.getByText(PERSONAS.administraAcepta.nombre)).toBeVisible();
  await expect(suya.getByText(texto("identidad.roles_del_equipo.revisor"))).toBeVisible();
  // Sin su app no hay nada que aceptar todavía.
  await expect(aceptarla(suya)).toHaveCount(0);
  await suya.getByRole("button", { name: texto("talento.equipo.anotar") }).click();
  const clave = (
    (await suya
      .getByText(texto("talento.equipo.clave"), { exact: true })
      .locator("xpath=following-sibling::*[1]")
      .textContent()) ?? ""
  ).trim();
  await revisar(suya, "preparar la app para aceptar la invitación");

  // Un código que no corresponde no acepta nada.
  await elCodigo(suya).fill("000000");
  await aceptarla(suya).click();
  await expect(suya.getByText(texto("talento.equipo.codigo_no_vale"))).toBeVisible();
  await elCodigo(suya).fill(codigoDe(clave));
  await aceptarla(suya).click();

  // Ya es del equipo, con el nombre que escribió quien invitó, y pasa a lo que abre su rol.
  await expect(
    titulo(suya, texto("talento.invitacion_al_equipo.lista", { nombre: "Lucía" })),
  ).toBeVisible();
  await revisar(suya, "ya es del equipo");
  await suya
    .getByRole("link", { name: texto("talento.invitacion_al_equipo.ir_a_revisar") })
    .click();
  await expect(suya).toHaveURL(/\/equipo$/);
  await expect(suya.getByText(texto("talento.equipo.bajada"))).toBeVisible();
  // Si abre otra vez su enlace, no le pide nada: lo lleva a lo mismo.
  await suya.goto(lucia.enlace);
  await expect(
    suya.getByRole("link", { name: texto("talento.invitacion_al_equipo.ir_a_revisar") }),
  ).toBeVisible();
  await expect(elCodigo(suya)).toHaveCount(0);
  await expect(aceptarla(suya)).toHaveCount(0);
});

test("RF-TAL-52: quien ya tiene su app de códigos solo escribe su código, y no se le ofrece preparar otra", async ({
  browser,
  page,
}) => {
  test.setTimeout(120_000);
  const marta = await administra(page, PERSONAS.administraConApp);
  const ines = await invitar(marta, { nombre: "Inés Torres", rol: "solo_cifras" });
  // Preparó su app otro día, en otra sesión.
  const suGoogle = googleDe(ines.correo, "Inés Torres");
  const antes = await otraPagina(browser);
  await entrarComo(antes, suGoogle);
  const clave = await conSuApp(antes, "/api/cuenta/segundo-paso");
  await antes.context().close();

  const suya = await otraPagina(browser);
  await entrarComo(suya, suGoogle);
  await suya.goto(ines.enlace);
  await expect(suya.getByText(texto("identidad.roles_del_equipo.solo_cifras"))).toBeVisible();
  await expect(suya.getByRole("button", { name: texto("talento.equipo.anotar") })).toHaveCount(0);
  await expect(suya.getByText(texto("talento.equipo.clave"), { exact: true })).toHaveCount(0);
  // Si al aceptar se corta la red, el código que ya valió no se pide otra vez.
  await suya.route("**/api/equipo/invitacion/aceptar", (r) => r.abort(), { times: 1 });
  await elCodigo(suya).fill(codigoDelPaso(deBase32(clave), pasoDe(Date.now()) + 1));
  await aceptarla(suya).click();
  await expect(suya.getByRole("alert")).toBeVisible();
  await expect(elCodigo(suya)).toHaveCount(0);
  await aceptarla(suya).click();
  // Su rol abre las cifras, y ahí la lleva.
  await suya
    .getByRole("link", { name: texto("talento.invitacion_al_equipo.ir_a_las_cifras") })
    .click();
  await expect(suya).toHaveURL(/\/equipo\/cifras$/);
});

test("RF-TAL-52: con otra cuenta de Google no entra ni lee a qué correo se envió, tampoco si esa cuenta no existe en Talento", async ({
  browser,
  page,
}) => {
  test.setTimeout(120_000);
  const marta = await administra(page, PERSONAS.administraOtroCorreo);
  const lucia = await invitar(marta, { nombre: "Lucía Ramos" });
  const callado = async (p: Page) => {
    for (const secreto of [lucia.correo, lucia.nombre, PERSONAS.administraOtroCorreo.nombre])
      await expect(p.locator("body")).not.toContainText(secreto);
    await expect(aceptarla(p)).toHaveCount(0);
    await expect(conGoogle(p)).toBeVisible();
  };

  // Con una cuenta que ya existe, dice con cuál entró.
  const otra = await otraPagina(browser);
  await entrarComo(otra, perfilDe(PERSONAS.otraCuentaInvitada));
  await otra.goto(lucia.enlace);
  await expect(titulo(otra, texto("talento.invitacion_al_equipo.otra.titulo"))).toBeVisible();
  await expect(
    otra.getByText(
      texto("talento.invitacion_al_equipo.otra.entro_con", {
        correo: PERSONAS.otraCuentaInvitada.correo,
      }),
    ),
  ).toBeVisible();
  await callado(otra);
  await revisar(otra, "la invitación al equipo, con otra cuenta");

  // Con un Google que no tiene cuenta, la invitación de otro correo no se la da: vuelve sin haber entrado.
  const sinCuenta = await otraPagina(browser);
  await googleResponde(sinCuenta, googleDe("sin-cuenta-en-talento@example.com", "Sin Cuenta"));
  await sinCuenta.goto(lucia.enlace);
  await conGoogle(sinCuenta).click();
  await expect(sinCuenta).toHaveURL(/\/equipo\/invitacion/);
  await expect(titulo(sinCuenta, texto("talento.invitacion_al_equipo.otra.titulo"))).toBeVisible();
  await expect(
    sinCuenta.getByText(texto("talento.invitacion_al_equipo.otra.texto"), { exact: true }),
  ).toBeVisible();
  await callado(sinCuenta);
  // Desde ahí, con el Google correcto, sigue sin volver a buscar el enlace.
  await googleResponde(sinCuenta, googleDe(lucia.correo, "Lucía de Google"));
  await conGoogle(sinCuenta).click();
  await expect(sinCuenta.getByText(PERSONAS.administraOtroCorreo.nombre)).toBeVisible();
});

test("RF-TAL-52, EX-04: vencida, cancelada, ya usada o con un enlace anterior, dice qué pasó y qué hacer", async ({
  browser,
  page,
}) => {
  test.setTimeout(180_000);
  const marta = await administra(page, PERSONAS.administraCerradas);
  const vencida = await invitar(marta);
  await alServidor("/__prueba/invitacion-vencida", { id: vencida.id });
  const cancelada = await invitar(marta);
  await cancelar(marta, cancelada);
  const usada = await invitar(marta);
  await (await aceptar(browser, usada)).context().close();
  const anterior = await invitar(marta);
  await enviarOtraVez(marta, anterior);

  // Sin haber entrado: a quien ya no le vale, entrar no le serviría.
  for (const [caso, i, dice, sigue] of [
    [
      "vencida",
      vencida,
      texto("talento.invitacion_al_equipo.vencida.titulo"),
      texto("talento.invitacion_al_equipo.vencida.texto"),
    ],
    [
      "cancelada",
      cancelada,
      texto("talento.invitacion_al_equipo.cancelada.titulo"),
      texto("talento.invitacion_al_equipo.cancelada.texto"),
    ],
    [
      "usada",
      usada,
      texto("talento.invitacion_al_equipo.usada.titulo"),
      texto("talento.invitacion_al_equipo.usada.texto"),
    ],
    [
      "anterior",
      anterior,
      texto("talento.invitacion_al_equipo.anterior.titulo"),
      texto("talento.invitacion_al_equipo.anterior.texto"),
    ],
  ] as const) {
    const suya = await otraPagina(browser);
    await suya.goto(i.enlace);
    await expect(titulo(suya, dice)).toBeVisible();
    await expect(suya.getByText(sigue)).toBeVisible();
    await expect(aceptarla(suya)).toHaveCount(0);
    await expect(suya.locator("body")).not.toContainText(i.correo);
    await revisar(suya, `la invitación al equipo: ${caso}`);
    await suya.context().close();
  }

  // Un enlace cortado a la mitad.
  await page.goto("/equipo/invitacion#cortado");
  await expect(page.getByText(texto("identidad.invitacion.sin_codigo"))).toBeVisible();
});

test("RF-TAL-52, EX-04: sin internet deja intentar otra vez, y si Google falla lo dice aunque haya otra cuenta abierta", async ({
  browser,
  page,
}) => {
  test.setTimeout(120_000);
  const marta = await administra(page, PERSONAS.administraSinRedAlVer);
  const lucia = await invitar(marta, { nombre: "Lucía Ramos" });
  const suya = await otraPagina(browser);
  await suya.route("**/api/equipo/invitacion/ver", (r) => r.abort());
  await suya.goto(lucia.enlace);
  await expect(suya.getByRole("alert")).toBeVisible();
  await suya.unrouteAll();
  await suya.getByRole("button", { name: texto("talento.error.reintentar") }).click();
  await expect(suya.getByText(texto("talento.invitacion_al_equipo.entrar_texto"))).toBeVisible();

  await entrarComo(suya, perfilDe(PERSONAS.otraCuentaQueFalla));
  await suya.goto("/equipo/invitacion?error=invalid_code");
  await expect(titulo(suya, texto("talento.invitacion_al_equipo.otra.titulo"))).toBeVisible();
  await expect(suya.getByRole("alert")).toHaveText(
    texto("identidad.entrar.errores.google_no_responde"),
  );
});
