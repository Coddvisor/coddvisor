// Las rutas de los integrantes de un negocio (Talento R6, RF-TAL-18): los
// permisos de la cuenta, la lista del equipo, invitar y cancelar, ver y
// aceptar una invitación, cambiar el rol o la situación de un integrante, sumar
// un local y borrar la dirección de todos (RF-TAL-16). Quien decide es la base: cada ruta abre el negocio activo con
// el portero y llama a su puerta. Lo ajeno responde 404, nunca 403.
import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";
import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import {
  AceptarInvitacion,
  CambiarRol,
  CambiarSituacion,
  CodigoDeInvitacion,
  ConOperacion,
  IntegranteCambiado,
  Integrantes,
  InvitacionHecha,
  InvitacionVista,
  Invitar,
  LocalesOlvidados,
  MisNegocios,
  MisPermisos,
  PaginaDeIntegrantes,
  SumarLocal,
} from "../contratos/integrantes.ts";
import { NegocioAbierto } from "../contratos/negocio.ts";
import { Problema } from "../contratos/problema.ts";
import type { BaseDeLaApp, Portero, Transaccion } from "./portero.ts";
import { respuestaDeProblema } from "./problema.ts";

/** Lo que la ruta sabe de la sesión del pedido. */
export interface SesionDeIntegrantes {
  readonly cuenta: string;
  readonly sesion: string;
  readonly token: string;
  readonly negocioActivo: string | null;
}

export interface DependenciasDeIntegrantes {
  readonly base: BaseDeLaApp;
  readonly portero: Portero;
  readonly sesion: (headers: Headers) => Promise<SesionDeIntegrantes | null>;
  /** La misma sesión para lo que pide un negocio: donde nadie lo elige, con el único de la persona. */
  readonly sesionConNegocio: (headers: Headers) => Promise<SesionDeIntegrantes | null>;
  /** Anota el negocio activo en la sesión, al aceptar una invitación. */
  readonly anotarNegocioActivo: (headers: Headers, token: string, negocio: string) => Promise<void>;
  /** Deja sin negocio las sesiones de la cuenta que tienen abierto ese. */
  readonly soltarNegocioActivo: (
    headers: Headers,
    cuenta: string,
    negocio: string,
  ) => Promise<void>;
  /** Si existen las rutas para ver dónde trabaja y dejarlo: sus puertas están solo en la base pública. */
  readonly dejaNegocios: boolean;
  /** Abre el negocio y corre lo que hace la aplicación al entrar. */
  readonly entrar: (tx: Transaccion, cuenta: string, negocio: string) => Promise<boolean>;
  /** Lo que la aplicación deja en la transacción antes de aceptar, si la persona mandó lo que leyó. */
  readonly antesDeAceptar?: ((tx: Transaccion, enterado: string) => Promise<void>) | undefined;
  /** Lo que se responde si lo frena una regla de la aplicación, o null si no es de ella. */
  readonly falloDeLaAplicacion?: ((e: unknown) => Fallo | null) | undefined;
  /** El origen de la aplicación: el enlace de la invitación va a su pantalla /invitacion. */
  readonly origen: string;
}

export interface Fallo {
  readonly status: 400 | 401 | 403 | 404 | 409 | 410 | 422 | 429 | 503;
  readonly clave: string;
  /** El dato que lleva la frase; nunca un dato de una persona ni el mensaje de la base. */
  readonly detalle?: readonly string[];
}
export const NO_ENCONTRADO: Fallo = { status: 404, clave: "identidad.errores.no_encontrado" };
export const SIN_SESION: Fallo = { status: 401, clave: "identidad.errores.sin_sesion" };

/** El portero no abrió el negocio dentro de una operación: se deshace entera y responde 404. */
export class SinMembresia extends Error {
  readonly code = "CV090";
}

/** Un instante como lo escribe la base en el detalle de un error. */
export const INSTANTE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

/** El fallo de un error de la base, o null si es del servidor (500). El mensaje de la base nunca sale. */
export function falloDeIdentidad(e: unknown): Fallo | null {
  switch ((e as { code?: unknown }).code) {
    case "CV042":
    case "CV043":
    case "CV073":
    case "CV090":
    // Con la llave del sistema, un negocio que no tiene el sistema: como lo ajeno.
    case "CV148":
      return NO_ENCONTRADO;
    case "CV044":
      return { status: 403, clave: "identidad.errores.sin_permiso" };
    case "CV051":
      return { status: 409, clave: "identidad.errores.operacion_repetida" };
    case "CV057":
      return { status: 409, clave: "identidad.errores.integrante_cambio" };
    case "CV084":
      return { status: 422, clave: "identidad.errores.tope_de_integrantes" };
    case "CV085":
      return { status: 410, clave: "identidad.errores.invitacion_no_vale" };
    case "CV086":
      return { status: 403, clave: "identidad.errores.invitacion_de_otro_correo" };
    case "CV087":
      return { status: 403, clave: "identidad.errores.rol_que_no_da" };
    case "CV088":
      return { status: 403, clave: "identidad.errores.falta_segundo_paso" };
    case "CV089":
      return { status: 403, clave: "identidad.errores.solo_el_principal" };
    case "CV091":
      return { status: 409, clave: "identidad.errores.ya_es_integrante" };
    case "CV092":
      // A quien está de baja no se lo reactiva ni se le cambia el rol: se lo invita otra vez.
      return (e as { detail?: unknown }).detail === "de_baja"
        ? { status: 409, clave: "identidad.errores.de_baja_se_invita" }
        : { status: 409, clave: "identidad.errores.paso_no_permitido" };
    case "CV483":
      // Dejar el negocio: sin su dueña principal quedaría sin nadie (RF-TAL-60).
      return { status: 403, clave: "identidad.errores.la_principal_no_deja" };
    case "CV195":
      // Con otra persona en el negocio, la dirección no es solo de quien se va.
      return { status: 403, clave: "identidad.errores.negocio_con_otra_persona" };
    case "CV196":
      // Borrar la dirección pide haber pedido antes que olviden a la persona.
      return { status: 409, clave: "identidad.errores.falta_olvidar_sus_datos" };
    // La app de códigos (RF-NEG-15): CV360 a CV369.
    case "CV360":
      return { status: 403, clave: "identidad.errores.falta_app" };
    case "CV361": {
      // Todavía espera. Sin fecha, la cuenta aún no daba accesos cuando la anotó.
      const { detail } = e as { detail?: unknown };
      const desde = typeof detail === "string" && INSTANTE.test(detail) ? detail : null;
      return {
        status: 403,
        clave: "identidad.errores.app_en_espera",
        ...(desde ? { detalle: [desde] } : {}),
      };
    }
    case "CV362":
      return { status: 403, clave: "identidad.errores.app_en_revision" };
    case "CV363":
      return { status: 403, clave: "identidad.errores.falta_probar_quien_es" };
    case "CV364":
      return { status: 409, clave: "identidad.errores.app_ya_vale" };
    case "CV365":
      return { status: 409, clave: "identidad.errores.app_cambio" };
    case "CV366":
      return { status: 403, clave: "identidad.errores.app_sin_confirmar" };
    case "CV367":
      return { status: 403, clave: "identidad.errores.es_su_propia_app" };
    case "CV368":
      return { status: 409, clave: "identidad.errores.invitacion_en_pausa" };
    case "CV369":
      return { status: 409, clave: "identidad.errores.caso_ya_resuelto" };
    case "CV038":
    case "22003":
    case "22021":
    case "22023":
    case "22004":
    case "22P02":
    case "23502":
    case "23503":
    case "23514":
      return { status: 400, clave: "identidad.errores.datos_invalidos" };
    case "CV041":
    // Falta la política de Talento que cuenta las citas canceladas (al borrar la dirección).
    case "CV070":
    case "CV055":
      // Falta un dato con fecha, o la base frenó por su cuenta: nada quedó a
      // medias y se puede repetir con el mismo op_id. Los cinco fallos de la
      // base que se repiten (40P01, 40001, 55P03, 57014, QUEUE_TIMEOUT) no se
      // traducen aquí: suben a alFallar, que los traduce para todo el servidor
      // (seRepite, fallos-de-la-base.ts).
      return { status: 503, clave: "identidad.errores.intente_de_nuevo" };
    default:
      return null;
  }
}

const json = <T extends z.ZodType>(schema: T, description: string) => ({
  content: { "application/json": { schema } },
  description,
});
const problema = (description: string) => ({
  content: { "application/problem+json": { schema: Problema } },
  description,
});
const cuerpo = <T extends z.ZodType>(schema: T) => ({
  body: { content: { "application/json": { schema } }, required: true },
});
const Id = z.object({ id: z.uuid() });
const Accion = z.object({
  id: z.uuid(),
  accion: z.enum(["suspender", "reactivar", "dar-de-baja"]),
});
const HACIA = { suspender: "suspendida", reactivar: "activa", "dar-de-baja": "de_baja" } as const;

const rutaPermisos = createRoute({
  method: "get",
  path: "/api/negocio/permisos",
  responses: {
    200: json(MisPermisos, "Los permisos de la cuenta en el negocio activo"),
    401: problema("Sin sesión"),
    404: problema("Sin negocio activo o sin membresía vigente"),
  },
});
const rutaIntegrantes = createRoute({
  method: "get",
  path: "/api/negocio/integrantes",
  request: { query: PaginaDeIntegrantes },
  responses: {
    200: json(Integrantes, "El equipo del negocio activo, de a 50, y las invitaciones pendientes"),
    400: problema("Cursor o límite inválido"),
    401: problema("Sin sesión"),
    403: problema("Sin permiso de invitar ni de administrar"),
    404: problema("Sin negocio activo o sin membresía vigente"),
  },
});
const rutaInvitar = createRoute({
  method: "post",
  path: "/api/negocio/invitaciones",
  request: cuerpo(Invitar),
  responses: {
    201: json(
      InvitacionHecha,
      "La invitación, con su enlace; el mismo op_id da lo mismo, con el mismo enlace",
    ),
    400: problema("Datos inválidos, o un rol de un local sin su local"),
    401: problema("Sin sesión"),
    403: problema(
      "Sin permiso, sin el segundo paso de esta sesión, con una app de códigos que todavía espera (el detalle dice desde cuándo) o un rol que no da",
    ),
    404: problema("Sin negocio activo, o el local no es suyo"),
    409: problema("Ya es integrante o ya tiene una invitación, o el op_id con otros datos"),
    422: problema("El negocio llegó al tope de integrantes de su plan"),
  },
});
const rutaCancelar = createRoute({
  method: "post",
  path: "/api/negocio/invitaciones/{id}/cancelar",
  request: { params: Id, ...cuerpo(ConOperacion) },
  responses: {
    204: { description: "La invitación quedó cancelada" },
    401: problema("Sin sesión"),
    403: problema("Sin permiso de invitar, o una invitación de dueño y no es el principal"),
    404: problema("La invitación no es del negocio activo"),
    410: problema("La invitación ya no está pendiente"),
  },
});
const rutaVer = createRoute({
  method: "post",
  path: "/api/invitaciones/ver",
  request: cuerpo(CodigoDeInvitacion),
  responses: {
    200: json(InvitacionVista, "El negocio, el rol y el local de la invitación"),
    401: problema("Sin sesión"),
    403: problema("Es para otro correo"),
    404: problema("La invitación no existe"),
    410: problema("Venció, se canceló o ya se usó"),
  },
});
const rutaAceptar = createRoute({
  method: "post",
  path: "/api/invitaciones/aceptar",
  request: cuerpo(AceptarInvitacion),
  responses: {
    200: json(NegocioAbierto, "La cuenta ya es integrante: el negocio queda activo en la sesión"),
    401: problema("Sin sesión"),
    403: problema("Es para otro correo"),
    404: problema("La invitación no existe, o la cuenta ya no está activa"),
    409: problema(
      "Ya es integrante del negocio, o lo frena una regla de la aplicación (lo dice la clave)",
    ),
    410: problema(
      "Venció, se canceló, ya se usó, quien invitó ya no da ese rol, o la repite quien ya no está activo",
    ),
    422: problema("El negocio llegó al tope de integrantes de su plan"),
    503: problema("La cuenta está en otra operación: intente de nuevo"),
  },
});
const rutaRol = createRoute({
  method: "post",
  path: "/api/negocio/integrantes/{id}/rol",
  request: { params: Id, ...cuerpo(CambiarRol) },
  responses: {
    200: json(IntegranteCambiado, "La versión nueva del integrante"),
    400: problema("Datos inválidos, o un rol de un local sin su local"),
    401: problema("Sin sesión"),
    403: problema(
      "Sin permiso, sin el segundo paso, con una app de códigos que todavía espera, un rol que no da o solo el principal",
    ),
    404: problema("El integrante no es del negocio activo"),
    409: problema("Cambió desde que se abrió, es la propia o está de baja"),
  },
});
const rutaSituacion = createRoute({
  method: "post",
  path: "/api/negocio/integrantes/{id}/{accion}",
  request: { params: Accion, ...cuerpo(CambiarSituacion) },
  responses: {
    200: json(IntegranteCambiado, "La versión nueva del integrante"),
    401: problema("Sin sesión"),
    403: problema(
      "Sin permiso, solo el principal, o reactivar sin el segundo paso o con una app de códigos que todavía espera",
    ),
    404: problema("El integrante no es del negocio activo"),
    409: problema(
      "Cambió desde que se abrió, es la propia, ese paso no se hace o está de baja (se la invita otra vez)",
    ),
    422: problema("Reactivar pasaría el tope de integrantes del plan"),
  },
});
const rutaSumarLocal = createRoute({
  method: "post",
  path: "/api/negocio/locales",
  request: cuerpo(SumarLocal),
  responses: {
    201: json(Id, "El local nuevo; el mismo op_id da el mismo"),
    400: problema("Datos inválidos o zona horaria que no existe"),
    401: problema("Sin sesión"),
    403: problema("Sin permiso de administrar en todo el negocio"),
    404: problema("Sin negocio activo o sin membresía vigente"),
  },
});

const rutaOlvidarLocales = createRoute({
  method: "post",
  path: "/api/negocio/locales/olvidar",
  request: cuerpo(ConOperacion),
  responses: {
    200: json(
      LocalesOlvidados,
      "Los locales quedaron sin nombre, dirección ni distrito, y sus avisos, cerrados. No se deshace; el mismo op_id da lo mismo",
    ),
    400: problema("Datos inválidos, o la pestaña no dice en qué cuenta y en qué negocio está"),
    401: problema("Sin sesión"),
    403: problema("Sin permiso de administrar, o hay otra persona en el negocio"),
    404: problema("Sin negocio activo o sin membresía vigente"),
    409: problema(
      "Falta pedir antes que olviden sus datos, la pestaña está en otro negocio, o el op_id con otra operación",
    ),
  },
});

const rutaMisNegocios = createRoute({
  method: "get",
  path: "/api/cuenta/negocios",
  responses: {
    200: json(MisNegocios, "Dónde trabaja la persona, también suspendida"),
    401: problema("Sin sesión"),
    404: problema("La cuenta ya no está activa"),
  },
});
const rutaDejar = createRoute({
  method: "post",
  path: "/api/cuenta/negocios/{id}/dejar",
  request: { params: Id, ...cuerpo(CambiarSituacion) },
  responses: {
    200: json(IntegranteCambiado, "Queda de baja. Repetirlo responde lo mismo"),
    401: problema("Sin sesión"),
    403: problema("Es la dueña principal"),
    404: problema("Nunca trabajó en ese negocio, o no existe"),
    409: problema("Cambió desde que lo vio, o el op_id ya se usó con otros datos"),
    503: problema("La persona está ocupada en otra operación: se repite con el mismo op_id"),
  },
});

const iso = (v: Date | string) => new Date(v).toISOString();
const resumen = (token: string) => createHash("sha256").update(token).digest("hex");

/**
 * El cursor de la lista: la fecha (con sus microsegundos, como la escribe la
 * base: Date los perdería) y el id del último, en base64url.
 */
const cursorDe = (creado: string, id: string) =>
  Buffer.from(`${creado}|${id}`).toString("base64url");
function leerCursor(cursor: string | undefined): [string, string] | [null, null] | undefined {
  if (!cursor) return [null, null];
  const [fecha, id] = Buffer.from(cursor, "base64url").toString().split("|");
  if (
    !fecha ||
    !id ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,6})?Z$/.test(fecha) ||
    Number.isNaN(Date.parse(fecha)) ||
    !/^[0-9a-f-]{36}$/.test(id)
  )
    return undefined;
  return [fecha, id];
}

/**
 * El token de la base (64 cifras hexadecimales, 32 bytes) va en el enlace en
 * base64url, más corto; la base guarda el resumen del token como ella lo da.
 */
const alEnlace = (token: string) => Buffer.from(token, "hex").toString("base64url");
const delEnlace = (texto: string) => Buffer.from(texto, "base64url").toString("hex");

/** El negocio y el token resumido del código del enlace. */
function delCodigo(codigo: string): { negocio: string; token: string } {
  const [negocio = "", token = ""] = codigo.split(".");
  return { negocio, token: resumen(delEnlace(token)) };
}

type Resultado<T> = { ok: T } | { fallo: Fallo };

export function rutasDeIntegrantes(d: DependenciasDeIntegrantes) {
  const app = new OpenAPIHono({
    defaultHook: (r) => {
      if (!r.success) return respuestaDeProblema(400, "identidad.errores.datos_invalidos");
      return undefined;
    },
  });

  const correr = async <T>(
    leer: DependenciasDeIntegrantes["sesion"],
    headers: Headers,
    abrir: (tx: Transaccion, s: SesionDeIntegrantes) => Promise<boolean>,
    fn: (tx: Transaccion, s: SesionDeIntegrantes) => Promise<T>,
  ): Promise<Resultado<T> & { s?: SesionDeIntegrantes }> => {
    const s = await leer(headers);
    if (!s) return { fallo: SIN_SESION };
    try {
      return await d.base.enTransaccion(async (tx) => {
        if (!(await abrir(tx, s))) return { fallo: NO_ENCONTRADO };
        return { ok: await fn(tx, s), s };
      });
    } catch (e) {
      const fallo = falloDeIdentidad(e) ?? d.falloDeLaAplicacion?.(e);
      if (fallo) return { fallo };
      throw e;
    }
  };
  /** Con el negocio activo de la sesión; sin uno, o sin membresía vigente, 404. */
  const enNegocio = <T>(
    headers: Headers,
    fn: (tx: Transaccion, s: SesionDeIntegrantes) => Promise<T>,
  ) =>
    correr(
      d.sesionConNegocio,
      headers,
      async (tx, s) =>
        s.negocioActivo !== null && (await d.portero.abrirNegocio(tx, s.cuenta, s.negocioActivo)),
      fn,
    );
  /** Con la persona, sin negocio. */
  const enPersona = <T>(
    headers: Headers,
    fn: (tx: Transaccion, s: SesionDeIntegrantes) => Promise<T>,
  ) => correr(d.sesion, headers, (tx, s) => d.portero.abrirPersona(tx, s.cuenta), fn);
  const fallar = (f: Fallo) => respuestaDeProblema(f.status, f.clave, f.detalle) as never;

  app.openapi(rutaPermisos, async (c) => {
    const r = await enNegocio(c.req.raw.headers, async (tx, s) => {
      const permisos = await tx.consultar<{ permiso: string; locales: string[] | null }>(
        "select permiso, locales from identidad.mis_permisos()",
      );
      const [m] = await tx.consultar<{ id: string; es_principal: boolean }>(
        "select m.id, m.es_principal from identidad.membresia m where m.id = identidad.membresia_vigente()",
      );
      const roles = await tx.consultar<{
        codigo: string;
        clave: string;
        alcance: "negocio" | "local";
      }>("select codigo, clave, alcance from identidad.roles_que_doy()");
      const [p] = await tx.consultar<{
        situacion: "sin_anotar" | "pendiente" | "activo";
        vigente: boolean;
      }>(
        "select (identidad.mi_segundo_paso()).situacion, identidad.segundo_paso_vigente($1) as vigente",
        [s.sesion],
      );
      return {
        membresiaId: m?.id ?? "",
        principal: m?.es_principal ?? false,
        permisos: permisos.map((f) => ({ codigo: f.permiso, locales: f.locales })),
        rolesQueDa: roles,
        segundoPaso: { situacion: p?.situacion ?? "sin_anotar", vigente: p?.vigente ?? false },
      };
    });
    if ("fallo" in r) return fallar(r.fallo);
    return c.json(r.ok, 200);
  });

  app.openapi(rutaIntegrantes, async (c) => {
    const { cursor, limite = 50 } = c.req.valid("query");
    const desde = leerCursor(cursor);
    if (!desde) return fallar({ status: 400, clave: "identidad.errores.datos_invalidos" });
    const r = await enNegocio(c.req.raw.headers, async (tx) => {
      const filas = await tx.consultar<{
        id: string;
        cuenta_id: string;
        nombre: string;
        correo: string;
        situacion: "activa" | "suspendida" | "de_baja";
        principal: boolean;
        es_usted: boolean;
        version: number;
        roles: { codigo: string; clave: string; localId: string | null }[];
        cursor_en: string;
      }>(
        `select *, to_char(creado_en at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as cursor_en
           from identidad.integrantes($1, $2, $3)`,
        [desde[0], desde[1], limite],
      );
      const invitaciones =
        cursor === undefined
          ? await tx.consultar<{
              id: string;
              correo: string;
              rol_codigo: string;
              rol_clave: string;
              establecimiento_id: string | null;
              vence_en: Date | string;
            }>("select * from identidad.invitaciones_pendientes()")
          : [];
      return { filas, invitaciones };
    });
    if ("fallo" in r) return fallar(r.fallo);
    const { filas, invitaciones } = r.ok;
    const ultimo = filas.at(-1);
    return c.json(
      {
        integrantes: filas.map((f) => ({
          id: f.id,
          cuentaId: f.cuenta_id,
          nombre: f.nombre,
          correo: f.correo,
          situacion: f.situacion,
          principal: f.principal,
          esUsted: f.es_usted,
          version: f.version,
          roles: f.roles,
        })),
        invitaciones: invitaciones.map((i) => ({
          id: i.id,
          correo: i.correo,
          rol: { codigo: i.rol_codigo, clave: i.rol_clave, localId: i.establecimiento_id },
          venceEn: iso(i.vence_en),
        })),
        siguiente: filas.length === limite && ultimo ? cursorDe(ultimo.cursor_en, ultimo.id) : null,
      },
      200,
    );
  });

  app.openapi(rutaInvitar, async (c) => {
    const pedido = c.req.valid("json");
    // El token lo deriva la base del op_id con su secreto y guarda solo su
    // resumen: el mismo op_id da el mismo enlace. Va solo en el enlace.
    const r = await enNegocio(c.req.raw.headers, async (tx, s) => {
      const [f] = await tx.consultar<{ id: string; vence_en: Date | string; token: string }>(
        "select id, vence_en, token from identidad.invitar($1, $2, $3, $4, $5)",
        [pedido.opId, s.sesion, pedido.correo, pedido.rol, pedido.localId],
      );
      return { f, negocio: s.negocioActivo ?? "" };
    });
    if ("fallo" in r) return fallar(r.fallo);
    if (!r.ok.f) return fallar(NO_ENCONTRADO);
    return c.json(
      {
        id: r.ok.f.id,
        enlace: `${d.origen}/invitacion#${r.ok.negocio}.${alEnlace(r.ok.f.token)}`,
        venceEn: iso(r.ok.f.vence_en),
      },
      201,
    );
  });

  app.openapi(rutaCancelar, async (c) => {
    const { id } = c.req.valid("param");
    const { opId } = c.req.valid("json");
    const r = await enNegocio(c.req.raw.headers, (tx) =>
      tx.consultar("select identidad.cancelar_invitacion($1, $2)", [opId, id]),
    );
    if ("fallo" in r) return fallar(r.fallo);
    return c.body(null, 204);
  });

  app.openapi(rutaVer, async (c) => {
    const { negocio, token } = delCodigo(c.req.valid("json").codigo);
    const r = await enPersona(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{
        negocio: string;
        rol_codigo: string;
        rol_clave: string;
        local: string | null;
        vence_en: Date | string;
        situacion: "pendiente" | "aceptada";
      }>("select * from identidad.ver_invitacion($1, $2)", [negocio, token]);
      return f;
    });
    if ("fallo" in r) return fallar(r.fallo);
    if (!r.ok) return fallar(NO_ENCONTRADO);
    return c.json(
      {
        negocio: r.ok.negocio,
        rol: { codigo: r.ok.rol_codigo, clave: r.ok.rol_clave },
        local: r.ok.local,
        venceEn: iso(r.ok.vence_en),
        situacion: r.ok.situacion,
      },
      200,
    );
  });

  app.openapi(rutaAceptar, async (c) => {
    const { codigo, enterado } = c.req.valid("json");
    const { negocio, token } = delCodigo(codigo);
    const r = await enPersona(c.req.raw.headers, async (tx, s) => {
      if (enterado) await d.antesDeAceptar?.(tx, enterado);
      await tx.consultar("select identidad.aceptar_invitacion($1, $2)", [negocio, token]);
      // Se lanza, y no se responde, para que la invitación no quede gastada.
      if (!(await d.entrar(tx, s.cuenta, negocio))) throw new SinMembresia();
    });
    if ("fallo" in r) return fallar(r.fallo);
    if (r.s) await d.anotarNegocioActivo(c.req.raw.headers, r.s.token, negocio);
    return c.json({ negocioId: negocio }, 200);
  });

  app.openapi(rutaRol, async (c) => {
    const { id } = c.req.valid("param");
    const p = c.req.valid("json");
    const r = await enNegocio(c.req.raw.headers, async (tx, s) => {
      const [f] = await tx.consultar<{ version: number }>(
        "select identidad.cambiar_rol($1, $2, $3, $4, $5, $6) as version",
        [p.opId, s.sesion, id, p.version, p.rol, p.localId],
      );
      return f?.version ?? 0;
    });
    if ("fallo" in r) return fallar(r.fallo);
    return c.json({ version: r.ok }, 200);
  });

  app.openapi(rutaSituacion, async (c) => {
    const { id, accion } = c.req.valid("param");
    const p = c.req.valid("json");
    const r = await enNegocio(c.req.raw.headers, async (tx, s) => {
      const [f] = await tx.consultar<{ version: number }>(
        "select identidad.cambiar_situacion($1, $2, $3, $4, $5) as version",
        [p.opId, s.sesion, id, p.version, HACIA[accion]],
      );
      return f?.version ?? 0;
    });
    if ("fallo" in r) return fallar(r.fallo);
    return c.json({ version: r.ok }, 200);
  });

  if (d.dejaNegocios) {
    app.openapi(rutaMisNegocios, async (c) => {
      const r = await enPersona(c.req.raw.headers, (tx) =>
        tx.consultar<{
          negocio_id: string;
          nombre: string;
          situacion: "activa" | "suspendida";
          es_principal: boolean;
          version: number;
          roles: string[];
        }>("select * from identidad.mis_lugares()"),
      );
      if ("fallo" in r) return fallar(r.fallo);
      const negocios = r.ok.map((l) => ({
        id: l.negocio_id,
        nombre: l.nombre,
        situacion: l.situacion,
        principal: l.es_principal,
        version: l.version,
        roles: l.roles,
      }));
      return c.json({ negocios }, 200);
    });

    app.openapi(rutaDejar, async (c) => {
      const { id } = c.req.valid("param");
      const p = c.req.valid("json");
      const r = await enPersona(c.req.raw.headers, async (tx, s) => {
        const [f] = await tx.consultar<{ version: number }>(
          "select identidad.dejar_negocio($1, $2, $3) as version",
          [p.opId, id, p.version],
        );
        if (!f) throw new Error("identidad.dejar_negocio no dijo la versión en que quedó");
        // Un pedido repetido puede llegar cuando ya volvió con otra invitación: sigue ahí.
        const [l] = await tx.consultar<{ sigue: boolean }>(
          "select exists (select 1 from identidad.mis_lugares() where negocio_id = $1) as sigue",
          [id],
        );
        return { version: f.version, sigue: l?.sigue ?? true, cuenta: s.cuenta };
      });
      if ("fallo" in r)
        // «Alguien cambió a esta persona» es para quien administra el equipo: aquí es ella misma.
        return fallar(
          r.fallo.clave === "identidad.errores.integrante_cambio"
            ? { ...r.fallo, clave: "identidad.errores.equipo_cambio" }
            : r.fallo,
        );
      // Sus sesiones dejan de tener ese negocio abierto: el portero ya no lo abriría.
      if (!r.ok.sigue)
        await d.soltarNegocioActivo(c.req.raw.headers, r.ok.cuenta, id.toLowerCase());
      return c.json({ version: r.ok.version }, 200);
    });
  }

  app.openapi(rutaSumarLocal, async (c) => {
    const p = c.req.valid("json");
    const r = await enNegocio(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{ id: string }>(
        "select identidad.agregar_local($1, $2, $3, $4, $5, $6) as id",
        [p.opId, p.nombre, p.direccion, p.distrito, p.divisionTerritorial ?? null, p.zonaHoraria],
      );
      return f?.id ?? "";
    });
    if ("fallo" in r) return fallar(r.fallo);
    return c.json({ id: r.ok }, 201);
  });

  app.openapi(rutaOlvidarLocales, async (c) => {
    const { opId } = c.req.valid("json");
    const r = await enNegocio(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{ locales: number }>(
        "select identidad.olvidar_locales($1) as locales",
        [opId],
      );
      if (!f) throw new Error("identidad.olvidar_locales no dijo cuántos locales olvidó");
      return f.locales;
    });
    if ("fallo" in r) return fallar(r.fallo);
    return c.json({ locales: r.ok }, 200);
  });

  return app;
}
