// El escenario de R12: todo lo que la web de Talento muestra, sembrado en el servidor de prueba por las
// mismas rutas que usa una persona. Lo usan la prueba que lo comprueba (escenario.e2e.ts) y la herramienta
// que saca cada pantalla junto a su par de la maqueta (herramientas/comparar.ts).
//
// Un negocio con un aviso de puesto de 120 caracteres y varias opciones, y cinco personas: una con la
// postulación enviada, una a la que le interesa (con su entrevista aceptada y una conversación), una para la
// próxima, una a la que no se le siguió, y una que retiró la suya.
import { codigoDelPaso, deBase32, pasoDe } from "@coddvisor/identidad/servidor";
import { rucDePrueba } from "@coddvisor/pais-pe";
import { texto } from "@coddvisor/textos/pruebas";
import { type Browser, expect, type Page } from "@playwright/test";
import { ORIGEN, PERSONAS } from "./personas.ts";

export interface Perfil {
  readonly sub: string;
  readonly email: string;
  readonly email_verified: boolean;
  readonly name: string;
}
type Persona = (typeof PERSONAS)[keyof typeof PERSONAS];

export const perfilDe = (p: Persona): Perfil => ({
  sub: `sub-${crypto.randomUUID()}`,
  email: p.correo,
  email_verified: true,
  name: p.nombre,
});

export async function alServidor(ruta: string, cuerpo: unknown): Promise<unknown> {
  const r = await fetch(`${ORIGEN}${ruta}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(cuerpo),
  });
  return r.json();
}

/** Entra con el Google falso: vuelve al servidor con un código de un solo uso. */
export async function entrarComo(page: Page, perfil: Perfil) {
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
  // Que Mi cuenta termine de cargar: la prueba sigue en otra página sin cortarle un pedido a la mitad.
  await expect(
    page.getByRole("heading", { level: 1, name: texto("talento.menu.mi_cuenta") }),
  ).toBeVisible();
}

/** Un pedido a la API desde la página, con la cookie de su sesión. */
export async function api<T>(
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

/** Otra persona, en su propio navegador: su sesión no toca la de las demás. */
export async function otraPagina(browser: Browser): Promise<Page> {
  const contexto = await browser.newContext({
    baseURL: ORIGEN,
    locale: "es-PE",
    timezoneId: "America/Lima",
    viewport: { width: 375, height: 812 },
  });
  return contexto.newPage();
}

/** Un día que todavía no pasó y queda dentro del plazo, como AAAA-MM-DD en la hora del local. */
export function enDias(dias: number): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(
    new Date(Date.now() + dias * 86_400_000),
  );
}

/** El puesto más largo que cabe: 120 caracteres justos. */
export const PUESTO_LARGO =
  "Ayudante de cocina y de atención en el mostrador de una pollería de barrio, con turno rotativo de lunes a sábado".padEnd(
    120,
    ".",
  );

/** Un perfil completo: con él una persona puede postular. */
export const PERFIL = {
  fechaNacimiento: "1998-04-12",
  distrito: "San Juan de Lurigancho",
  celular: "987654321",
  presentacion: "Trabajé dos años en una pollería.",
  oficios: ["cocina"],
  experiencia: "Dos años en cocina.",
};

/** Lo que el escenario deja listo: con quién entrar a cada pantalla y qué hay en ella. */
export interface Escenario {
  readonly duena: Perfil;
  readonly aviso: string;
  readonly puesto: string;
  readonly opciones: number;
  /** La postulación de cada persona, por su situación de hoy. */
  readonly postulaciones: {
    readonly enviada: { persona: Perfil; id: string };
    readonly meInteresa: { persona: Perfil; id: string; entrevista: string };
    readonly paraLaProxima: { persona: Perfil; id: string };
    readonly estaVezNo: { persona: Perfil; id: string };
    readonly retirada: { persona: Perfil; id: string };
  };
}

/** La persona entra, guarda su perfil y postula a la primera opción del aviso. */
async function postula(browser: Browser, persona: Perfil, aviso: string) {
  const page = await otraPagina(browser);
  await entrarComo(page, persona);
  const perfil = await api(page, "/api/talento/perfil", "PUT", {
    ...PERFIL,
    nombre: persona.name,
    opId: crypto.randomUUID(),
    version: null,
  });
  expect(perfil.estado, JSON.stringify(perfil.datos)).toBe(200);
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
  return { page, id: r.datos.id };
}

interface Leida {
  version: number;
  pasos: { toque: string; requiereMotivo: boolean }[];
  motivos: { codigo: string }[];
}

/** El negocio abre la postulación (gasta una lectura) y da un toque: devuelve la versión nueva. */
export async function toca(duena: Page, id: string, toque: string): Promise<void> {
  const leida = await api<Leida>(duena, `/api/talento/negocio/postulaciones/${id}/leer`, "POST", {
    opId: crypto.randomUUID(),
  });
  expect(leida.estado, JSON.stringify(leida.datos)).toBe(200);
  const paso = leida.datos.pasos.find((p) => p.toque === toque);
  expect(
    paso,
    `el toque ${toque} no está entre ${JSON.stringify(leida.datos.pasos)}`,
  ).toBeDefined();
  const r = await api(duena, `/api/talento/negocio/postulaciones/${id}/toques`, "POST", {
    opId: crypto.randomUUID(),
    toque,
    motivo: paso?.requiereMotivo ? (leida.datos.motivos[0]?.codigo ?? null) : null,
    version: leida.datos.version,
  });
  expect(r.estado, JSON.stringify(r.datos)).toBe(200);
}

/** Da el segundo paso con la app de códigos, por la ruta de su prefijo. */
export async function segundoPaso(page: Page, prefijo: "/api/cuenta" | "/api/equipo") {
  const app = await api<{ direccion: string }>(page, `${prefijo}/segundo-paso/app`, "POST");
  expect(app.estado).toBe(201);
  const secreto = deBase32(new URL(app.datos.direccion).searchParams.get("secret") ?? "");
  const paso = await api(page, `${prefijo}/segundo-paso`, "POST", {
    codigo: codigoDelPaso(secreto, pasoDe(Date.now())),
  });
  expect(paso.estado).toBe(204);
}

/** Una persona del equipo, en su propio navegador, adentro y con su segundo paso dado. */
export async function entrarComoEquipo(browser: Browser, persona: Persona): Promise<Page> {
  const equipoPerfil = perfilDe(persona);
  const equipo = await otraPagina(browser);
  await entrarComo(equipo, equipoPerfil);
  await alServidor("/__prueba/equipo", { correo: equipoPerfil.email });
  await segundoPaso(equipo, "/api/equipo");
  return equipo;
}

/** Quiénes siembran el escenario: la dueña, quien del equipo aprueba el aviso y una persona por situación. */
export interface ElencoDelEscenario {
  readonly duena: Persona;
  readonly equipo: Persona;
  readonly enviada: Persona;
  readonly interesa: Persona;
  readonly proxima: Persona;
  readonly noSigue: Persona;
  readonly retirada: Persona;
}

/** El de siempre: el que siembran escenario.e2e.ts y herramientas/comparar.ts. */
export const ELENCO: ElencoDelEscenario = {
  duena: PERSONAS.duenaEscenario,
  equipo: PERSONAS.equipoEscenario,
  enviada: PERSONAS.personaEnviada,
  interesa: PERSONAS.personaInteresa,
  proxima: PERSONAS.personaProxima,
  noSigue: PERSONAS.personaNoSigue,
  retirada: PERSONAS.personaRetirada,
};

/**
 * Siembra el escenario: la dueña registra su negocio y publica su aviso, el equipo lo aprueba, y cinco
 * personas postulan y reciben cada una su respuesta. Cada persona queda en su propia página, ya cerrada.
 */
export async function sembrarEscenario(
  browser: Browser,
  duenaPage: Page,
  elenco: ElencoDelEscenario = ELENCO,
): Promise<Escenario> {
  const duena = perfilDe(elenco.duena);
  await entrarComo(duenaPage, duena);
  await duenaPage.getByRole("link", { name: texto("talento.cuenta.abrir_negocio") }).click();
  await duenaPage.getByLabel(texto("talento.abrir.ruc")).fill(rucDePrueba());
  await duenaPage.getByLabel(texto("talento.abrir.razon_social")).fill("Pollería de Prueba S.A.C.");
  await duenaPage.getByLabel(texto("talento.abrir.direccion")).fill("Calle de Prueba 123");
  await duenaPage.getByLabel(texto("talento.abrir.distrito")).fill("San Juan de Lurigancho");
  await duenaPage.getByRole("button", { name: texto("talento.abrir.enviar") }).click();
  await expect(
    duenaPage.getByRole("region", { name: texto("talento.cuenta.su_negocio") }),
  ).toBeVisible();

  const negocio = await api<{ locales: { id: string }[] }>(duenaPage, "/api/negocio");
  const aviso = crypto.randomUUID();
  // Tres: lo que deja el plan de fábrica (demasiadas_opciones, 422, con más).
  const opciones = [
    { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
    { sueldo: "60.00", unidad: "dia", horasPorSemana: 24, diasPorSemana: 6, personas: 2 },
    { sueldo: "1500.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
  ];
  const guardado = await api(duenaPage, "/api/talento/avisos", "POST", {
    id: aviso,
    opId: crypto.randomUUID(),
    establecimientoId: negocio.datos.locales[0]?.id,
    oficio: "cocina",
    puesto: PUESTO_LARGO,
    tareas: "Picar, lavar y ordenar la cocina. Atender el mostrador a la hora de almuerzo.",
    pideExperiencia: false,
    opciones,
  });
  expect(guardado.estado, JSON.stringify(guardado.datos)).toBe(201);
  const publicado = await api<{ situacion: string }>(
    duenaPage,
    `/api/talento/avisos/${aviso}/publicar`,
    "POST",
    { opId: crypto.randomUUID() },
  );
  expect(publicado.estado, JSON.stringify(publicado.datos)).toBe(200);
  expect(publicado.datos.situacion).toBe("en_revision");

  // El equipo, en su propio navegador, aprueba el primer aviso del negocio.
  const equipo = await entrarComoEquipo(browser, elenco.equipo);
  // La carga del día trae la razón social: sin ella, el primer aviso de una empresa no se aprueba.
  await alServidor("/__prueba/razones-sociales", {});
  const cola = await api<{ casos: { id: string; puesto: string }[] }>(
    equipo,
    "/api/equipo/talento/revisiones",
  );
  for (const caso of cola.datos.casos) {
    // La primera entrevista en el local pide la dirección revisada por el equipo
    // (RF-TAL-14, decisión del 12-dic-2026): se revisa desde el caso del primer aviso.
    const leido = await api<{
      direccionDelLocal: { negocio: string; local: string; huella: string } | null;
    }>(equipo, `/api/equipo/talento/revisiones/${caso.id}`);
    // Solo la de este negocio: la cola puede traer casos de otras pruebas.
    const lugar = caso.puesto === PUESTO_LARGO ? leido.datos.direccionDelLocal : null;
    if (lugar) {
      const marca = await api(
        equipo,
        `/api/equipo/talento/negocios/${lugar.negocio}/locales/${lugar.local}/direccion`,
        "POST",
        { verificada: true, huella: lugar.huella },
      );
      expect(marca.estado, JSON.stringify(marca.datos)).toBe(200);
    }
    const r = await api(equipo, `/api/equipo/talento/revisiones/${caso.id}/resolver`, "POST", {
      decision: "aprobar",
    });
    expect(r.estado).toBe(200);
  }
  await equipo.context().close();

  // Cinco personas postulan.
  const personas = {
    enviada: perfilDe(elenco.enviada),
    interesa: perfilDe(elenco.interesa),
    proxima: perfilDe(elenco.proxima),
    noSigue: perfilDe(elenco.noSigue),
    retirada: perfilDe(elenco.retirada),
  };
  const enviada = await postula(browser, personas.enviada, aviso);
  const interesa = await postula(browser, personas.interesa, aviso);
  const proxima = await postula(browser, personas.proxima, aviso);
  const noSigue = await postula(browser, personas.noSigue, aviso);
  const retirada = await postula(browser, personas.retirada, aviso);

  // El negocio responde a tres; una retira la suya; una queda sin leer.
  await toca(duenaPage, proxima.id, "para_la_proxima");
  await toca(duenaPage, noSigue.id, "esta_vez_no");
  const retiro = await api(
    retirada.page,
    `/api/talento/mis-postulaciones/${retirada.id}/retirar`,
    "POST",
    {
      opId: crypto.randomUUID(),
      desde: "enviada",
    },
  );
  expect(retiro.estado, JSON.stringify(retiro.datos)).toBe(200);

  // A la que le interesa: entrevista en el local, aceptada, y una conversación de dos mensajes.
  await toca(duenaPage, interesa.id, "me_interesa");
  const propuesta = await api<{ id: string }>(
    duenaPage,
    `/api/talento/negocio/postulaciones/${interesa.id}/entrevistas`,
    "POST",
    { opId: crypto.randomUUID(), fecha: enDias(2), hora: "10:30", modalidad: "en_local" },
  );
  expect(propuesta.estado, JSON.stringify(propuesta.datos)).toBe(201);
  const suya = await api<{ entrevista: { id: string; version: number } }>(
    interesa.page,
    `/api/talento/mis-postulaciones/${interesa.id}`,
  );
  const aceptada = await api(
    interesa.page,
    `/api/talento/entrevistas/${suya.datos.entrevista.id}/aceptar`,
    "POST",
    { opId: crypto.randomUUID(), version: suya.datos.entrevista.version },
  );
  expect(aceptada.estado, JSON.stringify(aceptada.datos)).toBe(200);
  const delNegocio = await api(
    duenaPage,
    `/api/talento/negocio/postulaciones/${interesa.id}/mensajes`,
    "POST",
    { opId: crypto.randomUUID(), texto: "Hola, la esperamos el día de la entrevista." },
  );
  expect(delNegocio.estado, JSON.stringify(delNegocio.datos)).toBe(201);
  const dePersona = await api(
    interesa.page,
    `/api/talento/mis-postulaciones/${interesa.id}/mensajes`,
    "POST",
    { opId: crypto.randomUUID(), texto: "Gracias, ahí estaré." },
  );
  expect(dePersona.estado, JSON.stringify(dePersona.datos)).toBe(201);

  for (const p of [enviada, interesa, proxima, noSigue, retirada]) await p.page.context().close();
  return {
    duena,
    aviso,
    puesto: PUESTO_LARGO,
    opciones: opciones.length,
    postulaciones: {
      enviada: { persona: personas.enviada, id: enviada.id },
      meInteresa: {
        persona: personas.interesa,
        id: interesa.id,
        entrevista: suya.datos.entrevista.id,
      },
      paraLaProxima: { persona: personas.proxima, id: proxima.id },
      estaVezNo: { persona: personas.noSigue, id: noSigue.id },
      retirada: { persona: personas.retirada, id: retirada.id },
    },
  };
}
