// Quien ya registró su negocio sale, vuelve a entrar y lo ve (RF-TAL-02), en
// Chromium a 375 px. Sin esto la cuenta ofrecía registrarlo otra vez, con un
// RUC que ya tiene dueño.
import { rucDePrueba } from "@coddvisor/pais-pe";
import { texto } from "@coddvisor/textos/pruebas";
import { expect, test } from "@playwright/test";
import { entrarComo, perfilDe } from "./escenario.ts";
import { PERSONAS } from "./personas.ts";

test("RF-TAL-02: la dueña sale, vuelve a entrar y ve su negocio", async ({ page }) => {
  const duena = perfilDe(PERSONAS.duenaQueVuelve);
  const suNegocio = page.getByRole("region", { name: texto("talento.cuenta.su_negocio") });
  await entrarComo(page, duena);
  await page.getByRole("link", { name: texto("talento.cuenta.abrir_negocio") }).click();
  await page.getByLabel(texto("talento.abrir.ruc")).fill(rucDePrueba());
  await page.getByLabel(texto("talento.abrir.razon_social")).fill("Bodega de Prueba S.A.C.");
  await page.getByLabel(texto("talento.abrir.direccion")).fill("Jirón de Prueba 456");
  await page.getByLabel(texto("talento.abrir.distrito")).fill("Ate");
  await page.getByRole("button", { name: texto("talento.abrir.enviar") }).click();
  await expect(suNegocio).toBeVisible();

  await page.getByRole("button", { name: texto("talento.cuenta.salir") }).click();
  await expect(page).not.toHaveURL(/\/cuenta$/);
  await entrarComo(page, duena);

  await expect(suNegocio).toBeVisible();
  await expect(suNegocio).toContainText("Bodega de Prueba S.A.C.");
  await expect(page.getByRole("link", { name: texto("talento.cuenta.abrir_negocio") })).toHaveCount(
    0,
  );
});
