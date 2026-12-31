// RF-TAL-29 (R17, T10): guardar el CV en el teléfono, solo si la persona lo toca; seguir con él, borrarlo, y que olvidar
// la cuenta también lo borre y salir de ella no.

import { texto } from "@coddvisor/textos/cv";
import { texto as deLaWeb } from "@coddvisor/textos/pruebas";
import { expect, type Page, test } from "@playwright/test";
import {
  atras,
  boton,
  campo,
  cocina,
  datos,
  elegirYSeguir,
  enLaPregunta,
  escribirYSeguir,
  leerElPdf,
  RUTA,
  rosaHastaElFinal,
  seguir,
} from "./cv-ayudas.ts";
import { entrarComo, perfilDe } from "./escenario.ts";
import { PERSONAS } from "./personas.ts";
import { revisar } from "./revisar.ts";

/** Todo lo que el navegador guarda de esta página, para buscar en él lo que ella escribió. */
const loQueQueda = (page: Page) =>
  page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }));

const guardar = (page: Page) => boton(page, "talento.cv.guardar.boton").click();
const borrar = (page: Page) => boton(page, "talento.cv.guardar.borrar");
const hayUno = (page: Page) => page.getByText(texto("talento.cv.inicio.hay_guardado"));

test("RF-TAL-29: sin tocar «Guardar en este teléfono» no queda nada, ni al bajar el PDF", async ({
  page,
}) => {
  await rosaHastaElFinal(page);
  await Promise.all([page.waitForEvent("download"), boton(page, "talento.cv.listo.bajar").click()]);
  expect(await loQueQueda(page)).not.toMatch(/Rosa|Comas|987|salsas/);
  await page.reload();
  await expect(boton(page, "talento.cv.inicio.empezar")).toBeVisible();
  await expect(hayUno(page)).toHaveCount(0);
});

test("RF-TAL-29, EX-12: guardado, cada cambio se guarda solo; al volver a entrar deja seguir con él", async ({
  page,
}) => {
  await rosaHastaElFinal(page);
  await expect(page.getByText(texto("talento.cv.guardar.ayuda"))).toBeVisible();
  await expect(borrar(page)).toHaveCount(0);
  await guardar(page);
  await expect(page.getByText(texto("talento.cv.guardar.guardado"))).toBeVisible();
  await expect(borrar(page)).toBeVisible();
  await revisar(page, "«Su CV está listo», guardado");
  // Cambia su nombre y cierra la página sin tocar «Seguir».
  for (let i = 0; i < 6; i++) await atras(page);
  await campo(page, "talento.cv.nombre.etiqueta").fill("Rosa Quispe Mamani");
  await page.goto("about:blank");

  await page.goto(RUTA);
  await expect(hayUno(page)).toBeVisible();
  await revisar(page, "la entrada, con un CV guardado");
  await boton(page, "talento.cv.inicio.seguir_con_el").click();
  await enLaPregunta(page, "talento.cv.revisa.pregunta");
  const hoja = page.getByRole("main");
  for (const dice of [
    "Rosa Quispe Mamani",
    "Comas",
    cocina[0] ?? "",
    "Preparé las salsas de la casa",
  ])
    await expect(hoja).toContainText(dice);
  // «Atrás» desde ahí vuelve a la entrada, y el CV sigue.
  await atras(page);
  await expect(hayUno(page)).toBeVisible();
});

test("RF-TAL-29, EX-12: quien vuelve otro día repasa las preguntas y agrega un trabajo a su CV guardado", async ({
  page,
}) => {
  await rosaHastaElFinal(page);
  await guardar(page);
  await page.goto(RUTA);
  await boton(page, "talento.cv.inicio.seguir_con_el").click();
  await boton(page, "talento.cv.revisa.repasar").click();
  await enLaPregunta(page, "talento.cv.antes.pregunta");
  for (let i = 0; i < 5; i++) await seguir(page);
  await boton(page, "talento.cv.otro.agregar").click();
  await elegirYSeguir(page, datos.nombres.caja);
  await boton(page, "talento.cv.saltar").click();
  await elegirYSeguir(page, datos.tiempos[0]?.texto ?? "");
  await enLaPregunta(page, "talento.cv.tareas.pregunta");
  // Lo nuevo también se guarda solo, sin llegar al final.
  await page.goto("about:blank");
  await page.goto(RUTA);
  await boton(page, "talento.cv.inicio.seguir_con_el").click();
  await expect(page.getByRole("main")).toContainText(datos.nombres.caja);
  await expect(page.getByRole("main")).toContainText("Restaurante de prueba");
});

test("RF-TAL-29: «Borrar» lo quita del teléfono, y lo que está a la vista sigue hasta cerrar", async ({
  page,
}) => {
  await rosaHastaElFinal(page);
  await guardar(page);
  await borrar(page).click();
  expect(await loQueQueda(page)).not.toContain("Rosa");
  await expect(page.getByText(texto("talento.cv.guardar.borrado_aqui"))).toBeVisible();
  // Desde ahí los cambios ya no se guardan.
  for (let i = 0; i < 6; i++) await atras(page);
  await campo(page, "talento.cv.nombre.etiqueta").fill("Rosa Mamani");
  expect(await loQueQueda(page)).not.toContain("Rosa");
  await page.reload();
  await expect(hayUno(page)).toHaveCount(0);
});

test("RF-TAL-29, EX-11: borrarlo desde la entrada se puede deshacer", async ({ page }) => {
  await rosaHastaElFinal(page);
  await guardar(page);
  await page.goto(RUTA);
  await borrar(page).click();
  expect(await loQueQueda(page)).not.toContain("Rosa");
  await expect(boton(page, "talento.cv.inicio.empezar")).toBeVisible();
  await boton(page, "talento.cv.guardar.deshacer").click();
  await expect(hayUno(page)).toBeVisible();
  expect(await loQueQueda(page)).toContain("Rosa");
});

test("RF-TAL-29: con uno guardado, empezar otro no lo mezcla: sigue con el suyo o lo borra", async ({
  page,
}) => {
  await rosaHastaElFinal(page);
  await guardar(page);
  await page.goto(RUTA);
  await expect(boton(page, "talento.cv.inicio.empezar")).toHaveCount(0);
  await borrar(page).click();
  await boton(page, "talento.cv.inicio.empezar").click();
  await enLaPregunta(page, "talento.cv.antes.pregunta");
  await expect(page.locator(":checked")).toHaveCount(0);
});

test("RF-TAL-29: con uno guardado sin elegir, el «adelante» del navegador no deja empezar otro encima", async ({
  page,
}) => {
  await rosaHastaElFinal(page);
  await guardar(page);
  await page.goBack();
  await page.reload();
  await expect(hayUno(page)).toBeVisible();
  await page.goForward();
  await page.waitForTimeout(200);
  await expect(hayUno(page)).toBeVisible();
});

test("RF-TAL-29: seguir con el guardado toma lo último, también lo que se cambió en otra pestaña", async ({
  page,
}) => {
  await rosaHastaElFinal(page);
  await guardar(page);
  const vieja = await page.context().newPage();
  await vieja.goto(RUTA);
  await expect(hayUno(vieja)).toBeVisible();
  for (let i = 0; i < 6; i++) await atras(page);
  await campo(page, "talento.cv.nombre.etiqueta").fill("Rosa Mamani");
  await boton(vieja, "talento.cv.inicio.seguir_con_el").click();
  await expect(vieja.getByRole("main")).toContainText("Rosa Mamani");
  expect(await loQueQueda(vieja)).toContain("Rosa Mamani");
});

test("RF-TAL-29: un CV guardado que ya no se entiende no rompe la página: empieza de cero y no queda", async ({
  page,
}) => {
  await rosaHastaElFinal(page);
  await guardar(page);
  await page.evaluate(() => {
    for (const k of Object.keys(localStorage))
      if (localStorage.getItem(k)?.includes("Rosa")) localStorage.setItem(k, '{"nombre":"Rosa"');
  });
  await page.goto(RUTA);
  await expect(boton(page, "talento.cv.inicio.empezar")).toBeVisible();
  expect(await loQueQueda(page)).not.toContain("Rosa");
});

test("RF-TAL-29, EX-04, EX-11: si al deshacer el teléfono ya no deja guardar, lo dice y el CV sigue en la página", async ({
  page,
}) => {
  await rosaHastaElFinal(page);
  await guardar(page);
  await page.goto(RUTA);
  await borrar(page).click();
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("lleno", "QuotaExceededError");
    };
  });
  await boton(page, "talento.cv.guardar.deshacer").click();
  await enLaPregunta(page, "talento.cv.revisa.pregunta");
  await expect(page.getByRole("main")).toContainText("Rosa Quispe Huamán");
  await expect(page.getByText(texto("talento.cv.guardar.sin_espacio")).first()).toBeVisible();
});

test("RF-TAL-29, EX-04: sin espacio para guardar lo dice, y el PDF se baja igual", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("lleno", "QuotaExceededError");
    };
  });
  await rosaHastaElFinal(page);
  await guardar(page);
  await expect(page.getByText(texto("talento.cv.guardar.sin_espacio"))).toBeVisible();
  await expect(page.getByText(texto("talento.cv.guardar.guardado"))).toHaveCount(0);
  const [bajada] = await Promise.all([
    page.waitForEvent("download"),
    boton(page, "talento.cv.listo.bajar").click(),
  ]);
  expect((await leerElPdf(bajada)).dice).toContain("Rosa Quispe Huamán");
});

test("RF-TAL-29, EX-04: si el espacio se acaba con el CV ya guardado, dice que el cambio no se guardó", async ({
  page,
}) => {
  await rosaHastaElFinal(page);
  await guardar(page);
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("lleno", "QuotaExceededError");
    };
  });
  for (let i = 0; i < 6; i++) await atras(page);
  await campo(page, "talento.cv.nombre.etiqueta").fill("Rosa Mamani");
  await expect(page.getByText(texto("talento.cv.guardar.cambio_sin_guardar"))).toBeVisible();
  // Lo escrito sigue, y puede borrar lo que quedó guardado de antes.
  await expect(campo(page, "talento.cv.nombre.etiqueta")).toHaveValue("Rosa Mamani");
  // En la entrada también: sigue habiendo uno, y se puede borrar.
  while (!(await hayUno(page).isVisible())) await page.goBack();
  await expect(borrar(page)).toBeVisible();
  while (!(await campo(page, "talento.cv.nombre.etiqueta").isVisible())) await page.goForward();
  for (let i = 0; i < 4; i++) await seguir(page);
  await boton(page, "talento.cv.horarios.seguir").click();
  await boton(page, "talento.cv.revisa.seguir").click();
  await borrar(page).click();
  expect(await loQueQueda(page)).not.toContain("Rosa");
});

test("RF-TAL-29, RF-TAL-16: olvidar la cuenta borra el CV guardado y lo dice antes; salir de ella, no", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await rosaHastaElFinal(page);
  await guardar(page);
  // Entra a su cuenta y sale: el CV sigue en el teléfono.
  const suCuenta = perfilDe(PERSONAS.personaDelCv);
  await entrarComo(page, suCuenta);
  await page.goto("/cuenta");
  await page.getByRole("button", { name: deLaWeb("talento.cuenta.salir") }).click();
  await page.waitForURL("/");
  expect(await loQueQueda(page)).toContain("Rosa");

  await entrarComo(page, suCuenta);
  await page.goto("/cuenta");
  // Otra pestaña con ese CV abierto: olvidar aquí no puede dejar que ella lo guarde de nuevo.
  const otra = await page.context().newPage();
  await otra.goto(RUTA);
  await boton(otra, "talento.cv.inicio.seguir_con_el").click();

  await page.getByRole("button", { name: deLaWeb("talento.olvidarme.boton") }).click();
  const confirmar = page.getByRole("dialog", {
    name: deLaWeb("talento.olvidarme.confirmar_titulo"),
  });
  await expect(confirmar).toContainText(deLaWeb("talento.olvidarme.y_el_cv"));
  await confirmar.getByRole("button", { name: deLaWeb("talento.olvidarme.si") }).click();
  await page.waitForURL("/");
  expect(await loQueQueda(page)).not.toContain("Rosa");

  await otra
    .getByRole("button", {
      name: texto("talento.cv.revisa.corregir_que", { que: texto("talento.cv.revisa.nombre") }),
    })
    .click();
  await escribirYSeguir(otra, "talento.cv.nombre.etiqueta", "Rosa Mamani");
  expect(await loQueQueda(otra)).not.toContain("Rosa");
});

/** Mi cuenta con un CV guardado y la pregunta de olvidar abierta. */
async function preguntarSiOlvida(page: Page, quien: keyof typeof PERSONAS) {
  await rosaHastaElFinal(page);
  await guardar(page);
  await entrarComo(page, perfilDe(PERSONAS[quien]));
  await page.goto("/cuenta");
  await page.getByRole("button", { name: deLaWeb("talento.olvidarme.boton") }).click();
  const confirmar = page.getByRole("dialog", {
    name: deLaWeb("talento.olvidarme.confirmar_titulo"),
  });
  await expect(confirmar).toContainText(deLaWeb("talento.olvidarme.y_el_cv"));
  return confirmar;
}

test("RF-TAL-29, RF-TAL-16: si se pierde la respuesta de olvidar, el CV ya se borró", async ({
  page,
}) => {
  test.setTimeout(60_000);
  const confirmar = await preguntarSiOlvida(page, "personaDelCvSinRed");
  // El pedido llega y se cumple; la respuesta se pierde.
  await page.route("**/api/talento/olvidarme", async (r) => {
    expect((await r.fetch()).status()).toBe(200);
    await r.abort();
  });
  await confirmar.getByRole("button", { name: deLaWeb("talento.olvidarme.si") }).click();
  await expect(confirmar).toContainText(deLaWeb("identidad.errores.sin_red"));
  expect(await loQueQueda(page)).not.toContain("Rosa");
});

test("RF-TAL-29, RF-TAL-16: olvidada la cuenta, un «Deshacer» a la vista en otra pestaña no devuelve el CV al teléfono", async ({
  page,
}) => {
  test.setTimeout(60_000);
  const confirmar = await preguntarSiOlvida(page, "personaDelCvEnDosPestanas");
  const otra = await page.context().newPage();
  await otra.goto(RUTA);
  await borrar(otra).click();
  // Con el foco en «Deshacer», el mensaje espera.
  const deshacer = boton(otra, "talento.cv.guardar.deshacer");
  await deshacer.focus();
  await confirmar.getByRole("button", { name: deLaWeb("talento.olvidarme.si") }).click();
  await page.waitForURL("/");
  await deshacer.click();
  await expect(otra.getByText(texto("talento.cv.guardar.sin_espacio")).first()).toBeVisible();
  expect(await loQueQueda(otra)).not.toContain("Rosa");
});

test("RF-TAL-29, RF-TAL-16: si el servidor no olvida la cuenta, su CV sigue en el teléfono", async ({
  page,
}) => {
  test.setTimeout(60_000);
  const confirmar = await preguntarSiOlvida(page, "personaDelCvDelEquipo");
  await page.route("**/api/talento/olvidarme", (r) =>
    r.fulfill({ status: 409, json: { error: { clave: "talento.errores.pedido_repetido" } } }),
  );
  await confirmar.getByRole("button", { name: deLaWeb("talento.olvidarme.si") }).click();
  await expect(confirmar.getByRole("alert")).toBeVisible();
  expect(await loQueQueda(page)).toContain("Rosa");
});

test("RF-TAL-29: al irse, la página se vacía: con «atrás» no vuelve el CV, ni después de borrarlo", async ({
  page,
}) => {
  await rosaHastaElFinal(page);
  await atras(page);
  await enLaPregunta(page, "talento.cv.revisa.pregunta");
  // Lo que hace el navegador al guardar una página en su memoria y al traerla con «atrás». El Chromium de estas pruebas
  // no tiene esa memoria: con el completo se miró a mano.
  const alIrse = await page.evaluate(() => {
    window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true }));
    return document.body.textContent ?? "";
  });
  expect(alIrse).not.toContain("Rosa");
  await page.evaluate(() => {
    window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
  });
  await expect(boton(page, "talento.cv.inicio.empezar")).toBeVisible();
});

test("RF-TAL-29: recién bajado, irse a ver el PDF y volver no pierde lo escrito", async ({
  page,
}) => {
  await rosaHastaElFinal(page);
  await Promise.all([page.waitForEvent("download"), boton(page, "talento.cv.listo.bajar").click()]);
  await page.evaluate(() => {
    window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true }));
    window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
  });
  await atras(page);
  await expect(page.getByRole("main")).toContainText("Rosa Quispe Huamán");
});

test("RF-TAL-29: una pestaña vieja no pone su CV encima del que otra persona guardó después", async ({
  page,
}) => {
  await rosaHastaElFinal(page);
  await guardar(page);
  await atras(page);
  // Otra persona borró el de Rosa y guardó el suyo mientras esta pestaña dormía: no oyó nada.
  await page.evaluate(() => {
    for (const k of Object.keys(localStorage)) {
      const g = localStorage.getItem(k) ?? "";
      if (g.includes("Rosa"))
        localStorage.setItem(
          k,
          JSON.stringify({ ...JSON.parse(g), copia: "la-de-luis" }).replaceAll("Rosa", "Luis"),
        );
    }
  });
  await page
    .getByRole("button", {
      name: texto("talento.cv.revisa.corregir_que", { que: texto("talento.cv.revisa.nombre") }),
    })
    .click();
  await campo(page, "talento.cv.nombre.etiqueta").fill("Rosa Mamani");
  expect(await loQueQueda(page)).not.toContain("Rosa");
  expect(await loQueQueda(page)).toContain("Luis");
});

test("RF-TAL-29: «Deshacer» con otro CV ya empezado vuelve a la entrada, a elegir", async ({
  page,
}) => {
  await rosaHastaElFinal(page);
  await guardar(page);
  await page.goto(RUTA);
  await borrar(page).click();
  await boton(page, "talento.cv.inicio.empezar").click();
  await enLaPregunta(page, "talento.cv.antes.pregunta");
  await boton(page, "talento.cv.guardar.deshacer").click();
  await expect(hayUno(page)).toBeVisible();
  await expect(borrar(page)).toBeVisible();
});

test("RF-TAL-29, RF-TAL-16: sin un CV guardado, la confirmación de olvidar no lo nombra", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.personaSinCv));
  await page.goto("/cuenta");
  await page.getByRole("button", { name: deLaWeb("talento.olvidarme.boton") }).click();
  const confirmar = page.getByRole("dialog", {
    name: deLaWeb("talento.olvidarme.confirmar_titulo"),
  });
  await expect(confirmar).toContainText(deLaWeb("talento.olvidarme.se_borra"));
  await expect(confirmar).not.toContainText(deLaWeb("talento.olvidarme.y_el_cv"));
});
