// Las rutas de las postulaciones (R3): la persona guarda su perfil, postula,
// ve en qué va cada postulación, la retira y pide que la olviden (RF-TAL-08,
// 09, 15 y 16); el negocio ve la lista de un aviso, abre una postulación y la
// responde con un toque (RF-TAL-10 y 12). En R4, la entrevista, el celular y
// la conversación (RF-TAL-11, 13 y 14), con las decisiones del 7-dic-2026:
// la modalidad, la ventana y el rastro del celular, silenciar y bloquear.
// Las de la persona abren la cuenta
// sin negocio; las del negocio, el negocio activo. Las reglas las revisa la
// base; aquí solo se traduce. Nada se guarda en caché (lo pone la app).
import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { Operacion, type SituacionDelAviso } from "../contratos/aviso.ts";
import {
  CambioDeEntrevista,
  Contacto,
  EntrevistaCambiada,
  EntrevistaPropuesta,
  type MiEntrevista,
  type ModalidadDeEntrevista,
  ProponerEntrevista,
  type SituacionDeEntrevista,
} from "../contratos/entrevista.ts";
import {
  Conversacion,
  ConversacionSilenciada,
  MENSAJES_POR_PAGINA,
  type Mensaje,
  MensajeEscrito,
  MensajeNuevo,
  NegocioBloqueado,
  PaginaDeMensajes,
  Silenciar,
} from "../contratos/mensaje.ts";
import {
  AvisosConPostulantes,
  type Copia,
  EtapaDePostulacion,
  type EventoDelSeguimiento,
  type EventoDePostulacion,
  MiPerfil,
  MiPostulacion,
  type MiPostulacionEnLista,
  MisPostulaciones,
  type MotivoDeRespuesta,
  Olvidada,
  type PasoDelNegocio,
  PedidoDeRetirar,
  type Perfil,
  PerfilGuardado,
  PerfilParaGuardar,
  type PostulacionEnLista,
  PostulacionesDelAviso,
  PostulacionesPorEtapa,
  PostulacionLeida,
  PostulacionRetirada,
  Postulado,
  Postular,
  Respondida,
  Seguimiento,
  type SituacionDePostulacion,
  Toque,
} from "../contratos/postulacion.ts";
import { ReportarAviso, ReporteRecibido } from "../contratos/reporte.ts";
import {
  AVISOS_POR_VEZ,
  ConId,
  crearContextos,
  cuerpo,
  type EnContexto,
  fecha,
  json,
  problema,
} from "./comun.ts";
import { ORDEN_DE_POSTULANTES } from "./grupos-de-avisos.ts";
import { conOtraClave, type Fallo, respuesta } from "./problema.ts";
import type { BaseDeEmpleo, LeerSesion, PorteroDeEmpleo } from "./puertas.ts";

const LIMITE = 20;
const LIMITE_MAXIMO = 50;

const Pagina = {
  cursor: z.uuid().optional(),
  limite: z.coerce.number().int().min(1).max(LIMITE_MAXIMO).optional(),
};

/**
 * Lo que dice la base de un aviso o de publicar, dicho de una postulación, de
 * postular, de leer o de revisar. El op_id repetido con otros datos (CV051)
 * tiene su texto para la persona y para el negocio, sin hablar de un aviso.
 */
const REPETIDA = {
  "talento.errores.operacion_repetida": "talento.errores.pedido_repetido",
} as const;
const DE_LA_POSTULACION = {
  ...REPETIDA,
  "talento.errores.no_encontrado": "talento.errores.postulacion_no_encontrada",
} as const;
const DEL_PERFIL = {
  ...REPETIDA,
  "talento.errores.aviso_cambio": "talento.errores.perfil_cambio",
} as const;
const DE_POSTULAR = {
  ...REPETIDA,
  "talento.errores.publicar_no_disponible": "talento.errores.postular_no_disponible",
} as const;
const DE_REVISAR = {
  ...REPETIDA,
  "talento.errores.sin_permiso": "talento.errores.sin_permiso_revisar",
} as const;
/** Al responder, CV076 dice además que la respuesta no salió. */
const AL_RESPONDER = {
  ...DE_REVISAR,
  ...DE_LA_POSTULACION,
  "talento.errores.entrevista_cambio": "talento.errores.no_se_respondio",
} as const;
const DE_LEER = {
  ...DE_REVISAR,
  ...DE_LA_POSTULACION,
  "talento.errores.publicar_no_disponible": "talento.errores.leer_no_disponible",
} as const;

/** La entrevista de otra persona no existe para ella, como la que no existe. */
const DE_LA_ENTREVISTA = {
  ...REPETIDA,
  "talento.errores.no_encontrado": "talento.errores.entrevista_no_encontrada",
} as const;
/**
 * Al aceptar, CV171 dice a la persona que la dirección de su primera
 * entrevista en el local cambió y falta revisarla, no lo que se dice al negocio.
 */
const AL_ACEPTAR = {
  ...DE_LA_ENTREVISTA,
  "talento.errores.direccion_sin_verificar": "talento.errores.entrevista_direccion_por_revisar",
} as const;
/**
 * La política de R4 sin valor vigente (CV070, que la base dice con la clave de
 * postular) no la arregla quien propone, escribe o pide el celular.
 */
const NO_DISPONIBLE = {
  "talento.errores.postular_no_disponible": "talento.errores.entrevista_no_disponible",
} as const;
/** Lo del negocio en R4: un aviso pausado, cerrado o ajeno es una postulación que no está. */
const DEL_NEGOCIO = { ...DE_REVISAR, ...DE_LA_POSTULACION, ...NO_DISPONIBLE } as const;

// ---------------------------------------------------------------------------
// Las rutas, como contrato.
// ---------------------------------------------------------------------------
const rutaMiPerfil = createRoute({
  method: "get",
  path: "/api/talento/perfil",
  responses: {
    200: json(MiPerfil, "El perfil de la persona, o null si todavía no lo tiene"),
    403: problema("Sin sesión"),
  },
});
const rutaGuardarPerfil = createRoute({
  method: "put",
  path: "/api/talento/perfil",
  request: cuerpo(PerfilParaGuardar),
  responses: {
    200: json(PerfilGuardado, "El perfil guardado, con su versión"),
    400: problema("Datos inválidos, o un oficio o una opción fuera de su lista"),
    403: problema("Sin sesión"),
    409: problema("El perfil cambió desde que se abrió"),
    422: problema("Se pasa de un tope del perfil (detalle: cuál y su máximo)"),
  },
});
const rutaPostular = createRoute({
  method: "post",
  path: "/api/talento/postulaciones",
  request: cuerpo(Postular),
  responses: {
    201: json(Postulado, "La postulación enviada (la misma si el op_id se repite)"),
    400: problema("Datos inválidos"),
    403: problema("Sin sesión"),
    404: problema("El aviso no existe o ya no se muestra"),
    409: problema(
      "Ya postuló, la persona bloqueó al negocio, el cupo está lleno, el op_id se usó con otros datos, o el aviso o el consentimiento cambiaron (detalle: las versiones vigentes)",
    ),
    422: problema("Perfil incompleto, no cumple la edad o es integrante del negocio"),
    503: problema("Postular no está disponible en ese país"),
  },
});
const rutaMisPostulaciones = createRoute({
  method: "get",
  path: "/api/talento/mis-postulaciones",
  request: {
    query: z.object({ pais: z.string().regex(/^[A-Z]{2}$/), ...Pagina }),
  },
  responses: {
    200: json(MisPostulaciones, "Las postulaciones de la persona, de a una página, con su cupo"),
    400: problema("Falta el país, o cursor o límite inválido"),
    403: problema("Sin sesión"),
    503: problema("El cupo no tiene un valor vigente en ese país"),
  },
});
const rutaMiPostulacion = createRoute({
  method: "get",
  path: "/api/talento/mis-postulaciones/{id}",
  request: { params: ConId },
  responses: {
    200: json(MiPostulacion, "Una postulación con su copia y su línea de tiempo"),
    403: problema("Sin sesión"),
    404: problema("No es de la persona"),
  },
});
const rutaRetirar = createRoute({
  method: "post",
  path: "/api/talento/mis-postulaciones/{id}/retirar",
  request: { params: ConId, ...cuerpo(PedidoDeRetirar) },
  responses: {
    200: json(PostulacionRetirada, "Retirada, o cómo está si ya no estaba como la vio"),
    403: problema("Sin sesión"),
    404: problema("No es de la persona"),
    409: problema("Ya no se puede retirar, o el op_id se usó con otra postulación"),
  },
});
const rutaOlvidarme = createRoute({
  method: "post",
  path: "/api/talento/olvidarme",
  request: cuerpo(Operacion),
  responses: {
    200: json(Olvidada, "Los datos de Talento quedaron vacíos; dice si la sesión quedó cerrada"),
    403: problema("Sin sesión"),
    409: problema(
      "Es del equipo de Coddvisor con su rol vigente: primero se cierra su rol; o el op_id es de un olvido anterior y después se guardó algo: se confirma con otro",
    ),
  },
});
const rutaDelAviso = createRoute({
  method: "get",
  path: "/api/talento/negocio/avisos/{id}/postulaciones",
  request: {
    params: ConId,
    // Por etapa vienen las primeras de cada una; lo que sigue se pide con su etapa.
    query: z
      .object({
        ...Pagina,
        por: z.literal("etapa").optional(),
        etapa: EtapaDePostulacion.optional(),
      })
      .refine((q) => !q.por || (!q.etapa && !q.cursor)),
  },
  responses: {
    200: json(
      z.union([PostulacionesDelAviso, PostulacionesPorEtapa]),
      "Las postulaciones del aviso, todas o las de una etapa, de a una página; con por=etapa, las primeras de cada etapa y cuántas tiene. De la persona, solo el nombre de quien el negocio ya abrió",
    ),
    400: problema("Una etapa que no existe, o cursor o límite inválido"),
    403: problema("Sin permiso de revisar en ese local"),
    404: problema("Sin negocio activo, o el aviso no es del negocio"),
  },
});
const rutaPostulantes = createRoute({
  method: "get",
  path: "/api/talento/negocio/postulantes",
  responses: {
    200: json(
      AvisosConPostulantes,
      "Los avisos de los locales donde la cuenta revisa, el que más personas tiene esperando primero",
    ),
    403: problema("Sin sesión"),
    404: problema("Sin negocio activo"),
  },
});
// Leer gasta una lectura del día: es un POST con su op_id, nunca un GET que
// pueda repetir una precarga o un enlace de otro sitio. El servidor revisa el
// origen, como en toda escritura.
const rutaLeer = createRoute({
  method: "post",
  path: "/api/talento/negocio/postulaciones/{id}/leer",
  request: { params: ConId, ...cuerpo(Operacion) },
  responses: {
    200: json(
      PostulacionLeida,
      "La postulación abierta, con los toques y los motivos que puede dar: gasta una lectura del día (el mismo op_id no gasta otra)",
    ),
    400: problema("Datos inválidos"),
    403: problema("Sin permiso de revisar en ese local"),
    404: problema("No es de un aviso del negocio, o ya no está a la vista"),
    409: problema("El equipo retiró el aviso, o el op_id se usó con otra postulación"),
    422: problema("Se acabaron las lecturas del día"),
    503: problema("Abrir postulaciones no está disponible para el negocio"),
  },
});
const rutaResponder = createRoute({
  method: "post",
  path: "/api/talento/negocio/postulaciones/{id}/toques",
  request: { params: ConId, ...cuerpo(Toque) },
  responses: {
    200: json(Respondida, "La postulación respondida"),
    400: problema("Datos inválidos"),
    403: problema("Sin permiso de revisar en ese local"),
    404: problema("No es de un aviso del negocio, o ya no está a la vista"),
    409: problema(
      "Otra persona ya respondió, la entrevista no es la que vio, el paso no se puede, no la leyó, el equipo retiró el aviso, o el op_id se usó con otros datos",
    ),
    422: problema("Falta el motivo, o el aviso no lo respalda"),
  },
});

// --- R4: la entrevista, el celular y la conversación -----------------------
const rutaAceptar = createRoute({
  method: "post",
  path: "/api/talento/entrevistas/{id}/aceptar",
  request: { params: ConId, ...cuerpo(CambioDeEntrevista) },
  responses: {
    200: json(
      EntrevistaCambiada,
      "La entrevista aceptada: el negocio recibe el celular y la persona la dirección",
    ),
    400: problema("Datos inválidos"),
    403: problema("Sin sesión"),
    404: problema("La entrevista no es de la persona"),
    409: problema(
      "La entrevista cambió, el proceso está detenido, la postulación ya no está en Me interesa, o el op_id se usó con otra entrevista",
    ),
    422: problema(
      "La entrevista ya pasó, o es una primera en el local cuya dirección cambió o ya no está verificada",
    ),
  },
});
const rutaCancelarMia = createRoute({
  method: "post",
  path: "/api/talento/entrevistas/{id}/cancelar",
  request: { params: ConId, ...cuerpo(CambioDeEntrevista) },
  responses: {
    200: json(EntrevistaCambiada, "La entrevista cancelada por la persona"),
    400: problema("Datos inválidos"),
    403: problema("Sin sesión"),
    404: problema("La entrevista no es de la persona"),
    409: problema(
      "La entrevista cambió o ya no está vigente, o el op_id se usó con otra entrevista",
    ),
    422: problema("La entrevista ya pasó"),
  },
});
const rutaMisMensajes = createRoute({
  method: "get",
  path: "/api/talento/mis-postulaciones/{id}/mensajes",
  request: { params: ConId, query: PaginaDeMensajes },
  responses: {
    200: json(Conversacion, "La conversación, en orden, después del cursor; retirada, vacía"),
    400: problema("Cursor o límite inválido"),
    403: problema("Sin sesión"),
    404: problema("No es de la persona"),
  },
});
const rutaEscribirMio = createRoute({
  method: "post",
  path: "/api/talento/mis-postulaciones/{id}/mensajes",
  request: { params: ConId, ...cuerpo(MensajeNuevo) },
  responses: {
    201: json(MensajeEscrito, "El mensaje escrito (el mismo si el op_id se repite)"),
    400: problema("Vacío o más largo que el límite"),
    403: problema("Sin sesión"),
    404: problema("No es de la persona"),
    409: problema(
      "La postulación no está en Me interesa, la persona bloqueó al negocio, el equipo retiró el aviso, o el op_id se usó con otros datos",
    ),
    422: problema("Ya escribió los mensajes del día (detalle: el tope)"),
    503: problema("La conversación no está disponible"),
  },
});
const rutaSilenciar = createRoute({
  method: "post",
  path: "/api/talento/mis-postulaciones/{id}/silenciar",
  request: { params: ConId, ...cuerpo(Silenciar) },
  responses: {
    200: json(ConversacionSilenciada, "Si la conversación quedó silenciada; el negocio no lo sabe"),
    400: problema("Datos inválidos"),
    403: problema("Sin sesión"),
    404: problema("No es de la persona"),
    409: problema("El op_id se usó con otros datos"),
  },
});
const rutaBloquear = createRoute({
  method: "post",
  path: "/api/talento/mis-postulaciones/{id}/bloquear",
  request: { params: ConId, ...cuerpo(Operacion) },
  responses: {
    200: json(
      NegocioBloqueado,
      "El negocio del aviso quedó bloqueado: no le escribe ni le propone, y su entrevista vigente quedó cancelada",
    ),
    400: problema("Datos inválidos"),
    403: problema("Sin sesión"),
    404: problema("No es de la persona"),
    409: problema("El op_id se usó con otra postulación"),
  },
});
const rutaReportar = createRoute({
  method: "post",
  path: "/api/talento/mis-postulaciones/{id}/reportar",
  request: { params: ConId, ...cuerpo(ReportarAviso) },
  responses: {
    202: json(ReporteRecibido, "Recibido, aunque el aviso ya no esté a la vista (RF-TAL-17)"),
    400: problema("Datos inválidos o un motivo que no es de la lista"),
    403: problema("Sin sesión"),
    404: problema("No es de la persona"),
    409: problema("El op_id se usó con otros datos"),
    429: problema("La cuenta llegó a su tope de reportes del día"),
    503: problema("La política de los reportes no tiene un valor vigente"),
  },
});
const rutaSeguimiento = createRoute({
  method: "get",
  path: "/api/talento/negocio/postulaciones/{id}/seguimiento",
  request: { params: ConId },
  responses: {
    200: json(
      Seguimiento,
      "En qué va la postulación, su entrevista vigente y, si ya se abrió, los toques y los motivos que se pueden dar, sin datos personales ni gastar lecturas",
    ),
    403: problema("Sin permiso de revisar en ese local"),
    404: problema("No es de un aviso del negocio, o ya no está a la vista"),
    409: problema("El equipo retiró el aviso"),
  },
});
const rutaProponer = createRoute({
  method: "post",
  path: "/api/talento/negocio/postulaciones/{id}/entrevistas",
  request: { params: ConId, ...cuerpo(ProponerEntrevista) },
  responses: {
    201: json(EntrevistaPropuesta, "La entrevista propuesta (la misma si el op_id se repite)"),
    400: problema("Datos inválidos"),
    403: problema("Sin permiso de revisar en ese local"),
    404: problema("No es de un aviso publicado del negocio, o ya no está a la vista"),
    409: problema(
      "No está en Me interesa, ya tiene una entrevista vigente, el equipo retiró el aviso, o el op_id se usó con otros datos",
    ),
    422: problema(
      "El día ya pasó o queda fuera del plazo (detalle: los días del plazo), o la primera entrevista en el local no se puede: el negocio es persona natural o la dirección del local no está verificada",
    ),
    503: problema("Las entrevistas no están disponibles"),
  },
});
const rutaCancelarDelNegocio = createRoute({
  method: "post",
  path: "/api/talento/negocio/entrevistas/{id}/cancelar",
  request: { params: ConId, ...cuerpo(CambioDeEntrevista) },
  responses: {
    200: json(
      EntrevistaCambiada,
      "La entrevista cancelada por el negocio: el celular deja de entregarse",
    ),
    400: problema("Datos inválidos"),
    403: problema("Sin permiso de revisar en ese local"),
    404: problema("No es de una postulación del negocio, o ya no está a la vista"),
    409: problema(
      "La entrevista cambió o ya no está vigente, el equipo retiró el aviso, o el op_id se usó con otra entrevista",
    ),
    422: problema("La entrevista aceptada ya pasó: no se cancela"),
    503: problema("Las entrevistas no están disponibles"),
  },
});
// El celular es un POST con su op_id, como leer: queda anotado, nunca lo
// repite una precarga ni un enlace de otro sitio.
const rutaContacto = createRoute({
  method: "post",
  path: "/api/talento/negocio/postulaciones/{id}/contacto",
  request: { params: ConId, ...cuerpo(Operacion) },
  responses: {
    200: json(Contacto, "El celular de la persona, con la entrevista aceptada; no gasta lecturas"),
    400: problema("Datos inválidos"),
    403: problema("Sin permiso de revisar en ese local"),
    404: problema("No es de un aviso del negocio, o ya no está a la vista"),
    409: problema(
      "Sin una entrevista aceptada, con el aviso pausado o cerrado, pasadas las horas de la política después de su hora, el equipo retiró el aviso, o el op_id se usó con otra postulación",
    ),
    503: problema("Ver el celular no está disponible"),
  },
});
const rutaMensajesDelNegocio = createRoute({
  method: "get",
  path: "/api/talento/negocio/postulaciones/{id}/mensajes",
  request: { params: ConId, query: PaginaDeMensajes },
  responses: {
    200: json(Conversacion, "La conversación, en orden, después del cursor; no gasta lecturas"),
    400: problema("Cursor o límite inválido"),
    403: problema("Sin permiso de revisar en ese local"),
    404: problema("No es de un aviso del negocio, o ya no está a la vista"),
    409: problema("El equipo retiró el aviso"),
  },
});
const rutaEscribirDelNegocio = createRoute({
  method: "post",
  path: "/api/talento/negocio/postulaciones/{id}/mensajes",
  request: { params: ConId, ...cuerpo(MensajeNuevo) },
  responses: {
    201: json(MensajeEscrito, "El mensaje escrito (el mismo si el op_id se repite)"),
    400: problema("Vacío o más largo que el límite"),
    403: problema("Sin permiso de revisar en ese local"),
    404: problema("No es de un aviso del negocio, o ya no está a la vista"),
    409: problema(
      "La postulación no está en Me interesa, el equipo retiró el aviso, o el op_id se usó con otros datos",
    ),
    422: problema("El negocio ya escribió los mensajes del día (detalle: el tope)"),
    503: problema("La conversación no está disponible"),
  },
});

// ---------------------------------------------------------------------------
// Las filas, a sus contratos.
// ---------------------------------------------------------------------------
interface FilaDeMiPostulacion {
  id: string;
  aviso_publicado_id: string;
  opcion_publicada_id: string;
  puesto: string;
  distrito: string;
  situacion: SituacionDePostulacion;
  motivo_codigo: string | null;
  enviada_en: Date | string;
  vence_en: Date | string;
  respondida_en: Date | string | null;
  ocupa_cupo: boolean;
  entrevista_situacion: "propuesta" | "aceptada" | null;
  entrevista_en: Date | string | null;
  entrevista_zona_horaria: string | null;
  ultimo_mensaje_de: MiPostulacionEnLista["ultimoMensajeDe"];
  lo_primero: MiPostulacionEnLista["loPrimero"];
}
interface JsonDeMiPostulacion {
  id: string;
  avisoPublicadoId: string;
  opcionPublicadaId: string;
  puesto: string;
  distrito: string;
  situacion: SituacionDePostulacion;
  motivo: string | null;
  copia: Copia | null;
  enviadaEn: string;
  venceEn: string;
  respondidaEn: string | null;
  ocupaCupo: boolean;
  situacionALaVista: string;
  sePuedeRetirar: boolean;
  eventos: EventoDePostulacion[];
  celularVistoEn: string[];
  celularVistoVeces: number;
  silenciada: boolean;
  negocioBloqueado: boolean;
}
interface FilaDelAviso {
  id: string;
  opcion_publicada_id: string;
  situacion: SituacionDePostulacion;
  motivo_codigo: string | null;
  enviada_en: Date | string;
  vista_primera_en: Date | string | null;
  respondida_en: Date | string | null;
  version: number;
  entrevista_situacion: SituacionDeEntrevista | null;
  entrevista_en: Date | string | null;
  es_suya: boolean;
  etapa: EtapaDePostulacion;
  nombre: string | null;
  se_puede_responder: boolean;
}
interface FilaDelMenu {
  id: string;
  establecimiento_id: string;
  puesto: string;
  situacion: SituacionDelAviso;
  publicado_en: Date | string;
  esperan_respuesta: number;
}
interface FilaLeida {
  id: string;
  aviso_publicado_id: string;
  opcion_publicada_id: string;
  situacion: SituacionDePostulacion;
  motivo_codigo: string | null;
  copia: Copia | null;
  cumple_la_edad: boolean;
  enviada_en: Date | string;
  respondida_en: Date | string | null;
  version: number;
  pasos: PasoDelNegocio[];
  motivos: MotivoDeRespuesta[];
}

interface FilaDeMensaje {
  id: string;
  quien: Mensaje["quien"];
  texto: string;
  escrito_en: Date | string;
}
/** Lo que devuelve la base de una entrevista (fechas como texto de jsonb). */
type JsonDeMiEntrevista = MiEntrevista;
interface JsonDelSeguimiento {
  id: string;
  situacion: SituacionDePostulacion;
  motivo: string | null;
  version: number;
  abierta: boolean;
  pasos: PasoDelNegocio[];
  motivos: MotivoDeRespuesta[];
  primeraEntrevista: boolean;
  enLocal: Seguimiento["enLocal"];
  entrevista: {
    id: string;
    situacion: SituacionDeEntrevista;
    modalidad: ModalidadDeEntrevista;
    iniciaEn: string;
    zonaHoraria: string;
    version: number;
    propuestaEn: string;
    aceptadaEn: string | null;
    direccionPorRevisar: boolean;
  } | null;
  eventos: EventoDelSeguimiento[];
}

/**
 * A qué aviso lleva el menú (RF-TAL-49). Los publicados más recientemente, solo
 * de los locales donde la cuenta revisa hoy (RF-TAL-18). También los que
 * volvieron a revisión: alguien puede seguir esperando. Con las mismas personas
 * esperando, uno que no está publicado, pausado ni cerrado va después: el equipo
 * pudo retirarlo, y su lista estaría vacía aunque el negocio lo guarde otra vez.
 */
const POSTULANTES_DEL_MENU = `
  with recientes as materialized (
    select a.id, a.establecimiento_id, a.puesto, a.situacion, a.publicado_en
      from empleo.aviso a
     where a.estado = 'activo' and a.publicado_en is not null
       and a.establecimiento_id in (select identidad.locales_con_permiso('talento.revisar_postulantes'))
     order by a.publicado_en desc, a.id desc
     limit $1)
  select r.*, coalesce(e.esperan_respuesta, 0) as esperan_respuesta
    from recientes r
    left join empleo.lo_que_espera_al_negocio(array(select x.id from recientes x)) e on e.aviso_id = r.id
   order by ${ORDEN_DE_POSTULANTES}`;

const iso = (v: Date | string): string => new Date(v).toISOString();

/** La página y el cursor de la siguiente: el id de la última, si vino llena. */
const siguienteDe = <T extends { id: string }>(filas: T[], limite: number) =>
  filas.length === limite ? (filas.at(-1)?.id ?? null) : null;

/** Una fila de la lista del negocio, al contrato. */
const enLaLista = (f: FilaDelAviso): PostulacionEnLista => ({
  id: f.id,
  opcionId: f.opcion_publicada_id,
  situacion: f.situacion,
  motivo: f.motivo_codigo,
  enviadaEn: iso(f.enviada_en),
  vistaPrimeraEn: fecha(f.vista_primera_en),
  respondidaEn: fecha(f.respondida_en),
  version: f.version,
  entrevistaSituacion: f.entrevista_situacion,
  entrevistaEn: fecha(f.entrevista_en),
  esSuya: f.es_suya,
  etapa: f.etapa,
  nombre: f.nombre,
  sePuedeResponder: f.se_puede_responder,
});

/** Las filas de empleo.postulantes_por_etapa, repartidas en todas las etapas (RF-TAL-49). */
function porEtapa(filas: (FilaDelAviso & { cuantas: number })[]): PostulacionesPorEtapa {
  const etapas = EtapaDePostulacion.options.map((etapa) => {
    const suyas = filas.filter((f) => f.etapa === etapa);
    const cuantas = suyas[0]?.cuantas ?? 0;
    return {
      etapa,
      cuantas,
      postulaciones: suyas.map(enLaLista),
      siguiente: cuantas > suyas.length ? (suyas.at(-1)?.id ?? null) : null,
    };
  });
  // Una etapa que el servidor no conoce falla en vez de esconder a alguien (RF-TAL-21).
  if (etapas.reduce((n, x) => n + x.postulaciones.length, 0) !== filas.length)
    throw new Error("empleo.postulantes_por_etapa devolvió una etapa que el contrato no conoce");
  return { etapas };
}

/** Las filas de la conversación al contrato, con el cursor de la siguiente página. */
const conversacion = (filas: FilaDeMensaje[], limite: number) => ({
  mensajes: filas.map((m) => ({
    id: m.id,
    quien: m.quien,
    texto: m.texto,
    escritoEn: iso(m.escrito_en),
  })),
  siguiente: siguienteDe(filas, limite),
});

const miEntrevista = (e: JsonDeMiEntrevista | null) =>
  e && {
    ...e,
    iniciaEn: iso(e.iniciaEn),
    propuestaEn: iso(e.propuestaEn),
    aceptadaEn: fecha(e.aceptadaEn),
    canceladaEn: fecha(e.canceladaEn),
  };

/** La entrevista de una fila de la lista: las tres columnas vienen juntas o ninguna. */
const entrevistaDeLaLista = (f: FilaDeMiPostulacion): MiPostulacionEnLista["entrevista"] =>
  f.entrevista_situacion && f.entrevista_en && f.entrevista_zona_horaria
    ? {
        situacion: f.entrevista_situacion,
        iniciaEn: iso(f.entrevista_en),
        zonaHoraria: f.entrevista_zona_horaria,
      }
    : null;

const fallar = (f: Fallo, cambios: Readonly<Record<string, string>> = {}) =>
  respuesta(conOtraClave(f, cambios)) as never;

export interface DependenciasDePostulaciones {
  readonly base: BaseDeEmpleo;
  readonly portero: PorteroDeEmpleo;
  readonly sesion: LeerSesion;
  /**
   * La sesión para lo que pide un negocio: donde nadie lo elige en una pantalla,
   * con el único de la persona. Si falta, la misma de arriba.
   */
  readonly sesionConNegocio?: LeerSesion;
}

export function rutasDePostulaciones(d: DependenciasDePostulaciones) {
  const app = new OpenAPIHono({
    defaultHook: (resultado) => {
      if (!resultado.success)
        return respuesta({ status: 400, clave: "talento.errores.datos_invalidos" });
      return undefined;
    },
  });
  const { conNegocio, conPersona } = crearContextos(d);
  const es = <T>(r: EnContexto<T>): r is { fallo: Fallo } => "fallo" in r;

  // --- La persona -----------------------------------------------------------
  app.openapi(rutaMiPerfil, async (c) => {
    const r = await conPersona(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{ perfil: Perfil | null }>(
        "select empleo.mi_perfil() as perfil",
      );
      return f?.perfil ?? null;
    });
    if (es(r)) return fallar(r.fallo);
    return c.json({ perfil: r.ok }, 200);
  });

  app.openapi(rutaGuardarPerfil, async (c) => {
    const { opId, version, ...datos } = c.req.valid("json");
    const r = await conPersona(c.req.raw.headers, async (tx) => {
      // La base devuelve lo que dejó la primera vez: repetida, la misma versión.
      const [f] = await tx.consultar<{ guardado: PerfilGuardado | null }>(
        "select empleo.guardar_perfil($1, $2::text::jsonb, $3::integer) as guardado",
        [opId, JSON.stringify(datos), version],
      );
      if (!f?.guardado) throw new Error("empleo.guardar_perfil no devolvió el perfil");
      return f.guardado;
    });
    if (es(r)) return fallar(r.fallo, DEL_PERFIL);
    return c.json({ id: r.ok.id, version: r.ok.version }, 200);
  });

  app.openapi(rutaPostular, async (c) => {
    const p = c.req.valid("json");
    const r = await conPersona(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{ id: string }>(
        "select empleo.postular($1, $2, $3, $4) as id",
        [p.opId, p.opcionId, p.numeroDeVersion, p.consentimiento],
      );
      if (!f?.id) throw new Error("empleo.postular no devolvió la postulación");
      return f.id;
    });
    if (es(r)) return fallar(r.fallo, DE_POSTULAR);
    return c.json({ id: r.ok }, 201);
  });

  app.openapi(rutaMisPostulaciones, async (c) => {
    const { pais, cursor, limite = LIMITE } = c.req.valid("query");
    const r = await conPersona(c.req.raw.headers, async (tx) => {
      const filas = await tx.consultar<FilaDeMiPostulacion>(
        "select * from empleo.mis_postulaciones($1, $2)",
        [cursor ?? null, limite],
      );
      const [cupo] = await tx.consultar<{
        cupo: number;
        ocupadas: number;
        se_libera_en: Date | string | null;
      }>("select * from empleo.mi_cupo($1)", [pais]);
      return { filas, cupo };
    });
    if (es(r)) return fallar(r.fallo);
    const { filas, cupo } = r.ok;
    return c.json(
      {
        postulaciones: filas.map((f) => ({
          id: f.id,
          avisoId: f.aviso_publicado_id,
          opcionId: f.opcion_publicada_id,
          puesto: f.puesto,
          distrito: f.distrito,
          situacion: f.situacion,
          motivo: f.motivo_codigo,
          enviadaEn: iso(f.enviada_en),
          venceEn: iso(f.vence_en),
          respondidaEn: fecha(f.respondida_en),
          ocupaCupo: f.ocupa_cupo,
          entrevista: entrevistaDeLaLista(f),
          ultimoMensajeDe: f.ultimo_mensaje_de,
          loPrimero: f.lo_primero,
        })),
        siguiente: siguienteDe(filas, limite),
        cupo: {
          cupo: cupo?.cupo ?? 0,
          ocupadas: cupo?.ocupadas ?? 0,
          seLiberaEn: fecha(cupo?.se_libera_en ?? null),
        },
      },
      200,
    );
  });

  app.openapi(rutaMiPostulacion, async (c) => {
    const { id } = c.req.valid("param");
    const r = await conPersona(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{ p: JsonDeMiPostulacion }>(
        "select empleo.mi_postulacion($1) as p",
        [id],
      );
      if (!f?.p) return null;
      // La dirección exacta solo viene con la entrevista aceptada (RF-TAL-11).
      const [e] = await tx.consultar<{ e: JsonDeMiEntrevista | null }>(
        "select empleo.mi_entrevista($1) as e",
        [id],
      );
      const [antes] = await tx.consultar<{ d: string | null }>(
        "select empleo.distrito_al_postular($1) as d",
        [id],
      );
      return { ...f.p, entrevista: e?.e ?? null, distritoAlPostular: antes?.d ?? null };
    });
    if (es(r)) return fallar(r.fallo, DE_LA_POSTULACION);
    if (!r.ok) return fallar({ status: 404, clave: "talento.errores.postulacion_no_encontrada" });
    const p = r.ok;
    return c.json(
      {
        id: p.id,
        avisoId: p.avisoPublicadoId,
        opcionId: p.opcionPublicadaId,
        puesto: p.puesto,
        distrito: p.distrito,
        distritoAlPostular: p.distritoAlPostular,
        situacion: p.situacion,
        motivo: p.motivo,
        copia: p.copia,
        enviadaEn: iso(p.enviadaEn),
        venceEn: iso(p.venceEn),
        respondidaEn: fecha(p.respondidaEn),
        ocupaCupo: p.ocupaCupo,
        situacionALaVista: p.situacionALaVista,
        sePuedeRetirar: p.sePuedeRetirar,
        // La línea de la persona dice las situaciones y los pasos de su entrevista.
        eventos: p.eventos.map((e) => ({ ...e, ocurridoEn: iso(e.ocurridoEn) })),
        entrevista: miEntrevista(p.entrevista),
        celularVistoEn: p.celularVistoEn.map(iso),
        celularVistoVeces: p.celularVistoVeces,
        silenciada: p.silenciada,
        negocioBloqueado: p.negocioBloqueado,
      },
      200,
    );
  });

  app.openapi(rutaRetirar, async (c) => {
    const { id } = c.req.valid("param");
    const { opId, desde } = c.req.valid("json");
    const r = await conPersona(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{ situacion: PostulacionRetirada["situacion"] }>(
        "select empleo.retirar_postulacion($1, $2, $3) as situacion",
        [opId, id, desde],
      );
      // Sin fila, la base no respondió lo que promete: es un error, no un 200.
      if (!f?.situacion) throw new Error("empleo.retirar_postulacion no devolvió la situación");
      return f.situacion;
    });
    if (es(r)) return fallar(r.fallo, DE_LA_POSTULACION);
    return c.json({ id, situacion: r.ok }, 200);
  });

  app.openapi(rutaOlvidarme, async (c) => {
    const { opId } = c.req.valid("json");
    const r = await conPersona(c.req.raw.headers, async (tx) => {
      // La base dice si olvidó la cuenta: entonces sus sesiones quedaron cerradas.
      const [f] = await tx.consultar<{ olvidada: boolean }>(
        "select empleo.olvidar_persona($1) as olvidada",
        [opId],
      );
      return f?.olvidada === true;
    });
    if (es(r)) return fallar(r.fallo, REPETIDA);
    return c.json({ sesionCerrada: r.ok }, 200);
  });

  // --- El negocio -----------------------------------------------------------
  app.openapi(rutaDelAviso, async (c) => {
    const { id } = c.req.valid("param");
    const { cursor, limite = LIMITE, por, etapa } = c.req.valid("query");
    if (por) {
      const r = await conNegocio(c.req.raw.headers, (tx) =>
        tx.consultar<FilaDelAviso & { cuantas: number }>(
          "select * from empleo.postulantes_por_etapa($1, $2)",
          [id, limite],
        ),
      );
      if (es(r)) return fallar(r.fallo, DE_REVISAR);
      return c.json(porEtapa(r.ok), 200);
    }
    const r = await conNegocio(c.req.raw.headers, (tx) =>
      tx.consultar<FilaDelAviso>("select * from empleo.postulaciones_del_aviso($1, $2, $3, $4)", [
        id,
        cursor ?? null,
        limite,
        etapa ?? null,
      ]),
    );
    if (es(r)) return fallar(r.fallo, DE_REVISAR);
    return c.json(
      { postulaciones: r.ok.map(enLaLista), siguiente: siguienteDe(r.ok, limite) },
      200,
    );
  });

  app.openapi(rutaPostulantes, async (c) => {
    const r = await conNegocio(c.req.raw.headers, (tx) =>
      tx.consultar<FilaDelMenu>(POSTULANTES_DEL_MENU, [AVISOS_POR_VEZ]),
    );
    if (es(r)) return fallar(r.fallo, DE_REVISAR);
    return c.json(
      {
        avisos: r.ok.map((f) => ({
          id: f.id,
          establecimientoId: f.establecimiento_id,
          puesto: f.puesto,
          situacion: f.situacion,
          publicadoEn: iso(f.publicado_en),
          esperanRespuesta: f.esperan_respuesta,
        })),
      },
      200,
    );
  });

  app.openapi(rutaLeer, async (c) => {
    const { id } = c.req.valid("param");
    const { opId } = c.req.valid("json");
    const r = await conNegocio(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<FilaLeida>(
        "select * from empleo.leer_postulaciones($1, array[$2::uuid])",
        [opId, id],
      );
      return f ?? null;
    });
    if (es(r)) return fallar(r.fallo, DE_LEER);
    if (!r.ok) return fallar({ status: 404, clave: "talento.errores.postulacion_no_encontrada" });
    const f = r.ok;
    return c.json(
      {
        id: f.id,
        avisoId: f.aviso_publicado_id,
        opcionId: f.opcion_publicada_id,
        situacion: f.situacion,
        motivo: f.motivo_codigo,
        copia: f.copia,
        cumpleLaEdad: f.cumple_la_edad,
        enviadaEn: iso(f.enviada_en),
        respondidaEn: fecha(f.respondida_en),
        version: f.version,
        pasos: f.pasos,
        motivos: f.motivos,
      },
      200,
    );
  });

  app.openapi(rutaResponder, async (c) => {
    const { id } = c.req.valid("param");
    const t = c.req.valid("json");
    const r = await conNegocio(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{ situacion: SituacionDePostulacion | null }>(
        "select empleo.responder($1, $2, $3, $4, $5, $6, $7) as situacion",
        [
          t.opId,
          id,
          t.toque,
          t.motivo,
          t.version,
          t.entrevista?.id ?? null,
          t.entrevista?.version ?? null,
        ],
      );
      return f?.situacion ?? null;
    });
    if (es(r)) return fallar(r.fallo, AL_RESPONDER);
    if (!r.ok) return fallar({ status: 404, clave: "talento.errores.postulacion_no_encontrada" });
    return c.json({ id, situacion: r.ok }, 200);
  });

  // --- R4: la persona -------------------------------------------------------
  app.openapi(rutaAceptar, async (c) => {
    const { id } = c.req.valid("param");
    const { opId, version } = c.req.valid("json");
    const r = await conPersona(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{ s: SituacionDeEntrevista }>(
        "select empleo.aceptar_entrevista($1, $2, $3) as s",
        [opId, id, version],
      );
      if (!f?.s) throw new Error("empleo.aceptar_entrevista no devolvió la situación");
      return f.s;
    });
    if (es(r)) return fallar(r.fallo, AL_ACEPTAR);
    return c.json({ id, situacion: r.ok }, 200);
  });

  app.openapi(rutaCancelarMia, async (c) => {
    const { id } = c.req.valid("param");
    const { opId, version } = c.req.valid("json");
    const r = await conPersona(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{ s: SituacionDeEntrevista }>(
        "select empleo.cancelar_mi_entrevista($1, $2, $3) as s",
        [opId, id, version],
      );
      if (!f?.s) throw new Error("empleo.cancelar_mi_entrevista no devolvió la situación");
      return f.s;
    });
    if (es(r)) return fallar(r.fallo, DE_LA_ENTREVISTA);
    return c.json({ id, situacion: r.ok }, 200);
  });

  app.openapi(rutaMisMensajes, async (c) => {
    const { id } = c.req.valid("param");
    const { despuesDe, limite = MENSAJES_POR_PAGINA } = c.req.valid("query");
    const r = await conPersona(c.req.raw.headers, (tx) =>
      tx.consultar<FilaDeMensaje>("select * from empleo.mis_mensajes($1, $2, $3)", [
        id,
        despuesDe ?? null,
        limite,
      ]),
    );
    if (es(r)) return fallar(r.fallo, DE_LA_POSTULACION);
    return c.json(conversacion(r.ok, limite), 200);
  });

  app.openapi(rutaEscribirMio, async (c) => {
    const { id } = c.req.valid("param");
    const { opId, texto } = c.req.valid("json");
    const r = await conPersona(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{ id: string }>(
        "select empleo.escribir_mi_mensaje($1, $2, $3) as id",
        [opId, id, texto],
      );
      if (!f?.id) throw new Error("empleo.escribir_mi_mensaje no devolvió el mensaje");
      return f.id;
    });
    if (es(r)) return fallar(r.fallo, { ...DE_LA_POSTULACION, ...NO_DISPONIBLE });
    return c.json({ id: r.ok }, 201);
  });

  app.openapi(rutaSilenciar, async (c) => {
    const { id } = c.req.valid("param");
    const { opId, silenciada } = c.req.valid("json");
    const r = await conPersona(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{ s: boolean | null }>(
        "select empleo.silenciar_conversacion($1, $2, $3) as s",
        [opId, id, silenciada],
      );
      if (typeof f?.s !== "boolean")
        throw new Error("empleo.silenciar_conversacion no devolvió si quedó silenciada");
      return f.s;
    });
    if (es(r)) return fallar(r.fallo, DE_LA_POSTULACION);
    return c.json({ id, silenciada: r.ok }, 200);
  });

  app.openapi(rutaBloquear, async (c) => {
    const { id } = c.req.valid("param");
    const { opId } = c.req.valid("json");
    const r = await conPersona(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{ s: string | null }>(
        "select empleo.bloquear_negocio($1, $2) as s",
        [opId, id],
      );
      if (f?.s !== "bloqueado") throw new Error("empleo.bloquear_negocio no devolvió el bloqueo");
      return true as const;
    });
    if (es(r)) return fallar(r.fallo, DE_LA_POSTULACION);
    return c.json({ id, negocioBloqueado: r.ok }, 200);
  });

  // --- R5: la persona reporta el aviso de su postulación (RF-TAL-17) ---------
  app.openapi(rutaReportar, async (c) => {
    const { id } = c.req.valid("param");
    const { opId, motivo } = c.req.valid("json");
    const r = await conPersona(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{ r: string | null }>(
        "select empleo.reportar_desde_postulacion($1, $2, $3) as r",
        [opId, id, motivo],
      );
      if (f?.r !== "recibido")
        throw new Error("empleo.reportar_desde_postulacion no devolvió recibido");
      return true as const;
    });
    if (es(r))
      return fallar(r.fallo, {
        ...DE_LA_POSTULACION,
        "talento.errores.postular_no_disponible": "talento.errores.reportar_no_disponible",
      });
    return c.json({ recibido: r.ok }, 202);
  });

  // --- R4: el negocio -------------------------------------------------------
  app.openapi(rutaSeguimiento, async (c) => {
    const { id } = c.req.valid("param");
    const r = await conNegocio(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{ s: JsonDelSeguimiento | null }>(
        "select empleo.seguimiento_de_postulacion($1) as s",
        [id],
      );
      return f?.s ?? null;
    });
    if (es(r)) return fallar(r.fallo, DEL_NEGOCIO);
    if (!r.ok) return fallar({ status: 404, clave: "talento.errores.postulacion_no_encontrada" });
    const s = r.ok;
    return c.json(
      {
        id: s.id,
        situacion: s.situacion,
        motivo: s.motivo,
        version: s.version,
        abierta: s.abierta,
        pasos: s.pasos,
        motivos: s.motivos,
        primeraEntrevista: s.primeraEntrevista,
        enLocal: s.enLocal,
        entrevista: s.entrevista && {
          ...s.entrevista,
          iniciaEn: iso(s.entrevista.iniciaEn),
          propuestaEn: iso(s.entrevista.propuestaEn),
          aceptadaEn: fecha(s.entrevista.aceptadaEn),
        },
        eventos: s.eventos.map((e) => ({ ...e, ocurridoEn: iso(e.ocurridoEn) })),
      },
      200,
    );
  });

  app.openapi(rutaProponer, async (c) => {
    const { id } = c.req.valid("param");
    const { opId, fecha: dia, hora, modalidad } = c.req.valid("json");
    const r = await conNegocio(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{ id: string }>(
        "select empleo.proponer_entrevista($1, $2, $3::date, $4::time, $5) as id",
        [opId, id, dia, hora, modalidad],
      );
      if (!f?.id) throw new Error("empleo.proponer_entrevista no devolvió la entrevista");
      return f.id;
    });
    if (es(r)) return fallar(r.fallo, DEL_NEGOCIO);
    return c.json({ id: r.ok }, 201);
  });

  app.openapi(rutaCancelarDelNegocio, async (c) => {
    const { id } = c.req.valid("param");
    const { opId, version } = c.req.valid("json");
    const r = await conNegocio(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{ s: SituacionDeEntrevista }>(
        "select empleo.cancelar_entrevista_del_negocio($1, $2, $3) as s",
        [opId, id, version],
      );
      if (!f?.s) throw new Error("empleo.cancelar_entrevista_del_negocio no devolvió la situación");
      return f.s;
    });
    if (es(r)) return fallar(r.fallo, DEL_NEGOCIO);
    return c.json({ id, situacion: r.ok }, 200);
  });

  app.openapi(rutaContacto, async (c) => {
    const { id } = c.req.valid("param");
    const { opId } = c.req.valid("json");
    const r = await conNegocio(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{
        celular: string | null;
        visible_hasta: Date | string;
        visto_en: Date | string;
      }>("select * from empleo.celular_de_postulacion($1, $2)", [opId, id]);
      if (!f) throw new Error("empleo.celular_de_postulacion no devolvió hasta cuándo se ve");
      return f;
    });
    if (es(r)) return fallar(r.fallo, DEL_NEGOCIO);
    return c.json(
      {
        celular: r.ok.celular,
        visibleHasta: iso(r.ok.visible_hasta),
        vistoEn: iso(r.ok.visto_en),
      },
      200,
    );
  });

  app.openapi(rutaMensajesDelNegocio, async (c) => {
    const { id } = c.req.valid("param");
    const { despuesDe, limite = MENSAJES_POR_PAGINA } = c.req.valid("query");
    const r = await conNegocio(c.req.raw.headers, (tx) =>
      tx.consultar<FilaDeMensaje>("select * from empleo.mensajes_del_negocio($1, $2, $3)", [
        id,
        despuesDe ?? null,
        limite,
      ]),
    );
    if (es(r)) return fallar(r.fallo, DEL_NEGOCIO);
    return c.json(conversacion(r.ok, limite), 200);
  });

  app.openapi(rutaEscribirDelNegocio, async (c) => {
    const { id } = c.req.valid("param");
    const { opId, texto } = c.req.valid("json");
    const r = await conNegocio(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{ id: string }>(
        "select empleo.escribir_mensaje_del_negocio($1, $2, $3) as id",
        [opId, id, texto],
      );
      if (!f?.id) throw new Error("empleo.escribir_mensaje_del_negocio no devolvió el mensaje");
      return f.id;
    });
    if (es(r)) return fallar(r.fallo, DEL_NEGOCIO);
    return c.json({ id: r.ok }, 201);
  });

  return app;
}
