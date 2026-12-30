// Las rutas de empleo (RF-TAL-03 a 07): el negocio guarda, publica y cierra
// sus avisos; cualquiera ve la lista pública sin entrar; el equipo de
// Coddvisor lee y resuelve la cola. Cada ruta, en una transacción que abre el
// portero; lo ajeno responde 404. Las postulaciones (R3) están en
// rutas-de-postulaciones.ts y se montan aquí. Desde R5, cualquiera reporta un
// aviso desde su ficha (RF-TAL-17), con un freno por IP en la memoria.
import { Buffer } from "node:buffer";
import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import {
  Aviso,
  AvisoGuardado,
  AvisoNuevo,
  CambioDelAviso,
  Catalogos,
  type DatosDelAviso,
  FichaPublica,
  GrupoDeAvisos,
  ListaPublica,
  MisAvisos,
  PedidoDeCerrar,
  PedidoDePublicar,
  ResultadoDeCerrar,
  ResultadoDePublicar,
  VistaDelCierre,
} from "../contratos/aviso.ts";
import { ListaDeDistritos, PaisDeLaLista } from "../contratos/distrito.ts";
import {
  Caso,
  CifrasDeTalento,
  Cola,
  ConLocalDelNegocio,
  DireccionMarcada,
  LoAnotado,
  NegociosDelEquipo,
  PaginaSinRevisar,
  PedirAnotado,
  PedirCifras,
  PedirCifrasSinRevisar,
  PedirNegocios,
  type Periodo,
  QuienesVenElPanel,
  Resolver,
  Resuelto,
  VerificarDireccion,
} from "../contratos/equipo.ts";
import {
  type Escribanos,
  EscribirACoddvisor,
  MensajeACoddvisor,
  MensajeRecibido,
  MensajeRespondido,
} from "../contratos/escribanos.ts";
import type { NegocioDelAviso } from "../contratos/ficha-del-negocio.ts";
import {
  CorreccionDelIdentificador,
  CorregirIdentificador,
  IdentificadorCorregido,
} from "../contratos/identificador.ts";
import { ListaDeRequisitos, ListasDelPerfil, type Requisito } from "../contratos/perfil.ts";
import type {
  ConsultasPorPais,
  EsDePersonaNatural,
  RevisarIdentificadorTributario,
} from "../contratos/puertos.ts";
import { ReportarAviso, ReporteRecibido } from "../contratos/reporte.ts";
import type { ParteDeLosTerminos } from "../contratos/terminos.ts";
import { AnotarVisita } from "../contratos/visita.ts";
import { cabeceraDeAviso, cabeceraDeLoQueNoEsta } from "./cabecera.ts";
import { ConId, crearContextos, cuerpo, fecha, json, problema, SIN_SESION } from "./comun.ts";
import type { FrenoPorIp } from "./freno.ts";
import { AVISOS_CON_SU_GRUPO, LOCALES_DE_LA_CUENTA } from "./grupos-de-avisos.ts";
import {
  conOtraClave,
  type Fallo,
  FalloEnLaTransaccion,
  falloDeLaBase,
  NO_ENCONTRADO,
  respuesta,
} from "./problema.ts";
import type { BaseDeEmpleo, LeerSesion, PorteroDeEmpleo, Transaccion } from "./puertas.ts";
import { CabeceraDelEnlace, ConReferencia, Referencia } from "./referencias.ts";
import { rutasDeLaFicha } from "./rutas-de-la-ficha.ts";
import { rutasDeNovedades } from "./rutas-de-novedades.ts";
import { rutasDePostulaciones } from "./rutas-de-postulaciones.ts";
import { rutasDeTerminos } from "./rutas-de-terminos.ts";
import { rutasDelInicio } from "./rutas-del-inicio.ts";
import { rutasDelLocal } from "./rutas-del-local.ts";
import { rutasParaPublicar } from "./rutas-para-publicar.ts";

export interface DependenciasDeEmpleo {
  readonly base: BaseDeEmpleo;
  readonly portero: PorteroDeEmpleo;
  readonly sesion: LeerSesion;
  /**
   * La sesión para lo que pide un negocio: donde nadie lo elige en una pantalla,
   * con el único de la persona. Si falta, la misma de arriba.
   */
  readonly sesionConNegocio?: LeerSesion;
  /** El origen de la web de Talento: de ahí salen la imagen y la dirección de un enlace. */
  readonly origenDeLaWeb: string;
  /** La consulta del identificador tributario de cada país. */
  readonly consultas: ConsultasPorPais;
  /** La regla del identificador tributario de cada país, para corregirlo (R29). */
  readonly revisarIdentificador?: RevisarIdentificadorTributario;
  /** Si un identificador es de una persona natural, con la regla de su país (R46). Sin ella, se trata como si lo fuera. */
  readonly esDePersonaNatural?: EsDePersonaNatural;
  /** Cuántos segundos puede guardar el borde lo público. */
  readonly segundosEnElBorde?: number;
  /** El freno por IP de los reportes, con el tope que da el entorno del servidor. */
  readonly frenoDeReportes: FrenoPorIp;
  /** El encabezado de confianza del que sale la IP de quien reporta (lo da el entorno). */
  readonly cabeceraDeLaIp: string;
  /** El freno por IP de las visitas, con el tope que da el entorno. */
  readonly frenoDeVisitas?: FrenoPorIp;
  /** El de las vistas de cada aviso (RF-TAL-61): aparte, para que abrir avisos no gaste el de las visitas. */
  readonly frenoDeVistas?: FrenoPorIp;
  /**
   * La web real cuyas visitas se cuentan (RF-TAL-24): su origen y el país
   * donde opera Talento, los dos del entorno. Sin ellos, o sin freno, no se
   * cuenta nada.
   */
  readonly visitas?: { readonly origen: string; readonly pais?: string | undefined };
}

/** Lo que responde contar una visita o una vista, se haya contado o no. */
const recibida = () =>
  new Response(null, {
    status: 204,
    headers: { "cache-control": "private, no-store" },
  }) as never;

const LIMITE_PUBLICO = 20;
const LIMITE_MAXIMO = 50;
/**
 * Cuántos distritos entrega la lista de un país, a lo más. La lista baja entera
 * al teléfono (R20, plan: «La lista de distritos baja una vez al teléfono»);
 * con más que esto la búsqueda tiene que pasar al servidor, y mientras tanto la
 * ruta falla en vez de entregar una lista recortada. Con el Perú (unos 1900)
 * sobra.
 */
export const MAXIMO_DE_DISTRITOS = 10_000;
/** Lo mismo con los requisitos de un país: hoy son 32 en el Perú. */
export const MAXIMO_DE_REQUISITOS = 1_000;

/** Las palabras y el código de una dirección, como van tras /aviso/ (RF-TAL-31). */
const direccionDe = (aviso: string) =>
  `(select concat_ws('-', nullif(d.palabras, ''), d.codigo) from empleo.direccion_de_aviso d where d.id = ${aviso})`;
const IDENTIFICADOR = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CODIGO_AL_FINAL = /(?:^|-)([2-9a-hjkmnp-z]{6})$/;

/**
 * El id del aviso de una referencia: el identificador de antes, o la dirección,
 * que se busca solo por su código (las palabras son para leerla). Vacío si no
 * es ninguna de las dos.
 */
async function avisoDe(tx: Transaccion, referencia: string): Promise<string | null> {
  if (IDENTIFICADOR.test(referencia)) return referencia;
  const codigo = CODIGO_AL_FINAL.exec(referencia)?.[1];
  if (!codigo) return null;
  const [f] = await tx.consultar<{ id: string }>(
    "select id from empleo.direccion_de_aviso where codigo = $1",
    [codigo],
  );
  return f?.id ?? null;
}

// ---------------------------------------------------------------------------
// Las rutas, como contrato.
// ---------------------------------------------------------------------------
const rutaCatalogos = createRoute({
  method: "get",
  path: "/api/talento/publico/catalogos",
  responses: {
    200: json(
      Catalogos,
      "Las unidades, los oficios, los motivos, y el consentimiento y los términos que rigen",
    ),
  },
});
const rutaDistritos = createRoute({
  method: "get",
  path: "/api/talento/publico/paises/{pais}/distritos",
  request: { params: PaisDeLaLista },
  responses: {
    200: json(ListaDeDistritos, "Los distritos activos del país; vacía si aún no tiene lista"),
    400: problema("El país no son dos letras mayúsculas"),
  },
});
const rutaListasDelPerfil = createRoute({
  method: "get",
  path: "/api/talento/publico/paises/{pais}/perfil",
  request: { params: PaisDeLaLista },
  responses: {
    200: json(ListasDelPerfil, "Las opciones del perfil de ese país, y cuánto se puede elegir"),
    400: problema("El país no son dos letras mayúsculas"),
  },
});
const rutaRequisitos = createRoute({
  method: "get",
  path: "/api/talento/publico/paises/{pais}/requisitos",
  request: { params: PaisDeLaLista },
  responses: {
    200: json(ListaDeRequisitos, "Los requisitos activos del país, con los oficios donde salen"),
    400: problema("El país no son dos letras mayúsculas"),
  },
});
/**
 * La página de la lista pública (RF-TAL-07): lo visible y no vencido, del más
 * nuevo al más viejo, desde el cursor ($1 publicado_en, $2 id) y con $3
 * filas. Lee solo lo publicado dentro de los días más largos de cualquier
 * plan (R10, decisión 8): lo vencido no pesa aunque siga visible en la tabla.
 * Se exporta para su prueba.
 */
export const CONSULTA_DE_LA_LISTA_PUBLICA = `select p.id, p.puesto, p.oficio_codigo, p.distrito, p.publicado_en,
                ${direccionDe("p.id")} as direccion,
                to_char(p.publicado_en at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as cursor_en,
                coalesce((select json_agg(json_build_object('sueldo', o.sueldo::text, 'decimales', o.moneda_decimales,
                    'moneda', o.moneda_codigo, 'unidad', o.unidad_codigo, 'horasPorSemana', o.horas_por_semana,
                    'diasPorSemana', o.dias_por_semana, 'personas', o.personas) order by o.orden)
                  from empleo.opcion_publicada o where o.aviso_publicado_id = p.id and o.estado = 'activo'), '[]') as opciones
           from empleo.aviso_publicado p
          where p.situacion = 'visible' and p.estado = 'activo' and p.vence_en > now()
            and p.publicado_en > now() - make_interval(days => empleo.dias_de_publicacion_mas_largos())
            and ($1::timestamptz is null or (p.publicado_en, p.id) < ($1::timestamptz, $2::uuid))
          order by p.publicado_en desc, p.id desc
          limit $3`;

const rutaLista = createRoute({
  method: "get",
  path: "/api/talento/publico/avisos",
  request: {
    query: z.object({
      cursor: z.string().max(200).optional(),
      limite: z.coerce.number().int().min(1).max(LIMITE_MAXIMO).optional(),
    }),
  },
  responses: {
    200: json(ListaPublica, "Los avisos visibles, de a una página"),
    400: problema("Cursor o límite inválido"),
  },
});
const rutaFicha = createRoute({
  method: "get",
  path: "/api/talento/publico/avisos/{id}",
  request: { params: ConReferencia },
  responses: { 200: json(FichaPublica, "La ficha pública"), 404: problema("No está visible") },
});
const rutaCabecera = createRoute({
  method: "get",
  path: "/api/talento/publico/cabeceras/{referencia}",
  request: { params: Referencia },
  responses: { 200: json(CabeceraDelEnlace, "La cabecera del enlace de un aviso") },
});
const rutaReportar = createRoute({
  method: "post",
  path: "/api/talento/publico/avisos/{id}/reportes",
  request: { params: ConId, ...cuerpo(ReportarAviso) },
  responses: {
    202: json(ReporteRecibido, "Recibido. No dice si se sumó a un caso"),
    400: problema("Datos inválidos o un motivo que no es de la lista"),
    403: problema("La sesión es de una cuenta que no está activa"),
    404: problema("El aviso no está a la vista"),
    409: problema("El op_id se usó con otros datos"),
    429: problema("Demasiados reportes de esta cuenta o de esta conexión"),
    503: problema("La política de los reportes no tiene un valor vigente"),
  },
});
const rutaVisitas = createRoute({
  method: "post",
  path: "/api/talento/visitas",
  request: cuerpo(AnotarVisita),
  responses: {
    204: {
      description:
        "Recibida. No dice si se contó: un robot, una ráfaga o la base caída no se cuentan",
    },
    400: problema("Datos inválidos"),
  },
});
const rutaVista = createRoute({
  method: "post",
  path: "/api/talento/publico/avisos/{id}/vista",
  request: { params: ConReferencia },
  responses: {
    204: {
      description:
        "Recibida. No dice si se contó: un robot, una ráfaga, un aviso que no está a la vista o la base caída no se cuentan",
    },
    400: problema("La referencia no tiene la forma de un aviso"),
  },
});
const rutaMisAvisos = createRoute({
  method: "get",
  path: "/api/talento/avisos",
  request: {
    query: z.object({
      grupo: GrupoDeAvisos.optional(),
      cursor: z.string().max(200).optional(),
      limite: z.coerce.number().int().min(1).max(LIMITE_MAXIMO).optional(),
    }),
  },
  responses: {
    200: json(MisAvisos, "Los avisos del negocio activo, de a una página"),
    400: problema("Filtro, cursor o límite inválido"),
    403: problema("Sin sesión"),
    404: problema("Sin negocio activo"),
  },
});
const rutaCrear = createRoute({
  method: "post",
  path: "/api/talento/avisos",
  request: cuerpo(AvisoNuevo),
  responses: {
    201: json(AvisoGuardado, "El aviso guardado como borrador"),
    400: problema("Datos inválidos"),
    403: problema("Sin permiso para publicar en ese local"),
    404: problema("Sin negocio activo, o el local no es del negocio"),
    409: problema("El aviso ya está publicado o en revisión"),
  },
});
const rutaAviso = createRoute({
  method: "get",
  path: "/api/talento/avisos/{id}",
  request: { params: ConId },
  responses: { 200: json(Aviso, "El aviso"), 404: problema("No es del negocio") },
});
const rutaCambiar = createRoute({
  method: "put",
  path: "/api/talento/avisos/{id}",
  request: { params: ConId, ...cuerpo(CambioDelAviso) },
  responses: {
    200: json(AvisoGuardado, "El aviso cambiado"),
    400: problema("Datos inválidos"),
    403: problema("Sin permiso"),
    404: problema("No es del negocio"),
    409: problema("Publicado, pausado o en revisión: no se cambia; o cambió desde que se abrió"),
  },
});
const rutaPublicar = createRoute({
  method: "post",
  path: "/api/talento/avisos/{id}/publicar",
  request: { params: ConId, ...cuerpo(PedidoDePublicar) },
  responses: {
    200: json(
      ResultadoDePublicar,
      "Publicado, en la cola del equipo, o como estaba si ya no estaba como se vio",
    ),
    403: problema("Sin permiso"),
    404: problema("No es del negocio"),
    409: problema("Ya espera la revisión"),
    422: problema("Falta un dato, bajo el mínimo, RUC no habilitado o sin publicaciones del plan"),
    503: problema("La consulta del RUC no respondió"),
  },
});
const rutaPuedeCorregir = createRoute({
  method: "get",
  path: "/api/negocio/identificador",
  responses: {
    200: json(CorreccionDelIdentificador, "Si quien pide todavía puede corregir el RUC"),
    403: problema("Sin sesión"),
    404: problema("Sin un negocio activo"),
  },
});
const rutaCorregir = createRoute({
  method: "post",
  path: "/api/negocio/identificador",
  request: cuerpo(CorregirIdentificador),
  responses: {
    200: json(IdentificadorCorregido, "El RUC como quedó"),
    403: problema("No es la dueña principal"),
    404: problema("Sin un negocio activo"),
    409: problema(
      "Ya envió un aviso, ese RUC ya tiene un negocio, o el del negocio abierto ya no es el que vio",
    ),
    422: problema("El RUC está mal escrito"),
  },
});
const rutaCierre = createRoute({
  method: "get",
  path: "/api/talento/avisos/{id}/cierre",
  request: { params: ConId },
  responses: {
    200: json(VistaDelCierre, "A cuántas personas les llegaría el cierre"),
    403: problema("Sin permiso"),
    404: problema("No es del negocio"),
  },
});
const rutaCerrar = createRoute({
  method: "post",
  path: "/api/talento/avisos/{id}/cerrar",
  request: { params: ConId, ...cuerpo(PedidoDeCerrar) },
  responses: {
    200: json(ResultadoDeCerrar, "Cerrado, o como estaba si ya no estaba como se vio"),
    400: problema("Falta el motivo o la situación que se vio"),
    403: problema("Sin permiso"),
    404: problema("No es del negocio"),
    409: problema("El mismo número de operación, con otros datos"),
  },
});
const rutaEscribir = createRoute({
  method: "post",
  path: "/api/talento/mensajes",
  request: cuerpo(EscribirACoddvisor),
  responses: {
    201: json(MensajeRecibido, "Recibido. Repetirlo con el mismo opId no guarda otro"),
    400: problema("Datos inválidos, un asunto fuera de la lista, o muy corto o muy largo"),
    403: problema("Sin sesión"),
    409: problema("El opId se usó con otros datos, o la sesión ya es de otra persona"),
    429: problema("Llegó a su tope del día: el detalle dice cuándo se libera"),
    503: problema("El país no tiene su política o su zona horaria"),
  },
});

const rutaMensaje = createRoute({
  method: "get",
  path: "/api/equipo/talento/mensajes/{id}",
  request: { params: ConId },
  responses: {
    200: json(MensajeACoddvisor, "El mensaje, con quién lo escribió. La lectura queda anotada"),
    403: problema("Sin sesión"),
    404: problema(
      "No existe o ya se vació, o no es del equipo, sin segundo paso o no es de su rol",
    ),
  },
});

const rutaMensajeRespondido = createRoute({
  method: "post",
  path: "/api/equipo/talento/mensajes/{id}/respondido",
  request: { params: ConId },
  responses: {
    200: json(MensajeRespondido, "Marcado como respondido. Queda anotado y no se deshace"),
    403: problema("Sin sesión"),
    404: problema(
      "No existe o ya se vació, o no es del equipo, sin segundo paso o no es de su rol",
    ),
    409: problema("Otra persona del equipo ya lo respondió"),
  },
});

const rutaCola = createRoute({
  method: "get",
  path: "/api/equipo/talento/revisiones",
  responses: {
    200: json(Cola, "Los casos pendientes"),
    404: problema("No es del equipo, sin segundo paso o no es de su rol"),
  },
});
const rutaCaso = createRoute({
  method: "get",
  path: "/api/equipo/talento/revisiones/{id}",
  request: { params: ConId },
  responses: {
    200: json(Caso, "Un caso"),
    404: problema("No existe, o no es del equipo, sin segundo paso o no es de su rol"),
  },
});
const rutaResolver = createRoute({
  method: "post",
  path: "/api/equipo/talento/revisiones/{id}/resolver",
  request: { params: ConId, ...cuerpo(Resolver) },
  responses: {
    200: json(Resuelto, "El caso resuelto"),
    400: problema("Motivo inválido, o no publicar un caso de cancelaciones"),
    404: problema("No existe, o no es del equipo, sin segundo paso o no es de su rol"),
    409: problema(
      "Ya se resolvió de otro modo, o el negocio cambió su nombre o su frase desde que se leyó",
    ),
  },
});

const rutaVerificarDireccion = createRoute({
  method: "post",
  path: "/api/equipo/talento/negocios/{negocio}/locales/{local}/direccion",
  request: { params: ConLocalDelNegocio, ...cuerpo(VerificarDireccion) },
  responses: {
    200: json(
      DireccionMarcada,
      "La dirección del local, verificada o revocada (repetir lo mismo no cambia nada)",
    ),
    400: problema("Verificar sin la huella de la dirección que se vio"),
    404: problema(
      "No es del equipo, sin segundo paso o no es de su rol, o el local no es de ese negocio",
    ),
    409: problema("La dirección del local cambió desde que se leyó el caso"),
    422: problema("El negocio es persona natural o su RUC no está consultado"),
  },
});

// El panel del equipo (R13). Lo que el rol no ve responde 404, igual que a
// quien no es del equipo (decisión 6). Lo que llega en la dirección se revisa
// después del rol: a quien no ve la parte, un pedido mal hecho también responde
// 404. Por eso el contrato declara la dirección sin revisar, y la ruta la revisa
// con PedirCifras, PedirNegocios y PedirAnotado.
const NO_ES_DE_SU_ROL = "No es del equipo, sin segundo paso o no es de su rol";
const SIN_PAIS = "Falta el país donde opera Talento, o su zona horaria";
const rutaCifras = createRoute({
  method: "get",
  path: "/api/equipo/talento/cifras",
  request: { query: PedirCifrasSinRevisar },
  responses: {
    200: json(CifrasDeTalento, "Las cifras de Talento, sumadas"),
    400: problema("Un período que no es día, semana ni mes"),
    404: problema(NO_ES_DE_SU_ROL),
    503: problema(SIN_PAIS),
  },
});
const rutaNegocios = createRoute({
  method: "get",
  path: "/api/equipo/talento/negocios",
  request: { query: PaginaSinRevisar },
  responses: {
    200: json(NegociosDelEquipo, "Los negocios y su RUC"),
    400: problema("Un cursor o un límite inválido"),
    404: problema(NO_ES_DE_SU_ROL),
    503: problema(SIN_PAIS),
  },
});
const rutaQuienes = createRoute({
  method: "get",
  path: "/api/equipo/talento/quienes",
  responses: {
    200: json(QuienesVenElPanel, "Quién ve el panel"),
    404: problema(NO_ES_DE_SU_ROL),
  },
});
const rutaAnotado = createRoute({
  method: "get",
  path: "/api/equipo/talento/anotado",
  request: { query: PaginaSinRevisar },
  responses: {
    200: json(LoAnotado, "Lo que leyó y decidió el equipo"),
    400: problema("Un cursor o un límite inválido"),
    404: problema(NO_ES_DE_SU_ROL),
  },
});

/** Cuántos días antes de hoy empieza cada período; dia va por hora. */
const DIAS_ANTES: Readonly<Record<Periodo, number>> = { dia: 0, semana: 6, mes: 29 };
const PANEL_SIN_PAIS: Fallo = { status: 503, clave: "talento.errores.panel_sin_pais" };
/** Quien corrige su RUC no abrió ningún aviso: sin negocio abierto, eso es lo que lee. */
const CLAVES_DEL_RUC = {
  "talento.errores.no_encontrado": "talento.errores.sin_negocio_abierto",
};
const PEDIDO_INVALIDO: Fallo = { status: 400, clave: "talento.errores.datos_invalidos" };
/** Los fallos de escribirle a Coddvisor, con sus palabras y no las de publicar o postular. */
const CLAVES_DE_ESCRIBIR = {
  "talento.errores.publicar_no_disponible": "talento.errores.escribir_no_disponible",
  "talento.errores.postular_no_disponible": "talento.errores.escribir_no_disponible",
};

/** Los de un mensaje en manos del equipo, que no es un caso ni un aviso. */
const CLAVES_DEL_MENSAJE = {
  "talento.errores.no_encontrado": "talento.errores.mensaje_no_encontrado",
  "talento.errores.caso_resuelto": "talento.errores.mensaje_ya_respondido",
};

/** Sin el dato con fecha del país (CV040), el panel no habla de publicar: dice que falta el país. */
const CLAVES_DEL_PANEL = {
  "talento.errores.publicar_no_disponible": "talento.errores.panel_sin_pais",
};

/** Si el motor conoce esa zona horaria. Un dato mal puesto no llega a la persona como un 500. */
const zonaConocida = (zona: string): boolean => {
  try {
    new Intl.DateTimeFormat("es", { timeZone: zona });
    return true;
  } catch {
    return false;
  }
};

/** El día (AAAA-MM-DD) de un instante en una zona horaria. */
const diaEn = (zona: string, instante: string): string => {
  const partes = new Intl.DateTimeFormat("es", {
    timeZone: zona,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(instante));
  const de = (tipo: Intl.DateTimeFormatPartTypes) => partes.find((x) => x.type === tipo)?.value;
  return `${de("year")}-${de("month")}-${de("day")}`;
};

// ---------------------------------------------------------------------------
// Las filas, a sus contratos.
// ---------------------------------------------------------------------------
interface FilaDeAviso {
  direccion: string | null;
  id: string;
  establecimiento_id: string;
  oficio_codigo: string;
  puesto: string;
  tareas: string;
  requiere_experiencia: boolean;
  situacion: Aviso["situacion"];
  version: number;
  motivo_del_equipo: string | null;
  publicado_en: Date | string | null;
  vence_en: Date | string | null;
  opciones: Aviso["opciones"] | null;
}

/** Lo que espera al negocio en un aviso (empleo.lo_que_espera_al_negocio). */
interface FilaDeEspera {
  aviso_id: string;
  esperan_respuesta: number;
  le_escribieron: number;
  postularon: number;
}

/** Las cuentas y el filtro van en todas; lo del aviso, vacío si el filtro no tiene ninguno. */
type FilaDeMisAvisos = {
  filtro: GrupoDeAvisos;
  abiertos: number;
  por_vencer: number;
  cerrados: number;
  todos: number;
} & (
  | { id: null }
  | (FilaDeAviso & {
      zona_horaria: string;
      vencido: boolean;
      dias_para_vencer: number | null;
      esta_por_vencer: boolean;
      cursor_en: string;
    })
);

/** Un monto de la base («1300.0000») con los decimales de su moneda («1300.00»). */
export function conDecimales(monto: string | null, decimales: number): string | null {
  if (monto === null) return null;
  const [entero = "0", fraccion = ""] = monto.split(".");
  return decimales === 0
    ? entero
    : `${entero}.${fraccion.padEnd(decimales, "0").slice(0, decimales)}`;
}

const COLUMNAS_DEL_AVISO = `a.id, a.establecimiento_id, a.oficio_codigo, a.puesto, a.tareas, a.requiere_experiencia,
         a.situacion, a.version, a.motivo_del_equipo, a.publicado_en, a.vence_en,
         ${direccionDe("a.id")} as direccion,
         (select json_agg(json_build_object(
             'orden', o.orden, 'sueldo', o.sueldo::text, 'moneda', o.moneda_codigo,
             'decimales', o.moneda_decimales, 'unidad', o.unidad_codigo,
             'horasPorSemana', o.horas_por_semana, 'diasPorSemana', o.dias_por_semana,
             'personas', o.personas) order by o.orden)
          from empleo.aviso_opcion o where o.aviso_id = a.id and o.estado = 'activo') as opciones`;
const SELECT_AVISO = `
  select ${COLUMNAS_DEL_AVISO}
  from empleo.aviso a where a.estado = 'activo'
    and a.establecimiento_id in (${LOCALES_DE_LA_CUENTA})`;

/**
 * Una página de Mis avisos y las cuentas de sus filtros (RF-TAL-51 y 40), en una sola sentencia para que
 * cuadren: $1 el filtro (o vacío), $2 y $3 el cursor, $4 cuántos. El grupo de cada aviso lo dice AVISOS_CON_SU_GRUPO.
 * Siempre trae al menos una fila, con las cuentas y el filtro; sin avisos, con el id vacío.
 */
const CONSULTA_DE_MIS_AVISOS = `
  with ${AVISOS_CON_SU_GRUPO},
  cuentas as (
    select count(*) filter (where grupo <> 'cerrado')::integer as abiertos,
           count(*) filter (where grupo = 'por_vencer')::integer as por_vencer,
           count(*) filter (where grupo = 'cerrado')::integer as cerrados,
           count(*)::integer as todos
      from mios),
  elegido as (
    select c.*, coalesce($1::text, case when c.abiertos > 0 then 'abiertos' else 'todos' end) as filtro
      from cuentas c),
  pagina as (
    select m.* from mios m, elegido x
     where case x.filtro when 'abiertos' then m.grupo <> 'cerrado' when 'por_vencer' then m.grupo = 'por_vencer'
                         when 'cerrados' then m.grupo = 'cerrado' else true end
       and ($2::timestamptz is null or (m.creado_en, m.id) < ($2::timestamptz, $3::uuid))
     order by m.creado_en desc, m.id desc
     limit $4)
  select x.filtro, x.abiertos, x.por_vencer, x.cerrados, x.todos,
         p.zona_horaria, p.vencido, p.dias_para_vencer, p.grupo = 'por_vencer' as esta_por_vencer,
         to_char(p.creado_en at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as cursor_en,
         ${COLUMNAS_DEL_AVISO}
    from elegido x
    left join pagina p on true
    left join empleo.aviso a on a.id = p.id
   order by p.creado_en desc, p.id desc`;

function aAviso(f: FilaDeAviso): Aviso {
  return {
    id: f.id,
    establecimientoId: f.establecimiento_id,
    oficio: f.oficio_codigo,
    puesto: f.puesto,
    tareas: f.tareas,
    pideExperiencia: f.requiere_experiencia,
    situacion: f.situacion,
    version: f.version,
    motivoDelEquipo: f.motivo_del_equipo,
    publicadoEn: fecha(f.publicado_en),
    venceEn: fecha(f.vence_en),
    direccion: f.direccion,
    opciones: (f.opciones ?? []).map((o) => {
      const { decimales, ...resto } = o as typeof o & { decimales: number };
      return { ...resto, sueldo: conDecimales(o.sueldo, decimales) };
    }),
  };
}

const opcionesJson = (opciones: DatosDelAviso["opciones"]) =>
  JSON.stringify(
    opciones.map((o) => ({
      sueldo: o.sueldo,
      unidad: o.unidad,
      horasPorSemana: o.horasPorSemana,
      diasPorSemana: o.diasPorSemana ?? null,
      personas: o.personas,
    })),
  );

/** El cursor de la lista pública: la fecha y el id del último, en base64url. */
export function cursorDe(publicadoEn: string, id: string): string {
  return Buffer.from(`${publicadoEn}|${id}`, "utf8").toString("base64url");
}
export function leerCursor(cursor: string): { publicadoEn: string; id: string } | null {
  const [publicadoEn, id, ...resto] = Buffer.from(cursor, "base64url").toString("utf8").split("|");
  if (!publicadoEn || !id || resto.length > 0) return null;
  // Solo como la escribe la base, y de un día que existe: lo demás lo rechazaría ella, como una falla nuestra.
  if (!/^(?!0000)\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/.test(publicadoEn)) return null;
  const instante = new Date(publicadoEn);
  if (
    Number.isNaN(instante.getTime()) ||
    instante.toISOString().slice(0, 19) !== publicadoEn.slice(0, 19)
  )
    return null;
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)) return null;
  return { publicadoEn, id };
}

/**
 * El largo que rige hoy para escribirle a Coddvisor (RF-TAL-47), por país: el
 * de cada uno, y lo que no tenga, el de todo país (la fila sin país).
 */
async function largosDelMensaje(tx: Transaccion): Promise<Escribanos["largos"]> {
  return tx.consultar<Escribanos["largos"][number]>(
    `with rige as (
       select distinct on (p.pais_codigo, p.clave) p.pais_codigo as pais, p.clave, p.valor
         from empleo.politica p
        where p.clave in ('talento.letras_minimas_del_mensaje', 'talento.letras_maximas_del_mensaje')
          and p.estado = 'activo' and p.vigente_desde <= (pg_catalog.now() at time zone 'UTC')::date
        order by p.pais_codigo, p.clave, p.vigente_desde desc),
     de_cada_uno as (
       select x.pais,
              (select r.valor from rige r where r.clave = 'talento.letras_minimas_del_mensaje'
                  and (r.pais = x.pais or r.pais is null) order by r.pais is null limit 1) as minimo,
              (select r.valor from rige r where r.clave = 'talento.letras_maximas_del_mensaje'
                  and (r.pais = x.pais or r.pais is null) order by r.pais is null limit 1) as maximo
         from (select distinct r.pais from rige r) x)
     select pais, minimo, maximo from de_cada_uno
      where minimo is not null and maximo is not null order by pais nulls first`,
  );
}

/** Espacios y letras que no se ven: la base no las cuenta para el mínimo (empleo.escribir_a_coddvisor). */
const NO_SE_VEN =
  /[\s\p{Cc}\p{Cf}\u115f\u1160\u2800\u3164\uffa0]|\p{Variation_Selector}|\u034f|\u17b4|\u17b5/gu;

/** Lo que el negocio cuenta de sí mismo en su aviso (RF-TAL-54), o null si no llenó nada. */
function negocioDelAviso(f: {
  giro_codigo: string | null;
  desde_anio: number | null;
  tamano_codigo: string | null;
  frase: string | null;
}): NegocioDelAviso | null {
  const negocio = {
    giro: f.giro_codigo,
    desdeAnio: f.desde_anio,
    tamano: f.tamano_codigo,
    frase: f.frase,
  };
  return Object.values(negocio).some((v) => v !== null) ? negocio : null;
}

/** Si un mensaje que la base rechazó es muy corto o muy largo, y cuánto pide la política; si no fue por eso, null. */
function falloDelLargo(texto: string, pais: string, largos: Escribanos["largos"]): Fallo | null {
  const largo = largos.find((l) => l.pais === pais) ?? largos.find((l) => l.pais === null);
  if (!largo) return null;
  const letras = (t: string) => [...t].length;
  if (letras(texto.replace(/^[ \t\r\n]+|[ \t\r\n]+$/g, "")) > largo.maximo)
    return {
      status: 400,
      clave: "talento.errores.mensaje_largo",
      detalle: [String(largo.maximo)],
    };
  if (letras(texto.replace(NO_SE_VEN, "")) < largo.minimo)
    return {
      status: 400,
      clave: "talento.errores.mensaje_corto",
      detalle: [String(largo.minimo)],
    };
  return null;
}

// ---------------------------------------------------------------------------
// Las rutas.
// ---------------------------------------------------------------------------
export function rutasDeEmpleo(d: DependenciasDeEmpleo) {
  const app = new OpenAPIHono({
    defaultHook: (resultado) => {
      if (!resultado.success)
        return respuesta({ status: 400, clave: "talento.errores.datos_invalidos" });
      return undefined;
    },
  });
  const borde = d.segundosEnElBorde ?? 60;
  const publico = { "cache-control": `public, max-age=${borde}, s-maxage=${borde}` } as const;

  const { conNegocio, conEquipo, conPersona } = crearContextos(d);
  const freno = d.frenoDeReportes;
  /** Lo que responde reportar no va a la caché, aunque viva bajo /publico. */
  const sinCache = (r: Response): Response => {
    r.headers.set("cache-control", "private, no-store");
    return r;
  };

  app.openapi(rutaCatalogos, async (c) => {
    const catalogos = await d.base.enTransaccion(async (tx) => {
      const leer = (tabla: string) =>
        tx.consultar<{ codigo: string; clave: string }>(
          `select codigo, clave_de_texto as clave from ${tabla} where estado = 'activo' order by orden, codigo`,
        );
      return {
        unidades: await leer("empleo.unidad_de_pago"),
        oficios: await leer("empleo.oficio"),
        motivosDelEquipo: await leer("empleo.motivo_del_equipo"),
        motivosDeReporte: await leer("empleo.motivo_de_reporte"),
        escribanos: {
          asuntos: await leer("empleo.asunto_de_mensaje"),
          largos: await largosDelMensaje(tx),
        },
        giros: await tx.consultar<{ codigo: string; clave: string; sePublica: boolean }>(
          `select codigo, clave_de_texto as clave, es_publico as "sePublica"
             from empleo.giro_del_negocio where estado = 'activo' order by orden, codigo`,
        ),
        tamanos: await leer("empleo.tamano_del_negocio"),
        motivosDeLaFicha: await leer("empleo.motivo_de_la_ficha"),
        motivosDeRespuesta: await tx.consultar<{
          codigo: string;
          clave: string;
          requiereDelAviso: string | null;
        }>(
          `select codigo, clave_de_texto as clave, requiere_del_aviso as "requiereDelAviso"
             from empleo.motivo_de_respuesta where estado = 'activo' order by orden, codigo`,
        ),
        consentimiento:
          (
            await tx.consultar<{ numero: number; clave: string }>(
              `select numero, clave_de_texto as clave from empleo.consentimiento_version
                where estado = 'activo' and vigente_desde <= now() order by numero desc limit 1`,
            )
          )[0] ?? null,
        // La que rige en cada parte y país (RF-TAL-34): la misma que elige
        // empleo.version_de_los_terminos, que la aplicación no ejecuta.
        terminos: (
          await tx.consultar<{
            parte: ParteDeLosTerminos;
            pais: string;
            numero: number;
            vigenteDesde: Date | string;
          }>(
            `select distinct on (parte, pais_codigo) parte, pais_codigo as pais, numero, vigente_desde as "vigenteDesde"
               from empleo.terminos_version where estado = 'activo' and vigente_desde <= now()
              order by parte, pais_codigo, vigente_desde desc`,
          )
        ).map((t) => ({ ...t, vigenteDesde: new Date(t.vigenteDesde).toISOString() })),
      };
    });
    return c.json(catalogos, 200, publico);
  });

  // La lista de distritos de un país (RF-TAL-32): sin sesión, porque la web la
  // pide al registrar el negocio, cuando la persona aún no tiene ninguno abierto.
  // La misma para todos, así que el borde la guarda como lo público. El país es
  // un dato del pedido: un país sin lista responde vacío. Se lee un registro de
  // más para saber si pasa del tope: una lista recortada nunca sale como si
  // estuviera entera. Solo los activos: el que se retiró lo conservan los locales
  // que ya lo tienen, pero ya no se ofrece.
  app.openapi(rutaDistritos, async (c) => {
    const { pais } = c.req.valid("param");
    const filas = await d.base.enTransaccion((tx) =>
      tx.consultar<{
        codigo: string;
        nombre: string;
        nombre_a_la_vista: string;
        otros_nombres: string[];
      }>(
        `select codigo, nombre, nombre_a_la_vista, otros_nombres
           from nucleo.division_territorial
          where pais_codigo = $1 and estado = 'activo'
          order by codigo collate "C"
          limit $2`,
        [pais, MAXIMO_DE_DISTRITOS + 1],
      ),
    );
    if (filas.length > MAXIMO_DE_DISTRITOS)
      throw new Error(`La lista de distritos de ${pais} pasa del tope de ${MAXIMO_DE_DISTRITOS}`);
    return c.json(
      {
        pais,
        distritos: filas.map((f) => ({
          codigo: f.codigo,
          nombre: f.nombre,
          nombreALaVista: f.nombre_a_la_vista,
          otrosNombres: f.otros_nombres,
        })),
      },
      200,
      publico,
    );
  });

  // Las listas del perfil y los requisitos de un país (RF-TAL-53 y RF-TAL-30):
  // como los distritos, iguales para todos y sin sesión.
  app.openapi(rutaListasDelPerfil, async (c) => {
    const { pais } = c.req.valid("param");
    const [f] = await d.base.enTransaccion((tx) =>
      tx.consultar<{ listas: ListasDelPerfil }>("select empleo.listas_del_perfil($1) as listas", [
        pais,
      ]),
    );
    if (!f) throw new Error("empleo.listas_del_perfil no devolvió las listas");
    return c.json(f.listas, 200, publico);
  });

  app.openapi(rutaRequisitos, async (c) => {
    const { pais } = c.req.valid("param");
    const requisitos = await d.base.enTransaccion((tx) =>
      tx.consultar<Requisito>(
        `select r.codigo, r.nombre, r.deja_fuera as "dejaFuera", r.grupos,
                array(select o.oficio_codigo from empleo.requisito_de_oficio o
                       where o.pais_codigo = r.pais_codigo and o.requisito_codigo = r.codigo
                         and o.estado = 'activo' and not r.es_de_todo_oficio
                       order by o.oficio_codigo collate "C") as oficios,
                r.es_para_el_perfil and r.grupos && array['indispensable', 'suma'] as "vaEnElPerfil"
           from empleo.requisito r
          where r.pais_codigo = $1 and r.estado = 'activo'
          order by r.orden, r.codigo collate "C"
          limit $2`,
        [pais, MAXIMO_DE_REQUISITOS + 1],
      ),
    );
    if (requisitos.length > MAXIMO_DE_REQUISITOS)
      throw new Error(`Los requisitos de ${pais} pasan del tope de ${MAXIMO_DE_REQUISITOS}`);
    return c.json({ pais, requisitos }, 200, publico);
  });

  app.openapi(rutaLista, async (c) => {
    const { cursor, limite = LIMITE_PUBLICO } = c.req.valid("query");
    const desde = cursor === undefined ? null : leerCursor(cursor);
    if (cursor !== undefined && desde === null)
      return respuesta({ status: 400, clave: "talento.errores.datos_invalidos" }) as never;
    const filas = await d.base.enTransaccion((tx) =>
      tx.consultar<{
        id: string;
        puesto: string;
        oficio_codigo: string;
        distrito: string;
        publicado_en: Date | string;
        direccion: string;
        cursor_en: string;
        opciones: {
          sueldo: string;
          decimales: number;
          moneda: string;
          unidad: string;
          horasPorSemana: number;
          diasPorSemana: number | null;
          personas: number;
        }[];
      }>(CONSULTA_DE_LA_LISTA_PUBLICA, [desde?.publicadoEn ?? null, desde?.id ?? null, limite + 1]),
    );
    const pagina = filas.slice(0, limite);
    const ultima = pagina.at(-1);
    return c.json(
      {
        avisos: pagina.map((f) => ({
          id: f.id,
          puesto: f.puesto,
          oficio: f.oficio_codigo,
          distrito: f.distrito,
          publicadoEn: new Date(f.publicado_en).toISOString(),
          direccion: f.direccion,
          opciones: f.opciones.map(({ decimales, ...o }) => ({
            ...o,
            sueldo: conDecimales(o.sueldo, decimales) ?? o.sueldo,
          })),
        })),
        siguiente: filas.length > limite && ultima ? cursorDe(ultima.cursor_en, ultima.id) : null,
      },
      200,
      publico,
    );
  });

  app.openapi(rutaFicha, async (c) => {
    const { id } = c.req.valid("param");
    const [f] = await d.base.enTransaccion(async (tx) => {
      const aviso = await avisoDe(tx, id);
      if (!aviso) return [];
      return tx.consultar<{
        id: string;
        direccion: string;
        puesto: string;
        oficio_codigo: string;
        distrito: string;
        tareas: string;
        requiere_experiencia: boolean;
        nombre_publico: string | null;
        razon_social: string | null;
        tiene_ruc_activo_y_habido: boolean;
        giro_codigo: string | null;
        desde_anio: number | null;
        tamano_codigo: string | null;
        frase: string | null;
        numero_de_version: number;
        publicado_en: Date | string;
        vence_en: Date | string;
        opciones: {
          id: string;
          sueldo: string;
          decimales: number;
          moneda: string;
          unidad: string;
          horasPorSemana: number;
          diasPorSemana: number | null;
          personas: number;
        }[];
      }>(
        `select p.id, ${direccionDe("p.id")} as direccion, p.puesto, p.oficio_codigo, p.distrito, p.tareas, p.requiere_experiencia, p.nombre_publico, p.razon_social,
                p.giro_codigo, p.desde_anio, p.tamano_codigo, p.frase, p.tiene_ruc_activo_y_habido, p.numero_de_version, p.publicado_en, p.vence_en,
                coalesce((select json_agg(json_build_object('id', o.id, 'sueldo', o.sueldo::text, 'decimales', o.moneda_decimales,
                    'moneda', o.moneda_codigo, 'unidad', o.unidad_codigo, 'horasPorSemana', o.horas_por_semana,
                    'diasPorSemana', o.dias_por_semana, 'personas', o.personas) order by o.orden)
                  from empleo.opcion_publicada o where o.aviso_publicado_id = p.id and o.estado = 'activo'), '[]') as opciones
           from empleo.aviso_publicado p
          where p.id = $1 and p.situacion = 'visible' and p.estado = 'activo' and p.vence_en > now()`,
        [aviso],
      );
    });
    if (!f) return respuesta(NO_ENCONTRADO) as never;
    return c.json(
      {
        id: f.id,
        puesto: f.puesto,
        oficio: f.oficio_codigo,
        distrito: f.distrito,
        tareas: f.tareas,
        pideExperiencia: f.requiere_experiencia,
        nombrePublico: f.nombre_publico,
        razonSocial: f.razon_social,
        rucActivoYHabido: f.tiene_ruc_activo_y_habido,
        negocio: negocioDelAviso(f),
        numeroDeVersion: f.numero_de_version,
        publicadoEn: new Date(f.publicado_en).toISOString(),
        direccion: f.direccion,
        venceEn: new Date(f.vence_en).toISOString(),
        opciones: f.opciones.map(({ decimales, ...o }) => ({
          ...o,
          sueldo: conDecimales(o.sueldo, decimales) ?? o.sueldo,
        })),
      },
      200,
      publico,
    );
  });

  app.openapi(rutaCabecera, async (c) => {
    const { referencia } = c.req.valid("param");
    const [f] = await d.base.enTransaccion(async (tx) => {
      const aviso = await avisoDe(tx, referencia);
      if (!aviso) return [];
      return tx.consultar<{
        pais_codigo: string;
        oficio_codigo: string;
        puesto: string;
        puesto_viaja: boolean;
        distrito: string;
        distrito_viaja: boolean;
        direccion: string;
        opciones: {
          sueldo: string;
          decimales: number;
          moneda: string;
          unidad: string;
          horasPorSemana: number;
          diasPorSemana: number | null;
        }[];
      }>(
        `select p.pais_codigo, p.oficio_codigo, p.puesto, empleo.puede_viajar(p.puesto) as puesto_viaja,
                p.distrito, empleo.puede_viajar(p.distrito) as distrito_viaja, ${direccionDe("p.id")} as direccion,
                coalesce((select json_agg(json_build_object('sueldo', o.sueldo::text, 'decimales', o.moneda_decimales,
                    'moneda', o.moneda_codigo, 'unidad', o.unidad_codigo, 'horasPorSemana', o.horas_por_semana,
                    'diasPorSemana', o.dias_por_semana) order by o.orden)
                  from empleo.opcion_publicada o where o.aviso_publicado_id = p.id and o.estado = 'activo'), '[]') as opciones
           from empleo.aviso_publicado p
          where p.id = $1 and p.situacion = 'visible' and p.estado = 'activo' and p.vence_en > now()`,
        [aviso],
      );
    });
    if (!f)
      return c.json(
        { visible: false, camino: null, cabecera: cabeceraDeLoQueNoEsta(d.origenDeLaWeb) },
        200,
        publico,
      );
    const camino = `/aviso/${f.direccion}`;
    const cabecera = cabeceraDeAviso(
      {
        pais: f.pais_codigo,
        oficio: f.oficio_codigo,
        puesto: f.puesto,
        puestoViaja: f.puesto_viaja,
        distrito: f.distrito,
        distritoViaja: f.distrito_viaja,
        opciones: f.opciones.map(({ decimales, ...o }) => ({
          ...o,
          personas: null,
          sueldo: conDecimales(o.sueldo, decimales) ?? o.sueldo,
        })),
      },
      d.origenDeLaWeb,
      camino,
    );
    return c.json({ visible: true, camino, cabecera }, 200, publico);
  });

  app.openapi(rutaReportar, async (c) => {
    const { id } = c.req.valid("param");
    const { opId, motivo } = c.req.valid("json");
    // La IP solo se usa aquí, en memoria: nunca se guarda ni se anota.
    if (!freno.permitir(c.req.header(d.cabeceraDeLaIp) ?? null))
      return sinCache(
        respuesta({ status: 429, clave: "talento.errores.demasiados_reportes" }),
      ) as never;
    // Con sesión, reporta con su cuenta (su tope y su candado); sin sesión, sin cuenta.
    const s = await d.sesion(c.req.raw.headers);
    try {
      const negado = await d.base.enTransaccion(async (tx) => {
        // Una cuenta que no está activa no reporta, ni con su cuenta ni sin
        // ella: responde como conPersona.
        if (s && !(await d.portero.abrirPersona(tx, s.cuenta))) return SIN_SESION;
        const [f] = await tx.consultar<{ r: string }>(
          "select empleo.reportar_aviso($1, $2, $3) as r",
          [opId, id, motivo],
        );
        if (f?.r !== "recibido") throw new Error("empleo.reportar_aviso no devolvió recibido");
        return null;
      });
      if (negado) return sinCache(respuesta(negado)) as never;
    } catch (e) {
      const fallo = falloDeLaBase(e);
      if (!fallo) throw e;
      // Sin política vigente (CV070), el texto dice que no se reciben reportes.
      if (fallo.clave === "talento.errores.postular_no_disponible")
        return sinCache(
          respuesta({ status: 503, clave: "talento.errores.reportar_no_disponible" }),
        ) as never;
      return sinCache(respuesta(fallo)) as never;
    }
    return c.json({ recibido: true as const }, 202, { "cache-control": "private, no-store" });
  });

  // RF-TAL-24: contar una visita nunca frena ni rompe la página. Responde 204
  // siempre: lo que no se cuenta (otro origen, un robot, una ráfaga, la base
  // caída) se pierde en silencio.
  app.openapi(rutaVisitas, async (c) => {
    const { pagina, referente, marca } = c.req.valid("json");
    const web = d.visitas;
    const freno = d.frenoDeVisitas;
    if (!web?.pais || !freno || c.req.header("origin") !== web.origen) return recibida();
    const pais = web.pais;
    // La IP solo se usa aquí, en memoria: nunca se guarda ni se anota.
    if (!freno.permitir(c.req.header(d.cabeceraDeLaIp) ?? null)) return recibida();
    const navegador = c.req.header("user-agent") ?? "";
    try {
      await d.base.enTransaccion(async (tx) => {
        // Contar espera un candado a lo sumo 200 ms (decisión 1), también al
        // leer el catálogo: si no, una migración que lo traba dejaría a la
        // visita con la espera de toda transacción y sin conexión al resto.
        await tx.consultar("select pg_catalog.set_config('lock_timeout', '200ms', true)");
        const origenes = await tx.consultar<OrigenDeVisita>(
          `select codigo, forma_de_reconocer as forma, dominios, marca from empleo.origen_de_visita
            where estado = 'activo' and vigente_desde <= now() and (vigente_hasta is null or now() < vigente_hasta)`,
        );
        const origen = origenDeLaVisita(origenes, referente ?? null, marca ?? null, web.origen);
        if (!origen) return;
        await tx.consultar("select empleo.anotar_visita($1, $2, $3, $4, $5)", [
          pais,
          pagina,
          origen,
          equipoDelNavegador(navegador),
          navegador,
        ]);
      });
    } catch {
      // Una visita que no se pudo anotar se pierde (RF-TAL-24).
    }
    return recibida();
  });

  // RF-TAL-61: cuántas veces se abrió un aviso, solo para su negocio. Va aparte de la visita: juntos, el aviso, la hora
  // y el equipo señalarían a alguien. No mira la sesión ni recibe nada más que el aviso, y también responde siempre 204.
  app.openapi(rutaVista, async (c) => {
    const { id } = c.req.valid("param");
    const web = d.visitas;
    const freno = d.frenoDeVistas;
    // Cuenta donde cuentan las visitas: en la web real.
    if (!web?.pais || !freno || c.req.header("origin") !== web.origen) return recibida();
    // La IP solo se usa aquí, en memoria: nunca se guarda ni se anota.
    if (!freno.permitir(c.req.header(d.cabeceraDeLaIp) ?? null)) return recibida();
    try {
      await d.base.enTransaccion(async (tx) => {
        // Como la visita: espera un candado a lo sumo 200 ms, también al buscar el aviso.
        await tx.consultar("select pg_catalog.set_config('lock_timeout', '200ms', true)");
        const aviso = await avisoDe(tx, id);
        if (!aviso) return;
        await tx.consultar("select empleo.anotar_vista_del_aviso($1, $2)", [
          aviso,
          c.req.header("user-agent") ?? "",
        ]);
      });
    } catch {
      // Una vista que no se pudo anotar se pierde (RF-TAL-61).
    }
    return recibida();
  });

  app.openapi(rutaMisAvisos, async (c) => {
    const { grupo, cursor, limite = LIMITE_PUBLICO } = c.req.valid("query");
    const desde = cursor === undefined ? null : leerCursor(cursor);
    if (cursor !== undefined && desde === null)
      return respuesta({ status: 400, clave: "talento.errores.datos_invalidos" }) as never;
    const r = await conNegocio(c.req.raw.headers, async (tx) => {
      const leidas = await tx.consultar<FilaDeMisAvisos>(CONSULTA_DE_MIS_AVISOS, [
        grupo ?? null,
        desde?.publicadoEn ?? null,
        desde?.id ?? null,
        limite + 1,
      ]);
      const [primera] = leidas;
      if (!primera) throw new Error("Mis avisos no devolvió sus cuentas");
      const llenas = leidas.filter((f) => f.id !== null);
      const filas = llenas.slice(0, limite);
      // Solo los avisos de esta página (RF-TAL-39).
      const esperas = await tx.consultar<FilaDeEspera>(
        "select * from empleo.lo_que_espera_al_negocio($1::uuid[])",
        [filas.map((f) => f.id)],
      );
      return {
        filas,
        hayMas: llenas.length > limite,
        primera,
        esperas: new Map(esperas.map((x) => [x.aviso_id, x])),
      };
    });
    if ("fallo" in r) return respuesta(r.fallo) as never;
    const { filas, hayMas, primera, esperas } = r.ok;
    const ultima = filas.at(-1);
    return c.json(
      {
        avisos: filas.map((f) => ({
          ...aAviso(f),
          // Sin fila, la cuenta no revisa postulantes en ese local: null, no cero.
          esperanRespuesta: esperas.get(f.id)?.esperan_respuesta ?? null,
          leEscribieron: esperas.get(f.id)?.le_escribieron ?? null,
          postularon: esperas.get(f.id)?.postularon ?? null,
          vencido: f.vencido,
          diasParaVencer: f.dias_para_vencer,
          porVencer: f.esta_por_vencer,
          zonaHoraria: f.zona_horaria,
        })),
        grupo: primera.filtro,
        cuentas:
          desde === null
            ? {
                abiertos: primera.abiertos,
                porVencer: primera.por_vencer,
                cerrados: primera.cerrados,
                todos: primera.todos,
              }
            : null,
        siguiente: hayMas && ultima ? cursorDe(ultima.cursor_en, ultima.id) : null,
      },
      200,
    );
  });

  /** Guarda y devuelve la versión con la que quedó (o la de antes, si el op_id ya se hizo). */
  const guardar = async (tx: Transaccion, id: string, a: DatosDelAviso, version: number | null) => {
    await tx.consultar(
      "select empleo.guardar_aviso($1, $2, $3, $4, $5, $6, $7, $8::text::jsonb, $9::integer)",
      [
        a.opId,
        id,
        a.establecimientoId,
        a.oficio,
        a.puesto,
        a.tareas,
        a.pideExperiencia,
        opcionesJson(a.opciones),
        version,
      ],
    );
    const [f] = await tx.consultar<{ version: number }>(
      "select version from empleo.aviso where id = $1 and estado = 'activo'",
      [id],
    );
    return f?.version ?? 0;
  };

  app.openapi(rutaCrear, async (c) => {
    const pedido = c.req.valid("json");
    const r = await conNegocio(c.req.raw.headers, (tx) => guardar(tx, pedido.id, pedido, null));
    if ("fallo" in r) return respuesta(r.fallo) as never;
    return c.json({ id: pedido.id, version: r.ok }, 201);
  });

  app.openapi(rutaAviso, async (c) => {
    const { id } = c.req.valid("param");
    const r = await conNegocio(c.req.raw.headers, (tx) =>
      tx.consultar<FilaDeAviso>(`${SELECT_AVISO} and a.id = $1`, [id]),
    );
    if ("fallo" in r) return respuesta(r.fallo) as never;
    const [f] = r.ok;
    if (!f) return respuesta(NO_ENCONTRADO) as never;
    return c.json(aAviso(f), 200);
  });

  app.openapi(rutaCambiar, async (c) => {
    const { id } = c.req.valid("param");
    const pedido = c.req.valid("json");
    const r = await conNegocio(c.req.raw.headers, async (tx) => {
      const [existe] = await tx.consultar(
        `select 1 from empleo.aviso where id = $1 and estado = 'activo'`,
        [id],
      );
      if (!existe) return null;
      return guardar(tx, id, pedido, pedido.version);
    });
    if ("fallo" in r) return respuesta(r.fallo) as never;
    if (r.ok === null) return respuesta(NO_ENCONTRADO) as never;
    return c.json({ id, version: r.ok }, 200);
  });

  app.openapi(rutaPublicar, async (c) => {
    const { id } = c.req.valid("param");
    const pedido = c.req.valid("json");
    const { opId } = pedido;
    // 1. El identificador tributario del negocio y su país. Antes de gastar una
    // consulta: el permiso de publicar, si este op_id ya se hizo (un reintento
    // no vuelve a consultar; publicar_aviso devuelve lo que resultó) y en qué
    // situación está el aviso.
    const empresa = await conNegocio(c.req.raw.headers, async (tx) => {
      const [e] = await tx.consultar<{
        identificador_tributario: string;
        pais_codigo: string;
        establecimiento_id: string;
        situacion: ResultadoDePublicarSituacion;
        hecha: boolean;
        ahora: string;
      }>(
        // La hora de la consulta la da el reloj de la base, el mismo que compara
        // anotar_verificacion: un reloj del servidor adelantado no desordena consultas.
        `select e.identificador_tributario, e.pais_codigo, a.establecimiento_id, a.situacion,
                to_char(clock_timestamp() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as ahora,
                exists (select 1 from empleo.operacion o
                         where o.tenant_id = a.tenant_id and o.op_id = $2) as hecha
           from empleo.aviso a
           join nucleo.establecimiento l on l.tenant_id = a.tenant_id and l.id = a.establecimiento_id
           join nucleo.empresa e on e.tenant_id = l.tenant_id and e.id = l.empresa_id
          where a.id = $1 and a.estado = 'activo'`,
        [id, opId],
      );
      if (!e) return null;
      await tx.consultar("select empleo.revisar_permiso('talento.publicar_avisos', $1)", [
        e.establecimiento_id,
      ]);
      return e;
    });
    if ("fallo" in empresa) return respuesta(empresa.fallo) as never;
    if (empresa.ok === null) return respuesta(NO_ENCONTRADO) as never;
    const {
      identificador_tributario: ruc,
      pais_codigo: pais,
      situacion,
      hecha,
      ahora,
    } = empresa.ok;
    // RF-TAL-04: se publica desde lo que vio la persona; si no lo dice, desde lo
    // que se lee ahora. Si ya no está así (otra pestaña o la encargada lo volvió
    // a mostrar), no se consulta ni se toca nada: se responde cómo está. La base
    // lo vuelve a comparar con el candado tomado, por si cambia mientras tanto.
    const desde = pedido.desde ?? situacion;
    if (!hecha && situacion !== desde) return c.json({ id, situacion }, 200);
    if (!hecha) {
      // 2. La consulta del país, fuera de la transacción: no traba la base mientras espera.
      // Si falla o no responde, no se publica.
      const consulta = d.consultas[pais];
      if (!consulta)
        return respuesta({ status: 503, clave: "talento.errores.publicar_no_disponible" }) as never;
      // La hora de la consulta (leída antes de consultar), no la de su llegada: manda la más reciente.
      const resultado = await consulta.consultar(ruc).catch(() => null);
      if (!resultado)
        return respuesta({ status: 503, clave: "talento.errores.consulta_ruc_caida" }) as never;
      // 3. Se anota lo que dijo: si dejó de estar habilitado, sus avisos se pausan aunque no publique.
      const anotada = await conNegocio(c.req.raw.headers, (tx) =>
        tx.consultar("select empleo.anotar_verificacion($1, $2, $3, $4, $5)", [
          ruc,
          resultado.situacion,
          resultado.personaNatural,
          "consulta",
          ahora,
        ]),
      );
      if ("fallo" in anotada) return respuesta(anotada.fallo) as never;
    }
    // 4. Publicar, en una sola transacción.
    const r = await conNegocio(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{ situacion: ResultadoDePublicarSituacion }>(
        "select empleo.publicar_aviso($1, $2, $3) as situacion",
        [opId, id, desde],
      );
      return f?.situacion ?? null;
    });
    if ("fallo" in r) return respuesta(r.fallo) as never;
    if (r.ok === null) return respuesta(NO_ENCONTRADO) as never;
    return c.json({ id, situacion: r.ok }, 200);
  });

  app.openapi(rutaPuedeCorregir, async (c) => {
    const r = await conNegocio(c.req.raw.headers, async (tx) => {
      // La dueña principal, y el libro de publicaciones del negocio vacío: lo
      // mismo que revisa empleo.corregir_identificador_tributario al corregir.
      const [f] = await tx.consultar<{ puede: boolean }>(
        `select identidad.es_la_duena_principal()
                and not exists (select 1 from empleo.publicacion_usada p
                                 where p.tenant_id = nucleo.tenant_actual()) as puede`,
      );
      return f?.puede ?? false;
    });
    if ("fallo" in r) return respuesta(conOtraClave(r.fallo, CLAVES_DEL_RUC)) as never;
    return c.json({ sePuedeCorregir: r.ok }, 200);
  });

  app.openapi(rutaCorregir, async (c) => {
    const { opId, visto, identificadorTributario: escrito } = c.req.valid("json");
    const r = await conNegocio(c.req.raw.headers, async (tx) => {
      const [e] = await tx.consultar<{ pais_codigo: string }>(
        `select pais_codigo from nucleo.empresa where estado = 'activo'
          order by creado_en, id limit 1`,
      );
      if (!e) return null;
      // La misma revisión que al registrar, con la regla del país de su empresa.
      // Sin regla conectada no pasa nada: cerrado por defecto, como al abrir.
      const revision = d.revisarIdentificador?.(e.pais_codigo, escrito) ?? {
        pasa: false as const,
        motivo: "pais_sin_regla" as const,
      };
      if (!revision.pasa)
        throw new FalloEnLaTransaccion(
          revision.motivo === "pais_sin_regla"
            ? { status: 422, clave: "identidad.errores.pais_sin_regla_de_identificador" }
            : { status: 422, clave: "identidad.errores.ruc_mal_escrito", detalle: ["ruc"] },
        );
      await tx.consultar("select empleo.corregir_identificador_tributario($1, $2, $3)", [
        opId,
        visto,
        revision.identificador,
      ]);
      return revision.identificador;
    });
    if ("fallo" in r) return respuesta(conOtraClave(r.fallo, CLAVES_DEL_RUC)) as never;
    if (r.ok === null) return respuesta(conOtraClave(NO_ENCONTRADO, CLAVES_DEL_RUC)) as never;
    return c.json({ identificadorTributario: r.ok }, 200);
  });

  app.openapi(rutaCierre, async (c) => {
    c.header("cache-control", "private, no-store");
    const { id } = c.req.valid("param");
    const r = await conNegocio(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{ vista: VistaDelCierre }>(
        "select empleo.vista_del_cierre($1) as vista",
        [id],
      );
      return f?.vista ?? null;
    });
    if ("fallo" in r) return sinCache(respuesta(r.fallo)) as never;
    if (r.ok === null) return sinCache(respuesta(NO_ENCONTRADO)) as never;
    return c.json(VistaDelCierre.parse(r.ok), 200);
  });

  app.openapi(rutaCerrar, async (c) => {
    c.header("cache-control", "private, no-store");
    const { id } = c.req.valid("param");
    const { opId, motivo, desde } = c.req.valid("json");
    const r = await conNegocio(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{ cierre: Omit<ResultadoDeCerrar, "id"> }>(
        "select empleo.cerrar_aviso($1, $2, $3, $4) as cierre",
        [opId, id, motivo, desde],
      );
      return f?.cierre ?? null;
    });
    if ("fallo" in r) return sinCache(respuesta(r.fallo)) as never;
    if (r.ok === null) return sinCache(respuesta(NO_ENCONTRADO)) as never;
    return c.json(ResultadoDeCerrar.parse({ id, ...r.ok }), 200);
  });

  app.openapi(rutaEscribir, async (c) => {
    const { opId, pais, asunto, texto } = c.req.valid("json");
    const r = await conPersona(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{ r: string }>(
        "select empleo.escribir_a_coddvisor($1, $2, $3, $4) as r",
        [opId, pais, asunto, texto],
      );
      if (f?.r !== "recibido") throw new Error("empleo.escribir_a_coddvisor no devolvió recibido");
    });
    if ("fallo" in r) {
      // La base decide, y reconoce antes que nada un envío repetido. Si lo rechazó
      // por sus datos, aquí se mira si fue el largo, para decir cuánto pide.
      const porElLargo =
        r.fallo.clave === "talento.errores.datos_invalidos"
          ? falloDelLargo(texto, pais, await d.base.enTransaccion(largosDelMensaje))
          : null;
      return sinCache(respuesta(porElLargo ?? conOtraClave(r.fallo, CLAVES_DE_ESCRIBIR))) as never;
    }
    return c.json({ recibido: true as const }, 201, { "cache-control": "private, no-store" });
  });

  app.openapi(rutaMensaje, async (c) => {
    const { id } = c.req.valid("param");
    const r = await conEquipo(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{ m: MensajeACoddvisor }>(
        "select empleo.leer_mensaje_a_coddvisor($1) as m",
        [id],
      );
      if (!f?.m) throw new Error("empleo.leer_mensaje_a_coddvisor no devolvió el mensaje");
      return f.m;
    });
    if ("fallo" in r)
      return sinCache(respuesta(conOtraClave(r.fallo, CLAVES_DEL_MENSAJE))) as never;
    return c.json(
      {
        ...r.ok,
        enviadoEn: new Date(r.ok.enviadoEn).toISOString(),
        respondidoEn: fecha(r.ok.respondidoEn),
      },
      200,
      { "cache-control": "private, no-store" },
    );
  });

  app.openapi(rutaMensajeRespondido, async (c) => {
    const { id } = c.req.valid("param");
    const r = await conEquipo(c.req.raw.headers, (tx) =>
      tx.consultar("select empleo.responder_mensaje_a_coddvisor($1)", [id]),
    );
    if ("fallo" in r)
      return sinCache(respuesta(conOtraClave(r.fallo, CLAVES_DEL_MENSAJE))) as never;
    return c.json({ id, situacion: "respondido" as const }, 200, {
      "cache-control": "private, no-store",
    });
  });

  app.openapi(rutaCola, async (c) => {
    const r = await conEquipo(c.req.raw.headers, async (tx) => ({
      casos: await tx.consultar<{
        revision_id: string;
        motivo_de_entrada: string;
        puesto: string;
        distrito: string;
        entro_en: Date | string;
        reportes: number;
        motivo_mas_grave: string | null;
      }>("select * from empleo.cola_del_equipo($1)", [50]),
      // Con su propio límite: muchos mensajes no tapan los avisos que esperan.
      mensajes: await tx.consultar<{
        mensaje_id: string;
        asunto: string;
        enviado_en: Date | string;
      }>("select * from empleo.mensajes_del_equipo($1)", [50]),
      cambios: await tx.consultar<{
        cambio_id: string;
        cambia_nombre: boolean;
        cambia_frase: boolean;
        entro_en: Date | string;
      }>("select * from empleo.cambios_de_ficha_del_equipo($1)", [50]),
    }));
    if ("fallo" in r) return respuesta(r.fallo) as never;
    return c.json(
      {
        casos: r.ok.casos.map((f) => ({
          id: f.revision_id,
          motivoDeEntrada: f.motivo_de_entrada,
          puesto: f.puesto,
          distrito: f.distrito,
          entroEn: new Date(f.entro_en).toISOString(),
          reportes: f.reportes,
          motivoMasGrave: f.motivo_mas_grave,
        })),
        mensajes: r.ok.mensajes.map((m) => ({
          id: m.mensaje_id,
          asunto: m.asunto,
          enviadoEn: new Date(m.enviado_en).toISOString(),
        })),
        cambiosDeFicha: r.ok.cambios.map((x) => ({
          id: x.cambio_id,
          cambiaNombre: x.cambia_nombre,
          cambiaFrase: x.cambia_frase,
          entroEn: new Date(x.entro_en).toISOString(),
        })),
      },
      200,
    );
  });

  app.openapi(rutaCaso, async (c) => {
    const { id } = c.req.valid("param");
    const r = await conEquipo(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{ caso: Caso }>("select empleo.leer_caso($1) as caso", [id]);
      if (!f?.caso) return null;
      // La base entrega el sueldo como se escribió («1300»): aquí sale con los
      // decimales de su moneda, como en las demás rutas.
      const monedas = await tx.consultar<{ codigo: string; decimales: number }>(
        "select codigo, decimales from nucleo.moneda",
      );
      const decimalesDe = new Map(monedas.map((m) => [m.codigo, m.decimales]));
      const conSusDecimales = (opciones: Caso["opciones"]) =>
        opciones.map((o) => {
          const decimales = decimalesDe.get(o.moneda);
          return decimales === undefined ? o : { ...o, sueldo: conDecimales(o.sueldo, decimales) };
        });
      return {
        ...f.caso,
        opciones: conSusDecimales(f.caso.opciones),
        // Los textos que se reportaron, igual que el de hoy (R34).
        textos:
          f.caso.textos?.map((t) => ({ ...t, opciones: conSusDecimales(t.opciones) })) ?? null,
      };
    });
    if ("fallo" in r) return respuesta(r.fallo) as never;
    if (!r.ok) return respuesta(NO_ENCONTRADO) as never;
    const {
      cancelaciones = null,
      reportes = null,
      direccionDelLocal = null,
      empresa = null,
    } = r.ok;
    const iso = (v: string | null) => (v === null ? null : new Date(v).toISOString());
    return c.json(
      {
        ...r.ok,
        direccionDelLocal: direccionDelLocal && {
          ...direccionDelLocal,
          verificadaEn: iso(direccionDelLocal.verificadaEn),
        },
        empresa: empresa && { ...empresa, miradaEn: iso(empresa.miradaEn) },
        entroEn: new Date(r.ok.entroEn).toISOString(),
        cancelaciones: cancelaciones && {
          veces: cancelaciones.veces,
          fechas: cancelaciones.fechas.map((f) => new Date(f).toISOString()),
        },
        reportes: reportes && {
          ...reportes,
          primeroEn: iso(reportes.primeroEn),
          ultimoEn: iso(reportes.ultimoEn),
        },
      },
      200,
    );
  });

  app.openapi(rutaResolver, async (c) => {
    const { id } = c.req.valid("param");
    const pedido = c.req.valid("json");
    const aprobar = pedido.decision === "aprobar";
    const r = await conEquipo(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{ situacion: Resuelto["situacion"] }>(
        "select empleo.resolver_revision($1, $2, $3, $4) as situacion",
        [
          id,
          aprobar,
          pedido.decision === "rechazar" ? pedido.motivo : null,
          pedido.decision === "aprobar" ? (pedido.huellaDeLaFicha ?? null) : null,
        ],
      );
      return f?.situacion ?? null;
    });
    if ("fallo" in r) return respuesta(r.fallo) as never;
    if (!r.ok) return respuesta(NO_ENCONTRADO) as never;
    return c.json({ id, situacion: r.ok }, 200);
  });

  app.openapi(rutaVerificarDireccion, async (c) => {
    const { negocio, local } = c.req.valid("param");
    const { verificada, huella = null } = c.req.valid("json");
    const r = await conEquipo(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{ en: Date | string | null }>(
        "select empleo.verificar_direccion_del_local($1, $2, $3, $4) as en",
        [negocio, local, verificada, huella],
      );
      return { en: f?.en ?? null };
    });
    if ("fallo" in r) return respuesta(r.fallo) as never;
    c.header("cache-control", "private, no-store");
    return c.json({ local, verificada, verificadaEn: fecha(r.ok.en) }, 200);
  });

  /**
   * Revisa que el rol vea esa parte del panel y, después, lo que llegó en la
   * dirección (decisión 6). Un pedido mal hecho deshace la transacción y
   * responde 400.
   */
  async function revisarPedido<T extends z.ZodType>(
    tx: Transaccion,
    parte: "cifras" | "cola" | "quienes",
    esquema: T,
    pedido: unknown,
  ): Promise<z.infer<T>> {
    await tx.consultar("select empleo.equipo_ve($1)", [parte]);
    const p = esquema.safeParse(pedido);
    if (!p.success) throw new FalloEnLaTransaccion(PEDIDO_INVALIDO);
    return p.data;
  }

  /** La zona horaria del país que regía ese día; sin ella, o si no se conoce, el panel no está listo. */
  async function zonaDelPais(tx: Transaccion, pais: string, dia: string | null) {
    const [z] = await tx.consultar<{ zona: string | null }>(
      "select (nucleo.parametro_vigente($1, 'pais.zona_horaria', coalesce($2::date, (pg_catalog.now() at time zone 'UTC')::date))).valor as zona",
      [pais, dia],
    );
    if (!z?.zona || !zonaConocida(z.zona)) throw new FalloEnLaTransaccion(PANEL_SIN_PAIS);
    return z.zona;
  }

  app.openapi(rutaCifras, async (c) => {
    const pais = d.visitas?.pais;
    const r = await conEquipo(c.req.raw.headers, async (tx) => {
      const { periodo } = await revisarPedido(tx, "cifras", PedirCifras, c.req.valid("query"));
      if (!pais) throw new FalloEnLaTransaccion(PANEL_SIN_PAIS);
      // Hoy es el del país, con la zona horaria que rige hoy (un dato con fecha).
      const zona = await zonaDelPais(tx, pais, null);
      const [f] = await tx.consultar<{ cifras: Omit<CifrasDeTalento, "periodo"> }>(
        `select empleo.cifras_de_talento($1, h.hoy - $2::integer, h.hoy, $3) as cifras
           from (select (pg_catalog.now() at time zone $4)::date as hoy) h`,
        [pais, DIAS_ANTES[periodo], periodo === "dia" ? "hora" : "dia", zona],
      );
      if (!f?.cifras) throw new FalloEnLaTransaccion(PANEL_SIN_PAIS);
      return { periodo, cifras: f.cifras };
    });
    if ("fallo" in r) return respuesta(conOtraClave(r.fallo, CLAVES_DEL_PANEL)) as never;
    return c.json({ periodo: r.ok.periodo, ...r.ok.cifras }, 200);
  });

  app.openapi(rutaNegocios, async (c) => {
    const pais = d.visitas?.pais;
    const r = await conEquipo(c.req.raw.headers, async (tx) => {
      const { cursor, limite } = await revisarPedido(
        tx,
        "cola",
        PedirNegocios,
        c.req.valid("query"),
      );
      // «Desde» es un día del país donde opera Talento: sin país o sin su zona
      // de hoy, el panel no está listo, haya o no negocios en la página.
      if (!pais) throw new FalloEnLaTransaccion(PANEL_SIN_PAIS);
      await zonaDelPais(tx, pais, null);
      const [f] = await tx.consultar<{
        p: {
          filas: (Omit<NegociosDelEquipo["negocios"][number], "desde"> & {
            desde: string | null;
          })[];
          cursor: string | null;
        };
      }>("select empleo.negocios_del_equipo($1, $2) as p", [cursor ?? null, limite ?? null]);
      const p = f?.p ?? { filas: [], cursor: null };
      // Cada «desde» en el día del país con la zona que regía ese día, no la de
      // hoy (03: la fecha del hecho). La zona se busca con el día del reloj
      // universal: un cambio de zona entra a medianoche y basta.
      const negocios: NegociosDelEquipo["negocios"] = [];
      for (const n of p.filas) {
        const desde =
          n.desde === null
            ? null
            : diaEn(await zonaDelPais(tx, pais, n.desde.slice(0, 10)), n.desde);
        negocios.push({ ...n, desde });
      }
      return { negocios, cursor: p.cursor };
    });
    if ("fallo" in r) return respuesta(conOtraClave(r.fallo, CLAVES_DEL_PANEL)) as never;
    return c.json(r.ok, 200);
  });

  app.openapi(rutaQuienes, async (c) => {
    const r = await conEquipo(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{ p: QuienesVenElPanel["personas"] }>(
        "select empleo.quienes_ven_el_panel() as p",
      );
      return f?.p ?? [];
    });
    if ("fallo" in r) return respuesta(r.fallo) as never;
    return c.json(
      {
        personas: r.ok.map((x) => ({
          ...x,
          desde: new Date(x.desde).toISOString(),
          ultimaVez: fecha(x.ultimaVez),
        })),
      },
      200,
    );
  });

  app.openapi(rutaAnotado, async (c) => {
    const r = await conEquipo(c.req.raw.headers, async (tx) => {
      const { cursor, limite } = await revisarPedido(
        tx,
        "quienes",
        PedirAnotado,
        c.req.valid("query"),
      );
      const [f] = await tx.consultar<{ p: LoAnotado }>("select empleo.lo_anotado($1, $2) as p", [
        cursor ?? null,
        limite ?? null,
      ]);
      return f?.p ?? { filas: [], cursor: null };
    });
    if ("fallo" in r) return respuesta(r.fallo) as never;
    return c.json(
      {
        filas: r.ok.filas.map((x) => ({ ...x, cuando: new Date(x.cuando).toISOString() })),
        cursor: r.ok.cursor,
      },
      200,
    );
  });

  app.route("/", rutasDePostulaciones(d));
  app.route("/", rutasParaPublicar(d));
  app.route("/", rutasDeTerminos(d));
  app.route("/", rutasDeNovedades(d));
  app.route("/", rutasDelLocal(d));
  app.route("/", rutasDelInicio(d));
  app.route("/", rutasDeLaFicha(d));
  return app;
}

type ResultadoDePublicarSituacion = z.infer<typeof ResultadoDePublicar>["situacion"];

/** Un origen del catálogo, como lo lee la ruta de visitas. */
interface OrigenDeVisita {
  codigo: string;
  forma: "marca" | "dominio" | "sin_enlace" | "el_resto";
  dominios: string[];
  marca: string | null;
}

/**
 * De dónde llega una visita, con el catálogo (empleo.origen_de_visita): la
 * marca del enlace primero; si no, el dominio de la página de donde viene (o
 * el nombre de la app que el celular da como referente); sin una, o desde la
 * misma web, el origen sin enlace; y cualquier otro dominio, el del resto.
 */
export function origenDeLaVisita(
  origenes: readonly OrigenDeVisita[],
  referente: string | null,
  marca: string | null,
  origenDeLaWeb: string,
): string | undefined {
  const de = (forma: OrigenDeVisita["forma"]) => origenes.find((o) => o.forma === forma)?.codigo;
  if (marca) {
    const conMarca = origenes.find((o) => o.forma === "marca" && o.marca === marca);
    if (conMarca) return conMarca.codigo;
  }
  let dominio = "";
  try {
    dominio = referente ? new URL(referente).hostname.toLowerCase().replace(/^www\./, "") : "";
  } catch {
    dominio = "";
  }
  const web = new URL(origenDeLaWeb).hostname.toLowerCase().replace(/^www\./, "");
  if (!dominio || dominio === web) return de("sin_enlace");
  const porDominio = origenes.find(
    (o) =>
      o.forma === "dominio" && o.dominios.some((x) => dominio === x || dominio.endsWith(`.${x}`)),
  );
  return porDominio?.codigo ?? de("el_resto");
}

/**
 * Desde qué equipo, por lo que dice el navegador: una tableta (iPad, o
 * Android sin «Mobile»), un celular o una computadora. Es cómo se lee un
 * navegador, no una regla del negocio: no varía por cliente ni por país.
 */
export function equipoDelNavegador(navegador: string): "celular" | "computadora" | "tableta" {
  if (/ipad|tablet|kindle|silk|android(?!.*mobile)/i.test(navegador)) return "tableta";
  if (/mobi|android|iphone|ipod|opera mini|kaios/i.test(navegador)) return "celular";
  return "computadora";
}
