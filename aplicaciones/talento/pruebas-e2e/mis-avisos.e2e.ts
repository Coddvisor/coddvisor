// Mis avisos con el diseño aprobado (RF-TAL-06, RF-TAL-18, EX-08, EX-18): una tabla que en el teléfono esconde lo secundario y
// deja fija la primera columna, cada situación con su estado y su ícono, y «Publicar» solo para quien puede.
// La lista y los permisos se simulan en la respuesta del servidor: así salen las seis situaciones a la vez.
import { texto } from "@coddvisor/textos";
import { expect, type Page, test } from "@playwright/test";
import { ORIGEN, PERSONAS } from "./personas.ts";
import { revisar } from "./revisar.ts";

const SITUACIONES = [
  "borrador",
  "en_revision",
  "publicado",
  "pausado",
  "rechazado",
  "cerrado",
] as const;

// El de cerrado es como los de verdad, con palabras largas: es el que se partía en un teléfono.
const puesto = (s: string) => (s === "cerrado" ? "Repartidor almacenero" : `Puesto ${s}`);

/** Las que ya salieron a la vista: pueden tener quienes postulan. */
const YA_SALIO: ReadonlySet<string> = new Set(["publicado", "pausado", "cerrado"]);
const MOTIVO = "no_es_un_trabajo";

const ids = SITUACIONES.map(() => crypto.randomUUID());
const local = crypto.randomUUID();

const AVISOS = SITUACIONES.map((situacion, i) => ({
  id: ids[i] ?? "",
  establecimientoId: local,
  oficio: "cocina",
  puesto: puesto(situacion),
  tareas: "Ayudar en la cocina.",
  pideExperiencia: false,
  situacion,
  version: 1,
  motivoDelEquipo: situacion === "rechazado" ? MOTIVO : null,
  publicadoEn: YA_SALIO.has(situacion) ? "2026-12-01T12:00:00Z" : null,
  venceEn: situacion === "publicado" ? "2027-01-15T12:00:00Z" : null,
  opciones: [],
}));

async function entrar(page: Page) {
  await page.route("https://accounts.google.com/**", async (ruta) => {
    const pedido = new URL(ruta.request().url());
    const r = await fetch(`${ORIGEN}/__prueba/codigo`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        sub: "sub-duena-de-mis-avisos",
        email: PERSONAS.duenaMisAvisos.correo,
        email_verified: true,
        name: PERSONAS.duenaMisAvisos.nombre,
      }),
    });
    const { codigo } = (await r.json()) as { codigo: string };
    const vuelta = new URL(pedido.searchParams.get("redirect_uri") ?? "");
    vuelta.searchParams.set("code", codigo);
    vuelta.searchParams.set("state", pedido.searchParams.get("state") ?? "");
    await ruta.fulfill({ status: 302, headers: { location: vuelta.toString() } });
  });
  await page.goto("/entrar");
  await page.getByRole("button", { name: texto("talento.entrar.boton") }).click();
  await expect(page).toHaveURL(/\/cuenta$/);
}

async function verMisAvisos(page: Page, permisos: readonly string[]) {
  await entrar(page);
  await page.route("**/api/talento/avisos", (ruta) => ruta.fulfill({ json: { avisos: AVISOS } }));
  await page.route("**/api/negocio/permisos", (ruta) =>
    ruta.fulfill({ json: { permisos: permisos.map((codigo) => ({ codigo, locales: null })) } }),
  );
  await page.goto("/avisos");
  await expect(page.getByRole("link", { name: puesto("publicado") })).toBeVisible();
}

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
  const publicado = AVISOS.find((a) => a.situacion === "publicado");
  await page.route("**/api/negocio", (ruta) =>
    ruta.fulfill({ json: { locales: [{ id: local, nombre: "Local" }] } }),
  );
  await page.route(`**/api/talento/avisos/${publicado?.id}`, (ruta) =>
    ruta.fulfill({ json: publicado }),
  );
  await page.getByRole("link", { name: puesto("publicado") }).click();
  await expect(page.getByRole("heading", { name: puesto("publicado") })).toBeVisible();
  // En el teléfono la tabla esconde «Vence»: la fecha se lee aquí.
  await expect(page.getByText(texto("talento.avisos.vence"), { exact: true })).toBeVisible();
  await expect(page.getByText("15/01/2027")).toBeVisible();
});
