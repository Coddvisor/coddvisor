// Lo que comparten las pruebas en pantalla del CV a toques (RF-TAL-29): recorrerlo como lo haría la persona, por lo que
// lee. Las tarjetas y las opciones salen de los datos del país; las palabras, del catálogo.
import { readFile } from "node:fs/promises";
import { texto } from "@coddvisor/textos/cv";
import { type Download, expect, type Page } from "@playwright/test";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import cvDeLosPaises from "../src/cv/generado/cv.json" with { type: "json" };

export const RUTA = "/cv";
export const datos = cvDeLosPaises.paises.PE;
export const cocina = datos.oficios.cocina.map((t) => t.texto);
export const generales = datos.generales.map((t) => t.texto);

export const boton = (page: Page, clave: string) =>
  page.getByRole("button", { name: texto(clave), exact: true });
export const campo = (page: Page, clave: string) => page.getByLabel(texto(clave), { exact: true });
/** El espacio para una tarea con sus palabras: el 1 o el 2. */
export const propia = (page: Page, numero: number) =>
  page.getByLabel(texto("talento.cv.propias.etiqueta", { numero: String(numero) }), {
    exact: true,
  });
export const opcion = (page: Page, nombre: string) =>
  page
    .getByRole("radio", { name: nombre, exact: true })
    .or(page.getByRole("checkbox", { name: nombre, exact: true }));

/** La pregunta que se ve. */
export async function pregunta(page: Page, dice: string) {
  await expect(page.getByRole("heading", { level: 2, name: dice, exact: true })).toBeVisible();
}
export const enLaPregunta = (page: Page, clave: string) => pregunta(page, texto(clave));

export const seguir = (page: Page) => boton(page, "talento.cv.seguir").click();
export const atras = (page: Page) =>
  page.getByRole("link", { name: texto("talento.cv.atras"), exact: true }).click();

export async function elegirYSeguir(page: Page, ...nombres: readonly string[]) {
  for (const n of nombres) await opcion(page, n).check();
  await seguir(page);
}

export async function escribirYSeguir(page: Page, clave: string, dice: string) {
  await campo(page, clave).fill(dice);
  await seguir(page);
}

export async function empezar(page: Page) {
  await page.goto(RUTA);
  await boton(page, "talento.cv.inicio.empezar").click();
  await enLaPregunta(page, "talento.cv.antes.pregunta");
}

/** Quien ya trabajó, hasta las tarjetas de su oficio. `desde` llega a la primera pregunta: de fábrica, abre la página. */
export async function hastaLasTareas(page: Page, oficio: string, desde = empezar) {
  await desde(page);
  await elegirYSeguir(page, texto("talento.cv.antes.si"));
  await elegirYSeguir(page, oficio);
  await enLaPregunta(page, "talento.cv.lugar.pregunta");
  await escribirYSeguir(page, "talento.cv.lugar.etiqueta", "Restaurante de prueba");
  await elegirYSeguir(page, datos.tiempos[2]?.texto ?? "");
  await enLaPregunta(page, "talento.cv.tareas.pregunta");
}

/** Las preguntas de todos, del nombre a la revisión. */
export async function loDeTodos(
  page: Page,
  { nombre = "Rosa Quispe Huamán", celular = "" }: { nombre?: string; celular?: string } = {},
) {
  await enLaPregunta(page, "talento.cv.nombre.pregunta");
  await escribirYSeguir(page, "talento.cv.nombre.etiqueta", nombre);
  await escribirYSeguir(page, "talento.cv.distrito.etiqueta", "Comas");
  if (celular) await escribirYSeguir(page, "talento.cv.celular.etiqueta", celular);
  else await boton(page, "talento.cv.saltar").click();
  await elegirYSeguir(page, datos.nombres.cocina, datos.nombres.caja);
  await enLaPregunta(page, "talento.cv.horarios.pregunta");
  await opcion(page, datos.horarios[0]?.texto ?? "").check();
  await boton(page, "talento.cv.horarios.seguir").click();
  await enLaPregunta(page, "talento.cv.revisa.pregunta");
}

/** Rosa, de principio a fin: ocho meses en una cocina, dos tarjetas y una tarea con sus palabras. */
export async function rosaHastaLaRevision(page: Page, desde = empezar) {
  await hastaLasTareas(page, datos.nombres.cocina, desde);
  await opcion(page, cocina[0] ?? "").check();
  await opcion(page, cocina[2] ?? "").check();
  await propia(page, 1).fill("Preparé las salsas de la casa");
  await seguir(page);
  await boton(page, "talento.cv.otro.no").click();
  await elegirYSeguir(page, datos.estudios[2]?.texto ?? "");
  await loDeTodos(page, { celular: "987 654 321" });
}

export async function rosaHastaElFinal(page: Page, desde = empezar) {
  await rosaHastaLaRevision(page, desde);
  await boton(page, "talento.cv.revisa.seguir").click();
  await enLaPregunta(page, "talento.cv.listo.pregunta");
}

/** Lo que dice un PDF bajado, leído con un lector de verdad, y cuántas hojas tiene. */
export async function leerElPdf(bajada: Download): Promise<{ hojas: number; dice: string }> {
  const bytes = new Uint8Array(await readFile(await bajada.path()));
  const lectura = getDocument({ data: bytes, useSystemFonts: true });
  const pdf = await lectura.promise;
  const contenido = await (await pdf.getPage(1)).getTextContent();
  const dice = contenido.items.map((i) => ("str" in i ? i.str : "")).join("\n");
  const hojas = pdf.numPages;
  await lectura.destroy();
  return { hojas, dice };
}
