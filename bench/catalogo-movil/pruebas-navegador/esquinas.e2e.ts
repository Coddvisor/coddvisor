// Las esquinas (plan, decisiones 2 y 7): el catálogo abre con la escala pedida,
// y la cambia con la vista abierta, sin recargar ni volver a montar lo ya
// dibujado. Es lo que hace Uniwind.updateCSSVariables en el navegador.
import { expect, type Page, test } from "@playwright/test";
import {
  abrir,
  cambiarEnLaBarra,
  ESCALA_DE_FABRICA,
  ESCALAS,
  esperarColor,
  esperarRadio,
  tema,
} from "./historias.ts";

const PIEZAS = [
  ["boton", "--radius-button"],
  ["tarjeta", "--radius-card"],
] as const;

/** Deja una marca en cada pieza ya dibujada y en la ventana: si algo se vuelve a montar o se recarga, se pierde. */
async function marcar(page: Page) {
  await page.evaluate((ids) => {
    (window as unknown as { marca?: string }).marca = "la misma";
    for (const id of ids) {
      const pieza = document.querySelector(`[data-testid="${id}"]`) as (Element & { marca?: string }) | null;
      if (pieza) pieza.marca = "la misma";
    }
  }, PIEZAS.map(([id]) => id));
}

/** Las marcas que siguen en su sitio. */
async function marcas(page: Page): Promise<(string | undefined)[]> {
  return page.evaluate(
    (ids) => [
      (window as unknown as { marca?: string }).marca,
      ...ids.map(
        (id) => (document.querySelector(`[data-testid="${id}"]`) as (Element & { marca?: string }) | null)?.marca,
      ),
    ],
    PIEZAS.map(([id]) => id),
  );
}

const TODAS_EN_SU_SITIO = ["la misma", ...PIEZAS.map(() => "la misma")];

for (const escala of ESCALAS) {
  test(`abre con las esquinas de la escala ${escala}`, async ({ page }) => {
    await abrir(page, "Teléfono/Esquinas", "ConLaVistaAbierta", { radios: escala });
    for (const [id, clave] of PIEZAS) await esperarRadio(page.getByTestId(id), escala, clave);
  });
}

test("un toque cambia las esquinas de lo ya dibujado, sin volver a montarlo", async ({ page }) => {
  await abrir(page, "Teléfono/Esquinas", "ConLaVistaAbierta");
  await marcar(page);
  // De la de fábrica a cada una de las otras, y de vuelta.
  for (const escala of [...ESCALAS.filter((e) => e !== ESCALA_DE_FABRICA), ESCALA_DE_FABRICA]) {
    await page.getByTestId(`escala-${escala}`).click();
    for (const [id, clave] of PIEZAS) await esperarRadio(page.getByTestId(id), escala, clave);
    expect(await marcas(page), `tras pasar a ${escala}`).toEqual(TODAS_EN_SU_SITIO);
  }
});

test("la barra de Storybook cambia las esquinas con la vista abierta", async ({ page }) => {
  await abrir(page, "Teléfono/Esquinas", "ConLaVistaAbierta");
  await marcar(page);
  for (const escala of [...ESCALAS.filter((e) => e !== ESCALA_DE_FABRICA), ESCALA_DE_FABRICA]) {
    await cambiarEnLaBarra(page, { radios: escala });
    for (const [id, clave] of PIEZAS) await esperarRadio(page.getByTestId(id), escala, clave);
    expect(await marcas(page), `tras pasar a ${escala}`).toEqual(TODAS_EN_SU_SITIO);
  }
});

test("las esquinas elegidas siguen al cambiar de modo, y el modo cambia con la vista abierta", async ({
  page,
}) => {
  const [claro, oscuro] = tema.modos.map((modo) => modo.nombre) as [string, string];
  const [, otra] = ESCALAS as [string, string];
  await abrir(page, "Teléfono/Esquinas", "ConLaVistaAbierta", { modo: claro });
  await marcar(page);
  await cambiarEnLaBarra(page, { radios: otra });
  await cambiarEnLaBarra(page, { modo: oscuro });
  await esperarColor(page.getByTestId("fondo"), "background-color", oscuro, "--color-background");
  await esperarColor(page.getByTestId("tarjeta"), "background-color", oscuro, "--color-card");
  for (const [id, clave] of PIEZAS) await esperarRadio(page.getByTestId(id), otra, clave);
  await cambiarEnLaBarra(page, { modo: claro });
  await esperarColor(page.getByTestId("fondo"), "background-color", claro, "--color-background");
  for (const [id, clave] of PIEZAS) await esperarRadio(page.getByTestId(id), otra, clave);
  expect(await marcas(page)).toEqual(TODAS_EN_SU_SITIO);
});
