// El marco no sigue diciendo el nombre de la primera persona si, en otra pestaña del mismo navegador, entró
// otra (revisión adversaria de R12, solicitud 3, fuga F3): al volver a la pestaña se lee quién mira otra vez.
import { expect, test } from "@playwright/test";
import { entrarComo, perfilDe } from "./escenario.ts";
import { PERSONAS } from "./personas.ts";

test("RF-TAL-19: tras entrar otra persona en otra pestaña, esta pestaña no sigue diciendo el nombre de la primera", async ({
  browser,
}) => {
  const contexto = await browser.newContext();
  const a = await contexto.newPage();
  const b = await contexto.newPage();
  const ana = perfilDe(PERSONAS.personaQueCambia);
  const beto = perfilDe(PERSONAS.duenaQueRelee);

  await entrarComo(a, ana);
  await a.goto("/");
  await expect(a.getByRole("heading", { level: 1 }).first()).toBeVisible();
  expect(await a.content(), "control: la pestaña de A dice el nombre de A").toContain(ana.name);

  // La misma sesión del navegador pasa a ser de B (otra pestaña).
  await entrarComo(b, beto);

  // La persona vuelve a la pestaña de A: la web lee otra vez quién mira.
  await a.bringToFront();
  await a.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect.poll(() => a.content()).toContain(beto.name);

  // A navega dentro de su pestaña, sin recargar: lo que carga es de B.
  await a.getByRole("navigation").first().getByRole("link").last().click();
  await expect(a.getByRole("heading", { level: 1 }).first()).toBeVisible();
  expect(
    await a.content(),
    "el marco sigue con el nombre de A mientras la sesión es de B",
  ).not.toContain(ana.name);
  await contexto.close();
});
