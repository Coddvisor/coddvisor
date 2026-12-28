// RF-TAL-29 (R17, T9): revisar el CV, corregir una parte y bajar el PDF, sin cuenta. El archivo que baja se lee con un
// lector de verdad: lo que se revisó es lo que sale.
import { texto } from "@coddvisor/textos/cv";
import { expect, type Page, test } from "@playwright/test";
import {
  atras,
  boton,
  campo,
  cocina,
  datos,
  enLaPregunta,
  escribirYSeguir,
  hastaLasTareas,
  leerElPdf,
  loDeTodos,
  opcion,
  propia,
  rosaHastaElFinal,
  rosaHastaLaRevision,
  seguir,
} from "./cv-ayudas.ts";
import { revisar } from "./revisar.ts";

const corregir = (page: Page, que: string) =>
  page.getByRole("button", { name: texto("talento.cv.revisa.corregir_que", { que }), exact: true });
const volver = (page: Page) => boton(page, "talento.cv.volver_a_mi_cv").click();
const DATOS = texto("talento.cv.revisa.nombre");

async function bajar(page: Page) {
  const [bajada] = await Promise.all([
    page.waitForEvent("download"),
    boton(page, "talento.cv.listo.bajar").click(),
  ]);
  return bajada;
}

test("RF-TAL-29: una persona sin cuenta revisa su CV y baja un PDF de una hoja con lo que tocó y escribió", async ({
  page,
}) => {
  await rosaHastaLaRevision(page);
  const hoja = page.getByRole("main");
  const suyo = [
    "Rosa Quispe Huamán",
    "Comas",
    "987 654 321",
    "Restaurante de prueba",
    datos.nombres.cocina,
    datos.tiempos[2]?.texto ?? "",
    cocina[0] ?? "",
    cocina[2] ?? "",
    "Preparé las salsas de la casa",
    datos.estudios[2]?.texto ?? "",
    datos.horarios[0]?.texto ?? "",
  ];
  for (const dice of suyo) await expect(hoja).toContainText(dice);
  await expect(hoja).not.toContainText(cocina[1] ?? "");
  await revisar(page, "«Revise su CV»");
  await boton(page, "talento.cv.revisa.seguir").click();
  await enLaPregunta(page, "talento.cv.listo.pregunta");

  const bajada = await bajar(page);
  expect(bajada.suggestedFilename()).toBe("CV-Rosa-Quispe-Huaman.pdf");
  const { hojas, dice } = await leerElPdf(bajada);
  expect(hojas).toBe(1);
  for (const parte of suyo) expect(dice).toContain(parte);
  expect(dice).not.toContain(cocina[1]);
  expect(dice).not.toMatch(/foto|edad|nacimiento|\bDNI\b|estado civil|\bsexo\b|puntaje/i);
});

test("RF-TAL-29, EX-04: tras bajar, la ayuda queda a la vista y lo escrito sigue ahí", async ({
  page,
}) => {
  await rosaHastaElFinal(page);
  const ayuda = page.getByRole("region", { name: texto("talento.cv.listo.no_bajo") });
  await expect(ayuda).toHaveCount(0);
  await bajar(page);
  await expect(ayuda).toBeVisible();
  await expect(ayuda).toContainText(texto("talento.cv.listo.no_bajo_navegador"));
  await expect(
    page.getByText(texto("talento.cv.listo.bajando", { archivo: "CV-Rosa-Quispe-Huaman.pdf" })),
  ).toBeVisible();
  await revisar(page, "«Su CV está listo», tras bajar");
  // Se queda: quien fue a buscar el archivo la encuentra al volver.
  await page.waitForTimeout(2000);
  await expect(ayuda).toBeVisible();
  // Se puede bajar otra vez, igual.
  expect((await leerElPdf(await bajar(page))).dice).toContain("Rosa Quispe Huamán");
  await atras(page);
  await expect(page.getByRole("main")).toContainText("Preparé las salsas de la casa");
});

test("RF-TAL-29, EX-12: desde la revisión corrige una parte y vuelve a ella, sin pasar otra vez por todo", async ({
  page,
}) => {
  await rosaHastaLaRevision(page);
  // Una parte de una sola pregunta.
  await corregir(page, texto("talento.cv.pdf.estudios")).click();
  await enLaPregunta(page, "talento.cv.estudios.pregunta");
  await opcion(page, datos.estudios[0]?.texto ?? "").check();
  await volver(page);
  await enLaPregunta(page, "talento.cv.revisa.pregunta");
  await expect(page.getByRole("main")).toContainText(datos.estudios[0]?.texto ?? "");
  // Un trabajo: otro oficio trae otras tarjetas, y las recorre antes de volver.
  await corregir(page, `${datos.nombres.cocina}, Restaurante de prueba`).click();
  await opcion(page, datos.nombres.caja).check();
  await seguir(page);
  await seguir(page);
  await seguir(page);
  await enLaPregunta(page, "talento.cv.tareas.pregunta");
  const deCaja = datos.oficios.caja[0]?.texto ?? "";
  await expect(page.locator(":checked")).toHaveCount(0);
  await opcion(page, deCaja).check();
  await volver(page);
  await enLaPregunta(page, "talento.cv.revisa.pregunta");
  const hoja = page.getByRole("main");
  await expect(hoja).toContainText(deCaja);
  await expect(hoja).toContainText("Preparé las salsas de la casa");
  await expect(hoja).not.toContainText(cocina[0] ?? "");
  // «Atrás» en medio de una corrección vuelve de a uno, y lo que cambió se queda.
  await corregir(page, DATOS).click();
  await escribirYSeguir(page, "talento.cv.nombre.etiqueta", "Rosa Quispe");
  await enLaPregunta(page, "talento.cv.distrito.pregunta");
  await atras(page);
  await atras(page);
  await enLaPregunta(page, "talento.cv.revisa.pregunta");
  await expect(hoja).not.toContainText("Huamán");
  // Y el camino sigue siendo el mismo.
  await boton(page, "talento.cv.revisa.seguir").click();
  await enLaPregunta(page, "talento.cv.listo.pregunta");
});

test("RF-TAL-29, EX-09: lo que se saltó se agrega desde la revisión, sin repasar todo", async ({
  page,
}) => {
  await hastaLasTareas(page, datos.nombres.cocina);
  await seguir(page);
  await boton(page, "talento.cv.otro.no").click();
  await boton(page, "talento.cv.saltar").click();
  await loDeTodos(page);
  const agregar = page.getByRole("region", { name: texto("talento.cv.revisa.agregar") });
  const hoja = page.getByRole("main");
  await agregar.getByRole("button", { name: texto("talento.cv.pdf.estudios") }).click();
  await opcion(page, datos.estudios[2]?.texto ?? "").check();
  await volver(page);
  await expect(hoja).toContainText(datos.estudios[2]?.texto ?? "");
  await agregar.getByRole("button", { name: texto("talento.cv.celular.etiqueta") }).click();
  await campo(page, "talento.cv.celular.etiqueta").fill("987 654 321");
  await volver(page);
  await expect(hoja).toContainText("987 654 321");
  // Otro trabajo: se arrepiente, vuelve, y la segunda vez no quedan dos sin empezar.
  const otro = agregar.getByRole("button", { name: texto("talento.cv.revisa.otro_trabajo") });
  await otro.click();
  await enLaPregunta(page, "talento.cv.oficio.pregunta_otro");
  await atras(page);
  await otro.click();
  await opcion(page, datos.nombres.caja).check();
  // No hace falta ver el resto de esa parte.
  await volver(page);
  await enLaPregunta(page, "talento.cv.revisa.pregunta");
  await expect(hoja).toContainText(datos.nombres.caja);
  // Con todo respondido, solo queda ofrecer otro trabajo.
  await expect(agregar.getByRole("button")).toHaveCount(1);
});

test("RF-TAL-29, EX-11: quitar un trabajo desde la revisión se puede deshacer", async ({
  page,
}) => {
  await rosaHastaLaRevision(page);
  const que = `${datos.nombres.cocina}, Restaurante de prueba`;
  const quitar = page.getByRole("button", {
    name: texto("talento.cv.revisa.quitar_que", { que }),
  });
  await quitar.click();
  await expect(quitar).toHaveCount(0);
  await expect(page.getByRole("main")).not.toContainText(cocina[0] ?? "");
  // El botón que tenía el foco ya no está: sigue en la pregunta, no al principio de la página.
  await expect(
    page.getByRole("heading", { name: texto("talento.cv.revisa.pregunta") }),
  ).toBeFocused();
  await boton(page, "talento.cv.guardar.deshacer").click();
  await expect(quitar).toBeVisible();
  await expect(page.getByRole("main")).toContainText("Preparé las salsas de la casa");
});

test("RF-TAL-29, EX-12: tocar dos veces seguidas «Volver a mi CV», o usar antes «Ir al contenido», deja en la revisión", async ({
  page,
}) => {
  await rosaHastaLaRevision(page);
  const estudios = corregir(page, texto("talento.cv.pdf.estudios"));
  await estudios.click();
  await enLaPregunta(page, "talento.cv.estudios.pregunta");
  // Los dos toques en el mismo instante: el navegador todavía no avisó que volvió.
  await boton(page, "talento.cv.volver_a_mi_cv").evaluate((b: HTMLElement) => {
    b.click();
    b.click();
  });
  await enLaPregunta(page, "talento.cv.revisa.pregunta");
  await page.waitForTimeout(300);
  await enLaPregunta(page, "talento.cv.revisa.pregunta");

  await estudios.click();
  await enLaPregunta(page, "talento.cv.estudios.pregunta");
  await page.getByRole("link", { name: texto("talento.cv.marco.saltar") }).focus();
  await page.keyboard.press("Enter");
  await expect.poll(() => new URL(page.url()).hash).toBe("");
  await volver(page);
  await enLaPregunta(page, "talento.cv.revisa.pregunta");
});

test("RF-TAL-29, EX-11: al repasar, quitar un trabajo lleno también se puede deshacer", async ({
  page,
}) => {
  await hastaLasTareas(page, datos.nombres.cocina);
  await seguir(page);
  await boton(page, "talento.cv.otro.agregar").click();
  await opcion(page, datos.nombres.caja).check();
  await boton(page, "talento.cv.oficio.quitar").click();
  await enLaPregunta(page, "talento.cv.otro.pregunta");
  await boton(page, "talento.cv.guardar.deshacer").click();
  await expect(
    page.getByText(texto("talento.cv.otro.lleva", { cuantos: "2", maximo: "3" })),
  ).toBeVisible();
});

test("RF-TAL-29, EX-04: sin su nombre no baja, y la pantalla la lleva a esa pregunta", async ({
  page,
}) => {
  await rosaHastaLaRevision(page);
  // Borra su nombre y vuelve con el atrás del teléfono, sin pasar por «Seguir».
  await corregir(page, DATOS).click();
  await campo(page, "talento.cv.nombre.etiqueta").fill("");
  await page.goBack();
  await expect(page.getByText(texto("talento.cv.revisa.sin_nombre"))).toBeVisible();
  await boton(page, "talento.cv.revisa.seguir").click();
  let bajo = false;
  page.on("download", () => {
    bajo = true;
  });
  await boton(page, "talento.cv.listo.bajar").click();
  await enLaPregunta(page, "talento.cv.nombre.pregunta");
  const nombre = campo(page, "talento.cv.nombre.etiqueta");
  await expect(page.getByText(texto("talento.cv.nombre.para_bajar"))).toBeVisible();
  await expect(nombre).toBeFocused();
  expect(bajo).toBe(false);
  // Lo escribe y vuelve a donde estaba, para bajarlo.
  await escribirYSeguir(page, "talento.cv.nombre.etiqueta", "Rosa Quispe");
  await enLaPregunta(page, "talento.cv.listo.pregunta");
  expect((await bajar(page)).suggestedFilename()).toBe("CV-Rosa-Quispe.pdf");
});

test("RF-TAL-29, EX-04: un signo que la letra del PDF no tiene se quita, y se dice antes de seguir", async ({
  page,
}) => {
  await hastaLasTareas(page, datos.nombres.cocina);
  await propia(page, 1).fill("Horneé 🍞 pan");
  await seguir(page);
  // Se queda en la pregunta, con lo que quedó a la vista.
  await expect(propia(page, 1)).toHaveValue("Horneé pan");
  await expect(page.getByText(texto("talento.cv.letras.quitadas", { signos: "🍞" }))).toBeVisible();
  await seguir(page);
  await boton(page, "talento.cv.otro.no").click();
  await boton(page, "talento.cv.saltar").click();
  // Un nombre de solo emojis es un nombre que falta.
  await escribirYSeguir(page, "talento.cv.nombre.etiqueta", "🌹");
  await expect(page.getByText(texto("talento.cv.nombre.falta"))).toBeVisible();
  await enLaPregunta(page, "talento.cv.nombre.pregunta");
  await loDeTodos(page, { nombre: "Zoë Ñahui" });
  await boton(page, "talento.cv.revisa.seguir").click();
  const { dice } = await leerElPdf(await bajar(page));
  expect(dice).toContain("Zoë Ñahui");
  expect(dice).toContain("Horneé pan");
});
