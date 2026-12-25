// Entrar y «Para negocios» (R12, T43 y T44), con la tarjeta de la maqueta: una sola tarjeta centrada con el
// lema de cada lado, «Entre a Talento», las píldoras «Busco trabajo» y «Busco gente» que llevan de una
// página a la otra, y el botón de Google, que es la única forma de entrar (RF-TAL-01). La portada ya no le
// habla al negocio al final de la lista (EX-08, RF-TAL-19).
import { texto } from "@coddvisor/textos";
import { expect, type Page, test } from "@playwright/test";
import { yaCargo } from "./mientras-carga.ts";

/** La tarjeta: lo que envuelve al título de la página. */
const laTarjeta = (page: Page) => page.getByRole("heading", { level: 1 }).locator("xpath=..");

/** El centro de la tarjeta, frente al centro de la página. */
async function centrada(page: Page) {
  const caja = await laTarjeta(page).boundingBox();
  const ancho = page.viewportSize()?.width ?? 0;
  expect(caja).not.toBeNull();
  if (!caja) return;
  expect(Math.abs(caja.x + caja.width / 2 - ancho / 2)).toBeLessThanOrEqual(1);
  expect(caja.width).toBeLessThanOrEqual(520);
}

const LADOS = [
  {
    ruta: "/entrar",
    lema: "talento.inicio.antetitulo",
    bajada: "talento.entrar.bajada_persona",
    pildora: "talento.entrar.persona",
  },
  {
    ruta: "/para-negocios",
    lema: "talento.entrar.antetitulo_negocio",
    bajada: "talento.entrar.bajada_negocio",
    pildora: "talento.entrar.negocio",
  },
] as const;

for (const lado of LADOS) {
  test(`RF-TAL-01, EX-08: ${lado.ruta} es una tarjeta centrada, con su lema y un solo botón para entrar`, async ({
    page,
  }) => {
    for (const ancho of [375, 1280]) {
      await page.setViewportSize({ width: ancho, height: 812 });
      await page.goto(lado.ruta);
      const tarjeta = laTarjeta(page);
      await expect(tarjeta.getByRole("heading", { level: 1 })).toHaveText(
        texto("talento.entrar.titulo"),
      );
      await expect(tarjeta).toContainText(texto(lado.lema));
      await expect(tarjeta).toContainText(texto(lado.bajada));
      await expect(tarjeta).toContainText(texto("talento.entrar.texto"));
      await expect(
        tarjeta.getByRole("button", { name: texto("talento.entrar.boton") }),
      ).toBeVisible();
      await expect(tarjeta.getByRole("link", { name: texto(lado.pildora) })).toHaveAttribute(
        "aria-current",
        "page",
      );
      await centrada(page);
    }
  });
}

test("RF-TAL-19, EX-26: las píldoras pasan de «Busco trabajo» a «Busco gente» y de vuelta", async ({
  page,
}) => {
  await page.goto("/entrar");
  await page.getByRole("link", { name: texto("talento.entrar.negocio") }).click();
  await expect(page).toHaveURL(/\/para-negocios$/);
  await page.getByRole("link", { name: texto("talento.entrar.persona") }).click();
  await expect(page).toHaveURL(/\/entrar$/);
});

test("RF-TAL-19: la portada ya no le habla al negocio al final de la lista; lo dice «Para negocios»", async ({
  page,
}) => {
  await page.goto("/");
  await yaCargo(page);
  await expect(
    page.getByRole("main").getByText(texto("talento.entrar.bajada_negocio")),
  ).toHaveCount(0);
  await page.goto("/para-negocios");
  await expect(page.getByRole("main")).toContainText(texto("talento.entrar.bajada_negocio"));
});

test("RF-TAL-01, EX-04: si Google falla desde «Para negocios», se vuelve a ese lado y lo dice", async ({
  page,
}) => {
  let pedido: { errorCallbackURL?: string } = {};
  await page.route("**/api/auth/sign-in/social", (r) => {
    pedido = r.request().postDataJSON();
    return r.fulfill({ status: 500, body: "" });
  });
  await page.goto("/para-negocios");
  await page.getByRole("button", { name: texto("talento.entrar.boton") }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  expect(pedido.errorCallbackURL).toBe("/para-negocios");

  await page.goto("/para-negocios?error=access_denied");
  await expect(page.getByRole("alert")).toBeVisible();
});

test("RF-TAL-01: si el borde corta por demasiados intentos, Entrar y «Para negocios» lo dicen", async ({
  page,
}) => {
  await page.route("**/api/auth/sign-in/social", (r) =>
    r.fulfill({ status: 429, contentType: "text/html", body: "<h1>429</h1>" }),
  );
  for (const { ruta } of LADOS) {
    await page.goto(ruta);
    await page.getByRole("button", { name: texto("talento.entrar.boton") }).click();
    await expect(page.getByRole("alert")).toHaveText(texto("talento.errores.demasiados_pedidos"));
  }
});
