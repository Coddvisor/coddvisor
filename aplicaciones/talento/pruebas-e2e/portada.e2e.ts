// La portada la pone cada página, no la raíz (RF-TAL-19, EX-08, EX-26, R36). Aquí se mira lo que pasa en el
// camino, que no se ve abriendo cada ruta ya cargada (marco-en-todas-las-rutas.e2e.ts): mientras la lista del
// inicio llega, si no llega, en una dirección que no existe, al ir y volver entre una página con portada y
// otra sin ella, y al ir de una con portada a otra que también la tiene y demora. En todo momento hay una sola
// franja de siete tonos a la vista (al pie de la portada o, si no hay portada, bajo la cabecera), una página ya
// cargada tiene un solo título, y nada salta al llegar los datos.
import { texto } from "@coddvisor/textos";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { entrarComo, perfilDe } from "./escenario.ts";
import { retenerLaLectura } from "./mientras-carga.ts";
import { PERSONAS } from "./personas.ts";

const LISTA = /\/api\/talento\/publico\/avisos(\?|$)/;
const CUENTA = /\/api\/cuenta(\?|$)/;
const ANCHOS = [
  { width: 375, height: 812 },
  { width: 1280, height: 800 },
] as const;

/** Los siete tonos a la vista: al pie de la portada o bajo la cabecera. */
const FRANJA = "> [aria-hidden='true']:has(> span:nth-child(7)):visible";

/** Un solo título, una sola franja a la vista, y dónde está esa franja. */
async function unTituloYUnaFranja(page: Page, donde: "portada" | "cabecera", cuando: string) {
  await expect(page.getByRole("heading", { level: 1 }), `${cuando}: el título`).toHaveCount(1);
  const franjas = page.locator(`:is(header, [data-portada]) ${FRANJA}`);
  await expect(franjas, `${cuando}: una sola franja`).toHaveCount(1);
  await expect(
    page.locator("[data-portada]"),
    `${cuando}: la franja es de la ${donde}`,
  ).toHaveCount(donde === "portada" ? 1 : 0);
}

test("RF-TAL-19, EX-08: mientras la lista llega, el inicio ya tiene su portada, y no se mueve al llegar", async ({
  page,
}) => {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    const lectura = await retenerLaLectura(page, LISTA);
    await page.goto("/", { waitUntil: "commit" });
    await lectura.llego;
    await expect(page.getByText(texto("talento.cargando"))).toBeVisible();
    await unTituloYUnaFranja(page, "portada", `cargando, a ${ancho.width}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      texto("talento.inicio.titulo"),
    );
    const antes = await page.locator("[data-portada]").boundingBox();
    // Lo que carga va con los márgenes de la página, no pegado al borde.
    const cargando = await page.getByText(texto("talento.cargando")).boundingBox();
    const titulo = await page.getByRole("heading", { level: 1 }).boundingBox();
    expect(cargando?.x).toBe(titulo?.x);

    lectura.soltar();
    await expect(page.getByText(texto("talento.cargando"))).toHaveCount(0);
    await unTituloYUnaFranja(page, "portada", `cargado, a ${ancho.width}`);
    expect(await page.locator("[data-portada]").boundingBox()).toEqual(antes);
    await page.unroute(LISTA);
  }
});

test("RF-TAL-19, EX-04: si la lista no llega, el inicio conserva su portada y lo dice debajo", async ({
  page,
}) => {
  await page.route(LISTA, (ruta) => ruta.abort());
  await page.goto("/");
  await expect(page.getByText(texto("talento.publico.no_carga"))).toBeVisible();
  await unTituloYUnaFranja(page, "portada", "sin la lista");
});

test("RF-TAL-19, EX-04: una dirección que no existe no tiene portada: su título y la franja de la cabecera", async ({
  page,
}) => {
  await page.goto("/no-existe");
  await expect(
    page.getByRole("heading", { level: 1, name: texto("talento.no_existe.titulo") }),
  ).toBeVisible();
  await unTituloYUnaFranja(page, "cabecera", "no existe");
});

test("RF-TAL-19, EX-26: al ir y volver entre una página con portada y otra sin ella, la franja pasa de una a otra", async ({
  page,
}) => {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    await page.goto("/");
    await unTituloYUnaFranja(page, "portada", "el inicio");
    await page
      .getByRole("navigation")
      .getByRole("link", { name: texto("talento.menu.para_negocios") })
      .click();
    await expect(page).toHaveURL(/\/para-negocios$/);
    await unTituloYUnaFranja(page, "cabecera", "Para negocios");
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    await unTituloYUnaFranja(page, "portada", "de vuelta en el inicio");
    await page.goForward();
    await expect(page).toHaveURL(/\/para-negocios$/);
    await unTituloYUnaFranja(page, "cabecera", "otra vez en Para negocios");
  }
});

test("RF-TAL-19, EX-33: al pasar de Avisos a Para negocios y a Entrar, la firma, el menú y el pie no se mueven", async ({
  page,
}) => {
  // Desde 1240 px la página ya no llena la pantalla: ahí se nota si una cabecera es más angosta que otra.
  for (const width of [375, 1280, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    const menu = page.getByRole("navigation", { name: texto("talento.menu.nombre") });
    const loDelMarco = async () => {
      const izquierda = async (l: Locator) => (await l.boundingBox())?.x;
      return {
        firma: await izquierda(page.getByRole("banner").getByRole("link").first()),
        avisos: await izquierda(menu.getByRole("link", { name: texto("talento.menu.avisos") })),
        entrar: await izquierda(
          page.getByRole("link", { name: texto("talento.menu.entrar"), exact: true }).first(),
        ),
        pie: await izquierda(page.getByRole("contentinfo").getByRole("link").first()),
      };
    };
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      texto("talento.inicio.titulo"),
    );
    const enAvisos = await loDelMarco();
    await menu.getByRole("link", { name: texto("talento.menu.para_negocios") }).click();
    await expect(page).toHaveURL(/\/para-negocios$/);
    await unTituloYUnaFranja(page, "cabecera", `Para negocios, a ${width}`);
    expect(await loDelMarco(), `en Para negocios, a ${width}`).toEqual(enAvisos);
    await page.goto("/entrar");
    await unTituloYUnaFranja(page, "cabecera", `Entrar, a ${width}`);
    expect(await loDelMarco(), `en Entrar, a ${width}`).toEqual(enAvisos);
  }
});

test("RF-TAL-19, EX-08, EX-26: al ir de una página con portada a otra que también la tiene y demora, se ve solo la de la que llega, ya en su lugar", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.portada));
  const cargando = page.getByText(texto("talento.cargando"));
  const aLaVista = page.locator("[data-portada]").filter({ visible: true });

  /** La otra página demora: ya está su portada, sola, y no se mueve cuando llega lo que faltaba. */
  async function demora(lectura: Awaited<ReturnType<typeof retenerLaLectura>>, titulo: string) {
    await lectura.llego;
    await expect(cargando).toBeVisible();
    // El enrutador deja la página de antes escondida hasta que llega la otra: su portada no se ve.
    await expect(aLaVista, `${titulo}, cargando: una sola portada`).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(titulo);
    await expect(
      page.locator(`:is(header, [data-portada]) ${FRANJA}`),
      `${titulo}, cargando: una sola franja`,
    ).toHaveCount(1);
    const antes = await aLaVista.boundingBox();
    lectura.soltar();
    await expect(cargando).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(titulo);
    await unTituloYUnaFranja(page, "portada", titulo);
    expect(await aLaVista.boundingBox(), `${titulo}: su portada no se movió`).toEqual(antes);
  }

  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    await page.goto("/abrir-negocio");
    await unTituloYUnaFranja(page, "portada", `Registre su negocio, a ${ancho.width}`);

    const lista = await retenerLaLectura(page, LISTA);
    await page
      .getByRole("navigation")
      .getByRole("link", { name: texto("talento.menu.avisos") })
      .click();
    await demora(lista, texto("talento.inicio.titulo"));
    await page.unroute(LISTA);

    // Con la página recién abierta, el registro no tiene guardada la cuenta y la vuelve a pedir.
    await page.reload();
    await expect(page.getByRole("button", { name: texto("talento.menu.su_cuenta") })).toBeVisible();
    await expect(cargando).toHaveCount(0);
    const cuenta = await retenerLaLectura(page, CUENTA);
    await page.goBack();
    await demora(cuenta, texto("talento.abrir.titulo"));
    await page.unroute(CUENTA);
  }
});
