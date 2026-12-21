// El editor de avisos cuando algo se corta, en Chromium a 375 px (RF-TAL-03 y
// 04). Si la respuesta de guardar, publicar o cerrar se pierde, el pedido llegó
// igual: tocar otra vez no lo hace dos veces ni dice que otra persona cambió el
// aviso.
//
// Las ayudas (entrar con el Google falso, abrir el negocio) son las de
// editar-aviso.e2e.ts.
import { rucDePrueba } from "@coddvisor/pais-pe";
import { texto } from "@coddvisor/textos";
import { expect, type Page, test } from "@playwright/test";
import { ORIGEN, PERSONAS } from "./personas.ts";

async function alServidor(ruta: string, cuerpo: unknown): Promise<unknown> {
  const r = await fetch(`${ORIGEN}${ruta}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(cuerpo),
  });
  return r.json();
}

/** Entra con el Google falso: vuelve al servidor con un código de un solo uso. */
async function entrarComo(page: Page, { correo, nombre }: { correo: string; nombre: string }) {
  const perfil = {
    sub: `sub-${crypto.randomUUID()}`,
    email: correo,
    email_verified: true,
    name: nombre,
  };
  await page.route("https://accounts.google.com/**", async (ruta) => {
    const pedido = new URL(ruta.request().url());
    const { codigo } = (await alServidor("/__prueba/codigo", perfil)) as { codigo: string };
    const vuelta = new URL(pedido.searchParams.get("redirect_uri") ?? "");
    vuelta.searchParams.set("code", codigo);
    vuelta.searchParams.set("state", pedido.searchParams.get("state") ?? "");
    await ruta.fulfill({ status: 302, headers: { location: vuelta.toString() } });
  });
  await page.goto("/entrar");
  await page.getByRole("button", { name: texto("talento.entrar.boton") }).click();
  await expect(page).toHaveURL(/\/cuenta$/);
}

/** Abre su negocio con un RUC activo de prueba. */
async function abrirNegocio(page: Page, razonSocial: string) {
  await page.getByRole("link", { name: texto("talento.cuenta.abrir_negocio") }).click();
  await page.getByLabel(texto("talento.abrir.ruc")).fill(rucDePrueba());
  await page.getByLabel(texto("talento.abrir.razon_social")).fill(razonSocial);
  await page.getByLabel(texto("talento.abrir.direccion")).fill("Calle de Prueba 123");
  await page.getByLabel(texto("talento.abrir.distrito")).fill("San Juan de Lurigancho");
  await page.getByRole("button", { name: texto("talento.abrir.enviar") }).click();
  await expect(
    page.getByRole("region", { name: texto("talento.cuenta.su_negocio") }),
  ).toBeVisible();
}

const campo = (page: Page, clave: string) => page.getByLabel(texto(clave));
const boton = (page: Page, clave: string) => page.getByRole("button", { name: texto(clave) });

/** Completa una opción que se puede publicar. */
async function completarLaOpcion(page: Page) {
  await campo(page, "talento.editor.sueldo").fill("5.98");
  await campo(page, "talento.editor.unidad").selectOption({
    label: texto("talento.unidades.hora"),
  });
  await campo(page, "talento.editor.horas").fill("40");
  await campo(page, "talento.editor.dias").fill("5");
}

/** El próximo pedido con este método y ruta llega al servidor, pero su respuesta no vuelve. */
async function perderLaRespuesta(page: Page, metodo: string, ruta: RegExp) {
  let perdida = false;
  await page.route(ruta, async (r) => {
    if (perdida || r.request().method() !== metodo) return r.fallback();
    perdida = true;
    await r.fetch();
    await r.abort();
  });
}

/** Lo que la página manda en cada pedido que escribe un aviso. */
function anotarEnvios(page: Page) {
  const envios: { metodo: string; ruta: string; cuerpo: Record<string, unknown> }[] = [];
  page.on("request", (r) => {
    const ruta = new URL(r.url()).pathname;
    if (r.method() === "GET" || !ruta.startsWith("/api/talento/avisos")) return;
    envios.push({ metodo: r.method(), ruta, cuerpo: r.postDataJSON() as Record<string, unknown> });
  });
  return envios;
}

/** Los puestos de los avisos del negocio, como los tiene el servidor. */
const puestos = (page: Page) =>
  page.evaluate(async () => {
    const r = await fetch("/api/talento/avisos", { credentials: "same-origin" });
    return ((await r.json()) as { avisos: { puesto: string }[] }).avisos.map((a) => a.puesto);
  });

/** Otra persona del negocio guarda el aviso que está abierto, con otro puesto. */
const guardarDesdeOtroLado = (page: Page, puesto: string) =>
  page.evaluate(async (puesto) => {
    const ruta = `/api/talento/avisos/${location.pathname.split("/").at(-1)}`;
    const a = (await (await fetch(ruta)).json()) as {
      version: number;
      establecimientoId: string;
      oficio: string;
    };
    const r = await fetch(ruta, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        opId: crypto.randomUUID(),
        version: a.version,
        establecimientoId: a.establecimientoId,
        oficio: a.oficio,
        puesto,
        tareas: "",
        pideExperiencia: false,
        opciones: [
          { sueldo: null, unidad: null, horasPorSemana: null, diasPorSemana: null, personas: null },
        ],
      }),
    });
    if (!r.ok) throw new Error(`guardar desde otro lado: ${r.status} ${await r.text()}`);
  }, puesto);

const AVISOS = /\/api\/talento\/avisos$/;
const UN_AVISO = /\/api\/talento\/avisos\/[0-9a-f-]{36}$/;
const PUBLICAR = /\/api\/talento\/avisos\/[0-9a-f-]{36}\/publicar$/;

test("RF-TAL-03: si se pierde la respuesta al guardar, tocar otra vez guarda sin duplicar ni decir que otra persona cambió el aviso", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await entrarComo(page, PERSONAS.duenaReintentos);
  await abrirNegocio(page, "Panadería de los Reintentos S.A.C.");
  const guardar = boton(page, "talento.editor.guardar");
  const sinRespuesta = page.getByText(texto("talento.editor.sin_red"));
  const guardado = page.getByText(texto("talento.editor.guardado"));
  const deOtro = page.getByText(texto("talento.errores.aviso_cambio"));
  const puesto = campo(page, "talento.editor.puesto");

  // 1. Aviso nuevo: llega, pero la respuesta no. El mismo pedido, otra vez.
  await page.goto("/avisos/nuevo");
  await puesto.fill("Ayudante de panadería");
  await perderLaRespuesta(page, "POST", AVISOS);
  await guardar.click();
  await expect(sinRespuesta).toBeVisible();
  await guardar.click();
  await expect(page).toHaveURL(/\/avisos\/[0-9a-f-]{36}/);
  await expect(guardado).toBeVisible();
  expect(await puestos(page)).toEqual(["Ayudante de panadería"]);

  // 2. Un cambio cuya respuesta se pierde, repetido tal cual.
  await puesto.fill("Maestro panadero");
  await perderLaRespuesta(page, "PUT", UN_AVISO);
  await guardar.click();
  await expect(sinRespuesta).toBeVisible();
  await guardar.click();
  await expect(guardado).toBeVisible();
  await expect(deOtro).toHaveCount(0);

  // 3. Se pierde la respuesta y antes de reintentar cambia otra cosa: se guarda lo último.
  await puesto.fill("Hornero");
  await perderLaRespuesta(page, "PUT", UN_AVISO);
  await guardar.click();
  await expect(sinRespuesta).toBeVisible();
  await puesto.fill("Hornero de la mañana");
  await guardar.click();
  await expect(guardado).toBeVisible();
  await expect(deOtro).toHaveCount(0);
  expect(await puestos(page)).toEqual(["Hornero de la mañana"]);

  // 4. Se pierde la respuesta, otra persona guarda encima y recién se reintenta con otra
  // cosa: se dice que el aviso cambió y lo suyo no se pisa.
  await puesto.fill("Panadero de noche");
  await perderLaRespuesta(page, "PUT", UN_AVISO);
  await guardar.click();
  await expect(sinRespuesta).toBeVisible();
  await guardarDesdeOtroLado(page, "Lo que puso la encargada");
  await puesto.fill("Panadero de madrugada");
  await guardar.click();
  await expect(deOtro).toBeVisible();
  expect(await puestos(page)).toEqual(["Lo que puso la encargada"]);
  // Y repetido tal cual tampoco dice que quedó guardado.
  await page.reload();
  await expect(puesto).toHaveValue("Lo que puso la encargada");

  // 5. Lo mismo en un aviso nuevo: queda uno solo, con lo último.
  await page.goto("/avisos/nuevo");
  await puesto.fill("Cajera");
  await perderLaRespuesta(page, "POST", AVISOS);
  await guardar.click();
  await expect(sinRespuesta).toBeVisible();
  await puesto.fill("Cajera de la tarde");
  await guardar.click();
  await expect(guardado).toBeVisible();
  await expect(deOtro).toHaveCount(0);
  expect((await puestos(page)).sort()).toEqual(["Cajera de la tarde", "Lo que puso la encargada"]);
});

test("RF-TAL-04: si se pierde la respuesta al publicar o cerrar, tocar otra vez repite el mismo pedido", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await entrarComo(page, PERSONAS.duenaPublicaSinRespuesta);
  await abrirNegocio(page, "Bodega sin Respuesta S.A.C.");
  const envios = anotarEnvios(page);

  await page.goto("/avisos/nuevo");
  await campo(page, "talento.editor.puesto").fill("Repartidor");
  await completarLaOpcion(page);
  await perderLaRespuesta(page, "POST", PUBLICAR);
  await boton(page, "talento.editor.publicar").click();
  await expect(page.getByText(texto("talento.editor.sin_red_al_publicar"))).toBeVisible();
  await boton(page, "talento.editor.publicar").click();
  await expect(page).toHaveURL(/\/avisos$/);
  await expect(page.getByRole("link", { name: "Repartidor" })).toBeVisible();

  const publicaciones = envios.filter((e) => e.ruta.endsWith("/publicar"));
  expect(publicaciones).toHaveLength(2);
  // El mismo pedido: el servidor no lo hace dos veces. Y publica desde el borrador que se
  // acaba de guardar: si otra pestaña ya publicó el aviso, no lo renueva.
  expect(publicaciones[1]?.cuerpo).toEqual(publicaciones[0]?.cuerpo);
  expect(publicaciones[0]?.cuerpo.desde).toBe("borrador");

  // Cerrar: la primera vez el pedido no sale, la segunda lleva el mismo op_id.
  await page.route(UN_AVISO, async (r) => {
    if (r.request().method() !== "GET") return r.fallback();
    const respuesta = await r.fetch();
    await r.fulfill({
      response: respuesta,
      json: { ...(await respuesta.json()), situacion: "publicado" },
    });
  });
  let cortado = false;
  await page.route(/\/cerrar$/, async (r) => {
    if (!cortado) {
      cortado = true;
      return r.abort();
    }
    await r.fulfill({ json: { id: crypto.randomUUID(), situacion: "cerrado" } });
  });
  await page.getByRole("link", { name: "Repartidor" }).click();
  await boton(page, "talento.editor.cerrar").click();
  await expect(page.getByText(texto("identidad.errores.sin_red"))).toBeVisible();
  await boton(page, "talento.editor.cerrar").click();
  await expect.poll(() => envios.filter((e) => e.ruta.endsWith("/cerrar")).length).toBe(2);
  const cierres = envios.filter((e) => e.ruta.endsWith("/cerrar"));
  expect(cierres[1]?.cuerpo).toEqual(cierres[0]?.cuerpo);
});

const enlace = (page: Page, nombre: string) => page.getByRole("link", { name: nombre });
const volver = (page: Page) => enlace(page, texto("talento.editor.volver")).click();
const otroAviso = (page: Page) => enlace(page, texto("talento.avisos.nuevo")).click();

test("RF-TAL-03: lo escrito en el editor sigue ahí al volver, hasta que se guarda (EX-12)", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await entrarComo(page, PERSONAS.duenaBorrador);
  await abrirNegocio(page, "Restaurante del Borrador S.A.C.");
  const puesto = campo(page, "talento.editor.puesto");
  const tareas = campo(page, "talento.editor.tareas");
  const sueldos = campo(page, "talento.editor.sueldo");

  await page.goto("/avisos/nuevo");
  await puesto.fill("Mozo");
  await tareas.fill("Servir las mesas");
  await completarLaOpcion(page);
  await boton(page, "talento.editor.agregar_opcion").click();
  await sueldos.nth(1).fill("1300");

  // Mira sus avisos y vuelve: nada se perdió.
  await volver(page);
  await otroAviso(page);
  await expect(puesto).toHaveValue("Mozo");
  await expect(tareas).toHaveValue("Servir las mesas");
  await expect(sueldos).toHaveCount(2);
  await expect(sueldos.nth(0)).toHaveValue("5.98");
  await expect(sueldos.nth(1)).toHaveValue("1300");

  // Guardado, el formulario de un aviso nuevo vuelve a estar limpio.
  await boton(page, "talento.editor.guardar").click();
  await expect(page.getByText(texto("talento.editor.guardado"))).toBeVisible();
  await volver(page);
  await otroAviso(page);
  await expect(puesto).toHaveValue("");

  // Un aviso ya guardado también conserva el cambio sin guardar.
  await volver(page);
  await enlace(page, "Mozo").click();
  await puesto.fill("Mozo de salón");
  await volver(page);
  await enlace(page, "Mozo").click();
  await expect(puesto).toHaveValue("Mozo de salón");

  // Si otra persona lo guardó mientras tanto, se muestra lo suyo, no lo viejo.
  await guardarDesdeOtroLado(page, "Azafata");
  await volver(page);
  await enlace(page, "Azafata").click();
  await expect(puesto).toHaveValue("Azafata");
});

// Su puesto no se repite en otra prueba: la lista pública del inicio, que revisa
// recorrido.e2e.ts, nombra cada tarjeta por su puesto.
test("RF-TAL-18: con más de un local, la lista y el aviso publicado dicen de cuál es, y si pide experiencia", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await entrarComo(page, PERSONAS.duenaDosLocales);
  await abrirNegocio(page, "Cafetería de los Dos Locales S.A.C.");

  // El segundo local se suma a la respuesta: cómo se suma lo prueba integrantes.e2e.ts.
  let primero = "";
  await page.route(/\/api\/negocio$/, async (r) => {
    const respuesta = await r.fetch();
    const negocio = (await respuesta.json()) as { locales: { id: string; nombre: string }[] };
    primero = negocio.locales[0]?.nombre ?? "";
    await r.fulfill({
      response: respuesta,
      json: {
        ...negocio,
        locales: [
          ...negocio.locales,
          { ...negocio.locales[0], id: crypto.randomUUID(), nombre: "Otro" },
        ],
      },
    });
  });

  await page.goto("/avisos/nuevo");
  await campo(page, "talento.editor.puesto").fill("Cajera del turno noche");
  await campo(page, "talento.editor.experiencia").selectOption("si");
  await completarLaOpcion(page);
  await boton(page, "talento.editor.publicar").click();
  await expect(page).toHaveURL(/\/avisos$/);

  const fila = page.getByRole("row").filter({ has: enlace(page, "Cajera del turno noche") });
  await expect(fila.getByText(primero, { exact: true })).toBeVisible();
  await enlace(page, "Cajera del turno noche").click();
  await expect(page.getByRole("definition").filter({ hasText: primero })).toBeVisible();
  await expect(
    page.getByRole("definition").filter({ hasText: texto("talento.editor.experiencia_si") }),
  ).toBeVisible();
});

test("RF-TAL-03: las tareas se escriben una por línea: Enter no publica, y el aviso guardado respeta las líneas", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await entrarComo(page, PERSONAS.duenaTareas);
  await abrirNegocio(page, "Ferretería de las Tareas S.A.C.");
  const envios = anotarEnvios(page);
  const tareas = campo(page, "talento.editor.tareas");

  await page.goto("/avisos/nuevo");
  await campo(page, "talento.editor.puesto").fill("Vendedor");
  await completarLaOpcion(page);
  await tareas.fill("Atender el mostrador");
  await tareas.press("Enter");
  await tareas.pressSequentially("Ordenar el almacén");
  await expect(tareas).toHaveValue("Atender el mostrador\nOrdenar el almacén");
  expect(envios).toEqual([]);

  await boton(page, "talento.editor.publicar").click();
  await expect(page).toHaveURL(/\/avisos$/);
  await enlace(page, "Vendedor").click();
  const dicho = page.getByRole("definition").filter({ hasText: "Atender el mostrador" });
  // Lo que se ve, con sus líneas: no todo seguido.
  // biome-ignore lint/performance/useDomNodeTextContent: textContent trae el salto aunque no se vea
  await expect.poll(() => dicho.innerText()).toBe("Atender el mostrador\nOrdenar el almacén");
});

test("RF-TAL-04: si «Publicar otra vez» pide cambiar el aviso, se dice que hay que cerrarlo primero", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await entrarComo(page, PERSONAS.duenaOtraVez);
  await abrirNegocio(page, "Lavandería de Otra Vez S.A.C.");
  await page.goto("/avisos/nuevo");
  await campo(page, "talento.editor.puesto").fill("Planchadora");
  await boton(page, "talento.editor.guardar").click();
  await expect(page.getByText(texto("talento.editor.guardado"))).toBeVisible();
  await volver(page);

  // Un pausado que ya venció vuelve a revisar el tope y el mínimo. Aquí se responde lo que
  // diría el servidor: lo que revisa la base tiene sus propias pruebas.
  let fallo = { clave: "talento.errores.bajo_el_minimo", detalle: ["1"] };
  await page.route(UN_AVISO, async (r) => {
    if (r.request().method() !== "GET") return r.fallback();
    const respuesta = await r.fetch();
    await r.fulfill({
      response: respuesta,
      json: { ...(await respuesta.json()), situacion: "pausado" },
    });
  });
  await page.route(PUBLICAR, (r) => r.fulfill({ status: 422, json: fallo }));
  await enlace(page, "Planchadora").click();
  const otraVez = boton(page, "talento.editor.publicar_otra_vez");
  await otraVez.click();
  await expect(page.getByRole("alert")).toHaveText(texto("talento.editor.otra_vez.bajo_el_minimo"));
  fallo = { clave: "talento.errores.demasiadas_opciones", detalle: ["2"] };
  await otraVez.click();
  await expect(page.getByRole("alert")).toHaveText(
    texto("talento.editor.otra_vez.demasiadas_opciones", { tope: "2" }),
  );
  fallo = { clave: "talento.errores.opcion_incompleta", detalle: ["1:sueldo"] };
  await otraVez.click();
  await expect(page.getByRole("alert")).toHaveText(
    texto("talento.editor.otra_vez.opcion_incompleta"),
  );
});
