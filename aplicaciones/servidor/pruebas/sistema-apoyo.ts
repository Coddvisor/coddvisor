// Lo que comparten las pruebas del servidor del sistema (plan de «Entrar con
// Google»): un navegador que, como la web, manda en cada pedido la persona y el
// negocio de su pestaña; y cómo llega una persona a su negocio en el sistema.
// Un negocio no se abre en el sistema: se abre en Talento, el equipo le da el
// sistema (aquí lo escribe la prueba como dueña de la base: esa puerta la pone
// «Dar acceso por invitación») y la persona entra por la puerta del sistema y
// lo elige. Ahí recibe sus módulos, sus medios y sus tiempos.
import type { GoogleFalso, Perfil } from "@coddvisor/identidad/pruebas/google-falso";
import { ENCABEZADO_DE_LA_CUENTA, ENCABEZADO_DEL_NEGOCIO } from "@coddvisor/identidad/servidor";
import { consultaFalsaDelRuc, rucDePrueba } from "@coddvisor/pais-pe";
import { expect } from "vitest";
import type { Entorno, EntornoDelSistema } from "../src/entorno.ts";
import { crearAppDelSistema } from "../src/sistema.ts";
import {
  Navegador,
  negocioEnPeru,
  perfil,
  permitirAlta,
  type QuienAtiende,
  resumen,
  servidorEnPGlite,
} from "./apoyo.ts";
import type { Escenario, Negocio } from "./postulaciones-apoyo.ts";

export const ORIGEN_DEL_SISTEMA = "https://app.coddvisor.test";

/** El entorno del servidor del sistema, con sus llaves de prueba; el cliente de Google y la base, los de Talento. */
export const entornoDelSistemaDePrueba = (talento: Entorno): EntornoDelSistema => ({
  GESTION_ORIGEN: ORIGEN_DEL_SISTEMA,
  GESTION_AUTENTICACION_SECRETO: `secreto-del-sistema-de-prueba-${crypto.randomUUID()}`,
  GESTION_PORTERO_LLAVE: `llave-del-portero-del-sistema-${crypto.randomUUID()}`,
  GESTION_BORRADORES_SECRETO: `secreto-de-los-borradores-${crypto.randomUUID()}`,
  GESTION_PEDIR_ACCESO: "https://www.coddvisor.test/#contacto",
  GOOGLE_CLIENTE_ID: talento.GOOGLE_CLIENTE_ID,
  GOOGLE_CLIENTE_SECRETO: talento.GOOGLE_CLIENTE_SECRETO,
  SEGUNDO_PASO_LLAVE: talento.SEGUNDO_PASO_LLAVE,
  BASE_DE_DATOS_URL: talento.BASE_DE_DATOS_URL,
  BASE_DE_DATOS_URL_AUTENTICACION: talento.BASE_DE_DATOS_URL_AUTENTICACION,
  BASE_DE_DATOS_CONEXIONES: talento.BASE_DE_DATOS_CONEXIONES,
  BASE_DE_DATOS_SEGUNDOS_POR_CONSULTA: talento.BASE_DE_DATOS_SEGUNDOS_POR_CONSULTA,
  PUERTO: talento.PUERTO,
});

/**
 * Un navegador del sistema: manda el origen del sistema y, como la web, la
 * persona y el negocio que cree tener su pestaña. Los aprende al entrar y al
 * elegir un negocio.
 */
export class NavegadorDelSistema extends Navegador {
  cuenta: string | null = null;
  negocio: string | null = null;
  constructor(app: QuienAtiende) {
    super(app, ORIGEN_DEL_SISTEMA);
  }

  override async pedir(
    ruta: string,
    init: RequestInit & { sinOrigen?: boolean } = {},
  ): Promise<Response> {
    const headers = new Headers(init.headers);
    if (this.cuenta && !headers.has(ENCABEZADO_DE_LA_CUENTA))
      headers.set(ENCABEZADO_DE_LA_CUENTA, this.cuenta);
    if (this.negocio && !headers.has(ENCABEZADO_DEL_NEGOCIO))
      headers.set(ENCABEZADO_DEL_NEGOCIO, this.negocio);
    const r = await super.pedir(ruta, { ...init, headers });
    if (ruta === "/api/sesion/negocio" && init.method === "POST" && r.status === 200)
      this.negocio = ((await r.clone().json()) as { negocioId: string }).negocioId;
    return r;
  }

  /** Entra con Google (falso) por la puerta del sistema y aprende quién es. */
  async entrarAlSistema(google: GoogleFalso, p: Perfil): Promise<Response> {
    const r = await this.entrar(google, p);
    const cuenta = await this.pedir("/api/cuenta");
    if (cuenta.status === 200) {
      const yo = (await cuenta.json()) as { id: string; negocioActivo: string | null };
      this.cuenta = yo.id;
      this.negocio = yo.negocioActivo;
    }
    return r;
  }

  /** Elige un negocio, como la pantalla de elegir. */
  async elegir(negocioId: string): Promise<Response> {
    return this.pedir("/api/sesion/negocio", {
      method: "POST",
      body: JSON.stringify({ negocioId }),
    });
  }
}

/** El sistema y Talento sobre la misma base: lo que necesita una prueba del sistema. */
export interface EscenarioDelSistema extends Escenario {
  /** La app de Talento, donde se abren los negocios y nacen las cuentas. */
  readonly talento: QuienAtiende;
}

/** El sistema y Talento sobre PGlite, con las dos llaves del portero puestas. */
export async function escenarioDelSistemaEnPGlite(google: GoogleFalso) {
  const s = await servidorEnPGlite({ consultas: { PE: consultaFalsaDelRuc() } });
  const entornoDelSistema = entornoDelSistemaDePrueba(s.entorno);
  const dueno = async <T>(sql: string, params: unknown[] = []): Promise<T[]> => {
    await s.pg.exec("reset role");
    try {
      return (await s.pg.query<T>(sql, params)).rows;
    } finally {
      await s.pg.exec("set role coddvisor_autenticacion");
    }
  };
  await dueno("select portero.poner_llave_de($1, 'sistema')", [
    resumen(entornoDelSistema.GESTION_PORTERO_LLAVE),
  ]);
  const app = crearAppDelSistema({ entorno: entornoDelSistema, conexion: s.conexion });
  const e: EscenarioDelSistema = { app, talento: s.app, google, dueno };
  return { ...e, s: { ...s, entornoDelSistema } };
}

/** El equipo le da el sistema al negocio. */
export async function darElSistema(e: Pick<Escenario, "dueno">, negocioId: string): Promise<void> {
  await e.dueno(
    "insert into control.sistema_del_negocio (id, negocio_id, sistema_codigo, vigente_desde) values (gen_random_uuid(), $1, 'sistema', now() - interval '1 minute')",
    [negocioId],
  );
}

/** Una persona con su cuenta (nació en Talento), lista para entrar al sistema. */
export interface PersonaDelSistema {
  readonly p: Perfil;
  readonly cuenta: string;
  /** Su navegador en Talento, donde abre negocios. */
  readonly enTalento: Navegador;
}

export async function personaConCuenta(e: EscenarioDelSistema): Promise<PersonaDelSistema> {
  const p = perfil();
  await permitirAlta((q, v) => e.dueno(q, v), p.email);
  const enTalento = new Navegador(e.talento);
  await enTalento.entrar(e.google, p);
  const yo = (await (await enTalento.pedir("/api/cuenta")).json()) as { id: string };
  return { p, cuenta: yo.id, enTalento };
}

/** La persona abre un negocio del Perú en Talento. Devuelve su id y su local. */
export async function abrirEnTalento(
  persona: PersonaDelSistema,
  nombre = "Pollería de Prueba",
): Promise<{ negocioId: string; localId: string; ruc: string }> {
  const ruc = rucDePrueba();
  const r = await persona.enTalento.pedir("/api/negocios", {
    method: "POST",
    body: JSON.stringify(negocioEnPeru(ruc, nombre)),
  });
  expect(r.status, await r.clone().text()).toBe(201);
  const { negocioId } = (await r.json()) as { negocioId: string };
  const { locales } = (await (await persona.enTalento.pedir("/api/negocio")).json()) as {
    locales: { id: string }[];
  };
  return { negocioId, localId: locales[0]?.id ?? "", ruc };
}

/** Su navegador en el sistema, ya adentro. */
export async function alSistema(
  e: EscenarioDelSistema,
  persona: PersonaDelSistema,
): Promise<NavegadorDelSistema> {
  const n = new NavegadorDelSistema(e.app);
  await n.entrarAlSistema(e.google, persona.p);
  expect(n.cuenta, "entró al sistema").toBe(persona.cuenta);
  return n;
}

export type NegocioDelSistema = Negocio & PersonaDelSistema & { readonly n: NavegadorDelSistema };

/**
 * Una dueña con su negocio: lo abre en Talento, el equipo le da el sistema, y
 * ella entra al sistema y lo elige (ahí recibe lo de fábrica).
 */
export async function negocioDelSistema(e: EscenarioDelSistema): Promise<NegocioDelSistema> {
  const persona = await personaConCuenta(e);
  const abierto = await abrirEnTalento(persona);
  await darElSistema(e, abierto.negocioId);
  const n = await alSistema(e, persona);
  const r = await n.elegir(abierto.negocioId);
  expect(r.status, await r.clone().text()).toBe(200);
  return { ...persona, ...abierto, n };
}

/** Suma una persona nueva al negocio con un rol de fábrica; entra al sistema y lo elige. */
export async function integranteDelSistema(
  e: EscenarioDelSistema,
  g: Pick<Negocio, "negocioId" | "localId">,
  rol: string,
): Promise<NegocioDelSistema> {
  const persona = await personaConCuenta(e);
  const membresia = crypto.randomUUID();
  await e.dueno(
    "insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion) values ($1, $2, $3, false, 'activa')",
    [g.negocioId, membresia, persona.cuenta],
  );
  await e.dueno(
    "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo) values ($1, $2, $3, $4)",
    [g.negocioId, crypto.randomUUID(), membresia, rol],
  );
  const n = await alSistema(e, persona);
  const r = await n.elegir(g.negocioId);
  expect(r.status, await r.clone().text()).toBe(200);
  return { ...persona, negocioId: g.negocioId, localId: g.localId, n };
}
