// Mis avisos con el diseño aprobado (EX-08, EX-18): una tabla que en el teléfono esconde lo secundario y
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

const puesto = (s: string) => `Puesto ${s}`;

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
  motivoDelEquipo: null,
  publicadoEn: null,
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
  await revisar(page, "Mis avisos");
});

test("RF-TAL-18: sin permiso no hay «Publicar», y la tabla se ve igual", async ({ page }) => {
  await verMisAvisos(page, []);
  await expect(page.getByRole("table")).toBeVisible();
  await expect(page.getByRole("link", { name: texto("talento.avisos.nuevo") })).toHaveCount(0);
});
