// RF-TAL-48 (R40): elegir un puesto arma el aviso, en Chromium a 375 px. Se busca al escribir
// o se toca uno frecuente; llena el nombre, el oficio y las tareas; no borra lo que el negocio
// escribió, y sin lista se publica igual.
import { texto } from "@coddvisor/textos/pruebas";
import { expect, type Page, test } from "@playwright/test";
import {
  alPago,
  aRevisar,
  campo,
  elegirOficio,
  irAPublicar,
  pregunta,
  vista,
} from "./publicar-ayudas.ts";

const boton = (page: Page, clave: string) => page.getByRole("button", { name: texto(clave) });
const oficio = (page: Page, clave: string) =>
  page
    .getByRole("group", { name: texto("talento.editor.oficio"), exact: true })
    .getByRole("radio", { name: texto(clave), exact: true });
const frecuente = (page: Page, nombre: string) =>
  page
    .getByRole("group", { name: texto("talento.editor.puestos_frecuentes") })
    .getByRole("radio", { name: nombre, exact: true });
const TAREAS_DEL_CAJERO = "Cobrar y dar vuelto\nEmitir boletas\nCuadrar la caja al cierre";

test("RF-TAL-48: «caj» y «Cajero» llenan los tres campos, todo se puede cambiar y «Así se verá» trae las tareas", async ({
  page,
}) => {
  await irAPublicar(page, "duenaPuestoElegido");
  // Ningún oficio viene marcado: sin elegirlo no se avanza, y se dice en su campo.
  await campo(page, "talento.editor.puesto").fill("Soldador de barcos");
  await boton(page, "talento.editor.siguiente_pago").click();
  await expect(pregunta(page, "talento.editor.paso_puesto")).toBeVisible();
  await expect(page.getByText(texto("talento.editor.obligatorio"))).toHaveCount(1);
  await expect(oficio(page, "talento.oficios.tienda")).toBeFocused();

  await campo(page, "talento.editor.puesto").fill("caj");
  await expect(page.getByRole("option", { name: "Cajero", exact: true })).toBeVisible();
  await page.getByRole("option", { name: "Cajero", exact: true }).click();
  await expect(campo(page, "talento.editor.puesto")).toHaveValue("Cajero");
  await expect(oficio(page, "talento.oficios.caja")).toBeChecked();
  await expect(campo(page, "talento.editor.tareas")).toHaveValue(TAREAS_DEL_CAJERO);
  await expect(page.getByText(texto("talento.editor.obligatorio"))).toHaveCount(0);

  await campo(page, "talento.editor.puesto").fill("Cajero de noche");
  await oficio(page, "talento.oficios.tienda").check();
  await campo(page, "talento.editor.tareas").fill("Cobrar\nCerrar la tienda");
  await alPago(page);
  await campo(page, "talento.editor.sueldo").fill("1500");
  await campo(page, "talento.editor.horas").fill("48");
  await campo(page, "talento.editor.dias").fill("6");
  await aRevisar(page);
  await expect(vista(page)).toContainText("Cajero de noche");
  await expect(vista(page)).toContainText(texto("talento.oficios.tienda"));
  await expect(vista(page)).toContainText("Cerrar la tienda");
  await expect(vista(page)).toContainText(texto("talento.editor.experiencia_no"));
  await boton(page, "talento.editor.publicar").click();
  await expect(page.getByRole("link", { name: "Cajero de noche" })).toBeVisible();
});

test("RF-TAL-48: solo con el teclado se busca, se elige y se sigue; Enter elige sin pasar de paso", async ({
  page,
}) => {
  await irAPublicar(page, "duenaPuestoTeclado");
  const puesto = campo(page, "talento.editor.puesto");
  await puesto.pressSequentially("mozo");
  await puesto.press("ArrowDown");
  await puesto.press("Enter");
  await expect(puesto).toHaveValue("Atención en mesas");
  await expect(pregunta(page, "talento.editor.paso_puesto")).toBeVisible();
  await expect(oficio(page, "talento.oficios.mesas")).toBeChecked();
  await expect(frecuente(page, "Atención en mesas")).toBeChecked();
  await puesto.press("Enter");
  await expect(pregunta(page, "talento.editor.paso_pago")).toBeVisible();
});

test("RF-TAL-48, EX-12: elegir otro puesto cambia lo no tocado, conserva lo escrito y ofrece las tareas nuevas; un aviso guardado no cambia solo", async ({
  page,
}) => {
  await irAPublicar(page, "duenaPuestoSuyo");
  const tareas = campo(page, "talento.editor.tareas");
  await frecuente(page, "Almacenero").check();
  await expect(tareas).toHaveValue(/Recibir mercadería/);
  await frecuente(page, "Cajero").check();
  await expect(tareas).toHaveValue(TAREAS_DEL_CAJERO);

  await tareas.fill("Cobrar\nAbrir la tienda");
  await frecuente(page, "Personal de limpieza").check();
  await expect(campo(page, "talento.editor.puesto")).toHaveValue("Personal de limpieza");
  await expect(oficio(page, "talento.oficios.limpieza")).toBeChecked();
  await expect(tareas).toHaveValue("Cobrar\nAbrir la tienda");
  const usar = page.getByRole("button", {
    name: texto("talento.editor.usar_tareas", { puesto: "Personal de limpieza" }),
  });
  await expect(usar).toBeVisible();

  await boton(page, "talento.editor.guardar").click();
  await expect(page).toHaveURL(/\/avisos\/[0-9a-f-]{36}/);
  await page.reload();
  await expect(tareas).toHaveValue("Cobrar\nAbrir la tienda");
  await expect(oficio(page, "talento.oficios.limpieza")).toBeChecked();
  await expect(page.getByText(texto("talento.editor.sin_guardar"))).toHaveCount(0);

  await frecuente(page, "Cajero").check();
  await page
    .getByRole("button", { name: texto("talento.editor.usar_tareas", { puesto: "Cajero" }) })
    .click();
  await expect(tareas).toHaveValue(TAREAS_DEL_CAJERO);
  await expect(tareas).toBeFocused();
  // EX-11: lo que él escribió vuelve con un toque.
  await boton(page, "talento.mensaje.deshacer").click();
  await expect(tareas).toHaveValue("Cobrar\nAbrir la tienda");
});

test("RF-TAL-48, EX-04: «Cajero» escrito entero también llena; si pasa a ser otro puesto, lo que se llenó se quita y se pide el oficio", async ({
  page,
}) => {
  await irAPublicar(page, "duenaPuestoEscrito");
  const puesto = campo(page, "talento.editor.puesto");
  const tareas = campo(page, "talento.editor.tareas");
  await puesto.fill("cajero");
  await puesto.press("Enter");
  await expect(puesto).toHaveValue("Cajero");
  await expect(pregunta(page, "talento.editor.paso_puesto")).toBeVisible();
  await expect(oficio(page, "talento.oficios.caja")).toBeChecked();
  await expect(tareas).toHaveValue(TAREAS_DEL_CAJERO);
  // Lo que se llenó se dice, sin tapar el botón de seguir.
  const dicho = page.getByText(texto("talento.editor.llenamos_todo", { puesto: "Cajero" }));
  await expect(dicho).toBeVisible();
  await boton(page, "talento.editor.siguiente_pago").click({ trial: true });

  // Con las tareas borradas, tocar el mismo puesto las vuelve a poner.
  await tareas.fill("");
  await expect(frecuente(page, "Cajero")).not.toBeChecked();
  await frecuente(page, "Cajero").check();
  await expect(tareas).toHaveValue(TAREAS_DEL_CAJERO);

  await puesto.fill("Cajero de noche");
  await expect(tareas).toHaveValue(TAREAS_DEL_CAJERO);
  await puesto.fill("Buzo soldador");
  await expect(tareas).toHaveValue("");
  await expect(oficio(page, "talento.oficios.caja")).not.toBeChecked();
  await expect(page.getByText(texto("talento.editor.puestos_hallados.ninguno"))).toBeVisible();
  // Elegir un puesto por encima de lo escrito a mano se puede deshacer.
  await frecuente(page, "Almacenero").check();
  await boton(page, "talento.mensaje.deshacer").click();
  await expect(puesto).toHaveValue("Buzo soldador");
  await expect(tareas).toHaveValue("");
});

test("RF-TAL-48, EX-12: si la lista y las publicaciones se quedan calladas, el editor abre igual", async ({
  page,
}) => {
  await page.route(/\/assets\/PE-.*\.js$|\/api\/talento\/para-publicar$/, () => {});
  await irAPublicar(page, "duenaPuestoCallada");
  await expect(campo(page, "talento.editor.puesto")).toBeVisible();
  await expect(
    page.getByRole("group", { name: texto("talento.editor.puestos_frecuentes") }),
  ).toHaveCount(0);
});

test("RF-TAL-48: si la lista de puestos no llega, se escribe a mano y se sigue, sin error", async ({
  page,
}) => {
  await page.route(/\/assets\/PE-.*\.js$/, (r) => r.abort());
  await irAPublicar(page, "duenaPuestoSinLista");
  await expect(
    page.getByRole("group", { name: texto("talento.editor.puestos_frecuentes") }),
  ).toHaveCount(0);
  await campo(page, "talento.editor.puesto").fill("Cajero");
  await expect(page.getByRole("option")).toHaveCount(0);
  await expect(page.getByRole("alert")).toHaveCount(0);
  await elegirOficio(page, "caja");
  await alPago(page);
  await expect(pregunta(page, "talento.editor.paso_pago")).toBeVisible();
});
