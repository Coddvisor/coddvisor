// Talento R4 de punta a punta, en Chromium a 375 px: el negocio invita a una
// entrevista desde «Me interesa» (RF-TAL-14). La primera se propone por
// llamada; en el local solo después de que el equipo revisa la dirección del
// local en su página (decisión del 12-dic-2026). La persona ve la
// modalidad antes de aceptar y la dirección exacta solo después (RF-TAL-11),
// el negocio ve su celular y queda anotado, y los dos se escriben en la
// conversación, con el aviso fijo arriba (RF-TAL-13). Cada página nueva, sin
// faltas de axe en claro y en oscuro, y con las reglas visuales de 04. Si el equipo quita la marca de la
// dirección con la entrevista ya propuesta, la persona ve que la dirección cambió y no puede aceptar, y el
// negocio lo ve de su lado; si la quita con la entrevista ya aceptada, la dirección que la persona veía se
// esconde (R15, revisión; 20-dic-2026).
//
// Lo que no es de la pantalla que se prueba se prepara como en
// postular.e2e.ts, de donde vienen estas ayudas: el aviso aprobado por el
// equipo (con /__prueba/equipo) y la postulación, por las rutas del servidor.
import { codigoDelPaso, deBase32, pasoDe } from "@coddvisor/identidad/servidor";
import { rucDePrueba } from "@coddvisor/pais-pe";
import { fechaCompleta, formatoDe } from "@coddvisor/textos";
import { texto } from "@coddvisor/textos/negocio";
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

/** Entra con el Google falso: vuelve al servidor con un código de un solo uso. */
async function entrarComo(page: Page, perfil: Perfil) {
  await page.unroute("https://accounts.google.com/**");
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
 * La página del equipo queda abierta, con su caso, para revisar la dirección.
 */
async function avisoVisible(
  browser: Browser,
  page: Page,
  duena: Perfil,
  equipoPerfil: Perfil,
  puesto: string,
): Promise<{ id: string; equipo: Page; caso: string }> {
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
  const cola = await api<{ casos: { id: string; motivoDeEntrada: string; puesto: string }[] }>(
    equipo,
    "/api/equipo/talento/revisiones",
  );
  // El caso del primer aviso de este negocio, por su puesto: la cola puede traer
  // casos de otros negocios que dejaron las pruebas de antes en la misma base.
  const caso =
    cola.datos.casos.find((c) => c.motivoDeEntrada === "primer_aviso" && c.puesto === puesto)?.id ??
    "";
  expect(caso).not.toBe("");
  for (const c of cola.datos.casos) {
    const r = await api(equipo, `/api/equipo/talento/revisiones/${c.id}/resolver`, "POST", {
      decision: "aprobar",
    });
    expect(r.estado).toBe(200);
  }
  return { id, equipo, caso };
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

/** Un día que todavía no pasó y queda dentro del plazo, como AAAA-MM-DD en la hora del local. */
function enDias(dias: number): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(
    new Date(Date.now() + dias * 86_400_000),
  );
}

/** Un día AAAA-MM-DD como lo escribe la pantalla (EX-19): el mediodía en UTC cae ese mismo día. */
function escrito(dia: string): string {
  return fechaCompleta(`${dia}T12:00:00Z`, "UTC", formatoDe("PE"));
}

test("RF-TAL-14: el negocio invita a entrevista en el local, la persona acepta y ve la dirección, el negocio ve su celular y conversan", async ({
  browser,
  page,
}) => {
  test.setTimeout(180_000);
  const {
    id: aviso,
    equipo,
    caso,
  } = await avisoVisible(
    browser,
    page,
    perfilDe(PERSONAS.duenaEntrevista),
    perfilDe(PERSONAS.equipoEntrevista),
    "Ayudante de entrevista",
  );
  const persona = perfilDe(PERSONAS.personaEntrevista);
  const id = await postulaPorLasRutas(browser, persona, aviso);

  // 1. El negocio abre la postulación y marca «Me interesa»: aparece «Invitar a entrevista».
  await page.goto(`/postulaciones/${id}`);
  await page.getByRole("button", { name: texto("talento.postulante.me_interesa") }).click();
  const invitar = page.getByRole("button", { name: texto("talento.entrevista_negocio.invitar") });
  await expect(invitar).toBeVisible();
  // La lista dice que todavía no hay mensajes y el aviso fijo está arriba.
  const conversacionDelNegocio = page.getByRole("region", {
    name: texto("talento.conversacion.titulo_negocio"),
  });
  await expect(
    conversacionDelNegocio.getByText(texto("talento.conversacion.aviso_datos_negocio")),
  ).toBeVisible();
  await expect(
    conversacionDelNegocio.getByText(texto("talento.conversacion.vacio_negocio")),
  ).toBeVisible();

  // 2. Invita. La primera es por llamada: viene elegida y primero, con la línea
  // que dice por qué; sin la dirección revisada no se ofrece en el local, y se
  // dice por qué (RF-TAL-14, decisión del 12-dic-2026).
  await invitar.click();
  const hoja = page.getByRole("heading", {
    name: texto("talento.entrevista_negocio.invitar_a", { nombre: PERFIL.nombre }),
  });
  await expect(hoja).toBeFocused();
  const porLlamada = page.getByLabel(texto("talento.entrevista_negocio.modalidad.por_llamada"));
  await expect(porLlamada).toBeChecked();
  await expect(page.getByRole("radio")).toHaveCount(1);
  await expect(page.getByLabel(texto("talento.entrevista_negocio.modalidad.en_local"))).toHaveCount(
    0,
  );
  await expect(page.getByText(texto("talento.entrevista_negocio.conocerse_primero"))).toBeVisible();
  await expect(
    page.getByText(texto("talento.entrevista_negocio.en_local_sin_verificar")),
  ).toBeVisible();
  await revisar(page, "invitar-primera-por-llamada");

  // El equipo revisa la dirección del local desde el caso del primer aviso.
  await equipo.goto(`/equipo/${caso}`);
  const direccion = equipo.getByRole("region", { name: texto("talento.equipo.direccion.titulo") });
  await expect(direccion.getByText("Calle de Prueba 123")).toBeVisible();
  await expect(direccion.getByText(texto("talento.equipo.direccion.sin_revisar"))).toBeVisible();
  await revisar(equipo, "equipo-direccion-sin-revisar");
  await direccion.getByRole("button", { name: texto("talento.equipo.direccion.marcar") }).click();
  await expect(
    direccion.getByRole("button", { name: texto("talento.equipo.direccion.quitar") }),
  ).toBeVisible();

  // Con la dirección revisada, la primera ya se puede proponer en el local; por
  // llamada sigue elegida y primero.
  await page.reload();
  await page.getByRole("button", { name: texto("talento.entrevista_negocio.invitar") }).click();
  await expect(hoja).toBeFocused();
  const opciones = page.getByRole("radio");
  await expect(opciones).toHaveCount(2);
  await expect(opciones.first()).toHaveAccessibleName(
    texto("talento.entrevista_negocio.modalidad.por_llamada"),
  );
  await expect(porLlamada).toBeChecked();
  await expect(
    page.getByText(texto("talento.entrevista_negocio.en_local_sin_verificar")),
  ).toHaveCount(0);
  await revisar(page, "invitar");
  // Abre con un día y una hora propuestos (EX-13): sin ellos, dice qué falta.
  await page.getByLabel(texto("talento.entrevista_negocio.fecha")).fill("");
  await page.getByLabel(texto("talento.entrevista_negocio.hora")).fill("");
  await page.getByRole("button", { name: texto("talento.entrevista_negocio.enviar") }).click();
  await expect(page.getByText(texto("talento.entrevista_negocio.falta_fecha"))).toBeVisible();
  await expect(page.getByLabel(texto("talento.entrevista_negocio.fecha"))).toBeFocused();
  await page.getByLabel(texto("talento.entrevista_negocio.fecha")).fill(enDias(2));
  await page.getByLabel(texto("talento.entrevista_negocio.hora")).fill("10:30");
  // RF-TAL-27: sin modalidad no se manda nada; se marca el campo y va ahí el foco. La pantalla la
  // trae elegida, así que la prueba la desmarca, como haría un navegador que no la respete.
  const enviadas: string[] = [];
  page.on("request", (pedido) => {
    if (pedido.method() === "POST" && pedido.url().endsWith("/entrevistas"))
      enviadas.push(pedido.url());
  });
  await opciones.evaluateAll((radios) => {
    for (const radio of radios as HTMLInputElement[]) radio.checked = false;
  });
  await page.getByRole("button", { name: texto("talento.entrevista_negocio.enviar") }).click();
  await expect(page.getByText(texto("talento.entrevista_negocio.falta_modalidad"))).toBeVisible();
  await expect(opciones.first()).toHaveAttribute("aria-invalid", "true");
  await expect(opciones.first()).toBeFocused();
  expect(enviadas).toEqual([]);
  await page.getByLabel(texto("talento.entrevista_negocio.modalidad.en_local")).check();
  await page.getByRole("button", { name: texto("talento.entrevista_negocio.enviar") }).click();
  await expect(
    page
      .getByRole("region", { name: texto("talento.entrevista_negocio.titulo") })
      .getByText(texto("talento.entrevista_negocio.propuesta")),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: texto("talento.celular.ver") })).toHaveCount(0);
  await revisar(page, "entrevista-propuesta");

  // 3. La persona ve el día, la hora y que es en el local, pero no la dirección todavía.
  const ella = await otraPagina(browser);
  await entrarComo(ella, persona);
  await ella.goto(`/mis-postulaciones/${id}`);
  const suEntrevista = ella.getByRole("region", { name: texto("talento.entrevista.titulo") });
  await expect(
    suEntrevista.getByText(texto("talento.entrevista.modalidad.en_local")),
  ).toBeVisible();
  await expect(
    suEntrevista.getByText(texto("talento.entrevista.direccion_al_aceptar")),
  ).toBeVisible();
  await expect(suEntrevista.getByText("Calle de Prueba 123")).toHaveCount(0);
  // EX-19: el día con su año en cuatro cifras y la hora del local, nunca «12 de diciembre».
  await expect(suEntrevista).toContainText(
    texto("talento.momento.otro", { fecha: escrito(enDias(2)), hora: "10:30" }),
  );
  await expect(
    ella.getByRole("listitem").filter({ hasText: texto("talento.eventos.entrevista_propuesta") }),
  ).toBeVisible();
  await revisar(ella, "entrevista-por-aceptar");

  // 3b. El equipo quita la marca de la dirección con la entrevista ya propuesta (R15, revisión): la
  // persona ve que la dirección cambió y que Coddvisor no la ha revisado, sin poder aceptar, y el negocio ve
  // lo mismo de su lado. Con la marca de nuevo, vuelve a poder aceptar. (Que la dirección no se muestre
  // aquí no prueba nada: propuesta, nunca se muestra. El caso que sí lo prueba es el del paso 4b.)
  await direccion.getByRole("button", { name: texto("talento.equipo.direccion.quitar") }).click();
  await expect(
    direccion.getByRole("button", { name: texto("talento.equipo.direccion.marcar") }),
  ).toBeVisible();
  await ella.reload();
  // Tras recargar, la página vuelve a leer su postulación: con la máquina cargada tarda más de 5 s.
  await expect(
    suEntrevista.getByText(texto("talento.entrevista.direccion_por_revisar")),
  ).toBeVisible({ timeout: 15_000 });
  await expect(
    suEntrevista.getByRole("button", { name: texto("talento.entrevista.aceptar") }),
  ).toHaveCount(0);
  await expect(
    suEntrevista.getByText(texto("talento.entrevista.direccion_al_aceptar")),
  ).toHaveCount(0);
  await revisar(ella, "entrevista-direccion-por-revisar");
  await page.reload();
  await expect(
    page
      .getByRole("region", { name: texto("talento.entrevista_negocio.titulo") })
      .getByText(texto("talento.entrevista_negocio.direccion_por_revisar")),
  ).toBeVisible({ timeout: 15_000 });
  await direccion.getByRole("button", { name: texto("talento.equipo.direccion.marcar") }).click();
  await expect(
    direccion.getByRole("button", { name: texto("talento.equipo.direccion.quitar") }),
  ).toBeVisible();
  await ella.reload();
  await expect(
    suEntrevista.getByText(texto("talento.entrevista.direccion_por_revisar")),
  ).toHaveCount(0);
  await expect(
    suEntrevista.getByRole("button", { name: texto("talento.entrevista.aceptar") }),
  ).toBeVisible();

  // 3c. Con el proceso detenido (RF-TAL-09 y RF-TAL-23) la ficha no ofrece «Aceptar»: lo dice y deja
  // cancelar. Que la base lo marque lo prueba mis-postulaciones-a-tiempo.test.ts; aquí se cambia solo la
  // respuesta, para no detener el RUC de un negocio que sigue en la prueba.
  const suDetalle = /\/api\/talento\/mis-postulaciones\/[0-9a-f-]{36}$/;
  await ella.route(suDetalle, async (ruta) => {
    const respuesta = await ruta.fetch();
    const cuerpo = await respuesta.json();
    await ruta.fulfill({
      response: respuesta,
      json: { ...cuerpo, entrevista: { ...cuerpo.entrevista, procesoDetenido: true } },
    });
  });
  await ella.reload();
  await expect(suEntrevista.getByText(texto("talento.entrevista.proceso_detenido"))).toBeVisible({
    timeout: 15_000,
  });
  await expect(
    suEntrevista.getByRole("button", { name: texto("talento.entrevista.aceptar") }),
  ).toHaveCount(0);
  await expect(
    suEntrevista.getByRole("button", { name: texto("talento.entrevista.cancelar") }),
  ).toBeVisible();
  await revisar(ella, "entrevista-proceso-detenido");
  await ella.unroute(suDetalle);
  await ella.reload();
  await expect(
    suEntrevista.getByRole("button", { name: texto("talento.entrevista.aceptar") }),
  ).toBeVisible({ timeout: 15_000 });

  // 4. Acepta: ahora ve la dirección exacta, y que el negocio todavía no vio su celular.
  //    Mientras la página vuelve a leer su postulación, los botones de la
  //    entrevista siguen esperando: no se acepta dos veces.
  const suPostulacion = await retenerLaLectura(
    ella,
    /\/api\/talento\/mis-postulaciones\/[0-9a-f-]{36}$/,
  );
  await suEntrevista.getByRole("button", { name: texto("talento.entrevista.aceptar") }).click();
  await suPostulacion.llego;
  expect(
    await aLaMano(suEntrevista, ["talento.entrevista.aceptar", "talento.entrevista.cancelar"]),
  ).toEqual([0, 0]);
  suPostulacion.soltar();
  await expect(
    suEntrevista.getByText(texto("talento.entrevista.situacion.aceptada")),
  ).toBeVisible();
  await expect(suEntrevista.getByText("Calle de Prueba 123")).toBeVisible();
  // El botón que tocó ya no está: el foco queda en el título de su entrevista, no se pierde.
  await expect(
    ella.getByRole("heading", { name: texto("talento.entrevista.titulo") }),
  ).toBeFocused();
  await expect(ella.getByText(texto("talento.celular_visto.ninguna"))).toBeVisible();

  // 4b. Con la entrevista ya aceptada, el equipo quita la marca de la dirección: la dirección que la
  // persona veía se esconde y en su lugar queda el aviso de que cambió. Con la marca de nuevo, vuelve.
  await direccion.getByRole("button", { name: texto("talento.equipo.direccion.quitar") }).click();
  await expect(
    direccion.getByRole("button", { name: texto("talento.equipo.direccion.marcar") }),
  ).toBeVisible();
  await ella.reload();
  await expect(
    suEntrevista.getByText(texto("talento.entrevista.direccion_por_revisar")),
  ).toBeVisible({ timeout: 15_000 });
  await expect(ella.getByText("Calle de Prueba 123")).toHaveCount(0);
  await direccion.getByRole("button", { name: texto("talento.equipo.direccion.marcar") }).click();
  await expect(
    direccion.getByRole("button", { name: texto("talento.equipo.direccion.quitar") }),
  ).toBeVisible();
  await ella.reload();
  await expect(suEntrevista.getByText("Calle de Prueba 123")).toBeVisible({ timeout: 15_000 });
  await equipo.context().close();

  // 5. El negocio ve la entrevista aceptada y el celular, que pide al servidor y queda anotado.
  await page.reload();
  const laEntrevista = page.getByRole("region", {
    name: texto("talento.entrevista_negocio.titulo"),
  });
  await expect(laEntrevista.getByText(texto("talento.entrevista_negocio.aceptada"))).toBeVisible();
  await expect(page.getByText(texto("talento.celular.nota"))).toBeVisible();
  // Mientras espera, el botón se apaga y suelta el foco; con la respuesta, el foco
  // vuelve a él. En un celular lento, el cuadro siguiente de la pantalla puede
  // llegar antes de que el botón se vuelva a encender. Aquí llega siempre primero,
  // para que la prueba no dependa de lo rápida que sea la máquina.
  const cuadroDeVerdad = await page.evaluateHandle(() => {
    const original = window.requestAnimationFrame;
    window.requestAnimationFrame = (cuadro) => {
      cuadro(performance.now());
      return 0;
    };
    return original;
  });
  await page.getByRole("button", { name: texto("talento.celular.ver") }).click();
  await expect(page.getByText(PERFIL.celular)).toBeVisible();
  // RF-TAL-19: el número entra en un estado, que el lector de pantalla dice, y se puede llamar.
  const elCelular = page.getByRole("status").filter({ hasText: PERFIL.celular });
  await expect(elCelular).toHaveCount(1);
  await expect(elCelular.getByRole("link", { name: PERFIL.celular })).toHaveAttribute(
    "href",
    `tel:${PERFIL.celular}`,
  );
  await expect(page.getByRole("button", { name: texto("talento.celular.ver") })).toBeFocused();
  await page.evaluate((original) => {
    window.requestAnimationFrame = original;
  }, cuadroDeVerdad);
  await revisar(page, "celular-visto");

  // 6. Vacío no se envía: el campo queda marcado y con el foco. Después escribe; el
  // texto va tal cual, sin volverse enlace.
  await page.getByRole("button", { name: texto("talento.conversacion.enviar") }).click();
  const campo = page.getByLabel(texto("talento.conversacion.su_mensaje"));
  await expect(campo).toHaveAttribute("aria-invalid", "true");
  await expect(campo).toBeFocused();
  const delNegocio = "Hola, la esperamos. Vea https://ejemplo.pe antes de venir.";
  await page.getByLabel(texto("talento.conversacion.su_mensaje")).fill(delNegocio);
  await page.getByRole("button", { name: texto("talento.conversacion.enviar") }).click();
  const registroDelNegocio = page.getByRole("log", {
    name: texto("talento.conversacion.titulo_negocio"),
  });
  await expect(registroDelNegocio.getByText(delNegocio)).toBeVisible();
  await expect(registroDelNegocio.getByRole("link")).toHaveCount(0);
  await expect(page.getByLabel(texto("talento.conversacion.su_mensaje"))).toHaveValue("");
  await expect(page.getByLabel(texto("talento.conversacion.su_mensaje"))).toBeFocused();

  // 7. La persona ve cuándo vio su celular el negocio, lee el mensaje y responde.
  await ella.reload();
  await expect(ella.getByText(texto("talento.celular_visto.una"))).toBeVisible();
  await expect(
    ella.getByRole("list", { name: texto("talento.celular_visto.ultimas") }).getByRole("listitem"),
  ).toHaveCount(1);
  const registroDeElla = ella.getByRole("log", { name: texto("talento.conversacion.titulo") });
  await expect(registroDeElla.getByText(delNegocio)).toBeVisible();
  await expect(ella.getByText(texto("talento.conversacion.aviso_datos"))).toBeVisible();
  const deElla = "Gracias, ahí estaré.";
  await ella.getByLabel(texto("talento.conversacion.su_mensaje")).fill(deElla);
  await ella.getByRole("button", { name: texto("talento.conversacion.enviar") }).click();
  await expect(registroDeElla.getByText(deElla)).toBeVisible();
  await revisar(ella, "conversacion-de-la-persona");

  // 8. El negocio busca los mensajes nuevos y ve la respuesta, después del suyo.
  await page.getByRole("button", { name: texto("talento.conversacion.nuevos") }).click();
  await expect(registroDelNegocio.getByText(deElla)).toBeVisible();
  await expect(registroDelNegocio.getByRole("listitem")).toHaveCount(2);
  await expect(registroDelNegocio.getByRole("listitem").last()).toContainText(deElla);
  // EX-19: el pie de un mensaje de hoy dice «hoy» y la hora, con su frase entera.
  const pieDeHoy = texto("talento.conversacion.pie_hoy", {
    quien: texto("talento.conversacion.pie_persona"),
    hora: "HORA",
  })
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replace("HORA", "\\d{2}:\\d{2}");
  await expect(registroDelNegocio.getByRole("listitem").last()).toContainText(new RegExp(pieDeHoy));
  // RF-TAL-19: si no hay nada nuevo, también se dice; y volver a pedir el celular lo dice otra vez.
  await page.getByRole("button", { name: texto("talento.conversacion.nuevos") }).click();
  await expect(
    page.getByRole("status").filter({ hasText: texto("talento.conversacion.sin_nuevos") }),
  ).toHaveCount(1);
  await elCelular.locator("dl").evaluate((e) => e.setAttribute("data-de-antes", "si"));
  await page.getByRole("button", { name: texto("talento.celular.ver") }).click();
  await expect(elCelular.locator("dl:not([data-de-antes])")).toHaveCount(1);
  // Volver a la pestaña ya no relee la conversación (RF-TAL-12, #591): la trae su botón, y con un
  // mensaje nuevo a la vista la frase de «no hay nada nuevo» se va.
  const otroDeElla = "Llego diez minutos antes.";
  await ella.getByLabel(texto("talento.conversacion.su_mensaje")).fill(otroDeElla);
  await ella.getByRole("button", { name: texto("talento.conversacion.enviar") }).click();
  await expect(registroDeElla.getByText(otroDeElla)).toBeVisible();
  await ella.context().close();
  await page.getByRole("button", { name: texto("talento.conversacion.nuevos") }).click();
  await expect(registroDelNegocio.getByText(otroDeElla)).toBeVisible();
  await expect(page.getByText(texto("talento.conversacion.sin_nuevos"))).toHaveCount(0);

  // 9. La lista de quienes postulan dice la entrevista de la fila.
  await page.goto(`/avisos/${aviso}/postulaciones`);
  await page.getByRole("tab", { name: texto("talento.postulantes.etapa.entrevista") }).click();
  await expect(
    page.getByText(texto("talento.postulantes.entrevista_aceptada", { fecha: escrito(enDias(2)) })),
  ).toBeVisible();
  await revisar(page, "lista-con-entrevista");
});

test("RF-TAL-09: Rosa ve su entrevista en la lista, y el mensaje del negocio, sin abrir la postulación", async ({
  browser,
  page,
}) => {
  test.setTimeout(180_000);
  const { id: aviso, equipo } = await avisoVisible(
    browser,
    page,
    perfilDe(PERSONAS.duenaEnLaLista),
    perfilDe(PERSONAS.equipoEnLaLista),
    "Ayudante de la lista",
  );
  await equipo.context().close();
  const persona = perfilDe(PERSONAS.rosaEnLaLista);
  const id = await postulaPorLasRutas(browser, persona, aviso);

  await page.goto(`/postulaciones/${id}`);
  await page.getByRole("button", { name: texto("talento.postulante.me_interesa") }).click();
  await expect(
    page.getByRole("button", { name: texto("talento.entrevista_negocio.invitar") }),
  ).toBeVisible();
  const propuesta = await api(
    page,
    `/api/talento/negocio/postulaciones/${id}/entrevistas`,
    "POST",
    { opId: crypto.randomUUID(), fecha: enDias(2), hora: "10:30", modalidad: "por_llamada" },
  );
  expect(propuesta.estado, JSON.stringify(propuesta.datos)).toBe(201);

  const ella = await otraPagina(browser);
  await entrarComo(ella, persona);
  const fila = ella
    .getByRole("list", { name: texto("talento.mis_postulaciones.titulo") })
    .getByRole("listitem")
    .filter({ hasText: "Ayudante de la lista" });
  const cuando = { fecha: escrito(enDias(2)), hora: "10:30" };
  const porResponder = texto("talento.mis_postulaciones.responder_entrevista", cuando);
  await ella.goto("/mis-postulaciones");
  await expect(fila).toContainText(porResponder);
  await revisar(ella, "mis-postulaciones-entrevista-por-responder");

  // Con la propuesta sin responder, el mensaje del negocio no le quita el lugar (una sola línea).
  const mensaje = await api(page, `/api/talento/negocio/postulaciones/${id}/mensajes`, "POST", {
    opId: crypto.randomUUID(),
    texto: "Hola, la llamamos ese día.",
  });
  expect(mensaje.estado, JSON.stringify(mensaje.datos)).toBe(201);
  await ella.reload();
  await expect(fila).toContainText(porResponder);
  await expect(fila).not.toContainText(texto("talento.mis_postulaciones.le_escribio"));

  // Acepta: ahora lo que no sabe es el mensaje.
  const suya = await api<{ entrevista: { id: string; version: number } }>(
    ella,
    `/api/talento/mis-postulaciones/${id}`,
  );
  const aceptada = await api(
    ella,
    `/api/talento/entrevistas/${suya.datos.entrevista.id}/aceptar`,
    "POST",
    { opId: crypto.randomUUID(), version: suya.datos.entrevista.version },
  );
  expect(aceptada.estado, JSON.stringify(aceptada.datos)).toBe(200);
  await ella.reload();
  await expect(fila).toContainText(texto("talento.mis_postulaciones.le_escribio"));
  await revisar(ella, "mis-postulaciones-le-escribio");

  // Contestado el mensaje, queda la entrevista que aceptó.
  const respuesta = await api(ella, `/api/talento/mis-postulaciones/${id}/mensajes`, "POST", {
    opId: crypto.randomUUID(),
    texto: "Gracias, ahí estaré.",
  });
  expect(respuesta.estado, JSON.stringify(respuesta.datos)).toBe(201);
  await ella.reload();
  await expect(fila).toContainText(texto("talento.mis_postulaciones.ir_a_la_entrevista", cuando));
  await expect(fila).not.toContainText(texto("talento.mis_postulaciones.le_escribio"));
  await revisar(ella, "mis-postulaciones-entrevista-aceptada");
  await ella.context().close();
});
