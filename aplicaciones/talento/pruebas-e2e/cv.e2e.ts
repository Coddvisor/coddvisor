// RF-TAL-29 (R17): el CV a toques en pantalla, en Chromium a 375 px y con la política de seguridad con que se publica:
// una pregunta por pantalla, atrás sin perder nada, las tarjetas de cada oficio y lo que se cuenta. Revisar, bajar y
// guardar están en cv-bajar.e2e.ts y cv-guardar.e2e.ts.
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
  generales,
  hastaLasTareas,
  loDeTodos,
  opcion,
  pregunta,
  propia,
  RUTA,
  seguir,
} from "./cv-ayudas.ts";
import { revisar, revisarMarco } from "./revisar.ts";

const [vender, atender, organizar, preparar] = datos.primerTrabajo;

const tarjetas = (page: Page) => page.getByRole("checkbox");
const nombresDeLasTarjetas = (page: Page) =>
  tarjetas(page).evaluateAll((cs) =>
    (cs as HTMLInputElement[]).map((c) => c.labels?.[0]?.textContent ?? ""),
  );

test("RF-TAL-29, RF-TAL-19: /cv abre sin cuenta, con el nombre, la línea de servicio privado y el libro", async ({
  page,
}) => {
  const errores: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errores.push(m.text());
  });
  page.on("pageerror", (e) => errores.push(e.message));
  await page.goto(RUTA);
  await expect(page).toHaveTitle(texto("talento.cv.pestana"));
  await expect(
    page.getByRole("heading", { level: 1, name: texto("talento.cv.inicio.titulo") }),
  ).toBeVisible();
  await revisarMarco(page);
  // El pie dice lo mismo que en la web, y todo se abre aparte: lo escrito vive solo en esta página (RF-TAL-66).
  const pie = page.getByRole("contentinfo");
  await expect(pie).toContainText("Talento, trabajo cerca de su casa. Una parte de Coddvisor.");
  await expect(
    pie.getByRole("link", { name: texto("talento.cv.menu.para_negocios") }),
  ).toBeVisible();
  for (const enlace of await pie.getByRole("link").all())
    await expect(enlace).toHaveAttribute("target", "_blank");
  expect(await page.context().cookies()).toEqual([]);
  // Nada de lo que usa lo frena la política con que se publica.
  expect(errores).toEqual([]);
  await revisar(page, "la entrada del CV");
});

test("RF-TAL-29, EX-10: cocina sale sin ninguna tarjeta marcada, y se toca la que hizo", async ({
  page,
}) => {
  await hastaLasTareas(page, datos.nombres.cocina);
  expect(await nombresDeLasTarjetas(page)).toEqual(cocina);
  await expect(page.locator(":checked")).toHaveCount(0);
  await opcion(page, cocina[0] ?? "").check();
  await expect(page.locator(":checked")).toHaveCount(1);
  await expect(
    page.getByText(
      texto("talento.cv.tareas.lleva", { cuantas: "1", maximo: String(topes.tareasPorTrabajo) }),
    ),
  ).toBeVisible();
  await revisar(page, "las tarjetas del CV");
});

test("RF-TAL-29: «Otro» ve las tareas generales", async ({ page }) => {
  await hastaLasTareas(page, datos.nombres.otro);
  expect(await nombresDeLasTarjetas(page)).toEqual(generales);
  await expect(page.locator(":checked")).toHaveCount(0);
});

test("RF-TAL-29, EX-04: con seis tareas, la séptima no se marca y dice que quite una", async ({
  page,
}) => {
  await hastaLasTareas(page, datos.nombres.cocina);
  for (const t of cocina.slice(0, topes.tareasPorTrabajo - 1)) await opcion(page, t).check();
  await propia(page, 1).fill("Preparé las salsas de la casa");
  const septima = opcion(page, cocina[topes.tareasPorTrabajo - 1] ?? "");
  await septima.click();
  await expect(septima).not.toBeChecked();
  const quiteUna = texto("talento.cv.error.tope_de_tareas", {
    maximo: String(topes.tareasPorTrabajo),
  });
  await expect(page.getByRole("status").filter({ hasText: quiteUna })).toBeVisible();
  // Una segunda propia tampoco entra, y lo que ya estaba sigue.
  await propia(page, 2).fill("Atendí pedidos");
  await expect(propia(page, 2)).toHaveValue("");
  await expect(propia(page, 2)).toHaveAccessibleDescription(new RegExp(quiteUna));
  // Quitar una deja lugar.
  await opcion(page, cocina[0] ?? "").uncheck();
  await septima.check();
});

test("RF-TAL-29, EX-04: en «Mi primer trabajo», el aviso de las seis dice que cuentan las otras preguntas", async ({
  page,
}) => {
  await empezar(page);
  await elegirYSeguir(page, texto("talento.cv.antes.todavia"));
  await elegirYSeguir(page, texto("talento.cv.hecho.si"));
  await elegirYSeguir(
    page,
    ...(vender?.tareas.slice(0, topes.tareasPorTrabajo) ?? []).map((t) => t.texto),
  );
  await elegirYSeguir(page, texto("talento.cv.hecho.si"));
  await enLaPregunta(page, "talento.cv.hecho.que_atender");
  await tarjetas(page).first().click();
  await expect(tarjetas(page).first()).not.toBeChecked();
  await expect(
    page.getByText(
      texto("talento.cv.error.tope_en_total", { maximo: String(topes.tareasPorTrabajo) }),
    ),
  ).toBeVisible();
});

test("RF-TAL-29, EX-12: tocar otro oficio y volver al suyo no le borra sus tarjetas", async ({
  page,
}) => {
  await hastaLasTareas(page, datos.nombres.cocina);
  await opcion(page, cocina[1] ?? "").check();
  for (let i = 0; i < 3; i++) await atras(page);
  await enLaPregunta(page, "talento.cv.oficio.pregunta");
  await opcion(page, datos.nombres.caja).check();
  await opcion(page, datos.nombres.cocina).check();
  for (let i = 0; i < 3; i++) await seguir(page);
  await expect(opcion(page, cocina[1] ?? "")).toBeChecked();
});

test("RF-TAL-29, EX-04: el largo de cada campo: lo que se pasa no entra, y se dice", async ({
  page,
}) => {
  await empezar(page);
  await elegirYSeguir(page, texto("talento.cv.antes.si"));
  await elegirYSeguir(page, datos.nombres.otro);
  const lugar = campo(page, "talento.cv.lugar.etiqueta");
  await lugar.fill("a".repeat(topes.letrasDelLugar));
  await lugar.fill("a".repeat(topes.letrasDelLugar + 1));
  await expect(lugar).toHaveValue("a".repeat(topes.letrasDelLugar));
  await expect(page.getByText(texto("talento.cv.error.campo_muy_largo"))).toBeVisible();
  await seguir(page);
  await elegirYSeguir(page, datos.tiempos[0]?.texto ?? "");
  const suya = propia(page, 1);
  await suya.fill("b".repeat(topes.letrasPorPropia + 1));
  await expect(suya).toHaveValue("");
  await expect(
    page.getByText(
      texto("talento.cv.error.propia_muy_larga", { maximo: String(topes.letrasPorPropia) }),
    ),
  ).toBeVisible();
});

test("RF-TAL-29: hasta tres trabajos: el cuarto no se ofrece, y uno agregado de más se quita", async ({
  page,
}) => {
  await hastaLasTareas(page, datos.nombres.cocina);
  await seguir(page);
  for (const oficio of [datos.nombres.caja, datos.nombres.ventas]) {
    await enLaPregunta(page, "talento.cv.otro.pregunta");
    await boton(page, "talento.cv.otro.agregar").click();
    await enLaPregunta(page, "talento.cv.oficio.pregunta_otro");
    // Se arrepiente: lo quita y sigue donde estaba.
    await boton(page, "talento.cv.oficio.quitar").click();
    await enLaPregunta(page, "talento.cv.otro.pregunta");
    await boton(page, "talento.cv.otro.agregar").click();
    await elegirYSeguir(page, oficio);
    await boton(page, "talento.cv.saltar").click();
    await elegirYSeguir(page, datos.tiempos[1]?.texto ?? "");
    await enLaPregunta(page, "talento.cv.tareas.pregunta");
    await seguir(page);
  }
  await enLaPregunta(page, "talento.cv.estudios.pregunta");
});

test("RF-TAL-29, EX-12: atrás no pierde lo escrito, con «Atrás» y con el atrás del teléfono", async ({
  page,
}) => {
  await hastaLasTareas(page, datos.nombres.cocina);
  await opcion(page, cocina[1] ?? "").check();
  await propia(page, 1).fill("Preparé las salsas");
  // Con el botón de la página.
  await atras(page);
  await enLaPregunta(page, "talento.cv.tiempo.pregunta");
  await expect(opcion(page, datos.tiempos[2]?.texto ?? "")).toBeChecked();
  // Con el del teléfono, una pregunta cada vez.
  await page.goBack();
  await enLaPregunta(page, "talento.cv.lugar.pregunta");
  await expect(campo(page, "talento.cv.lugar.etiqueta")).toHaveValue("Restaurante de prueba");
  await page.goBack();
  await enLaPregunta(page, "talento.cv.oficio.pregunta");
  await expect(opcion(page, datos.nombres.cocina)).toBeChecked();
  // Y adelante, lo de las tarjetas sigue ahí.
  for (let i = 0; i < 3; i++) await seguir(page);
  await enLaPregunta(page, "talento.cv.tareas.pregunta");
  await expect(opcion(page, cocina[1] ?? "")).toBeChecked();
  await expect(propia(page, 1)).toHaveValue("Preparé las salsas");
});

test("RF-TAL-29: el navegador no recuerda lo que se escribe, para no ofrecérselo a quien use el teléfono después", async ({
  page,
}) => {
  await hastaLasTareas(page, datos.nombres.cocina);
  // El formulario entero: así tampoco anota en su disco las opciones y las tarjetas tocadas.
  await expect(page.locator("main form")).toHaveAttribute("autocomplete", "off");
  const recuerda = () =>
    page
      .locator("input:not([type=radio]):not([type=checkbox])")
      .evaluateAll((es) => es.map((e) => e.getAttribute("autocomplete")));
  expect(await recuerda()).toEqual(Array(topes.propiasPorTrabajo).fill("off"));
  await seguir(page);
  await boton(page, "talento.cv.otro.no").click();
  await boton(page, "talento.cv.saltar").click();
  for (const clave of ["nombre", "distrito", "celular"]) {
    await enLaPregunta(page, `talento.cv.${clave}.pregunta`);
    expect(await recuerda(), clave).toEqual(["off"]);
    await campo(page, `talento.cv.${clave}.etiqueta`).fill(clave === "celular" ? "987" : "Ana");
    await seguir(page);
  }
});

test("RF-TAL-29: el historial, que el navegador guarda en su disco, no dice qué respondió: solo qué tan adentro va", async ({
  page,
}) => {
  await empezar(page);
  await elegirYSeguir(page, texto("talento.cv.antes.todavia"));
  await elegirYSeguir(page, texto("talento.cv.hecho.si"));
  await enLaPregunta(page, "talento.cv.hecho.que_vender");
  expect(await page.evaluate(() => history.state)).toEqual({ n: 3 });
});

test("RF-TAL-29: todo baja al entrar: después de la primera pregunta no se pide ni una letra", async ({
  page,
}) => {
  await page.goto(RUTA);
  await page.waitForLoadState("networkidle");
  const pedidos: string[] = [];
  page.on("request", (r) => {
    if (!r.url().endsWith("/api/talento/visitas")) pedidos.push(new URL(r.url()).pathname);
  });
  await boton(page, "talento.cv.inicio.empezar").click();
  await enLaPregunta(page, "talento.cv.antes.pregunta");
  await page.waitForLoadState("networkidle");
  expect(pedidos).toEqual([]);
});

test("RF-TAL-29: la dirección dice el número de la pregunta, nunca lo escrito", async ({
  page,
}) => {
  await hastaLasTareas(page, datos.nombres.cocina);
  expect(new URL(page.url()).pathname + new URL(page.url()).search).toBe("/cv?paso=5");
});

test("RF-TAL-29, EX-12: abrir un enlace va en otra pestaña y cambiar la primera respuesta no borra nada", async ({
  page,
}) => {
  await hastaLasTareas(page, datos.nombres.cocina);
  await opcion(page, cocina[3] ?? "").check();
  // La firma lleva a Talento, en otra pestaña.
  const [otra] = await Promise.all([
    page.context().waitForEvent("page"),
    page.getByRole("banner").getByRole("link").click(),
  ]);
  expect(new URL(otra.url()).pathname).toBe("/");
  await otra.close();
  // Ningún enlace que sale de aquí se lleva la página.
  const seLaLlevan = await page
    .locator("a[href]")
    .evaluateAll((as) =>
      (as as HTMLAnchorElement[])
        .filter((a) => new URL(a.href).pathname !== location.pathname && a.target !== "_blank")
        .map((a) => a.href),
    );
  expect(seLaLlevan).toEqual([]);
  // «Ir al contenido» tampoco cambia de pregunta.
  await page.getByRole("link", { name: texto("talento.cv.marco.saltar") }).focus();
  await page.keyboard.press("Enter");
  await enLaPregunta(page, "talento.cv.tareas.pregunta");
  await expect(opcion(page, cocina[3] ?? "")).toBeChecked();
  // Cambia la primera respuesta, y se arrepiente.
  while (
    !(await page.getByRole("heading", { name: texto("talento.cv.antes.pregunta") }).isVisible())
  )
    await atras(page);
  await elegirYSeguir(page, texto("talento.cv.antes.todavia"));
  await pregunta(page, datos.primerTrabajo[0]?.pregunta ?? "");
  await atras(page);
  await elegirYSeguir(page, texto("talento.cv.antes.si"));
  await expect(opcion(page, datos.nombres.cocina)).toBeChecked();
  for (let i = 0; i < 3; i++) await seguir(page);
  await expect(opcion(page, cocina[3] ?? "")).toBeChecked();
});

test("RF-TAL-29, RF-TAL-24: entrar al CV cuenta una visita, y cambiar de pregunta no cuenta otra", async ({
  page,
}) => {
  // Playwright se anuncia como un programa, y el contador no lo contaría.
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false });
  });
  const cuerpos: unknown[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith("/api/talento/visitas")) cuerpos.push(r.postDataJSON());
  });
  await hastaLasTareas(page, datos.nombres.cocina);
  await atras(page);
  await page.goForward();
  await enLaPregunta(page, "talento.cv.tareas.pregunta");
  await page.waitForLoadState("networkidle");
  expect(cuerpos).toHaveLength(1);
  // Con su propio tipo: el panel dice cuántas veces se abrió el CV.
  expect(cuerpos[0]).toMatchObject({ pagina: "cv" });
  expect(JSON.stringify(cuerpos[0])).not.toMatch(/cocina|prueba|paso/i);
});

test("RF-TAL-29, EX-04, EX-18: lo que no se puede saltar lo dice junto a la pregunta, con el foco ahí", async ({
  page,
}) => {
  await empezar(page);
  await seguir(page);
  await expect(page.getByText(texto("talento.cv.antes.falta"))).toBeVisible();
  await expect(opcion(page, texto("talento.cv.antes.si"))).toBeFocused();
  await elegirYSeguir(page, texto("talento.cv.antes.si"));
  // Al cambiar de pregunta, el foco va a ella: quien no ve la pantalla la oye.
  await expect(
    page.getByRole("heading", { name: texto("talento.cv.oficio.pregunta") }),
  ).toBeFocused();
  // El error va antes de las opciones: con diez, debajo no se vería.
  await page.setViewportSize({ width: 375, height: 640 });
  await seguir(page);
  await expect(page.getByText(texto("talento.cv.oficio.falta"))).toBeInViewport();
  await enLaPregunta(page, "talento.cv.oficio.pregunta");
});

test("RF-TAL-29: una dirección guardada a media ruta, sin nada escrito, abre la entrada", async ({
  page,
}) => {
  await page.goto(`${RUTA}?paso=9`);
  await expect(boton(page, "talento.cv.inicio.empezar")).toBeVisible();
  expect(new URL(page.url()).search).toBe("");
  // Recargar a media ruta sin haber guardado también, y el atrás no muestra una pregunta suelta.
  await hastaLasTareas(page, datos.nombres.cocina);
  await page.reload();
  await expect(boton(page, "talento.cv.inicio.empezar")).toBeVisible();
  await page.goBack();
  await expect(boton(page, "talento.cv.inicio.empezar")).toBeVisible();
});

test("RF-TAL-29: «Mi primer trabajo»: cuatro preguntas, las tarjetas de cada «sí» y ninguna de estudios", async ({
  page,
}) => {
  const vistas: string[] = [];
  const mirar = async () => vistas.push((await page.getByRole("main").textContent()) ?? "");
  await empezar(page);
  await elegirYSeguir(page, texto("talento.cv.antes.todavia"));
  await pregunta(page, vender?.pregunta ?? "");
  await mirar();
  await elegirYSeguir(page, texto("talento.cv.hecho.no"));
  await pregunta(page, atender?.pregunta ?? "");
  await mirar();
  await elegirYSeguir(page, texto("talento.cv.hecho.si"));
  await enLaPregunta(page, "talento.cv.hecho.que_atender");
  await mirar();
  expect(await nombresDeLasTarjetas(page)).toEqual(atender?.tareas.map((t) => t.texto));
  await expect(page.locator(":checked")).toHaveCount(0);
  await elegirYSeguir(page, atender?.tareas[0]?.texto ?? "", atender?.tareas[2]?.texto ?? "");
  await pregunta(page, organizar?.pregunta ?? "");
  await mirar();
  await elegirYSeguir(page, texto("talento.cv.hecho.si"));
  await enLaPregunta(page, "talento.cv.hecho.que_organizar");
  await mirar();
  await elegirYSeguir(page, organizar?.tareas[0]?.texto ?? "");
  await pregunta(page, preparar?.pregunta ?? "");
  await mirar();
  await elegirYSeguir(page, texto("talento.cv.hecho.no"));
  await enLaPregunta(page, "talento.cv.propias.pregunta");
  await mirar();
  await revisar(page, "«¿Quiere agregar algo más?»");
  await propia(page, 1).fill("Armé el puesto en la feria");
  await seguir(page);
  // Después de lo suyo viene el nombre: no se preguntan estudios.
  await loDeTodos(page, { nombre: "Luis Ramos" });
  await mirar();
  const todo = vistas.join("\n");
  expect(todo).not.toContain(texto("talento.cv.estudios.pregunta"));
  // Ni un parentesco, ni para quién fue, ni a quién cuidó.
  expect(todo).not.toMatch(/madre|padre|\bhij[oa]s?\b|abuel|famili|herman|cuid/i);
  for (const dice of [
    atender?.tareas[0]?.texto,
    atender?.tareas[2]?.texto,
    organizar?.tareas[0]?.texto,
    "Armé el puesto en la feria",
  ])
    expect(vistas.at(-1)).toContain(dice);
  expect(vistas.at(-1)).not.toContain(atender?.tareas[1]?.texto);
});

test("RF-TAL-29: con las cuatro respuestas en «no» igual llega a su CV, sin secciones vacías", async ({
  page,
}) => {
  await empezar(page);
  await elegirYSeguir(page, texto("talento.cv.antes.todavia"));
  for (const p of datos.primerTrabajo) {
    await pregunta(page, p.pregunta);
    await elegirYSeguir(page, texto("talento.cv.hecho.no"));
  }
  await enLaPregunta(page, "talento.cv.propias.pregunta");
  await boton(page, "talento.cv.saltar").click();
  await loDeTodos(page, { nombre: "Luis Ramos" });
  const hoja = (await page.getByRole("main").textContent()) ?? "";
  for (const dice of ["Luis Ramos", "Comas", datos.nombres.cocina, datos.horarios[0]?.texto])
    expect(hoja).toContain(dice);
  for (const clave of [
    "talento.cv.pdf.experiencia",
    "talento.cv.pdf.primer_trabajo",
    "talento.cv.pdf.estudios",
  ])
    await expect(page.getByRole("heading", { name: texto(clave), exact: true })).toHaveCount(0);
});

test("RF-TAL-29: saltar deja la pregunta en blanco, también si ya había respondido", async ({
  page,
}) => {
  await hastaLasTareas(page, datos.nombres.cocina);
  await seguir(page);
  await boton(page, "talento.cv.otro.no").click();
  await elegirYSeguir(page, datos.estudios[1]?.texto ?? "");
  await enLaPregunta(page, "talento.cv.nombre.pregunta");
  await atras(page);
  // Una opción elegida no se puede desmarcar tocándola: por eso el botón dice que la deja en blanco.
  await expect(opcion(page, datos.estudios[1]?.texto ?? "")).toBeChecked();
  await boton(page, "talento.cv.en_blanco").click();
  await enLaPregunta(page, "talento.cv.nombre.pregunta");
  await atras(page);
  await expect(page.locator(":checked")).toHaveCount(0);
});

for (const ancho of [320, 360])
  test(`RF-TAL-29, EX-18: a ${ancho} px nada se sale, también con la letra del navegador al doble`, async ({
    page,
  }) => {
    const cdp = await page.context().newCDPSession(page);
    await page.setViewportSize({ width: ancho, height: 780 });
    await cdp.send("Page.setFontSizes", { fontSizes: { standard: 32, fixed: 26 } });
    const seSale = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    await page.goto(RUTA);
    expect(await seSale()).toBeLessThanOrEqual(0);
    await hastaLasTareas(page, datos.nombres.caja);
    expect(await seSale()).toBeLessThanOrEqual(0);
    await seguir(page);
    await boton(page, "talento.cv.otro.no").click();
    expect(await seSale(), "los estudios").toBeLessThanOrEqual(0);
    await boton(page, "talento.cv.saltar").click();
    // Un apellido largo y un correo en el lugar del nombre: se parten, no se salen.
    await loDeTodos(page, { nombre: "Rosa Huamanchumo rosahuamanchumoquispe@example.com" });
    expect(await seSale(), "la revisión").toBeLessThanOrEqual(0);
    await boton(page, "talento.cv.revisa.seguir").click();
    await boton(page, "talento.cv.listo.bajar").click();
    await expect(page.getByText(texto("talento.cv.listo.no_bajo"))).toBeVisible();
    expect(await seSale(), "tras bajar").toBeLessThanOrEqual(0);
  });
