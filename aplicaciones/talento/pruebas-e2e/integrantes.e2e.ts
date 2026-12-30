// Talento R6 de punta a punta, en Chromium a 375 px (RF-TAL-18): la dueña suma
// un local desde su equipo, da el código de su app de códigos e invita a una
// encargada de ese local. La encargada abre el enlace en su propio navegador,
// entra con Google desde la invitación, vuelve a ella y la acepta: ve solo el
// aviso de su local. La dueña la suspende, y la pantalla siguiente de la
// encargada dice que ya no tiene acceso a ese negocio. Su equipo y la
// invitación, sin faltas de axe en claro y en oscuro (RF-TAL-19).
//
// Las ayudas (entrar con el Google falso, pedir a la API, revisar con axe) son
// las de reportar.e2e.ts.
import { codigoDelPaso, deBase32, pasoDe } from "@coddvisor/identidad/servidor";
import { rucDePrueba } from "@coddvisor/pais-pe";
import { texto } from "@coddvisor/textos/pruebas";
import { type Browser, expect, type Locator, type Page, test } from "@playwright/test";
import { aLaMano, retenerLaLectura } from "./mientras-carga.ts";
import { ORIGEN, PERSONAS } from "./personas.ts";
import { revisarBotonDeGoogle, revisarConAxe, revisarReglasVisuales } from "./revisar.ts";

interface Perfil {
  readonly sub: string;
  readonly email: string;
  readonly email_verified: boolean;
  readonly name: string;
}
type Persona = (typeof PERSONAS)[keyof typeof PERSONAS];

const perfilDe = (p: Persona): Perfil => ({
  sub: `sub-${crypto.randomUUID()}`,
  email: p.correo,
  email_verified: true,
  name: p.nombre,
});

async function alServidor(ruta: string, cuerpo: unknown): Promise<unknown> {
  const r = await fetch(`${ORIGEN}${ruta}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(cuerpo),
  });
  return r.json();
}

/** El Google falso: vuelve al servidor con un código de un solo uso para este perfil. */
async function googleFalso(page: Page, perfil: Perfil) {
  await page.unroute("https://accounts.google.com/**");
  await page.route("https://accounts.google.com/**", async (ruta) => {
    const pedido = new URL(ruta.request().url());
    const { codigo } = (await alServidor("/__prueba/codigo", perfil)) as { codigo: string };
    const vuelta = new URL(pedido.searchParams.get("redirect_uri") ?? "");
    vuelta.searchParams.set("code", codigo);
    vuelta.searchParams.set("state", pedido.searchParams.get("state") ?? "");
    await ruta.fulfill({ status: 302, headers: { location: vuelta.toString() } });
  });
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

/** Otra persona, en su propio navegador: su sesión no toca la de la página de la prueba. */
async function otraPagina(browser: Browser): Promise<Page> {
  const contexto = await browser.newContext({
    baseURL: ORIGEN,
    locale: "es-PE",
    timezoneId: "America/Lima",
    viewport: { width: 375, height: 812 },
  });
  return contexto.newPage();
}

/** Un borrador de aviso en un local: basta para que salga en «Mis avisos». */
async function borrador(page: Page, establecimientoId: string, puesto: string) {
  const r = await api(page, "/api/talento/avisos", "POST", {
    id: crypto.randomUUID(),
    opId: crypto.randomUUID(),
    establecimientoId,
    oficio: "cocina",
    puesto,
    tareas: "Picar, lavar y ordenar la cocina.",
    pideExperiencia: false,
    opciones: [
      { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
    ],
  });
  expect(r.estado, JSON.stringify(r.datos)).toBe(201);
}

test("RF-TAL-18: la dueña invita a una encargada de un local, ella acepta y ve solo su local, y suspendida ya no tiene acceso", async ({
  browser,
  page,
}) => {
  test.setTimeout(180_000);
  const duena = perfilDe(PERSONAS.duenaEquipo);
  const encargada = perfilDe(PERSONAS.encargadaEquipo);
  const local = "Local de Comas";
  const avisoDeLaCasa = "Cocinero de la casa matriz";
  const avisoDelLocal = "Ayudante del local de Comas";

  // La dueña registra su negocio, con su primer local, y deja un aviso en él.
  await googleFalso(page, duena);
  await page.goto("/entrar");
  await page.getByRole("button", { name: texto("talento.entrar.boton") }).click();
  await expect(page).toHaveURL(/\/cuenta$/);
  await page.getByRole("link", { name: texto("talento.cuenta.abrir_negocio") }).click();
  await page.getByLabel(texto("talento.abrir.ruc")).fill(rucDePrueba());
  await page.getByLabel(texto("talento.abrir.razon_social")).fill("Pollería del Equipo S.A.C.");
  await page.getByLabel(texto("talento.abrir.direccion")).fill("Calle de Prueba 123");
  await page.getByLabel(texto("talento.abrir.distrito")).fill("San Juan de Lurigancho");
  await page.getByRole("button", { name: texto("talento.abrir.enviar") }).click();
  await expect(
    page.getByRole("region", { name: texto("talento.cuenta.su_negocio") }),
  ).toBeVisible();
  // Su plan deja sumar personas: lo cambia quien cobra, fuera del servidor.
  await alServidor("/__prueba/plan", { correo: duena.email, plan: "varias_sedes" });
  const antes = await api<{ locales: { id: string }[] }>(page, "/api/negocio");
  await borrador(page, antes.datos.locales[0]?.id ?? "", avisoDeLaCasa);

  // Desde sus avisos llega a su equipo: solo ella, sin invitaciones.
  await page.goto("/avisos");
  // Su equipo va en el menú de la cuenta (R52).
  await page.getByRole("button", { name: texto("talento.menu.su_cuenta") }).click();
  await page.getByRole("link", { name: texto("talento.integrantes.titulo") }).click();
  await expect(page).toHaveURL(/\/negocio\/equipo$/);
  await expect(
    page.getByRole("heading", { level: 1, name: texto("talento.integrantes.titulo") }),
  ).toBeVisible();
  // Una tabla, con las iniciales de cada persona, e «Invitar» arriba de ella (EX-08).
  const personas = page.getByRole("table", { name: texto("talento.integrantes.lista") });
  const filas = personas.locator("tbody").getByRole("row");
  // Las columnas, con los nombres de la maqueta aprobada.
  await expect(personas.getByRole("columnheader")).toHaveText([
    texto("talento.integrantes.persona"),
    texto("talento.integrantes.que_puede"),
  ]);
  await expect(filas).toHaveCount(1);
  await expect(filas.first()).toContainText("DP");
  const invitar = page.getByRole("button", { name: texto("talento.integrantes.invitar") });
  const arriba = async (l: Locator) => (await l.boundingBox())?.y ?? Number.NaN;
  expect(await arriba(invitar)).toBeLessThan(await arriba(personas));
  // En el teléfono, el rol y la situación se ven sin correr la tabla.
  expect(
    await personas.evaluate((t) => t.scrollWidth - (t.parentElement?.clientWidth ?? 0)),
  ).toBeLessThanOrEqual(0);
  await revisarReglasVisuales(page, "su equipo");
  await revisarConAxe(page, "su equipo");

  // Suma un local en su panel.
  await page.getByRole("button", { name: texto("talento.integrantes.sumar_local") }).click();
  const panelDelLocal = page.getByRole("dialog", {
    name: texto("talento.integrantes.sumar_local"),
  });
  await panelDelLocal.getByLabel(texto("talento.integrantes.local_nombre")).fill(local);
  await panelDelLocal.getByLabel(texto("talento.abrir.direccion")).fill("Avenida de Prueba 456");
  await panelDelLocal.getByLabel(texto("talento.abrir.distrito")).fill("Comas");
  await panelDelLocal
    .getByRole("button", { name: texto("talento.integrantes.guardar_local") })
    .click();
  await expect(page.locator("#contenido").getByRole("status")).toHaveText(
    texto("talento.integrantes.local_sumado", { nombre: local }),
  );
  await expect(
    page
      .getByRole("list", { name: texto("talento.integrantes.lista_de_locales") })
      .getByRole("listitem"),
  ).toHaveCount(2);
  const despues = await api<{ locales: { id: string; nombre: string }[] }>(page, "/api/negocio");
  const comas = despues.datos.locales.find((l) => l.nombre === local)?.id ?? "";
  await borrador(page, comas, avisoDelLocal);

  // Invitar pide primero el código de su app: la prepara y escribe el primero.
  await page.getByRole("button", { name: texto("talento.integrantes.invitar") }).click();
  const panel = page.getByRole("dialog", { name: texto("talento.integrantes.invitar") });
  await panel.getByRole("button", { name: texto("talento.equipo.anotar") }).click();
  // En el mismo celular, la app se abre de un toque o la clave se copia: no
  // se teclea a mano (RF-TAL-18).
  await expect(
    panel.getByRole("link", { name: texto("talento.equipo.abrir_app") }),
  ).toHaveAttribute("href", /^otpauth:\/\/totp\//);
  await expect(
    panel.getByRole("button", { name: texto("talento.equipo.copiar_clave") }),
  ).toBeVisible();
  const clave = await panel
    .getByText(texto("talento.equipo.clave"), { exact: true })
    .locator("xpath=following-sibling::p[1]")
    .textContent();
  await panel
    .getByRole("textbox", { name: texto("talento.equipo.codigo") })
    .fill(codigoDelPaso(deBase32((clave ?? "").trim()), pasoDe(Date.now())));
  // Con el código dado, la página vuelve a leer sus permisos. Mientras tanto,
  // «Seguir» sigue esperando: el mismo código no sale dos veces.
  const susPermisos = await retenerLaLectura(page, /\/api\/negocio\/permisos$/);
  await panel.getByRole("button", { name: texto("talento.integrantes.seguir") }).click();
  await susPermisos.llego;
  expect(await aLaMano(panel, ["talento.integrantes.seguir"])).toEqual([0]);
  susPermisos.soltar();

  // Con el código dado, invita a la encargada de ese local.
  await panel.getByLabel(texto("talento.integrantes.correo")).fill(encargada.email);
  await panel
    .getByLabel(texto("talento.integrantes.rol"))
    .selectOption({ label: texto("identidad.roles.encargado") });
  await panel.getByLabel(texto("talento.integrantes.local")).selectOption({ label: local });
  await revisarReglasVisuales(page, "invitar a alguien");
  await revisarConAxe(page, "invitar a alguien");
  const crear = panel.getByRole("button", { name: texto("talento.integrantes.crear_invitacion") });
  await crear.click();
  // Su app es nueva: todavía no da accesos, y la pantalla le dice desde qué día (RF-NEG-15).
  await expect(panel.getByRole("alert")).toHaveText(
    /Su app de códigos es nueva\..* \d{2}\/\d{2}\/\d{4} a las /,
  );
  await revisarReglasVisuales(page, "invitar con la app en espera");
  await revisarConAxe(page, "invitar con la app en espera");
  // Pasaron las horas: el mismo formulario, sin escribirlo otra vez.
  await alServidor("/__prueba/app-que-vale", { correo: duena.email });
  await crear.click();
  const enlace = ((await panel.getByText(`${ORIGEN}/invitacion#`).textContent()) ?? "").trim();
  const whatsapp = await panel
    .getByRole("link", { name: texto("talento.integrantes.whatsapp") })
    .getAttribute("href");
  expect(whatsapp).toContain(encodeURIComponent(enlace));
  await revisarReglasVisuales(page, "la invitación lista");
  await revisarConAxe(page, "la invitación lista");
  await panel.getByRole("button", { name: texto("talento.integrantes.cerrar") }).click();
  await expect(
    page
      .getByRole("list", { name: texto("talento.integrantes.invitaciones") })
      .getByRole("listitem"),
  ).toContainText([encargada.email]);

  // La encargada abre el enlace sin haber entrado: entra con Google y vuelve a la invitación.
  const suya = await otraPagina(browser);
  await googleFalso(suya, encargada);
  await suya.goto(enlace);
  await expect(
    suya.getByRole("heading", { level: 2, name: texto("identidad.invitacion.entrar_titulo") }),
  ).toBeVisible();
  // Una sola tarjeta centrada (EX-08): el título de la página y lo que sigue van dentro de ella, así
  // que empiezan en el mismo borde.
  const borde = async (l: Locator) => (await l.boundingBox())?.x ?? Number.NaN;
  const titulo = suya.getByRole("heading", {
    level: 1,
    name: texto("identidad.invitacion.titulo"),
  });
  expect(await borde(titulo)).toBe(
    await borde(
      suya.getByRole("heading", { level: 2, name: texto("identidad.invitacion.entrar_titulo") }),
    ),
  );
  await revisarReglasVisuales(suya, "la invitación sin entrar");
  await revisarConAxe(suya, "la invitación sin entrar");
  const conGoogle = suya.getByRole("button", { name: texto("talento.entrar.boton") });
  await revisarBotonDeGoogle(conGoogle, "la invitación sin entrar");
  await conGoogle.click();
  await expect(suya).toHaveURL(/\/invitacion$/);
  const ficha = suya.locator("dl");
  await expect(ficha).toContainText("Pollería del Equipo S.A.C.");
  await expect(ficha).toContainText(texto("identidad.roles.encargado"));
  await expect(ficha).toContainText(local);
  expect(await borde(titulo)).toBe(await borde(ficha));
  await revisarReglasVisuales(suya, "la invitación");
  await revisarConAxe(suya, "la invitación");
  await suya.getByRole("button", { name: texto("identidad.invitacion.aceptar") }).click();

  // Llega al Inicio del negocio (RF-TAL-58). En Mis avisos ve solo el de su local, y no ve su equipo.
  await expect(suya).toHaveURL(/\/negocio\/inicio$/);
  await expect(
    suya.getByRole("heading", { level: 1, name: texto("talento.inicio_del_negocio.titulo") }),
  ).toBeVisible();
  await expect(suya.getByText(texto("talento.inicio_del_negocio.abiertos"))).toBeVisible();
  await suya
    .getByRole("navigation")
    .getByRole("link", { name: texto("talento.avisos.titulo") })
    .click();
  await expect(suya.getByRole("row").filter({ hasText: avisoDelLocal })).toBeVisible();
  await expect(suya.getByRole("row").filter({ hasText: avisoDeLaCasa })).toHaveCount(0);
  await suya.getByRole("button", { name: texto("talento.menu.su_cuenta") }).click();
  await expect(suya.getByRole("link", { name: texto("talento.menu.mi_cuenta") })).toBeVisible();
  await expect(suya.getByRole("link", { name: texto("talento.integrantes.titulo") })).toHaveCount(
    0,
  );
  await suya.keyboard.press("Escape");

  // Si vuelve a abrir la invitación, ya aceptada, su botón la lleva a Inicio (RF-TAL-58).
  const otraVez = await suya.context().newPage();
  await otraVez.goto(enlace);
  await expect(
    otraVez.getByRole("link", { name: texto("identidad.invitacion.ir_a_inicio"), exact: true }),
  ).toHaveAttribute("href", "/negocio/inicio");
  await otraVez.close();

  // La dueña la ve en su equipo y la suspende.
  await page.reload();
  await personas
    .getByRole("button", { name: PERSONAS.encargadaEquipo.nombre, exact: true })
    .click();
  const detalle = page.getByRole("dialog", { name: PERSONAS.encargadaEquipo.nombre });
  await expect(detalle).toContainText(
    texto("talento.integrantes.rol_en_local", { rol: texto("identidad.roles.encargado"), local }),
  );
  await revisarReglasVisuales(page, "el detalle de una persona");
  await revisarConAxe(page, "el detalle de una persona");
  await detalle.getByRole("button", { name: texto("talento.integrantes.suspender") }).click();
  await expect(page.locator("#contenido").getByRole("status")).toHaveText(
    texto("talento.integrantes.suspendido", { nombre: PERSONAS.encargadaEquipo.nombre }),
  );
  await expect(personas).toContainText(texto("talento.integrantes.situacion.suspendida"));

  // Con dos personas, los roles largos y una suspendida, la tabla sigue entera a 375 px.
  expect(
    await personas.evaluate((t) => t.scrollWidth - (t.parentElement?.clientWidth ?? 0)),
  ).toBeLessThanOrEqual(0);
  await revisarReglasVisuales(page, "su equipo con dos personas");
  await revisarConAxe(page, "su equipo con dos personas");
  // En la computadora, donde sobra ancho, cada papel con su local se lee en un renglón.
  await page.setViewportSize({ width: 1280, height: 800 });
  const papel = personas.getByText(local, { exact: false });
  await expect.poll(async () => (await papel.boundingBox())?.height).toBeLessThan(32);
  await page.setViewportSize({ width: 375, height: 812 });

  // El mismo rol en dos locales: cada papel sigue siendo su renglón y, al volver a leer la lista, no queda
  // ninguno viejo. La prueba cambia la respuesta: le pone a la encargada los papeles de cada paso.
  const parecido = `${local} 2`;
  const otro = await api(page, "/api/negocio/locales", "POST", {
    opId: crypto.randomUUID(),
    nombre: parecido,
    direccion: "Jirón de Prueba 789",
    distrito: "Comas",
    zonaHoraria: "America/Lima",
  });
  expect(otro.estado, JSON.stringify(otro.datos)).toBe(201);
  // Con el mismo nombre no se suma: no se distinguirían (RF-TAL-32).
  const repetido = await api(page, "/api/negocio/locales", "POST", {
    opId: crypto.randomUUID(),
    nombre: local.toUpperCase(),
    direccion: "Jirón de Prueba 790",
    distrito: "Comas",
    zonaHoraria: "America/Lima",
  });
  expect(repetido.estado, JSON.stringify(repetido.datos)).toBe(409);
  const losDos = (
    await api<{ locales: { id: string; nombre: string }[] }>(page, "/api/negocio")
  ).datos.locales.filter((l) => l.nombre === local || l.nombre === parecido);
  expect(losDos.map((l) => l.nombre)).toEqual([local, parecido]);
  let susLocales = losDos.map((l) => l.id);
  await page.route(/\/api\/negocio\/integrantes\?/, async (ruta) => {
    const respuesta = await ruta.fetch();
    const lista = (await respuesta.json()) as {
      integrantes: { correo: string; roles: { localId: string | null }[] }[];
    };
    const suyos = lista.integrantes.find((i) => i.correo === encargada.email);
    const papel = suyos?.roles[0];
    if (suyos && papel) suyos.roles = susLocales.map((localId) => ({ ...papel, localId }));
    await ruta.fulfill({ response: respuesta, json: lista });
  });
  await page.reload();
  const susPapeles = filas
    .filter({ hasText: encargada.email })
    .getByRole("cell")
    .last()
    .locator("div");
  const encargadaEn = (nombre: string) =>
    texto("talento.integrantes.rol_en_local", {
      rol: texto("identidad.roles.encargado"),
      local: nombre,
    });
  await expect(susPapeles).toHaveText([encargadaEn(local), encargadaEn(parecido)]);
  // Ahora es de la casa matriz y nada más. Volver a la pestaña ya no lee la lista (RF-TAL-27): sumar otro
  // local la lee otra vez sin armar de nuevo la pantalla, que es donde quedaría un papel viejo.
  const casaMatriz = despues.datos.locales.find((l) => l.nombre !== local);
  susLocales = [casaMatriz?.id ?? ""];
  await page.getByRole("button", { name: texto("talento.integrantes.sumar_local") }).click();
  await panelDelLocal.getByLabel(texto("talento.integrantes.local_nombre")).fill("Local de Ate");
  await panelDelLocal.getByLabel(texto("talento.abrir.direccion")).fill("Calle de Prueba 12");
  await panelDelLocal.getByLabel(texto("talento.abrir.distrito")).fill("Ate");
  await panelDelLocal
    .getByRole("button", { name: texto("talento.integrantes.guardar_local") })
    .click();
  await expect(susPapeles).toHaveText([encargadaEn(casaMatriz?.nombre ?? "")]);
  await page.unroute(/\/api\/negocio\/integrantes\?/);

  // La pantalla siguiente de la encargada dice que ya no tiene acceso.
  await suya.getByRole("link", { name: avisoDelLocal }).click();
  await expect(
    suya.getByRole("heading", { level: 1, name: texto("talento.sin_acceso.titulo") }),
  ).toBeVisible();
  await expect(suya.getByRole("alert")).toHaveText(texto("talento.errores.ya_no_tiene_acceso"));
  await expect(
    suya.getByRole("link", { name: texto("talento.sin_acceso.elegir_otro") }),
  ).toBeVisible();
  // Y el Inicio que tenía guardado le dice lo mismo, sin ninguna cifra (RF-TAL-58).
  await suya.goto("/negocio/inicio");
  await expect(
    suya.getByRole("heading", { level: 1, name: texto("talento.sin_acceso.titulo") }),
  ).toBeVisible();
  await expect(suya.getByText(texto("talento.inicio_del_negocio.abiertos"))).toHaveCount(0);
});
