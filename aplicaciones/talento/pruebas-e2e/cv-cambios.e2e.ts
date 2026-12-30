// RF-TAL-29, EX-11, EX-12: cambiar de idea en el CV a toques no pierde ni mezcla lo escrito: quitar un trabajo, deshacer
// a mitad de otra corrección, volver atrás o tener la página en dos pestañas. Cada caso lo encontró la revisión
// adversaria de S2.
import { texto } from "@coddvisor/textos/cv";
import { expect, type Page, test } from "@playwright/test";
import topes from "../src/cv/topes.json" with { type: "json" };
import {
  atras,
  boton,
  campo,
  cocina,
  datos,
  elegirYSeguir,
  empezar,
  enLaPregunta,
  escribirYSeguir,
  hastaLasTareas,
  loDeTodos,
  opcion,
  pregunta,
  propia,
  RUTA,
  rosaHastaElFinal,
  rosaHastaLaRevision,
  seguir,
} from "./cv-ayudas.ts";

const deCaja = datos.oficios.caja.map((t) => t.texto);
const COCINA = `${datos.nombres.cocina}, Restaurante de prueba`;
const CAJA = `${datos.nombres.caja}, Bodega Lima`;
const guardar = (page: Page) => boton(page, "talento.cv.guardar.boton").click();
const deshacer = (page: Page) => boton(page, "talento.cv.guardar.deshacer").click();
const volver = (page: Page) => boton(page, "talento.cv.volver_a_mi_cv").click();
const corregir = (page: Page, que: string) =>
  page.getByRole("button", { name: texto("talento.cv.revisa.corregir_que", { que }), exact: true });
const quitar = (page: Page, que: string) =>
  page.getByRole("button", { name: texto("talento.cv.revisa.quitar_que", { que }), exact: true });
const elGuardado = (page: Page) => page.evaluate(() => JSON.stringify({ ...localStorage }));

/** Rosa con dos trabajos, en «Revise su CV»: la cocina con «Preparé las salsas» y la caja con «Cuadré la caja». */
async function conDosTrabajos(page: Page) {
  await hastaLasTareas(page, datos.nombres.cocina);
  await opcion(page, cocina[0] ?? "").check();
  await propia(page, 1).fill("Preparé las salsas");
  await seguir(page);
  await boton(page, "talento.cv.otro.agregar").click();
  await elegirYSeguir(page, datos.nombres.caja);
  await escribirYSeguir(page, "talento.cv.lugar.etiqueta", "Bodega Lima");
  await elegirYSeguir(page, datos.tiempos[1]?.texto ?? "");
  await opcion(page, deCaja[0] ?? "").check();
  await propia(page, 1).fill("Cuadré la caja");
  await seguir(page);
  await boton(page, "talento.cv.otro.no").click();
  await boton(page, "talento.cv.saltar").click();
  await loDeTodos(page);
}

test("RF-TAL-29, EX-11: «Deshacer» a mitad de otra corrección sigue en el mismo trabajo y no los mezcla", async ({
  page,
}) => {
  await conDosTrabajos(page);
  await quitar(page, COCINA).click();
  await corregir(page, CAJA).click();
  // Lo que cambió después de quitar se queda.
  await opcion(page, datos.nombres.ventas).check();
  for (let i = 0; i < 3; i++) await seguir(page);
  await expect(propia(page, 1)).toHaveValue("Cuadré la caja");
  await deshacer(page);
  await enLaPregunta(page, "talento.cv.tareas.pregunta");
  await expect(propia(page, 1)).toHaveValue("Cuadré la caja");
  await propia(page, 2).fill("Di vuelto");
  await volver(page);
  await enLaPregunta(page, "talento.cv.revisa.pregunta");
  const dice = (await page.getByRole("main").textContent()) ?? "";
  // Cada tarea, una sola vez y en su trabajo; la cocina, primero, como estaba.
  const enOrden = [
    COCINA,
    "Preparé las salsas",
    datos.nombres.ventas,
    "Cuadré la caja",
    "Di vuelto",
  ];
  const desde = dice.indexOf(COCINA);
  const donde = enOrden.map((d) => dice.indexOf(d, desde));
  expect(donde).toEqual([...donde].sort((a, b) => a - b));
  for (const d of ["Preparé las salsas", "Cuadré la caja", "Di vuelto"])
    expect(dice.split(d), d).toHaveLength(2);
});

test("RF-TAL-29, EX-12: sin el trabajo que se quitó, un «Atrás» pasa sus preguntas de largo", async ({
  page,
}) => {
  await conDosTrabajos(page);
  await quitar(page, CAJA).click();
  for (let i = 0; i < 6; i++) await atras(page);
  await enLaPregunta(page, "talento.cv.estudios.pregunta");
  await atras(page);
  await enLaPregunta(page, "talento.cv.otro.pregunta");
  // Antes venían las cuatro del trabajo quitado.
  await atras(page);
  await enLaPregunta(page, "talento.cv.tareas.pregunta");
  await expect(propia(page, 1)).toHaveValue("Preparé las salsas");
});

test("RF-TAL-29, EX-12: si quita el único trabajo y vuelve atrás, llega al oficio y empieza otro", async ({
  page,
}) => {
  await rosaHastaLaRevision(page);
  await quitar(page, COCINA).click();
  for (let i = 0; i < 6; i++) await atras(page);
  await enLaPregunta(page, "talento.cv.estudios.pregunta");
  await atras(page);
  await enLaPregunta(page, "talento.cv.otro.pregunta");
  await atras(page);
  await enLaPregunta(page, "talento.cv.oficio.pregunta");
  await elegirYSeguir(page, datos.nombres.caja);
  await escribirYSeguir(page, "talento.cv.lugar.etiqueta", "Bodega Lima");
  await elegirYSeguir(page, datos.tiempos[1]?.texto ?? "");
  await enLaPregunta(page, "talento.cv.tareas.pregunta");
});

test("RF-TAL-29, EX-12: tocar otro oficio por error y volver al suyo no borra las tareas que ya tocó", async ({
  page,
}) => {
  await hastaLasTareas(page, datos.nombres.cocina);
  await opcion(page, cocina[0] ?? "").check();
  for (let i = 0; i < 3; i++) await atras(page);
  await enLaPregunta(page, "talento.cv.oficio.pregunta");
  // Con el teclado basta bajar y subir una flecha.
  await opcion(page, datos.nombres.cocina).focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowUp");
  for (let i = 0; i < 3; i++) await seguir(page);
  await expect(opcion(page, cocina[0] ?? "")).toBeChecked();
});

test("RF-TAL-29, EX-04: decir que no, llenar otras y volver al sí avisa que ya no caben todas", async ({
  page,
}) => {
  const [vender, atender] = datos.primerTrabajo;
  await empezar(page);
  await elegirYSeguir(page, texto("talento.cv.antes.todavia"));
  await elegirYSeguir(page, texto("talento.cv.hecho.si"));
  await elegirYSeguir(page, ...(vender?.tareas ?? []).slice(0, 4).map((t) => t.texto));
  await atras(page);
  await atras(page);
  await pregunta(page, vender?.pregunta ?? "");
  await elegirYSeguir(page, texto("talento.cv.hecho.no"));
  await elegirYSeguir(page, texto("talento.cv.hecho.si"));
  await elegirYSeguir(page, ...(atender?.tareas ?? []).slice(0, 4).map((t) => t.texto));
  for (let i = 0; i < 3; i++) await atras(page);
  await pregunta(page, vender?.pregunta ?? "");
  const aviso = page.getByText(
    texto("talento.cv.hecho.no_caben", { maximo: String(topes.tareasPorTrabajo) }),
  );
  await expect(aviso).toHaveCount(0);
  await opcion(page, texto("talento.cv.hecho.si")).check();
  await expect(aviso.first()).toBeVisible();
  await seguir(page);
  await expect(page.locator(":checked")).toHaveCount(topes.tareasPorTrabajo - 4);
});

test("RF-TAL-29: con uno guardado, recargar y volver atrás no abre un CV en blanco que lo pise", async ({
  page,
}) => {
  await rosaHastaElFinal(page);
  await guardar(page);
  await page.goto(RUTA);
  await boton(page, "talento.cv.inicio.seguir_con_el").click();
  await boton(page, "talento.cv.revisa.repasar").click();
  await seguir(page);
  await enLaPregunta(page, "talento.cv.oficio.pregunta");
  await page.reload();
  const hayUno = page.getByText(texto("talento.cv.inicio.hay_guardado"));
  await expect(hayUno).toBeVisible();
  await page.goBack();
  await expect(hayUno).toBeVisible();
  expect(await elGuardado(page)).toContain("salsas");
});

test("RF-TAL-29, EX-04: si en otra pestaña lo borran, esta dice que ya no se guarda solo", async ({
  page,
}) => {
  await rosaHastaElFinal(page);
  await guardar(page);
  await expect(page.getByText(texto("talento.cv.guardar.guardado"))).toBeVisible();
  const otra = await page.context().newPage();
  await otra.goto(RUTA);
  await boton(otra, "talento.cv.guardar.borrar").click();
  await deshacer(otra);
  await expect(otra.getByText(texto("talento.cv.inicio.hay_guardado"))).toBeVisible();
  // Lo de esta sigue a la vista, y se puede volver a guardar.
  await expect(page.getByText(texto("talento.cv.guardar.ya_no")).first()).toBeVisible();
  await guardar(page);
  for (let i = 0; i < 6; i++) await atras(page);
  await campo(page, "talento.cv.nombre.etiqueta").fill("Rosa Mamani");
  expect(await elGuardado(page)).toContain("Rosa Mamani");
});
