// «Escríbanos» de punta a punta (RF-TAL-47, R39): en Mi cuenta se elige sobre qué, se escribe y se envía; quien
// revisa del equipo lo ve en su cola, lo abre, responde por correo y lo marca. En el teléfono, y revisado también en
// la computadora, en claro y en oscuro.
import { codigoDelPaso, deBase32, pasoDe } from "@coddvisor/identidad/servidor";
import { texto } from "@coddvisor/textos/pruebas";
import { type Browser, expect, type Page, type Route, test } from "@playwright/test";
import {
  alServidor,
  api,
  entrarComo,
  entrarComoEquipo,
  otraPagina,
  perfilDe,
} from "./escenario.ts";
import { PERSONAS } from "./personas.ts";
import { revisar } from "./revisar.ts";

const RUTA = "**/api/talento/mensajes";
type EnLaCola = { mensajes: { id: string; asunto: string }[] };

const tarjeta = (page: Page) =>
  page.getByRole("region", { name: texto("talento.escribanos.titulo") });
const mensaje = (page: Page) =>
  tarjeta(page).getByRole("textbox", { name: texto("talento.escribanos.mensaje") });
const sobreQue = (page: Page) =>
  tarjeta(page).getByRole("combobox", { name: texto("talento.escribanos.sobre_que") });
const enviar = (page: Page) =>
  tarjeta(page)
    .getByRole("button", { name: texto("talento.escribanos.enviar") })
    .click();
const recibido = (page: Page, correo: string) =>
  tarjeta(page).getByText(texto("talento.escribanos.recibido", { correo }));

/** La del equipo entra una sola vez: una cuenta es un Google. */
let equipo: Page | undefined;
async function delEquipo(browser: Browser): Promise<Page> {
  equipo ??= await entrarComoEquipo(browser, PERSONAS.equipoResponde);
  return equipo;
}
const cola = async (page: Page) =>
  (await api<EnLaCola>(page, "/api/equipo/talento/revisiones")).datos.mensajes;

test("RF-TAL-47, RF-TAL-19: elige sobre qué, escribe y envía; la tarjeta dice a qué correo le responden, y el equipo lo responde y lo marca", async ({
  page,
  browser,
}) => {
  const perfil = perfilDe(PERSONAS.escribeUna);
  await entrarComo(page, perfil);
  await expect(tarjeta(page).getByText("0 de 1000")).toBeVisible();
  // Va antes de Apariencia, como en la maqueta.
  const titulos = await page.getByRole("heading", { level: 2 }).allTextContents();
  expect(titulos.indexOf(texto("talento.escribanos.titulo"))).toBe(
    titulos.indexOf(texto("talento.apariencia.titulo")) - 1,
  );
  await expect(
    tarjeta(page).getByRole("link", { name: texto("talento.escribanos.libro") }),
  ).toHaveAttribute("href", texto("talento.marco.libro_direccion"));

  await sobreQue(page).selectOption("algo_sospechoso");
  await expect(sobreQue(page)).toHaveAccessibleDescription(texto("talento.escribanos.sospechoso"));
  await sobreQue(page).selectOption("algo_no_funciona");
  await expect(sobreQue(page)).toHaveAccessibleDescription("");
  await mensaje(page).fill("No puedo guardar mi perfil.\nMe pasa desde ayer.");
  await expect(tarjeta(page).getByText("47 de 1000")).toBeVisible();
  await revisar(page, "Escríbanos, con un mensaje escrito");
  await page.setViewportSize({ width: 1280, height: 800 });
  await revisar(page, "Escríbanos, en la computadora");
  await page.setViewportSize({ width: 375, height: 812 });
  await enviar(page);
  await expect(recibido(page, perfil.email)).toBeVisible();
  await expect(mensaje(page)).toHaveValue("");

  const lucia = await delEquipo(browser);
  await lucia.goto("/equipo");
  const tabla = lucia.getByRole("table", { name: texto("talento.equipo.titulo") });
  await expect(tabla).toContainText(texto("talento.equipo.mensaje.nombre"));
  await revisar(lucia, "la cola con un mensaje");
  await tabla
    .getByRole("link", { name: texto("talento.escribanos.asuntos.algo_no_funciona") })
    .click();
  await expect(lucia).toHaveURL(/\/equipo\/mensaje\//);
  const main = lucia.getByRole("main");
  await expect(main).toContainText("Me pasa desde ayer.");
  await expect(main).toContainText(perfil.name);
  await expect(main).toContainText(perfil.email);
  await expect(
    lucia.getByRole("link", { name: texto("talento.equipo.mensaje.responder") }),
  ).toHaveAttribute("href", new RegExp(`^mailto:${encodeURIComponent(perfil.email)}\\?subject=`));
  await revisar(lucia, "un mensaje");
  await lucia.setViewportSize({ width: 1280, height: 800 });
  await revisar(lucia, "un mensaje, en la computadora");
  await lucia.setViewportSize({ width: 375, height: 812 });

  // Sin confirmar, sigue en la cola.
  const marcar = lucia.getByRole("button", { name: texto("talento.equipo.mensaje.marcar") });
  await marcar.click();
  await revisar(lucia, "la pregunta antes de marcar");
  await lucia.getByRole("button", { name: texto("talento.equipo.mensaje.volver") }).click();
  expect(await cola(lucia)).toHaveLength(1);
  await marcar.click();
  await lucia.getByRole("button", { name: texto("talento.equipo.mensaje.confirmar") }).click();
  await expect(main.getByText(texto("talento.equipo.mensaje.listo"))).toBeVisible();
  await expect(marcar).toHaveCount(0);
  expect(await cola(lucia)).toHaveLength(0);
  await lucia.getByRole("link", { name: texto("talento.equipo.volver") }).click();
  await expect(
    lucia.getByRole("link", { name: texto("talento.escribanos.asuntos.algo_no_funciona") }),
  ).toHaveCount(0);
});

test("RF-TAL-47, EX-04, EX-12: si se corta la red, lo escrito sigue ahí, también al volver a la página, y reintentar guarda uno solo", async ({
  page,
  browser,
}) => {
  const perfil = perfilDe(PERSONAS.escribeSinRed);
  await entrarComo(page, perfil);
  await sobreQue(page).selectOption("una_sugerencia");
  await mensaje(page).fill("Una consulta sin red.");
  // El pedido llega al servidor y la respuesta se pierde.
  await page.route(
    RUTA,
    async (ruta) => {
      await ruta.fetch();
      await ruta.abort("connectionreset");
    },
    { times: 1 },
  );
  await enviar(page);
  await expect(tarjeta(page).getByRole("alert")).toContainText(texto("identidad.errores.sin_red"));
  await expect(mensaje(page)).toHaveValue("Una consulta sin red.");
  await page
    .getByRole("link", { name: texto("talento.cuenta.mi_perfil") })
    .first()
    .click();
  await expect(page).toHaveURL(/\/perfil$/);
  await page.goBack();
  await expect(mensaje(page)).toHaveValue("Una consulta sin red.");
  await expect(sobreQue(page)).toHaveValue("una_sugerencia");
  await enviar(page);
  await expect(recibido(page, perfil.email)).toBeVisible();
  expect(await cola(await delEquipo(browser))).toHaveLength(1);
});

test("RF-TAL-47, EX-04: lo que falta se dice junto al campo, y el tope del día dice desde cuándo", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.escribeMucho));
  await mensaje(page).fill("hola");
  await enviar(page);
  await expect(mensaje(page)).toHaveAttribute("aria-invalid", "true");
  await expect(mensaje(page)).toHaveAccessibleDescription(
    new RegExp(texto("talento.errores.mensaje_corto")),
  );
  await expect(mensaje(page)).toBeFocused();
  await revisar(page, "Escríbanos con un error");
  await mensaje(page).fill("a".repeat(1001));
  await expect(tarjeta(page).getByText("1001 de 1000")).toBeVisible();
  await enviar(page);
  await expect(mensaje(page)).toHaveAccessibleDescription(
    new RegExp(texto("talento.errores.mensaje_largo")),
  );
  for (let i = 0; i < 5; i++) {
    const r = await api(page, "/api/talento/mensajes", "POST", {
      opId: crypto.randomUUID(),
      pais: "PE",
      asunto: "una_sugerencia",
      texto: "Una sugerencia",
    });
    expect(r.estado).toBe(201);
  }
  await mensaje(page).fill("Uno más, por favor.");
  await enviar(page);
  await expect(tarjeta(page).getByRole("alert")).toContainText(
    /Ya envió varios mensajes\. Podrá enviar otro .*las \d/,
  );
  await expect(mensaje(page)).toHaveValue("Uno más, por favor.");
});

test("RF-TAL-47: un mensaje con código se ve como texto y no corre nada", async ({
  page,
  browser,
}) => {
  const codigo = '<img src=x onerror="window.corrio=true"><script>window.corrio=true</script>';
  await entrarComo(page, perfilDe(PERSONAS.escribeRaro));
  await mensaje(page).fill(codigo);
  await enviar(page);
  await expect(tarjeta(page).getByText(/Recibimos su mensaje/)).toBeVisible();
  const lucia = await delEquipo(browser);
  const id = (await cola(lucia)).at(-1)?.id;
  await lucia.goto(`/equipo/mensaje/${id}`);
  await expect(lucia.getByRole("main")).toContainText(codigo);
  expect(await lucia.evaluate(() => "corrio" in window)).toBe(false);

  // Mientras lo lee, otra persona lo responde: se entera y ya no se le ofrece responder otra vez.
  await lucia.route(
    "**/api/equipo/talento/mensajes/*/respondido",
    (ruta) =>
      ruta.fulfill({
        status: 409,
        contentType: "application/problem+json",
        body: JSON.stringify({ clave: "talento.errores.mensaje_ya_respondido" }),
      }),
    { times: 1 },
  );
  await lucia.getByRole("button", { name: texto("talento.equipo.mensaje.marcar") }).click();
  await lucia.getByRole("button", { name: texto("talento.equipo.mensaje.confirmar") }).click();
  await expect(
    lucia.getByRole("main").getByText(texto("talento.errores.mensaje_ya_respondido")),
  ).toBeVisible();
  await expect(
    lucia.getByRole("link", { name: texto("talento.equipo.mensaje.responder") }),
  ).toHaveCount(0);

  // Un asunto que ya no se ofrece nunca muestra su código.
  await lucia.route("**/api/talento/publico/catalogos", async (ruta) => {
    const r = await ruta.fetch();
    const cat = await r.json();
    await ruta.fulfill({
      response: r,
      json: { ...cat, escribanos: { ...cat.escribanos, asuntos: [] } },
    });
  });
  await lucia.reload();
  await expect(
    lucia.getByRole("heading", { level: 1, name: texto("talento.equipo.mensaje.nombre") }),
  ).toBeVisible();
});

test("RF-TAL-47, RNF-SEG-01: si en otra pestaña entró otra persona, el mensaje no sale a nombre de ella", async ({
  browser,
}) => {
  const primera = await otraPagina(browser);
  await entrarComo(primera, perfilDe(PERSONAS.escribeYEntraOtra));
  await mensaje(primera).fill("Soy la primera persona.");
  const segunda = await primera.context().newPage();
  await segunda.goto("/cuenta");
  await segunda.getByRole("button", { name: texto("talento.cuenta.salir") }).click();
  await expect(segunda).toHaveURL(/\/$/);
  await entrarComo(segunda, perfilDe(PERSONAS.escribeLaOtra));
  const [pedido] = await Promise.all([primera.waitForResponse(RUTA), enviar(primera)]);
  expect(pedido.status()).toBe(409);
});

test("RF-TAL-47, RF-TAL-06: quien del equipo ve la cola solo con Google da su código al abrir un mensaje, ahí mismo", async ({
  page,
  browser,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.escribeAlEquipoSinCodigo));
  await sobreQue(page).selectOption("algo_sospechoso");
  await mensaje(page).fill("Quiero saber qué guardan de mí.");
  await enviar(page);
  await expect(recibido(page, PERSONAS.escribeAlEquipoSinCodigo.correo)).toBeVisible();

  const equipo = await otraPagina(browser);
  await entrarComo(equipo, perfilDe(PERSONAS.equipoSinCodigo));
  await alServidor("/__prueba/equipo", { correo: PERSONAS.equipoSinCodigo.correo });
  await equipo.goto("/equipo");
  const fila = equipo
    .getByRole("table", { name: texto("talento.equipo.titulo") })
    .getByRole("link", { name: texto("talento.escribanos.asuntos.algo_sospechoso") });
  await fila.click();
  const main = equipo.getByRole("main");
  // Dice por qué lo pide, y lo que escribió no se ve todavía.
  await expect(main.getByText(texto("talento.equipo.mensaje.pide_codigo"))).toBeVisible();
  await expect(equipo).toHaveURL(/\/equipo\/mensaje\//);
  await expect(main).not.toContainText("Quiero saber qué guardan de mí.");
  await revisar(equipo, "un mensaje que pide preparar la app");
  await equipo.getByRole("button", { name: texto("talento.equipo.anotar") }).click();
  const codigo = equipo.getByRole("textbox", { name: texto("talento.equipo.codigo") });
  await expect(codigo).toBeVisible();
  await revisar(equipo, "un mensaje que pide el código");
  const clave = await equipo
    .getByText(texto("talento.equipo.clave"), { exact: true })
    .locator("xpath=following-sibling::*[1]")
    .textContent();
  await codigo.fill(codigoDelPaso(deBase32((clave ?? "").trim()), pasoDe(Date.now())));
  const UN_MENSAJE = "**/api/equipo/talento/mensajes/*";
  // El mensaje tarda: mientras tanto el botón sigue ocupado, y no se manda dos veces un código que ya valió.
  let soltar = () => {};
  const tarda = new Promise<void>((listo) => {
    soltar = listo;
  });
  await equipo.route(
    UN_MENSAJE,
    async (r) => {
      await tarda;
      await r.continue();
    },
    { times: 1 },
  );
  const pedido = equipo.waitForRequest(UN_MENSAJE);
  const abrir = equipo.getByRole("button", { name: texto("talento.equipo.mensaje.abrir") });
  await abrir.click();
  await pedido;
  await expect(abrir).toHaveAttribute("aria-busy", "true");
  soltar();
  // Con el código, el mensaje se abre en la misma página.
  await expect(main).toContainText("Quiero saber qué guardan de mí.");
  await expect(equipo).toHaveURL(/\/equipo\/mensaje\//);
  await expect(codigo).toHaveCount(0);
  // El campo que tenía el foco ya no está: queda en el título, que ahora nombra la pestaña.
  const asunto = texto("talento.escribanos.asuntos.algo_sospechoso");
  await expect(equipo.getByRole("heading", { level: 1, name: asunto })).toBeFocused();
  await expect(equipo).toHaveTitle(new RegExp(asunto));
  // Al marcarlo con el código y la entrada vencidos, esta misma página lo vuelve a pedir.
  const vencido = (r: Route) =>
    r.fulfill({
      status: 404,
      contentType: "application/problem+json",
      body: JSON.stringify({ clave: "talento.errores.panel_no_encontrado" }),
    });
  await equipo.route("**/api/equipo/talento/**", vencido);
  await equipo.getByRole("button", { name: texto("talento.equipo.mensaje.marcar") }).click();
  await equipo.getByRole("button", { name: texto("talento.equipo.mensaje.confirmar") }).click();
  await expect(codigo).toBeVisible();
  await expect(equipo).toHaveURL(/\/equipo\/mensaje\//);
  await equipo.unroute("**/api/equipo/talento/**", vencido);
  // Uno que no está en la cola no pide nada: lleva a la cola, como antes.
  await equipo.goto(`/equipo/mensaje/${crypto.randomUUID()}`);
  await expect(equipo).toHaveURL(/\/equipo$/);
});
