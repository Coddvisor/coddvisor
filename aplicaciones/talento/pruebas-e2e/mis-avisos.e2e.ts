// Mis avisos con el diseño aprobado (RF-TAL-06, RF-TAL-18, EX-08, EX-18): una tabla que en el teléfono esconde lo secundario y
// deja fija la primera columna, cada situación con su estado y su ícono, y «Publicar» solo para quien puede.
// La lista y los permisos se simulan en la respuesta del servidor: así salen las seis situaciones a la vez.
import { fechaEnPalabras, texto } from "@coddvisor/textos/pruebas";
import { expect, test } from "@playwright/test";
import {
  avisos,
  local,
  MOTIVO,
  puesto,
  SITUACIONES,
  verMisAvisos,
  verMisAvisosSinAvisos,
} from "./avisos-simulados.ts";
import { revisar } from "./revisar.ts";

// Con un puesto de palabras como las de verdad, largas: es el que se partía en un teléfono.
const conPalabrasLargas = (s: string) => (s === "cerrado" ? "Repartidor almacenero" : puesto(s));

test("RF-TAL-18, EX-08: a 360 px la tabla esconde lo secundario y deja fija la primera columna", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await verMisAvisos(page, ["talento.publicar_avisos"], conPalabrasLargas);
  const tabla = page.getByRole("table", { name: texto("talento.avisos.titulo") });
  await expect(
    tabla.getByRole("columnheader", { name: texto("talento.avisos.vence") }),
  ).toBeHidden();
  await expect(tabla.getByRole("rowheader").first()).toHaveCSS("position", "sticky");
  // Ningún puesto se parte a media palabra: cada palabra ocupa un solo renglón.
  const partidas = await tabla.getByRole("rowheader").evaluateAll((celdas) =>
    celdas.flatMap((celda) => {
      const nodos = document.createTreeWalker(celda, NodeFilter.SHOW_TEXT);
      const rotas: string[] = [];
      for (let n = nodos.nextNode(); n; n = nodos.nextNode()) {
        for (const m of (n.textContent ?? "").matchAll(/\S+/g)) {
          const rango = document.createRange();
          rango.setStart(n, m.index);
          rango.setEnd(n, m.index + m[0].length);
          if (rango.getClientRects().length > 1) rotas.push(m[0]);
        }
      }
      return rotas;
    }),
  );
  expect(partidas.filter((p) => !p.includes("_"))).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);

  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(
    tabla.getByRole("columnheader", { name: texto("talento.avisos.vence") }),
  ).toBeVisible();
});

test("RF-TAL-18, EX-18: cada situación dice su estado con un ícono, y cada fila tiene su menú", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await verMisAvisos(page, ["talento.publicar_avisos"]);
  await expect(
    page.getByRole("columnheader", { name: texto("talento.avisos.columna_opciones"), exact: true }),
  ).toHaveCount(1);
  // Donde no hay fecha de vencimiento se dice con una raya, no con un hueco.
  await expect(
    page.getByRole("cell", { name: texto("talento.avisos.sin_fecha"), exact: true }),
  ).toHaveCount(SITUACIONES.length - 1);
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

for (const ancho of [375, 1440])
  test(`RF-TAL-51, EX-08: la nota de un aviso empieza donde su puesto, a ${ancho} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: ancho, height: 900 });
    await verMisAvisos(page, ["talento.publicar_avisos"]);
    const nota = page.getByText(texto("talento.avisos.en_revision_texto"));
    const enlace = page.getByRole("link", { name: puesto("en_revision"), exact: true });
    // El enlace trae aire a los lados: su texto empieza después de él.
    const delPuesto = await enlace.evaluate(
      (e) => e.getBoundingClientRect().x + Number.parseFloat(getComputedStyle(e).paddingLeft),
    );
    expect(Math.abs(((await nota.boundingBox())?.x ?? 0) - delPuesto)).toBeLessThanOrEqual(1);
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
  // Ni se le pide lo que no puede hacer: publicar otra vez.
  await expect(page.getByText(texto("talento.avisos.pausado_sin_publicar"))).toBeVisible();
  await expect(page.getByText(texto("talento.avisos.pausado_texto"))).toHaveCount(0);
});

test("RF-TAL-06 y EX-19: la página de un aviso publicado dice cuándo vence", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await verMisAvisos(page, ["talento.publicar_avisos"]);
  const publicado = avisos(puesto).find((a) => a.situacion === "publicado");
  await page.route("**/api/negocio", (ruta) =>
    ruta.fulfill({
      json: { locales: [{ id: local, nombre: "Local" }], empresa: { paisCodigo: "PE" } },
    }),
  );
  await page.route(`**/api/talento/avisos/${publicado?.id}`, (ruta) =>
    ruta.fulfill({ json: publicado }),
  );
  await page.getByRole("link", { name: puesto("publicado") }).click();
  await expect(page.getByRole("heading", { name: puesto("publicado") })).toBeVisible();
  // En el teléfono la tabla esconde «Vence»: la fecha se lee aquí.
  await expect(page.getByText(texto("talento.avisos.vence"), { exact: true })).toBeVisible();
  await expect(page.getByText(/^Viernes 15 de enero/)).toBeVisible();
});

test("RF-TAL-51, EX-19: la página de un aviso vencido dice «Venció el…», como la lista, y nunca «Abierto»", async ({
  page,
}) => {
  await verMisAvisos(page, ["talento.publicar_avisos"]);
  const vencido = {
    ...avisos(puesto).find((a) => a.situacion === "publicado"),
    venceEn: "2026-11-17T12:00:00Z",
  };
  await page.route("**/api/negocio", (ruta) =>
    ruta.fulfill({
      json: { locales: [{ id: local, nombre: "Local" }], empresa: { paisCodigo: "PE" } },
    }),
  );
  await page.route(`**/api/talento/avisos/${vencido.id}`, (ruta) =>
    ruta.fulfill({ json: vencido }),
  );
  await page.getByRole("link", { name: puesto("publicado") }).click();
  await expect(
    page.getByText(
      texto("talento.avisos.vencio_el", {
        fecha: fechaEnPalabras("2026-11-17T12:00:00Z", "America/Lima", new Date()),
      }),
    ),
  ).toBeVisible();
  await expect(page.getByText(texto("talento.situaciones.publicado"), { exact: true })).toHaveCount(
    0,
  );
});

test("RF-TAL-06, EX-14: sin avisos, Mis avisos enseña con un ícono y una sola acción principal", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await verMisAvisosSinAvisos(page, ["talento.publicar_avisos"]);
  // No hay tabla: hay una pantalla vacía con su título, su explicación y su ícono.
  await expect(page.getByRole("table")).toHaveCount(0);
  const vacio = page.getByRole("heading", { level: 2, name: texto("talento.avisos.vacio_titulo") });
  await expect(vacio).toBeVisible();
  await expect(page.getByText(texto("talento.avisos.vacio_texto"))).toBeVisible();
  await expect(vacio.locator("xpath=..").locator("svg").first()).toBeVisible();
  // Cuenta SOLO el botón de la página: «Publicar un aviso» es su única acción principal (EX-10) y el de arriba
  // no se repite. La cabecera del marco trae su propio «Publicar» (secundario, el «+» en el teléfono) para quien
  // entra por el lado del negocio; esta prueba no simula esa entrada, así que no lo mide. Que a /avisos/nuevo
  // lleguen dos enlaces de la misma pantalla es decisión del marco y va en otra solicitud (EX-31).
  const publicar = page
    .getByRole("main")
    .getByRole("link", { name: texto("talento.avisos.nuevo") });
  await expect(publicar).toHaveCount(1);
  await expect(publicar).toHaveAttribute("href", "/avisos/nuevo");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await revisar(page, "Mis avisos, sin avisos");
});

test("RF-TAL-18, EX-14: sin avisos y sin permiso para publicar, dice qué esperar y no ofrece Publicar", async ({
  page,
}) => {
  await verMisAvisosSinAvisos(page, []);
  await expect(
    page.getByRole("heading", { level: 2, name: texto("talento.avisos.vacio_titulo") }),
  ).toBeVisible();
  await expect(page.getByText(texto("talento.avisos.vacio_sin_publicar"))).toBeVisible();
  await expect(page.getByText(texto("talento.avisos.vacio_texto"))).toHaveCount(0);
  await expect(page.getByRole("link", { name: texto("talento.avisos.nuevo") })).toHaveCount(0);
  await expect(page.getByRole("table")).toHaveCount(0);
});
