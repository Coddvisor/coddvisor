// Novedades y el número de la campana (RF-TAL-63, R56): lo que la persona tiene por hacer y lo que cambió en sus
// postulaciones. Cada fila lleva a una postulación. Nunca el texto de un mensaje, el motivo ni nada de un negocio
// donde trabaje: eso es del otro lado (RF-TAL-59), y va en su propio contrato, abajo.
import { z } from "@hono/zod-openapi";
import { PorResolver } from "./inicio.ts";

/** Cuántas filas trae cada lista por vez. */
export const NOVEDADES_POR_VEZ = 20;
/** Hasta dónde cuenta la campana: llegar aquí se lee «más de nueve». */
export const TOPE_DE_LA_CAMPANA = 10;

/** Una fecha de la base con sus microsegundos: con menos, la última novedad quedaría siempre sin leer. */
const FECHA_EXACTA = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/;
/** El 30 de febrero tiene la forma y no existe: la base lo rechazaría como un fallo nuestro. */
const existe = (fecha: string): boolean => {
  const dia = new Date(fecha);
  return !Number.isNaN(dia.getTime()) && dia.toISOString().slice(0, 19) === fecha.slice(0, 19);
};
export const FechaExacta = z.string().regex(FECHA_EXACTA).refine(existe);

/** Una entrevista propuesta que todavía puede responder. */
export const EntrevistaPorResponder = z
  .object({
    postulacionId: z.uuid(),
    puesto: z.string(),
    /** El nombre del negocio, o null si no lo muestra en sus avisos (RF-TAL-04). */
    negocio: z.string().nullable(),
    iniciaEn: z.string(),
    /** El huso del local, para mostrar el día y la hora de allá. */
    zonaHoraria: z.string(),
  })
  .openapi("EntrevistaPorResponder");
export type EntrevistaPorResponder = z.infer<typeof EntrevistaPorResponder>;

export const TIPOS_DE_NOTICIA_DE_LA_PERSONA = [
  "me_interesa",
  "para_la_proxima",
  "esta_vez_no",
  "entrevista_cancelada",
  "mensaje",
  "aviso_cerrado",
  "aviso_vencido",
] as const;
export type TipoDeNoticiaDeLaPersona = (typeof TIPOS_DE_NOTICIA_DE_LA_PERSONA)[number];

export const NoticiaDeLaPersona = z
  .object({
    tipo: z.enum(TIPOS_DE_NOTICIA_DE_LA_PERSONA),
    postulacionId: z.uuid(),
    puesto: z.string(),
    negocio: z.string().nullable(),
    ocurridoEn: FechaExacta,
    sinLeer: z.boolean(),
  })
  .openapi("NoticiaDeLaPersona");
export type NoticiaDeLaPersona = z.infer<typeof NoticiaDeLaPersona>;

export const MisNovedades = z
  .object({
    /** De cuántos días es lo que cambió. */
    dias: z.number().int().min(2),
    porHacer: z.object({
      filas: z.array(EntrevistaPorResponder),
      /** Cuántas hay, con las que no se muestran. */
      total: z.number().int().min(0),
    }),
    loQueCambio: z.object({
      /** De la más nueva a la más vieja: la primera de la primera página es hasta donde se marca visto. */
      filas: z.array(NoticiaDeLaPersona),
      /** El cursor de la página siguiente, o null si no hay más. Recuerda qué estaba sin leer al abrir. */
      siguiente: z.string().nullable(),
    }),
  })
  .openapi("MisNovedades");
export type MisNovedades = z.infer<typeof MisNovedades>;

/** El cursor: hasta qué novedad había visto al abrir, y la fecha, el id y el tipo de la última fila. */
const paginaDe = (tipos: readonly string[]) =>
  z.object({
    cursor: z
      .string()
      .regex(
        new RegExp(
          `^(-infinity|${FECHA_EXACTA.source.slice(1, -1)})\\|${FECHA_EXACTA.source.slice(1, -1)}\\|[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\\|(${tipos.join("|")})$`,
        ),
      )
      .refine((c) => c.split("|", 2).every((f) => f === "-infinity" || existe(f)))
      .optional(),
  });
export const PaginaDeNovedades = paginaDe(TIPOS_DE_NOTICIA_DE_LA_PERSONA);

export const CuentaDeNovedades = z
  .object({ cuantas: z.number().int().min(0).max(TOPE_DE_LA_CAMPANA) })
  .openapi("CuentaDeNovedades");
export type CuentaDeNovedades = z.infer<typeof CuentaDeNovedades>;

/** Hasta qué novedad vio: la fecha de la más nueva que se le mostró, tal como llegó. */
export const NovedadesVistas = z.object({ hasta: FechaExacta }).openapi("NovedadesVistas");
export type NovedadesVistas = z.infer<typeof NovedadesVistas>;

export const TIPOS_DE_ENTREVISTA = ["entrevista_aceptada", "entrevista_cancelada"] as const;
export const TIPOS_DE_LA_FICHA = ["ficha_aprobada", "ficha_no_aprobada"] as const;

const DeTodaNoticia = {
  /** La entrevista, el aviso o el cambio de la ficha: con el tipo, no se repite. */
  id: z.uuid(),
  ocurridoEn: FechaExacta,
  sinLeer: z.boolean(),
};
const DelAviso = {
  avisoId: z.uuid(),
  puesto: z.string(),
  /** El local del aviso: la pantalla lo nombra si el negocio tiene varios. */
  establecimientoId: z.uuid(),
};

/** Algo que cambió en el negocio. De quien postuló, a lo más su primer nombre (RF-TAL-10). */
export const NoticiaDelNegocio = z
  .discriminatedUnion("tipo", [
    /** El último paso de una entrevista, si lo dio la persona. Solo a quien revisa en ese local. */
    z.object({
      tipo: z.enum(TIPOS_DE_ENTREVISTA),
      ...DeTodaNoticia,
      ...DelAviso,
      postulacionId: z.uuid(),
      /** null si el negocio no abrió esa postulación, o es de quien mira. */
      primerNombre: z.string().nullable(),
    }),
    /** El equipo lo aprobó y hoy se ve. Solo a quien publica en ese local. */
    z.object({ tipo: z.literal("aviso_aprobado"), ...DeTodaNoticia, ...DelAviso }),
    /** Lo que decidió el equipo de la ficha (RF-TAL-54). Solo a quien administra el negocio; nunca el texto. */
    z.object({
      tipo: z.enum(TIPOS_DE_LA_FICHA),
      ...DeTodaNoticia,
      /** Los dos en falso si el texto ya se vació: no se sabe cuál era. */
      cambiaNombre: z.boolean(),
      cambiaFrase: z.boolean(),
    }),
  ])
  .openapi("NoticiaDelNegocio");
export type NoticiaDelNegocio = z.infer<typeof NoticiaDelNegocio>;

export const NovedadesDelNegocio = z
  .object({
    dias: z.number().int().min(2),
    /** Lo mismo que «Por resolver» de Inicio, en su orden (RF-TAL-58). */
    porHacer: z.object({
      filas: z.array(PorResolver).max(NOVEDADES_POR_VEZ),
      total: z.number().int().min(0),
    }),
    loQueCambio: z.object({
      filas: z.array(NoticiaDelNegocio),
      siguiente: z.string().nullable(),
    }),
  })
  .openapi("NovedadesDelNegocio");
export type NovedadesDelNegocio = z.infer<typeof NovedadesDelNegocio>;

export const PaginaDeNovedadesDelNegocio = paginaDe([
  ...TIPOS_DE_ENTREVISTA,
  "aviso_aprobado",
  ...TIPOS_DE_LA_FICHA,
]);
