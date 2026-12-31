// Las cifras del panel del equipo de Coddvisor (RF-TAL-24, RF-TAL-25; R13, la parte de cifras de T25): quien
// tiene su rol las ve por día, semana y mes, a 375 y a 1280 px, en claro y en oscuro; quien no es del equipo
// no ve nada. Lo que suma cada cifra lo prueban la base y el servidor: aquí se mira lo que se lee.
import { codigoDelPaso, deBase32, pasoDe } from "@coddvisor/identidad/servidor";
import { texto } from "@coddvisor/textos/pruebas";
import { expect, type Page, test } from "@playwright/test";
import { ORIGEN, PERSONAS } from "./personas.ts";
import { revisar } from "./revisar.ts";

type Persona = (typeof PERSONAS)[keyof typeof PERSONAS];

async function alServidor(ruta: string, cuerpo: unknown): Promise<unknown> {
  const r = await fetch(`${ORIGEN}${ruta}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(cuerpo),
  });
  return r.json();
}

async function entrarComo(page: Page, persona: Persona) {
  const perfil = {
    sub: `sub-${crypto.randomUUID()}`,
    email: persona.correo,
    email_verified: true,
    name: persona.nombre,
  };
  await page.route("https://accounts.google.com/**", async (ruta) => {
    const pedido = new URL(ruta.request().url());
    const { codigo } = (await alServidor("/__prueba/codigo", perfil)) as { codigo: string };
    const vuelta = new URL(pedido.searchParams.get("redirect_uri") ?? "");
    vuelta.searchParams.set("code", codigo);
    vuelta.searchParams.set("state", pedido.searchParams.get("state") ?? "");
    await ruta.fulfill({ status: 302, headers: { location: vuelta.toString() } });
  });
  await page.goto("/entrar");
  await page.getByRole("button", { name: texto("talento.entrar.boton") }).click();
  await page.waitForURL(/\/cuenta/);
}

const titulo = (page: Page) =>
  page.getByRole("heading", { level: 1, name: texto("talento.cifras.titulo") });
/** La tarjeta de una cifra: una región con el nombre de su título. */
const dato = (page: Page, clave: string) =>
  page
    .getByRole("region", { name: texto(clave), exact: true })
    .locator("p")
    .first();

test("RF-TAL-24, RF-TAL-25: quien revisa, entrada solo con Google, va del menú a las cifras y las mira por día, semana y mes", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await entrarComo(page, PERSONAS.equipoQueMiraCifras);
  await alServidor("/__prueba/equipo", { correo: PERSONAS.equipoQueMiraCifras.correo });
  await page.goto("/equipo");
  await page.getByRole("link", { name: texto("talento.cifras.titulo"), exact: true }).click();
  await expect(page).toHaveURL(/\/equipo\/cifras$/);
  await expect(titulo(page)).toBeVisible();
  await expect(page.getByText(texto("talento.cifras.bajada_semana", { dias: "7" }))).toBeVisible();
  await revisar(page, "las cifras del servidor de verdad");

  // Sin ninguna visita lo dice una sola vez, y no en cada lista.
  await page.route(
    "**/api/equipo/talento/cifras?*",
    async (r) => {
      const respuesta = await r.fetch();
      const c = await respuesta.json();
      const serie = c.serie.map((p: object) => ({ ...p, visitas: 0 }));
      await r.fulfill({
        response: respuesta,
        json: { ...c, serie, paginas: [], origenes: [], equipos: [] },
      });
    },
    { times: 1 },
  );
  await page.reload();
  await expect(page.getByText(texto("talento.cifras.sin_visitas"))).toHaveCount(1);
  await revisar(page, "las cifras sin visitas");

  // Con cifras conocidas: se lee la suma, la barra de hoy y los nombres del catálogo.
  await page.route("**/api/equipo/talento/cifras?*", async (r) => {
    const respuesta = await r.fetch();
    const c = await respuesta.json();
    await r.fulfill({
      response: respuesta,
      json: {
        ...c,
        serie: c.serie.map((p: object, i: number) => ({
          ...p,
          visitas: i === c.serie.length - 1 ? 1200 : 0,
          postulaciones: 2,
          respondidasATiempo: 1,
        })),
        paginas: [
          { codigo: "aviso", visitas: 900 },
          { codigo: "portada", visitas: 300 },
          { codigo: "cv", visitas: 40 },
        ],
        origenes: [
          { codigo: "whatsapp", visitas: 1100 },
          { codigo: "uno_que_la_web_no_conoce", visitas: 100 },
        ],
        equipos: [{ codigo: "celular", visitas: 1200 }],
        negociosVerificados: 41,
        avisosAbiertos: 63,
        avisosPausados: 3,
      },
    });
  });
  await page.reload();
  const grafico = page.getByRole("slider", { name: texto("talento.cifras.visitas_por_dia") });
  await expect(grafico).toHaveAttribute("aria-valuetext", "Hoy: 1,200 visitas");
  await grafico.press("ArrowLeft");
  await expect(grafico).toHaveAttribute("aria-valuetext", "Ayer: 0 visitas");
  await expect(dato(page, "talento.cifras.postulaciones")).toHaveText("14");
  await expect(dato(page, "talento.cifras.respondidas")).toHaveText("7");
  await expect(dato(page, "talento.cifras.avisos_abiertos")).toHaveText("63");
  const llegan = page.getByRole("list", { name: texto("talento.cifras.de_donde_llegan") });
  await expect(llegan.getByRole("listitem")).toHaveText([/WhatsApp.*1,100/, /Otro.*100/]);
  // El CV a toques, por su nombre (RF-TAL-29).
  const visto = page.getByRole("list", { name: texto("talento.cifras.lo_mas_visto") });
  await expect(visto.getByRole("listitem").last()).toHaveText(/Armar el CV.*40/);
  await revisar(page, "las cifras de una semana");

  for (const [periodo, barras] of [
    ["mes", 30],
    ["dia", null],
  ] as const) {
    await page
      .getByRole("group", { name: texto("talento.cifras.periodo") })
      .getByRole("link", { name: texto(`talento.cifras.${periodo}`) })
      .click();
    await expect(
      page.getByText(texto(`talento.cifras.bajada_${periodo}`, { dias: "30" })),
    ).toBeVisible();
    if (barras) await expect(page.locator("[data-barra]")).toHaveCount(barras);
    await revisar(page, `las cifras por ${periodo}`);
  }
  // La página que se mira queda en la dirección: recargarla la conserva.
  await page.reload();
  await expect(page.getByText(texto("talento.cifras.bajada_dia"))).toBeVisible();
});

test("RF-TAL-24: quien solo ve las cifras y entró hace 13 horas prepara su app, y el código la lleva a las cifras", async ({
  page,
}) => {
  await entrarComo(page, PERSONAS.equipoDeCifrasSinCodigo);
  await alServidor("/__prueba/equipo", {
    correo: PERSONAS.equipoDeCifrasSinCodigo.correo,
    rol: "solo_cifras",
    horas: 13,
  });
  await page.goto("/equipo/cifras");
  await expect(page).toHaveURL(/\/equipo$/);
  // La página lleva el nombre de lo suyo, no el de la revisión, que su rol no trae.
  await expect(titulo(page)).toBeVisible();
  await page.getByRole("button", { name: texto("talento.equipo.anotar") }).click();
  const clave = (
    (await page
      .getByText(texto("talento.equipo.clave"), { exact: true })
      .locator("xpath=following-sibling::*[1]")
      .textContent()) ?? ""
  ).trim();
  await page
    .getByRole("textbox", { name: texto("talento.equipo.codigo") })
    .fill(codigoDelPaso(deBase32(clave), pasoDe(Date.now())));
  await page.getByRole("button", { name: texto("talento.equipo.dar_codigo") }).click();
  await expect(page).toHaveURL(/\/equipo\/cifras$/);
  await expect(titulo(page)).toBeVisible();
  // Su menú no ofrece lo que su rol no trae.
  await expect(
    page.getByRole("link", { name: texto("talento.equipo.titulo"), exact: true }),
  ).toHaveCount(0);
});

test("RF-TAL-24: quien no es del equipo no ve las cifras ni su fila en el menú", async ({
  page,
}) => {
  await entrarComo(page, PERSONAS.personaSinCifras);
  await page.goto("/equipo/cifras");
  await expect(page.getByText(texto("talento.equipo.no_es_del_equipo"))).toBeVisible();
  await expect(titulo(page)).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: texto("talento.cifras.titulo"), exact: true }),
  ).toHaveCount(0);
});
