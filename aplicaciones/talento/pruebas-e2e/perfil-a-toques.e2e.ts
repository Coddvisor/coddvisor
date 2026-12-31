// Mi perfil a toques, de punta a punta (R45; RF-TAL-53, RF-TAL-08, RF-TAL-10, RF-TAL-32): Carlos arma su
// perfil con el pulgar y Rosa lee lo mismo que él vio. Con quien ya tenía un perfil de antes, con las listas
// que no bajan y con los topes.
import { texto } from "@coddvisor/textos/pruebas";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { api, entrarComo, otraPagina, perfilDe, sembrarEscenario } from "./escenario.ts";
import { PERSONAS } from "./personas.ts";
import { revisar } from "./revisar.ts";

// Si algo no aparece, la prueba dice qué, sin esperar a que se acabe su tiempo.
test.use({ actionTimeout: 10_000 });

const campo = (page: Page, clave: string) => page.getByLabel(texto(clave), { exact: true });
const lado = (page: Page) =>
  page.getByRole("complementary", { name: texto("talento.perfil.lado") });
const grupo = (page: Page, clave: string) => page.getByRole("group", { name: texto(clave) });
const guardar = async (page: Page) => {
  await page.getByRole("button", { name: texto("talento.perfil.guardar") }).click();
  await expect(page.getByText(texto("talento.perfil.guardado"))).toBeVisible();
};
/** Escribe unas letras y toca la primera de las que salen. */
async function elegirDistrito(page: Page, clave: string, letras: string, sale: RegExp) {
  await campo(page, clave).fill(letras);
  await page.getByRole("listbox").getByRole("option", { name: sale }).first().click();
}
/** Lo que dice una ficha, sin contar que «Puede empezar ya» pasa a «Podía» al enviarla. */
const ficha = async (donde: Locator) =>
  ((await donde.locator("dl").first().textContent()) ?? "")
    .replace(texto("talento.copia.podia_empezar_ya"), texto("talento.copia.puede_empezar_ya"))
    .replaceAll(/\s+/g, " ");
const sinDesborde = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    page.viewportSize()?.width ?? 0,
  );

test("RF-TAL-53, RF-TAL-10: Carlos arma su perfil a toques y postula; Rosa lee lo mismo que él vio, y no cambia después", async ({
  browser,
  page: rosa,
}) => {
  test.setTimeout(300_000);
  const e = await sembrarEscenario(browser, rosa, {
    duena: PERSONAS.duenaRosa,
    equipo: PERSONAS.equipoRosa,
    enviada: PERSONAS.enviadaRosa,
    interesa: PERSONAS.interesaRosa,
    proxima: PERSONAS.proximaRosa,
    noSigue: PERSONAS.noSigueRosa,
    retirada: PERSONAS.retiradaRosa,
  });

  const carlos = await otraPagina(browser);
  const cuenta = perfilDe(PERSONAS.carlos);
  await entrarComo(carlos, cuenta);
  await carlos.goto("/perfil");
  await expect(carlos.getByText(cuenta.email)).toBeVisible();
  await revisar(carlos, "perfil-vacio");

  await campo(carlos, "talento.perfil.nombre").fill("Carlos Mendoza");
  await campo(carlos, "talento.perfil.fecha_nacimiento").fill("1998-04-12");
  await campo(carlos, "talento.perfil.celular").fill("987 654 321");
  await elegirDistrito(carlos, "talento.perfil.distrito", "sjl", /San Juan de Lurigancho/);
  await expect(campo(carlos, "talento.perfil.distrito")).toHaveValue(
    "San Juan de Lurigancho, Lima",
  );
  await expect(lado(carlos)).toContainText(
    texto("talento.perfil.ya_puede_postular", { que: texto("talento.perfil.sigue_oficios") }),
  );

  for (const oficio of ["panaderia", "almacen"])
    await campo(carlos, `talento.oficios.${oficio}`).check();
  await campo(carlos, "talento.perfil.estudios").selectOption("secundaria_completa");
  await campo(carlos, "talento.perfil.anios").selectOption("n_1_3_anos");
  await carlos.getByRole("button", { name: texto("talento.perfil.trabajo_sumar") }).click();
  await expect(campo(carlos, "talento.perfil.trabajo_que")).toBeFocused();
  await campo(carlos, "talento.perfil.trabajo_que").selectOption("panaderia");

  // A medias no se guarda: marca lo que falta y lleva el foco ahí.
  await carlos.getByRole("button", { name: texto("talento.perfil.guardar") }).click();
  await expect(carlos.getByText(texto("talento.perfil.trabajo_a_medias"))).toHaveCount(2);
  await expect(campo(carlos, "talento.perfil.trabajo_donde")).toBeFocused();
  await campo(carlos, "talento.perfil.trabajo_donde").selectOption("panaderia");
  await campo(carlos, "talento.perfil.trabajo_tiempo").selectOption("n_1_3_anos");

  for (const horario of ["Mañanas", "Madrugadas"])
    await grupo(carlos, "talento.perfil.horarios").getByLabel(horario, { exact: true }).check();
  await grupo(carlos, "talento.perfil.jornadas").getByRole("checkbox").first().check();
  await elegirDistrito(carlos, "talento.perfil.puede_ir_sumar", "ate", /^Ate/);
  await campo(carlos, "talento.perfil.empezar_ya").check();
  await carlos.getByLabel("Preparar masas y hornear", { exact: true }).check();

  // Cambia de oficio: lo que ya marcó sigue a la vista, y se puede desmarcar.
  await campo(carlos, "talento.oficios.panaderia").uncheck();
  await expect(
    grupo(carlos, "talento.perfil.sabe_marcado").getByLabel("Preparar masas y hornear"),
  ).toBeChecked();
  await campo(carlos, "talento.oficios.panaderia").check();
  await expect(lado(carlos)).toContainText(texto("talento.perfil.avance_completo"));
  await revisar(carlos, "perfil-lleno");
  await sinDesborde(carlos);
  await guardar(carlos);

  // Al volver, todo sigue ahí; y lo que vio no lleva su correo, su celular ni su nacimiento.
  await carlos.reload();
  await expect(campo(carlos, "talento.perfil.estudios")).toHaveValue("secundaria_completa");
  await expect(campo(carlos, "talento.perfil.trabajo_tiempo")).toHaveValue("n_1_3_anos");
  await expect(carlos.getByLabel("Madrugadas", { exact: true })).toBeChecked();
  await expect(campo(carlos, "talento.perfil.empezar_ya")).toBeChecked();
  await expect(lado(carlos)).toContainText("Ate, Lima");
  const loQueVio = await ficha(lado(carlos));
  for (const nunca of ["987", "1998", cuenta.email])
    await expect(lado(carlos)).not.toContainText(nunca);

  // Postula con el texto que dice todo lo que se envía.
  await carlos.goto(`/trabajos/${e.aviso}`);
  await carlos.getByRole("button", { name: texto("talento.postular.boton") }).click();
  await carlos.getByRole("radio").first().check();
  await carlos.getByLabel(texto("talento.consentimiento.v2")).check();
  await carlos.getByRole("button", { name: texto("talento.postular.enviar") }).click();
  await expect(carlos).toHaveURL(/\/mis-postulaciones\/[0-9a-f-]{36}$/);
  const id = carlos.url().split("/").at(-1) ?? "";
  const loQueEnvio = carlos.getByRole("region", {
    name: texto("talento.mis_postulaciones.lo_que_envio"),
  });
  await expect(loQueEnvio).toContainText(texto("talento.copia.podia_empezar_ya"));
  expect(await ficha(loQueEnvio)).toBe(loQueVio);
  await revisar(carlos, "lo-que-envio-a-toques");

  // Rosa abre su ficha.
  await rosa.goto(`/avisos/${e.aviso}/postulaciones/${id}`);
  const abierta = rosa.getByRole("dialog", { name: texto("talento.postulantes.ficha") });
  await expect(abierta).toContainText("Carlos Mendoza");
  expect(await ficha(abierta)).toBe(loQueVio);
  for (const nunca of ["987654321", "987 654 321", "1998", cuenta.email])
    await expect(abierta).not.toContainText(nunca);
  await revisar(rosa, "ficha-de-carlos");

  // Carlos cambia sus horarios: Rosa sigue viendo los que envió.
  await carlos.goto("/perfil");
  await carlos.getByLabel("Madrugadas", { exact: true }).uncheck();
  await guardar(carlos);
  await rosa.reload();
  await expect(abierta).toContainText("Mañanas, madrugadas");
  expect(await ficha(abierta)).toBe(loQueVio);
  await carlos.context().close();

  // Otro día, su tarjeta dice el distrito y los años que eligió (RF-TAL-10), también al pasar de etapa. Quien los
  // escribió a mano no los lleva: ahí cabe un celular, y se leen en su ficha.
  const tarjeta = (nombre: string) =>
    rosa
      .getByRole("tabpanel")
      .getByRole("listitem")
      .filter({ has: rosa.getByRole("link", { name: nombre, exact: true }) });
  const etapa = (clave: string) =>
    rosa.getByRole("tab", { name: texto(`talento.postulantes.etapa.${clave}`) });
  const SUS_DATOS = "San Juan de Lurigancho, Lima, de 1 a 3 años";
  await rosa.goto(`/avisos/${e.aviso}/postulaciones`);
  await expect(tarjeta("Carlos Mendoza")).toContainText(SUS_DATOS);
  await tarjeta("Carlos Mendoza")
    .getByRole("button", { name: texto("talento.postulante.para_la_proxima") })
    .click();
  await etapa("para_la_proxima").click();
  await expect(tarjeta("Carlos Mendoza")).toContainText(SUS_DATOS);
  const aMano = tarjeta(e.postulaciones.paraLaProxima.persona.name);
  await expect(aMano).toBeVisible();
  await expect(aMano).not.toContainText("San Juan de Lurigancho");
});

test("RF-TAL-53, RF-TAL-08: quien tenía un perfil de antes no pierde lo escrito, y una web de antes no borra lo nuevo", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.perfilDeAntes));
  const DE_ANTES = {
    nombre: "Persona de Antes",
    fechaNacimiento: "1990-01-01",
    distrito: "SJL, por la 10",
    celular: "+34600111222",
    presentacion: "Soy puntual.",
    oficios: ["cocina"],
    experiencia: "Dos años en una pollería de mi barrio.",
  };
  const deLaWebDeAntes = async (version: number | null, cambio = {}) => {
    const r = await api(page, "/api/talento/perfil", "PUT", {
      opId: crypto.randomUUID(),
      version,
      ...DE_ANTES,
      ...cambio,
    });
    expect(r.estado, JSON.stringify(r.datos)).toBe(200);
  };
  await deLaWebDeAntes(null);
  await page.goto("/perfil");
  await expect(campo(page, "talento.perfil.distrito")).toHaveValue(DE_ANTES.distrito);
  await expect(page.getByText(texto("talento.perfil.distrito_por_elegir"))).toBeVisible();
  // Un celular de otro país se ve entero, sin el código del Perú delante.
  await expect(campo(page, "talento.perfil.celular")).toHaveValue(DE_ANTES.celular);
  // Lo que escribió de sus trabajos se ve, y va en lo que lee el negocio.
  await expect(page.getByText(DE_ANTES.experiencia)).toHaveCount(2);
  await grupo(page, "talento.perfil.horarios").getByLabel("Tardes", { exact: true }).check();
  await guardar(page);

  // La web de antes, abierta en otro sitio, guarda y no borra los horarios.
  await deLaWebDeAntes(2, { celular: "911222333" });
  await page.reload();
  await expect(page.getByLabel("Tardes", { exact: true })).toBeChecked();
  await expect(campo(page, "talento.perfil.celular")).toHaveValue("911222333");

  // Con «Sin experiencia» lo sigue viendo, y ya no va en lo que lee el negocio. Si cambia su respuesta, vuelve.
  await campo(page, "talento.perfil.anios").selectOption("sin_experiencia");
  await expect(page.getByText(texto("talento.perfil.escribio_antes_no_va"))).toBeVisible();
  await expect(page.getByText(DE_ANTES.experiencia)).toHaveCount(1);
  await expect(lado(page)).not.toContainText(DE_ANTES.experiencia);
  await campo(page, "talento.perfil.anios").selectOption("n_1_3_anos");
  await expect(lado(page)).toContainText(DE_ANTES.experiencia);

  // Quitar lo que escribió antes: lo dice, el foco no se pierde y al guardar ya no está.
  const quitar = page.getByRole("button", {
    name: texto("talento.perfil.quitar_que", { que: texto("talento.perfil.escribio_antes") }),
  });
  await quitar.click();
  await expect(page.getByText(texto("talento.perfil.escribio_antes_quitado"))).toBeVisible();
  expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe("BODY");
  await guardar(page);
  await page.reload();
  await expect(campo(page, "talento.perfil.nombre")).toBeVisible();
  await expect(page.getByText(DE_ANTES.experiencia)).toHaveCount(0);
});

test("RF-TAL-53: si las listas no bajan, se guardan los datos básicos y lo elegido queda como estaba", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.perfilSinListas));
  await page.goto("/perfil");
  await page.getByLabel("Tardes", { exact: true }).check();
  await guardar(page);

  await page.route("**/paises/PE/perfil", (r) => r.abort());
  await page.reload();
  await expect(page.getByText(texto("talento.perfil.sin_listas"))).toBeVisible();
  await expect(page.getByLabel("Tardes", { exact: true })).toHaveCount(0);
  // Lo elegido viaja igual: la vista previa no lo calla.
  await expect(lado(page)).toContainText(texto("talento.perfil.asi_le_ven_sin_listas"));
  await revisar(page, "perfil-sin-listas");
  await campo(page, "talento.perfil.nombre").fill("Persona sin Listas");
  await guardar(page);
  await page.unroute("**/paises/PE/perfil");
  await page.reload();
  await expect(page.getByLabel("Tardes", { exact: true })).toBeChecked();
  await expect(campo(page, "talento.perfil.nombre")).toHaveValue("Persona sin Listas");
});

test("RF-TAL-53: los topes: cinco oficios, tres trabajos y cinco distritos; con «Sin experiencia», los trabajos se van", async ({
  page,
}) => {
  test.setTimeout(90_000);
  await entrarComo(page, perfilDe(PERSONAS.perfilConTopes));
  await page.goto("/perfil");
  const oficios = grupo(page, "talento.perfil.oficios").getByRole("checkbox");
  for (let i = 0; i < 5; i++) await oficios.nth(i).check();
  await expect(
    page.getByText(texto("talento.perfil.eligio_todos", { n: "5", tope: "5" })),
  ).toBeVisible();
  // El sexto no se marca. Quitar uno lo permite otra vez.
  await oficios.nth(5).click({ force: true });
  await expect(oficios.nth(5)).not.toBeChecked();
  await oficios.nth(0).uncheck();
  await oficios.nth(5).check();

  const sumar = page.getByRole("button", { name: texto("talento.perfil.trabajo_sumar") });
  for (let i = 0; i < 3; i++) {
    await sumar.click();
    const fila = page.getByRole("group", {
      name: texto("talento.perfil.trabajo", { n: String(i + 1) }),
    });
    for (const s of await fila.getByRole("combobox").all()) await s.selectOption({ index: 1 });
  }
  await expect(sumar).toHaveCount(0);
  await expect(
    page.getByText(texto("talento.perfil.trabajos_completos", { tope: "3" })),
  ).toBeVisible();

  const distritos: [string, RegExp][] = [
    ["ate", /^Ate/],
    ["comas", /^Comas.*Lima/],
    ["miraflores", /^Miraflores.*Lima/],
    ["surquillo", /^Surquillo/],
    ["barranco", /^Barranco/],
  ];
  for (const [letras, sale] of distritos)
    await elegirDistrito(page, "talento.perfil.puede_ir_sumar", letras, sale);
  await expect(campo(page, "talento.perfil.puede_ir_sumar")).toHaveCount(0);
  await page
    .getByRole("button", { name: texto("talento.perfil.quitar_que", { que: "Comas, Lima" }) })
    .click();
  await expect(campo(page, "talento.perfil.puede_ir_sumar")).toBeVisible();
  await revisar(page, "perfil-con-topes");
  await guardar(page);

  await campo(page, "talento.perfil.anios").selectOption("sin_experiencia");
  await expect(page.getByText(texto("talento.perfil.sin_experiencia_nota"))).toBeVisible();
  await expect(lado(page)).not.toContainText(texto("talento.copia.donde_trabajo"));
  await expect(lado(page)).not.toContainText("Experiencia:");
  await guardar(page);
  await expect(campo(page, "talento.perfil.trabajo_que")).toHaveCount(0);
});

test("RF-TAL-32, RF-TAL-53: un distrito escrito a mano se reconoce o se pide de la lista, y el que quedó por sumar no se pierde callado", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.perfilConDistritos));
  await page.goto("/perfil");
  const distrito = campo(page, "talento.perfil.distrito");
  const boton = page.getByRole("button", { name: texto("talento.perfil.guardar") });
  // La lista baja al entrar al campo: con ella ya en la página, lo que sigue no depende de cuánto tardó.
  const lista = page.waitForResponse("**/paises/PE/distritos");
  await distrito.focus();
  await (await lista).finished();
  // Uno que no existe, y uno que comparten varios: no se guardan, y el campo dice qué hacer.
  for (const malo of ["zzzz", "Miraflores"]) {
    await distrito.fill(malo);
    await boton.click();
    await expect(page.getByText(texto("talento.perfil.distrito_elija"))).toBeVisible();
    await expect(distrito).toBeFocused();
    await expect(page.getByText(texto("talento.perfil.guardado"))).toHaveCount(0);
  }
  // Escrito entero y sin otro igual, es ese.
  await distrito.fill("san juan de lurigancho");
  await guardar(page);
  await expect(distrito).toHaveValue("San Juan de Lurigancho, Lima");

  const porSumar = campo(page, "talento.perfil.puede_ir_sumar");
  await porSumar.fill("comas");
  await boton.click();
  await expect(page.getByText(texto("talento.perfil.puede_ir_elija"))).toBeVisible();
  await porSumar.fill("");
  await guardar(page);

  // El celular de otro país: escribir el + no saca del campo.
  await campo(page, "talento.perfil.celular").pressSequentially("+34600111222");
  await expect(campo(page, "talento.perfil.celular")).toHaveValue("+34600111222");
});

test("RF-TAL-32, RF-TAL-53, EX-20: con internet lento, guardar espera a la lista: no guarda un distrito que no existe, y vale lo último que se escribió", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.perfilConListaLenta));
  let soltar = () => {};
  const llega = new Promise<void>((r) => {
    soltar = r;
  });
  await page.route("**/paises/PE/distritos", async (r) => {
    await llega;
    await r.continue();
  });
  await page.goto("/perfil");
  const distrito = campo(page, "talento.perfil.distrito");
  const guardando = page.getByRole("button", { name: texto("talento.perfil.guardando") });
  await distrito.fill("zzzz");
  await page.getByRole("button", { name: texto("talento.perfil.guardar") }).click();
  // Pasa lo que antes se esperaba, y sigue sin guardar.
  await page.waitForTimeout(3_000);
  await expect(guardando).toBeVisible();
  await expect(page.getByText(texto("talento.perfil.guardado"))).toHaveCount(0);
  // Mientras espera, lo corrige y toca otra cosa: se guarda eso, no lo de antes.
  await distrito.fill("san juan de lurigancho");
  await page.getByLabel("Tardes", { exact: true }).check();
  soltar();
  await expect(page.getByText(texto("talento.perfil.guardado"))).toBeVisible();
  await expect(distrito).toHaveValue("San Juan de Lurigancho, Lima");
  await page.reload();
  await expect(distrito).toHaveValue("San Juan de Lurigancho, Lima");
  await expect(page.getByLabel("Tardes", { exact: true })).toBeChecked();
});

test("RF-TAL-32, RF-TAL-53: si la lista llega tarde y el distrito no existe, lo marca y no lo guarda; si nunca contesta, guarda lo escrito", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.perfilConListaMuda));
  let demora: number | null = 3_000;
  await page.route("**/paises/PE/distritos", async (r) => {
    // Null: la red se queda callada.
    if (demora === null) return;
    await new Promise((listo) => setTimeout(listo, demora ?? 0));
    await r.continue();
  });
  await page.goto("/perfil");
  const distrito = campo(page, "talento.perfil.distrito");
  const boton = page.getByRole("button", { name: texto("talento.perfil.guardar") });
  await distrito.fill("zzzz");
  await boton.click();
  await expect(page.getByText(texto("talento.perfil.distrito_elija"))).toBeVisible();
  await expect(distrito).toBeFocused();
  await expect(page.getByText(texto("talento.perfil.guardado"))).toHaveCount(0);

  demora = null;
  await page.reload();
  await distrito.fill("Donde mi tía");
  await boton.click();
  await expect(page.getByText(texto("talento.perfil.guardado"))).toBeVisible({ timeout: 15_000 });
  await page.reload();
  await expect(distrito).toHaveValue("Donde mi tía");
});

test("RF-TAL-32, RF-TAL-53: si la lista de distritos no baja, la persona escribe el suyo y guarda todo lo demás", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.perfilSinDistritos));
  await page.route("**/paises/PE/distritos", (r) => r.abort());
  await page.goto("/perfil");
  await campo(page, "talento.perfil.distrito").fill("Donde mi tía");
  await expect(page.getByText(texto("talento.perfil.distrito_sin_lista"))).toBeVisible();
  await campo(page, "talento.perfil.puede_ir_sumar").focus();
  await expect(page.getByText(texto("talento.perfil.puede_ir_sin_lista"))).toBeVisible();
  await page.getByLabel("Tardes", { exact: true }).check();
  await guardar(page);
  await page.reload();
  await expect(campo(page, "talento.perfil.distrito")).toHaveValue("Donde mi tía");
  await expect(page.getByLabel("Tardes", { exact: true })).toBeChecked();
});

test("RF-TAL-53: quien ya tenía 7 oficios los conserva: puede quitar y no sumar", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.perfilConSieteOficios));
  await page.goto("/perfil");
  await campo(page, "talento.perfil.nombre").fill("Persona de Prueba");
  await guardar(page);
  // Los siete son de cuando el tope era otro: hoy nadie los puede guardar.
  const siete = ["tienda", "cocina", "mesas", "caja", "reparto", "almacen", "limpieza"];
  await page.route("**/api/talento/perfil", async (ruta) => {
    if (ruta.request().method() !== "GET") return ruta.continue();
    const r = await ruta.fetch();
    const datos = (await r.json()) as { perfil: object };
    await ruta.fulfill({ response: r, json: { perfil: { ...datos.perfil, oficios: siete } } });
  });
  await page.reload();
  const oficio = (o: string) => campo(page, `talento.oficios.${o}`);
  await expect(
    page.getByText(texto("talento.perfil.eligio_de_mas", { n: "7", tope: "5" })),
  ).toBeVisible();
  for (const o of siete) await expect(oficio(o)).toBeChecked();
  await oficio("limpieza").uncheck();
  await oficio("ventas").click({ force: true });
  await expect(oficio("ventas")).not.toBeChecked();
});

/** Retiene la respuesta de un guardado que ya llegó al servidor. */
async function retenerElGuardado(page: Page) {
  let soltar = () => {};
  const suelta = new Promise<void>((ok) => {
    soltar = ok;
  });
  let llego = () => {};
  const enCamino = new Promise<void>((ok) => {
    llego = ok;
  });
  await page.route("**/api/talento/perfil", async (ruta) => {
    if (ruta.request().method() !== "PUT") return ruta.continue();
    const r = await ruta.fetch();
    llego();
    await suelta;
    await ruta.fulfill({ response: r });
  });
  return { enCamino, soltar: () => soltar() };
}

// Revisión adversaria (privacidad): la respuesta tardía sellaba con la cuenta de A lo que escribía B.
test("RF-TAL-08: la respuesta tardía del guardado de una persona no se queda con lo que escribe otra", async ({
  page,
}) => {
  test.setTimeout(60_000);
  const a = perfilDe(PERSONAS.perfilTardio);
  await entrarComo(page, a);
  await page.goto("/perfil");
  const nombre = campo(page, "talento.perfil.nombre");
  const presentacion = campo(page, "talento.perfil.presentacion");
  const volver = async () => {
    await page.bringToFront();
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  };
  const guardado = await retenerElGuardado(page);
  await nombre.fill("Nombre de A");
  await page.getByRole("button", { name: texto("talento.perfil.guardar") }).click();
  await guardado.enCamino;

  const otra = await page.context().newPage();
  await entrarComo(otra, perfilDe(PERSONAS.perfilMientrasTanto));
  await volver();
  await expect(nombre).toHaveValue("");
  await nombre.fill("Nombre de B");
  await presentacion.fill("Lo privado de B");
  const respuesta = page.waitForResponse((r) => r.request().method() === "PUT");
  guardado.soltar();
  await (await respuesta).finished();
  await page.unroute("**/api/talento/perfil");
  // Lo de B sigue siendo de B.
  await expect(nombre).toHaveValue("Nombre de B");

  await entrarComo(otra, a);
  await volver();
  await expect(nombre).toHaveValue("Nombre de A");
  await expect(presentacion).toHaveValue("");
});

// Revisión adversaria (concurrencia y estados imposibles): se juntaba con lo escrito al tocar «Guardar».
test("RF-TAL-08, EX-12: lo que toca mientras un guardado vuelve con «cambió» no se pierde", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.perfilQueSigue));
  await page.goto("/perfil");
  const fuera = await api(page, "/api/talento/perfil", "PUT", {
    opId: crypto.randomUUID(),
    version: null,
    nombre: "De otra pestaña",
    fechaNacimiento: null,
    distrito: null,
    celular: null,
    presentacion: null,
    oficios: [],
    experiencia: null,
  });
  expect(fuera.estado).toBe(200);
  const guardado = await retenerElGuardado(page);
  await campo(page, "talento.perfil.celular").fill("911222333");
  await page.getByRole("button", { name: texto("talento.perfil.guardar") }).click();
  await guardado.enCamino;
  await campo(page, "talento.perfil.presentacion").fill("Soy puntual");
  await page.getByLabel("Tardes", { exact: true }).check();
  guardado.soltar();
  await expect(page.getByRole("alert")).toContainText(texto("talento.errores.perfil_cambio"));
  await expect(campo(page, "talento.perfil.nombre")).toHaveValue("De otra pestaña");
  await expect(campo(page, "talento.perfil.celular")).toHaveValue("911222333");
  await expect(campo(page, "talento.perfil.presentacion")).toHaveValue("Soy puntual");
  await expect(page.getByLabel("Tardes", { exact: true })).toBeChecked();
});

test("RF-TAL-53, EX-12: con un trabajo a medias y sin las listas, los datos básicos se guardan", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.perfilAMedias));
  await page.goto("/perfil");
  await page.getByRole("button", { name: texto("talento.perfil.trabajo_sumar") }).click();
  await campo(page, "talento.perfil.trabajo_que").selectOption("caja");
  const avisos = page.getByRole("link", { name: texto("talento.menu.avisos"), exact: true });
  await avisos.first().click();
  await expect(campo(page, "talento.perfil.nombre")).toHaveCount(0);
  await page.route("**/paises/PE/perfil", (r) => r.abort());
  await page.goBack();
  await expect(page.getByText(texto("talento.perfil.sin_listas"))).toBeVisible();
  await campo(page, "talento.perfil.nombre").fill("Persona a Medias");
  await guardar(page);
});
