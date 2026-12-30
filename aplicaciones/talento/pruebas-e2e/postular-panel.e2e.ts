// Postular en el panel (R12, T42): encima del aviso, con su pie y su «Cerrar». Mientras está abierto no
// hay botón ámbar ni barra del aviso, y al cerrarlo el foco vuelve a «Quiero postular». El aviso, el
// perfil y la respuesta van simulados: el recorrido de verdad lo prueba postular.e2e.ts.
import type { FichaPublica } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos";
import { expect, type Page, test } from "@playwright/test";

const ID = crypto.randomUUID();
const FICHA: FichaPublica = {
  id: ID,
  direccion: ID,
  puesto: "Ayudante de cocina",
  oficio: "cocina",
  distrito: "Comas",
  publicadoEn: new Date().toISOString(),
  venceEn: new Date().toISOString(),
  numeroDeVersion: 1,
  tareas: "Ayudar en la cocina.",
  pideExperiencia: false,
  nombrePublico: "Negocio de Prueba",
  rucActivoYHabido: true,
  opciones: [1300, 60].map((sueldo, i) => ({
    id: crypto.randomUUID(),
    sueldo: `${sueldo}.00`,
    moneda: "PEN",
    unidad: i === 0 ? ("mes" as const) : ("dia" as const),
    horasPorSemana: 48,
    diasPorSemana: 6,
    personas: 1,
  })),
};

async function abrirElPanel(page: Page) {
  await page.route(`**/api/talento/publico/avisos/${ID}`, (r) => r.fulfill({ json: FICHA }));
  await page.route("**/api/talento/perfil", (r) =>
    r.fulfill({
      json: {
        perfil: {
          id: crypto.randomUUID(),
          nombre: "Rosa",
          fechaNacimiento: "1990-01-01",
          distrito: "Comas",
          celular: "987654321",
          presentacion: null,
          oficios: [],
          experiencia: null,
          version: 1,
        },
      },
    }),
  );
  await page.goto(`/aviso/${ID}`);
  const quiero = page.getByRole("button", { name: texto("talento.postular.boton") });
  await quiero.click();
  const panel = page.getByRole("dialog", {
    name: texto("talento.postular.titulo", { puesto: FICHA.puesto }),
  });
  await expect(panel).toBeVisible();
  return { panel, quiero };
}

test("RF-TAL-08, EX-08, EX-10: el panel va encima del aviso, sin ámbar y sin la barra del aviso", async ({
  page,
}) => {
  const { panel, quiero } = await abrirElPanel(page);
  await expect(page.getByRole("heading", { level: 1, name: FICHA.puesto })).toBeVisible();
  await expect(quiero).toHaveCount(0);
  await expect(page.locator("[data-barra-de-accion]")).toHaveCount(0);
  await expect(panel.locator(".bg-primary")).toHaveCount(0);
  await expect(panel.getByRole("radio")).toHaveCount(2);
  await expect(
    panel.getByRole("button", { name: texto("talento.postular.enviar") }),
  ).toBeInViewport();
});

test("RF-TAL-08, EX-08: «Cerrar» y Escape cierran el panel y el foco vuelve a «Quiero postular»", async ({
  page,
}) => {
  const { panel, quiero } = await abrirElPanel(page);
  await panel.getByRole("button", { name: texto("talento.postular.cerrar") }).click();
  await expect(panel).toHaveCount(0);
  await expect(quiero).toBeFocused();
  await quiero.click();
  await expect(panel).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  await expect(quiero).toBeFocused();
});

test("RF-TAL-08, EX-04: al cerrar y abrir otra vez no quedan los errores de antes", async ({
  page,
}) => {
  const { panel, quiero } = await abrirElPanel(page);
  await panel.getByRole("button", { name: texto("talento.postular.enviar") }).click();
  await expect(panel.getByText(texto("talento.postular.elija_opcion"))).toBeVisible();
  await page.keyboard.press("Escape");
  await quiero.click();
  await expect(panel).toBeVisible();
  await expect(panel.getByText(texto("talento.postular.elija_opcion"))).toHaveCount(0);
  await expect(panel.getByText(texto("talento.postular.acepte"))).toHaveCount(0);
});

test("RF-TAL-08: si en otra pestaña entra otra persona, lo marcado no se envía con su cuenta", async ({
  page,
}) => {
  let cuenta = { id: "rosa", nombre: "Rosa" };
  const enviados: unknown[] = [];
  await page.route("**/api/cuenta", (r) =>
    r.fulfill({ json: { ...cuenta, email: "a@ejemplo.pe", negocioActivo: null } }),
  );
  await page.route("**/api/talento/postulaciones", (r) => {
    enviados.push(r.request().postDataJSON());
    return r.fulfill({ status: 500, body: "" });
  });
  const { panel } = await abrirElPanel(page);
  await panel.getByRole("checkbox").check();
  cuenta = { id: "luis", nombre: "Luis" };
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(panel).toHaveCount(0);
  expect(enviados).toEqual([]);
});

test("RF-TAL-08: si toca Enviar antes de saberse que entró otra persona, tampoco se envía con su cuenta", async ({
  page,
}) => {
  let cuenta = { id: "rosa", nombre: "Rosa" };
  let demora = 0;
  const enviados: unknown[] = [];
  await page.route("**/api/cuenta", async (r) => {
    await new Promise((s) => setTimeout(s, demora));
    await r.fulfill({ json: { ...cuenta, email: "a@ejemplo.pe", negocioActivo: null } });
  });
  await page.route("**/api/talento/postulaciones", (r) => {
    enviados.push(r.request().postDataJSON());
    return r.fulfill({ status: 500, body: "" });
  });
  const { panel } = await abrirElPanel(page);
  await panel.getByRole("radio").first().check();
  await panel.getByRole("checkbox").check();
  cuenta = { id: "luis", nombre: "Luis" };
  demora = 1_500;
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await panel.getByRole("button", { name: texto("talento.postular.enviar") }).click();
  await expect(panel).toHaveCount(0);
  // Empieza de cero, con la cuenta que hay ahora: nada de lo que marcó la primera.
  demora = 0;
  await page.getByRole("button", { name: texto("talento.postular.boton") }).click();
  await expect(panel.getByRole("checkbox")).not.toBeChecked();
  expect(enviados).toEqual([]);
});

test("RF-TAL-08, EX-04: si no se sabe con qué cuenta se está, no se envía y se dice", async ({
  page,
}) => {
  let responde = true;
  const enviados: unknown[] = [];
  await page.route("**/api/cuenta", (r) =>
    responde
      ? r.fulfill({
          json: { id: "rosa", nombre: "Rosa", email: "a@ejemplo.pe", negocioActivo: null },
        })
      : r.fulfill({ status: 503, body: "" }),
  );
  await page.route("**/api/talento/postulaciones", (r) => {
    enviados.push(r.request().postDataJSON());
    return r.fulfill({ status: 500, body: "" });
  });
  const { panel } = await abrirElPanel(page);
  await panel.getByRole("radio").first().check();
  await panel.getByRole("checkbox").check();
  responde = false;
  await panel.getByRole("button", { name: texto("talento.postular.enviar") }).click();
  await expect(panel.getByRole("alert")).toBeVisible();
  // Lo marcado sigue ahí para reintentar.
  await expect(panel.getByRole("checkbox")).toBeChecked();
  expect(enviados).toEqual([]);
});

test("RF-TAL-08 y RF-TAL-01: si la sesión venció al enviar, la entrada conserva el aviso", async ({
  page,
}) => {
  await page.route("**/api/talento/postulaciones", (r) =>
    r.fulfill({ status: 401, json: { clave: "talento.errores.sin_sesion" } }),
  );
  const { panel } = await abrirElPanel(page);
  await panel.getByRole("radio").first().check();
  await panel.getByRole("checkbox").check();
  await panel.getByRole("button", { name: texto("talento.postular.enviar") }).click();
  await expect(page).toHaveURL(new RegExp(`/entrar\\?aviso=${ID}$`));
  await expect(
    page.getByText(texto("talento.entrar.para_postular", { puesto: FICHA.puesto })),
  ).toBeVisible();
});

test("RF-TAL-08, EX-18: en una pantalla muy baja, tras un error, las opciones se pueden ver", async ({
  page,
}) => {
  await page.route("**/api/talento/postulaciones", (r) => r.fulfill({ status: 500, body: "" }));
  await page.setViewportSize({ width: 320, height: 256 });
  const { panel } = await abrirElPanel(page);
  await panel.getByRole("radio").first().check();
  await panel.getByRole("checkbox").check();
  await panel.getByRole("button", { name: texto("talento.postular.enviar") }).click();
  await expect(panel.getByRole("alert")).toBeInViewport();
  await panel.getByRole("radio").first().scrollIntoViewIfNeeded();
  await expect(panel.locator("fieldset label").first()).toBeInViewport({ ratio: 0.9 });
});

/** Los catálogos de verdad, con el consentimiento que se diga. */
async function conConsentimiento(page: Page, consentimiento: { numero: number; clave: string }) {
  await page.route("**/api/talento/publico/catalogos", async (r) => {
    const cat = (await (await r.fetch()).json()) as Record<string, unknown>;
    await r.fulfill({ json: { ...cat, consentimiento } });
  });
}

test("RF-TAL-08: con un texto que esta página todavía no conoce, el aviso abre igual y postular pide recargar", async ({
  page,
}) => {
  // Armada, no escrita: no es una clave del catálogo, y la prueba del catálogo busca las que lo parecen.
  await conConsentimiento(page, { numero: 99, clave: `talento.consentimiento.v${99}` });
  const { panel } = await abrirElPanel(page);
  await expect(page.getByRole("heading", { level: 1, name: FICHA.puesto })).toBeVisible();
  await expect(panel.getByRole("alert")).toHaveText(texto("talento.postular.texto_nuevo"));
  await expect(panel.getByRole("checkbox")).toHaveCount(0);
  await expect(panel.getByRole("button", { name: texto("talento.postular.enviar") })).toHaveCount(
    0,
  );
  // Recargada, la página ya trae la web que lo sabe decir.
  await page.unroute("**/api/talento/publico/catalogos");
  await panel.getByRole("button", { name: texto("talento.postular.recargar") }).click();
  await expect(panel).toHaveCount(0);
  await page.getByRole("button", { name: texto("talento.postular.boton") }).click();
  await expect(panel.getByRole("checkbox")).toBeVisible();
});

test("RF-TAL-08: si el consentimiento cambió, nunca se envía la versión nueva sin haberla leído", async ({
  page,
}) => {
  const enviados: { consentimiento: number; numeroDeVersion: number }[] = [];
  await page.route("**/api/cuenta", (r) =>
    r.fulfill({ json: { id: "rosa", nombre: "Rosa", email: "a@ejemplo.pe", negocioActivo: null } }),
  );
  await conConsentimiento(page, { numero: 1, clave: "talento.consentimiento.v1" });
  await page.route("**/api/talento/postulaciones", (r) => {
    enviados.push(r.request().postDataJSON());
    const clave = "talento.errores.postular_cambio";
    return r.fulfill({
      status: 409,
      contentType: "application/problem+json",
      body: JSON.stringify({
        type: "about:blank",
        title: clave,
        status: 409,
        clave,
        detalle: ["3", "2"],
      }),
    });
  });
  const { panel } = await abrirElPanel(page);
  const enviar = panel.getByRole("button", { name: texto("talento.postular.enviar") });
  await panel.getByRole("radio").first().check();
  await panel.getByRole("checkbox").check();
  await enviar.click();
  await expect(panel.getByRole("alert")).toHaveText(texto("talento.errores.postular_cambio"));
  // Los catálogos siguen diciendo la de antes: se manda la que se leyó, y la versión del aviso vigente.
  await enviar.click();
  await expect.poll(() => enviados.length).toBe(2);
  expect(enviados.map((e) => [e.numeroDeVersion, e.consentimiento])).toEqual([
    [1, 1],
    [3, 1],
  ]);
  // Llega el texto nuevo: lo marcado para el de antes ya no vale.
  await page.unroute("**/api/talento/publico/catalogos");
  await conConsentimiento(page, { numero: 2, clave: "talento.consentimiento.v2" });
  await enviar.click();
  const nuevo = panel.getByLabel(texto("talento.consentimiento.v2"));
  await expect(nuevo).toBeVisible();
  await expect(nuevo).not.toBeChecked();
});
