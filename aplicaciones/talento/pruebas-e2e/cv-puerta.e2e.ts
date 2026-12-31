// RF-TAL-29 (R17, T12): la puerta del CV en el inicio y la invitación del final. La puerta es para quien busca trabajo, con
// cuenta o sin ella; la invitación lleva a Talento en otra pestaña, sin nada de lo escrito.
import type { Catalogos } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos";
import { texto as delCv } from "@coddvisor/textos/cv";
import { type BrowserContext, expect, type Locator, type Page, test } from "@playwright/test";
import { TRABAJOS } from "../src/ancla-de-los-trabajos.ts";
import { boton, enLaPregunta, RUTA, rosaHastaElFinal } from "./cv-ayudas.ts";
import { retenerLaLectura } from "./mientras-carga.ts";
import { ORIGEN } from "./personas.ts";
import { revisar } from "./revisar.ts";

const puerta = (page: Page) =>
  page.getByRole("heading", { name: texto("talento.inicio.cv"), exact: true });
const irAlCv = (page: Page) =>
  page.getByRole("link", { name: texto("talento.inicio.cv_boton"), exact: true });
const invitacion = (page: Page) =>
  page.getByRole("link", { name: delCv("talento.cv.final.enlace"), exact: true });

/** Entra alguien con cuenta; con `negocio`, está del lado del suyo. */
async function conCuenta(page: Page, negocio: string | null) {
  await page.route("**/api/cuenta", (r) =>
    r.fulfill({
      json: {
        id: crypto.randomUUID(),
        nombre: "Persona de Prueba",
        correo: "persona-de-prueba@example.com",
        negocioActivo: negocio,
        partesDelEquipo: [],
      },
    }),
  );
  await page.route("**/api/negocio/permisos", (r) =>
    r.fulfill({
      json: {
        membresiaId: crypto.randomUUID(),
        principal: true,
        permisos: [{ codigo: "talento.publicar_avisos", locales: null }],
        rolesQueDa: [],
        segundoPaso: { situacion: "activo", vigente: true },
      },
    }),
  );
}

for (const width of [360, 1280])
  test(`RF-TAL-29, EX-10: a ${width} px, el inicio lleva al CV sin pedir una cuenta`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    await expect(puerta(page)).toBeVisible();
    await expect(page.getByText(texto("talento.inicio.cv_texto"))).toBeVisible();
    await revisar(page, `el inicio con la puerta del CV, a ${width}`);
    await irAlCv(page).click();
    await expect(page).toHaveURL(RUTA);
    await expect(
      page.getByRole("heading", { level: 1, name: delCv("talento.cv.inicio.titulo") }),
    ).toBeVisible();
    // El atrás del navegador vuelve al inicio.
    await page.goBack();
    await expect(puerta(page)).toBeVisible();
  });

/** Una lista pública con doce avisos, con un oficio que el catálogo trae. */
async function conDoceAvisos(donde: Page | BrowserContext) {
  const r = await donde.request.get(`${ORIGEN}/api/talento/publico/catalogos`);
  const oficio = ((await r.json()) as Catalogos).oficios[0]?.codigo ?? "";
  const avisos = Array.from({ length: 12 }, (_, i) => ({
    id: crypto.randomUUID(),
    direccion: `ayudante-prueba${i}`,
    puesto: `Ayudante ${i + 1}`,
    oficio,
    distrito: "Comas, Lima",
    publicadoEn: "2026-12-01T12:00:00Z",
    opciones: [],
  }));
  await donde.route(/\/api\/talento\/publico\/avisos(\?|$)/, (ruta) =>
    ruta.fulfill({ json: { avisos, siguiente: null } }),
  );
}

for (const width of [360, 1280])
  test(`RF-TAL-29: a ${width} px y con doce avisos, la puerta va debajo de «Trabajos publicados» y antes de la lista`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await conDoceAvisos(page);
    await page.goto("/");
    const arribaDe = async (que: Locator) => (await que.boundingBox())?.y ?? 0;
    const titulo = page.getByRole("heading", { level: 2, name: texto("talento.publico.titulo") });
    const lista = page.getByRole("list", { name: texto("talento.publico.titulo") });
    await expect(lista).toBeVisible();
    expect(await arribaDe(titulo)).toBeLessThan(await arribaDe(puerta(page)));
    expect(await arribaDe(puerta(page))).toBeLessThan(await arribaDe(lista));
    await revisar(page, `doce avisos con la puerta arriba, a ${width}`);
  });

test("RF-TAL-29: si los avisos no cargan, la puerta del CV sigue ahí", async ({ page }) => {
  await page.route("**/api/talento/publico/avisos*", (r) => r.abort());
  await page.goto("/");
  await expect(page.getByText(texto("talento.publico.no_carga"))).toBeVisible();
  await expect(irAlCv(page)).toBeVisible();
});

test("RF-TAL-29: si los avisos llegan y no se pueden dibujar, la puerta del CV también sigue", async ({
  page,
}) => {
  await page.route(/\/api\/talento\/publico\/avisos(\?|$)/, (r) =>
    r.fulfill({ json: { avisos: [{ id: "uno", oficio: "no_existe" }], siguiente: null } }),
  );
  await page.goto("/");
  await expect(page.getByText(texto("talento.publico.no_carga"))).toBeVisible();
  await expect(irAlCv(page)).toBeVisible();
});

test("RF-TAL-29, EX-18: con la letra del navegador al doble, la puerta no parte sus palabras", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Page.setFontSizes", { fontSizes: { standard: 32, fixed: 26 } });
  await page.goto("/");
  // Cada palabra, en un solo renglón: una partida ocupa dos.
  const partidas = await puerta(page).evaluate((h) => {
    const nodo = h.firstChild as Text;
    return [...nodo.data.matchAll(/\S+/g)]
      .filter((m) => {
        const r = document.createRange();
        r.setStart(nodo, m.index);
        r.setEnd(nodo, m.index + m[0].length);
        return new Set([...r.getClientRects()].map((c) => Math.round(c.top))).size > 1;
      })
      .map((m) => m[0]);
  });
  expect(partidas).toEqual([]);
});

test("RF-TAL-29, RF-TAL-59: quien busca trabajo con su cuenta la ve; quien está del lado de su negocio, no", async ({
  page,
}) => {
  await conCuenta(page, null);
  await page.goto("/");
  await expect(irAlCv(page)).toBeVisible();
  await conCuenta(page, crypto.randomUUID());
  await page.reload();
  // El menú ya es el del negocio.
  await expect(page.getByRole("link", { name: texto("talento.menu.publicar") })).toBeVisible();
  await expect(page.getByRole("heading", { name: texto("talento.publico.titulo") })).toBeVisible();
  await expect(puerta(page)).toHaveCount(0);
  await expect(irAlCv(page)).toHaveCount(0);
});

test("RF-TAL-29: la invitación del final abre los trabajos de Talento en otra pestaña, sin nada de lo escrito, y el CV sigue", async ({
  page,
  context,
}) => {
  // La pestaña nueva es otra página: los avisos se ponen para todas.
  await conDoceAvisos(context);
  await rosaHastaElFinal(page);
  const final = page.getByRole("region", { name: delCv("talento.cv.final.titulo") });
  await expect(final).toContainText(delCv("talento.cv.final.texto"));
  // Lo dice antes del enlace: quien lo escucha se entera antes de tocarlo.
  const avisa = delCv("talento.cv.final.otra_pestana");
  const alEnlace = delCv("talento.cv.final.enlace");
  await expect(final).toContainText(`${avisa} ${delCv("talento.cv.final.antes")}${alEnlace}`);
  await revisar(page, "«Su CV está listo», con la invitación");
  // Empieza donde su texto, y se toca solo en lo que dice, no en toda la fila.
  const parrafo = await page.getByText(delCv("talento.cv.final.texto")).boundingBox();
  const enlace = await invitacion(page).boundingBox();
  expect(enlace?.x).toBe(parrafo?.x);
  expect(enlace?.width ?? 0).toBeLessThan(parrafo?.width ?? 0);
  const [otra] = await Promise.all([context.waitForEvent("page"), invitacion(page).click()]);
  await otra.waitForLoadState();
  // Ni en la dirección, ni en de dónde viene, ni por la ventana que la abrió.
  const { pathname, search, hash } = new URL(otra.url());
  expect(pathname + search + hash).toBe(`/#${TRABAJOS}`);
  expect(await otra.evaluate(() => [document.referrer, window.opener])).toEqual(["", null]);
  await expect(otra.getByRole("heading", { level: 1 })).toHaveText(texto("talento.inicio.titulo"));
  // Llega a los trabajos, no a la portada, que le habla a quien tiene un negocio.
  const trabajos = otra.getByRole("heading", { level: 2, name: texto("talento.publico.titulo") });
  await expect(trabajos).toBeInViewport({ ratio: 1 });
  const sobreElTitulo = Math.round((await trabajos.boundingBox())?.y ?? 0);
  expect(sobreElTitulo, "con aire sobre el título").toBeGreaterThanOrEqual(16);
  await expect(otra.getByRole("heading", { level: 1 })).not.toBeInViewport();
  await enLaPregunta(page, "talento.cv.listo.pregunta");
  // Ya guardado, no le pide otra vez que lo baje o lo guarde.
  await boton(page, "talento.cv.guardar.boton").click();
  await expect(final).toContainText(`${avisa}${alEnlace}`);
});

const LOS_TRABAJOS = `/#${TRABAJOS}`;
const LISTA = /\/api\/talento\/publico\/avisos(\?|$)/;
const altura = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

for (const width of [360, 1280]) {
  test(`RF-TAL-29, EX-20: a ${width} px, el enlace a los trabajos llega antes que la lista, y nada salta cuando ella llega`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await conDoceAvisos(page);
    const lista = await retenerLaLectura(page, LISTA);
    await page.goto(LOS_TRABAJOS, { waitUntil: "commit" });
    await lista.llego;
    await expect(page.getByText(texto("talento.cargando"))).toBeInViewport();
    await expect(page.getByRole("heading", { level: 1 })).not.toBeInViewport();
    const antes = await altura(page);
    lista.soltar();
    await expect(page.getByRole("link", { name: "Ayudante 1", exact: true })).toBeVisible();
    expect(await altura(page)).toBe(antes);
    // Con el teclado se sigue desde ahí, no desde arriba.
    await page.keyboard.press("Tab");
    await expect(irAlCv(page)).toBeFocused();
    expect(await altura(page)).toBe(antes);
  });

  test(`RF-TAL-07, EX-20: a ${width} px, si la cuenta llegó tarde, al volver de un aviso la lista está donde estaba`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await conDoceAvisos(page);
    const cuenta = await retenerLaLectura(page, /\/api\/cuenta(\?|$)/);
    await page.goto("/", { waitUntil: "commit" });
    const octavo = page.getByRole("link", { name: "Ayudante 8", exact: true });
    await expect(octavo).toBeVisible();
    cuenta.soltar();
    await expect(irAlCv(page)).toBeVisible();
    await octavo.scrollIntoViewIfNeeded();
    const donde = await octavo.boundingBox();
    await octavo.click();
    await expect(page).toHaveURL(/ayudante-prueba7/);
    await expect(octavo).toHaveCount(0);
    await page.goBack();
    await expect(octavo).toBeInViewport();
    expect(await octavo.boundingBox()).toEqual(donde);
  });
}

test("RF-TAL-29: el enlace a los trabajos también llega si la lista falla: dice que no cargó y deja la puerta", async ({
  page,
}) => {
  await page.route(LISTA, (r) => r.abort());
  await page.goto(LOS_TRABAJOS);
  await expect(page.getByText(texto("talento.publico.no_carga"))).toBeInViewport();
  await expect(irAlCv(page)).toBeInViewport();
  await expect(page.getByRole("heading", { level: 1 })).not.toBeInViewport();
});
