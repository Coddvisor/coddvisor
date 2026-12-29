// Cada pantalla, al abrirla (R25; RF-TAL-27, RF-TAL-19, EX-20): lo que se abre sin cuenta llega con la primera bajada,
// y cada pantalla con cuenta baja en su propio archivo cuando se abre, o un momento antes, al pasar por su enlace. Si
// ese archivo no llega, el Marco sigue en su lugar y la página lo dice y deja intentar otra vez. Que ninguna ruta se
// salga de la regla lo vigila src/menu.test.ts; cuánto pesa la primera bajada, peso.e2e.ts; Safari y lo escrito a
// medias, registre-su-negocio.e2e.ts.
import { readdirSync } from "node:fs";
import { texto } from "@coddvisor/textos/pruebas";
import { expect, type Page, test } from "@playwright/test";
import { RUTAS_SIN_CUENTA } from "../src/menu.ts";
import { entrarComo, perfilDe } from "./escenario.ts";
import { yaCargo } from "./mientras-carga.ts";
import { PERSONAS } from "./personas.ts";
import { revisarConAxe, revisarMarco } from "./revisar.ts";

/** Las pantallas que R25 sacó de la primera bajada, por el nombre de su archivo. Las de antes las mira peso.e2e.ts. */
const PANTALLAS = [
  "pantalla-de-perfil",
  "pantalla-de-mis-postulaciones",
  "pantalla-de-una-postulacion",
  "pantalla-de-postulantes",
] as const;

const DE_LA_CUENTA = /\/assets\/pantalla-de-cuenta-.*\.js$/;
const DE_MIS_POSTULACIONES = /\/assets\/pantalla-de-mis-postulaciones-.*\.js$/;

const titulo = (page: Page, clave: string) =>
  page.getByRole("heading", { level: 1, name: texto(clave), exact: true });
const mensaje = (page: Page) => page.getByRole("alert");
const reintentar = (page: Page) =>
  page.getByRole("button", { name: texto("talento.error.reintentar"), exact: true });

/** La misma cuenta en cada prueba: cada llamada a perfilDe es otra cuenta de Google. */
const QUIEN_ENTRA = {
  ...perfilDe(PERSONAS.pantallaAlAbrirla),
  sub: "sub-persona-que-abre-pantallas",
};

/** Entra y queda en «Para negocios», con el enlace a su cuenta a la vista y sin su pantalla bajada. */
async function antesDeSuCuenta(page: Page) {
  await entrarComo(page, QUIEN_ENTRA);
  await page.goto("/para-negocios");
  const enlace = page.getByRole("link", {
    name: texto("talento.para_negocios.ir_a_cuenta"),
    exact: true,
  });
  await expect(enlace).toBeVisible();
  let cargas = 0;
  page.on("load", () => {
    cargas += 1;
  });
  return { enlace, cargas: () => cargas };
}

test("RF-TAL-27, EX-20: lo que se abre sin cuenta no baja ninguna pantalla con cuenta", async ({
  browser,
}) => {
  const archivos = readdirSync("dist/assets");
  for (const pantalla of PANTALLAS)
    expect(
      archivos.filter((a) => a.startsWith(`${pantalla}-`) && a.endsWith(".js")),
      `${pantalla}, en su propio archivo`,
    ).toHaveLength(1);

  for (const ruta of RUTAS_SIN_CUENTA) {
    // Un contexto nuevo: sin caché, como la primera visita.
    const contexto = await browser.newContext();
    const page = await contexto.newPage();
    const bajados: string[] = [];
    page.on("request", (r) => {
      const { pathname } = new URL(r.url());
      if (pathname.endsWith(".js")) bajados.push(pathname);
    });
    // Un aviso que no está también se abre sin cuenta: su página lo dice.
    await page.goto(ruta.replace(/\$\w+/, "uno-que-no-esta"));
    await yaCargo(page);
    await page.waitForLoadState("networkidle");
    const conLaPagina = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLScriptElement>("script[src]")].map(
        (s) => new URL(s.src).pathname,
      ),
    );
    expect(bajados.length, ruta).toBeGreaterThan(0);
    expect(
      bajados.filter((b) => !conLaPagina.includes(b)),
      `${ruta}: solo lo que la página trae`,
    ).toEqual([]);
    await contexto.close();
  }
});

test("RF-TAL-19, EX-12: si se va la señal al abrir una pantalla, el Marco sigue, lo dice, y al volver se abre donde estaba", async ({
  page,
}) => {
  const { enlace, cargas } = await antesDeSuCuenta(page);
  // Sus datos llegan; lo que no llega es la pantalla.
  const suCuenta = page.waitForResponse((r) => r.url().endsWith("/api/cuenta"));
  await page.route(
    DE_LA_CUENTA,
    async (ruta) => {
      await suCuenta;
      await page.context().setOffline(true);
      await ruta.abort("internetdisconnected");
    },
    { times: 1 },
  );
  await enlace.click();
  await expect(titulo(page, "talento.error.titulo")).toBeVisible();
  await expect(mensaje(page)).toHaveText(texto("identidad.errores.sin_red"));
  await revisarMarco(page);
  await expect(page).toHaveURL(/\/cuenta$/);

  // Sin señal todavía, intentar otra vez no recarga: el navegador mostraría su propio error, sin el Marco.
  await reintentar(page).click();
  await expect(titulo(page, "talento.error.titulo")).toBeFocused();
  await revisarMarco(page);

  await page.context().setOffline(false);
  await reintentar(page).click();
  await expect(titulo(page, "talento.menu.mi_cuenta")).toBeVisible();
  await expect(page).toHaveURL(/\/cuenta$/);
  expect(cargas(), "no se recargó la página").toBe(0);
});

test("RF-TAL-19, RF-TAL-27: si la pantalla vieja ya no existe, la página lo dice dentro del Marco, e intentar otra vez trae la nueva", async ({
  page,
}) => {
  const { enlace } = await antesDeSuCuenta(page);
  // Por un archivo de la versión de antes, la puerta responde la página de entrada.
  const pagina = await (await page.request.get("/")).text();
  await page.route(DE_LA_CUENTA, (ruta) =>
    ruta.fulfill({ contentType: "text/html; charset=utf-8", body: pagina }),
  );
  await enlace.click();
  await expect(titulo(page, "talento.error.titulo")).toBeVisible();
  // Hay conexión y no falló un dato: se dice lo que pasó, no «algo falló de nuestro lado».
  await expect(mensaje(page)).toHaveText(texto("talento.error.no_bajo"));
  await revisarMarco(page);
  await revisarConAxe(page, "una pantalla que no bajó");

  await page.unroute(DE_LA_CUENTA);
  await reintentar(page).click();
  await expect(titulo(page, "talento.menu.mi_cuenta")).toBeVisible();
  await expect(page).toHaveURL(/\/cuenta$/);
});

test("EX-12, RF-TAL-27: con algo escrito sin guardar, una pantalla de otra versión no recarga la página ni lo borra", async ({
  page,
}) => {
  await entrarComo(page, QUIEN_ENTRA);
  await page.goto("/perfil");
  const presentacion = page.getByLabel(texto("talento.perfil.presentacion"));
  await presentacion.fill("Todavía no lo guardé.");
  let cargas = 0;
  page.on("load", () => {
    cargas += 1;
  });
  const pagina = await (await page.request.get("/")).text();
  await page.route(DE_MIS_POSTULACIONES, (ruta) =>
    ruta.fulfill({ contentType: "text/html; charset=utf-8", body: pagina }),
  );
  await page
    .getByRole("link", { name: texto("talento.mis_postulaciones.titulo"), exact: true })
    .filter({ visible: true })
    .click();
  await expect(mensaje(page)).toHaveText(texto("talento.error.no_bajo_y_queda_escrito"));
  await revisarMarco(page);
  await page.goBack();
  await expect(presentacion).toHaveValue("Todavía no lo guardé.");
  expect(cargas, "no se recargó la página").toBe(0);
});

test("RF-TAL-27, EX-20: al pasar por un enlace, o al tocarlo, ya baja su pantalla, y no se pide ningún dato antes de abrirla", async ({
  page,
}) => {
  const { enlace } = await antesDeSuCuenta(page);
  await page.waitForLoadState("networkidle");
  const datos: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/")) datos.push(r.url());
  });
  const pantalla = page.waitForRequest(DE_MIS_POSTULACIONES, { timeout: 5_000 });
  await page
    .getByRole("link", { name: texto("talento.mis_postulaciones.titulo"), exact: true })
    .filter({ visible: true })
    .hover();
  await (await pantalla).response();
  // En el teléfono no se pasa por encima: baja apenas el dedo toca, antes de que el toque termine.
  const suCuenta = page.waitForRequest(DE_LA_CUENTA, { timeout: 5_000 });
  await enlace.dispatchEvent("touchstart");
  await (await suCuenta).response();
  await page.waitForLoadState("networkidle");
  await expect(page).toHaveURL(/\/para-negocios$/);
  // Pedirlos anotaría un acceso, o gastaría una lectura, de algo que nadie abrió (RF-TAL-10).
  expect(datos).toEqual([]);
});
