// El editor de avisos cuando algo se corta, en Chromium a 375 px (RF-TAL-03 y
// 04). Si la respuesta de guardar, publicar o cerrar se pierde, el pedido llegó
// igual: tocar otra vez no lo hace dos veces ni dice que otra persona cambió el
// aviso.
import { rucDePrueba } from "@coddvisor/pais-pe";
import { texto } from "@coddvisor/textos/pruebas";
import { expect, type Page, test } from "@playwright/test";
import { entrarComo, perfilDe } from "./escenario.ts";
import { PERSONAS } from "./personas.ts";
import { alPago, aRevisar, campo, elegirOficio } from "./publicar-ayudas.ts";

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

const boton = (page: Page, clave: string) => page.getByRole("button", { name: texto(clave) });

/** Pasa del puesto al pago y completa una opción que se puede publicar. */
async function completarLaOpcion(page: Page) {
  await alPago(page);
  await campo(page, "talento.editor.sueldo").fill("5.98");
  await page.getByRole("radio", { name: texto("talento.unidades.hora") }).check();
  await campo(page, "talento.editor.horas").fill("40");
  await campo(page, "talento.editor.dias").fill("5");
}

/**
 * El próximo pedido con este método y ruta llega al servidor, pero su respuesta no vuelve:
 * se corta, o en su lugar llega la página de error de un intermediario con ese estado.
 * `mientras` es lo que la persona hace antes de saber que se perdió.
 */
async function perderLaRespuesta(
  page: Page,
  metodo: string,
  ruta: RegExp,
  { estado, mientras }: { estado?: number; mientras?: () => Promise<void> } = {},
) {
  let perdida = false;
  await page.route(ruta, async (r) => {
    if (perdida || r.request().method() !== metodo) return r.fallback();
    perdida = true;
    await r.fetch();
    await mientras?.();
    if (estado) await r.fulfill({ status: estado, contentType: "text/html", body: "<html>" });
    else await r.abort();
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
  await entrarComo(page, perfilDe(PERSONAS.duenaReintentos));
  await abrirNegocio(page, "Panadería de los Reintentos S.A.C.");
  const guardar = boton(page, "talento.editor.guardar");
  const sinRespuesta = page.getByText(texto("talento.editor.sin_red"));
  const guardado = page.getByText(texto("talento.editor.guardado"));
  const deOtro = page.getByText(texto("talento.errores.aviso_cambio"));
  const puesto = campo(page, "talento.editor.puesto");

  // 1. Aviso nuevo: llega, pero la respuesta no. El mismo pedido, otra vez.
  await page.goto("/avisos/nuevo");
  await elegirOficio(page);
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
  await page.reload();
  await expect(puesto).toHaveValue("Lo que puso la encargada");
  // Lo mismo repetido tal cual: el envío sí había llegado, pero después guardó otra
  // persona. No se dice que quedó guardado.
  await puesto.fill("Panadero de tarde");
  await perderLaRespuesta(page, "PUT", UN_AVISO);
  await guardar.click();
  await expect(sinRespuesta).toBeVisible();
  await guardarDesdeOtroLado(page, "Lo que puso la encargada");
  await guardar.click();
  await expect(deOtro).toBeVisible();
  await expect(guardado).toHaveCount(0);
  await page.reload();

  // 5. Lo mismo en un aviso nuevo: queda uno solo, con lo último.
  await page.goto("/avisos/nuevo");
  await elegirOficio(page);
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
  await entrarComo(page, perfilDe(PERSONAS.duenaPublicaSinRespuesta));
  await abrirNegocio(page, "Bodega sin Respuesta S.A.C.");
  const envios = anotarEnvios(page);

  await page.goto("/avisos/nuevo");
  await elegirOficio(page);
  await campo(page, "talento.editor.puesto").fill("Repartidor");
  await completarLaOpcion(page);
  await aRevisar(page);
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
  let situacion = "publicado";
  await page.route(UN_AVISO, async (r) => {
    if (r.request().method() !== "GET") return r.fallback();
    const respuesta = await r.fetch();
    await r.fulfill({ response: respuesta, json: { ...(await respuesta.json()), situacion } });
  });
  let cortado = false;
  let respuesta = { situacion: "cerrado", avisadas: 0, yaEstaba: false };
  await page.route(/\/cerrar$/, async (r) => {
    if (!cortado) {
      cortado = true;
      return r.abort();
    }
    await r.fulfill({ json: { id: crypto.randomUUID(), ...respuesta } });
  });
  await page.getByRole("link", { name: "Repartidor" }).click();
  await boton(page, "talento.editor.cerrar").click();
  await expect(page.getByText(texto("talento.editor.sin_red_al_cerrar"))).toBeVisible();
  await boton(page, "talento.editor.cerrar").click();
  await expect.poll(() => envios.filter((e) => e.ruta.endsWith("/cerrar")).length).toBe(2);
  const cierres = envios.filter((e) => e.ruta.endsWith("/cerrar"));
  expect(cierres[1]?.cuerpo).toEqual(cierres[0]?.cuerpo);
  // Sin el diálogo que pregunta por qué, cerrar no despide a quien espera (RF-TAL-23).
  expect(cierres[0]?.cuerpo).toMatchObject({ motivo: "corregir", desde: "publicado" });

  // El RUC lo pausó mientras lo veía: el servidor no lo cerró, y la pantalla lo dice (RF-TAL-23), también
  // cuando la página ya lo muestra pausado.
  await expect(page.getByText(texto("talento.editor.no_se_cerro"))).toHaveCount(0);
  // El toque de antes ya terminó de leer el aviso: lo pausado llega con el que sigue.
  await expect(boton(page, "talento.editor.cerrar")).toBeEnabled();
  situacion = "pausado";
  respuesta = { situacion, avisadas: 0, yaEstaba: true };
  await boton(page, "talento.editor.cerrar").click();
  await expect(page.getByText(texto("talento.avisos.pausado_texto"))).toBeVisible();
  await expect(page.getByText(texto("talento.editor.no_se_cerro"))).toBeVisible();
  // Se dice una vez: al volver a abrirlo ya no está.
  await page.getByRole("link", { name: texto("talento.editor.volver") }).click();
  await page.getByRole("link", { name: "Repartidor" }).click();
  await expect(page.getByText(texto("talento.avisos.pausado_texto"))).toBeVisible();
  await expect(page.getByText(texto("talento.editor.no_se_cerro"))).toHaveCount(0);

  // La encargada lo cerró y lo volvió a guardar mientras lo veía: ya es un borrador, sin nada que
  // cerrar. No se le pide que toque otra vez un botón que ya no está.
  await expect(boton(page, "talento.editor.cerrar")).toBeEnabled();
  situacion = "borrador";
  respuesta = { situacion, avisadas: 0, yaEstaba: true };
  await boton(page, "talento.editor.cerrar").click();
  await expect(boton(page, "talento.editor.guardar")).toBeVisible();
  await expect(boton(page, "talento.editor.cerrar")).toHaveCount(0);
  await expect(page.getByText(texto("talento.editor.no_se_cerro"))).toHaveCount(0);
});

const enlace = (page: Page, nombre: string) => page.getByRole("link", { name: nombre });
const volver = (page: Page) => enlace(page, texto("talento.editor.volver")).click();
const otroAviso = (page: Page) => enlace(page, texto("talento.avisos.nuevo")).click();

test("RF-TAL-03: lo escrito en el editor sigue ahí al volver, hasta que se guarda (EX-12)", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await entrarComo(page, perfilDe(PERSONAS.duenaBorrador));
  await abrirNegocio(page, "Restaurante del Borrador S.A.C.");
  const puesto = campo(page, "talento.editor.puesto");
  const tareas = campo(page, "talento.editor.tareas");
  const sueldos = campo(page, "talento.editor.sueldo");

  await page.goto("/avisos/nuevo");
  await elegirOficio(page);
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
  const sinGuardar = page.getByText(texto("talento.editor.sin_guardar"));
  await expect(sinGuardar).toHaveCount(0);
  await puesto.fill("Mozo de salón");
  await volver(page);
  await enlace(page, "Mozo").click();
  await expect(puesto).toHaveValue("Mozo de salón");
  // Se dice que eso no está guardado, y se puede dejar.
  await expect(sinGuardar).toBeVisible();
  await boton(page, "talento.editor.descartar").click();
  await expect(puesto).toHaveValue("Mozo");
  await expect(sinGuardar).toHaveCount(0);
  await volver(page);
  await enlace(page, "Mozo").click();
  await expect(puesto).toHaveValue("Mozo");
  await expect(sinGuardar).toHaveCount(0);
  await puesto.fill("Mozo de salón");
  await volver(page);
  await enlace(page, "Mozo").click();

  // Si otra persona lo guardó mientras tanto, se muestra lo suyo, no lo viejo.
  await guardarDesdeOtroLado(page, "Azafata");
  await volver(page);
  await enlace(page, "Azafata").click();
  await expect(puesto).toHaveValue("Azafata");
});

test("RF-TAL-03: un aviso nuevo que quedó sin respuesta no se pisa al volver a «Publicar un aviso»", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await entrarComo(page, perfilDe(PERSONAS.duenaVuelveAlNuevo));
  await abrirNegocio(page, "Almacén que Vuelve S.A.C.");
  const puesto = campo(page, "talento.editor.puesto");
  const tareas = campo(page, "talento.editor.tareas");
  const guardar = boton(page, "talento.editor.guardar");
  const sinRespuesta = page.getByText(texto("talento.editor.sin_red"));
  const guardado = page.getByText(texto("talento.editor.guardado"));
  const unAviso = /\/avisos\/[0-9a-f-]{36}/;

  // El pedido no salió: el aviso no existe y se sigue en el formulario nuevo.
  await page.goto("/avisos/nuevo");
  await elegirOficio(page);
  await puesto.fill("Almacenero");
  await page.route(AVISOS, (r) => (r.request().method() === "POST" ? r.abort() : r.fallback()), {
    times: 1,
  });
  await guardar.click();
  await expect(sinRespuesta).toBeVisible();
  await volver(page);
  await otroAviso(page);
  await expect(puesto).toHaveValue("Almacenero");
  await expect(page).toHaveURL(/\/avisos\/nuevo$/);

  // Llegó y la respuesta se perdió: al volver se abre ese aviso, con lo escrito después.
  await perderLaRespuesta(page, "POST", AVISOS);
  await guardar.click();
  await expect(sinRespuesta).toBeVisible();
  await tareas.fill("Contar las cajas");
  await volver(page);
  await otroAviso(page);
  await expect(page).toHaveURL(unAviso);
  await expect(puesto).toHaveValue("Almacenero");
  await expect(tareas).toHaveValue("Contar las cajas");

  // Y «Publicar un aviso» empieza en blanco: crea otro, no pisa el anterior.
  await volver(page);
  await otroAviso(page);
  await expect(puesto).toHaveValue("");
  await puesto.fill("Estibador");
  await elegirOficio(page);
  await guardar.click();
  await expect(guardado).toBeVisible();
  expect((await puestos(page)).sort()).toEqual(["Almacenero", "Estibador"]);
});

test("RF-TAL-03: lo escrito después de un guardado sin respuesta sigue ahí al volver (EX-12)", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await entrarComo(page, perfilDe(PERSONAS.duenaSigueEscribiendo));
  await abrirNegocio(page, "Reparto que Sigue S.A.C.");
  const puesto = campo(page, "talento.editor.puesto");
  const tareas = campo(page, "talento.editor.tareas");
  const guardar = boton(page, "talento.editor.guardar");
  const sinRespuesta = page.getByText(texto("talento.editor.sin_red"));
  const guardado = page.getByText(texto("talento.editor.guardado"));
  const deOtro = page.getByText(texto("talento.errores.aviso_cambio"));

  await page.goto("/avisos/nuevo");
  await elegirOficio(page);
  await puesto.fill("Conductor");
  await guardar.click();
  await expect(guardado).toBeVisible();

  // En el teléfono se cambia de aplicación y se vuelve. Al volver, la web solo relee la
  // página si cambió la cuenta o el negocio elegido, o si faltaban los permisos
  // (al-volver.ts). Si la relee, es con el editor abierto, y tocar otra vez sigue sin
  // acusar a nadie. Aquí la primera lectura de la cuenta dice otro negocio para forzarlo.
  await puesto.fill("Conductor de reparto");
  await perderLaRespuesta(page, "PUT", UN_AVISO);
  await guardar.click();
  await expect(sinRespuesta).toBeVisible();
  await page.route(
    (u) => u.pathname === "/api/cuenta",
    async (r) => {
      const real = await r.fetch();
      const cuenta = (await real.json()) as Record<string, unknown>;
      await r.fulfill({
        response: real,
        json: { ...cuenta, negocioActivo: crypto.randomUUID() },
      });
    },
    { times: 1 },
  );
  const releido = page.waitForResponse(
    (r) => r.request().method() === "GET" && UN_AVISO.test(r.url()),
  );
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await releido;
  // Lo que la relectura haga después de leer, ya lo hizo.
  await page.waitForTimeout(1_000);
  await guardar.click();
  await expect(guardado).toBeVisible();
  await expect(deOtro).toHaveCount(0);

  // Un aviso ya guardado: el cambio llega, la respuesta no, y se sigue escribiendo.
  await puesto.fill("Chofer");
  await perderLaRespuesta(page, "PUT", UN_AVISO);
  await guardar.click();
  await expect(sinRespuesta).toBeVisible();
  await tareas.fill("Repartir los pedidos");
  await volver(page);
  await enlace(page, "Chofer").click();
  await expect(tareas).toHaveValue("Repartir los pedidos");
  await guardar.click();
  await expect(guardado).toBeVisible();
  await expect(deOtro).toHaveCount(0);

  // En un aviso nuevo se pierde el alta y, al corregirlo, también el cambio.
  await volver(page);
  await otroAviso(page);
  await puesto.fill("Cargador");
  await elegirOficio(page);
  await perderLaRespuesta(page, "POST", AVISOS);
  await guardar.click();
  await expect(sinRespuesta).toBeVisible();
  await puesto.fill("Cargador de noche");
  // Sigue escribiendo mientras el cambio va en camino, y ya no toca nada más.
  await perderLaRespuesta(page, "PUT", UN_AVISO, {
    mientras: () => tareas.fill("Cargar el camión"),
  });
  await guardar.click();
  await expect(sinRespuesta).toBeVisible();
  await volver(page);
  await enlace(page, "Cargador de noche").click();
  await expect(tareas).toHaveValue("Cargar el camión");
  await guardar.click();
  await expect(guardado).toBeVisible();
  await expect(deOtro).toHaveCount(0);
});

test("RF-TAL-03: un 502 o un 504 del camino no es un no: repetir no acusa a otra persona", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await entrarComo(page, perfilDe(PERSONAS.duenaIntermediario));
  await abrirNegocio(page, "Vivero del Camino S.A.C.");
  const puesto = campo(page, "talento.editor.puesto");
  const guardar = boton(page, "talento.editor.guardar");
  const sinRespuesta = page.getByText(texto("talento.editor.sin_red"));
  const guardado = page.getByText(texto("talento.editor.guardado"));
  const deOtro = page.getByText(texto("talento.errores.aviso_cambio"));

  await page.goto("/avisos/nuevo");
  await elegirOficio(page);
  await puesto.fill("Jardinero");
  await perderLaRespuesta(page, "POST", AVISOS, { estado: 504 });
  await guardar.click();
  await expect(sinRespuesta).toBeVisible();
  await guardar.click();
  await expect(guardado).toBeVisible();
  await expect(deOtro).toHaveCount(0);

  // También cuando lo que responde el 502 es el reintento del envío anterior.
  await puesto.fill("Jardinero mayor");
  await perderLaRespuesta(page, "PUT", UN_AVISO, { estado: 504 });
  await guardar.click();
  await expect(sinRespuesta).toBeVisible();
  await puesto.fill("Jardinero jefe");
  await perderLaRespuesta(page, "PUT", UN_AVISO, { estado: 502 });
  await guardar.click();
  await expect(sinRespuesta).toBeVisible();
  await guardar.click();
  await expect(guardado).toBeVisible();
  await expect(deOtro).toHaveCount(0);
  expect(await puestos(page)).toEqual(["Jardinero jefe"]);
});

test("RF-TAL-03: al salir de la cuenta no queda lo escrito en el editor (EX-12)", async ({
  page,
}) => {
  test.setTimeout(180_000);
  const duena = perfilDe(PERSONAS.duenaSaleDelEditor);
  await entrarComo(page, duena);
  await abrirNegocio(page, "Librería que Sale S.A.C.");
  const puesto = campo(page, "talento.editor.puesto");
  await page.goto("/avisos/nuevo");
  await elegirOficio(page);
  await puesto.fill("Lo que dejó a medias");

  // Sale desde «Mi cuenta» sin recargar la página.
  await page.getByRole("button", { name: texto("talento.menu.su_cuenta") }).click();
  await page.getByRole("link", { name: texto("talento.menu.mi_cuenta") }).click();
  await page.getByRole("button", { name: texto("talento.cuenta.salir") }).click();
  await expect(page).not.toHaveURL(/\/cuenta$/);
  // Vuelve a entrar en otra pestaña y en esta regresa al editor, todavía sin recargar.
  await entrarComo(await page.context().newPage(), duena);
  await page.goBack();
  await expect(page).toHaveURL(/\/cuenta$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/avisos\/nuevo$/);
  await expect(puesto).toHaveValue("");
});

// Revisión adversaria de la 592: en un equipo compartido, otra persona entra en otra pestaña
// mientras el editor de la primera sigue abierto. Lo escrito por la primera no es suyo.
test("RF-TAL-03: si otra cuenta entra en otra pestaña, el editor abierto no le deja lo escrito por la primera (EX-12)", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await entrarComo(page, perfilDe(PERSONAS.duenaDejaElEditor));
  await abrirNegocio(page, "Taller que Deja el Editor S.A.C.");
  const puesto = campo(page, "talento.editor.puesto");
  await page.goto("/avisos/nuevo");
  await elegirOficio(page);
  await puesto.fill("Lo que dejó la primera");

  // Otra persona entra en otra pestaña del mismo navegador, con su propio negocio.
  const otra = await page.context().newPage();
  await entrarComo(otra, perfilDe(PERSONAS.duenoQueEntraDespues));
  await abrirNegocio(otra, "Taller del que Entra S.A.C.");
  await otra.close();

  // Vuelve a la primera pestaña: la página relee quién mira y su negocio.
  await page.bringToFront();
  const releido = page.waitForResponse((r) => new URL(r.url()).pathname === "/api/negocio");
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await releido;
  await expect(puesto).toHaveValue("");

  // Tampoco queda como algo «sin guardar» de la segunda cuenta.
  await volver(page);
  await otroAviso(page);
  await expect(puesto).toHaveValue("");
  await expect(page.getByText(texto("talento.editor.sin_guardar"))).toHaveCount(0);
});

// Revisión adversaria de la 592: con la red lenta, la persona sale del editor mientras el
// guardado va en camino y vuelve antes de que se sepa cómo terminó.
test("RF-TAL-03: salir y volver mientras el guardado va en camino no deja el aviso sin poder guardarse", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await entrarComo(page, perfilDe(PERSONAS.duenaRedLenta));
  await abrirNegocio(page, "Bodega de la Red Lenta S.A.C.");
  const puesto = campo(page, "talento.editor.puesto");
  const guardado = page.getByText(texto("talento.editor.guardado"));
  const deOtro = page.getByText(texto("talento.errores.aviso_cambio"));

  await page.goto("/avisos/nuevo");
  await elegirOficio(page);
  await puesto.fill("Bodeguero");
  // El alta llega al servidor recién cuando la persona ya volvió; su respuesta se pierde.
  let soltar!: () => void;
  const retenido = new Promise<void>((r) => {
    soltar = r;
  });
  let llego!: () => void;
  const servido = new Promise<void>((r) => {
    llego = r;
  });
  await page.route(
    AVISOS,
    async (r) => {
      if (r.request().method() !== "POST") return r.fallback();
      await retenido;
      await r.fetch();
      await r.abort();
      llego();
    },
    { times: 1 },
  );
  await boton(page, "talento.editor.guardar").click();
  await volver(page);
  const vuelve = page.waitForResponse((r) => new URL(r.url()).pathname === "/api/negocio/permisos");
  await otroAviso(page);
  // Ya volvió a «Publicar un aviso» cuando el alta llega.
  await vuelve;
  await page.waitForTimeout(500);
  soltar();
  await servido;

  // Lo escrito sigue, y guardarlo no acusa a otra persona ni crea otro aviso.
  await expect(puesto).toHaveValue("Bodeguero");
  await puesto.fill("Bodeguero de noche");
  await boton(page, "talento.editor.guardar").click();
  await expect(guardado).toBeVisible();
  await expect(deOtro).toHaveCount(0);
  expect(await puestos(page)).toEqual(["Bodeguero de noche"]);
});

// Su puesto no se repite en otra prueba: la lista pública del inicio, que revisa
// recorrido.e2e.ts, nombra cada tarjeta por su puesto.
test("RF-TAL-18: con más de un local, la lista y el aviso publicado dicen de cuál es, y si pide experiencia", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await entrarComo(page, perfilDe(PERSONAS.duenaDosLocales));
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
  await elegirOficio(page);
  await campo(page, "talento.editor.puesto").fill("Cajera del turno noche");
  await page.getByRole("radio", { name: texto("talento.editor.experiencia_si") }).check();
  await completarLaOpcion(page);
  await aRevisar(page);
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
  await entrarComo(page, perfilDe(PERSONAS.duenaTareas));
  await abrirNegocio(page, "Ferretería de las Tareas S.A.C.");
  const envios = anotarEnvios(page);
  const tareas = campo(page, "talento.editor.tareas");

  await page.goto("/avisos/nuevo");
  await elegirOficio(page);
  await campo(page, "talento.editor.puesto").fill("Vendedor");
  await tareas.fill("Atender el mostrador");
  await tareas.press("Enter");
  await tareas.pressSequentially("Ordenar el almacén");
  await expect(tareas).toHaveValue("Atender el mostrador\nOrdenar el almacén");
  expect(envios).toEqual([]);

  await completarLaOpcion(page);
  await aRevisar(page);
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
  await entrarComo(page, perfilDe(PERSONAS.duenaOtraVez));
  await abrirNegocio(page, "Lavandería de Otra Vez S.A.C.");
  await page.goto("/avisos/nuevo");
  await elegirOficio(page);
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
  let cortado = false;
  await page.route(PUBLICAR, async (r) => {
    if (cortado) return r.fulfill({ status: 422, json: fallo });
    cortado = true;
    await r.abort();
  });
  await enlace(page, "Planchadora").click();
  const otraVez = boton(page, "talento.editor.publicar_otra_vez");
  // Sin respuesta: se dice que no se sabe si se publicó.
  await otraVez.click();
  await expect(page.getByRole("alert")).toHaveText(texto("talento.editor.sin_red_al_publicar"));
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
