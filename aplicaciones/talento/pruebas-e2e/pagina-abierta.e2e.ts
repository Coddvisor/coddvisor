// El nombre de cada página y el foco al cambiar, en un navegador (RF-TAL-19;
// WCAG 2.4.2 y 2.4.3): la pestaña dice dónde está la persona y el lector de
// pantalla lo oye al navegar. También si la página cae en error: lo que tenía
// el foco se va con ella, y seguir desde el principio la deja perdida.
import { texto } from "@coddvisor/textos/pruebas";
import { expect, test } from "@playwright/test";
import { entrarComo, perfilDe } from "./escenario.ts";
import { PERSONAS } from "./personas.ts";

test("RF-TAL-19: al cambiar de página cambian el nombre de la pestaña y el foco", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page).toHaveTitle(texto("talento.marco.nombre"));
  await page
    .getByRole("navigation")
    .getByRole("link", { name: texto("talento.menu.entrar") })
    .click();
  const titulo = page.getByRole("heading", { level: 1 });
  await expect(titulo).toHaveText(texto("talento.entrar.titulo"));
  await expect(page).toHaveTitle(texto("talento.entrar.titulo"));
  await expect(titulo).toBeFocused();
  await page.goBack();
  await expect(page).toHaveTitle(texto("talento.marco.nombre"));
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
});

test("RF-TAL-19, EX-18: si una página cae en error, el foco va a su título, y al reintentar, al de la página", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.paginaQueCae));
  await page.getByRole("link", { name: texto("talento.cuenta.abrir_negocio") }).press("Enter");
  let fallar = true;
  let caer = () => {};
  const cae = new Promise<void>((listo) => {
    caer = listo;
  });
  await page.route("**/api/cuenta", async (ruta) => {
    if (!fallar) return ruta.fallback();
    await cae;
    await ruta.fulfill({ status: 500, body: "" });
  });
  const titulo = (clave: string) =>
    page.getByRole("heading", { level: 1, name: texto(clave), exact: true });
  // Mi cuenta ya se abrió: se ve enseguida, con el foco en su título, y cae cuando lo que se vuelve a leer falla.
  await page.getByRole("link", { name: texto("talento.abrir.volver") }).press("Enter");
  await expect(titulo("talento.menu.mi_cuenta")).toBeFocused();
  caer();
  await expect(titulo("talento.error.titulo")).toBeFocused();
  const reintentar = page.getByRole("button", { name: texto("talento.error.reintentar") });
  fallar = false;
  await reintentar.press("Enter");
  await expect(titulo("talento.menu.mi_cuenta")).toBeFocused();
});
