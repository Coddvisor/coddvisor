// «Publicar un aviso» en tres pasos, uno por vez, como la maqueta anterior (R12, T87 a T90): qué puesto
// busca; dónde, horario y pago; y revisar. «Así se verá» va al lado en la computadora y en el último paso en
// el teléfono; y lo publicado se ve de solo lectura (EX-08). Sus datos al límite, en datos-al-limite.e2e.ts.
import { texto } from "@coddvisor/textos/pruebas";
import { expect, type Page, test } from "@playwright/test";
import {
  alPago,
  aRevisar,
  atras,
  campo,
  elegirOficio,
  irAPublicar,
  pregunta,
  vista,
} from "./publicar-ayudas.ts";
import { revisarConAxe } from "./revisar.ts";

const boton = (page: Page, clave: string) => page.getByRole("button", { name: texto(clave) });
const paso = (page: Page, n: number) =>
  page.getByText(texto("talento.editor.paso_de", { paso: String(n), total: "3" }));

test("RF-TAL-03, EX-08, EX-12: un paso a la vista por vez; ir y volver no borra nada, y «Así se verá» cambia mientras se escribe", async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1280, height: 800 });
  await irAPublicar(page, "duenaPublicarPasos");

  // 1. El puesto. Lo de los otros pasos no se ve, y sin puesto no se avanza.
  await expect(paso(page, 1)).toBeVisible();
  await expect(pregunta(page, "talento.editor.paso_puesto")).toBeVisible();
  await expect(campo(page, "talento.editor.sueldo")).toBeHidden();
  await expect(boton(page, "talento.editor.publicar")).toHaveCount(0);
  await expect(vista(page)).toContainText(texto("talento.editor.puesto_por_definir"));
  await expect(vista(page)).toContainText(texto("talento.editor.sueldo_por_definir"));
  // La muestra no es un enlace: no lleva a ningún lado.
  await expect(vista(page).getByRole("link")).toHaveCount(0);
  await alPago(page);
  await expect(paso(page, 1)).toBeVisible();
  await expect(page.getByText(texto("talento.editor.obligatorio"))).toBeVisible();
  await expect(campo(page, "talento.editor.puesto")).toBeFocused();
  await campo(page, "talento.editor.puesto").fill("Ayudante de panadería");
  await expect(vista(page)).toContainText("Ayudante de panadería");
  await revisarConAxe(page, "publicar, paso 1");
  await page.setViewportSize({ width: 1280, height: 800 });

  // 2. «Ir» en un campo pasa al siguiente, no publica. El foco va a la pregunta del paso.
  await campo(page, "talento.editor.puesto").press("Enter");
  await expect(paso(page, 2)).toBeVisible();
  await expect(pregunta(page, "talento.editor.paso_pago")).toBeFocused();
  await expect(campo(page, "talento.editor.puesto")).toBeHidden();
  await campo(page, "talento.editor.sueldo").fill("mucho");
  await aRevisar(page);
  await expect(paso(page, 2)).toBeVisible();
  await expect(page.getByText(texto("talento.editor.sueldo_no_se_entiende"))).toBeVisible();
  await campo(page, "talento.editor.sueldo").fill("1500");
  await campo(page, "talento.editor.horas").fill("48");
  await campo(page, "talento.editor.dias").fill("6");
  await expect(vista(page)).toContainText("S/\u00a01,500.00");
  await expect(vista(page)).toContainText("San Juan de Lurigancho");
  // RF-TAL-07: la tarjeta pública nunca dice qué negocio está detrás.
  await expect(vista(page)).not.toContainText("La Espiga");
  await revisarConAxe(page, "publicar, paso 2");
  await page.setViewportSize({ width: 1280, height: 800 });

  // «Atrás» conserva lo de los dos pasos.
  await atras(page);
  await expect(paso(page, 1)).toBeVisible();
  await expect(campo(page, "talento.editor.puesto")).toHaveValue("Ayudante de panadería");
  await alPago(page);
  await expect(campo(page, "talento.editor.sueldo")).toHaveValue("1500");
  // Dos toques seguidos en «Atrás» tampoco saltan un paso.
  await aRevisar(page);
  await boton(page, "talento.editor.atras").dblclick();
  await expect(paso(page, 2)).toBeVisible();

  // 3. Lo escrito, de corrido.
  await aRevisar(page);
  await expect(paso(page, 3)).toBeVisible();
  const leido = page.getByRole("definition");
  await expect(leido.filter({ hasText: "Ayudante de panadería" })).toBeVisible();
  await expect(leido.filter({ hasText: "S/\u00a01,500.00" })).toBeVisible();
  await expect(boton(page, "talento.editor.guardar")).toBeVisible();
  await expect(boton(page, "talento.editor.publicar")).toBeVisible();
  await revisarConAxe(page, "publicar, paso 3");
});

test("RF-TAL-03, EX-04: si el mínimo no se pudo leer se avanza y decide el servidor: vuelve al paso 2; y un doble toque en «Siguiente» no publica", async ({
  page,
}) => {
  await page.route("**/api/talento/para-publicar", (r) => r.abort());
  await irAPublicar(page, "duenaPublicarMinimo");
  // Sin saber cuántas quedan, la página no lo inventa.
  await expect(page.getByText(/publicaciones este mes/)).toHaveCount(0);
  let publicaciones = 0;
  page.on("request", (r) => {
    if (r.method() === "POST" && r.url().endsWith("/publicar")) publicaciones++;
  });
  await campo(page, "talento.editor.puesto").fill("Ayudante de panadería");
  await elegirOficio(page);
  // Dos toques seguidos avanzan un solo paso.
  await boton(page, "talento.editor.siguiente_pago").dblclick();
  await expect(paso(page, 2)).toBeVisible();
  await campo(page, "talento.editor.sueldo").fill("100");
  await campo(page, "talento.editor.horas").fill("48");
  await campo(page, "talento.editor.dias").fill("6");
  await boton(page, "talento.editor.siguiente_revisar").dblclick();
  await expect(paso(page, 3)).toBeVisible();
  expect(publicaciones).toBe(0);

  // En el teléfono la muestra se ve al revisar.
  await expect(vista(page)).toBeVisible();
  await boton(page, "talento.editor.publicar").click();
  await expect(paso(page, 2)).toBeVisible();
  await expect(page.getByText(texto("talento.editor.bajo_el_minimo"))).toBeVisible();
  await expect(campo(page, "talento.editor.sueldo")).toBeFocused();
  await expect(vista(page)).toBeHidden();
  expect(publicaciones).toBe(1);
});

test("RF-TAL-03, RF-TAL-05, EX-12: cuánto es lo mínimo se lee al escribir y frena el paso; guardar sí se puede, y dice cuántas publicaciones quedan", async ({
  page,
}) => {
  await irAPublicar(page, "duenaPublicarBajoElMinimo");
  await expect(
    page.getByText(texto("talento.editor.quedan.varias", { cuantas: "3" })),
  ).toBeVisible();
  await campo(page, "talento.editor.puesto").fill("Ayudante");
  await alPago(page);
  await campo(page, "talento.editor.sueldo").fill("1000");
  await campo(page, "talento.editor.horas").fill("48");
  const noLlega = page.getByText(
    texto("talento.editor.minimo_no_llega", { minimo: "S/\u00a01,230.00 al mes" }),
  );
  await expect(noLlega).toHaveCount(0);
  await campo(page, "talento.editor.dias").fill("6");
  await expect(noLlega).toBeVisible();
  await aRevisar(page);
  await expect(paso(page, 2)).toBeVisible();
  await expect(noLlega).toHaveCount(1);
  await expect(campo(page, "talento.editor.sueldo")).toBeFocused();
  // El error es de lo que se escribió: al cambiar cada cuánto paga, dice lo de ahora.
  await page.getByRole("radio", { name: texto("talento.unidades.hora") }).check();
  await expect(noLlega).toHaveCount(0);
  await expect(page.getByText(texto("talento.editor.minimo_llega"))).toBeVisible();
  await page.getByRole("radio", { name: texto("talento.unidades.mes") }).check();
  await expect(noLlega).toBeVisible();
  await revisarConAxe(page, "publicar, paso 2, bajo el mínimo");
  await boton(page, "talento.editor.guardar").click();
  await expect(page.getByText(texto("talento.editor.guardado"))).toBeVisible();

  await campo(page, "talento.editor.sueldo").fill("1230");
  await expect(page.getByText(texto("talento.editor.minimo_llega"))).toBeVisible();
  await aRevisar(page);
  await expect(paso(page, 3)).toBeVisible();
  await expect(
    page.getByText(texto("talento.editor.gasta_una.varios_dias", { dias: "30" })),
  ).toBeVisible();
});

test("RF-TAL-05: con las publicaciones del mes usadas se sabe desde el principio, y el aviso se guarda", async ({
  page,
}) => {
  await page.route("**/api/talento/para-publicar", async (r) => {
    const respuesta = await r.fetch();
    const datos = await respuesta.json();
    for (const g of datos.grupos) g.publicaciones = { delMes: 3, usadas: 3, quedan: 0 };
    await r.fulfill({ response: respuesta, json: datos });
  });
  await irAPublicar(page, "duenaPublicarSinCupo");
  await expect(page.getByText(texto("talento.editor.quedan.ninguna"))).toBeVisible();
  await campo(page, "talento.editor.puesto").fill("Ayudante");
  await alPago(page);
  await aRevisar(page);
  // No se contradice: sin ninguna, no dice que publicar gasta una.
  await expect(page.getByText(/Publicar gasta una/)).toHaveCount(0);
  await boton(page, "talento.editor.guardar").click();
  await expect(page.getByText(texto("talento.editor.guardado"))).toBeVisible();
});

test("RF-TAL-03, EX-08, EX-18: el oficio, la experiencia y cada cuánto paga se eligen tocando su botón, de 48 px", async ({
  page,
}) => {
  await irAPublicar(page, "duenaPublicarPildoras");
  const elegir = async (nombre: string) => {
    const radio = page.getByRole("radio", { name: nombre, exact: true });
    expect((await radio.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(46);
    expect(
      (await page.locator("label").filter({ has: radio }).boundingBox())?.height,
    ).toBeGreaterThanOrEqual(48);
    await radio.check();
  };
  await campo(page, "talento.editor.puesto").fill("Cocinera");
  await elegir(texto("talento.oficios.cocina"));
  await elegir(texto("talento.editor.experiencia_si"));
  await alPago(page);
  await campo(page, "talento.editor.sueldo").fill("12");
  await elegir(texto("talento.unidades.hora"));
  await aRevisar(page);
  const leido = page.getByRole("definition");
  await expect(leido.filter({ hasText: texto("talento.oficios.cocina") })).toBeVisible();
  await expect(leido.filter({ hasText: texto("talento.editor.experiencia_si") })).toBeVisible();
  await expect(leido.filter({ hasText: "S/\u00a012.00" })).toBeVisible();

  // Guardado desde el último paso, sigue en él, con lo elegido.
  await boton(page, "talento.editor.guardar").click();
  await expect(page).toHaveURL(/\/avisos\/[0-9a-f-]{36}/);
  await expect(page.getByText(texto("talento.editor.guardado"))).toBeInViewport();
  await expect(paso(page, 3)).toBeVisible();
  await expect(leido.filter({ hasText: texto("talento.oficios.cocina") })).toBeVisible();
});

test("RF-TAL-06, EX-08: lo publicado se ve de solo lectura, con su muestra al lado", async ({
  page,
}) => {
  await irAPublicar(page, "duenaPublicarLectura");
  await campo(page, "talento.editor.puesto").fill("Ayudante de panadería");
  await alPago(page);
  await campo(page, "talento.editor.sueldo").fill("1500");
  await campo(page, "talento.editor.horas").fill("48");
  await campo(page, "talento.editor.dias").fill("6");
  await aRevisar(page);
  await boton(page, "talento.editor.publicar").click();
  await page.getByRole("link", { name: "Ayudante de panadería" }).click();

  const muestra = page.getByRole("complementary", { name: texto("talento.editor.asi_se_vera") });
  await expect(muestra).toContainText("S/\u00a01,500.00");
  await expect(muestra.getByRole("link")).toHaveCount(0);
  await expect(campo(page, "talento.editor.sueldo")).toHaveCount(0);
  await revisarConAxe(page, "aviso en revisión, de solo lectura");
});

test("RF-TAL-03, EX-04, EX-12: lo que pasó al guardar se ve junto a los botones, y la barra no tapa el campo con el foco", async ({
  page,
}) => {
  await irAPublicar(page, "duenaPublicarMensajes");
  // Con Tab, ningún campo queda tapado del todo por la barra fija (WCAG 2.4.11, el mínimo).
  const recorrer = async (desde: string, veces: number) => {
    await campo(page, desde).focus();
    for (let i = 0; i < veces; i++) {
      await page.keyboard.press("Tab");
      const tapado = await page.evaluate(() => {
        const barra = document.querySelector("[data-barra-de-accion]");
        const campo = document.activeElement;
        if (!barra || !campo || barra.contains(campo)) return false;
        return campo.getBoundingClientRect().top >= barra.getBoundingClientRect().top;
      });
      expect(tapado, `${desde}, Tab número ${i + 1}`).toBe(false);
    }
  };
  await campo(page, "talento.editor.puesto").fill("Ayudante de panadería");
  await recorrer("talento.editor.puesto", 4);
  await alPago(page);
  await recorrer("talento.editor.sueldo", 6);

  await boton(page, "talento.editor.guardar").click();
  await expect(page.getByText(texto("talento.editor.guardado"))).toBeInViewport();
});

test("RF-TAL-03, EX-13: la muestra no enseña lo que no se puede publicar, y un sueldo con signo no se acepta", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await irAPublicar(page, "duenaPublicarMuestra");
  await campo(page, "talento.editor.puesto").fill("Ayudante");
  await alPago(page);
  const sueldos = campo(page, "talento.editor.sueldo");
  await sueldos.first().fill("0");
  await campo(page, "talento.editor.horas").fill("999");
  await expect(vista(page)).toContainText(texto("talento.editor.sueldo_por_definir"));
  await expect(vista(page)).not.toContainText("999");

  // La primera sin sueldo no deja que la segunda pase por principal.
  await boton(page, "talento.editor.agregar_opcion").click();
  await sueldos.nth(1).fill("2000");
  await expect(vista(page)).toContainText(texto("talento.editor.sueldo_por_definir"));

  await sueldos.first().fill("-1500");
  await boton(page, "talento.editor.guardar").click();
  await expect(page.getByText(texto("talento.editor.sueldo_no_se_entiende"))).toBeVisible();
});

test("RF-TAL-03, EX-10, EX-18: en un teléfono bajo, cada paso abre con su botón a la vista, sobre las pestañas", async ({
  page,
}) => {
  await irAPublicar(page, "duenaPublicarBajo");
  await campo(page, "talento.editor.puesto").fill("Ayudante de panadería");
  const aLaVista = async (clave: string) => {
    for (const [width, height] of [
      [360, 640],
      [375, 667],
    ] as const) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => window.scrollTo(0, 0));
      const b = await boton(page, clave).boundingBox();
      const pestanas = await page.locator("[data-barra-de-abajo]").boundingBox();
      expect((b?.y ?? 0) + (b?.height ?? 0), `${clave} a ${width}x${height}`).toBeLessThanOrEqual(
        pestanas?.y ?? 0,
      );
    }
  };
  await aLaVista("talento.editor.siguiente_pago");
  await alPago(page);
  await campo(page, "talento.editor.sueldo").fill("1500");
  await campo(page, "talento.editor.horas").fill("48");
  await campo(page, "talento.editor.dias").fill("6");
  await aLaVista("talento.editor.siguiente_revisar");
  await aRevisar(page);
  await aLaVista("talento.editor.publicar");
});

test("RF-TAL-03, EX-04, EX-11, EX-12: revisar dice lo que falta; «Atrás» no arrastra el error, descartar vuelve al paso 1 y al volver se sigue donde se quedó", async ({
  page,
}) => {
  await irAPublicar(page, "duenaPublicarRevisar");
  await campo(page, "talento.editor.puesto").fill("Mozo");
  await alPago(page);
  await campo(page, "talento.editor.dias").fill("6");
  await campo(page, "talento.editor.personas").fill("7");
  await aRevisar(page);
  const opcion = page.getByRole("region", {
    name: texto("talento.editor.opcion", { numero: "1" }),
  });
  await expect(opcion.getByRole("definition")).toHaveText(["—", "—", "6", "7"]);

  // Incompleta: el servidor no la publica, y se vuelve al paso 2.
  await boton(page, "talento.editor.publicar").click();
  await expect(paso(page, 2)).toBeVisible();
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(campo(page, "talento.editor.sueldo")).toBeFocused();
  // El error era de ese paso: no va con «Atrás».
  await boton(page, "talento.editor.atras").click();
  await expect(paso(page, 1)).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);

  // Sale desde el paso 3 y vuelve: sigue ahí, con lo escrito.
  await campo(page, "talento.editor.puesto").fill("Mozo de salón");
  await alPago(page);
  await aRevisar(page);
  await page.getByRole("link", { name: texto("talento.editor.volver") }).click();
  await page.getByRole("link", { name: "Mozo", exact: true }).click();
  await expect(paso(page, 3)).toBeVisible();
  await expect(page.getByRole("definition").filter({ hasText: /^Mozo de salón$/ })).toBeVisible();
  await boton(page, "talento.editor.descartar").click();
  await expect(paso(page, 1)).toBeVisible();
  await expect(pregunta(page, "talento.editor.paso_puesto")).toBeFocused();
  await expect(campo(page, "talento.editor.puesto")).toHaveValue("Mozo");
});
