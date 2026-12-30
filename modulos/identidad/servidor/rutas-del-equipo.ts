// Las rutas del equipo de Coddvisor (RF-TAL-52, RF-TAL-25, EX-04; R44 de Talento): quién
// es del equipo, las invitaciones que esperan y el historial, para quien administra.
// Quien decide es la base: cada ruta abre a la persona del equipo con el portero y llama
// a su puerta. Lo que su rol no ve responde 404, igual que a quien no es del equipo: la
// ruta no dice qué existe. Las monta solo Talento: esas puertas viven en su base.
import { createHash } from "node:crypto";
import { nacioEnOtraPagina } from "@coddvisor/nucleo";
import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import {
  CambiarNombreDelEquipo,
  CambiarRolDelEquipo,
  CancelarInvitacionAlEquipo,
  CodigoDeInvitacionAlEquipo,
  DevolverAlEquipo,
  EnviarOtraVezAlEquipo,
  HistorialDelEquipo,
  InvitacionAlEquipoHecha,
  InvitacionAlEquipoVista,
  InvitacionesAlEquipo,
  InvitarAlEquipo,
  LugarDelEquipo,
  NombreDelEquipo,
  PaginaDelEquipo,
  PersonasDelEquipo,
  QuitarDelEquipo,
} from "../contratos/equipo.ts";
import { Problema } from "../contratos/problema.ts";
import { enlaceAlEquipo, parteSecretaDelEnlace } from "./correos-del-equipo.ts";
import type { BaseDeLaApp, Portero, Transaccion } from "./portero.ts";
import { respuestaDeProblema } from "./problema.ts";
import {
  crearRevisorDeCodigos,
  type OpcionesDeCodigos,
  PUERTAS_DEL_SEGUNDO_PASO,
} from "./revisar-codigo.ts";
import {
  type Fallo,
  falloDeIdentidad,
  INSTANTE,
  NO_ENCONTRADO,
  SIN_SESION,
} from "./rutas-de-integrantes.ts";

export interface SesionDelEquipo {
  readonly cuenta: string;
  readonly sesion: string;
}

export interface DependenciasDelEquipo {
  readonly base: BaseDeLaApp;
  readonly portero: Portero;
  readonly sesion: (headers: Headers) => Promise<SesionDelEquipo | null>;
  /** El origen de la web donde se acepta: el enlace va a su pantalla /equipo/invitacion. */
  readonly origen: string;
  /** El segundo paso del equipo: la llave que cifra los secretos, y su reloj en las pruebas. */
  readonly segundoPaso: OpcionesDeCodigos;
  /** Si hoy salen los correos de las invitaciones: la pantalla dice cuándo no. */
  readonly correoEncendido: boolean;
  /** Cuántas invitaciones se abren por conexión y por hora. La IP nunca se guarda. */
  readonly freno: { permitir(ip: string | null): boolean };
  /** El encabezado con la IP de la persona, el que pone el borde de confianza. */
  readonly cabeceraDeLaIp: string;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** El detalle de un error de la base, solo si tiene la forma que se espera: nunca otro texto suyo. */
const detalleDe = (e: unknown, forma: RegExp): { detalle?: readonly string[] } => {
  const { detail } = e as { detail?: unknown };
  return typeof detail === "string" && forma.test(detail) ? { detalle: [detail] } : {};
};

/** Lo que se estaba haciendo cuando la base negó un rol o a alguien del piso: cada una se resuelve distinto. */
type OperacionConRol = "invitar" | "enviar_otra_vez" | "cambiar_rol" | "devolver";
/** El rol ya no se da (CV465). Al enviar otra vez o devolver no se elige ninguno. */
const NO_SE_DA_EL_ROL: Readonly<Record<OperacionConRol, string>> = {
  invitar: "identidad.errores.rol_que_no_se_da",
  cambiar_rol: "identidad.errores.rol_que_no_se_da",
  enviar_otra_vez: "identidad.errores.rol_de_la_invitacion_ya_no_se_da",
  devolver: "identidad.errores.rol_que_tenia_ya_no_existe",
};

/** El fallo de un error de la base en lo que hace quien administra, o null si es del servidor (500). */
function falloDelEquipo(e: unknown, de?: OperacionConRol): Fallo | null {
  switch ((e as { code?: unknown }).code) {
    // Su rol no lo ve, o no lo hace hoy: como si no existiera.
    case "CV052":
    case "CV460":
    case "CV470":
      return NO_ENCONTRADO;
    // El código ya se usó. Se dice lo mismo que de uno que no corresponde.
    case "CV053":
      return CODIGO_NO_VALE;
    case "CV056":
      return DEMASIADOS_CODIGOS;
    // El detalle lleva a la persona o a la invitación que ya está.
    case "CV461":
      return { status: 409, clave: "identidad.errores.ya_es_del_equipo", ...detalleDe(e, UUID) };
    case "CV462":
      return {
        status: 409,
        clave: "identidad.errores.equipo_con_invitacion_pendiente",
        ...detalleDe(e, UUID),
      };
    case "CV463":
      return { status: 409, clave: "identidad.errores.estuvo_en_el_equipo", ...detalleDe(e, UUID) };
    // Desde cuándo se puede invitar otra vez.
    case "CV464":
      return {
        status: 429,
        clave: "identidad.errores.tope_de_invitaciones_al_equipo",
        ...detalleDe(e, INSTANTE),
      };
    case "CV465":
      return { status: 422, clave: NO_SE_DA_EL_ROL[de ?? "invitar"] };
    case "CV466":
      return { status: 409, clave: "identidad.errores.equipo_cambio" };
    // Cómo quedó: aceptada, cancelada o vencida.
    case "CV467":
      return {
        status: 410,
        clave: "identidad.errores.invitacion_al_equipo_cerrada",
        ...detalleDe(e, /^[a-z_]{1,20}$/),
      };
    case "CV471":
      return { status: 403, clave: "identidad.errores.es_su_propio_lugar" };
    // Al invitar o devolver, ya salió: era del piso, y no vuelve desde aquí.
    case "CV472":
      return {
        status: 403,
        clave:
          de === "invitar" || de === "devolver"
            ? "identidad.errores.era_del_piso"
            : "identidad.errores.es_del_piso",
      };
    // La cuenta de la persona a quien se cambia: suspendida u olvidada.
    case "CV100":
      return { status: 409, clave: "identidad.errores.cuenta_ya_no_activa" };
    default:
      return falloDeIdentidad(e);
  }
}

/** Cómo quedó una invitación que ya no vale, en palabras de quien la recibió. */
const YA_NO_VALE: Readonly<Record<string, string>> = {
  aceptada: "identidad.errores.invitacion_al_equipo_aceptada",
  vencida: "identidad.errores.invitacion_al_equipo_vencida",
  cancelada: "identidad.errores.invitacion_al_equipo_cancelada",
  sin_efecto: "identidad.errores.invitacion_al_equipo_sin_efecto",
};

/** El fallo de un error de la base para quien recibió la invitación, o null si es del servidor (500). */
function falloDeLaInvitacion(e: unknown): Fallo | null {
  const { code, detail } = e as { code?: unknown; detail?: unknown };
  switch (code) {
    // El enlace no es el vigente: se envió otra vez, o nunca fue.
    case "CV460":
      return { status: 404, clave: "identidad.errores.enlace_al_equipo_no_sirve" };
    case "CV467":
      return {
        status: 410,
        clave:
          (typeof detail === "string" && Object.hasOwn(YA_NO_VALE, detail) && YA_NO_VALE[detail]) ||
          "identidad.errores.invitacion_al_equipo_sin_efecto",
      };
    case "CV468":
      return { status: 403, clave: "identidad.errores.invitacion_de_otro_correo" };
    case "CV469":
      return { status: 403, clave: "identidad.errores.equipo_solo_con_google" };
    // No preparó su app, o no le dio su primer código.
    case "CV111":
    case "CV112":
      return { status: 403, clave: "identidad.errores.falta_su_app" };
    case "CV056":
      return DEMASIADOS_CODIGOS;
    // La cuenta se cerró mientras aceptaba.
    case "CV052":
    case "CV100":
      return SIN_SESION;
    default:
      return falloDeIdentidad(e);
  }
}
const MUCHAS_ABIERTAS: Fallo = {
  status: 429,
  clave: "identidad.errores.muchas_invitaciones_abiertas",
};

const CODIGO_NO_VALE: Fallo = { status: 400, clave: "identidad.errores.codigo_no_vale" };
const DEMASIADOS_CODIGOS: Fallo = { status: 429, clave: "identidad.errores.demasiados_codigos" };
const FALTA_APP: Fallo = { status: 403, clave: "identidad.errores.falta_app" };

const json = <T extends z.ZodType>(schema: T, description: string) => ({
  content: { "application/json": { schema } },
  description,
});
const problema = (description: string) => ({
  content: { "application/problem+json": { schema: Problema } },
  description,
});
const DE_LISTA = {
  400: problema("Un cursor de otra lista o un límite inválido"),
  401: problema("Sin sesión, o el pedido nació en otra página"),
  404: problema("No es del equipo, o su rol no lo ve"),
};

const rutaPersonas = createRoute({
  method: "get",
  path: "/api/equipo/personas",
  request: { query: PaginaDelEquipo },
  responses: {
    200: json(PersonasDelEquipo, "Quiénes son y fueron del equipo, y los roles que se pueden dar"),
    ...DE_LISTA,
  },
});
const rutaInvitaciones = createRoute({
  method: "get",
  path: "/api/equipo/personas/invitaciones",
  request: { query: PaginaDelEquipo },
  responses: {
    200: json(InvitacionesAlEquipo, "Las invitaciones que esperan respuesta, sin su enlace"),
    ...DE_LISTA,
  },
});
const rutaHistorial = createRoute({
  method: "get",
  path: "/api/equipo/personas/historial",
  request: { query: PaginaDelEquipo },
  responses: {
    200: json(HistorialDelEquipo, "Los cambios del equipo, del más nuevo al más viejo"),
    ...DE_LISTA,
  },
});

const cuerpo = <T extends z.ZodType>(schema: T) => ({
  body: { content: { "application/json": { schema } }, required: true },
});
const Id = z.object({ id: z.uuid() });
/** Lo que responde toda ruta que cambia algo del equipo. */
const DE_CAMBIO = {
  401: problema("Sin sesión, o el pedido nació en otra página"),
  404: problema("No es del equipo, su rol no lo hace, o no existe en este sistema"),
};
/** Lo que se suma cuando pide un código nuevo de la app. */
const DE_CODIGO = {
  403: problema("Su app de códigos falta, o todavía no da accesos (el detalle dice desde cuándo)"),
  429: problema(
    "Demasiados códigos equivocados, o el tope de invitaciones del día (el detalle dice desde cuándo se puede)",
  ),
};
const rutaInvitar = createRoute({
  method: "post",
  path: "/api/equipo/personas/invitaciones",
  request: cuerpo(InvitarAlEquipo),
  responses: {
    201: json(InvitacionAlEquipoHecha, "La invitación con su enlace; el mismo op_id da lo mismo"),
    400: problema("Datos inválidos, o un código que no corresponde o ya se usó"),
    ...DE_CAMBIO,
    ...DE_CODIGO,
    409: problema(
      "Ya es del equipo, ya tiene una invitación, estuvo antes (el detalle dice cuál), o el op_id con otros datos",
    ),
    410: problema("La invitación de ese op_id ya se cerró (el detalle dice cómo quedó)"),
    422: problema("Ese rol no se da al invitar"),
  },
});
const rutaReenviar = createRoute({
  method: "post",
  path: "/api/equipo/personas/invitaciones/{id}/reenviar",
  request: { params: Id, ...cuerpo(EnviarOtraVezAlEquipo) },
  responses: {
    200: json(
      InvitacionAlEquipoHecha,
      "La misma invitación con un enlace nuevo; el anterior deja de servir",
    ),
    400: problema("Datos inválidos, o un código que no corresponde o ya se usó"),
    ...DE_CAMBIO,
    ...DE_CODIGO,
    409: problema("Se envió otra vez desde que se vio, o el op_id con otros datos"),
    410: problema("Ya no espera respuesta (el detalle dice cómo quedó)"),
    422: problema("Ese rol ya no se da al invitar"),
  },
});
const rutaCancelar = createRoute({
  method: "post",
  path: "/api/equipo/personas/invitaciones/{id}/cancelar",
  request: { params: Id, ...cuerpo(CancelarInvitacionAlEquipo) },
  responses: {
    204: { description: "La invitación quedó cancelada: su enlace ya no sirve" },
    400: problema("Datos inválidos"),
    ...DE_CAMBIO,
    409: problema("Se envió otra vez desde que se vio, o el op_id con otros datos"),
    410: problema("Ya no espera respuesta (el detalle dice cómo quedó)"),
  },
});

/** Una persona del equipo, por el lugar que se vio en la lista: si ya no es ese, cambió. */
const Lugar = z.object({ lugar: z.uuid() });
const YA_CAMBIO = "Cambió desde que se vio, o el op_id con otros datos";
const NO_SE_MUEVE = "Es su propio lugar, o es del piso del equipo";
const NO_SE_MUEVE_O_FALTA_APP = `${NO_SE_MUEVE}; o su app de códigos falta o todavía no da accesos`;
const rutaNombre = createRoute({
  method: "post",
  path: "/api/equipo/personas/{lugar}/nombre",
  request: { params: Lugar, ...cuerpo(CambiarNombreDelEquipo) },
  responses: {
    200: json(NombreDelEquipo, "El nombre que quedó; el anterior sigue en el historial"),
    400: problema("Datos inválidos"),
    ...DE_CAMBIO,
    409: problema(YA_CAMBIO),
  },
});
const rutaRol = createRoute({
  method: "post",
  path: "/api/equipo/personas/{lugar}/rol",
  request: { params: Lugar, ...cuerpo(CambiarRolDelEquipo) },
  responses: {
    200: json(LugarDelEquipo, "Su lugar nuevo, con ese rol: vale desde su pedido siguiente"),
    400: problema("Datos inválidos, o un código que no corresponde o ya se usó"),
    ...DE_CAMBIO,
    ...DE_CODIGO,
    403: problema(NO_SE_MUEVE_O_FALTA_APP),
    409: problema(YA_CAMBIO),
    422: problema("Ese rol no se da desde el panel"),
  },
});
const rutaQuitar = createRoute({
  method: "post",
  path: "/api/equipo/personas/{lugar}/quitar",
  request: { params: Lugar, ...cuerpo(QuitarDelEquipo) },
  responses: {
    204: { description: "Ya no tiene acceso: su pedido siguiente no recibe nada" },
    400: problema("Datos inválidos"),
    ...DE_CAMBIO,
    403: problema(NO_SE_MUEVE),
    409: problema(YA_CAMBIO),
  },
});
const rutaDevolver = createRoute({
  method: "post",
  path: "/api/equipo/personas/{lugar}/devolver",
  request: { params: Lugar, ...cuerpo(DevolverAlEquipo) },
  responses: {
    200: json(LugarDelEquipo, "Su lugar nuevo, con el rol que tenía"),
    400: problema("Datos inválidos, o un código que no corresponde o ya se usó"),
    ...DE_CAMBIO,
    ...DE_CODIGO,
    403: problema(NO_SE_MUEVE_O_FALTA_APP),
    409: problema(`${YA_CAMBIO}; o la cuenta de esa persona ya no está activa`),
    422: problema("El rol que tenía ya no rige"),
  },
});

const rutaVer = createRoute({
  method: "post",
  path: "/api/equipo/invitacion/ver",
  request: cuerpo(CodigoDeInvitacionAlEquipo),
  responses: {
    200: json(
      InvitacionAlEquipoVista,
      "Cómo está la invitación; el rol, el nombre y quién invita, solo a la persona invitada",
    ),
    400: problema("El enlace está incompleto"),
    404: problema("El enlace no es el vigente, o no existe"),
    429: problema("Demasiadas invitaciones abiertas desde esa conexión"),
  },
});
const rutaAceptar = createRoute({
  method: "post",
  path: "/api/equipo/invitacion/aceptar",
  request: cuerpo(CodigoDeInvitacionAlEquipo),
  responses: {
    204: { description: "La cuenta ya es del equipo con su rol; repetirlo da lo mismo" },
    400: problema("El enlace está incompleto"),
    401: problema("Sin sesión, o la cuenta ya no está activa"),
    403: problema(
      "Es para otro correo, no se entró con Google, o falta su app de códigos o su código en esta sesión",
    ),
    404: problema("El enlace no es el vigente, o no existe"),
    410: problema("Venció, se canceló, ya se usó o quedó sin efecto (lo dice la clave)"),
    429: problema("Demasiadas invitaciones abiertas desde esa conexión, o la app bloqueada"),
  },
});

type Resultado<T> = { ok: T } | { fallo: Fallo };

/** Una fecha de la base como texto ISO, o null: en un jsonb viene con la zona de la sesión. */
const iso = (v: string | null): string | null => (v === null ? null : new Date(v).toISOString());

export function rutasDelEquipo(d: DependenciasDelEquipo) {
  const app = new OpenAPIHono({
    defaultHook: (r) => {
      if (!r.success) return respuestaDeProblema(400, "identidad.errores.datos_invalidos");
      return undefined;
    },
  });

  /** Con la persona del equipo abierta. Un pedido que nació en otra página no cuenta con su sesión (RF-TAL-25). */
  const conEquipo = async <T>(
    headers: Headers,
    fn: (tx: Transaccion, s: SesionDelEquipo) => Promise<T>,
    de?: OperacionConRol,
  ): Promise<Resultado<T>> => {
    if (nacioEnOtraPagina(headers.get("sec-fetch-site"))) return { fallo: SIN_SESION };
    const s = await d.sesion(headers);
    if (!s) return { fallo: SIN_SESION };
    try {
      return await d.base.enTransaccion(async (tx): Promise<Resultado<T>> => {
        if (!(await d.portero.abrirEquipo(tx, s.cuenta, s.sesion))) return { fallo: NO_ENCONTRADO };
        return { ok: await fn(tx, s) };
      });
    } catch (e) {
      const fallo = falloDelEquipo(e, de);
      if (fallo) return { fallo };
      throw e;
    }
  };
  const codigos = crearRevisorDeCodigos(d.segundoPaso);
  const PUERTAS = PUERTAS_DEL_SEGUNDO_PASO["/api/equipo"];
  /**
   * Lo que da un acceso y pide un código nuevo. Primero se revisa el código, en su propia
   * transacción y con el candado de la app: el que no corresponde se cuenta ahí mismo, y a
   * los cinco la app se bloquea aunque lleguen cien a la vez. Un código malo no llega a la
   * puerta: no dice nada de la persona que se escribió. Después la puerta gasta el bueno.
   *
   * Repetir un pedido que ya se hizo no es equivocarse, aunque su código haya pasado: va a
   * la puerta sin paso, que responde lo mismo que la primera vez.
   */
  const conCodigo = async <T>(
    headers: Headers,
    { opId, codigo }: { readonly opId: string; readonly codigo: string },
    de: OperacionConRol,
    fn: (tx: Transaccion, paso: number | null) => Promise<T>,
  ): Promise<Resultado<T>> => {
    type Revision = { readonly paso: number | null } | { readonly fallo: Fallo };
    const revisado = await conEquipo(headers, async (tx, s): Promise<Revision> => {
      await codigos.trabarApp(tx, s.cuenta);
      const [ya] = await tx.consultar<{ hecha: boolean }>(
        "select identidad.ya_hizo_en_el_equipo($1) as hecha",
        [opId],
      );
      const app_ = await codigos.leerApp(tx, PUERTAS);
      // Uno que ya se usó también corresponde: es la puerta quien dice que se usó.
      const paso = app_.bloqueada ? null : codigos.pasoDe(app_, s.cuenta, codigo, 0);
      if (paso !== null || ya?.hecha) return { paso };
      if (app_.secreto_cifrado === null) return { fallo: FALTA_APP };
      if (app_.bloqueada) return { fallo: DEMASIADOS_CODIGOS };
      const { bloqueada, clave } = await codigos.contarEquivocado(tx, PUERTAS, s.sesion);
      if (!bloqueada) return { fallo: CODIGO_NO_VALE };
      return { fallo: clave ? { status: 429, clave } : DEMASIADOS_CODIGOS };
    });
    if ("fallo" in revisado) return revisado;
    if ("fallo" in revisado.ok) return { fallo: revisado.ok.fallo };
    const { paso } = revisado.ok;
    return conEquipo(headers, (tx) => fn(tx, paso), de);
  };
  const fallar = (f: Fallo) => respuestaDeProblema(f.status, f.clave, f.detalle) as never;

  /** Una página de una de las tres listas, como la arma la base. */
  const pagina = async <F>(
    tx: Transaccion,
    puerta: "personas_del_equipo" | "invitaciones_al_equipo" | "historial_del_equipo",
    { cursor, limite }: z.infer<typeof PaginaDelEquipo>,
  ): Promise<{ filas: F[]; cursor: string | null }> => {
    const [f] = await tx.consultar<{ p: { filas: F[]; cursor: string | null } }>(
      `select identidad.${puerta}($1, $2) as p`,
      [cursor ?? null, limite ?? null],
    );
    if (!f) throw new Error(`identidad.${puerta} no respondió`);
    return f.p;
  };

  app.openapi(rutaPersonas, async (c) => {
    const r = await conEquipo(c.req.raw.headers, async (tx) => {
      const p = await pagina<PersonasDelEquipo["filas"][number] & { cuentaId: string }>(
        tx,
        "personas_del_equipo",
        c.req.valid("query"),
      );
      const rolesQueSeDan = await tx.consultar<PersonasDelEquipo["rolesQueSeDan"][number]>(
        "select codigo, clave from identidad.roles_que_se_dan_al_invitar()",
      );
      const [n] = await tx.consultar<{ numeros: PersonasDelEquipo["numeros"] }>(
        "select identidad.numeros_del_equipo() as numeros",
      );
      if (!n) throw new Error("identidad.numeros_del_equipo no respondió");
      return { ...p, rolesQueSeDan, numeros: n.numeros };
    });
    if ("fallo" in r) return fallar(r.fallo);
    return c.json(
      {
        // El id de la cuenta se queda aquí: la pantalla no lo usa.
        filas: r.ok.filas.map(({ cuentaId: _, ...f }) => ({
          ...f,
          desde: iso(f.desde) ?? f.desde,
          hasta: iso(f.hasta),
          enElEquipoDesde: iso(f.enElEquipoDesde) ?? f.enElEquipoDesde,
          ultimaVez: iso(f.ultimaVez),
        })),
        cursor: r.ok.cursor,
        rolesQueSeDan: r.ok.rolesQueSeDan,
        numeros: r.ok.numeros,
      },
      200,
    );
  });

  app.openapi(rutaInvitaciones, async (c) => {
    const r = await conEquipo(c.req.raw.headers, (tx) =>
      pagina<InvitacionesAlEquipo["filas"][number]>(
        tx,
        "invitaciones_al_equipo",
        c.req.valid("query"),
      ),
    );
    if ("fallo" in r) return fallar(r.fallo);
    return c.json(
      {
        filas: r.ok.filas.map((f) => ({
          ...f,
          enviadaEn: iso(f.enviadaEn),
          venceEn: iso(f.venceEn) ?? f.venceEn,
        })),
        cursor: r.ok.cursor,
        correoEncendido: d.correoEncendido,
      },
      200,
    );
  });

  app.openapi(rutaHistorial, async (c) => {
    const r = await conEquipo(c.req.raw.headers, (tx) =>
      pagina<HistorialDelEquipo["filas"][number]>(tx, "historial_del_equipo", c.req.valid("query")),
    );
    if ("fallo" in r) return fallar(r.fallo);
    return c.json(
      {
        filas: r.ok.filas.map((f) => ({ ...f, cuando: iso(f.cuando) ?? f.cuando })),
        cursor: r.ok.cursor,
      },
      200,
    );
  });

  /** Una puerta que devuelve el id de lo que dejó. El de un nombre va vacío si se guardó el mismo de su cuenta. */
  const unId = async (
    tx: Transaccion,
    puerta: "corregir_nombre_del_equipo" | "cambiar_rol_del_equipo" | "devolver_al_equipo",
    datos: readonly unknown[],
  ): Promise<string | null> => {
    const [f] = await tx.consultar<{ id: string | null }>(
      `select identidad.${puerta}(${datos.map((_, n) => `$${n + 1}`).join(", ")}) as id`,
      datos,
    );
    if (!f) throw new Error(`identidad.${puerta} no respondió`);
    return f.id;
  };
  /** El lugar que quedó abierto: la base siempre lo dice. */
  const unLugar = async (...x: Parameters<typeof unId>): Promise<string> => {
    const id = await unId(...x);
    if (id === null) throw new Error(`identidad.${x[1]} no dijo cuál quedó`);
    return id;
  };

  interface FilaHecha {
    readonly id: string;
    readonly numero_de_envio: number;
    readonly vence_en: Date | string;
    readonly enlace: string | null;
  }
  const hecha = (f: FilaHecha) => ({
    id: f.id,
    envio: f.numero_de_envio,
    venceEn: new Date(f.vence_en).toISOString(),
    enlace: f.enlace === null ? null : enlaceAlEquipo(d.origen, f.id, f.enlace),
    correoEncendido: d.correoEncendido,
  });

  app.openapi(rutaInvitar, async (c) => {
    const p = c.req.valid("json");
    const r = await conCodigo(c.req.raw.headers, p, "invitar", (tx, paso) =>
      tx.consultar<FilaHecha>("select * from identidad.invitar_al_equipo($1, $2, $3, $4, $5)", [
        p.opId,
        paso,
        p.correo,
        p.nombre,
        p.rol,
      ]),
    );
    if ("fallo" in r) return fallar(r.fallo);
    const [f] = r.ok;
    if (!f) throw new Error("identidad.invitar_al_equipo no devolvió la invitación");
    return c.json(hecha(f), 201);
  });

  app.openapi(rutaReenviar, async (c) => {
    const { id } = c.req.valid("param");
    const p = c.req.valid("json");
    const r = await conCodigo(c.req.raw.headers, p, "enviar_otra_vez", (tx, paso) =>
      tx.consultar<FilaHecha>("select * from identidad.enviar_otra_vez_al_equipo($1, $2, $3, $4)", [
        p.opId,
        paso,
        id,
        p.envio,
      ]),
    );
    if ("fallo" in r) return fallar(r.fallo);
    const [f] = r.ok;
    if (!f) throw new Error("identidad.enviar_otra_vez_al_equipo no devolvió la invitación");
    return c.json(hecha(f), 200);
  });

  app.openapi(rutaCancelar, async (c) => {
    const { id } = c.req.valid("param");
    const p = c.req.valid("json");
    const r = await conEquipo(c.req.raw.headers, (tx) =>
      tx.consultar("select identidad.cancelar_invitacion_al_equipo($1, $2, $3)", [
        p.opId,
        id,
        p.envio,
      ]),
    );
    if ("fallo" in r) return fallar(r.fallo);
    return c.body(null, 204);
  });

  app.openapi(rutaNombre, async (c) => {
    const { lugar } = c.req.valid("param");
    const p = c.req.valid("json");
    const r = await conEquipo(c.req.raw.headers, (tx) =>
      unId(tx, "corregir_nombre_del_equipo", [p.opId, lugar, p.nombreId, p.nombre]),
    );
    if ("fallo" in r) return fallar(r.fallo);
    return c.json({ nombreId: r.ok }, 200);
  });

  app.openapi(rutaRol, async (c) => {
    const { lugar } = c.req.valid("param");
    const p = c.req.valid("json");
    const r = await conCodigo(c.req.raw.headers, p, "cambiar_rol", (tx, paso) =>
      unLugar(tx, "cambiar_rol_del_equipo", [p.opId, paso, lugar, p.rol]),
    );
    if ("fallo" in r) return fallar(r.fallo);
    return c.json({ lugarId: r.ok }, 200);
  });

  app.openapi(rutaQuitar, async (c) => {
    const { lugar } = c.req.valid("param");
    const p = c.req.valid("json");
    const r = await conEquipo(c.req.raw.headers, (tx) =>
      tx.consultar("select identidad.quitar_del_equipo($1, $2)", [p.opId, lugar]),
    );
    if ("fallo" in r) return fallar(r.fallo);
    return c.body(null, 204);
  });

  app.openapi(rutaDevolver, async (c) => {
    const { lugar } = c.req.valid("param");
    const p = c.req.valid("json");
    const r = await conCodigo(c.req.raw.headers, p, "devolver", (tx, paso) =>
      unLugar(tx, "devolver_al_equipo", [p.opId, paso, lugar]),
    );
    if ("fallo" in r) return fallar(r.fallo);
    return c.json({ lugarId: r.ok }, 200);
  });

  // -------------------------------------------------------------------------
  // Quien recibió la invitación.
  // -------------------------------------------------------------------------
  /** La invitación y el resumen de su parte secreta: la base compara el resumen, nunca la guarda. */
  const delCodigo = (codigo: string): [string, string] => {
    const [invitacion = "", parte = ""] = codigo.split(".");
    const resumen = createHash("sha256").update(parteSecretaDelEnlace(parte)).digest("hex");
    return [invitacion, resumen];
  };
  const traducir = async <T>(que: Promise<Resultado<T>>): Promise<Resultado<T>> => {
    try {
      return await que;
    } catch (e) {
      const fallo = falloDeLaInvitacion(e);
      if (fallo) return { fallo };
      throw e;
    }
  };
  /** La sesión del pedido; ninguna, si nació en otra página. */
  const sesionPropia = async (headers: Headers) =>
    nacioEnOtraPagina(headers.get("sec-fetch-site")) ? null : d.sesion(headers);

  app.openapi(rutaVer, async (c) => {
    if (!d.freno.permitir(c.req.header(d.cabeceraDeLaIp) ?? null)) return fallar(MUCHAS_ABIERTAS);
    const s = await sesionPropia(c.req.raw.headers);
    const r = await traducir(
      d.base.enTransaccion(async (tx) => {
        // Sin haber entrado, o con una cuenta que ya no está activa, la base dice solo cómo está.
        if (s) await d.portero.abrirPersona(tx, s.cuenta);
        const [f] = await tx.consultar<{
          situacion: InvitacionAlEquipoVista["situacion"];
          es_suya: boolean;
          rol: string | null;
          nombre: string | null;
          invita: string | null;
          vence_en: Date | string | null;
        }>(
          "select * from identidad.ver_invitacion_al_equipo($1, $2)",
          delCodigo(c.req.valid("json").codigo),
        );
        if (!f) throw new Error("identidad.ver_invitacion_al_equipo no respondió");
        return { ok: f };
      }),
    );
    if ("fallo" in r) return fallar(r.fallo);
    const { situacion, es_suya, rol, nombre, invita, vence_en } = r.ok;
    return c.json(
      {
        situacion,
        esSuya: es_suya,
        rol,
        nombre,
        invita,
        venceEn: vence_en === null ? null : new Date(vence_en).toISOString(),
      },
      200,
    );
  });

  app.openapi(rutaAceptar, async (c) => {
    if (!d.freno.permitir(c.req.header(d.cabeceraDeLaIp) ?? null)) return fallar(MUCHAS_ABIERTAS);
    const s = await sesionPropia(c.req.raw.headers);
    if (!s) return fallar(SIN_SESION);
    const r = await traducir(
      d.base.enTransaccion(async (tx): Promise<Resultado<true>> => {
        if (!(await d.portero.abrirPersona(tx, s.cuenta))) return { fallo: SIN_SESION };
        await tx.consultar("select identidad.aceptar_invitacion_al_equipo($1, $2, $3)", [
          ...delCodigo(c.req.valid("json").codigo),
          s.sesion,
        ]);
        return { ok: true };
      }),
    );
    if ("fallo" in r) return fallar(r.fallo);
    return c.body(null, 204);
  });

  return app;
}
