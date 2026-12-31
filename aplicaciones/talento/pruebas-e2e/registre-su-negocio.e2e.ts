// Registre su negocio como lo hace quien nunca lo hizo (R36, T12): en el teléfono, con el teclado abierto, dejando
// datos sin llenar y con un RUC que ya tiene negocio (RF-TAL-02). La vista previa sigue lo que escribe y dice lo
// mismo que dirá el aviso (RF-TAL-07). Lo escrito no se pierde cuando la conexión falla, y si se pierde la
// respuesta no afirma lo que no sabe. Lo que se llena baja en su propio archivo (RF-TAL-27): aquí se mira qué pasa
// cuando demora, no llega o ya no existe. Cómo se arma la pantalla lo mide cinco-pantallas.e2e.ts.
import type { MiNegocio } from "@coddvisor/identidad/contratos";
import { rucDePrueba } from "@coddvisor/pais-pe";
import { texto } from "@coddvisor/textos/pruebas";
import { expect, type Locator, type Page, type Route, test } from "@playwright/test";
import { api, entrarComo, perfilDe } from "./escenario.ts";
import { retenerLaLectura } from "./mientras-carga.ts";
import { PERSONAS } from "./personas.ts";
import { revisarConAxe } from "./revisar.ts";

/** Un teléfono con el teclado abierto: queda poco más de la mitad de la pantalla. */
const CON_TECLADO = { width: 375, height: 440 };
const NOMBRE = "Bodega de Prueba";

const campo = (page: Page, clave: string) =>
  page.getByRole("textbox", { name: texto(`talento.abrir.${clave}`), exact: true });
const enviar = (page: Page) =>
  page.getByRole("button", { name: texto("talento.abrir.enviar"), exact: true });
const vista = (page: Page) =>
  page.getByRole("complementary", { name: texto("talento.abrir.vista") });
const mensaje = (page: Page) => page.getByRole("alert");
/** El mensaje de que entró otra cuenta, con lo que lo anuncia y recibe el foco. */
const otraCuenta = (page: Page) =>
  page.getByRole("status").filter({ hasText: texto("talento.abrir.errores.otra_cuenta") });
const suNegocio = (page: Page) =>
  page.getByRole("region", { name: texto("talento.cuenta.su_negocio") });
const sinLlenar = (page: Page) =>
  page.getByText(texto("talento.abrir.errores.obligatorio"), { exact: true });

/** Lo que toda dueña escribe, salvo el nombre de su local, que ya viene puesto. */
async function llenar(page: Page, ruc: string, nombre: string) {
  await campo(page, "ruc").fill(ruc);
  await campo(page, "razon_social").fill(nombre);
  await campo(page, "direccion").fill("Calle de Prueba 123");
  await campo(page, "distrito").fill("Comas");
}

/** Que lo enfocado se vea entero: ni la cabecera ni la barra de abajo lo tapan. */
async function seVeLoEnfocado(page: Page, que: string) {
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const el = document.activeElement;
          const c = el?.getBoundingClientRect();
          if (!el || !c) return false;
          const x = c.left + c.width / 2;
          return [c.top + 2, c.bottom - 2].every((y) =>
            el.contains(document.elementFromPoint(x, y)),
          );
        }),
      { message: `${que}: se ve entero con el foco` },
    )
    .toBe(true);
}

test("RF-TAL-02, RF-TAL-07, EX-04, EX-18: en el teléfono y solo con el teclado, dice qué falta, lo desmarca al corregirlo y registra", async ({
  page,
}) => {
  await page.setViewportSize(CON_TECLADO);
  await entrarComo(page, perfilDe(PERSONAS.registroConTeclado));
  await page.goto("/abrir-negocio");
  await expect(vista(page)).toContainText(texto("talento.abrir.vista_nombre"));
  await expect(vista(page)).toContainText(texto("talento.abrir.vista_distrito"));

  // Lo envía vacío: el foco va al primero que falta, y cada uno lo dice.
  await campo(page, "distrito").press("Enter");
  await expect(campo(page, "ruc")).toBeFocused();
  await expect(sinLlenar(page)).toHaveCount(4);
  await expect(page.getByText(texto("talento.abrir.errores.faltan"))).toBeVisible();
  await revisarConAxe(page, "Registre su negocio, con lo que falta marcado");

  // Con el tabulador pasa por todos, en orden, y cada uno se desmarca al escribir.
  const datos = [
    ["ruc", rucDePrueba("personaNatural")],
    ["razon_social", NOMBRE],
    ["local_nombre", null],
    ["direccion", "Calle de Prueba 123"],
    ["distrito", "Comas"],
  ] as const;
  let faltan = 4;
  for (const [clave, valor] of datos) {
    await expect(campo(page, clave)).toBeFocused();
    await seVeLoEnfocado(page, clave);
    if (valor) {
      await page.keyboard.type(valor);
      faltan -= 1;
    }
    await expect(sinLlenar(page), clave).toHaveCount(faltan);
    await page.keyboard.press("Tab");
  }
  await expect(page.getByText(texto("talento.abrir.errores.faltan"))).toHaveCount(0);

  // El RUC de una persona: quien busca trabajo no verá el nombre. Con el de una empresa, sí.
  await expect(vista(page)).toContainText(texto("talento.publico.negocio_persona"));
  await expect(vista(page)).not.toContainText(NOMBRE);
  await expect(vista(page)).toContainText("Comas");
  await campo(page, "ruc").fill(rucDePrueba());
  await expect(vista(page)).toContainText(NOMBRE);

  await enviar(page).focus();
  await seVeLoEnfocado(page, "el botón");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/cuenta$/);
  await expect(suNegocio(page)).toContainText(NOMBRE);
});

test("RF-TAL-02: un RUC que ya tiene negocio no registra otro, lo dice y conserva lo escrito", async ({
  browser,
  page,
}) => {
  const ruc = rucDePrueba();
  async function registrar(p: Page, nombre: string, conRuc = ruc) {
    await p.goto("/abrir-negocio");
    await llenar(p, conRuc, nombre);
    await enviar(p).click();
  }
  const otra = await browser.newContext({ locale: "es-PE" });
  const primera = await otra.newPage();
  await entrarComo(primera, perfilDe(PERSONAS.registroPrimero));
  await registrar(primera, NOMBRE);
  await expect(primera).toHaveURL(/\/cuenta$/);
  await otra.close();

  await entrarComo(page, perfilDe(PERSONAS.registroRepetido));
  await registrar(page, "Otra Bodega de Prueba");
  await expect(mensaje(page)).toContainText(
    texto("identidad.errores.identificador_con_otro_negocio"),
  );
  await expect(page).toHaveURL(/\/abrir-negocio$/);
  await expect(campo(page, "ruc")).toHaveValue(ruc);
  await expect(vista(page)).toContainText("Otra Bodega de Prueba");
  // Al escribir otro RUC, el mensaje se va: no dice que el nuevo también está tomado.
  await campo(page, "ruc").fill(rucDePrueba());
  await expect(mensaje(page)).toHaveCount(0);
  // Y no quedó ningún negocio a medias en su cuenta.
  await page.goto("/cuenta");
  await expect(
    page.getByRole("region", { name: texto("talento.cuenta.sin_negocio_titulo") }),
  ).toBeVisible();

  // Con un negocio suyo, el RUC de otro sigue siendo de otro.
  await registrar(page, "Otra Bodega de Prueba", rucDePrueba());
  await expect(page).toHaveURL(/\/cuenta$/);
  await registrar(page, "Otra Bodega de Prueba");
  await expect(mensaje(page)).toHaveText(texto("identidad.errores.identificador_con_otro_negocio"));
  await expect(page).toHaveURL(/\/abrir-negocio$/);
});

/** Abre el registro desde Mi cuenta, vuelve, y dice con qué enlace se abre otra vez. */
async function abrirYVolver(page: Page) {
  const registrar = page.getByRole("link", { name: texto("talento.cuenta.abrir_negocio") });
  await registrar.click();
  await expect(campo(page, "ruc")).toBeVisible();
  await page.getByRole("link", { name: texto("talento.abrir.volver") }).click();
  await expect(registrar).toBeVisible();
  return registrar;
}

test("RF-TAL-02, RF-TAL-19: abierto por segunda vez, lo escrito sigue ahí aunque la conexión falle mientras lo llena", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.registroOtraVez));
  const registrar = await abrirYVolver(page);
  await registrar.click();
  await campo(page, "ruc").fill(rucDePrueba());

  // Desde aquí, lo que se vuelva a leer de su cuenta falla. Ir dos veces a la misma dirección, como con «Ir al
  // contenido», es lo que haría leerla otra vez.
  const leidas: string[] = [];
  await page.route("**/api/cuenta", (ruta) => {
    leidas.push(ruta.request().url());
    return ruta.abort();
  });
  for (const _vez of [1, 2]) {
    await page.getByRole("link", { name: texto("talento.marco.saltar") }).press("Enter");
    await expect(page).toHaveURL(/#contenido$/);
  }
  for (const [clave, valor] of [
    ["razon_social", NOMBRE],
    ["direccion", "Calle de Prueba 123"],
    ["distrito", "Comas"],
  ] as const)
    await campo(page, clave).fill(valor);
  await expect(vista(page)).toContainText(NOMBRE);
  expect(leidas).toEqual([]);

  // Y con la conexión de vuelta, lo registra.
  await page.unroute("**/api/cuenta");
  await enviar(page).click();
  await expect(page).toHaveURL(/\/cuenta$/);
  await expect(suNegocio(page)).toContainText(NOMBRE);
});

test("RF-TAL-02, RF-TAL-19: si la sesión venció, abierto por segunda vez pide entrar antes de que escriba", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.registroSesionVencida));
  const registrar = await abrirYVolver(page);
  await page.context().clearCookies();
  await registrar.click();
  await expect(page).toHaveURL(/\/entrar$/);
});

test("RF-TAL-02: si la respuesta se pierde, no afirma que no se registró, y si ya se guardó la lleva a verlo en su cuenta", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.registroSinRespuesta));
  await page.goto("/abrir-negocio");
  await llenar(page, rucDePrueba(), NOMBRE);

  // El pedido llega y su respuesta no, dos veces.
  const intentos: string[] = [];
  await page.route("**/api/negocios", async (ruta) => {
    intentos.push((ruta.request().postDataJSON() as { opId: string }).opId);
    if (intentos.length > 2) return ruta.fallback();
    await ruta.fetch();
    await ruta.abort();
  });
  for (const cuantos of [1, 2]) {
    await enviar(page).click();
    await expect.poll(() => intentos.length).toBe(cuantos);
    await expect(mensaje(page)).toHaveText(texto("talento.abrir.errores.sin_red"));
  }
  expect(texto("talento.abrir.errores.sin_red")).toContain("no sabemos si su negocio se registró");
  // Lo mismo, otra vez, es el mismo intento: el servidor no abre otro negocio.
  expect(intentos[1]).toBe(intentos[0]);

  // Con el nombre cambiado es otro intento. Ese RUC ya tiene un negocio, y es el suyo: no le pide una invitación
  // para entrar en él, la lleva a su cuenta, que dice lo que quedó guardado.
  await campo(page, "razon_social").fill("Bodega con Otro Nombre");
  await expect(mensaje(page)).toHaveCount(0);
  await enviar(page).click();
  await expect(page).toHaveURL(/\/cuenta$/);
  expect(intentos[2]).not.toBe(intentos[0]);
  await expect(suNegocio(page)).toContainText(NOMBRE);
  await expect(suNegocio(page)).not.toContainText("Bodega con Otro Nombre");
});

test("RF-TAL-02, RNF-DIS-03: si la base se demora con el negocio ya guardado, tocar otra vez termina el registro y no dice que su RUC es de otro", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.registroConDemora));
  await page.goto("/abrir-negocio");
  // Como lo pega un teléfono: el servidor lo guarda sin los espacios.
  await llenar(page, rucDePrueba().replace(/(\d{2})(\d{8})/, "$1 $2-"), NOMBRE);

  // Guardado, y lo que sigue se corta: el servidor responde que lo intente otra vez (alFallar, base-lenta.test.ts).
  const clave = "identidad.errores.intente_de_nuevo";
  await page.route(
    "**/api/negocios",
    async (ruta) => {
      expect((await ruta.fetch()).status()).toBe(201);
      await ruta.fulfill({
        status: 503,
        contentType: "application/problem+json",
        body: JSON.stringify({ type: "about:blank", title: clave, status: 503, clave }),
      });
    },
    { times: 1 },
  );
  await enviar(page).click();
  await expect(mensaje(page)).toHaveText(texto(clave));

  // Si no se puede preguntar de quién es ese RUC, dice eso: no afirma que es de otro.
  await page.route("**/api/negocio", (ruta) => ruta.abort());
  await enviar(page).click();
  await expect(mensaje(page)).toHaveText(texto("talento.abrir.errores.sin_red"));
  await page.unroute("**/api/negocio");

  await enviar(page).click();
  await expect(page).toHaveURL(/\/cuenta$/);
  await expect(suNegocio(page)).toContainText(NOMBRE);
});

test("RF-TAL-02: con un negocio ya registrado, registrar otro deja la pestaña en el nuevo, también si la respuesta se pierde", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.registroDelSegundo));
  await page.goto("/abrir-negocio");
  await llenar(page, rucDePrueba(), "La Primera");
  await enviar(page).click();
  await expect(suNegocio(page)).toContainText("La Primera");
  const { datos: primera } = await api<MiNegocio>(page, "/api/negocio");
  const PUESTO = "Puesto de la Primera";
  const borrador = await api(page, "/api/talento/avisos", "POST", {
    id: crypto.randomUUID(),
    opId: crypto.randomUUID(),
    establecimientoId: primera.locales[0]?.id,
    oficio: "caja",
    puesto: PUESTO,
    tareas: "Cobrar y cuadrar la caja.",
    pideExperiencia: false,
    opciones: [
      { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
    ],
  });
  expect(borrador.estado, JSON.stringify(borrador.datos)).toBe(201);
  // La pestaña del menú: el botón de Mi cuenta lleva a Inicio (RF-TAL-58).
  const aMisAvisos = page
    .getByRole("navigation")
    .getByRole("link", { name: texto("talento.avisos.titulo") });
  await aMisAvisos.click();
  await expect(page.getByRole("link", { name: PUESTO })).toBeVisible();

  // Vuelve atrás hasta el registro y registra el segundo, sin recargar la página.
  await page.goBack();
  await expect(suNegocio(page)).toBeVisible();
  await page.goBack();
  const ruc = rucDePrueba();
  await llenar(page, ruc, "La Segunda");
  await enviar(page).click();
  await expect(suNegocio(page)).toContainText("La Segunda");
  // Es ese negocio, con su RUC, y no otro que se llame igual.
  const { datos: segunda } = await api<MiNegocio>(page, "/api/negocio");
  expect(segunda.empresa.identificadorTributario).toBe(ruc);
  // Mientras se leen los avisos del nuevo, no se ven los del otro.
  const avisos = await retenerLaLectura(page, /\/api\/talento\/avisos(\?|$)/);
  await aMisAvisos.click();
  await avisos.llego;
  await expect(page.getByText(texto("talento.cargando"))).toBeVisible();
  await expect(page.getByRole("link", { name: PUESTO })).toHaveCount(0);
  avisos.soltar();
  await expect(page.getByText(texto("talento.avisos.vacio_titulo"))).toBeVisible();

  // El tercero se guarda, su respuesta se pierde, y lo repite con el nombre cambiado: lo reconoce como suyo.
  await page.goto("/abrir-negocio");
  await llenar(page, rucDePrueba(), "La Tercera");
  await page.route(
    "**/api/negocios",
    async (ruta) => {
      await ruta.fetch();
      await ruta.abort();
    },
    { times: 1 },
  );
  await enviar(page).click();
  await expect(mensaje(page)).toHaveText(texto("talento.abrir.errores.sin_red"));
  await campo(page, "razon_social").fill("La Tercera con Otro Nombre");
  await enviar(page).click();
  await expect(page).toHaveURL(/\/cuenta$/);
  await expect(suNegocio(page)).toContainText("La Tercera");
});

/** Vuelve a la pestaña, como quien salió a ver su señal o a otra pestaña. */
const volverALaPestana = (page: Page) =>
  page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));

/** El siguiente registro se guarda y su respuesta no llega: por la red, o por la base que se cortó después. */
const seGuardaYNoResponde = (page: Page, comoTermina: (ruta: Route) => Promise<void>) =>
  page.route(
    "**/api/negocios",
    async (ruta) => {
      expect((await ruta.fetch()).status()).toBe(201);
      await comoTermina(ruta);
    },
    { times: 1 },
  );

test("RF-TAL-02, EX-12: si la respuesta se pierde y sale a ver su señal, al volver pasa a su cuenta con lo guardado; si no se guardó, lo escrito sigue ahí", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.registroAlVolver));
  const clave = "identidad.errores.intente_de_nuevo";
  const seCorto = {
    status: 503,
    contentType: "application/problem+json",
    body: JSON.stringify({ type: "about:blank", title: clave, status: 503, clave }),
  };
  const casos = [
    {
      nombre: "La Primera",
      dice: "talento.abrir.errores.sin_red",
      termina: (r: Route) => r.abort(),
    },
    { nombre: "La Segunda", dice: clave, termina: (r: Route) => r.fulfill(seCorto) },
  ];
  for (const { nombre, dice, termina } of casos) {
    await page.goto("/abrir-negocio");
    await llenar(page, rucDePrueba(), nombre);
    await seGuardaYNoResponde(page, termina);
    await enviar(page).click();
    await expect(mensaje(page)).toHaveText(texto(dice));

    // Vuelve y sigue sin señal: nada cambia.
    await page.context().setOffline(true);
    const pregunta = page.waitForEvent("requestfailed", (p) => p.url().endsWith("/api/cuenta"));
    await volverALaPestana(page);
    await pregunta;
    await expect(campo(page, "distrito")).toHaveValue("Comas");
    await expect(mensaje(page)).toHaveText(texto(dice));

    // Con señal, su sesión ya está en ese negocio: lo ve en su cuenta, sin tocar otra vez.
    await page.context().setOffline(false);
    await volverALaPestana(page);
    await expect(page).toHaveURL(/\/cuenta$/);
    await expect(suNegocio(page)).toContainText(nombre);
  }

  // Este no llegó a guardarse, y en otra pestaña eligió otro negocio suyo: su sesión cambió, y no es el que registra.
  await page.goto("/abrir-negocio");
  const ruc = rucDePrueba();
  await llenar(page, ruc, "La Tercera");
  await page.route("**/api/negocios", (ruta) => ruta.abort(), { times: 1 });
  await enviar(page).click();
  await expect(mensaje(page)).toHaveText(texto("talento.abrir.errores.sin_red"));
  const { datos: suyos } = await api<{ negocios: { id: string; nombre: string }[] }>(
    page,
    "/api/negocios",
  );
  const negocioId = suyos.negocios.find((n) => n.nombre === "La Primera")?.id;
  expect((await api(page, "/api/sesion/negocio", "POST", { negocioId })).estado).toBe(200);
  const cualEs = page.waitForResponse((r) => r.url().endsWith("/api/negocio"));
  await volverALaPestana(page);
  await cualEs;
  await expect(campo(page, "ruc")).toHaveValue(ruc);
  await expect(vista(page)).toContainText("La Tercera");
  await expect(mensaje(page)).toHaveText(texto("talento.abrir.errores.sin_red"));
  await expect(page).toHaveURL(/\/abrir-negocio$/);
});

test("RF-TAL-02, EX-12: con otro RUC en camino, volver a la pestaña no la lleva al negocio anterior ni le esconde que este no se registró", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.registroConOtroRuc));
  await page.goto("/abrir-negocio");
  await llenar(page, rucDePrueba(), "La Primera");
  await seGuardaYNoResponde(page, (ruta) => ruta.abort());
  await enviar(page).click();
  await expect(mensaje(page)).toHaveText(texto("talento.abrir.errores.sin_red"));

  // Corrige el RUC y toca otra vez. Este envío se queda en camino.
  const ruc = rucDePrueba();
  await llenar(page, ruc, "La Segunda");
  let cortar = () => {};
  const seCorta = new Promise<void>((listo) => {
    cortar = listo;
  });
  await page.route(
    "**/api/negocios",
    async (ruta) => {
      await seCorta;
      await ruta.abort();
    },
    { times: 1 },
  );
  const enCamino = page.waitForRequest(
    (p) => p.method() === "POST" && p.url().endsWith("/api/negocios"),
  );
  await enviar(page).click();
  await enCamino;

  // Vuelve, y su sesión ya está en el primero. Se le da tiempo a que la pantalla cambie, si va a cambiar.
  const quienMira = page.waitForResponse((r) => r.url().endsWith("/api/cuenta"));
  await volverALaPestana(page);
  await quienMira;
  await page.waitForURL(/\/cuenta$/, { timeout: 1500 }).catch(() => {});
  cortar();
  await expect(mensaje(page)).toHaveText(texto("talento.abrir.errores.sin_red"));
  await expect(campo(page, "ruc")).toHaveValue(ruc);
  await expect(page).toHaveURL(/\/abrir-negocio$/);
});

test("RF-TAL-02, RNF-SEG-01: si en otra pestaña entró otra cuenta, lo escrito por la primera no se registra en la de la segunda, y lo dice", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.registroQueSeQuedo));
  await page.goto("/abrir-negocio");
  await llenar(page, rucDePrueba(), "Negocio de la primera");
  const otra = await page.context().newPage();
  await entrarComo(otra, perfilDe(PERSONAS.registroQueEntro));

  // Vuelve y toca antes de que la pestaña sepa quién mira, como con poca señal.
  const envios: string[] = [];
  page.on("request", (p) => {
    if (p.method() === "POST" && p.url().endsWith("/api/negocios")) envios.push(p.url());
  });
  const quienMira = await retenerLaLectura(page, /\/api\/cuenta$/);
  await volverALaPestana(page);
  await quienMira.llego;
  await enviar(page).click();
  await expect(page.getByRole("button", { name: texto("talento.abrir.enviando") })).toBeVisible();
  quienMira.soltar();

  // La pantalla ya es de la segunda, no le muestra nada de la primera y le dice por qué, a la vista: tocó al final del
  // formulario, y el mensaje está arriba.
  await expect(otraCuenta(page)).toBeFocused();
  await seVeLoEnfocado(page, "el mensaje de que entró otra cuenta");
  await expect(campo(page, "ruc")).toHaveValue("");
  await expect(vista(page)).toContainText(texto("talento.abrir.vista_nombre"));
  await expect(enviar(page)).toBeEnabled();
  expect(envios).toEqual([]);
  expect((await api(otra, "/api/negocio")).estado, "la segunda sigue sin negocio").toBe(404);

  // Y lo suyo, sí lo registra.
  await llenar(page, rucDePrueba(), "Negocio de la segunda");
  await expect(otraCuenta(page), "escribir no lo borra").toBeVisible();
  await expect(mensaje(page)).toHaveCount(0);
  await enviar(page).click();
  await expect(suNegocio(page)).toContainText("Negocio de la segunda");
});

test("RF-TAL-02, RNF-SEG-01, EX-04: al volver después de que entró otra cuenta, se lo dice a la vista y no lo borra al escribir", async ({
  page,
}) => {
  const primera = perfilDe(PERSONAS.registroQueVolvio);
  const segunda = perfilDe(PERSONAS.registroQueLlego);
  const otra = await page.context().newPage();
  for (const [width, height] of [
    [375, 812],
    [1440, 900],
  ] as const) {
    await page.setViewportSize({ width, height });
    await entrarComo(page, primera);
    await page.goto("/abrir-negocio");
    const ruc = rucDePrueba();
    await campo(page, "ruc").fill(ruc);
    await entrarComo(otra, segunda);

    // Vuelve y no toca nada: la página sigue arriba y el campo donde escribía ya no está.
    await volverALaPestana(page);
    await expect(otraCuenta(page), `a ${width}`).toBeFocused();
    await seVeLoEnfocado(page, `a ${width}, el mensaje`);
    await expect(campo(page, "ruc")).toHaveValue("");

    // Ve el campo vacío y lo escribe otra vez, con el teclado: el mensaje está justo antes, y ahí se queda.
    await page.keyboard.press("Tab");
    await expect(campo(page, "ruc")).toBeFocused();
    await page.keyboard.type(ruc);
    await expect(campo(page, "ruc")).toHaveValue(ruc);
    await expect(otraCuenta(page), `a ${width}, al escribir`).toBeInViewport({ ratio: 1 });
  }
});

/** El archivo de lo que se llena, que solo baja al abrir el registro. */
const SU_ARCHIVO = /\/assets\/registro-de-negocio-[^/]+\.js$/;
const titulo = (page: Page, clave = "talento.abrir.titulo") =>
  page.getByRole("heading", { level: 1, name: texto(clave) });
const alRegistro = (page: Page) =>
  page.getByRole("link", { name: texto("talento.cuenta.abrir_negocio") });

const reintentar = (page: Page) =>
  page.getByRole("button", { name: texto("talento.error.reintentar") });

/** Cuántas veces se cargó la página entera desde ahora. */
function cuentaDeCargas(page: Page): () => number {
  let cargas = 0;
  page.on("load", () => {
    cargas += 1;
  });
  return () => cargas;
}

test("RF-TAL-19, RF-TAL-27: mientras baja lo que se llena ya está la portada, no se mueve al llegar, y el foco queda en el título", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.registroMientrasBaja));
  const cargando = page.getByText(texto("talento.cargando"));
  const portada = page.locator("[data-portada]").filter({ visible: true });
  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 812 });
    // Con la página recién abierta, ese archivo todavía no bajó.
    await page.goto("/cuenta");
    const archivo = await retenerLaLectura(page, SU_ARCHIVO);
    await alRegistro(page).click();
    await archivo.llego;
    await expect(cargando).toBeVisible();
    await expect(titulo(page)).toBeVisible();
    const antes = await portada.boundingBox();
    // Lo que se espera sale donde después empieza la página, con sus márgenes.
    expect((await cargando.boundingBox())?.x).toBe((await titulo(page).boundingBox())?.x);
    archivo.soltar();
    await expect(campo(page, "ruc")).toBeVisible();
    await expect(cargando).toHaveCount(0);
    expect(await portada.boundingBox(), `a ${width}: la portada no se movió`).toEqual(antes);
    await expect(titulo(page)).toBeFocused();
    await page.unroute(SU_ARCHIVO);
  }
});

test("RF-TAL-27, EX-04: abierto con la versión de antes, se recarga sola una vez; si su archivo sigue sin llegar, lo dice y deja reintentar", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.registroConVersionVieja));
  // Por un archivo de la versión de antes, la puerta responde la página de entrada. Cada navegador lo dice a su modo:
  // el de esta prueba, con la respuesta tal cual; Safari, con este error (visto en el WebKit de macOS 27.2).
  const pagina = await (await page.request.get("/")).text();
  const unaPagina = { contentType: "text/html; charset=utf-8", body: pagina };
  const comoSafari = {
    contentType: "text/javascript",
    body: `throw new TypeError("'text/html' is not a valid JavaScript MIME type for module script 'x'.")`,
  };
  /** Abre Mi cuenta en otra pestaña, sin ese archivo las veces que se diga, y va al registro. */
  async function conLaDeAntes(respuesta: typeof unaPagina, veces?: number) {
    const otra = await page.context().newPage();
    await otra.goto("/cuenta");
    const deAntes = (ruta: Route) => ruta.fulfill(respuesta);
    await otra.route(SU_ARCHIVO, deAntes, veces ? { times: veces } : {});
    const cargas = cuentaDeCargas(otra);
    await alRegistro(otra).click();
    return { otra, cargas };
  }

  // Al recargar llega la versión nueva, y con ella el registro.
  for (const respuesta of [unaPagina, comoSafari]) {
    const { otra, cargas } = await conLaDeAntes(respuesta, 1);
    await expect(campo(otra, "ruc")).toBeVisible();
    await expect(otra).toHaveURL(/\/abrir-negocio$/);
    expect(cargas()).toBe(1);
    await otra.close();
  }

  // Si tampoco llega después de recargar, no da vueltas: lo dice y deja reintentar.
  const { otra, cargas } = await conLaDeAntes(unaPagina);
  await expect(titulo(otra, "talento.error.titulo")).toBeVisible();
  expect(cargas()).toBe(1);
  // Al reintentar lo pide otra vez y, si hay conexión y sigue sin llegar, recarga: una vez por cada toque, porque
  // Safari no lo pide de nuevo en la misma página (la prueba que sigue) y aquí no se sabe si salió a pedirlo.
  await reintentar(otra).click();
  await expect.poll(cargas).toBe(2);
  await expect(titulo(otra, "talento.error.titulo")).toBeVisible();
  expect(cargas()).toBe(2);
  await otra.unroute(SU_ARCHIVO);
  await reintentar(otra).click();
  await expect(campo(otra, "ruc")).toBeVisible();
  await expect(titulo(otra)).toBeFocused();
  expect(cargas(), "si ya llega, no recarga").toBe(2);
  await otra.close();
});

test("RF-TAL-27, EX-04: en Safari, «Intentar otra vez» abre la pantalla cada vez que su archivo no llegó, no solo la primera", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.registroEnSafari));
  // Safari guarda que un archivo no llegó y en esa página no lo pide más (visto en el WebKit de macOS 27.2). El navegador
  // de esta prueba hace lo mismo con uno que falla al correr.
  const comoSafari = {
    contentType: "text/javascript",
    body: `throw new TypeError("Importing a module script failed.")`,
  };
  const cargas = cuentaDeCargas(page);
  // Dos veces en la misma pestaña: el enrutador recarga solo una por pestaña.
  for (const vez of [1, 2]) {
    await page.goto("/cuenta");
    await expect(alRegistro(page)).toBeVisible();
    const antes = cargas();
    await page.route("**/api/cuenta", (ruta) => ruta.abort("internetdisconnected"));
    await page.route(SU_ARCHIVO, (ruta) => ruta.fulfill(comoSafari));
    await alRegistro(page).click();
    await expect(mensaje(page)).toHaveText(texto("identidad.errores.sin_red"));
    // Sin señal todavía, reintentar no recarga: se quedaría sin la web.
    await reintentar(page).click();
    await expect(titulo(page, "talento.error.titulo")).toBeFocused();
    await expect(mensaje(page)).toHaveText(texto("identidad.errores.sin_red"));
    expect(cargas(), `vez ${vez}, sin señal`).toBe(antes);

    await page.unroute("**/api/cuenta");
    await page.unroute(SU_ARCHIVO);
    await reintentar(page).click();
    await expect(campo(page, "ruc")).toBeVisible();
    await expect(page).toHaveURL(/\/abrir-negocio$/);
    expect(cargas(), `vez ${vez}, con señal`).toBe(antes + 1);
  }
});

test("RF-TAL-27, EX-12: si la conexión se corta cuando solo falta su archivo, lo dice con su botón y no recarga la página sin red", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.registroAMedias));
  const cargas = cuentaDeCargas(page);
  const suCuenta = page.waitForResponse((r) => r.url().endsWith("/api/cuenta"));
  await page.route(
    SU_ARCHIVO,
    async (ruta) => {
      expect((await suCuenta).status(), "su cuenta sí llegó").toBe(200);
      await page.context().setOffline(true);
      await ruta.abort("internetdisconnected");
    },
    { times: 1 },
  );
  await alRegistro(page).click();
  await expect(mensaje(page)).toHaveText(texto("identidad.errores.sin_red"));
  expect(cargas()).toBe(0);
  await page.context().setOffline(false);
  await reintentar(page).click();
  await expect(campo(page, "ruc")).toBeVisible();
  expect(cargas()).toBe(0);
});

test("RF-TAL-02, RF-TAL-27: sin conexión lo dice sin recargar, y lo ya escrito sigue ahí hasta poder enviarlo", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.registroSinConexion));
  const cargas = cuentaDeCargas(page);
  await page.context().setOffline(true);
  await alRegistro(page).click();
  await expect(mensaje(page)).toHaveText(texto("identidad.errores.sin_red"));
  await page.context().setOffline(false);
  await reintentar(page).click();
  await campo(page, "ruc").fill(rucDePrueba());

  // Con el registro abierto, ni quedarse sin conexión ni que salga otra versión le quitan lo escrito.
  await page.route(SU_ARCHIVO, (ruta) => ruta.fulfill({ status: 404, body: "" }));
  await page.context().setOffline(true);
  for (const [clave, valor] of [
    ["razon_social", NOMBRE],
    ["direccion", "Calle de Prueba 123"],
    ["distrito", "Comas"],
  ] as const)
    await campo(page, clave).fill(valor);
  await enviar(page).click();
  await expect(mensaje(page)).toHaveText(texto("talento.abrir.errores.sin_red"));
  await expect(campo(page, "distrito")).toHaveValue("Comas");
  await page.context().setOffline(false);
  // Un wifi que pide entrar contesta con su propia página: tampoco es una respuesta, y no se toma por un registro.
  const delWifi = page.waitForResponse((r) => r.headers()["x-del-wifi"] === "si");
  await page.route("**/api/**", (ruta) =>
    ruta.fulfill({
      contentType: "text/html",
      headers: { "x-del-wifi": "si" },
      body: "<html>Acepte para navegar</html>",
    }),
  );
  await enviar(page).click();
  await delWifi;
  await expect(enviar(page)).toBeEnabled();
  await expect(mensaje(page)).toHaveText(texto("talento.abrir.errores.sin_red"));
  await expect(campo(page, "distrito")).toHaveValue("Comas");
  await page.unroute("**/api/**");
  await enviar(page).click();
  await expect(page).toHaveURL(/\/cuenta$/);
  await expect(suNegocio(page)).toContainText(NOMBRE);
  expect(cargas()).toBe(0);
});

test("RF-TAL-07, EX-17: en la vista previa manda el nombre, y lo que la explica va fuera de lo que se verá", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.registroVistaPrevia));
  await page.goto("/abrir-negocio");
  await llenar(page, rucDePrueba(), NOMBRE);
  const nombre = vista(page).getByText(NOMBRE, { exact: true });
  const rotulo = vista(page).getByText(texto("talento.abrir.vista"), { exact: true });
  const letra = (l: Locator) => l.evaluate((e) => Number.parseFloat(getComputedStyle(e).fontSize));
  expect(await letra(nombre), "el nombre, más grande que su rótulo").toBeGreaterThan(
    await letra(rotulo),
  );
  // En la tarjeta va lo que dirá el aviso, y nada más.
  const tarjeta = nombre.locator("..");
  await expect(tarjeta).toContainText("Comas");
  await expect(tarjeta).not.toContainText(texto("talento.abrir.vista"));
  await expect(tarjeta).not.toContainText(texto("talento.abrir.texto"));
  for (const nota of [
    texto("talento.abrir.texto"),
    texto("talento.abrir.vista_persona", {
      prefijo: "20",
      persona: texto("talento.publico.negocio_persona"),
    }),
  ])
    await expect(vista(page)).toContainText(nota);
});

test("RF-TAL-02, EX-08, EX-18: en el teléfono, la vista previa y el botón se separan de los campos como un campo de otro, y su rótulo pesa como el de un campo", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.registroEnElTelefono));
  await page.goto("/abrir-negocio");
  const dice = (clave: string, donde: Page | Locator = page) =>
    donde.getByText(texto(`talento.abrir.${clave}`), { exact: true });
  const rotulo = dice("vista", vista(page));
  const separacion = async (arriba: Locator, abajo: Locator) => {
    const [a, b] = [await arriba.boundingBox(), await abajo.boundingBox()];
    if (!a || !b) throw new Error("no está a la vista");
    return Math.round(b.y - a.y - a.height);
  };
  for (const width of [320, 375]) {
    await page.setViewportSize({ width, height: 812 });
    const entreCampos = await separacion(dice("direccion_ayuda"), dice("distrito"));
    expect(entreCampos).toBe(24);
    expect(
      await separacion(dice("distrito_ayuda"), rotulo),
      `a ${width}: del último campo a la vista previa`,
    ).toBeGreaterThanOrEqual(entreCampos);
    expect(
      await separacion(vista(page), enviar(page)),
      `a ${width}: de la vista previa al botón`,
    ).toBeGreaterThanOrEqual(entreCampos);
  }
  const letra = (l: Locator) =>
    l.evaluate((e) => {
      const { fontSize, fontWeight, color } = getComputedStyle(e);
      return { fontSize, fontWeight, color };
    });
  expect(await letra(rotulo)).toEqual(await letra(dice("distrito")));
});
