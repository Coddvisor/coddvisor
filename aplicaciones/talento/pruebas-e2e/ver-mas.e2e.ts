// Abrir un aviso y volver no pierde lo cargado con «Ver más» (RF-TAL-07). Antes, la lista volvía con las
// primeras veinte y había que pedir las demás otra vez, por cada aviso que se miraba.
import { texto } from "@coddvisor/textos";
import { expect, test } from "@playwright/test";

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

test("RF-TAL-07: al abrir un aviso de la segunda página y volver, la lista sigue donde estaba", async ({
  page,
}) => {
  const pedidas: string[] = [];
  await page.route("**/api/talento/publico/avisos**", async (ruta) => {
    const direccion = new URL(ruta.request().url());
    // La ficha no importa aquí: basta con salir de la lista.
    if (!direccion.pathname.endsWith("/avisos"))
      return ruta.fulfill({ status: 404, json: { clave: "identidad.errores.no_encontrado" } });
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
  const titulo = page.getByRole("heading", { name: "Puesto 37", exact: true });
  await expect(titulo).toBeVisible();
  await page
    .getByRole("link", { name: texto("talento.publico.ver") })
    .nth(36)
    .click();
  await expect(page).toHaveURL(/\/aviso\/puesto-37$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    texto("talento.no_existe.titulo"),
  );

  await page.goBack();
  await expect(titulo).toBeInViewport();
  expect(
    pedidas.filter((p) => p.includes("cursor")),
    "la segunda página se pidió una vez",
  ).toHaveLength(1);
});
