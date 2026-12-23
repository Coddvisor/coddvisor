// Lo que comparten las pruebas del servidor del sistema: la app sobre la base
// del ERP, coddvisor-gestion (arquitectura/propuestas/bases-por-producto.md),
// que nace sin Talento; un navegador que, como la web, manda en cada pedido la
// persona y el negocio de su pestaña; y cómo llega una persona a su negocio.
//
// Una cuenta y un negocio no nacen en esta base: nacen en Talento, y la ficha
// de cada negocio los trae, con el mismo identificador. La ficha todavía no
// existe (paso 12 de la propuesta). Aquí la prueba escribe, como dueña de la
// base, las filas que la ficha dejaría: personaConCuenta y negocioDeLaFicha.
// Cuando exista su puerta, esas dos la llaman y las pruebas no cambian.
//
// Este archivo no levanta Talento a propósito. Lo que prueba los dos servidores
// usa además sistema-y-talento-apoyo.ts.
import { baseMigrada } from "@coddvisor/base/pruebas";
import type { GoogleFalso, Perfil } from "@coddvisor/identidad/pruebas/google-falso";
import { ENCABEZADO_DE_LA_CUENTA, ENCABEZADO_DEL_NEGOCIO } from "@coddvisor/identidad/servidor";
import { rucDePrueba } from "@coddvisor/pais-pe";
import { sembrarGestionPeru } from "@coddvisor/pais-pe/gestion";
import { expect } from "vitest";
import { conexionPGlite } from "../src/conexion-pglite.ts";
import type { Entorno, EntornoDelSistema } from "../src/entorno.ts";
import { crearAppDelSistema } from "../src/sistema.ts";
import {
  entornoDePrueba,
  Navegador,
  negocioEnPeru,
  perfil,
  permitirAlta,
  type QuienAtiende,
  resumen,
} from "./apoyo.ts";
import type { Escenario, Negocio } from "./postulaciones-apoyo.ts";

export const ORIGEN_DEL_SISTEMA = "https://app.coddvisor.test";

/**
 * El entorno del servidor del sistema, con sus llaves de prueba. El cliente de
 * Google, la llave del segundo paso y la dirección de la base salen del
 * entorno que se pase: uno de prueba, o el de Talento si los dos comparten.
 */
export const entornoDelSistemaDePrueba = (
  talento: Entorno = entornoDePrueba(),
): EntornoDelSistema => ({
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

/** El servidor del sistema sobre la base del ERP en PGlite, con el Perú sembrado y su llave del portero puesta. */
export async function escenarioDelSistemaEnPGlite(google: GoogleFalso) {
  const entornoDelSistema = entornoDelSistemaDePrueba();
  const pg = await baseMigrada("gestion");
  await pg.query("select portero.poner_llave_de($1, 'sistema')", [
    resumen(entornoDelSistema.GESTION_PORTERO_LLAVE),
  ]);
  await sembrarGestionPeru((q, v) => pg.query(q, [...v]));
  const conexion = await conexionPGlite(pg);
  const dueno = async <T>(sql: string, params: unknown[] = []): Promise<T[]> => {
    await pg.exec("reset role");
    try {
      return (await pg.query<T>(sql, params)).rows;
    } finally {
      await pg.exec("set role coddvisor_autenticacion");
    }
  };
  const app = crearAppDelSistema({ entorno: entornoDelSistema, conexion });
  const e: Escenario = { app, google, dueno };
  return { ...e, s: { pg, conexion, entornoDelSistema } };
}

/** Lo que Google responde que dio, como queda anotado al entrar de verdad. */
const ALCANCE_DE_GOOGLE = [
  "openid",
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/userinfo.profile",
].join(",");

/** Una persona con su cuenta, lista para entrar al sistema. */
export interface PersonaDelSistema {
  readonly p: Perfil;
  readonly cuenta: string;
}

/**
 * Una persona con su cuenta de Google en la base del ERP, como la dejaría la
 * ficha. Con quien, la misma persona que ya nació en Talento: la cuenta tiene
 * el mismo identificador en las dos bases.
 *
 * El alta permitida la pide hoy la base para toda cuenta que nace
 * (identidad.revisar_alta_de_cuenta). Si la cuenta que trae la ficha también
 * la necesita, lo resuelve el plan de la ficha.
 */
export async function personaConCuenta(
  e: Pick<Escenario, "dueno">,
  quien: PersonaDelSistema = { p: perfil(), cuenta: crypto.randomUUID() },
): Promise<PersonaDelSistema> {
  const { p, cuenta } = quien;
  await permitirAlta((q, v) => e.dueno(q, v), p.email);
  await e.dueno(
    `with cuenta as (
       insert into control.cuenta (id, nombre, correo, tiene_correo_verificado)
       values ($1::uuid, $2, $3, true))
     insert into control.proveedor_cuenta (id, cuenta_id, proveedor, id_en_proveedor, alcance)
     values (gen_random_uuid(), $1::uuid, 'google', $4, $5)`,
    [cuenta, p.name, p.email, p.sub, ALCANCE_DE_GOOGLE],
  );
  return { p, cuenta };
}

/**
 * Un negocio del Perú de esa persona en la base del ERP, como lo dejaría la
 * ficha: el negocio con su empresa y su local, ella como dueña principal y el
 * sistema dado por el equipo. Todo en una sentencia: entero o nada, como la
 * ficha. No trae lo de fábrica (los módulos y los medios): eso lo pone el
 * sistema cuando la persona elige el negocio. Tampoco dice quién creó cada
 * fila: lo decide el plan de la ficha, y ninguna prueba lo mira.
 */
export async function negocioDeLaFicha(
  e: Pick<Escenario, "dueno">,
  persona: Pick<PersonaDelSistema, "cuenta">,
  {
    nombre = "Pollería de Prueba",
    pais,
    conElSistema = true,
  }: {
    nombre?: string;
    /** Otro país que el del negocio de prueba. */
    pais?: string;
    /** Falso: un negocio al que el equipo todavía no le dio el sistema. */
    conElSistema?: boolean;
  } = {},
): Promise<{ negocioId: string; localId: string; ruc: string }> {
  const ruc = rucDePrueba();
  const { empresa, local } = negocioEnPeru(ruc, nombre);
  const [negocioId, localId] = [crypto.randomUUID(), crypto.randomUUID()];
  await e.dueno(
    `with negocio as (
       insert into nucleo.tenant (id, nombre) values ($1::uuid, $4)),
     empresa as (
       insert into nucleo.empresa (tenant_id, id, identificador_tributario, pais_codigo)
       values ($1::uuid, $5::uuid, $6, $7)),
     sede as (
       insert into nucleo.establecimiento (tenant_id, id, empresa_id, nombre, direccion, distrito, zona_horaria)
       values ($1::uuid, $2::uuid, $5::uuid, $8, $9, $10, $11)),
     membresia as (
       insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion)
       values ($1::uuid, $12::uuid, $3::uuid, true, 'activa')),
     asignacion as (
       insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo)
       values ($1::uuid, gen_random_uuid(), $12::uuid, 'dueno'))
     insert into control.sistema_del_negocio (id, negocio_id, sistema_codigo, vigente_desde)
     select gen_random_uuid(), $1::uuid, 'sistema', now() - interval '1 minute' where $13::boolean`,
    [
      negocioId,
      localId,
      persona.cuenta,
      nombre,
      crypto.randomUUID(),
      empresa.identificadorTributario,
      pais ?? empresa.paisCodigo,
      local.nombre,
      local.direccion,
      local.distrito,
      local.zonaHoraria,
      crypto.randomUUID(),
      conElSistema,
    ],
  );
  return { negocioId, localId, ruc };
}

/** Su navegador en el sistema, ya adentro. */
export async function alSistema(
  e: Escenario,
  persona: PersonaDelSistema,
): Promise<NavegadorDelSistema> {
  const n = new NavegadorDelSistema(e.app);
  await n.entrarAlSistema(e.google, persona.p);
  expect(n.cuenta, "entró al sistema").toBe(persona.cuenta);
  return n;
}

export type NegocioDelSistema = Negocio & PersonaDelSistema & { readonly n: NavegadorDelSistema };

/** Una dueña con su negocio: llega con la ficha, y ella entra al sistema y lo elige (ahí recibe lo de fábrica). */
export async function negocioDelSistema(e: Escenario): Promise<NegocioDelSistema> {
  const persona = await personaConCuenta(e);
  const traido = await negocioDeLaFicha(e, persona);
  const n = await alSistema(e, persona);
  const r = await n.elegir(traido.negocioId);
  expect(r.status, await r.clone().text()).toBe(200);
  return { ...persona, ...traido, n };
}

/** Suma una persona nueva (o quien se pase, ya con su cuenta) al negocio con un rol de fábrica; entra al sistema y lo elige. */
export async function integranteDelSistema(
  e: Escenario,
  g: Pick<Negocio, "negocioId" | "localId">,
  rol: string,
  quien?: PersonaDelSistema,
): Promise<NegocioDelSistema> {
  const persona = quien ?? (await personaConCuenta(e));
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
