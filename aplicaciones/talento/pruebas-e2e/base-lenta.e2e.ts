// RNF-DIS-03 y EX-04: con la base lenta, el servidor responde 503 con la clave
// identidad.errores.intente_de_nuevo (alFallar). La pantalla lo dice en
// palabras del dueño, con su botón «Intentar otra vez», y pulsarlo vuelve a
// pedir: con la base de vuelta, la página sale. /api/cuenta se simula en 503,
// como la responde el servidor; que el servidor la responda así lo comprueban
// aplicaciones/servidor/pruebas/base-lenta.test.ts y carreras/tope-por-consulta.test.ts.
import { texto } from "@coddvisor/textos";
import { expect, test } from "@playwright/test";
import { entrarComo, perfilDe } from "./escenario.ts";
import { PERSONAS } from "./personas.ts";

const CLAVE = "identidad.errores.intente_de_nuevo";

test("RF-TAL-02, RNF-DIS-03, EX-04: con la base lenta, la página dice «inténtelo otra vez» con su botón, y pulsarlo vuelve a pedir", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.baseLenta));
  await expect(page).toHaveURL(/\/cuenta$/);
  let lenta = true;
  let pedidos = 0;
  await page.route("**/api/cuenta", (ruta) => {
    pedidos++;
    if (!lenta) return ruta.fallback();
    return ruta.fulfill({
      status: 503,
      headers: { "content-type": "application/problem+json", "cache-control": "private, no-store" },
      body: JSON.stringify({ type: "about:blank", title: CLAVE, status: 503, clave: CLAVE }),
    });
  });
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(texto("talento.error.titulo"));
  await expect(page.getByRole("alert")).toHaveText(texto(CLAVE));
  // Nunca «algo falló»: no se perdió nada.
  await expect(page.getByText(texto("identidad.errores.algo_fallo"))).toHaveCount(0);
  const reintentar = page.getByRole("button", { name: texto("talento.error.reintentar") });
  await expect(reintentar).toBeVisible();

  // Pulsarlo vuelve a pedir, aunque la base siga lenta.
  const antes = pedidos;
  await reintentar.click();
  await expect.poll(() => pedidos).toBeGreaterThan(antes);
  await expect(page.getByRole("alert")).toHaveText(texto(CLAVE));

  // Con la base de vuelta, el mismo botón muestra la cuenta.
  lenta = false;
  await page.getByRole("button", { name: texto("talento.error.reintentar") }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(texto("talento.menu.mi_cuenta"));
});
