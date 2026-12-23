// Lo que comparten las pruebas de «Publicar un aviso»: entrar, abrir un negocio y llegar al formulario.
import { rucDePrueba } from "@coddvisor/pais-pe";
import { texto } from "@coddvisor/textos";
import { expect, type Page } from "@playwright/test";
import { entrarComo, perfilDe } from "./escenario.ts";
import { PERSONAS } from "./personas.ts";

export async function irAPublicar(
  page: Page,
  persona: keyof typeof PERSONAS,
  distrito = "San Juan de Lurigancho",
) {
  await entrarComo(page, perfilDe(PERSONAS[persona]));
  await page.getByRole("link", { name: texto("talento.cuenta.abrir_negocio") }).click();
  await page.getByLabel(texto("talento.abrir.ruc")).fill(rucDePrueba());
  await page.getByLabel(texto("talento.abrir.razon_social")).fill("Panadería La Espiga");
  await page.getByLabel(texto("talento.abrir.direccion")).fill("Calle de Prueba 123");
  await page.getByLabel(texto("talento.abrir.distrito")).fill(distrito);
  await page.getByRole("button", { name: texto("talento.abrir.enviar") }).click();
  await expect(
    page.getByRole("region", { name: texto("talento.cuenta.su_negocio") }),
  ).toBeVisible();
  await page.goto("/avisos/nuevo");
  await expect(
    page.getByRole("heading", { level: 1, name: texto("talento.editor.titulo_nuevo") }),
  ).toBeVisible();
}

/** La vista previa que se ve: al lado en la computadora, dentro del último paso en el teléfono. */
export const vista = (page: Page) =>
  page.getByRole("region", { name: texto("talento.editor.asi_se_vera") });

const siguiente = (page: Page, clave: string) =>
  page.getByRole("button", { name: texto(clave) }).click();
/** Del paso 1 al 2, con «Siguiente», como lo hace la persona. */
export const alPago = (page: Page) => siguiente(page, "talento.editor.siguiente_pago");
/** Del paso 2 al 3. */
export const aRevisar = (page: Page) => siguiente(page, "talento.editor.siguiente_revisar");
export const atras = (page: Page) => siguiente(page, "talento.editor.atras");
/** La pregunta del paso que se ve. */
export const pregunta = (page: Page, clave: string) =>
  page.getByRole("heading", { level: 2, name: texto(clave) });
