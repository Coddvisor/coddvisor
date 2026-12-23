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
