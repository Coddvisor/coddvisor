// Pasar de un aviso a otro (revisión de privacidad de R12 4a, RF-TAL-07 y RF-TAL-17). Nació con el aviso
// al lado de la lista; desde R36 cada tarjeta abre la página de su aviso, y los mismos casos se miden de
// página a página.
//
// Lo que se marcó, se mandó o se leyó en el aviso A no puede seguir en el aviso B: el sí al
// negocio A no es un sí al negocio B, y el reporte de A no es un reporte de B.
import type { FichaPublica, ListaPublica } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos";
import { expect, type Page, test } from "@playwright/test";

const COMPUTADORA = { width: 1280, height: 800 } as const;
const NEGOCIO_A = "Pollería La Esquina del Sabor";
const NEGOCIO_B = "Bodega Don Lucho";
const A = crypto.randomUUID();
const B = crypto.randomUUID();
const C = crypto.randomUUID();
const HOY = new Date().toISOString();

const opcion = () => ({
  id: crypto.randomUUID(),
  sueldo: "1200.00",
  moneda: "PEN",
  unidad: "mes",
  horasPorSemana: 48,
  diasPorSemana: 6,
  personas: 1,
});

const ficha = (id: string, puesto: string, nombrePublico: string | null): FichaPublica => ({
  id,
  // La dirección que se lee (RF-TAL-31) es aquí el mismo identificador: el servidor acepta los dos.
  direccion: id,
  puesto,
  oficio: "cocina",
  distrito: "Comas",
  publicadoEn: HOY,
  opciones: [opcion()],
  numeroDeVersion: 1,
  tareas: "Atender.",
  pideExperiencia: false,
  venceEn: HOY,
  nombrePublico,
  rucActivoYHabido: true,
});

const FICHAS: Readonly<Record<string, FichaPublica>> = {
  [A]: ficha(A, "Ayudante de cocina", NEGOCIO_A),
  [B]: ficha(B, "Cajera", NEGOCIO_B),
  // Un negocio de una persona con RUC 10: el servidor manda nombrePublico null.
  [C]: ficha(C, "Repartidor", null),
};

// La lista, con el nombre del negocio colado en cada fila, como si el servidor lo filtrara mal: la
// tarjeta igual no debe pintarlo en ningún texto ni atributo.
const LISTA = {
  avisos: Object.values(FICHAS).map((f) => ({
    id: f.id,
    puesto: f.puesto,
    oficio: f.oficio,
    distrito: f.distrito,
    publicadoEn: f.publicadoEn,
    direccion: f.direccion,
    opciones: f.opciones.map(({ id: _id, ...o }) => o),
    nombrePublico: f.nombrePublico,
  })),
  siguiente: null,
} satisfies ListaPublica & object;

interface Pedidos {
  fichas: string[];
  reportes: string[];
  postulaciones: unknown[];
  visitas: string[];
}

async function preparar(page: Page): Promise<Pedidos> {
  const p: Pedidos = { fichas: [], reportes: [], postulaciones: [], visitas: [] };
  await page.route(/\/api\/talento\/publico\/avisos(\?.*)?$/, (r) => r.fulfill({ json: LISTA }));
  await page.route(/\/api\/talento\/publico\/avisos\/[0-9a-f-]{36}$/, (r) => {
    const id = new URL(r.request().url()).pathname.split("/").at(-1) ?? "";
    p.fichas.push(id);
    const f = FICHAS[id];
    return f ? r.fulfill({ json: f }) : r.fulfill({ status: 404, json: {} });
  });
  await page.route(/\/api\/talento\/publico\/avisos\/[0-9a-f-]{36}\/reportes$/, (r) => {
    p.reportes.push(new URL(r.request().url()).pathname.split("/").at(-2) ?? "");
    return r.fulfill({ json: { recibido: true } });
  });
  // Una persona con cuenta y el perfil completo.
  await page.route(/\/api\/talento\/perfil$/, (r) =>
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
  await page.route(/\/api\/talento\/postulaciones$/, (r) => {
    p.postulaciones.push(r.request().postDataJSON());
    return r.fulfill({ status: 409, json: { clave: "talento.errores.ya_postulo" } });
  });
  await page.route(/\/api\/talento\/visitas$/, (r) => {
    p.visitas.push(r.request().postData() ?? "");
    return r.fulfill({ status: 204, body: "" });
  });
  return p;
}

const lista = (page: Page) => page.getByRole("list", { name: texto("talento.publico.titulo") });
const tarjeta = (page: Page, puesto: string) => lista(page).getByRole("link", { name: puesto });
const titulo = (page: Page) => page.getByRole("heading", { level: 1 });
const principal = (page: Page) => page.getByRole("main");

/** Toca la tarjeta y espera la página del aviso. */
async function abrir(page: Page, puesto: string) {
  await tarjeta(page, puesto).click();
  await expect(titulo(page)).toHaveText(puesto);
}

/** Vuelve a la lista sin recargar, como con «Atrás» del navegador: lo que quedara en memoria seguiría. */
async function volverALaLista(page: Page) {
  await page.goBack();
  await expect(lista(page)).toBeVisible();
}

/** El panel de postular tapa la página (R12, T42): para irse, primero se cierra. */
const cerrarElPanel = (page: Page) =>
  page.getByRole("button", { name: texto("talento.postular.cerrar") }).click();
const postular = (page: Page) =>
  page.getByRole("button", { name: texto("talento.postular.boton") });
const reportar = (page: Page) =>
  page.getByRole("button", { name: texto("talento.reportes.boton") });

test.beforeEach(async ({ page }) => page.setViewportSize(COMPUTADORA));

test("RF-TAL-17: reportar el aviso A no deja el aviso B como «reporte recibido»", async ({
  page,
}) => {
  const p = await preparar(page);
  await page.goto("/");
  await abrir(page, "Ayudante de cocina");
  await reportar(page).click();
  const dialogo = page.getByRole("dialog");
  await dialogo.getByRole("radio").first().check();
  await dialogo.getByRole("button", { name: texto("talento.reportes.si") }).click();
  await expect(principal(page)).toContainText(texto("talento.reportes.recibido"));
  expect(p.reportes).toEqual([A]);

  await volverALaLista(page);
  await abrir(page, "Cajera");
  // B no se reportó: debe ofrecer reportarlo, no decir que se recibió.
  await expect(reportar(page)).toBeVisible();
  await expect(principal(page)).not.toContainText(texto("talento.reportes.recibido"));
});

test("RF-TAL-07: aceptar para el negocio A no deja aceptado al pasar al negocio B", async ({
  page,
}) => {
  await preparar(page);
  await page.goto("/");
  await abrir(page, "Ayudante de cocina");
  await postular(page).click();
  await page.getByRole("checkbox").check();

  await cerrarElPanel(page);
  await volverALaLista(page);
  await abrir(page, "Cajera");
  await expect(principal(page)).toContainText(NEGOCIO_B);
  // «Acepto que el negocio vea mi nombre… solo para este aviso»: lo marcó leyendo a A, no a B. B empieza
  // de cero: ninguna casilla marcada, abra o no su hoja para postular.
  await expect(page.getByRole("checkbox", { checked: true })).toHaveCount(0);
});

test("RF-TAL-07: «Enviar» en B no postula con el sí que se dio en A", async ({ page }) => {
  const p = await preparar(page);
  await page.goto("/");
  await abrir(page, "Ayudante de cocina");
  await postular(page).click();
  await page.getByRole("checkbox").check();

  await cerrarElPanel(page);
  await volverALaLista(page);
  await abrir(page, "Cajera");
  await postular(page).click();
  const radio = page.getByRole("dialog").getByRole("radio").first();
  if (!(await radio.isChecked())) await radio.check();
  await page.getByRole("button", { name: texto("talento.postular.enviar") }).click();
  await page.waitForTimeout(500);
  // Sin marcar el consentimiento en B, no debe salir ninguna postulación hacia el negocio B.
  expect(p.postulaciones).toEqual([]);
});

// Con «Atrás» el aviso cambia sin cerrar antes el panel: el de A no puede quedar abierto ni marcado.
test("RF-TAL-07: volver al aviso A con el panel de B abierto no deja ningún panel", async ({
  page,
}) => {
  await preparar(page);
  await page.goto("/");
  await abrir(page, "Ayudante de cocina");
  // Con su «Volver», que suma una entrada al historial: así «Atrás» dos veces llega a A sin pasar por la lista.
  await page.getByRole("link", { name: texto("talento.publico.volver") }).click();
  await abrir(page, "Cajera");
  await postular(page).click();
  await page.getByRole("checkbox").check();

  await page.evaluate(() => window.history.go(-2));
  await expect(titulo(page)).toHaveText("Ayudante de cocina");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("RF-TAL-07: el «Ya postuló a este aviso» de A no se queda escrito en el aviso B", async ({
  page,
}) => {
  const p = await preparar(page);
  await page.goto("/");
  await abrir(page, "Ayudante de cocina");
  await postular(page).click();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: texto("talento.postular.enviar") }).click();
  await expect(page.getByRole("dialog")).toContainText(texto("talento.errores.ya_postulo"));
  expect(p.postulaciones).toHaveLength(1);

  await cerrarElPanel(page);
  await volverALaLista(page);
  await abrir(page, "Cajera");
  await expect(page.locator("body")).not.toContainText(texto("talento.errores.ya_postulo"));
});

test("RF-TAL-07: ninguna tarjeta lleva el negocio en texto ni en atributo, aunque la lista lo traiga", async ({
  page,
}) => {
  await preparar(page);
  await page.goto("/");
  await expect(tarjeta(page, "Cajera")).toBeVisible();
  const html = await lista(page).evaluate((e) => e.outerHTML);
  for (const n of [NEGOCIO_A, NEGOCIO_B]) expect(html).not.toContain(n);
  for (const n of [NEGOCIO_A, NEGOCIO_B]) expect(await page.title()).not.toContain(n);
});

test("RF-TAL-07: con RUC 10, la página del aviso dice «Negocio de una persona con RUC»", async ({
  page,
}) => {
  await preparar(page);
  await page.goto("/");
  await abrir(page, "Repartidor");
  await expect(principal(page)).toContainText(texto("talento.publico.negocio_persona"));
});

test("RF-TAL-07: el aviso no se pide al entrar ni al pasar el puntero; sí al tocarlo", async ({
  page,
}) => {
  const p = await preparar(page);
  await page.goto("/");
  const pasarPorTodas = async () => {
    for (const puesto of ["Ayudante de cocina", "Cajera", "Repartidor"]) {
      await tarjeta(page, puesto).hover();
      await tarjeta(page, puesto).focus();
    }
    await page.waitForTimeout(800);
  };
  await pasarPorTodas();
  expect(p.fichas).toEqual([]);
  await abrir(page, "Cajera");
  expect(p.fichas).toEqual([B]);
  // Ni al volver a la lista se adelanta nada.
  await volverALaLista(page);
  await pasarPorTodas();
  expect(p.fichas).toEqual([B]);
});

test("RF-TAL-07, EX-08: abrir un aviso y volver no sube la lista al principio", async ({
  page,
}) => {
  await preparar(page);
  await page.setViewportSize({ width: COMPUTADORA.width, height: 480 });
  await page.goto("/");
  await tarjeta(page, "Repartidor").scrollIntoViewIfNeeded();
  const antes = await page.evaluate(() => window.scrollY);
  expect(antes).toBeGreaterThan(0);
  await abrir(page, "Repartidor");
  await volverALaLista(page);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(antes);
});

test("RF-TAL-07, EX-08: con Ctrl o Cmd, la tarjeta abre el aviso en otra pestaña y la lista se queda", async ({
  page,
}) => {
  await preparar(page);
  await page.goto("/");
  const [otra] = await Promise.all([
    page.context().waitForEvent("page"),
    tarjeta(page, "Cajera").click({ modifiers: ["ControlOrMeta"] }),
  ]);
  await otra.waitForLoadState();
  expect(new URL(otra.url()).pathname).toBe(`/aviso/${B}`);
  expect(new URL(page.url()).pathname).toBe("/");
  expect(new URL(page.url()).search).toBe("");
  await otra.close();
});

test("RF-TAL-07, EX-08: una dirección con el aviso elegido lleva a la página del aviso, en el teléfono y en la computadora", async ({
  page,
}) => {
  await preparar(page);
  for (const ancho of [{ width: 375, height: 812 }, COMPUTADORA]) {
    await page.setViewportSize(ancho);
    await page.goto(`/?aviso=${B}`);
    await expect(page).toHaveURL(new RegExp(`/aviso/${B}$`));
    await expect(titulo(page)).toHaveText("Cajera");
  }
});

test("RF-TAL-07, EX-04: si el aviso no llega, su página lo dice, y al volver la lista sigue entera", async ({
  page,
}) => {
  await preparar(page);
  await page.goto("/");
  await page.route(new RegExp(`/api/talento/publico/avisos/${B}$`), (r) => r.abort());
  await tarjeta(page, "Cajera").click();
  await expect(titulo(page)).toHaveText(texto("talento.error.titulo"));
  await expect(page.getByRole("button", { name: texto("talento.error.reintentar") })).toBeVisible();

  await volverALaLista(page);
  // Las tres tarjetas siguen ahí, cada una con su enlace.
  for (const puesto of ["Ayudante de cocina", "Cajera", "Repartidor"])
    await expect(tarjeta(page, puesto)).toBeVisible();
});
