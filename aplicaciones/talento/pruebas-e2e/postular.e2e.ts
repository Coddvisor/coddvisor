// Talento R3 de punta a punta, en Chromium a 375 px: una persona arma su
// perfil y postula desde la ficha (RF-TAL-08), el negocio abre y responde
// (RF-TAL-12), y la persona retira su postulación y pide que la olviden
// (RF-TAL-09 y 16). Cada página nueva, sin faltas de axe en claro y en oscuro.
// También el foco: el de la hoja de postular y el de la pregunta de retirar.
//
// Lo que no es de la pantalla que se prueba se prepara por las rutas del
// servidor, desde la misma página y con su sesión: el aviso del negocio, su
// aprobación por una persona del equipo (con el código de su app) y, para el
// negocio, la postulación. Solo /__prueba/equipo va directo a la base de
// prueba: sumar a alguien al equipo lo hace el equipo fuera del servidor.
// Cada recorrido publica un puesto distinto: la lista pública del inicio, que
// revisa recorrido.e2e.ts, nombra cada tarjeta por su puesto.
import { codigoDelPaso, deBase32, pasoDe } from "@coddvisor/identidad/servidor";
import { rucDePrueba } from "@coddvisor/pais-pe";
import { texto } from "@coddvisor/textos/pruebas";
import { type Browser, expect, type Page, test } from "@playwright/test";
import { aLaMano, retenerLaLectura } from "./mientras-carga.ts";
import { ORIGEN, PERSONAS } from "./personas.ts";
import { revisar } from "./revisar.ts";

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

/** El Google falso: vuelve al servidor con un código de un solo uso de esa persona, o con que canceló. */
async function googleResponde(page: Page, perfil: Perfil | "cancela") {
  await page.unroute("https://accounts.google.com/**");
  await page.route("https://accounts.google.com/**", async (ruta) => {
    const pedido = new URL(ruta.request().url());
    const vuelta = new URL(pedido.searchParams.get("redirect_uri") ?? "");
    if (perfil === "cancela") vuelta.searchParams.set("error", "access_denied");
    else {
      const { codigo } = (await alServidor("/__prueba/codigo", perfil)) as { codigo: string };
      vuelta.searchParams.set("code", codigo);
    }
    vuelta.searchParams.set("state", pedido.searchParams.get("state") ?? "");
    await ruta.fulfill({ status: 302, headers: { location: vuelta.toString() } });
  });
}

/** Entra con el Google falso desde la entrada. */
async function entrarComo(page: Page, perfil: Perfil) {
  await googleResponde(page, perfil);
  await page.goto("/entrar");
  await page.getByRole("button", { name: texto("talento.entrar.boton") }).click();
  await expect(page).toHaveURL(/\/cuenta$/);
}

async function salir(page: Page) {
  await page.goto("/cuenta");
  await page.getByRole("button", { name: texto("talento.cuenta.salir") }).click();
  await expect(page).toHaveURL(`${ORIGEN}/`);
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

/**
 * Un negocio del Perú con un aviso visible: la dueña registra su negocio y
 * publica; su primer aviso entra en revisión y una persona del equipo, en su
 * propio navegador, lo aprueba. La dueña queda adentro, con su negocio activo.
 */
async function avisoVisible(
  browser: Browser,
  page: Page,
  duena: Perfil,
  equipoPerfil: Perfil,
  puesto: string,
): Promise<string> {
  await entrarComo(page, duena);
  await page.getByRole("link", { name: texto("talento.cuenta.abrir_negocio") }).click();
  await page.getByLabel(texto("talento.abrir.ruc")).fill(rucDePrueba());
  await page.getByLabel(texto("talento.abrir.razon_social")).fill("Pollería de Prueba S.A.C.");
  await page.getByLabel(texto("talento.abrir.direccion")).fill("Calle de Prueba 123");
  await page.getByLabel(texto("talento.abrir.distrito")).fill("San Juan de Lurigancho");
  await page.getByRole("button", { name: texto("talento.abrir.enviar") }).click();
  await expect(
    page.getByRole("region", { name: texto("talento.cuenta.su_negocio") }),
  ).toBeVisible();

  const negocio = await api<{ locales: { id: string }[] }>(page, "/api/negocio");
  const id = crypto.randomUUID();
  const guardado = await api(page, "/api/talento/avisos", "POST", {
    id,
    opId: crypto.randomUUID(),
    establecimientoId: negocio.datos.locales[0]?.id,
    oficio: "cocina",
    puesto,
    tareas: "Picar, lavar y ordenar la cocina.",
    pideExperiencia: false,
    opciones: [
      { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
      { sueldo: "60.00", unidad: "dia", horasPorSemana: 24, diasPorSemana: 6, personas: 2 },
    ],
  });
  expect(guardado.estado, JSON.stringify(guardado.datos)).toBe(201);
  const publicado = await api<{ situacion: string }>(
    page,
    `/api/talento/avisos/${id}/publicar`,
    "POST",
    { opId: crypto.randomUUID() },
  );
  expect(publicado.estado, JSON.stringify(publicado.datos)).toBe(200);
  expect(publicado.datos.situacion).toBe("en_revision");

  const equipo = await otraPagina(browser);
  await entrarComo(equipo, equipoPerfil);
  await alServidor("/__prueba/equipo", { correo: equipoPerfil.email });
  const app = await api<{ direccion: string }>(equipo, "/api/equipo/segundo-paso/app", "POST");
  expect(app.estado).toBe(201);
  const secreto = deBase32(new URL(app.datos.direccion).searchParams.get("secret") ?? "");
  const paso = await api(equipo, "/api/equipo/segundo-paso", "POST", {
    codigo: codigoDelPaso(secreto, pasoDe(Date.now())),
  });
  expect(paso.estado).toBe(204);
  // La carga del día trae la razón social: sin ella, el primer aviso de una empresa no se aprueba.
  await alServidor("/__prueba/razones-sociales", {});
  const cola = await api<{ casos: { id: string }[] }>(equipo, "/api/equipo/talento/revisiones");
  for (const caso of cola.datos.casos) {
    const r = await api(equipo, `/api/equipo/talento/revisiones/${caso.id}/resolver`, "POST", {
      decision: "aprobar",
    });
    expect(r.estado).toBe(200);
  }
  await equipo.context().close();
  return id;
}

const PERFIL = {
  nombre: "Lucía Ramos",
  fechaNacimiento: "1998-04-12",
  distrito: "San Juan de Lurigancho",
  celular: "987654321",
  presentacion: "Trabajé dos años en una pollería.",
  oficios: ["cocina"],
  experiencia: "Dos años en cocina.",
};

/** La persona entra, guarda su perfil completo y postula a la primera opción, por las rutas. */
async function postulaPorLasRutas(
  browser: Browser,
  persona: Perfil,
  aviso: string,
): Promise<string> {
  const page = await otraPagina(browser);
  await entrarComo(page, persona);
  const perfil = await api(page, "/api/talento/perfil", "PUT", {
    ...PERFIL,
    opId: crypto.randomUUID(),
    version: null,
  });
  expect(perfil.estado).toBe(200);
  const ficha = await api<{ numeroDeVersion: number; opciones: { id: string }[] }>(
    page,
    `/api/talento/publico/avisos/${aviso}`,
  );
  const cat = await api<{ consentimiento: { numero: number } }>(
    page,
    "/api/talento/publico/catalogos",
  );
  const r = await api<{ id: string }>(page, "/api/talento/postulaciones", "POST", {
    opId: crypto.randomUUID(),
    opcionId: ficha.datos.opciones[0]?.id,
    numeroDeVersion: ficha.datos.numeroDeVersion,
    consentimiento: cat.datos.consentimiento.numero,
  });
  expect(r.estado, JSON.stringify(r.datos)).toBe(201);
  await page.context().close();
  return r.datos.id;
}

test("RF-TAL-08: una persona arma su perfil desde el aviso y postula", async ({
  browser,
  page,
}) => {
  test.setTimeout(120_000);
  const aviso = await avisoVisible(
    browser,
    page,
    perfilDe(PERSONAS.duenaPostular),
    perfilDe(PERSONAS.equipoPostular),
    "Ayudante de cocina",
  );
  await salir(page);

  // 1. Sin cuenta, «Postular» lleva a entrar.
  await page.goto(`/trabajos/${aviso}`);
  // EX-19: el aviso que se publicó hoy lo dice con su frase, sin fecha.
  await expect(
    page.getByText(texto("talento.publico.publicado_hoy"), { exact: true }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/aviso\/[a-z0-9-]+-[2-9a-hjkmnp-z]{6}$/);
  const suFicha = page.url();
  await page.getByRole("button", { name: texto("talento.postular.boton") }).click();
  // La entrada dice a qué puesto va a postular (R30).
  await expect(page).toHaveURL(new RegExp(`/entrar\\?aviso=${aviso}$`));
  await expect(
    page.getByText(texto("talento.entrar.para_postular", { puesto: "Ayudante de cocina" })),
  ).toBeVisible();
  await revisar(page, "entrar-para-postular");

  // 2. Entra desde ahí: vuelve al aviso y, sin perfil, sigue al perfil sin tocar nada más.
  await googleResponde(page, perfilDe(PERSONAS.personaPostular));
  await page.getByRole("button", { name: texto("talento.entrar.boton") }).click();
  await expect(page).toHaveURL(new RegExp(`/perfil\\?aviso=${aviso}$`));
  // Volver atrás deja ver el aviso: no lo manda otra vez al perfil.
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(texto("talento.menu.mi_perfil"));
  await page.goBack();
  await expect(page).toHaveURL(suFicha);
  await expect(page.getByRole("button", { name: texto("talento.postular.boton") })).toBeEnabled();
  await page.getByRole("button", { name: texto("talento.postular.boton") }).click();
  await expect(page).toHaveURL(new RegExp(`/perfil\\?aviso=${aviso}$`));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(texto("talento.menu.mi_perfil"));
  await revisar(page, "perfil");

  // A medias se guarda, y marca lo que postular pide, con el foco en el primero.
  await page.getByLabel(texto("talento.perfil.nombre")).fill(PERFIL.nombre);
  await page.getByLabel(texto("talento.perfil.celular"), { exact: true }).fill("98x");
  await page.getByRole("button", { name: texto("talento.perfil.guardar") }).click();
  await expect(page.getByText(texto("talento.perfil.celular_no_vale"))).toBeVisible();
  await expect(page.getByLabel(texto("talento.perfil.celular"), { exact: true })).toBeFocused();
  await page.getByLabel(texto("talento.perfil.celular"), { exact: true }).fill("");
  await page.getByRole("button", { name: texto("talento.perfil.guardar") }).click();
  // Guardó bien: el aviso no es un error, va sin rojo.
  await expect(page.getByText(texto("talento.perfil.faltan"))).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
  // El distrito va antes que la fecha, como en la maqueta de R45.
  await expect(page.getByLabel(texto("talento.perfil.distrito"))).toBeFocused();
  await revisar(page, "perfil-faltan");

  // Lo escrito y no guardado no se pierde al salir y volver (EX-12): queda en la
  // memoria de la página, nunca en el navegador.
  await page.getByLabel(texto("talento.perfil.distrito")).fill(PERFIL.distrito);
  await page.getByRole("link", { name: texto("talento.perfil.volver_al_aviso") }).click();
  // La ficha del mismo aviso, en la dirección que se lee (RF-TAL-31).
  await expect(page).toHaveURL(suFicha);
  await page.getByRole("button", { name: texto("talento.postular.boton") }).click();
  await expect(page).toHaveURL(new RegExp(`/perfil\\?aviso=${aviso}$`));
  await expect(page.getByLabel(texto("talento.perfil.distrito"))).toHaveValue(PERFIL.distrito);
  await expect(page.getByLabel(texto("talento.perfil.nombre"))).toHaveValue(PERFIL.nombre);
  // El enrutador guarda dónde quedó la página (scrollRestoration); lo escrito, nunca.
  const guardado = await page.evaluate(() =>
    [localStorage, sessionStorage].flatMap((a) =>
      Array.from({ length: a.length }, (_, i) => a.getItem(a.key(i) ?? "") ?? ""),
    ),
  );
  expect(guardado.filter((v) => v.includes(PERFIL.distrito) || v.includes(PERFIL.nombre))).toEqual(
    [],
  );

  // Completo, vuelve al aviso. El celular se perdona con espacios (EX-13).
  await page.getByLabel(texto("talento.perfil.fecha_nacimiento")).fill(PERFIL.fechaNacimiento);
  await page.getByLabel(texto("talento.perfil.distrito")).fill(PERFIL.distrito);
  await page.getByLabel(texto("talento.perfil.celular"), { exact: true }).fill("987 654 321");
  await page.getByLabel(texto("talento.oficios.cocina")).check();
  await page.getByLabel(texto("talento.perfil.presentacion")).fill(PERFIL.presentacion);
  await page.getByRole("button", { name: texto("talento.perfil.guardar") }).click();
  // La ficha del mismo aviso, en la dirección que se lee (RF-TAL-31).
  await expect(page).toHaveURL(suFicha);

  // 3. La hoja de postular ya está abierta (R30): se lleva a la vista, con el foco en su título y su anillo.
  const tituloDeLaHoja = page.getByRole("heading", {
    name: texto("talento.postular.titulo", { puesto: "Ayudante de cocina" }),
  });
  await expect(tituloDeLaHoja).toBeFocused();
  await expect(tituloDeLaHoja).toBeInViewport();
  expect(await tituloDeLaHoja.evaluate((e) => getComputedStyle(e).outlineStyle)).not.toBe("none");
  // Elegir una opción y aceptar el consentimiento vigente.
  await page.getByRole("button", { name: texto("talento.postular.enviar") }).click();
  await expect(page.getByText(texto("talento.postular.elija_opcion"))).toBeVisible();
  await expect(page.getByText(texto("talento.postular.acepte"))).toBeVisible();
  await expect(page.getByRole("radio").first()).toBeFocused();
  await revisar(page, "postular-faltan");
  await page.getByRole("radio").first().check();
  await page.getByLabel(texto("talento.consentimiento.v2")).check();
  // Enviada, pasa a la página de su postulación. Mientras esa página carga, el
  // botón sigue enviando: no manda una segunda postulación.
  const suPostulacion = await retenerLaLectura(
    page,
    /\/api\/talento\/mis-postulaciones\/[0-9a-f-]{36}$/,
  );
  await page.getByRole("button", { name: texto("talento.postular.enviar") }).click();
  await suPostulacion.llego;
  expect(await aLaMano(page, ["talento.postular.enviar"])).toEqual([0]);
  suPostulacion.soltar();

  // 4. En qué va: enviada, con su línea de tiempo y lo que envió.
  await expect(page).toHaveURL(/\/mis-postulaciones\/[0-9a-f-]{36}$/);
  await expect(page.getByText(texto("talento.situacion_persona.enviada"))).toBeVisible();
  await expect(
    page.getByRole("list", { name: texto("talento.mis_postulaciones.que_paso") }),
  ).toContainText(texto("talento.eventos.enviada"));
  await expect(
    page.getByRole("region", { name: texto("talento.mis_postulaciones.lo_que_envio") }),
  ).toContainText(PERFIL.nombre);
  await revisar(page, "mi-postulacion");

  // 5. Su lista, con su cupo. Volver a postular al mismo aviso lo dice en palabras.
  await page.getByRole("link", { name: texto("talento.mis_postulaciones.volver") }).click();
  await expect(page.getByText(/1 de 12/)).toBeVisible();
  // Desde R12, cada postulación es una fila que se toca entera: su enlace se llama como el puesto.
  await expect(page.getByRole("link", { name: "Ayudante de cocina" })).toBeVisible();
  await revisar(page, "mis-postulaciones");
  await page.goto(`/trabajos/${aviso}`);
  await page.getByRole("button", { name: texto("talento.postular.boton") }).click();
  await page.getByRole("radio").first().check();
  await page.getByLabel(texto("talento.consentimiento.v2")).check();
  await page.getByRole("button", { name: texto("talento.postular.enviar") }).click();
  await expect(page.getByRole("alert")).toContainText(texto("talento.errores.ya_postulo"));

  // Quien vuelve de entrar y ya había postulado lo lee en la ficha, sin que se abra la hoja (R30).
  await page.goto(`/trabajos/${aviso}?postular=1`);
  await expect(page).toHaveURL(suFicha);
  await expect(page.getByRole("alert")).toContainText(texto("talento.errores.ya_postulo"));
  await expect(
    page.getByRole("alert").getByRole("link", {
      name: texto("talento.postular.ver_mis_postulaciones"),
    }),
  ).toBeVisible();
  await expect(tituloDeLaHoja).toHaveCount(0);
  await expect(page.getByRole("button", { name: texto("talento.postular.boton") })).toBeEnabled();
});

test("RF-TAL-08 y RF-TAL-01: sin cuenta, Postular, entrar, la hoja abierta en el mismo aviso", async ({
  browser,
  page,
}) => {
  test.setTimeout(120_000);
  const puesto = "Ayudante de panadería";
  const persona = perfilDe(PERSONAS.personaVolver);
  const aviso = await avisoVisible(
    browser,
    page,
    perfilDe(PERSONAS.duenaVolver),
    perfilDe(PERSONAS.equipoVolver),
    puesto,
  );
  // La persona ya tiene su perfil completo, pero no ha entrado en este navegador.
  const antes = await otraPagina(browser);
  await entrarComo(antes, persona);
  const guardado = await api(antes, "/api/talento/perfil", "PUT", {
    ...PERFIL,
    opId: crypto.randomUUID(),
    version: null,
  });
  expect(guardado.estado).toBe(200);
  await antes.context().close();
  await salir(page);

  await page.goto(`/trabajos/${aviso}?de=cartel`);
  await expect(page).toHaveURL(/\/aviso\/.+\?de=cartel$/);
  await page.getByRole("button", { name: texto("talento.postular.boton") }).click();
  const diceElPuesto = page.getByText(texto("talento.entrar.para_postular", { puesto }));
  await expect(diceElPuesto).toBeVisible();

  // Tocar «Busco trabajo», la píldora del lado en que ya está, no le hace perder el aviso.
  await page.getByRole("link", { name: texto("talento.entrar.persona") }).click();
  await expect(page).toHaveURL(new RegExp(`/entrar\\?aviso=${aviso}$`));
  await expect(diceElPuesto).toBeVisible();

  // Si cancela en Google, la entrada lo dice sin perder el aviso, y el mismo botón reintenta.
  await googleResponde(page, "cancela");
  await page.getByRole("button", { name: texto("talento.entrar.boton") }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`/entrar\\?aviso=${aviso}&error=`));
  await expect(diceElPuesto).toBeVisible();

  // La hoja se abre sola, con el foco en su título. Abrirla no envía nada.
  const enviadas: string[] = [];
  page.on("request", (r) => {
    if (r.method() === "POST" && r.url().endsWith("/api/talento/postulaciones"))
      enviadas.push(r.url());
  });
  await googleResponde(page, persona);
  await page.getByRole("button", { name: texto("talento.entrar.boton") }).click();
  await expect(page).toHaveURL(/\/aviso\/[a-z0-9-]+-[2-9a-hjkmnp-z]{6}$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(puesto);
  const hoja = page.getByRole("heading", {
    name: texto("talento.postular.titulo", { puesto }),
  });
  await expect(hoja).toBeFocused();
  await revisar(page, "volver-a-postular");
  expect(enviadas).toEqual([]);

  // Cerrada con «Cerrar», queda cerrada, también al recargar.
  await page.getByRole("button", { name: texto("talento.postular.cerrar") }).click();
  await expect(hoja).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("button", { name: texto("talento.postular.boton") })).toBeEnabled();
  await expect(hoja).toHaveCount(0);
});

test("RF-TAL-01: una entrada con una dirección en lugar del aviso termina en su cuenta", async ({
  page,
}) => {
  await googleResponde(page, perfilDe(PERSONAS.enlaceMalo));
  for (const malo of ["//malo.example", "https%3A%2F%2Fmalo.example", "%5C%5Cmalo.example"]) {
    await page.goto(`/entrar?aviso=${malo}`);
    await expect(page.getByText(texto("talento.entrar.texto"))).toBeVisible();
    await expect(page).toHaveURL(/\/entrar$/);
  }
  await page.getByRole("button", { name: texto("talento.entrar.boton") }).click();
  await expect(page).toHaveURL(/\/cuenta$/);
});

test("RF-TAL-12: el negocio ve la lista sin datos personales, abre una postulación y responde", async ({
  browser,
  page,
}) => {
  test.setTimeout(120_000);
  const duena = perfilDe(PERSONAS.duenaResponder);
  const aviso = await avisoVisible(
    browser,
    page,
    duena,
    perfilDe(PERSONAS.equipoResponder),
    "Cocinera de turno noche",
  );
  await postulaPorLasRutas(browser, perfilDe(PERSONAS.personaResponder), aviso);

  // 1. Desde su aviso, a quienes postulan: sin nombre, y avisa que abrir gasta una lectura.
  await page.goto(`/avisos/${aviso}`);
  await page.getByRole("link", { name: texto("talento.postulantes.ver") }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Cocinera de turno noche");
  await expect(page.getByText(texto("talento.postulantes.gasta"))).toBeVisible();
  await expect(page.getByText(PERFIL.nombre)).toHaveCount(0);
  await expect(page.getByText(texto("talento.postulantes.espera_hoy"))).toBeVisible();
  await revisar(page, "quienes-postulan");

  // 2. La abre: ve lo que envió la persona, nunca su celular ni su fecha de nacimiento.
  // Su título, que dice cuándo llegó, la abre igual que su botón «Abrir».
  await page
    .getByRole("link", { name: texto("talento.postulantes.tarjeta_hoy"), exact: true })
    .click();
  await expect(page).toHaveURL(/\/postulaciones\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { name: PERFIL.nombre })).toBeVisible();
  await expect(page.getByText(PERFIL.celular)).toHaveCount(0);
  await expect(page.getByText(PERFIL.fechaNacimiento)).toHaveCount(0);
  // La ficha nombra el puesto.
  await expect(
    page
      .getByRole("dialog", { name: texto("talento.postulantes.ficha") })
      .getByText("Cocinera de turno noche"),
  ).toBeVisible();
  await revisar(page, "postulacion-del-negocio");

  // 3. «Esta vez no» pide un motivo de la lista, y se puede cerrar sin responder.
  await page
    .getByRole("button", { name: texto("talento.postulante.esta_vez_no"), exact: true })
    .click();
  await page.getByRole("button", { name: texto("talento.postulante.cancelar") }).click();
  await expect(
    page.getByRole("button", { name: texto("talento.postulante.enviar_no") }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: texto("talento.postulante.esta_vez_no"), exact: true })
    .click();
  await page.getByRole("button", { name: texto("talento.postulante.enviar_no") }).click();
  await expect(page.getByText(texto("talento.postulante.elija_motivo"))).toBeVisible();
  await expect(page.getByRole("radio").first()).toBeFocused();
  // Sin experiencia en el aviso, ese motivo no se ofrece.
  await expect(page.getByLabel(texto("talento.motivos.experiencia"))).toHaveCount(0);
  await revisar(page, "esta-vez-no");
  await page.getByLabel(texto("talento.motivos.otra_persona")).check();
  // Respondida, la página vuelve a leer en qué va. Mientras tanto, las respuestas
  // siguen esperando: no sale otra con la versión de antes.
  const enQueVa = await retenerLaLectura(
    page,
    /\/api\/talento\/negocio\/postulaciones\/[0-9a-f-]{36}\/seguimiento$/,
  );
  await page.getByRole("button", { name: texto("talento.postulante.enviar_no") }).click();
  await enQueVa.llego;
  expect(
    await aLaMano(page, ["talento.postulante.me_interesa", "talento.postulante.esta_vez_no"]),
  ).toEqual([0, 0]);
  enQueVa.soltar();
  await expect(page.getByText(texto("talento.postulante.respondida"))).toBeVisible();
  await expect(
    page
      .getByRole("dialog", { name: texto("talento.postulantes.ficha") })
      .getByText(texto("talento.situacion_negocio.esta_vez_no"), { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: texto("talento.postulante.me_interesa"), exact: true }),
  ).toHaveCount(0);

  // 4. Volver a la lista: ya respondida, y abierta antes (releer hoy no gasta otra).
  await page.getByRole("button", { name: texto("talento.postulantes.cerrar_ficha") }).click();
  await expect(page.getByRole("tabpanel")).toContainText(
    texto("talento.postulantes.nadie_en_la_etapa"),
  );
  await page.getByRole("tab", { name: texto("talento.postulantes.etapa.esta_vez_no") }).click();
  await expect(page.getByRole("tabpanel").getByRole("link").first()).toHaveText(PERFIL.nombre);
  await expect(page.getByText(texto("talento.postulantes.gasta"))).toHaveCount(0);
});

test("RF-TAL-09 y RF-TAL-16: la persona retira su postulación con confirmación y pide que la olviden", async ({
  browser,
  page,
}) => {
  test.setTimeout(120_000);
  const persona = perfilDe(PERSONAS.personaRetirar);
  const delEquipo = perfilDe(PERSONAS.equipoRetirar);
  const aviso = await avisoVisible(
    browser,
    page,
    perfilDe(PERSONAS.duenaRetirar),
    delEquipo,
    "Ayudante de limpieza",
  );
  await salir(page);
  const id = await postulaPorLasRutas(browser, persona, aviso);

  // 1. Retirar pregunta antes, con el foco en «Volver», que no cambia nada. Al
  // cerrarla, por Escape o por «Volver», el foco vuelve a «Retirar».
  await entrarComo(page, persona);
  await page.goto(`/mis-postulaciones/${id}`);
  const retirar = page.getByRole("button", { name: texto("talento.mis_postulaciones.retirar") });
  await retirar.click();
  const pregunta = page.getByRole("dialog", {
    name: texto("talento.mis_postulaciones.retirar_titulo"),
  });
  const volver = pregunta.getByRole("button", {
    name: texto("talento.mis_postulaciones.volver_sin_cambios"),
  });
  await expect(pregunta).toContainText(texto("talento.mis_postulaciones.retirar_texto"));
  await expect(volver).toBeFocused();
  // Con ancho tope y la página de atrás oscurecida.
  const medidas = await pregunta.evaluate((d) => ({
    ancho: d.getBoundingClientRect().width,
    pantalla: window.innerWidth,
    velo: getComputedStyle(d, "::backdrop").backgroundColor,
    opacidad: getComputedStyle(d, "::backdrop").opacity,
  }));
  expect(medidas.ancho).toBeLessThan(medidas.pantalla);
  expect(medidas.velo).not.toMatch(/^(rgba\(0, 0, 0, 0\)|transparent)$/);
  expect(Number(medidas.opacidad)).toBeGreaterThan(0);
  expect(Number(medidas.opacidad)).toBeLessThan(1);
  await revisar(page, "retirar");
  await page.keyboard.press("Escape");
  await expect(pregunta).toHaveCount(0);
  await expect(retirar).toBeFocused();
  await retirar.click();
  await expect(volver).toBeFocused();
  await volver.click();
  await expect(pregunta).toHaveCount(0);
  await expect(retirar).toBeFocused();
  await expect(page.getByText(texto("talento.situacion_persona.enviada"))).toBeVisible();

  // 2. Confirmada: queda retirada, sin sus datos, y ya no ofrece retirarla.
  await page.getByRole("button", { name: texto("talento.mis_postulaciones.retirar") }).click();
  await pregunta
    .getByRole("button", { name: texto("talento.mis_postulaciones.retirar_si") })
    .click();
  await expect(page.getByText(texto("talento.situacion_persona.retirada"))).toBeVisible();
  await expect(
    page.getByRole("list", { name: texto("talento.mis_postulaciones.que_paso") }),
  ).toContainText(texto("talento.eventos.retirada"));
  await expect(page.getByText(texto("talento.mis_postulaciones.sin_datos"))).toBeVisible();
  await expect(
    page.getByRole("button", { name: texto("talento.mis_postulaciones.retirar") }),
  ).toHaveCount(0);

  // 3. Olvidarme: dice qué se borra y qué no; confirmado, cierra la sesión.
  await page.goto("/cuenta");
  await page.getByRole("button", { name: texto("talento.olvidarme.boton") }).click();
  const olvidar = page.getByRole("dialog", { name: texto("talento.olvidarme.confirmar_titulo") });
  await expect(olvidar).toContainText(texto("talento.olvidarme.se_borra"));
  await expect(olvidar).toContainText(texto("talento.olvidarme.no_se_borra"));
  await revisar(page, "olvidarme");
  await olvidar.getByRole("button", { name: texto("talento.olvidarme.si") }).click();
  await expect(page).toHaveURL(`${ORIGEN}/`);
  await page.goto("/cuenta");
  await expect(page).toHaveURL(/\/entrar$/);

  // 4. Quien es del equipo de Coddvisor no se olvida desde aquí (CV072): se
  // dice dentro de la pregunta, que sigue abierta, y nada cambia.
  await entrarComo(page, delEquipo);
  await page.getByRole("button", { name: texto("talento.olvidarme.boton") }).click();
  await olvidar.getByRole("button", { name: texto("talento.olvidarme.si") }).click();
  await expect(olvidar.getByRole("alert")).toHaveText(texto("talento.errores.equipo_no_se_olvida"));
  await expect(page).toHaveURL(/\/cuenta$/);
  await olvidar
    .getByRole("button", { name: texto("talento.mis_postulaciones.volver_sin_cambios") })
    .click();
  await expect(page.getByRole("button", { name: texto("talento.olvidarme.boton") })).toBeFocused();
});

// El error por la edad pide corregir la fecha en el perfil, y lleva el enlace. El aviso, el perfil y la
// respuesta van simulados: aquí se prueba solo lo que ofrece la pantalla (la regla la prueba el servidor).
test("RF-TAL-08, EX-04: si la edad no alcanza, el error lleva a corregir la fecha en el perfil", async ({
  page,
}) => {
  const id = crypto.randomUUID();
  await page.route("**/api/talento/publico/avisos/puesto-de-la-edad", (ruta) =>
    ruta.fulfill({
      json: {
        id,
        puesto: "Puesto de la edad",
        oficio: "cocina",
        distrito: "Comas",
        publicadoEn: "2026-12-01T12:00:00Z",
        venceEn: "2027-01-15T12:00:00Z",
        direccion: "puesto-de-la-edad",
        numeroDeVersion: 1,
        tareas: "Ayudar en la cocina.",
        pideExperiencia: false,
        nombrePublico: "Negocio de Prueba",
        rucActivoYHabido: true,
        opciones: [
          {
            id: crypto.randomUUID(),
            sueldo: "1300.00",
            moneda: "PEN",
            unidad: "mes",
            horasPorSemana: 48,
            diasPorSemana: 6,
            personas: 1,
          },
        ],
      },
    }),
  );
  await page.route("**/api/talento/perfil", (ruta) =>
    ruta.fulfill({
      json: {
        perfil: {
          id: crypto.randomUUID(),
          nombre: "Persona de Prueba",
          fechaNacimiento: "2015-01-01",
          distrito: "Comas",
          celular: "987654321",
          presentacion: null,
          oficios: [],
          experiencia: null,
          version: 1,
        },
      },
    }),
  );
  await page.route("**/api/talento/postulaciones", (ruta) =>
    ruta.fulfill({ status: 422, json: { clave: "talento.errores.menor_de_edad" } }),
  );

  await page.goto("/aviso/puesto-de-la-edad");
  await page.getByRole("button", { name: texto("talento.postular.boton") }).click();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: texto("talento.postular.enviar") }).click();

  const error = page.getByRole("alert");
  await expect(error).toContainText(texto("talento.errores.menor_de_edad"));
  await expect(
    error.getByRole("link", { name: texto("talento.postular.ir_al_perfil") }),
  ).toBeVisible();
});
