// Mi negocio (RF-TAL-54, R46) en Chromium, contra el servidor de verdad: la ficha y su vista previa, lo que lee
// quien abre el aviso, el nombre y la frase que esperan al equipo, el RUC, los locales y a dónde lleva cada cosa.
import type { FichaDelNegocio, FichaPublica } from "@coddvisor/empleo/contratos";
import { rucDePrueba } from "@coddvisor/pais-pe";
import { texto } from "@coddvisor/textos/pruebas";
import { type Browser, expect, type Locator, type Page, test } from "@playwright/test";
import {
  alServidor,
  api,
  entrarComo,
  entrarComoEquipo,
  otraPagina,
  perfilDe,
  segundoPaso,
} from "./escenario.ts";
import { PERSONAS } from "./personas.ts";
import { revisar } from "./revisar.ts";

type Persona = (typeof PERSONAS)[keyof typeof PERSONAS];
const RUTA = "/api/talento/negocio/ficha";
const FRASE = "Ferretería de barrio con diez años en la zona.";

/** La dueña, con su negocio abierto. */
async function conNegocio(page: Page, duena: Persona, nombre: string, ruc = rucDePrueba()) {
  await entrarComo(page, perfilDe(duena));
  const r = await api(page, "/api/negocios", "POST", {
    opId: crypto.randomUUID(),
    nombre,
    empresa: { identificadorTributario: ruc, paisCodigo: "PE" },
    local: {
      nombre: "Local principal",
      direccion: "Jr. Los Pinos 880",
      distrito: "Comas",
      zonaHoraria: "America/Lima",
    },
  });
  expect(r.estado, JSON.stringify(r.datos)).toBe(201);
  return ruc;
}

/** Su primer aviso, enviado al equipo. */
async function enviarAviso(page: Page, puesto: string) {
  const { datos } = await api<{ locales: { id: string }[] }>(page, "/api/negocio");
  const id = crypto.randomUUID();
  const guardado = await api(page, "/api/talento/avisos", "POST", {
    id,
    opId: crypto.randomUUID(),
    establecimientoId: datos.locales[0]?.id,
    oficio: "caja",
    puesto,
    tareas: "Atender el mostrador.",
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

/** El equipo aprueba ese primer aviso, con la huella de la ficha que leyó. */
async function aprobar(equipo: Page, puesto: string) {
  await alServidor("/__prueba/razones-sociales", {});
  const cola = await api<{ casos: { id: string; puesto: string }[] }>(
    equipo,
    "/api/equipo/talento/revisiones",
  );
  const id = cola.datos.casos.find((c) => c.puesto === puesto)?.id;
  const caso = await api<{ huellaDeLaFicha: string | null }>(
    equipo,
    `/api/equipo/talento/revisiones/${id}`,
  );
  const { huellaDeLaFicha } = caso.datos;
  const r = await api(equipo, `/api/equipo/talento/revisiones/${id}/resolver`, "POST", {
    decision: "aprobar",
    ...(huellaDeLaFicha ? { huellaDeLaFicha } : {}),
  });
  expect(r.estado, JSON.stringify(r.datos)).toBe(200);
}

/** Guardar por la ruta, como lo haría otra persona que administra. */
async function guardarPorLaRuta(page: Page, cambios: Partial<FichaDelNegocio>) {
  const { datos: f } = await api<FichaDelNegocio>(page, RUTA);
  const r = await api<FichaDelNegocio>(page, RUTA, "PUT", {
    opId: crypto.randomUUID(),
    version: f.version,
    nombre: f.enEspera?.nombre ?? f.nombre,
    giro: f.giro,
    desdeAnio: f.desdeAnio,
    tamano: f.tamano,
    frase: f.enEspera?.frase ?? f.frase,
    ...cambios,
  });
  expect(r.estado, JSON.stringify(r.datos)).toBe(200);
  return r.datos;
}

const campo = (page: Page, clave: string) => page.getByLabel(texto(clave), { exact: true });
const tarjeta = (page: Page, clave: string) =>
  page.getByRole("region", { name: texto(clave), exact: true });
/** «Quién es el negocio», en el aviso. */
const quienEs = (page: Page) => tarjeta(page, "talento.negocio.quien_es");
/** La misma pieza en Mi negocio, bajo «Así ven su negocio quienes postulan» o «Así lo verán si el equipo lo aprueba». */
const vistaPrevia = (page: Page) =>
  tarjeta(page, "talento.negocio.vista").or(tarjeta(page, "talento.negocio.vista_espera"));
/** Lo que dice la pieza, sin el título de su tarjeta. */
const loQueDice = (pieza: Locator) =>
  pieza.evaluate((e) => {
    const copia = e.cloneNode(true) as HTMLElement;
    copia.querySelector("h2")?.remove();
    return copia.textContent;
  });
const guardar = (page: Page) =>
  page.getByRole("button", { name: texto("talento.negocio.guardar") }).click();
async function abrirMiNegocio(page: Page) {
  await page.goto("/negocio");
  await expect(
    page.getByRole("heading", { level: 1, name: texto("talento.negocio.titulo") }),
  ).toBeVisible();
}
/** El equipo abre, desde la cola, el cambio de ese negocio: puede haber otros esperando. */
async function abrirElCambio(equipo: Page, duena: Page, nombre: string) {
  const { datos } = await api<FichaDelNegocio>(duena, RUTA);
  await equipo.goto("/equipo");
  const fila = equipo.locator(`a[href="/equipo/ficha/${datos.enEspera?.id}"]`);
  await expect(fila).toHaveText(texto(nombre));
  await fila.click();
}
/** Lo que lee quien abre el aviso sin cuenta: los catálogos y la ficha pública se vuelven a pedir. */
async function abrirElAviso(browser: Browser, aviso: string) {
  const visita = await otraPagina(browser);
  await visita.goto(`/trabajos/${aviso}`);
  await expect(visita.getByRole("heading", { level: 1 })).toBeVisible();
  return visita;
}

test("RF-TAL-54, RF-TAL-06: de punta a punta: cambia el nombre y elige Ferretería; el aviso muestra solo lo segundo; el equipo aprueba y se ve el nombre", async ({
  page,
  browser,
}) => {
  test.setTimeout(120_000);
  const PUESTO = "Cajera de la ferretería";
  await conNegocio(page, PERSONAS.duenaMiNegocio, "Ferretería El Tornillo Feliz");
  const aviso = await enviarAviso(page, PUESTO);
  const equipo = await entrarComoEquipo(browser, PERSONAS.equipoMiNegocio);
  await aprobar(equipo, PUESTO);

  // Sin nada llenado, el aviso se ve como hoy.
  let visita = await abrirElAviso(browser, aviso);
  await expect(quienEs(visita)).toHaveCount(0);
  await visita.context().close();

  await abrirMiNegocio(page);
  await expect(page.getByText(texto("talento.negocio.lo_nuevo_espera"))).toBeVisible();
  // La vista previa cambia al escribir.
  await campo(page, "talento.negocio.nombre").fill("Ferretería El Tornillo");
  await campo(page, "talento.negocio.giro").selectOption("ferreteria");
  await campo(page, "talento.negocio.desde_anio").fill("2014");
  await campo(page, "talento.negocio.tamano").selectOption("de_uno_a_tres");
  await campo(page, "talento.negocio.frase").fill(FRASE);
  const datos = ["Ferretería", texto("talento.negocio.desde", { anio: "2014" }), "1 a 3 personas"];
  for (const t of ["Ferretería El Tornillo", FRASE, ...datos])
    await expect(vistaPrevia(page)).toContainText(t);
  await expect(campo(page, "talento.negocio.frase")).toHaveAccessibleDescription(
    new RegExp(texto("talento.negocio.letras_quedan.varias", { n: String(160 - FRASE.length) })),
  );
  const previa = await loQueDice(vistaPrevia(page));
  await guardar(page);
  await expect(page.getByText(texto("talento.negocio.guardado_espera"))).toBeVisible();

  // Lo que espera se dice, con lo que se ve hoy, y el formulario conserva lo nuevo.
  const espera = tarjeta(page, "talento.negocio.espera.titulo");
  for (const t of ["Ferretería El Tornillo Feliz", "Ferretería El Tornillo", FRASE])
    await expect(espera).toContainText(t);
  await expect(campo(page, "talento.negocio.nombre")).toHaveValue("Ferretería El Tornillo");
  await revisar(page, "Mi negocio, con un cambio en espera");

  visita = await abrirElAviso(browser, aviso);
  for (const t of ["Ferretería El Tornillo Feliz", ...datos])
    await expect(quienEs(visita)).toContainText(t);
  await expect(visita.getByRole("main")).not.toContainText(FRASE);
  await visita.context().close();

  // El equipo lee lo de antes y lo nuevo, y aprueba.
  await abrirElCambio(equipo, page, "talento.equipo.ficha.titulo");
  await expect(tarjeta(equipo, "talento.equipo.ficha.nombre")).toContainText(
    "Ferretería El Tornillo Feliz",
  );
  await expect(tarjeta(equipo, "talento.equipo.ficha.frase")).toContainText(FRASE);
  await expect(tarjeta(equipo, "talento.equipo.empresa.titulo")).toBeVisible();
  await revisar(equipo, "El cambio de nombre o de frase");
  await equipo
    .getByRole("button", { name: texto("talento.equipo.ficha.aprobar"), exact: true })
    .click();
  await expect(equipo.getByText(texto("talento.equipo.ficha.aprobado"))).toBeVisible();

  // Se ve en el aviso, y dice lo mismo que la vista previa, letra por letra.
  visita = await abrirElAviso(browser, aviso);
  await expect(quienEs(visita)).toContainText("Ferretería El Tornillo");
  expect(await loQueDice(quienEs(visita))).toBe(previa);
  await revisar(visita, "El aviso con quién es el negocio");
  await visita.context().close();

  await abrirMiNegocio(page);
  await expect(espera).toHaveCount(0);
  expect(await loQueDice(vistaPrevia(page))).toBe(previa);

  // Uno más, que se cancela: vuelve lo que se ve.
  await campo(page, "talento.negocio.nombre").fill("Otro nombre");
  await guardar(page);
  await expect(espera).toBeVisible();
  await espera.getByRole("button", { name: texto("talento.negocio.espera.cancelar") }).click();
  // Se dice arriba, donde estaba el botón, y recibe el foco: en el celular se ve sin buscarlo.
  const cancelado = page.getByText(texto("talento.negocio.espera.cancelado"));
  await expect(cancelado).toBeInViewport();
  await expect(page.locator(":focus")).toContainText(texto("talento.negocio.espera.cancelado"));
  await expect(espera).toHaveCount(0);
  await expect(campo(page, "talento.negocio.nombre")).toHaveValue("Ferretería El Tornillo");
  await equipo.context().close();
});

test("RF-TAL-54, RF-TAL-25: el equipo no aprueba con su motivo, y si el negocio lo cambió, lo vuelve a leer", async ({
  page,
  browser,
}) => {
  test.setTimeout(120_000);
  const PUESTO = "Cajero de la bodega";
  await conNegocio(page, PERSONAS.duenaCaso, "Bodega La Esquina");
  await guardarPorLaRuta(page, { frase: "Bodega de barrio." });
  await enviarAviso(page, PUESTO);
  const equipo = await entrarComoEquipo(browser, PERSONAS.equipoCaso);

  // El primer aviso trae la frase. Si el negocio la cambia después de leída, no se aprueba y se vuelve a leer.
  await alServidor("/__prueba/razones-sociales", {});
  await equipo.goto("/equipo");
  await equipo.getByRole("link", { name: PUESTO }).click();
  await expect(equipo.getByRole("main")).toContainText("Bodega de barrio.");
  await guardarPorLaRuta(page, { frase: "Bodega con pan caliente." });
  const aprobarElAviso = equipo.getByRole("button", { name: texto("talento.equipo.aprobar") });
  await aprobarElAviso.click();
  await expect(equipo.getByRole("alert")).toContainText(texto("talento.errores.lo_leido_cambio"));
  await expect(equipo.getByRole("main")).toContainText("Bodega con pan caliente.");
  await aprobarElAviso.click();
  await expect(equipo.getByText(texto("talento.equipo.resuelto_aprobado"))).toBeVisible();

  // Con el aviso aprobado, el nombre nuevo espera. Lo mismo: se resuelve lo que se leyó.
  await guardarPorLaRuta(page, { nombre: "Bodega Uno" });
  await abrirElCambio(equipo, page, "talento.equipo.ficha.cambia_nombre");
  const elNombre = tarjeta(equipo, "talento.equipo.ficha.nombre");
  await expect(elNombre).toContainText("Bodega Uno");
  await guardarPorLaRuta(page, { nombre: "Bodega Dos" });
  const noAprobar = equipo.getByRole("button", { name: texto("talento.equipo.ficha.no_aprobar") });
  const motivo = equipo.getByLabel(texto("talento.equipo.ficha.motivo"));
  // Sin motivo no se envía: ninguno viene puesto.
  await noAprobar.click();
  await expect(motivo).toBeFocused();
  await expect(motivo).toHaveAccessibleDescription(texto("talento.equipo.elija_motivo"));
  await motivo.selectOption("nombre_de_otro_negocio");
  await noAprobar.click();
  await expect(equipo.getByRole("alert")).toContainText(texto("talento.errores.lo_leido_cambio"));
  await expect(elNombre).toContainText("Bodega Dos");
  await motivo.selectOption("nombre_de_otro_negocio");
  await noAprobar.click();
  await expect(equipo.getByText(texto("talento.equipo.ficha.no_aprobado"))).toBeVisible();
  await equipo.context().close();

  // La dueña lee el motivo, y su nombre sigue siendo el de siempre.
  await abrirMiNegocio(page);
  const no = tarjeta(page, "talento.negocio.no_aprobado.titulo");
  await expect(no).toContainText(texto("talento.negocio.motivos.nombre_de_otro_negocio"));
  await expect(no).toContainText("Bodega Dos");
  await expect(campo(page, "talento.negocio.nombre")).toHaveValue("Bodega La Esquina");
  await revisar(page, "Mi negocio, con un cambio que no se aprobó");
});

test("RF-TAL-54, RF-TAL-04: con RUC de persona no hay nombre ni frase, ni en la vista previa ni en el aviso, y dicen lo mismo", async ({
  page,
  browser,
}) => {
  test.setTimeout(120_000);
  const PUESTO = "Ayudante de la bodega de Rosa";
  const ruc = await conNegocio(
    page,
    PERSONAS.duenaEnPersona,
    "Bodega de Rosa Quispe",
    rucDePrueba("personaNatural"),
  );
  await abrirMiNegocio(page);
  await expect(page.getByText(texto("talento.negocio.de_persona"))).toBeVisible();
  await expect(campo(page, "talento.negocio.frase")).toHaveCount(0);
  await campo(page, "talento.negocio.giro").selectOption("bodega");
  await campo(page, "talento.negocio.desde_anio").fill("2014");
  await guardar(page);
  await expect(page.getByText(texto("talento.negocio.guardado"))).toBeVisible();
  // Ella ve su número y que nadie más lo ve.
  await expect(tarjeta(page, "talento.negocio.ruc.titulo")).toContainText(ruc);
  await expect(page.getByText(texto("talento.negocio.ruc.lleva_dni"))).toBeVisible();

  const aviso = await enviarAviso(page, PUESTO);
  const equipo = await entrarComoEquipo(browser, PERSONAS.equipoEnPersona);
  await aprobar(equipo, PUESTO);
  await equipo.context().close();

  const visita = await abrirElAviso(browser, aviso);
  await expect(quienEs(visita)).toContainText(texto("talento.publico.negocio_persona"));
  await expect(quienEs(visita)).toContainText("Bodega o minimarket");
  await expect(visita.getByRole("main")).not.toContainText("Rosa Quispe");
  const enElAviso = await loQueDice(quienEs(visita));
  await visita.context().close();
  await abrirMiNegocio(page);
  expect(await loQueDice(vistaPrevia(page))).toBe(enElAviso);
  await revisar(page, "Mi negocio, con RUC de una persona");

  // RF-TAL-65: sin la etiqueta lee desde cuándo se mide, y que nunca saldrán cifras.
  const { datos: ficha } = await api<FichaDelNegocio>(page, RUTA);
  for (const t of [
    texto("talento.negocio.medicion.de_persona"),
    texto("talento.negocio.medicion.desde_varias", {
      n: String(ficha.medicion?.minimoDePersonas),
    }),
    texto("talento.negocio.ve.responde_persona"),
  ])
    await expect(page.getByRole("main")).toContainText(t);
  // De una persona, solo la etiqueta; los números no viajan ni se ven.
  await alServidor("/__prueba/como-responde", {
    correo: PERSONAS.duenaEnPersona.correo,
    porcentaje: 93,
    dias: 2,
    rapido: true,
  });
  await abrirMiNegocio(page);
  await expect(vistaPrevia(page)).toContainText(texto("talento.negocio.responde.rapido"));
  await expect(page.getByText(texto("talento.negocio.medicion.de_persona"))).toBeVisible();
  const conEtiqueta = await abrirElAviso(browser, aviso);
  await expect(quienEs(conEtiqueta)).toContainText(texto("talento.negocio.responde.rapido"));
  for (const donde of [quienEs(conEtiqueta), vistaPrevia(page)])
    await expect(donde).not.toContainText("93");
  await conEtiqueta.context().close();
});

test("RF-TAL-65, RF-TAL-54, EX-14: cómo responde: nada hasta que se puede medir, la cifra alta con su etiqueta y la baja sola, igual en el aviso y en Mi negocio", async ({
  page,
  browser,
}) => {
  test.setTimeout(120_000);
  const PUESTO = "Panadera del turno de la mañana";
  await conNegocio(page, PERSONAS.duenaConCifra, "Panadería Trigo Dorado");
  const aviso = await enviarAviso(page, PUESTO);
  const equipo = await entrarComoEquipo(browser, PERSONAS.equipoConCifra);
  await aprobar(equipo, PUESTO);
  await equipo.context().close();

  // Sin cifra ni ficha, el aviso no lleva la tarjeta, y Mi negocio dice desde cuándo sale.
  let visita = await abrirElAviso(browser, aviso);
  await expect(quienEs(visita)).toHaveCount(0);
  await visita.context().close();
  await abrirMiNegocio(page);
  await expect(vistaPrevia(page)).not.toContainText("Responde");
  const { datos } = await api<FichaDelNegocio>(page, RUTA);
  const falta = texto("talento.negocio.medicion.desde_varias", {
    n: String(datos.medicion?.minimoDePersonas),
  });
  await expect(page.getByRole("main")).toContainText(falta);
  // La lista de lo que se publica también lo nombra.
  await expect(tarjeta(page, "talento.negocio.ve.titulo")).toContainText(
    texto("talento.negocio.ve.responde"),
  );
  await revisar(page, "Mi negocio, todavía sin cifra");

  const RAPIDO = texto("talento.negocio.responde.rapido");
  for (const [medida, dice] of [
    [{ porcentaje: 93, dias: 2, rapido: true }, "Responde al 93% en 2 días"],
    [{ porcentaje: 40, dias: 6, rapido: false }, "Responde al 40% en 6 días"],
  ] as const) {
    await alServidor("/__prueba/como-responde", {
      correo: PERSONAS.duenaConCifra.correo,
      ...medida,
    });
    // El negocio no llenó su ficha: la tarjeta sale igual, con cómo responde.
    visita = await abrirElAviso(browser, aviso);
    await expect(quienEs(visita)).toContainText(dice);
    await expect(quienEs(visita).getByText(RAPIDO)).toHaveCount(medida.rapido ? 1 : 0);
    const enElAviso = await loQueDice(quienEs(visita));
    await revisar(visita, `el aviso: ${dice}`);
    await visita.context().close();
    await abrirMiNegocio(page);
    await expect(vistaPrevia(page)).toContainText(dice);
    expect(await loQueDice(vistaPrevia(page))).toBe(enElAviso);
    await expect(page.getByRole("main")).not.toContainText(falta);
  }
  await revisar(page, "Mi negocio, con su cifra");
});

test("RF-TAL-54: cada error sale junto a su campo, la segunda persona lee que cambió y conserva lo escrito, y sin red también", async ({
  page,
}) => {
  await conNegocio(page, PERSONAS.duenaDosPestanas, "Taller Quispe");
  await abrirMiNegocio(page);
  const anio = campo(page, "talento.negocio.desde_anio");
  const nombre = campo(page, "talento.negocio.nombre");
  const frase = campo(page, "talento.negocio.frase");
  const falla = async (de: typeof anio, clave: string, datos = {}) => {
    await guardar(page);
    await expect(de).toHaveAccessibleDescription(new RegExp(texto(clave, datos)));
    await expect(de).toBeFocused();
  };
  await anio.fill("14");
  await falla(anio, "talento.errores.ficha.anio_no_existe");
  await anio.fill("2999");
  await falla(anio, "talento.errores.ficha.anio_no_llega");
  await anio.fill("");
  await nombre.fill("");
  await falla(nombre, "talento.errores.ficha.nombre_vacio");
  await nombre.fill("n".repeat(121));
  await falla(nombre, "talento.errores.ficha.nombre_largo", { letras: "120" });
  await nombre.fill("Taller Quispe");
  await frase.fill("Llame al 987 654 321");
  await falla(frase, "talento.errores.ficha.frase_con_contacto");
  await frase.fill("f".repeat(161));
  await expect(frase).toHaveAccessibleDescription(
    new RegExp(texto("talento.negocio.letras_de_mas.una")),
  );
  await falla(frase, "talento.errores.ficha.frase_larga", { letras: "160" });
  await revisar(page, "Mi negocio, con un error en su campo");

  // Otra persona que administra guarda antes: lo escrito se queda, y se lee lo que hay hoy.
  await frase.fill("Taller de motos.");
  await guardarPorLaRuta(page, { giro: "taller", desdeAnio: 2020 });
  await guardar(page);
  const alerta = page.getByRole("alert");
  await expect(alerta).toContainText(texto("talento.errores.ficha.cambio"));
  await expect(alerta).toContainText("Taller");
  await expect(alerta).toContainText("2020");
  await expect(frase).toHaveValue("Taller de motos.");
  await campo(page, "talento.negocio.giro").selectOption("taller");

  // La respuesta se pierde: no se afirma que se guardó, lo escrito sigue ahí y repetir no guarda dos veces.
  await page.route(
    `**${RUTA}`,
    async (r) => {
      if (r.request().method() !== "PUT") return r.fallback();
      await r.fetch();
      await r.abort();
    },
    { times: 1 },
  );
  await guardar(page);
  await expect(alerta).toContainText(texto("talento.negocio.sin_red"));
  await expect(frase).toHaveValue("Taller de motos.");
  await guardar(page);
  await expect(page.getByText(texto("talento.negocio.guardado"))).toBeVisible();
  const { datos } = await api<FichaDelNegocio>(page, RUTA);
  expect(datos).toMatchObject({
    version: 2,
    giro: "taller",
    desdeAnio: null,
    frase: "Taller de motos.",
  });

  // Si la ficha no llega, no se muestra un formulario vacío.
  await page.route(`**${RUTA}`, (r) => r.abort());
  await page.goto("/negocio");
  await expect(page.getByRole("button", { name: texto("talento.error.reintentar") })).toBeVisible();
  await expect(nombre).toHaveCount(0);
});

test("RF-TAL-02, EX-22: se llama igual en el menú, en el título y en Mi cuenta; corregir el RUC sale solo a quien puede y vuelve a Mi negocio", async ({
  page,
}) => {
  await conNegocio(page, PERSONAS.duenaCorrigeEnMiNegocio, "Lavandería Luna");
  const NOMBRE = texto("talento.negocio.titulo");
  await page.goto("/cuenta");
  await tarjeta(page, "talento.cuenta.su_negocio").getByRole("link", { name: NOMBRE }).click();
  await expect(page).toHaveURL(/\/negocio$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(NOMBRE);

  // En el menú de la cuenta, del lado del negocio.
  await page.goto("/avisos");
  await page.getByRole("button", { name: texto("talento.menu.cuenta"), exact: true }).click();
  await page.getByRole("link", { name: NOMBRE, exact: true }).click();
  await expect(page).toHaveURL(/\/negocio$/);

  // Sus locales, con el enlace a donde se suman hoy, y qué ve cada quien.
  const locales = tarjeta(page, "talento.negocio.locales.titulo");
  await expect(locales).toContainText("Jr. Los Pinos 880");
  await expect(
    locales.getByRole("link", { name: texto("talento.negocio.locales.sumar") }),
  ).toHaveAttribute("href", "/negocio/equipo");
  const direccion = page
    .getByRole("row")
    .filter({ hasText: texto("talento.negocio.ve.direccion") })
    .getByRole("cell");
  // También en el teléfono es una tabla, con sus títulos a la vista (como la maqueta).
  for (const clave of ["dato", "quien_mira", "quien_acepto"])
    await expect(
      page.getByRole("columnheader", { name: texto(`talento.negocio.ve.${clave}`), exact: true }),
    ).toBeVisible();
  // Cada respuesta lleva delante a quién le toca: se ve cuando la tabla no cabe y va en filas.
  await expect(direccion).toHaveText([
    new RegExp(`${texto("talento.negocio.ve.quien_mira")}.*${texto("talento.negocio.ve.no")}$`),
    new RegExp(`${texto("talento.negocio.ve.quien_acepto")}.*${texto("talento.negocio.ve.si")}$`),
  ]);
  // Con la letra al doble, nada se sale de lado y las respuestas se siguen viendo (EX-18).
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  // Que se vea de verdad: lo que está en medio de cada respuesta es ella, no otra celda encima.
  for (const respuesta of await direccion.all()) {
    await respuesta.scrollIntoViewIfNeeded();
    const aLaVista = await respuesta.evaluate((e) => {
      const r = document.createRange();
      r.selectNodeContents(e);
      const c = [...r.getClientRects()].at(-1);
      if (!c) return false;
      const encima = document.elementFromPoint(c.x + c.width / 2, c.y + c.height / 2);
      return e.contains(encima);
    });
    expect(aLaVista, "la respuesta, con la letra al doble").toBe(true);
  }
  // Y el título no se parte a media palabra: sus iniciales le dejan el renglón.
  const ancho = await page
    .getByRole("heading", { level: 1 })
    .evaluate(
      (e) => e.getBoundingClientRect().width / Number.parseFloat(getComputedStyle(e).fontSize),
    );
  expect(ancho, "el título, en letras de ancho").toBeGreaterThan(5);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "";
  });

  const elRuc = tarjeta(page, "talento.negocio.ruc.titulo");
  await expect(elRuc).toContainText(texto("talento.negocio.ruc.sin_revisar"));
  await elRuc.getByRole("link", { name: texto("talento.cuenta.corregir_ruc") }).click();
  const bueno = rucDePrueba();
  await page.getByLabel(texto("talento.corregir_ruc.campo")).fill(bueno);
  await page.getByRole("button", { name: texto("talento.corregir_ruc.guardar") }).click();
  await expect(page).toHaveURL(/\/negocio$/);
  await expect(elRuc).toContainText(bueno);

  // Enviado un aviso, ya no se ofrece.
  await enviarAviso(page, "Planchadora");
  await abrirMiNegocio(page);
  await expect(elRuc).toContainText(texto("talento.publico.insignia"));
  await expect(elRuc.getByRole("link")).toHaveCount(0);

  // Cada situación del RUC dice qué hacer.
  const { datos } = await api<FichaDelNegocio>(page, RUTA);
  const con = async (cambios: Partial<FichaDelNegocio>) => {
    await page.unroute(`**${RUTA}`);
    await page.route(`**${RUTA}`, (r) => r.fulfill({ json: { ...datos, ...cambios } }));
    await abrirMiNegocio(page);
  };
  for (const [situacion, que, hacer] of [
    ["no_habido", "talento.negocio.ruc.no_activo", "talento.negocio.ruc.no_activo_texto"],
    ["de_baja", "talento.negocio.ruc.no_activo", "talento.negocio.ruc.no_activo_texto"],
    ["no_existe", "talento.negocio.ruc.no_existe", "talento.negocio.ruc.no_existe_texto"],
  ] as const) {
    await con({ ruc: { ...datos.ruc, situacion } });
    await expect(elRuc, situacion).toContainText(texto(que));
    await expect(elRuc, situacion).toContainText(texto(hacer));
    await expect(vistaPrevia(page), situacion).not.toContainText(texto("talento.publico.insignia"));
  }

  // El encargado la ve sin cómo cambiarla, y el número de una persona no le llega.
  await con({
    puedeCambiar: false,
    // Un cambio en espera no se le muestra como si ya se viera.
    enEspera: { id: crypto.randomUUID(), nombre: "Nombre en espera", frase: null, desde: "" },
    ruc: { numero: null, razonSocial: null, situacion: "activo_y_habido", esDePersona: true },
  });
  await expect(page.getByText(texto("talento.negocio.solo_quien_administra"))).toBeVisible();
  await expect(elRuc).toContainText(texto("talento.negocio.ruc.solo_quien_administra"));
  await expect(elRuc).not.toContainText(bueno);
  await expect(page.getByRole("main")).not.toContainText("Nombre en espera");
  const principal = page.getByRole("main");
  for (const papel of ["textbox", "combobox", "button"] as const)
    await expect(principal.getByRole(papel), papel).toHaveCount(0);
  await expect(
    principal.getByRole("link", { name: texto("talento.negocio.locales.sumar") }),
  ).toHaveCount(0);
  await revisar(page, "Mi negocio, para quien no lo administra");
});

test("RF-TAL-54, EX-18: Mi negocio y el aviso con 120 letras de nombre y 160 de frase, a 360 y a 1280 px", async ({
  page,
}) => {
  await conNegocio(page, PERSONAS.duenaFichaAlLimite, "Negocio al límite");
  const nombre = `${"Ferretería y materiales ".repeat(4).slice(0, 80)}${"n".repeat(40)}`;
  const frase = `${"Con todo para su casa. ".repeat(6).slice(0, 120)}${"f".repeat(40)}`;
  const { datos } = await api<FichaDelNegocio>(page, RUTA);
  await page.route(`**${RUTA}`, (r) =>
    r.fulfill({
      json: {
        ...datos,
        nombre,
        frase,
        giro: "restaurante",
        tamano: "mas_de_cincuenta",
        desdeAnio: 1999,
        enEspera: { id: crypto.randomUUID(), nombre, frase, desde: new Date().toISOString() },
        ruc: { ...datos.ruc, situacion: "activo_y_habido", razonSocial: "R".repeat(80) },
      } satisfies FichaDelNegocio,
    }),
  );
  await abrirMiNegocio(page);
  const nadaSeSale = async (donde: string) => {
    for (const width of [360, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      const mide = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(mide, `${donde}, a ${width} px`).toBeLessThanOrEqual(width);
    }
  };
  await expect(vistaPrevia(page)).toContainText(frase);
  await nadaSeSale("Mi negocio");
  const id = crypto.randomUUID();
  await page.route(`**/api/talento/publico/avisos/${id}`, (r) =>
    r.fulfill({
      json: {
        id,
        direccion: id,
        puesto: "Ayudante",
        tareas: "Ayudar.",
        oficio: "cocina",
        pideExperiencia: false,
        distrito: "Comas",
        nombrePublico: nombre,
        razonSocial: "R".repeat(80),
        rucActivoYHabido: true,
        numeroDeVersion: 1,
        publicadoEn: new Date().toISOString(),
        venceEn: new Date(Date.now() + 86_400_000).toISOString(),
        opciones: [],
        negocio: { giro: "restaurante", desdeAnio: 1999, tamano: "mas_de_cincuenta", frase },
      } as unknown as FichaPublica,
    }),
  );
  await page.goto(`/aviso/${id}`);
  await expect(quienEs(page)).toContainText(frase);
  await nadaSeSale("el aviso");
});

test("RF-TAL-54, EX-08: como la maqueta: los campos de dos en dos, la ficha a su lado y «Guardar cambios» al final", async ({
  page,
}) => {
  await conNegocio(page, PERSONAS.duenaComoLaMaqueta, "Panadería Trigo Dorado");
  await page.setViewportSize({ width: 1440, height: 900 });
  await abrirMiNegocio(page);
  const caja = async (l: Locator) => {
    const b = await l.boundingBox();
    if (!b) throw new Error("no se ve");
    return { ...b, fin: b.y + b.height };
  };
  const main = page.getByRole("main");
  // Sin nada llenado, la vista previa dice cómo llenarla, y no inventa nada.
  await expect(main).toContainText(texto("talento.negocio.vista_por_llenar"));
  await expect(vistaPrevia(page)).toContainText("Comas");
  await campo(page, "talento.negocio.giro").selectOption("panaderia");
  await campo(page, "talento.negocio.desde_anio").fill("2006");
  await campo(page, "talento.negocio.tamano").selectOption("de_cuatro_a_diez");
  await expect(main).not.toContainText(texto("talento.negocio.vista_por_llenar"));
  const etiquetas = vistaPrevia(page).getByRole("list", {
    name: texto("talento.negocio.mas_datos"),
  });
  await expect(etiquetas.getByRole("listitem")).toHaveText([
    texto("talento.negocio.desde", { anio: "2006" }),
    "4 a 10 personas",
  ]);

  const [nombre, giro, anio, tamano] = await Promise.all(
    ["nombre", "giro", "desde_anio", "tamano"].map((c) =>
      caja(campo(page, `talento.negocio.${c}`)),
    ),
  );
  if (!nombre || !giro || !anio || !tamano) throw new Error("faltan campos");
  expect(Math.abs(giro.y - nombre.y)).toBeLessThan(4);
  expect(giro.x).toBeGreaterThan(nombre.x + nombre.width);
  expect(Math.abs(tamano.y - anio.y)).toBeLessThan(4);
  // La ficha y «Qué ve cada persona», al lado; la ficha empieza con el título de la página.
  const previa = await caja(vistaPrevia(page));
  const ve = await caja(tarjeta(page, "talento.negocio.ve.titulo"));
  expect(previa.x).toBeGreaterThan(giro.x + giro.width);
  expect(previa.y).toBeLessThan((await caja(page.getByRole("heading", { level: 1 }))).fin);
  expect(ve.x).toBe(previa.x);
  const boton = page.getByRole("button", { name: texto("talento.negocio.guardar") });
  const ruc = tarjeta(page, "talento.negocio.ruc.titulo");
  expect((await caja(boton)).y).toBeGreaterThan((await caja(ruc)).fin);

  // En el teléfono, de uno en uno, y la ficha después de guardar.
  await page.setViewportSize({ width: 375, height: 812 });
  expect((await caja(campo(page, "talento.negocio.giro"))).y).toBeGreaterThan(
    (await caja(campo(page, "talento.negocio.nombre"))).fin,
  );
  expect((await caja(vistaPrevia(page))).y).toBeGreaterThan((await caja(boton)).fin);
  await revisar(page, "Mi negocio, como la maqueta");
});

test("RF-TAL-54, RF-TAL-07, RF-TAL-18: uno de sus avisos sale igual que en la lista, sin enlace ni el nombre del negocio, solo si está a la vista y no para el vendedor", async ({
  page,
  browser,
}) => {
  test.setTimeout(120_000);
  const NOMBRE = "Panadería La Espiga Nueva";
  const PUESTO = "Ayudante de la panadería La Espiga";
  await conNegocio(page, PERSONAS.duenaConAvisoALaVista, NOMBRE);
  await enviarAviso(page, PUESTO);
  const unoDeSusAvisos = tarjeta(page, "talento.negocio.uno_de_sus_avisos");
  // En revisión todavía no lo ve nadie: el bloque no está, y nada dice que falta.
  await abrirMiNegocio(page);
  await expect(tarjeta(page, "talento.negocio.ve.titulo")).toBeVisible();
  await expect(unoDeSusAvisos).toHaveCount(0);

  const equipo = await entrarComoEquipo(browser, PERSONAS.equipoConAvisoALaVista);
  await aprobar(equipo, PUESTO);
  // Un borrador más nuevo no toma su lugar.
  const { datos } = await api<{ locales: { id: string }[] }>(page, "/api/negocio");
  const borrador = await api(page, "/api/talento/avisos", "POST", {
    id: crypto.randomUUID(),
    opId: crypto.randomUUID(),
    establecimientoId: datos.locales[0]?.id,
    oficio: "caja",
    puesto: "Un borrador que nadie ve",
    tareas: "",
    pideExperiencia: false,
    opciones: [
      { sueldo: null, unidad: null, horasPorSemana: null, diasPorSemana: null, personas: null },
    ],
  });
  expect(borrador.estado, JSON.stringify(borrador.datos)).toBe(201);

  await abrirMiNegocio(page);
  const muestra = unoDeSusAvisos.getByRole("article");
  await expect(muestra).toContainText(PUESTO);
  await expect(unoDeSusAvisos).not.toContainText(NOMBRE);
  await expect(unoDeSusAvisos.getByRole("link")).toHaveCount(0);
  const visita = await otraPagina(browser);
  await visita.goto("/");
  const enLaLista = visita.getByRole("article").filter({ hasText: PUESTO });
  await expect(enLaLista).toBeVisible();
  // Lo mismo, letra por letra, menos «Ver el aviso»: aquí no lleva a nada, y parecería un enlace.
  const verElAviso = texto("talento.avisos.abrir");
  await expect(muestra).not.toContainText(verElAviso);
  expect(await muestra.textContent()).toBe(
    (await enLaLista.textContent())?.replace(verElAviso, ""),
  );

  // Va al final de lo que va al lado, y en el teléfono también.
  const abajoDe = async (l: Locator) => {
    const b = await l.boundingBox();
    if (!b) throw new Error("no se ve");
    return b;
  };
  for (const width of [1440, 375]) {
    await page.setViewportSize({ width, height: 900 });
    const ve = await abajoDe(tarjeta(page, "talento.negocio.ve.titulo"));
    const suyo = await abajoDe(unoDeSusAvisos);
    expect(suyo.y, `a ${width} px`).toBeGreaterThan(ve.y + ve.height);
    expect(suyo.x, `a ${width} px`).toBe(ve.x);
  }
  await revisar(page, "Mi negocio, con uno de sus avisos");
  // Con la letra al doble en el teléfono, el sueldo no se parte: «1,30» y abajo «0.00» se lee mal.
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  const renglones = await muestra.evaluate((e) => {
    const cifra = [...e.querySelectorAll("*")].find((x) =>
      /^S\/\s*[\d,.]+$/.test(x.textContent ?? ""),
    );
    if (!cifra) return null;
    const r = document.createRange();
    r.selectNodeContents(cifra);
    const cajas = [...r.getClientRects()].filter((c) => c.width > 0);
    return (
      Math.max(...cajas.map((c) => c.bottom)) - Math.min(...cajas.map((c) => c.top)) <
      1.9 * Math.max(...cajas.map((c) => c.height))
    );
  });
  expect(renglones, "el sueldo, en un solo renglón").toBe(true);

  // Su vendedor abre la página y no ve el bloque: Talento no le muestra ningún aviso (RF-TAL-18).
  const duena = perfilDe(PERSONAS.duenaConAvisoALaVista);
  await alServidor("/__prueba/plan", { correo: duena.email, plan: "varias_sedes" });
  await segundoPaso(page, "/api/cuenta");
  await alServidor("/__prueba/app-que-vale", { correo: duena.email });
  const suVendedor = perfilDe(PERSONAS.vendedorConAvisoALaVista);
  const invitacion = await api<{ enlace: string }>(page, "/api/negocio/invitaciones", "POST", {
    opId: crypto.randomUUID(),
    correo: suVendedor.email,
    rol: "vendedor",
    localId: datos.locales[0]?.id ?? null,
  });
  expect(invitacion.estado, JSON.stringify(invitacion.datos)).toBe(201);
  const vendedor = await otraPagina(browser);
  await entrarComo(vendedor, suVendedor);
  const aceptada = await api(vendedor, "/api/invitaciones/aceptar", "POST", {
    codigo: invitacion.datos.enlace.split("#")[1],
  });
  expect(aceptada.estado, JSON.stringify(aceptada.datos)).toBe(200);
  await abrirMiNegocio(vendedor);
  await expect(tarjeta(vendedor, "talento.negocio.ve.titulo")).toBeVisible();
  await expect(tarjeta(vendedor, "talento.negocio.uno_de_sus_avisos")).toHaveCount(0);

  // Si sus avisos no llegan, la página abre igual, sin el bloque.
  await page.route("**/api/talento/avisos?**", (r) => r.fulfill({ status: 500, json: {} }));
  await abrirMiNegocio(page);
  await expect(tarjeta(page, "talento.negocio.ve.titulo")).toBeVisible();
  await expect(unoDeSusAvisos).toHaveCount(0);
});
