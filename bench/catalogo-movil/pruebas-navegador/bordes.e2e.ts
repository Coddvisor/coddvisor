// Las sombras hacia adentro de las recetas de verdad, en el navegador: el
// borde tostado del botón principal y la luz de la tarjeta. Leen su medida y su
// color de variables con su nombre de la web (--primary-edge), no de una clase.
// En el navegador, las dos maneras de escribir el borde valen lo mismo.
import { test } from "@playwright/test";
import { abrir, esperarSombra, tema, valorDe } from "./historias.ts";

for (const modo of tema.modos) {
  const m = modo.nombre;
  const borde = -(valorDe(m, "--line-primary-edge").pixeles ?? Number.NaN);
  const linea = valorDe(m, "--line-width").pixeles ?? Number.NaN;

  test(`el borde del botón principal y la luz de la tarjeta, en ${m}`, async ({ page }) => {
    await abrir(page, "Teléfono/Muestra", "Todo", { modo: m });
    await esperarSombra(page.getByTestId("guardar"), m, "--primary-edge", borde);
    await esperarSombra(page.getByTestId("tarjeta"), m, "--card-highlight", linea);
  });

  test(`las dos maneras de escribir el borde dan lo mismo en el navegador, en ${m}`, async ({
    page,
  }) => {
    await abrir(page, "Teléfono/Bordes", "DelBotonPrincipal", { modo: m });
    await esperarSombra(page.getByTestId("como-la-receta"), m, "--primary-edge", borde);
    await esperarSombra(page.getByTestId("factores-al-reves"), m, "--primary-edge", borde);
  });
}
