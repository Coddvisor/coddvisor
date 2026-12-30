// Novedades y el número de la campana (RF-TAL-63, R56): lo que la persona tiene por hacer y lo que cambió en sus
// postulaciones. Cada fila lleva a una postulación. Nunca el texto de un mensaje, el motivo ni nada de un negocio
// donde trabaje: eso es del otro lado (RF-TAL-59).
import { z } from "@hono/zod-openapi";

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

/** El cursor: hasta qué novedad había visto al abrir, y la fecha, la postulación y el tipo de la última fila. */
const CURSOR = new RegExp(
  `^(-infinity|${FECHA_EXACTA.source.slice(1, -1)})\\|${FECHA_EXACTA.source.slice(1, -1)}\\|[0-9a-f-]{36}\\|(${TIPOS_DE_NOTICIA_DE_LA_PERSONA.join("|")})$`,
);
export const PaginaDeNovedades = z.object({
  cursor: z
    .string()
    .regex(CURSOR)
    .refine((c) => c.split("|", 2).every((f) => f === "-infinity" || existe(f)))
    .optional(),
});

export const CuentaDeNovedades = z
  .object({ cuantas: z.number().int().min(0).max(TOPE_DE_LA_CAMPANA) })
  .openapi("CuentaDeNovedades");
export type CuentaDeNovedades = z.infer<typeof CuentaDeNovedades>;

/** Hasta qué novedad vio: la fecha de la más nueva que se le mostró, tal como llegó. */
export const NovedadesVistas = z.object({ hasta: FechaExacta }).openapi("NovedadesVistas");
export type NovedadesVistas = z.infer<typeof NovedadesVistas>;
