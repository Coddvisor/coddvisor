// Postular sin cuenta vuelve al aviso (R30, T4; RF-TAL-08 y RF-TAL-01): la entrada dice a qué puesto va a
// postular, y después de entrar se abre el panel en el mismo aviso. La entrada, la cuenta y el perfil son los
// del servidor, con el Google falso; el aviso va simulado, para no publicar uno por cada caso.
import type { FichaPublica } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos";
import { expect, type Page, test } from "@playwright/test";
import { api, PERFIL, type Perfil, perfilDe } from "./escenario.ts";
import { ORIGEN, PERSONAS } from "./personas.ts";
import { revisar } from "./revisar.ts";

const ID = crypto.randomUUID();
const FICHA: FichaPublica = {
  id: ID,
  direccion: `ayudante-de-panaderia-${ID}`,
  puesto: "Ayudante de panadería",
  oficio: "cocina",
  distrito: "Comas",
  publicadoEn: new Date().toISOString(),
  venceEn: new Date().toISOString(),
  numeroDeVersion: 1,
  tareas: "Ayudar en el horno.",
  pideExperiencia: false,
  nombrePublico: "Negocio de Prueba",
  rucActivoYHabido: true,
  opciones: [
    {
      id: crypto.randomUUID(),
      sueldo: "1300.00",
      moneda: "PEN",
      unidad: "mes",
      horasPorSemana: 48,
      diasPorSemana: 6,
      personas: 1,
    },
  ],
};

const quiero = (page: Page) => page.getByRole("button", { name: texto("talento.postular.boton") });
const panel = (page: Page) =>
  page.getByRole("dialog", { name: texto("talento.postular.titulo", { puesto: FICHA.puesto }) });
const google = (page: Page) => page.getByRole("button", { name: texto("talento.entrar.boton") });
const paraPostular = (page: Page) =>
  page.getByText(texto("talento.entrar.para_postular", { puesto: FICHA.puesto }), { exact: true });

/** El aviso a la vista, por su número y por su dirección. */
async function conElAviso(page: Page) {
  await page.route(`**/api/talento/publico/avisos/*${ID}`, (r) => r.fulfill({ json: FICHA }));
}

/** El Google falso: entra con esa persona, o falla si no se pasa ninguna. */
async function conGoogle(page: Page, perfil: Perfil | null) {
  await page.unroute("https://accounts.google.com/**");
  await page.route("https://accounts.google.com/**", async (ruta) => {
    const pedido = new URL(ruta.request().url());
    const vuelta = new URL(pedido.searchParams.get("redirect_uri") ?? "");
    vuelta.searchParams.set("state", pedido.searchParams.get("state") ?? "");
    if (perfil) {
      const r = await fetch(`${ORIGEN}/__prueba/codigo`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(perfil),
      });
      vuelta.searchParams.set("code", ((await r.json()) as { codigo: string }).codigo);
    } else vuelta.searchParams.set("error", "access_denied");
    await ruta.fulfill({ status: 302, headers: { location: vuelta.toString() } });
  });
}

/** Deja la cuenta con su perfil completo y sale. */
async function conPerfilCompleto(page: Page, persona: Perfil) {
  await conGoogle(page, persona);
  await page.goto("/entrar");
  await google(page).click();
  await expect(page).toHaveURL(/\/cuenta$/);
  const r = await api(page, "/api/talento/perfil", "PUT", {
    ...PERFIL,
    nombre: persona.name,
    opId: crypto.randomUUID(),
    version: null,
  });
  expect(r.estado, JSON.stringify(r.datos)).toBe(200);
  await page.context().clearCookies();
}

test("RF-TAL-08, RF-TAL-01: sin cuenta, Postular, entrar, y el panel abierto en el mismo aviso", async ({
  page,
}) => {
  await conElAviso(page);
  const persona = perfilDe(PERSONAS.postulaAlVolver);
  await conPerfilCompleto(page, persona);
  await page.goto(`/aviso/${FICHA.direccion}`);
  await quiero(page).click();
  await expect(page).toHaveURL(new RegExp(`/entrar\\?aviso=${ID}$`));
  await expect(paraPostular(page)).toBeVisible();
  await revisar(page, "Entrar para postular");

  // Google falla: se vuelve a la entrada con el mismo puesto, y el mismo botón deja reintentar.
  await conGoogle(page, null);
  await google(page).click();
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(paraPostular(page)).toBeVisible();

  await conGoogle(page, persona);
  await google(page).click();
  await expect(panel(page)).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`/aviso/${FICHA.direccion}$`));

  // Volver a cargar no lo abre otra vez: el pedido se usa una sola vez.
  await page.reload();
  await expect(quiero(page)).toBeVisible();
  await expect(panel(page)).toHaveCount(0);
});

test("RF-TAL-08: con el perfil incompleto, pasa por su perfil y vuelve al aviso con el panel abierto", async ({
  page,
}) => {
  await conElAviso(page);
  await conGoogle(page, perfilDe(PERSONAS.postulaSinPerfil));
  await page.goto(`/entrar?aviso=${ID}`);
  await google(page).click();
  await expect(page).toHaveURL(new RegExp(`/perfil\\?aviso=${ID}$`));
  await page.getByLabel(texto("talento.perfil.nombre"), { exact: true }).fill("Luis Prueba");
  await page
    .getByLabel(texto("talento.perfil.fecha_nacimiento"), { exact: true })
    .fill(PERFIL.fechaNacimiento);
  await page.getByLabel(texto("talento.perfil.distrito"), { exact: true }).fill(PERFIL.distrito);
  await page.getByLabel(texto("talento.perfil.celular"), { exact: true }).fill(PERFIL.celular);
  await page.getByRole("button", { name: texto("talento.perfil.guardar") }).click();
  await expect(panel(page)).toBeVisible();
});

test("RF-TAL-08: si ya había postulado, la ficha lo dice y no abre el panel", async ({ page }) => {
  await conElAviso(page);
  const persona = perfilDe(PERSONAS.yaPostulo);
  await conPerfilCompleto(page, persona);
  await page.route("**/api/talento/mis-postulaciones?*", (r) =>
    r.fulfill({
      json: {
        postulaciones: [
          {
            id: crypto.randomUUID(),
            avisoId: ID,
            opcionId: FICHA.opciones[0]?.id,
            puesto: FICHA.puesto,
            distrito: FICHA.distrito,
            situacion: "enviada",
            motivo: null,
            enviadaEn: new Date().toISOString(),
            venceEn: new Date().toISOString(),
            respondidaEn: null,
            ocupaCupo: true,
            entrevista: null,
            ultimoMensajeDe: null,
          },
        ],
        siguiente: null,
        cupo: { cupo: 5, ocupadas: 1, seLiberaEn: null },
      },
    }),
  );
  await conGoogle(page, persona);
  await page.goto(`/entrar?aviso=${ID}`);
  await google(page).click();
  // Lo dice en la barra del pie, a la vista, con el enlace a lo suyo; y no le pide postular otra vez.
  const aviso = page.getByRole("alert");
  await expect(aviso).toContainText(texto("talento.errores.ya_postulo"));
  await expect(aviso).toBeInViewport({ ratio: 1 });
  await expect(quiero(page)).toHaveCount(0);
  await expect(panel(page)).toHaveCount(0);
});

test("RF-TAL-08: si la sesión se venció al enviar, la entrada conserva el aviso", async ({
  page,
}) => {
  await conElAviso(page);
  const persona = perfilDe(PERSONAS.sesionVencidaAlEnviar);
  await conPerfilCompleto(page, persona);
  await conGoogle(page, persona);
  await page.goto(`/entrar?aviso=${ID}`);
  await google(page).click();
  await expect(panel(page)).toBeVisible();
  await page.context().clearCookies();
  await panel(page).getByRole("checkbox").check();
  await panel(page)
    .getByRole("button", { name: texto("talento.postular.enviar") })
    .click();
  await expect(page).toHaveURL(new RegExp(`/entrar\\?aviso=${ID}$`));
  await expect(paraPostular(page)).toBeVisible();
});

test("RF-TAL-01, RF-TAL-08: con otra cosa que un número de aviso, la entrada es la de siempre y va a su cuenta", async ({
  page,
}) => {
  await conGoogle(page, perfilDe(PERSONAS.entraConOtraCosa));
  await page.goto("/entrar?aviso=https%3A%2F%2Fotro.example%2F");
  await expect(google(page)).toBeVisible();
  await expect(page.getByText(/^Para postular a/)).toHaveCount(0);
  await google(page).click();
  await expect(page).toHaveURL(`${ORIGEN}/cuenta`);
});

test("RF-TAL-01, RF-TAL-08: un enlace armado no le hace pedir a la entrada una ruta que otro escribió", async ({
  page,
}) => {
  const pedidos: string[] = [];
  page.on("request", (r) => {
    const { pathname } = new URL(r.url());
    if (pathname.startsWith("/api/")) pedidos.push(pathname);
  });
  await page.goto("/entrar");
  await expect(google(page)).toBeVisible();
  await page.waitForLoadState("networkidle");
  const deSiempre = new Set(pedidos.splice(0));
  // Escrito como viaja en el enlace: sube de carpeta (%2F es la barra) hasta otra ruta de la API.
  await page.goto("/entrar?aviso=..%2F..%2Fmis-postulaciones%3Fpais%3DPE");
  await expect(google(page)).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(pedidos.filter((p) => !deSiempre.has(p))).toEqual([]);
});

test("RF-TAL-08: si la sesión se venció en su perfil, la entrada conserva el aviso", async ({
  page,
}) => {
  await conElAviso(page);
  await page.goto(`/perfil?aviso=${ID}`);
  await expect(page).toHaveURL(new RegExp(`/entrar\\?aviso=${ID}$`));
  await expect(paraPostular(page)).toBeVisible();
});

test("RF-TAL-08: con el número de un aviso que no está a la vista, la entrada dice lo de siempre", async ({
  page,
}) => {
  await page.goto(`/entrar?aviso=${crypto.randomUUID()}`);
  await expect(google(page)).toBeVisible();
  await expect(page.getByText(/^Para postular a/)).toHaveCount(0);
});
