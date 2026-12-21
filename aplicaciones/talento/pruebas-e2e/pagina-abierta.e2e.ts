// El nombre de cada página y el foco al cambiar, en un navegador (RF-TAL-19;
// WCAG 2.4.2 y 2.4.3): la pestaña dice dónde está la persona y el lector de
// pantalla lo oye al navegar.
import { texto } from "@coddvisor/textos";
import { expect, test } from "@playwright/test";

const enPestana = (nombre: string) =>
  texto("talento.enlace.pestana", { nombre, marca: texto("talento.marco.nombre") });

test("RF-TAL-19: al cambiar de página cambian el nombre de la pestaña y el foco", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page).toHaveTitle(texto("talento.marco.nombre"));
  await page.getByRole("link", { name: texto("talento.inicio.entrar") }).click();
  const titulo = page.getByRole("heading", { level: 1 });
  await expect(titulo).toHaveText(texto("talento.entrar.titulo"));
  await expect(page).toHaveTitle(enPestana(texto("talento.entrar.titulo")));
  await expect(titulo).toBeFocused();
  await page.goBack();
  await expect(page).toHaveTitle(texto("talento.marco.nombre"));
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
});
