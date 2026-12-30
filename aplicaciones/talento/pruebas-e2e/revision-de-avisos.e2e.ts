// La cola del equipo de Coddvisor, «Revisión de avisos», en Chromium a 375 px (RF-TAL-06, RF-TAL-17, RF-TAL-25):
// quien del equipo tiene un rol que no la ve se entera, y no se le pide el código de su app sin fin; y para no
// publicar o retirar un aviso se elige el motivo, que no viene puesto de fábrica.
import { codigoDelPaso, deBase32, pasoDe } from "@coddvisor/identidad/servidor";
import { rucDePrueba } from "@coddvisor/pais-pe";
import { texto } from "@coddvisor/textos/pruebas";
import { type Browser, expect, type Locator, type Page, test } from "@playwright/test";
import { ORIGEN, PERSONAS } from "./personas.ts";
import { revisar } from "./revisar.ts";

type Persona = (typeof PERSONAS)[keyof typeof PERSONAS];

/** El tope de la página angosta, en píxeles: `--size-content-narrow`, 55rem. */
const ANGOSTA = 880;

async function alServidor(ruta: string, cuerpo: unknown): Promise<unknown> {
  const r = await fetch(`${ORIGEN}${ruta}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(cuerpo),
  });
  return r.json();
}

/** Entra con el Google falso: vuelve al servidor con un código de un solo uso. Para entrar otra vez, el mismo «sub». */
async function entrarComo(page: Page, persona: Persona, sub = `sub-${crypto.randomUUID()}`) {
  const perfil = {
    sub,
    email: persona.correo,
    email_verified: true,
    name: persona.nombre,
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

/** Un pedido a la API desde la página, con la cookie de su sesión. */
async function api<T>(
  page: Page,
  ruta: string,
  metodo = "GET",
  cuerpo?: unknown,
): Promise<{ estado: number; datos: T }> {
  return page.evaluate(
    async ({ ruta, metodo, cuerpo }) => {
      const r = await fetch(ruta, {
        method: metodo,
        credentials: "same-origin",
        headers: cuerpo === undefined ? {} : { "content-type": "application/json" },
        body: cuerpo === undefined ? null : JSON.stringify(cuerpo),
      });
      const t = await r.text();
      return { estado: r.status, datos: t ? JSON.parse(t) : null };
    },
    { ruta, metodo, cuerpo },
  );
}

/** Suma la cuenta al equipo con ese rol y da su segundo paso en esta sesión. */
async function alEquipo(page: Page, persona: Persona, rol: "revisor" | "solo_cifras") {
  await alServidor("/__prueba/equipo", { correo: persona.correo, rol });
  const app = await api<{ direccion: string }>(page, "/api/equipo/segundo-paso/app", "POST");
  expect(app.estado).toBe(201);
  const secreto = deBase32(new URL(app.datos.direccion).searchParams.get("secret") ?? "");
  const paso = await api(page, "/api/equipo/segundo-paso", "POST", {
    codigo: codigoDelPaso(secreto, pasoDe(Date.now())),
  });
  expect(paso.estado).toBe(204);
}

/** La dueña, en su propio navegador, con su negocio abierto. Entra una sola vez: una cuenta es un Google. */
async function duenaConNegocio(browser: Browser, persona: Persona): Promise<Page> {
  const contexto = await browser.newContext({ baseURL: ORIGEN, locale: "es-PE" });
  const page = await contexto.newPage();
  await entrarComo(page, persona);
  const abierto = await api(page, "/api/negocios", "POST", {
    opId: crypto.randomUUID(),
    nombre: "Pollería de la Revisión S.A.C.",
    empresa: { identificadorTributario: rucDePrueba(), paisCodigo: "PE" },
    local: {
      nombre: "Local principal",
      direccion: "Calle de Prueba 123",
      distrito: "Comas",
      zonaHoraria: "America/Lima",
    },
  });
  expect(abierto.estado, JSON.stringify(abierto.datos)).toBe(201);
  return page;
}

const TAREAS = "Picar, lavar y ordenar la cocina.";

/** Guarda un aviso y lo manda a publicar: el primero del negocio entra en revisión. */
async function mandarAPublicar(page: Page, puesto: string, tareas = TAREAS): Promise<string> {
  const negocio = await api<{ locales: { id: string }[] }>(page, "/api/negocio");
  const id = crypto.randomUUID();
  const guardado = await api(page, "/api/talento/avisos", "POST", {
    id,
    opId: crypto.randomUUID(),
    establecimientoId: negocio.datos.locales[0]?.id,
    oficio: "cocina",
    puesto,
    tareas,
    pideExperiencia: false,
    opciones: [
      { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
    ],
  });
  expect(guardado.estado, JSON.stringify(guardado.datos)).toBe(201);
  const publicado = await api(page, `/api/talento/avisos/${id}/publicar`, "POST", {
    opId: crypto.randomUUID(),
  });
  expect(publicado.estado, JSON.stringify(publicado.datos)).toBe(200);
  return id;
}

test("RF-TAL-25: quien del equipo solo ve las cifras, con su código ya dado, llega a las cifras y no se le pide el código otra vez", async ({
  page,
}) => {
  await entrarComo(page, PERSONAS.equipoSoloCifras);
  await alEquipo(page, PERSONAS.equipoSoloCifras, "solo_cifras");

  await page.goto("/equipo");
  await expect(page).toHaveURL(/\/equipo\/cifras$/);
  await expect(
    page.getByRole("heading", { level: 1, name: texto("talento.cifras.titulo") }),
  ).toBeVisible();
  await expect(page.getByRole("textbox", { name: texto("talento.equipo.codigo") })).toHaveCount(0);

  // Con la dirección de un caso llega a lo mismo.
  await page.goto(`/equipo/${crypto.randomUUID()}`);
  await expect(page).toHaveURL(/\/equipo\/cifras$/);
  await expect(page.getByRole("textbox", { name: texto("talento.equipo.codigo") })).toHaveCount(0);
});

/** La clave que se ve para llevarla a la app: lo que sigue a su nombre. */
const claveALaVista = async (page: Page) =>
  (
    (await page
      .getByText(texto("talento.equipo.clave"), { exact: true })
      .locator("xpath=following-sibling::*[1]")
      .textContent()) ?? ""
  ).trim();

const codigoDe = (clave: string) => codigoDelPaso(deBase32(clave), pasoDe(Date.now()));

/** Escribe un código y espera la respuesta: el estado con que contestó el servidor. */
async function darCodigo(page: Page, codigo: string): Promise<number> {
  await page.getByRole("textbox", { name: texto("talento.equipo.codigo") }).fill(codigo);
  const respuesta = page.waitForResponse(
    (r) => r.request().method() === "POST" && r.url().endsWith("/api/equipo/segundo-paso"),
  );
  await page.getByRole("button", { name: texto("talento.equipo.dar_codigo") }).click();
  return (await respuesta).status();
}

test("RF-TAL-06: quien del equipo perdió la clave antes de su primer código prepara otra en la misma página, y con la app ya confirmada no se le ofrece", async ({
  page,
}) => {
  await entrarComo(page, PERSONAS.equipoSinSuClave);
  await alServidor("/__prueba/equipo", { correo: PERSONAS.equipoSinSuClave.correo, horas: 13 });
  const deNuevo = page.getByRole("button", {
    name: texto("talento.integrantes.preparar_de_nuevo"),
  });

  await page.goto("/equipo");
  await page.getByRole("button", { name: texto("talento.equipo.anotar") }).click();
  const perdida = await claveALaVista(page);
  // Con la clave a la vista no hace falta otra: el botón no invita a cambiarla sin querer.
  await expect(deNuevo).toHaveCount(0);

  // Recargar la pierde: el servidor no la vuelve a mostrar, y la página ofrece preparar otra.
  await page.reload();
  await expect(page.getByText(texto("talento.equipo.clave"), { exact: true })).toHaveCount(0);
  await expect(deNuevo).toBeVisible();
  await revisar(page, "el código de la app, con la clave perdida");

  // Un código equivocado y, después, un error al preparar: al salir bien, ninguno se queda en la página.
  expect(await darCodigo(page, "000000")).toBe(400);
  await expect(page.getByText(texto("talento.equipo.codigo_no_vale"))).toBeVisible();
  await page.route("**/api/equipo/segundo-paso/app", (r) => r.abort(), { times: 1 });
  await deNuevo.click();
  await expect(page.getByRole("alert").first()).toBeVisible();
  await deNuevo.click();
  await expect(page.getByText(texto("talento.equipo.clave"), { exact: true })).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(page.getByText(texto("talento.equipo.codigo_no_vale"))).toHaveCount(0);

  // El botón que tocó ya no está: el foco queda en el título del paso, no al principio de la página.
  await expect(
    page.getByRole("heading", { name: texto("talento.equipo.segundo_paso_titulo") }),
  ).toBeFocused();

  // La clave es otra: la perdida ya no sirve y la nueva abre la revisión.
  const nueva = await claveALaVista(page);
  expect(nueva).not.toBe(perdida);
  expect(await darCodigo(page, codigoDe(perdida))).toBe(400);
  expect(await darCodigo(page, codigoDe(nueva))).toBe(204);
  await expect(page.getByText(texto("talento.equipo.bajada"))).toBeVisible();

  // Al vencer su entrada se le pide el código, y ya no se le ofrece cambiar una app confirmada.
  await page.route("**/api/equipo/talento/revisiones", (r) =>
    r.fulfill({ status: 404, contentType: "application/problem+json", body: "{}" }),
  );
  await page.reload();
  await expect(page.getByRole("textbox", { name: texto("talento.equipo.codigo") })).toBeVisible();
  await expect(deNuevo).toHaveCount(0);
});

test("RF-TAL-06: con la app bloqueada por códigos equivocados no se prepara otra, y la página lo dice; confirmada en otra pestaña, pide su código", async ({
  page,
}) => {
  const sub = `sub-${crypto.randomUUID()}`;
  await entrarComo(page, PERSONAS.equipoBloqueado, sub);
  await alServidor("/__prueba/equipo", { correo: PERSONAS.equipoBloqueado.correo, horas: 13 });
  const deNuevo = page.getByRole("button", {
    name: texto("talento.integrantes.preparar_de_nuevo"),
  });
  const app = await api<{ direccion: string }>(page, "/api/equipo/segundo-paso/app", "POST");
  const clave = new URL(app.datos.direccion).searchParams.get("secret") ?? "";

  // Otra pestaña la confirma mientras esta todavía ofrece prepararla: no la cambia, pide su código.
  await page.goto("/equipo");
  await expect(deNuevo).toBeVisible();
  await page.route(
    "**/api/equipo/segundo-paso/app",
    (r) =>
      r.fulfill({
        status: 409,
        contentType: "application/problem+json",
        body: JSON.stringify({ status: 409, clave: "identidad.errores.app_ya_anotada" }),
      }),
    { times: 1 },
  );
  await deNuevo.click();
  await expect(deNuevo).toHaveCount(0);
  await expect(page.getByRole("textbox", { name: texto("talento.equipo.codigo") })).toBeVisible();
  // Y dice por qué el botón se fue.
  await expect(
    page.getByRole("alert").filter({ hasText: texto("identidad.errores.app_ya_anotada") }),
  ).toBeVisible();

  // Bloqueada: ni un código más ni otra clave, hasta que pase el rato.
  await page.reload();
  const respuestas: number[] = [];
  for (let i = 0; i < 5; i++) respuestas.push(await darCodigo(page, "000000"));
  expect(respuestas).toEqual([400, 400, 400, 400, 429]);
  // Al llegar al tope se cerró la sesión que los mandó (RF-NEG-15), y la página lo dice.
  await expect(page.getByText(texto("identidad.errores.sesion_cerrada_por_codigos"))).toBeVisible();
  expect((await api(page, "/api/cuenta")).estado).toBe(401);
  // Entra otra vez, y pasan las horas en que esa entrada abre la revisión sin código (R50): la app sigue bloqueada.
  await entrarComo(page, PERSONAS.equipoBloqueado, sub);
  await alServidor("/__prueba/equipo", { correo: PERSONAS.equipoBloqueado.correo, horas: 13 });
  await page.goto("/equipo");
  await deNuevo.click();
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: texto("identidad.errores.demasiados_codigos") })
      .first(),
  ).toBeVisible();
  await expect(page.getByText(texto("talento.equipo.clave"), { exact: true })).toHaveCount(0);
  expect(await darCodigo(page, codigoDe(clave))).toBe(429);
});

test("RF-TAL-06: con otra pestaña que preparó otra clave, la primera ofrece salida; y preparar y dar el código no salen a la vez", async ({
  page,
}) => {
  await entrarComo(page, PERSONAS.equipoEnDosPestanas);
  await alServidor("/__prueba/equipo", { correo: PERSONAS.equipoEnDosPestanas.correo, horas: 13 });
  const deNuevo = page.getByRole("button", {
    name: texto("talento.integrantes.preparar_de_nuevo"),
  });
  await page.goto("/equipo");
  await page.getByRole("button", { name: texto("talento.equipo.anotar") }).click();
  const primera = await claveALaVista(page);

  // Otra pestaña prepara otra: la clave que esta sigue mostrando ya no sirve, y al fallar ofrece salida.
  const otra = await api<{ direccion: string }>(page, "/api/equipo/segundo-paso/app", "POST");
  expect(otra.estado).toBe(201);
  expect(await darCodigo(page, codigoDe(primera))).toBe(400);
  await expect(deNuevo).toBeVisible();

  // Mientras prepara, el código espera: uno de la clave anterior podría confirmar la nueva.
  let soltar = () => {};
  const espera = new Promise<void>((listo) => {
    soltar = listo;
  });
  await page.route("**/api/equipo/segundo-paso/app", async (r) => {
    await espera;
    await r.continue();
  });
  const enviados: string[] = [];
  page.on("request", (r) => {
    if (r.method() === "POST" && r.url().endsWith("/api/equipo/segundo-paso"))
      enviados.push(r.url());
  });
  await deNuevo.click();
  const dar = page.getByRole("button", { name: texto("talento.equipo.dar_codigo") });
  await expect(dar).toHaveAttribute("aria-busy", "true");
  const clave = new URL(otra.datos.direccion).searchParams.get("secret") ?? "";
  const campo = page.getByRole("textbox", { name: texto("talento.equipo.codigo") });
  await campo.fill(codigoDe(clave));
  await campo.press("Enter");
  soltar();
  await expect(deNuevo).toHaveCount(0);
  expect(enviados).toEqual([]);
  const ultima = await claveALaVista(page);
  expect([primera, clave]).not.toContain(ultima);
  expect(await darCodigo(page, codigoDe(ultima))).toBe(204);
  await expect(page.getByText(texto("talento.equipo.bajada"))).toBeVisible();
});

test("RF-TAL-06, RF-TAL-17 y RF-TAL-23: para no publicar o retirar un aviso se elige el motivo, y quien lo cierra tarde lee que ya se retiró", async ({
  browser,
  page,
}) => {
  test.setTimeout(120_000);
  const primero = "Ayudante sin publicar";
  const duena = await duenaConNegocio(browser, PERSONAS.duenaRevision);
  await mandarAPublicar(duena, primero);
  await entrarComo(page, PERSONAS.equipoRevision);
  await alEquipo(page, PERSONAS.equipoRevision, "revisor");
  const casos = async () =>
    (await api<{ casos: { id: string; puesto: string }[] }>(page, "/api/equipo/talento/revisiones"))
      .datos.casos;
  const casoDe = async (puesto: string) => (await casos()).find((c) => c.puesto === puesto)?.id;

  // No publicar: sin motivo no se resuelve, y lo dice.
  await page.goto(`/equipo/${await casoDe(primero)}`);
  const motivo = page.getByRole("combobox", { name: texto("talento.equipo.motivo") });
  await expect(motivo).toHaveValue("");
  await page.getByRole("button", { name: texto("talento.equipo.rechazar") }).click();
  await expect(page.getByText(texto("talento.equipo.elija_motivo"))).toBeVisible();
  await expect(motivo).toBeFocused();
  expect(await casoDe(primero)).toBeDefined();
  await motivo.selectOption("no_es_un_trabajo");
  await expect(page.getByText(texto("talento.equipo.elija_motivo"))).toHaveCount(0);
  await page.getByRole("button", { name: texto("talento.equipo.rechazar") }).click();
  await expect(page.getByText(texto("talento.equipo.resuelto_rechazado"))).toBeVisible();
  // Resuelto sin su razón social: ya no promete que se podrá aprobar.
  await expect(page.getByText(texto("talento.equipo.empresa.sin_mirar"))).toBeVisible();
  await expect(page.getByText(texto("talento.equipo.empresa.espere"))).toHaveCount(0);

  // Retirar por un reporte: el mismo cuidado.
  const segundo = "Ayudante que se reporta";
  const aviso = await mandarAPublicar(duena, segundo);
  // Aprobar espera a la razón social de la empresa: hasta la carga del día no hay botón, y la tarjeta dice por qué.
  await page.goto(`/equipo/${await casoDe(segundo)}`);
  const aprobar = page.getByRole("button", { name: texto("talento.equipo.aprobar") });
  await expect(page.getByText(texto("talento.equipo.empresa.sin_mirar"))).toBeVisible();
  await expect(page.getByText(texto("talento.equipo.empresa.espere"))).toBeVisible();
  // El nombre va una vez, junto a su razón social: arriba no queda como dato que falta.
  await expect(
    page.getByRole("term").filter({ hasText: new RegExp(`^${texto("talento.publico.negocio")}$`) }),
  ).toHaveCount(0);
  await expect(aprobar).toHaveCount(0);
  await alServidor("/__prueba/razones-sociales", {});
  await page.reload();
  await expect(page.getByText("EMPRESA INVENTADA S.A.C.")).toBeVisible();
  await expect(page.getByText(texto("talento.equipo.empresa.comparar"))).toBeVisible();
  await expect(aprobar).toBeVisible();

  // Mirada y sin poder leerse: lo dice, manda a buscarla y no frena la aprobación.
  const elCaso = "**/api/equipo/talento/revisiones/*";
  await page.route(elCaso, async (r) => {
    const respuesta = await r.fetch();
    const caso = await respuesta.json();
    await r.fulfill({
      response: respuesta,
      json: { ...caso, empresa: { ...caso.empresa, razonSocial: null } },
    });
  });
  await page.reload();
  await expect(page.getByText(texto("talento.equipo.empresa.sin_leer"))).toBeVisible();
  await expect(page.getByText(texto("talento.equipo.empresa.busque"))).toBeVisible();
  await expect(aprobar).toBeVisible();
  await page.unroute(elCaso);
  const aprobado = await api(
    page,
    `/api/equipo/talento/revisiones/${await casoDe(segundo)}/resolver`,
    "POST",
    { decision: "aprobar" },
  );
  expect(aprobado.estado).toBe(200);
  const reporte = await api(page, `/api/talento/publico/avisos/${aviso}/reportes`, "POST", {
    opId: crypto.randomUUID(),
    motivo: "cobra_a_quien_postula",
  });
  expect(reporte.estado, JSON.stringify(reporte.datos)).toBe(202);
  await page.goto(`/equipo/${await casoDe(segundo)}`);
  const paraRetirar = page.getByRole("combobox", {
    name: texto("talento.equipo.motivo_para_retirar"),
  });
  await expect(paraRetirar).toHaveValue("");
  await page.getByRole("button", { name: texto("talento.equipo.retirar") }).click();
  await expect(page.getByText(texto("talento.equipo.elija_motivo"))).toBeVisible();
  expect(await casoDe(segundo)).toBeDefined();

  // La dueña tiene el aviso abierto, a la vista, cuando el equipo lo retira. Cerrarlo ya no hace falta, y lo lee.
  await duena.goto(`/avisos/${aviso}`);
  const cerrar = duena.getByRole("button", { name: texto("talento.editor.cerrar") });
  await expect(cerrar).toBeVisible();
  await paraRetirar.selectOption("cobra_a_quien_postula");
  await page.getByRole("button", { name: texto("talento.equipo.retirar") }).click();
  await expect(page.getByText(texto("talento.equipo.resuelto_retirado"))).toBeVisible();
  await cerrar.click();
  await expect(duena.getByText(texto("talento.editor.ya_retirado"))).toBeVisible();
  await expect(duena.getByText(texto("talento.editor.no_se_cerro"))).toHaveCount(0);
  await expect(cerrar).toHaveCount(0);
  await duena.context().close();
});

test("RF-TAL-06: quien del equipo acaba de entrar con Google ve la revisión sin escribir ningún código", async ({
  page,
}) => {
  await entrarComo(page, PERSONAS.equipoSoloConGoogle);
  await alServidor("/__prueba/equipo", { correo: PERSONAS.equipoSoloConGoogle.correo });
  await page.goto("/equipo");
  await expect(page.getByText(texto("talento.equipo.bajada"))).toBeVisible();
  await expect(page.getByRole("textbox", { name: texto("talento.equipo.codigo") })).toHaveCount(0);
  await expect(page.getByRole("button", { name: texto("talento.equipo.anotar") })).toHaveCount(0);
});

test("EX-08 y RF-TAL-06: la revisión es una tabla con cada estado y su ícono, y quien no es del equipo no ve nada", async ({
  browser,
  page,
}) => {
  test.setTimeout(150_000);
  const puesto = "Ayudante que espera en la tabla";
  const duena = await duenaConNegocio(browser, PERSONAS.duenaTablaDeRevision);
  await mandarAPublicar(duena, puesto);
  await alServidor("/__prueba/razones-sociales", {});
  await duena.context().close();
  await entrarComo(page, PERSONAS.equipoTablaDeRevision);
  await alServidor("/__prueba/equipo", {
    correo: PERSONAS.equipoTablaDeRevision.correo,
    rol: "revisor",
    horas: 13,
  });

  // Antes de la cola, anotar la app y dar el código van en la página angosta, como en la maqueta: en la
  // computadora, ni el botón ni el campo cruzan la pantalla.
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/equipo");
  const anchoDe = async (l: Locator) => (await l.boundingBox())?.width ?? Number.NaN;
  const anotar = page.getByRole("button", { name: texto("talento.equipo.anotar") });
  expect(await anchoDe(anotar)).toBeLessThanOrEqual(ANGOSTA);
  await anotar.click();
  const campo = page.getByRole("textbox", { name: texto("talento.equipo.codigo") });
  expect(await anchoDe(campo)).toBeLessThanOrEqual(ANGOSTA);
  const clave = await claveALaVista(page);
  await campo.fill(codigoDe(clave));
  await page.getByRole("button", { name: texto("talento.equipo.dar_codigo") }).click();
  await page.setViewportSize({ width: 375, height: 812 });

  // La cola, en una tabla: cada fila lleva a su caso y dice por qué entró, con texto e ícono.
  const tabla = page.getByRole("table", { name: texto("talento.equipo.titulo") });
  const fila = tabla.getByRole("row").filter({ hasText: puesto });
  const porQue = fila.getByRole("cell").filter({
    hasText: texto("talento.equipo.motivo_de_entrada.primer_aviso"),
  });
  await expect(porQue.locator("svg")).toHaveCount(1);
  // En el teléfono, cuándo llegó es secundario y se esconde; en la computadora se ve.
  const cuando = tabla.getByRole("columnheader", { name: texto("talento.equipo.cuando") });
  await expect(cuando).toBeHidden();
  await revisar(page, "revisión de avisos");
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(cuando).toBeVisible();
  // En su columna, la fecha como en toda tabla: «Hoy», «Ayer» o día, mes y año (EX-19).
  await expect(
    fila.getByRole("cell", { name: texto("talento.fecha.hoy"), exact: true }),
  ).toHaveCount(1);
  await page.setViewportSize({ width: 375, height: 812 });

  // El caso se abre desde la tabla, se vuelve desde arriba y, resuelto, dice cómo quedó en un aviso.
  await fila.getByRole("link", { name: puesto }).click();
  await expect(page.getByRole("heading", { level: 1, name: puesto })).toBeVisible();
  await expect(page.getByRole("link", { name: texto("talento.equipo.volver") })).toBeVisible();
  // En el teléfono la tabla esconde cuándo llegó: el caso lo dice.
  await expect(
    page
      .locator("dt", { hasText: texto("talento.equipo.cuando") })
      .locator("xpath=following-sibling::dd"),
  ).toHaveText(texto("talento.fecha.hoy"));
  await revisar(page, "un caso de la revisión");
  const caso = new URL(page.url()).pathname;
  await page.getByRole("button", { name: texto("talento.equipo.aprobar") }).click();
  const resuelto = page.getByRole("note").filter({
    hasText: texto("talento.equipo.resuelto_aprobado"),
  });
  await expect(resuelto.locator("svg")).toHaveCount(1);
  await revisar(page, "un caso resuelto");

  // Quien no es del equipo no ve ni la tabla ni el caso, y no se le pide ningún código.
  const fuera = await (await browser.newContext({ baseURL: ORIGEN, locale: "es-PE" })).newPage();
  await entrarComo(fuera, PERSONAS.personaFueraDelEquipo);
  for (const ruta of ["/equipo", caso]) {
    await fuera.goto(ruta);
    await expect(fuera.getByText(texto("talento.equipo.no_es_del_equipo"))).toBeVisible();
    await expect(fuera.getByRole("table")).toHaveCount(0);
    await expect(fuera.getByText(puesto)).toHaveCount(0);
    await expect(fuera.getByRole("textbox", { name: texto("talento.equipo.codigo") })).toHaveCount(
      0,
    );
  }
  await fuera.context().close();
});

/** Un aviso a la vista con esas tareas, reportado. Devuelve su id y el del caso. */
async function reportadoALaVista(
  { duena, equipo }: { duena: Page; equipo: Page },
  puesto: string,
  tareas: string,
): Promise<{ aviso: string; caso: string }> {
  const aviso = await mandarAPublicar(duena, puesto, tareas);
  const casoDe = async () => {
    const cola = await api<{ casos: { id: string; puesto: string }[] }>(
      equipo,
      "/api/equipo/talento/revisiones",
    );
    return cola.datos.casos.find((c) => c.puesto === puesto)?.id ?? "";
  };
  // Solo el primer aviso de un negocio espera al equipo.
  const primero = await casoDe();
  if (primero) {
    await alServidor("/__prueba/razones-sociales", {});
    const aprobado = await api(
      equipo,
      `/api/equipo/talento/revisiones/${primero}/resolver`,
      "POST",
      { decision: "aprobar" },
    );
    expect(aprobado.estado, JSON.stringify(aprobado.datos)).toBe(200);
  }
  const reporte = await api(equipo, `/api/talento/publico/avisos/${aviso}/reportes`, "POST", {
    opId: crypto.randomUUID(),
    motivo: "cobra_a_quien_postula",
  });
  expect(reporte.estado, JSON.stringify(reporte.datos)).toBe(202);
  return { aviso, caso: await casoDe() };
}

/** Su dueña lo cierra porque ya terminó. */
async function cerrarlo(duena: Page, aviso: string) {
  const cerrado = await api(duena, `/api/talento/avisos/${aviso}/cerrar`, "POST", {
    opId: crypto.randomUUID(),
    motivo: "termino",
    desde: "publicado",
  });
  expect(cerrado.estado, JSON.stringify(cerrado.datos)).toBe(200);
}

test("RF-TAL-17: el equipo lee la frase reportada de un aviso cerrado y lo retira, aunque el negocio ya la borró", async ({
  browser,
  page,
}) => {
  test.setTimeout(120_000);
  const FRASE = "Traiga 50 soles para su uniforme y pregunte por el turno de noche.";
  const duena = await duenaConNegocio(browser, PERSONAS.duenaQueCambia);
  await entrarComo(page, PERSONAS.equipoRetiraCerrado);
  await alEquipo(page, PERSONAS.equipoRetiraCerrado, "revisor");
  const { aviso, caso } = await reportadoALaVista(
    { duena, equipo: page },
    "Ayudante con uniforme",
    FRASE,
  );
  await cerrarlo(duena, aviso);

  await page.goto(`/equipo/${caso}`);
  await expect(page.getByText(texto("talento.equipo.aviso_cerrado"))).toBeVisible();
  const loReportado = page.getByRole("region", { name: texto("talento.equipo.lo_reportado") });
  await expect(loReportado).toContainText(FRASE);
  await expect(page.getByText(texto("talento.equipo.ya_cambio"))).toHaveCount(0);

  // El negocio borra la frase. El caso muestra las dos cosas, primero la que se reportó.
  type DeHoy = { version: number; opciones: Record<string, unknown>[] };
  const deHoy = (await api<DeHoy>(duena, `/api/talento/avisos/${aviso}`)).datos;
  const negocio = await api<{ locales: { id: string }[] }>(duena, "/api/negocio");
  const cambiado = await api(duena, `/api/talento/avisos/${aviso}`, "PUT", {
    opId: crypto.randomUUID(),
    establecimientoId: negocio.datos.locales[0]?.id,
    oficio: "cocina",
    puesto: "Ayudante con uniforme",
    tareas: TAREAS,
    pideExperiencia: false,
    opciones: [
      { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
    ],
    version: deHoy.version,
  });
  expect(cambiado.estado, JSON.stringify(cambiado.datos)).toBe(200);
  await page.reload();
  await expect(page.getByText(texto("talento.equipo.aviso_fuera_de_la_vista"))).toBeVisible();
  await expect(loReportado).toContainText(FRASE);
  await expect(loReportado).not.toContainText(TAREAS);
  await expect(loReportado).toContainText(texto("talento.equipo.ya_cambio"));
  await expect(
    page.getByRole("region", { name: texto("talento.equipo.asi_esta_hoy") }),
  ).toContainText(TAREAS);
  await expect(page.getByText("sigue a la vista")).toHaveCount(0);
  await revisar(page, "el caso de un aviso reportado, cerrado y cambiado");

  await page
    .getByRole("combobox", { name: texto("talento.equipo.motivo_para_retirar") })
    .selectOption("cobra_a_quien_postula");
  await page.getByRole("button", { name: texto("talento.equipo.retirar") }).click();
  await expect(page.getByText(texto("talento.equipo.resuelto_retirado"))).toBeVisible();
  const quedo = await api<{ situacion: string }>(duena, `/api/talento/avisos/${aviso}`);
  expect(quedo.datos.situacion).toBe("rechazado");
  await duena.context().close();
});

test("RF-TAL-17: desestimar el reporte de un aviso cerrado no dice que sigue a la vista", async ({
  browser,
  page,
}) => {
  test.setTimeout(120_000);
  const duena = await duenaConNegocio(browser, PERSONAS.duenaQueCierra);
  await entrarComo(page, PERSONAS.equipoQueDesestima);
  await alEquipo(page, PERSONAS.equipoQueDesestima, "revisor");
  const { aviso, caso } = await reportadoALaVista(
    { duena, equipo: page },
    "Ayudante que se cierra",
    TAREAS,
  );
  await cerrarlo(duena, aviso);

  await page.goto(`/equipo/${caso}`);
  const promesa = page.getByText(/a la vista/);
  await expect(page.getByText(texto("talento.equipo.aviso_cerrado"))).toBeVisible();
  await expect(promesa).toHaveCount(0);
  await page
    .getByRole("button", { name: texto("talento.equipo.solo_desestimar"), exact: true })
    .click();
  await expect(page.getByText(texto("talento.equipo.resuelto_desestimado_fuera"))).toBeVisible();
  await expect(promesa).toHaveCount(0);
  const quedo = await api<{ situacion: string }>(duena, `/api/talento/avisos/${aviso}`);
  expect(quedo.datos.situacion).toBe("cerrado");

  // Otro, que el negocio cierra cuando el equipo ya tiene el caso abierto: tampoco lo dice, ni por un momento.
  const otro = await reportadoALaVista(
    { duena, equipo: page },
    "Ayudante que se cierra tarde",
    TAREAS,
  );
  await page.goto(`/equipo/${otro.caso}`);
  const desestimar = page.getByRole("button", { name: texto("talento.equipo.desestimar") });
  await expect(desestimar).toBeVisible();
  await cerrarlo(duena, otro.aviso);
  // La recarga del caso, detenida: es cuando se podría leer el estado viejo.
  let soltar = () => {};
  const detenida = new Promise<void>((s) => {
    soltar = s;
  });
  const EL_CASO = `**/api/equipo/talento/revisiones/${otro.caso}`;
  await page.route(EL_CASO, async (r) => {
    await detenida;
    await r.continue();
  });
  const recarga = page.waitForRequest(EL_CASO);
  await desestimar.click();
  await recarga;
  await page.waitForTimeout(200);
  await expect(page.getByText(texto("talento.equipo.resuelto_desestimado"))).toHaveCount(0);
  soltar();
  await expect(page.getByText(texto("talento.equipo.resuelto_desestimado_fuera"))).toBeVisible();
  await duena.context().close();
});
