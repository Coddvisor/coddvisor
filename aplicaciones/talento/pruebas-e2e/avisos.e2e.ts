// Avisos y Un aviso con el armado de la maqueta (R12, solicitud 4a, T35), en Chromium. Lo público de Talento,
// lo que se abre sin cuenta:
//
// - RF-TAL-07: la tarjeta de la lista no dice qué negocio está detrás; el aviso sí, con su insignia, que es un
//   estado con ícono y palabra (EX-18).
// - EX-08: desde 980 px la lista y el aviso van lado a lado, sin ninguno elegido de entrada; en el teléfono,
//   tocar un aviso lleva a su página.
// - EX-18: con el puesto de 120 caracteres y las 20 opciones que acepta el contrato, nada se sale de su caja,
//   a 360 y a 1280 px; la tarjeta muestra tres opciones y «y N más».
// - EX-08, EX-10: un aviso trae «Volver a los avisos», el pago grande, un bloque con ícono por cada cosa que
//   trae y el pie con «Quiero postular».
//
// El plan de fábrica deja publicar hasta tres opciones por aviso, y el contrato acepta veinte: para ver la
// pantalla con los datos al límite, la lista y el aviso salen de la respuesta que arma esta prueba, con la
// forma exacta del contrato (AvisoPublico y FichaPublica). Los catálogos, la cuenta y lo demás son del
// servidor de prueba. Reportar sin cuenta (RF-TAL-17) lo sigue probando reportar.e2e.ts, contra el servidor.
import type { FichaPublica, ListaPublica } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos";
import { expect, type Page, test } from "@playwright/test";
import { PUESTO_LARGO } from "./escenario.ts";
import { revisar } from "./revisar.ts";

const TELEFONO = { width: 360, height: 800 } as const;
const COMPUTADORA = { width: 1280, height: 800 } as const;

/** El nombre del negocio: sale en el aviso y nunca en la tarjeta de la lista (RF-TAL-07). */
const NEGOCIO = "Pollería y Chifa La Esquina del Sabor de San Juan de Lurigancho";
/** La razón social del padrón: debajo del nombre, larga y con una palabra pegada que no cabe en el teléfono (RF-TAL-04). */
const RAZON_SOCIAL =
  "INVERSIONESYSERVICIOSGASTRONÓMICOSLAESQUINADELSABORINVENTADODELPERÚ SOCIEDAD ANÓNIMA CERRADA";
const AL_LIMITE = crypto.randomUUID();
const CORTO = crypto.randomUUID();
const HOY = new Date().toISOString();

const opciones = (n: number) =>
  Array.from({ length: n }, (_, i) => ({
    id: crypto.randomUUID(),
    sueldo: (1130 + i * 10).toFixed(2),
    moneda: "PEN",
    unidad: "mes",
    horasPorSemana: 48,
    diasPorSemana: 6,
    personas: i + 1,
  }));

const sinId = <T extends { id: string }>({ id: _id, ...resto }: T) => resto;

/** La ficha de cada aviso, con la forma del contrato. */
const FICHAS: Readonly<Record<string, FichaPublica>> = {
  [AL_LIMITE]: {
    id: AL_LIMITE,
    // La dirección que se lee (RF-TAL-31) es aquí el mismo identificador: el servidor acepta los dos.
    direccion: AL_LIMITE,
    puesto: PUESTO_LARGO,
    oficio: "cocina",
    distrito: "San Juan de Lurigancho",
    publicadoEn: HOY,
    opciones: opciones(20),
    numeroDeVersion: 1,
    tareas: "Picar, lavar y ordenar la cocina. Atender el mostrador a la hora de almuerzo.",
    pideExperiencia: false,
    venceEn: HOY,
    nombrePublico: NEGOCIO,
    razonSocial: RAZON_SOCIAL,
    rucActivoYHabido: true,
  },
  [CORTO]: {
    id: CORTO,
    direccion: CORTO,
    puesto: "Cajera",
    oficio: "caja",
    distrito: "Comas",
    publicadoEn: HOY,
    opciones: opciones(1),
    numeroDeVersion: 1,
    tareas: "Cobrar y cuadrar la caja al cierre.",
    pideExperiencia: true,
    venceEn: HOY,
    nombrePublico: NEGOCIO,
    razonSocial: RAZON_SOCIAL,
    rucActivoYHabido: true,
  },
};

const LISTA: ListaPublica = {
  avisos: Object.values(FICHAS).map((f) => ({
    id: f.id,
    puesto: f.puesto,
    oficio: f.oficio,
    distrito: f.distrito,
    publicadoEn: f.publicadoEn,
    direccion: f.direccion,
    opciones: f.opciones.map(sinId),
  })),
  siguiente: null,
};

/** La lista y las fichas salen de aquí; lo demás, del servidor de prueba. */
async function conLosAvisos(page: Page) {
  await page.route(/\/api\/talento\/publico\/avisos(\?.*)?$/, (r) => r.fulfill({ json: LISTA }));
  await page.route(/\/api\/talento\/publico\/avisos\/[0-9a-f-]{36}$/, (r) => {
    const id = new URL(r.request().url()).pathname.split("/").at(-1) ?? "";
    const ficha = FICHAS[id];
    return ficha ? r.fulfill({ json: ficha }) : r.fulfill({ status: 404, json: {} });
  });
}

/** La tarjeta de un aviso en la lista: la que lleva su puesto como enlace. */
const tarjetaDe = (page: Page, puesto: string) =>
  page.getByRole("listitem").filter({ has: page.getByRole("link", { name: puesto }) });

/** Nada se sale de su caja: ni la página corre de lado, ni un elemento de lo dicho pasa su ancho. */
async function nadaSeSale(page: Page, donde: string) {
  const faltas = await page.evaluate(() => {
    const salida: string[] = [];
    const raiz = document.documentElement;
    if (raiz.scrollWidth > raiz.clientWidth)
      salida.push(`la página corre de lado: ${raiz.scrollWidth} de ${raiz.clientWidth}`);
    for (const e of document.querySelectorAll("main *")) {
      const caja = e.getBoundingClientRect();
      if (caja.width === 0) continue;
      if (caja.right > raiz.clientWidth + 0.5)
        salida.push(
          `${e.tagName.toLowerCase()} «${(e.textContent ?? "").slice(0, 30)}» pasa el borde`,
        );
    }
    return salida;
  });
  expect(faltas, donde).toEqual([]);
}

test.beforeEach(async ({ page }) => conLosAvisos(page));

test("RF-TAL-07: la tarjeta de la lista no dice el negocio; el aviso sí, con su insignia de ícono y palabra", async ({
  page,
}) => {
  await page.setViewportSize(TELEFONO);
  await page.goto("/");
  const tarjeta = tarjetaDe(page, "Cajera");
  await expect(tarjeta).toBeVisible();
  await expect(tarjeta).not.toContainText(NEGOCIO);
  await expect(page.locator("main")).not.toContainText(NEGOCIO);

  await page.goto(`/aviso/${CORTO}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Cajera");
  await expect(page.locator("main")).toContainText(NEGOCIO);
  await expect(
    page.getByText(texto("talento.publico.razon_social", { nombre: RAZON_SOCIAL })),
  ).toBeVisible();
  const insignia = page.getByText(texto("talento.publico.insignia"), { exact: true });
  await expect(insignia).toBeVisible();
  // La insignia es un estado: su ícono va con la palabra (EX-18), no un párrafo suelto.
  await expect(insignia.locator("xpath=..").locator("svg[data-icono]")).toHaveCount(1);
});

test("RF-TAL-07, EX-08: desde 980 px la lista y el aviso van lado a lado, sin ninguno elegido de entrada", async ({
  page,
}) => {
  await page.setViewportSize(COMPUTADORA);
  await page.goto("/");
  const elegido = page.getByRole("complementary", { name: texto("talento.publico.elegido") });
  await expect(elegido).toBeVisible();
  await expect(elegido).toContainText(texto("talento.publico.sin_elegir"));
  await expect(elegido.getByRole("heading", { name: "Cajera" })).toHaveCount(0);

  await tarjetaDe(page, "Cajera").getByRole("link", { name: "Cajera" }).click();
  await expect(page).toHaveURL(new RegExp(`/\\?aviso=${CORTO}$`));
  await expect(elegido.getByRole("heading", { level: 2, name: "Cajera" })).toBeVisible();
  // La lista sigue a la izquierda, y el aviso a su lado.
  const lista = await tarjetaDe(page, "Cajera").boundingBox();
  const aviso = await elegido.boundingBox();
  expect(aviso?.x ?? 0).toBeGreaterThanOrEqual((lista?.x ?? 0) + (lista?.width ?? 0));
  // Una sola página con su título: el aviso elegido no lleva otro h1.
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await revisar(page, "Avisos con un aviso elegido");

  // En el teléfono no hay lado: tocar un aviso lleva a su página.
  await page.setViewportSize(TELEFONO);
  await page.goto("/");
  await expect(elegido).toBeHidden();
  await tarjetaDe(page, "Cajera").getByRole("link", { name: "Cajera" }).click();
  await expect(page).toHaveURL(new RegExp(`/aviso/${CORTO}$`));
});

test("RF-TAL-07, EX-18: el puesto de 120 caracteres con 20 opciones no se sale de su caja; la tarjeta muestra tres y «y N más»", async ({
  page,
}) => {
  for (const tamano of [TELEFONO, COMPUTADORA]) {
    await page.setViewportSize(tamano);
    await page.goto("/");
    const tarjeta = tarjetaDe(page, PUESTO_LARGO);
    await expect(tarjeta).toBeVisible();
    await expect(tarjeta.getByRole("listitem")).toHaveCount(3);
    await expect(tarjeta).toContainText(texto("talento.publico.opciones_mas.varias", { n: "17" }));
    await nadaSeSale(page, `la lista, a ${tamano.width}`);

    await page.goto(`/aviso/${AL_LIMITE}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(PUESTO_LARGO);
    await nadaSeSale(page, `el aviso, a ${tamano.width}`);
  }
  await page.goto(`/?aviso=${AL_LIMITE}`);
  await expect(
    page
      .getByRole("complementary", { name: texto("talento.publico.elegido") })
      .getByRole("heading", { level: 2, name: PUESTO_LARGO }),
  ).toBeVisible();
  await nadaSeSale(page, "el aviso elegido, a 1280");
});

test("RF-TAL-07, EX-08, EX-10: un aviso trae «Volver a los avisos», el pago grande, un bloque con ícono por cada cosa y el pie con «Quiero postular»", async ({
  page,
}) => {
  await page.setViewportSize(TELEFONO);
  await page.goto(`/aviso/${CORTO}`);
  const titulo = page.getByRole("heading", { level: 1 });
  await expect(titulo).toHaveText("Cajera");
  const volver = page.getByRole("link", { name: texto("talento.publico.volver") });
  await expect(volver).toBeVisible();
  // «Volver» va antes del título.
  expect((await volver.boundingBox())?.y ?? 0).toBeLessThan((await titulo.boundingBox())?.y ?? 0);
  // El pago, grande: más que el texto corrido.
  const pago = page.getByText(/S\/\s?1,130\.00/).first();
  const tamano = await pago.evaluate((e) => Number.parseFloat(getComputedStyle(e).fontSize));
  expect(tamano).toBeGreaterThan(16);
  // Un bloque con su ícono por cada cosa que el aviso trae.
  for (const bloque of [
    texto("talento.publico.tareas"),
    texto("talento.publico.piden"),
    texto("talento.publico.paga"),
  ]) {
    const region = page.getByRole("region", { name: bloque });
    await expect(region, bloque).toBeVisible();
    await expect(region.locator("svg[data-icono]").first(), bloque).toBeAttached();
  }
  // El pie lleva «Quiero postular», fijo abajo mientras se lee, sobre la barra de pestañas.
  const postular = page.getByRole("button", { name: texto("talento.postular.boton") });
  await expect(postular).toBeVisible();
  const pie = postular.locator("xpath=ancestor::*[@data-barra-de-accion][1]");
  await expect(pie).toHaveCSS("position", "sticky");
  await revisar(page, "Un aviso");
});
