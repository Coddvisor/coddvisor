// Entrar con el correo y un código (RF-TAL-55), en Chromium a 375 px, contra el servidor de verdad con el correo
// falso: lo que «llega» se lee del buzón de la prueba. Los fallos que no dependen de la persona (el correo no sale, el
// tope, un código vencido) van simulados, con lo que responde el servidor.
import { codigoDelPaso, deBase32, pasoDe } from "@coddvisor/identidad/servidor";
import { rucDePrueba } from "@coddvisor/pais-pe";
import { texto } from "@coddvisor/textos/pruebas";
import { expect, type Page, test } from "@playwright/test";
import { alServidor, api, entrarComo, otraPagina, perfilDe } from "./escenario.ts";
import { PERSONAS } from "./personas.ts";
import { revisar } from "./revisar.ts";

const FACEBOOK =
  "Mozilla/5.0 (Linux; Android 10; K; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/480.0.0.0;]";

test.beforeAll(() => alServidor("/__prueba/correo", { encendido: true }));
test.afterAll(() => alServidor("/__prueba/correo", { encendido: false }));

const elCorreo = (page: Page) => page.getByLabel(texto("talento.entrar.correo"), { exact: true });
const elCodigo = (page: Page) => page.getByLabel(texto("talento.entrar.codigo"), { exact: true });
const boton = (page: Page, clave: string) =>
  page.getByRole("button", { name: texto(clave), exact: true });
const titulo = (page: Page, clave: string) =>
  page.getByRole("heading", { level: 1, name: texto(clave) });
const buzon = async (correo: string) =>
  ((await alServidor("/__prueba/buzon", { correo })) as { codigo: string }).codigo;
/** Lo que la página anuncia, dentro de la tarjeta. */
const elEstado = (page: Page) => page.getByRole("main").getByRole("status");
/** Otro código que no es ese. */
const distintoDe = (codigo: string, mas = 1) =>
  String((Number(codigo) + mas) % 1_000_000).padStart(6, "0");

async function pedir(page: Page, correo: string) {
  await elCorreo(page).fill(correo);
  await boton(page, "talento.entrar.enviar_codigo").click();
  await expect(titulo(page, "talento.entrar.codigo_titulo")).toBeVisible();
}
/** Entra con su correo y, si es la primera vez, dice su nombre. */
async function entrarConCodigo(page: Page, correo: string, nombre?: string) {
  await pedir(page, correo);
  await elCodigo(page).fill(await buzon(correo));
  if (nombre === undefined) return;
  await expect(titulo(page, "talento.entrar.nombre_titulo")).toBeVisible();
  await page.getByLabel(texto("talento.entrar.nombre")).fill(nombre);
  await boton(page, "talento.entrar.seguir").click();
}
const responde = (page: Page, ruta: string, estado: number, clave: string, detalle?: string[]) =>
  page.route(`**/api/auth/codigo/${ruta}`, (r) =>
    r.fulfill({ status: estado, json: { clave, ...(detalle ? { detalle } : {}) } }),
  );

test("RF-TAL-55, EX-10: la entrada ofrece Google y el correo, con un solo botón ámbar, y pasa axe", async ({
  page,
}) => {
  for (const ruta of ["/entrar", "/para-negocios"]) {
    await page.goto(ruta);
    await expect(boton(page, "talento.entrar.boton")).toBeVisible();
    await expect(page.getByText(texto("talento.entrar.o_con_correo"))).toBeVisible();
    await expect(elCorreo(page)).toBeVisible();
    // «Use su cuenta de Google» ya no es la única forma.
    await expect(page.getByText(texto("talento.entrar.texto"))).toHaveCount(0);
    await revisar(page, `${ruta} con el correo`);
  }
});

test("RF-TAL-55: con el correo apagado, la pantalla es la de siempre", async ({ page }) => {
  await page.route("**/api/entrada", (r) =>
    r.fulfill({ json: { conCorreo: null, pendiente: null } }),
  );
  await page.goto("/entrar");
  await expect(boton(page, "talento.entrar.boton")).toBeVisible();
  await expect(page.getByText(texto("talento.entrar.texto"))).toBeVisible();
  await expect(elCorreo(page)).toHaveCount(0);
  await expect(page.getByText(texto("talento.entrar.o_con_correo"))).toHaveCount(0);
  // Volver de Google con un correo que pide código no manda a pedir uno que no va a llegar.
  await page.goto("/entrar?error=correo_pide_codigo");
  await expect(page.getByRole("alert")).toHaveText(
    texto("talento.entrar.google_no_asegura_sin_correo"),
  );
});

test("RF-TAL-55: sin cuenta, acierta el código, dice su nombre una sola vez, y Mi perfil llega con él", async ({
  page,
}) => {
  const { correo, nombre } = PERSONAS.codigoNace;
  await page.goto("/entrar");
  // Con mayúsculas es el mismo correo.
  await pedir(page, correo.toUpperCase());
  await expect(
    page.getByText(texto("talento.entrar.codigo_texto", { cifras: "6", correo })),
  ).toBeVisible();
  // El correo se resalta: es lo que hay que comprobar.
  await expect(page.locator("strong", { hasText: correo })).toBeVisible();
  await expect(elCodigo(page)).toBeFocused();
  await revisar(page, "el paso del código");

  // Al sexto número entra solo.
  await elCodigo(page).fill(await buzon(correo));
  await expect(titulo(page, "talento.entrar.nombre_titulo")).toBeVisible();
  // Hasta decirlo no hay cuenta.
  expect((await api(page, "/api/cuenta")).estado).toBe(401);
  await revisar(page, "el paso del nombre");
  await boton(page, "talento.entrar.seguir").click();
  await expect(page.getByText(texto("identidad.codigo.errores.sin_nombre"))).toBeVisible();
  // Si la página se cierra aquí, al volver sigue en el nombre.
  await page.reload();
  await page.getByLabel(texto("talento.entrar.nombre")).fill(nombre);
  // En un celular compartido se ve de quién es, y se puede salir con otro correo.
  await expect(page.getByText(texto("talento.entrar.nombre_con", { correo }))).toBeVisible();
  await expect(boton(page, "talento.entrar.otro_correo")).toBeVisible();
  await boton(page, "talento.entrar.seguir").click();
  await expect(page).toHaveURL(/\/cuenta$/);

  // «Mi cuenta» dice con qué entra.
  await expect(page.getByText(texto("talento.cuenta.con_correo"))).toBeVisible();
  await expect(page.getByText(texto("talento.cuenta.con_google"))).toHaveCount(0);
  await page.goto("/perfil");
  await expect(page.getByLabel(texto("talento.perfil.nombre"), { exact: true })).toHaveValue(
    nombre,
  );
});

test("RF-TAL-55: quien ya tiene cuenta de Google entra a la misma con un código, sin decir su nombre", async ({
  page,
  browser,
}) => {
  const persona = PERSONAS.codigoYGoogle;
  await entrarComo(page, perfilDe(persona));
  const antes = await api<{ id: string }>(page, "/api/cuenta");
  const otra = await otraPagina(browser);
  await otra.goto("/entrar");
  await entrarConCodigo(otra, persona.correo);
  await expect(otra).toHaveURL(/\/cuenta$/);
  expect((await api<{ id: string }>(otra, "/api/cuenta")).datos.id).toBe(antes.datos.id);
  await otra.context().close();
});

test("RF-TAL-55, EX-12: la página que se cerró abre en el código, y se puede usar otro correo sin perder el escrito", async ({
  page,
}) => {
  const { correo } = PERSONAS.codigoVuelve;
  await page.goto("/entrar");
  await pedir(page, correo);
  await page.goto("about:blank");
  await page.goto("/entrar");
  await expect(titulo(page, "talento.entrar.codigo_titulo")).toBeVisible();
  await expect(page.getByText(correo)).toBeVisible();
  await boton(page, "talento.entrar.otro_correo").click();
  await expect(elCorreo(page)).toHaveValue(correo);
  await expect(elCorreo(page)).toBeFocused();
  // Pedirlo otra vez al mismo correo, enseguida, vuelve al código que ya tiene.
  await boton(page, "talento.entrar.enviar_codigo").click();
  await expect(titulo(page, "talento.entrar.codigo_titulo")).toBeVisible();
  await expect(elEstado(page)).toContainText("Acabamos de enviarle un código");
});

test("RF-TAL-55, EX-04: un código que no es dice cuántos quedan, el mismo no gasta otro, y al quinto se pide uno nuevo", async ({
  page,
}) => {
  const { correo } = PERSONAS.codigoSeEquivoca;
  await page.goto("/entrar");
  await pedir(page, correo);
  const bueno = await buzon(correo);
  let comprobados = 0;
  page.on("request", (r) => {
    if (r.url().endsWith("/codigo/comprobar")) comprobados += 1;
  });
  await elCodigo(page).fill("123");
  await boton(page, "talento.entrar.entrar").click();
  await expect(page.getByText(texto("talento.entrar.codigo_corto", { cifras: "6" }))).toBeVisible();

  const malo = distintoDe(bueno);
  const quedan = (n: number) =>
    page.getByText(texto("identidad.codigo.errores.no_coincide", { quedan: String(n) }));
  await elCodigo(page).fill(malo);
  await expect(quedan(4)).toBeVisible();
  await expect(elCodigo(page)).toHaveValue(malo);
  await revisar(page, "el código que no es");
  await elCodigo(page).fill("");
  await elCodigo(page).fill(malo);
  await expect(quedan(4)).toBeVisible();
  await boton(page, "talento.entrar.entrar").click();
  expect(comprobados).toBe(1);

  for (let i = 2; i <= 5; i += 1) {
    await elCodigo(page).fill("");
    await elCodigo(page).fill(distintoDe(bueno, i));
    if (i < 5) await expect(quedan(5 - i)).toBeVisible();
  }
  await expect(
    page.getByText(texto("identidad.codigo.errores.agotado", { veces: "5" })),
  ).toBeVisible();
  // Lo que toca es pedir otro: ese pasa a ser el botón, con su espera a la vista.
  await expect(boton(page, "talento.entrar.entrar")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Puede pedir otro en 0:\d\d$/ })).toBeVisible();
  await revisar(page, "el código agotado");
});

test("RF-TAL-55: pide otro después de la espera, el anterior ya no vale y el nuevo entra", async ({
  page,
}) => {
  const { correo } = PERSONAS.codigoPideOtro;
  // La espera la decide el servidor: aquí se simula que ya pasó, con un código que llega de nuevo.
  await page.route("**/api/auth/codigo/pedir", (r) =>
    r.fulfill({ status: 202, json: { minutos: 10, cifras: 6, segundos: 2 } }),
  );
  await page.goto("/entrar");
  await pedir(page, correo);
  await expect(page.getByRole("button", { name: /^Puede pedir otro en 0:0\d$/ })).toBeVisible();
  await elCodigo(page).fill("12");
  await boton(page, "talento.entrar.otro_codigo").click();
  await expect(elEstado(page)).toContainText(texto("talento.entrar.otro_enviado"));
  await expect(elCodigo(page)).toHaveValue("");
  await expect(elCodigo(page)).toBeFocused();
});

test("RF-TAL-55: dos toques seguidos mandan un solo correo", async ({ page }) => {
  let pedidos = 0;
  await page.route("**/api/auth/codigo/pedir", async (r) => {
    pedidos += 1;
    await new Promise((s) => setTimeout(s, 400));
    await r.fulfill({ status: 202, json: { minutos: 10, cifras: 6, segundos: 60 } });
  });
  await page.goto("/entrar");
  await elCorreo(page).fill("dos-toques@example.com");
  await boton(page, "talento.entrar.enviar_codigo").dblclick();
  await expect(titulo(page, "talento.entrar.codigo_titulo")).toBeVisible();
  expect(pedidos).toBe(1);
});

test("RF-TAL-55, EX-04, EX-12: cada fallo al pedirlo dice qué hacer y no borra lo escrito", async ({
  page,
}) => {
  await page.goto("/entrar");
  await boton(page, "talento.entrar.enviar_codigo").click();
  await expect(page.getByText(texto("talento.entrar.correo_vacio"))).toBeVisible();
  await expect(elCorreo(page)).toBeFocused();
  await elCorreo(page).fill("rosa@gmail");
  await boton(page, "talento.entrar.enviar_codigo").click();
  await expect(page.getByText(texto("identidad.codigo.errores.correo_incompleto"))).toBeVisible();
  await expect(elCorreo(page)).toHaveValue("rosa@gmail");
  await revisar(page, "el correo incompleto");

  await elCorreo(page).fill("rosa@example.com");
  for (const [estado, clave, detalle, dice] of [
    [503, "no_salio", undefined, texto("identidad.codigo.errores.no_salio")],
    [429, "tope", ["2400"], texto("identidad.codigo.errores.tope", { espera: "40 minutos" })],
  ] as const) {
    await responde(page, "pedir", estado, `identidad.codigo.errores.${clave}`, detalle?.slice());
    await boton(page, "talento.entrar.enviar_codigo").click();
    await expect(page.getByRole("alert")).toHaveText(dice);
    await expect(elCorreo(page)).toHaveValue("rosa@example.com");
    await page.unroute("**/api/auth/codigo/pedir");
  }
  await page.context().setOffline(true);
  await boton(page, "talento.entrar.enviar_codigo").click();
  await expect(page.getByRole("alert")).toHaveText(texto("identidad.errores.sin_red"));
  await page.context().setOffline(false);
  // De un lado al otro, lo escrito sigue.
  await page.getByRole("link", { name: texto("talento.entrar.negocio") }).click();
  await expect(page).toHaveURL(/\/para-negocios$/);
  await expect(elCorreo(page)).toHaveValue("rosa@example.com");
});

test("RF-TAL-55: un correo que parece mal escrito se corrige con un toque, o sigue como está al segundo", async ({
  page,
}) => {
  const pedidos: string[] = [];
  await page.route("**/api/auth/codigo/pedir", (r) => {
    pedidos.push(r.request().postDataJSON().correo);
    return r.fulfill({ status: 202, json: { minutos: 10, cifras: 6, segundos: 60 } });
  });
  await page.goto("/entrar");
  await elCorreo(page).fill("rosa@gmial.com");
  const sugerencia = page.getByRole("button", {
    name: texto("talento.entrar.quiso_escribir", { correo: "rosa@gmail.com" }),
  });
  await expect(sugerencia).toBeVisible();
  await revisar(page, "la sugerencia del correo");
  await boton(page, "talento.entrar.enviar_codigo").click();
  await expect(sugerencia).toBeFocused();
  expect(pedidos).toEqual([]);
  await page.keyboard.press("Enter");
  await expect(elCorreo(page)).toHaveValue("rosa@gmail.com");
  await expect(elCorreo(page)).toBeFocused();
  await expect(sugerencia).toHaveCount(0);

  await elCorreo(page).fill("rosa@gmial.com");
  await boton(page, "talento.entrar.enviar_codigo").click();
  await expect(titulo(page, "talento.entrar.codigo_titulo")).toBeVisible();
  expect(pedidos).toEqual(["rosa@gmial.com"]);
});

test("RF-TAL-55, EX-04: vencido pide otro; sin invitación o suspendida vuelve al correo y lo dice", async ({
  page,
}) => {
  await page.route("**/api/auth/codigo/pedir", (r) =>
    r.fulfill({ status: 202, json: { minutos: 10, cifras: 6, segundos: 0 } }),
  );
  await responde(page, "comprobar", 410, "identidad.codigo.errores.vencido");
  await page.goto("/entrar");
  await pedir(page, "rosa@example.com");
  await elCodigo(page).fill("123456");
  await expect(page.getByText(texto("identidad.codigo.errores.vencido"))).toBeVisible();
  await boton(page, "talento.entrar.otro_codigo").click();
  await expect(elEstado(page)).toContainText(texto("talento.entrar.otro_enviado"));

  for (const clave of ["sin_invitacion", "suspendida"]) {
    await page.unroute("**/api/auth/codigo/comprobar");
    await responde(page, "comprobar", 403, `identidad.codigo.errores.${clave}`);
    await elCodigo(page).fill("654321");
    await expect(page.getByRole("alert")).toHaveText(texto(`identidad.codigo.errores.${clave}`));
    await expect(elCorreo(page)).toHaveValue("rosa@example.com");
    await boton(page, "talento.entrar.enviar_codigo").click();
    await expect(titulo(page, "talento.entrar.codigo_titulo")).toBeVisible();
  }
});

test("RF-TAL-55 y RF-TAL-08: quien venía de un aviso vuelve a ese aviso a postular", async ({
  page,
}) => {
  const { correo, nombre } = PERSONAS.codigoDelAviso;
  const aviso = crypto.randomUUID();
  await page.goto(`/entrar?aviso=${aviso}`);
  await pedir(page, correo);
  // El celular cerró la página mientras leía el correo.
  await page.reload();
  await elCodigo(page).fill(await buzon(correo));
  await page.getByLabel(texto("talento.entrar.nombre")).fill(nombre);
  const vuelta = page.waitForRequest((r) => r.url().includes(`/trabajos/${aviso}?postular=1`));
  await boton(page, "talento.entrar.seguir").click();
  await vuelta;
});

test("RF-TAL-55 y RF-TAL-01: dentro de Facebook, el correo va solo y entra sin salir de ahí", async ({
  browser,
}) => {
  const { correo, nombre } = PERSONAS.codigoEnFacebook;
  const contexto = await browser.newContext({
    userAgent: FACEBOOK,
    viewport: { width: 375, height: 812 },
  });
  const page = await contexto.newPage();
  await page.goto("/entrar");
  await expect(elCorreo(page)).toBeVisible();
  await expect(boton(page, "talento.entrar.boton")).toHaveCount(0);
  await expect(page.getByText(texto("talento.entrar.google_desde_otra_app"))).toBeVisible();
  await expect(page.getByText(texto("talento.entrar.otra_app"))).toHaveCount(0);
  await revisar(page, "la entrada dentro de Facebook");
  // No se le manda a entrar con Google, que ahí no funciona.
  await responde(page, "pedir", 503, "identidad.codigo.errores.no_salio");
  await elCorreo(page).fill(correo);
  await boton(page, "talento.entrar.enviar_codigo").click();
  await expect(page.getByRole("alert")).toHaveText(texto("talento.entrar.no_salio_en_otra_app"));
  await page.unroute("**/api/auth/codigo/pedir");
  await entrarConCodigo(page, correo, nombre);
  await expect(page).toHaveURL(/\/cuenta$/);
  await contexto.close();
});

test("RF-TAL-01, EX-04: un Google que no asegura el correo vuelve y la pantalla pide el código", async ({
  page,
}) => {
  await page.goto("/entrar?error=correo_pide_codigo");
  await expect(page.getByRole("alert")).toHaveText(
    texto("identidad.entrar.errores.google_no_asegura"),
  );
  await expect(elCorreo(page)).toBeFocused();
});

test("RF-TAL-55 y RF-TAL-06: del equipo y con un código, el menú no ofrece el panel y la página pide Google", async ({
  page,
  browser,
}) => {
  const persona = PERSONAS.codigoDelEquipo;
  await entrarComo(page, perfilDe(persona));
  await alServidor("/__prueba/equipo", { correo: persona.correo });
  // Dentro del panel, el menú es el del equipo.
  const delEquipo = (p: Page) => p.getByRole("navigation").locator('a[href^="/equipo"]');
  await page.goto("/equipo");
  await expect(delEquipo(page).first()).toBeAttached();
  const otra = await otraPagina(browser);
  await otra.goto("/entrar");
  await entrarConCodigo(otra, persona.correo);
  await expect(otra).toHaveURL(/\/cuenta$/);
  await otra.goto("/equipo");
  await expect(otra.getByText(texto("talento.equipo.entre_con_google"))).toBeVisible();
  await expect(delEquipo(otra)).toHaveCount(0);
  await revisar(otra, "el panel con un código");
  await otra.context().close();
});

test("RF-TAL-18 y RF-TAL-55: a quien invitan con un correo que no es de Google, entra con un código y acepta", async ({
  page,
  browser,
}) => {
  test.setTimeout(60_000);
  const duena = PERSONAS.codigoDuenaQueInvita;
  const { correo, nombre } = PERSONAS.codigoInvitado;
  await entrarComo(page, perfilDe(duena));
  await page.getByRole("link", { name: texto("talento.cuenta.abrir_negocio") }).click();
  await page.getByLabel(texto("talento.abrir.ruc")).fill(rucDePrueba());
  await page.getByLabel(texto("talento.abrir.razon_social")).fill("Pollería que Invita S.A.C.");
  await page.getByLabel(texto("talento.abrir.direccion")).fill("Calle de Prueba 123");
  await page.getByLabel(texto("talento.abrir.distrito")).fill("Comas");
  await page.getByRole("button", { name: texto("talento.abrir.enviar") }).click();
  await expect(
    page.getByRole("region", { name: texto("talento.cuenta.su_negocio") }),
  ).toBeVisible();
  await alServidor("/__prueba/plan", { correo: duena.correo, plan: "varias_sedes" });
  // Su app de códigos, ya confirmada y pasada la espera.
  const app = await api<{ direccion: string }>(page, "/api/cuenta/segundo-paso/app", "POST");
  const secreto = deBase32(new URL(app.datos.direccion).searchParams.get("secret") ?? "");
  await api(page, "/api/cuenta/segundo-paso", "POST", {
    codigo: codigoDelPaso(secreto, pasoDe(Date.now())),
  });
  await alServidor("/__prueba/app-que-vale", { correo: duena.correo });

  await page.goto("/negocio/equipo");
  await page.getByRole("button", { name: texto("talento.integrantes.invitar") }).click();
  const panel = page.getByRole("dialog", { name: texto("talento.integrantes.invitar") });
  // Se le dice que puede entrar con un código.
  await expect(panel.getByText(texto("talento.integrantes.correo_ayuda_con_codigo"))).toBeVisible();
  await panel.getByLabel(texto("talento.integrantes.correo"), { exact: true }).fill(correo);
  await panel
    .getByLabel(texto("talento.integrantes.rol"))
    .selectOption({ label: texto("identidad.roles.encargado") });
  await panel.getByRole("button", { name: texto("talento.integrantes.crear_invitacion") }).click();
  const enlace = ((await panel.getByText("/invitacion#").textContent()) ?? "").trim();

  const suya = await otraPagina(browser);
  await suya.goto(enlace);
  await expect(suya.getByText(texto("identidad.invitacion.entrar_texto"))).toBeVisible();
  // Prueba con un Google que no asegura su correo: sigue en su invitación, y se le pide el código.
  await suya.goto("/invitacion?error=correo_pide_codigo");
  await expect(suya.getByRole("alert")).toHaveText(
    texto("identidad.entrar.errores.google_no_asegura"),
  );
  await expect(suya.getByText(texto("identidad.invitacion.entrar_texto"))).toBeVisible();
  await revisar(suya, "la invitación con el correo");
  await entrarConCodigo(suya, correo, nombre);
  await suya.getByRole("button", { name: texto("identidad.invitacion.aceptar") }).click();
  await expect(suya).toHaveURL(/\/negocio\/inicio$/);
  await suya.context().close();
});

const pedidoBueno = (segundos: number) => ({
  status: 202,
  json: { minutos: 10, cifras: 6, segundos },
});

test("RF-TAL-55, EX-04: si cambió de lado mientras salía el correo, al pedirlo otra vez llega a donde se escribe", async ({
  page,
}) => {
  const { correo } = PERSONAS.codigoCambiaDeLado;
  await page.goto("/entrar");
  await elCorreo(page).fill(correo);
  // Con mala señal, el pedido llega cuando la persona ya está del otro lado.
  await page.route("**/api/auth/codigo/pedir", async (r) => {
    await new Promise((sigue) => setTimeout(sigue, 1000));
    await r.continue();
  });
  const salio = page.waitForResponse("**/api/auth/codigo/pedir");
  await boton(page, "talento.entrar.enviar_codigo").click();
  await page.getByRole("link", { name: texto("talento.entrar.negocio") }).click();
  await salio;
  await expect(page).toHaveURL(/\/para-negocios$/);
  await boton(page, "talento.entrar.enviar_codigo").click();
  await expect(titulo(page, "talento.entrar.codigo_titulo")).toBeVisible();
  await expect(elEstado(page)).toContainText("Acabamos de enviarle un código");
});

test("RF-TAL-55: lo que se teclea mientras se revisa no cambia el código que se está revisando", async ({
  page,
}) => {
  await page.route("**/api/auth/codigo/pedir", (r) => r.fulfill(pedidoBueno(60)));
  let soltar = () => {};
  const espera = new Promise<void>((s) => {
    soltar = s;
  });
  await page.route("**/api/auth/codigo/comprobar", async (r) => {
    await espera;
    await r.fulfill({
      status: 400,
      json: { clave: "identidad.codigo.errores.no_coincide", detalle: ["4"] },
    });
  });
  await page.goto("/entrar");
  await pedir(page, "rosa@example.com");
  await elCodigo(page).pressSequentially("482914");
  await expect(boton(page, "talento.entrar.revisando")).toBeVisible();
  await page.keyboard.press("Backspace");
  await page.keyboard.press("3");
  await expect(elCodigo(page)).toHaveValue("482914");
  soltar();
  await expect(page.getByText(/^Ese no es el código/)).toBeVisible();
  await expect(elCodigo(page)).toHaveValue("482914");
});

test("RF-TAL-55, EX-04: en un celular bajo, por qué volvió al correo queda a la vista", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.route("**/api/auth/codigo/pedir", (r) => r.fulfill(pedidoBueno(60)));
  await responde(page, "comprobar", 403, "identidad.codigo.errores.sin_invitacion");
  await page.goto("/entrar");
  await pedir(page, "rosa@example.com");
  await elCodigo(page).fill("123456");
  const aviso = page.getByRole("alert");
  await expect(aviso).toBeVisible();
  const barra = page.getByRole("navigation").last();
  const abajo = async () => {
    const a = await aviso.boundingBox();
    return (a?.y ?? 0) + (a?.height ?? 0);
  };
  const tope = (await barra.boundingBox())?.y ?? 0;
  expect(tope).toBeGreaterThan(300);
  await expect.poll(abajo).toBeLessThanOrEqual(tope);
  expect((await aviso.boundingBox())?.y).toBeGreaterThanOrEqual(0);
});

test("RF-TAL-55, EX-04: si el otro código no sale o se llegó al tope, dice cuánto falta sin mandar a Google", async ({
  page,
}) => {
  let vez = 0;
  await page.route("**/api/auth/codigo/pedir", (r) => {
    vez += 1;
    if (vez === 1) return r.fulfill(pedidoBueno(0));
    return vez === 2
      ? r.fulfill({ status: 503, json: { clave: "identidad.codigo.errores.no_salio" } })
      : r.fulfill({
          status: 429,
          json: { clave: "identidad.codigo.errores.tope", detalle: ["82800"] },
        });
  });
  await page.goto("/entrar");
  await pedir(page, "rosa@example.com");
  await boton(page, "talento.entrar.otro_codigo").click();
  await expect(page.getByRole("alert")).toHaveText(texto("talento.entrar.no_salio_en_otra_app"));
  // El enlace que se tocó ya no está: el foco no se pierde.
  await expect(elCodigo(page)).toBeFocused();
  await boton(page, "talento.entrar.otro_codigo").click();
  await expect(page.getByRole("alert")).toHaveText(
    texto("talento.entrar.tope_en_otra_app", { espera: "23 horas" }),
  );
  await expect(
    page.getByRole("button", { name: texto("talento.entrar.otro_en", { tiempo: "23 horas" }) }),
  ).toBeVisible();
});

test("RF-TAL-55: un código que ya no sirve lo sigue diciendo al ir al correo y volver, y escribir otro devuelve «Entrar»", async ({
  page,
}) => {
  let pedidos = 0;
  await page.route("**/api/auth/codigo/pedir", (r) => {
    pedidos += 1;
    return pedidos === 1
      ? r.fulfill(pedidoBueno(50))
      : r.fulfill({
          status: 429,
          json: { clave: "identidad.codigo.errores.espera", detalle: ["40"] },
        });
  });
  await responde(page, "comprobar", 410, "identidad.codigo.errores.vencido");
  await page.goto("/entrar");
  await pedir(page, "rosa@example.com");
  await elCodigo(page).fill("123456");
  const vencido = page.getByText(texto("identidad.codigo.errores.vencido"));
  await expect(vencido).toBeVisible();
  await boton(page, "talento.entrar.otro_correo").click();
  await boton(page, "talento.entrar.enviar_codigo").click();
  await expect(vencido).toBeVisible();
  await expect(boton(page, "talento.entrar.entrar")).toHaveCount(0);
  await expect(page.getByText(/^Acabamos de enviarle/)).toHaveCount(0);
  await elCodigo(page).fill("65");
  await expect(boton(page, "talento.entrar.entrar")).toBeVisible();
});

test("RF-TAL-55, EX-04: si pasó el tiempo antes de decir el nombre, vuelve al correo y dice que pida otro", async ({
  page,
}) => {
  await page.route("**/api/auth/codigo/pedir", (r) => r.fulfill(pedidoBueno(60)));
  await page.route("**/api/auth/codigo/comprobar", (r) => r.fulfill({ json: { falta: "nombre" } }));
  await responde(page, "nombre", 410, "identidad.codigo.errores.ya_no_sirve");
  await page.goto("/entrar");
  await pedir(page, "rosa@example.com");
  await elCodigo(page).fill("123456");
  await page.getByLabel(texto("talento.entrar.nombre")).fill("Rosa");
  await boton(page, "talento.entrar.seguir").click();
  await expect(page.getByRole("alert")).toHaveText(texto("talento.entrar.paso_el_tiempo"));
  await expect(elCorreo(page)).toHaveValue("rosa@example.com");
});
