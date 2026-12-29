// La cabecera no se mueve al cambiar de pantalla (EX-33), tampoco donde la barra de desplazamiento ocupa lugar:
// en Windows, en Linux y en una Mac con mouse. Ahí, una página que se desplaza y otra que no dejaban la firma a
// 7.5 px de distancia. Va en su propio archivo porque Playwright esconde las barras al abrir el navegador, y
// mostrarlas es una opción de todo el archivo: con ellas escondidas, esta prueba pasaría siempre.
import { texto } from "@coddvisor/textos";
import { expect, type Page, test } from "@playwright/test";

test.use({ launchOptions: { ignoreDefaultArgs: ["--hide-scrollbars"] } });

const medir = (page: Page) =>
  page.evaluate(() => ({
    seDesplaza: document.documentElement.scrollHeight > window.innerHeight,
    barra: window.innerWidth - document.documentElement.clientWidth,
    firma: document.querySelector("header a")?.getBoundingClientRect().left,
  }));

test("RF-TAL-19, EX-33: con la barra de desplazamiento a la vista, la firma no se mueve entre una página que se desplaza y otra que no", async ({
  page,
}) => {
  // A este alto, Avisos se desplaza y Para negocios entra entera.
  await page.setViewportSize({ width: 1440, height: 750 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(texto("talento.inicio.titulo"));
  // Mientras la lista llega, la página todavía entra entera: se mide cuando ya se desplaza.
  await expect.poll(async () => (await medir(page)).seDesplaza, "Avisos se desplaza").toBe(true);
  const enAvisos = await medir(page);
  expect(enAvisos.barra, "la barra ocupa lugar").toBeGreaterThan(0);

  await page
    .getByRole("navigation", { name: texto("talento.menu.nombre") })
    .getByRole("link", { name: texto("talento.menu.para_negocios") })
    .click();
  await expect(page).toHaveURL(/\/para-negocios$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  const enNegocios = await medir(page);
  expect(enNegocios.seDesplaza, "Para negocios entra entera").toBe(false);
  expect(enNegocios.firma).toBe(enAvisos.firma);
});
