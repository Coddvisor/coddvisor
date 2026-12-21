// Abrir un aviso y volver no pierde lo cargado con «Ver más» (RF-TAL-07). Antes, la lista volvía con las
// primeras veinte y había que pedir las demás otra vez, por cada aviso que se miraba.
import { texto } from "@coddvisor/textos";
import { expect, type Page, test } from "@playwright/test";

const aviso = (n: number) => ({
  id: `0190f1f0-0000-7000-8000-${String(n).padStart(12, "0")}`,
  direccion: `puesto-${n}`,
  puesto: `Puesto ${n}`,
  distrito: "Los Olivos",
  oficio: "cocina",
  opciones: [],
  publicadoEn: "2026-12-01T12:00:00Z",
});
const veinte = (desde: number) => Array.from({ length: 20 }, (_, i) => aviso(desde + i));

/** Dos páginas cargadas y la ficha del 37 abierta; la ficha responde con este estado. */
async function abrirElDe37(page: Page, fichaResponde: 404 | 503): Promise<string[]> {
  const pedidas: string[] = [];
  await page.route("**/api/talento/publico/avisos**", async (ruta) => {
    const direccion = new URL(ruta.request().url());
    // La ficha no importa aquí: basta con salir de la lista.
    if (!direccion.pathname.endsWith("/avisos"))
      return ruta.fulfill({
        status: fichaResponde,
        json: { clave: "identidad.errores.no_encontrado" },
      });
    const sigue = direccion.searchParams.has("cursor");
    pedidas.push(direccion.search);
    await ruta.fulfill({
      json: sigue
        ? { avisos: veinte(21), siguiente: null }
        : { avisos: veinte(1), siguiente: "la-segunda" },
    });
  });

  await page.goto("/");
  await page.getByRole("button", { name: texto("talento.publico.mas") }).click();
  await expect(puesto(page, 37)).toBeVisible();
  // En el teléfono no hay lado: tocar la tarjeta abre la página del aviso.
  await page.getByRole("listitem").getByRole("link", { name: "Puesto 37", exact: true }).click();
  await expect(page).toHaveURL(/\/aviso\/puesto-37$/);
  return pedidas;
}

const puesto = (page: Page, n: number) =>
  page.getByRole("heading", { name: `Puesto ${n}`, exact: true });

test("RF-TAL-07: al abrir un aviso de la segunda página y volver, la lista sigue donde estaba", async ({
  page,
}) => {
  const pedidas = await abrirElDe37(page, 503);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(texto("talento.error.titulo"));

  await page.goBack();
  await expect(puesto(page, 37)).toBeInViewport();
  expect(
    pedidas.filter((p) => p.includes("cursor")),
    "la segunda página se pidió una vez",
  ).toHaveLength(1);
});

test("RF-TAL-31: si el aviso ya no existe, al volver ya no está en la lista", async ({ page }) => {
  await abrirElDe37(page, 404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    texto("talento.no_existe.titulo"),
  );

  await page.goBack();
  await expect(puesto(page, 38)).toBeVisible();
  await expect(puesto(page, 37)).toHaveCount(0);
});
