// Mis avisos con el diseño aprobado (RF-TAL-06, RF-TAL-18, EX-08, EX-18): una tabla que en el teléfono esconde lo secundario y
// deja fija la primera columna, cada situación con su estado y su ícono, y «Publicar» solo para quien puede.
// La lista y los permisos se simulan en la respuesta del servidor: así salen las seis situaciones a la vez.
import { texto } from "@coddvisor/textos";
import { expect, test } from "@playwright/test";
import { MOTIVO, puesto, SITUACIONES, verMisAvisos } from "./avisos-simulados.ts";
import { revisar } from "./revisar.ts";

test("RF-TAL-18, EX-08: a 360 px la tabla esconde lo secundario y deja fija la primera columna", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await verMisAvisos(page, ["talento.publicar_avisos"]);
  const tabla = page.getByRole("table", { name: texto("talento.avisos.titulo") });
  await expect(
    tabla.getByRole("columnheader", { name: texto("talento.avisos.vence") }),
  ).toBeHidden();
  await expect(tabla.getByRole("rowheader").first()).toHaveCSS("position", "sticky");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);

  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(
    tabla.getByRole("columnheader", { name: texto("talento.avisos.vence") }),
  ).toBeVisible();
});

test("RF-TAL-18, EX-18: cada situación dice su estado con un ícono, y cada fila tiene su menú", async ({
  page,
}) => {
  await verMisAvisos(page, ["talento.publicar_avisos"]);
  for (const s of SITUACIONES) {
    const fila = page.getByRole("row").filter({ hasText: puesto(s) });
    const estado = fila.getByText(texto(`talento.situaciones.${s}`), { exact: true });
    await expect(estado).toBeVisible();
    await expect(estado.locator("svg")).toHaveCount(1);
    await expect(
      fila.getByRole("button", {
        name: texto("talento.avisos.opciones", { puesto: puesto(s) }),
      }),
    ).toBeVisible();
  }
  // La columna del menú se llama «Opciones», sin el puesto de nadie (EX-19: no se pegan pedazos de frase).
  await expect(
    page.getByRole("columnheader", { name: texto("talento.avisos.columna_opciones"), exact: true }),
  ).toHaveCount(1);
  await revisar(page, "Mis avisos");
});

test("RF-TAL-06, RF-TAL-04 y EX-18: la nota de en revisión, de pausado y de no publicado va unida a su aviso", async ({
  page,
}) => {
  await verMisAvisos(page, ["talento.publicar_avisos"]);
  const NOTAS = {
    en_revision: texto("talento.avisos.en_revision_texto"),
    pausado: texto("talento.avisos.pausado_texto"),
    rechazado: texto("talento.avisos.rechazado_texto", {
      motivo: texto(`talento.motivos_del_equipo.${MOTIVO}`),
    }),
  };
  for (const [s, nota] of Object.entries(NOTAS)) {
    const celda = page.getByRole("cell").filter({ hasText: nota });
    await expect(celda).toBeVisible();
    // Quien no ve la tabla oye la nota con el puesto de su fila, no suelta.
    const deQuien = await celda.getAttribute("headers");
    expect(deQuien, `la nota de ${s}`).toBeTruthy();
    await expect(page.locator(`[id="${deQuien}"]`)).toHaveText(puesto(s));
  }
});

test("RF-TAL-18: «Ver a quienes postulan» sale en el menú de lo que ya salió a la vista, solo a quien revisa", async ({
  page,
}) => {
  await verMisAvisos(page, ["talento.publicar_avisos", "talento.revisar_postulantes"]);
  const menuDe = (s: string) =>
    page.getByRole("button", { name: texto("talento.avisos.opciones", { puesto: puesto(s) }) });
  const ver = page.getByRole("link", { name: texto("talento.postulantes.ver") });
  for (const s of ["publicado", "pausado", "cerrado"]) {
    await menuDe(s).focus();
    await page.keyboard.press("Enter");
    await expect(ver, s).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(ver, s).toBeHidden();
    await expect(menuDe(s), s).toBeFocused();
  }
  // Un borrador no salió a la vista: nadie pudo postular.
  await menuDe("borrador").click();
  await expect(page.getByRole("link", { name: texto("talento.avisos.abrir") })).toBeVisible();
  await expect(ver).toHaveCount(0);
});

test("RF-TAL-18: quien no revisa postulantes no ve «Ver a quienes postulan»", async ({ page }) => {
  await verMisAvisos(page, ["talento.publicar_avisos"]);
  await page
    .getByRole("button", {
      name: texto("talento.avisos.opciones", { puesto: puesto("publicado") }),
    })
    .click();
  await expect(page.getByRole("link", { name: texto("talento.avisos.abrir") })).toBeVisible();
  await expect(page.getByRole("link", { name: texto("talento.postulantes.ver") })).toHaveCount(0);
});

test("RF-TAL-18: sin permiso no hay «Publicar», y la tabla se ve igual", async ({ page }) => {
  await verMisAvisos(page, []);
  await expect(page.getByRole("table")).toBeVisible();
  await expect(page.getByRole("link", { name: texto("talento.avisos.nuevo") })).toHaveCount(0);
});
