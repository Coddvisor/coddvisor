// Mi perfil con el diseño de la maqueta (R12, T57; RF-TAL-08, EX-08, EX-18): una tarjeta por sección y, al
// lado en la computadora y debajo en el teléfono, «Así le ven los negocios» y lo que falta para postular.
// Lo que se muestra al lado sale de lo que la persona escribe, sin guardar; nunca su fecha de nacimiento
// ni su celular, que el negocio no ve en la ficha (RF-TAL-08, RF-TAL-11).
import { texto } from "@coddvisor/textos";
import { expect, type Page, test } from "@playwright/test";
import { api, entrarComo, perfilDe } from "./escenario.ts";
import { ORIGEN, PERSONAS } from "./personas.ts";
import { revisar } from "./revisar.ts";

const PERFIL = {
  nombre: "Rosa Elena Quispe",
  fechaNacimiento: "1999-05-20",
  distrito: "Villa El Salvador",
  celular: "987654321",
  presentacion: "Soy puntual y puedo trabajar por las tardes.",
};

test("RF-TAL-08, EX-08: Mi perfil lleva sus tarjetas y, a su lado, cómo le ven los negocios y lo que falta", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.perfil));
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/perfil");
  // Su título es el de su fila en el menú de la cuenta (EX-22).
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(texto("talento.menu.mi_perfil"));
  for (const seccion of [
    "sus_datos",
    "que_busca",
    "donde_trabajo",
    "cuando_y_donde",
    "lo_que_sabe",
    "sobre_usted",
  ])
    await expect(
      page.getByRole("heading", { level: 2, name: texto(`talento.perfil.${seccion}`) }),
    ).toBeVisible();

  const lado = page.getByRole("complementary", { name: texto("talento.perfil.asi_le_ven") });
  const datos = page.getByRole("heading", { level: 2, name: texto("talento.perfil.sus_datos") });
  // En la computadora, al lado.
  expect((await lado.boundingBox())?.x ?? 0).toBeGreaterThan((await datos.boundingBox())?.x ?? 0);

  // Sin datos, dice lo que falta para postular, como un aviso y no como un error.
  await expect(lado).toContainText("Para postular, complete su nombre");
  await expect(lado).toContainText(texto("talento.perfil.avance", { n: "0", de: "7" }));
  await expect(page.getByRole("alert")).toHaveCount(0);

  // Lo que escribe se ve al lado, como lo verá el negocio; la fecha y el celular, no.
  await page.getByLabel(texto("talento.perfil.nombre")).fill(PERFIL.nombre);
  await page.getByLabel(texto("talento.perfil.distrito")).fill(PERFIL.distrito);
  await page.getByLabel(texto("talento.perfil.fecha_nacimiento")).fill(PERFIL.fechaNacimiento);
  await page.getByLabel(texto("talento.perfil.celular"), { exact: true }).fill(PERFIL.celular);
  await page.getByLabel(texto("talento.oficios.cocina")).check();
  await page.getByLabel(texto("talento.perfil.presentacion")).fill(PERFIL.presentacion);
  // Todo lo que viaja en la copia que lee el negocio (RF-TAL-10) está a la vista antes de postular.
  await expect(lado).toContainText(PERFIL.presentacion);
  // El negocio recibe lo guardado: mientras no guarde, la tarjeta lo dice.
  await expect(lado).toContainText(texto("talento.perfil.sin_guardar"));
  await expect(lado).toContainText(PERFIL.nombre);
  await expect(lado).toContainText(PERFIL.distrito);
  await expect(lado).toContainText(texto("talento.oficios.cocina"));
  await expect(lado).not.toContainText(PERFIL.celular);
  await expect(lado).toContainText(
    texto("talento.perfil.ya_puede_postular", { que: texto("talento.perfil.sigue_estudios") }),
  );
  await revisar(page, "perfil-1280");

  // Guardar está en el lado, y es la única acción ámbar de la página (EX-10).
  await lado.getByRole("button", { name: texto("talento.perfil.guardar") }).click();
  await expect(page.getByText(texto("talento.perfil.guardado"))).toBeVisible();

  // En el teléfono, el lado va debajo y nada se sale de la pantalla.
  await page.setViewportSize({ width: 375, height: 812 });
  await page.reload();
  await expect(lado).toContainText(PERFIL.nombre);
  expect((await lado.boundingBox())?.y ?? 0).toBeGreaterThan((await datos.boundingBox())?.y ?? 0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await revisar(page, "perfil-375");
});

/** El primer guardado del perfil de quien entró en `page`, por fuera de la pantalla que se prueba. */
async function guardarPorOtroLado(page: Page, nombre: string, oficios: string[] = []) {
  const r = await api(page, "/api/talento/perfil", "PUT", {
    opId: crypto.randomUUID(),
    version: null,
    nombre,
    fechaNacimiento: null,
    distrito: null,
    celular: null,
    presentacion: null,
    oficios,
    experiencia: null,
  });
  expect(r.estado, JSON.stringify(r.datos)).toBe(200);
}

// Guardar y volver sin recargar la página: el enrutador no muestra lo que leyó antes de guardar.
test("RF-TAL-08, EX-12: al volver a Mi perfil se ve lo guardado y se puede guardar otra vez", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.perfilVuelve));
  await page.goto("/perfil");
  const nombre = page.getByLabel(texto("talento.perfil.nombre"));
  const guardar = page.getByRole("button", { name: texto("talento.perfil.guardar") });
  const guardado = page.getByText(texto("talento.perfil.guardado"));
  await nombre.fill(PERFIL.nombre);
  await guardar.click();
  await expect(guardado).toBeVisible();

  await page
    .getByRole("link", { name: texto("talento.menu.avisos"), exact: true })
    .first()
    .click();
  await expect(page).toHaveURL(`${ORIGEN}/`);
  await expect(nombre).toHaveCount(0);
  // Con señal lenta, lo que el enrutador tenga guardado de antes se vería mientras vuelve a leer.
  await page.route("**/api/talento/perfil", async (ruta) => {
    if (ruta.request().method() === "GET") await new Promise((ok) => setTimeout(ok, 1500));
    await ruta.continue();
  });
  await page.goBack();

  // Sin reintento: en cuanto el formulario aparece ya trae lo guardado, nunca lo de antes.
  await expect(nombre).toBeVisible();
  expect(await nombre.inputValue()).toBe(PERFIL.nombre);
  await page.getByLabel(texto("talento.perfil.distrito")).fill(PERFIL.distrito);
  await guardar.click();
  await expect(guardado).toBeVisible();

  // Y lo escrito sin guardar sigue ahí al salir y volver.
  await page.getByLabel(texto("talento.perfil.presentacion")).fill(PERFIL.presentacion);
  await page
    .getByRole("link", { name: texto("talento.menu.avisos"), exact: true })
    .first()
    .click();
  await expect(nombre).toHaveCount(0);
  await page.goBack();
  await expect(page.getByLabel(texto("talento.perfil.presentacion"))).toHaveValue(
    PERFIL.presentacion,
  );
});

// El perfil cambió por otro lado (otra pestaña, o un guardado cuya respuesta se perdió).
test("RF-TAL-08, EX-12: si el perfil cambió por otro lado, lo escrito se conserva y el segundo intento guarda", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.perfilCambiado));
  await page.goto("/perfil");
  const nombre = page.getByLabel(texto("talento.perfil.nombre"));
  const distrito = page.getByLabel(texto("talento.perfil.distrito"));
  const guardar = page.getByRole("button", { name: texto("talento.perfil.guardar") });
  await expect(nombre).toHaveValue("");

  await guardarPorOtroLado(page, PERFIL.nombre, ["cocina"]);

  await distrito.fill(PERFIL.distrito);
  await guardar.click();
  await expect(page.getByRole("alert")).toContainText(texto("talento.errores.perfil_cambio"));
  // Lo que escribió queda, junto a lo último que se guardó.
  await expect(distrito).toHaveValue(PERFIL.distrito);
  await expect(nombre).toHaveValue(PERFIL.nombre);
  await expect(page.getByLabel(texto("talento.oficios.cocina"))).toBeChecked();

  await guardar.click();
  await expect(page.getByText(texto("talento.perfil.guardado"))).toBeVisible();
  await page.reload();
  await expect(nombre).toHaveValue(PERFIL.nombre);
  await expect(distrito).toHaveValue(PERFIL.distrito);
});

// Al volver a la pestaña Mi perfil se lee otra vez: si no hay nada escrito, se muestra lo último.
test("RF-TAL-08: sin nada escrito, al volver a la pestaña Mi perfil muestra lo último guardado", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.perfilDeOtraPestana));
  await page.goto("/perfil");
  const nombre = page.getByLabel(texto("talento.perfil.nombre"));
  await expect(nombre).toHaveValue("");

  await guardarPorOtroLado(page, PERFIL.nombre);
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));

  await expect(nombre).toHaveValue(PERFIL.nombre);
});

// El guardado llegó, la respuesta se perdió y ella volvió el campo a como estaba: no reaparece lo deshecho.
test("RF-TAL-08, EX-12: tras un guardado sin respuesta, lo que la persona deshizo no vuelve", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.perfilSinRespuesta));
  await guardarPorOtroLado(page, PERFIL.nombre);
  await page.goto("/perfil");
  const distrito = page.getByLabel(texto("talento.perfil.distrito"));
  const sobreUsted = page.getByLabel(texto("talento.perfil.presentacion"));
  const guardar = page.getByRole("button", { name: texto("talento.perfil.guardar") });
  await expect(page.getByLabel(texto("talento.perfil.nombre"))).toHaveValue(PERFIL.nombre);

  // El pedido llega al servidor y la respuesta no vuelve.
  await page.route("**/api/talento/perfil", async (ruta) => {
    if (ruta.request().method() !== "PUT") return ruta.continue();
    await ruta.fetch();
    await ruta.abort();
  });
  await distrito.fill(PERFIL.distrito);
  await sobreUsted.fill(PERFIL.presentacion);
  await guardar.click();
  await expect(page.getByRole("alert")).toBeVisible();
  await page.unroute("**/api/talento/perfil");

  await distrito.fill("");
  await sobreUsted.fill("");
  await guardar.click();
  await expect(page.getByRole("alert")).toContainText(texto("talento.errores.perfil_cambio"));
  await expect(distrito).toHaveValue("");
  await expect(sobreUsted).toHaveValue("");
});

// Computadora compartida: lo que una persona escribió no se guarda ni se ve en el perfil de otra.
test("RF-TAL-08: si en otra pestaña entró otra cuenta, «Guardar» no escribe en su perfil", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.perfilSinArmar));
  await page.goto("/perfil");
  const nombre = page.getByLabel(texto("talento.perfil.nombre"));
  await nombre.fill("Nombre que escribió la primera");
  await page.getByLabel(texto("talento.perfil.celular"), { exact: true }).fill(PERFIL.celular);

  const otra = await page.context().newPage();
  await entrarComo(otra, perfilDe(PERSONAS.perfilQueEntra));
  await guardarPorOtroLado(otra, "Nombre de la segunda");

  // Sin esperar a que la pestaña relea: es el guardado el que no puede salir.
  await page.getByRole("button", { name: texto("talento.perfil.guardar") }).click();
  await expect(page.getByRole("alert")).toContainText(texto("talento.errores.cuenta_cambio"));
  await expect(nombre).toHaveValue("Nombre de la segunda");
  await expect(page.getByLabel(texto("talento.perfil.celular"), { exact: true })).toHaveValue("");
  const leido = await api<{ perfil: { nombre: string; celular: string | null } }>(
    otra,
    "/api/talento/perfil",
  );
  expect(leido.datos.perfil).toMatchObject({ nombre: "Nombre de la segunda", celular: null });
});

test("RF-TAL-08: al volver a la pestaña con otra cuenta, no queda el formulario de la primera", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.perfilQueSeVa));
  await guardarPorOtroLado(page, "Nombre de quien se va");
  await page.goto("/perfil");
  const nombre = page.getByLabel(texto("talento.perfil.nombre"));
  await expect(nombre).toHaveValue("Nombre de quien se va");

  // Las dos guardaron una sola vez: los dos perfiles van en la misma versión.
  const otra = await page.context().newPage();
  await entrarComo(otra, perfilDe(PERSONAS.perfilQueLlega));
  await guardarPorOtroLado(otra, "Nombre de quien llega");
  await page.bringToFront();
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));

  await expect(nombre).toHaveValue("Nombre de quien llega");
  await expect(page.getByRole("alert")).toContainText(texto("talento.errores.cuenta_cambio"));
});

// Revisión adversaria: la otra cuenta entra mientras el guardado va y viene, y el perfil de la primera
// había cambiado. Lo que se relee ya es de la segunda: no puede quedar en la pantalla de la primera.
test("RF-TAL-08: si otra cuenta entra mientras el guardado va y viene, su perfil no queda en la pantalla de la primera", async ({
  page,
}) => {
  const primera = perfilDe(PERSONAS.perfilGuardaAlCambiar);
  await entrarComo(page, primera);
  await guardarPorOtroLado(page, "Nombre de la primera");
  await page.goto("/perfil");
  const nombre = page.getByLabel(texto("talento.perfil.nombre"));
  const celular = page.getByLabel(texto("talento.perfil.celular"), { exact: true });
  await expect(nombre).toHaveValue("Nombre de la primera");
  // Su perfil cambia en otra pestaña: el guardado de esta vuelve con «cambió» y la pantalla relee.
  const cambio = await api(page, "/api/talento/perfil", "PUT", {
    opId: crypto.randomUUID(),
    version: 1,
    nombre: "Nombre de la primera",
    fechaNacimiento: null,
    distrito: "Comas",
    celular: null,
    presentacion: null,
    oficios: [],
    experiencia: null,
  });
  expect(cambio.estado).toBe(200);

  // El guardado sale con la cookie de la primera; mientras vuelve, en otra pestaña entra la segunda.
  const otra = await page.context().newPage();
  await page.route("**/api/talento/perfil", async (ruta) => {
    if (ruta.request().method() !== "PUT") return ruta.continue();
    const respuesta = await ruta.fetch();
    await entrarComo(otra, perfilDe(PERSONAS.perfilEntraMientras));
    const r = await api(otra, "/api/talento/perfil", "PUT", {
      opId: crypto.randomUUID(),
      version: null,
      nombre: "Nombre de la segunda",
      fechaNacimiento: "1990-01-01",
      distrito: "Ate",
      celular: "912345678",
      presentacion: null,
      oficios: [],
      experiencia: null,
    });
    expect(r.estado).toBe(200);
    // La segunda guarda otra vez: su perfil queda en la misma versión que el de la primera.
    const r2 = await api(otra, "/api/talento/perfil", "PUT", {
      opId: crypto.randomUUID(),
      version: 1,
      nombre: "Nombre de la segunda",
      fechaNacimiento: "1990-01-01",
      distrito: "Ate",
      celular: "912345678",
      presentacion: "Lo escribió la segunda.",
      oficios: [],
      experiencia: null,
    });
    expect(r2.estado).toBe(200);
    await ruta.fulfill({ response: respuesta });
  });
  await page.getByLabel(texto("talento.perfil.presentacion")).fill(PERFIL.presentacion);
  await page.getByRole("button", { name: texto("talento.perfil.guardar") }).click();
  // La pantalla dice que entró otra cuenta, como cuando la pestaña lo nota antes de guardar.
  await expect(page.getByRole("alert")).toContainText(texto("talento.errores.cuenta_cambio"));
  await page.unroute("**/api/talento/perfil");

  // La primera vuelve a entrar: en su pantalla no queda nada de la segunda.
  await entrarComo(otra, primera);
  await page.bringToFront();
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(nombre).toHaveValue("Nombre de la primera");
  await expect(celular).toHaveValue("");
  // Y lo que guarda es suyo: nada de la segunda pasa a su perfil, que leen los negocios.
  await page.getByRole("button", { name: texto("talento.perfil.guardar") }).click();
  await expect(page.getByText(texto("talento.perfil.guardado"))).toBeVisible();
  const suyo = await api<{ perfil: { nombre: string; celular: string | null } }>(
    page,
    "/api/talento/perfil",
  );
  expect(suyo.datos.perfil).toMatchObject({ nombre: "Nombre de la primera", celular: null });
});
