// Mi perfil a toques, de punta a punta (R45; RF-TAL-53, RF-TAL-08, RF-TAL-10, RF-TAL-32): Carlos arma su
// perfil con el pulgar y Rosa lee lo mismo que él vio. Con quien ya tenía un perfil de antes, con las listas
// que no bajan y con los topes.
import { texto } from "@coddvisor/textos";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { api, entrarComo, otraPagina, perfilDe, sembrarEscenario } from "./escenario.ts";
import { PERSONAS } from "./personas.ts";
import { revisar } from "./revisar.ts";

// Si algo no aparece, la prueba dice qué, sin esperar a que se acabe su tiempo.
test.use({ actionTimeout: 10_000 });

const campo = (page: Page, clave: string) => page.getByLabel(texto(clave), { exact: true });
const lado = (page: Page) =>
  page.getByRole("complementary", { name: texto("talento.perfil.asi_le_ven") });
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
  await expect(abierta).toContainText("Madrugadas");
  expect(await ficha(abierta)).toBe(loQueVio);
  await carlos.context().close();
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
  await guardar(page);
  await expect(campo(page, "talento.perfil.trabajo_que")).toHaveCount(0);
});
