// El Inicio del negocio (RF-TAL-58, R51): qué le falta hacer. Solo números, fechas y puestos de sus avisos; de quien
// postula, a lo más el primer nombre de la próxima entrevista (RF-TAL-10). Lo que a la persona no le toca ver no llega
// como cero: llega vacío (RF-TAL-18). Las publicaciones que le quedan se piden aparte, a su propia ruta (RF-TAL-51).
import { z } from "@hono/zod-openapi";

/** Cuántas cosas por resolver trae Inicio: las demás solo se cuentan. */
export const POR_RESOLVER_A_LA_VISTA = 5;

const DelAviso = {
  avisoId: z.uuid(),
  puesto: z.string(),
  /** El local del aviso: la pantalla lo nombra si el negocio tiene varios. */
  establecimientoId: z.uuid(),
};

/** Una cosa por resolver. Las dos primeras y la última, solo a quien publica en ese local; las otras, a quien revisa. */
export const PorResolver = z
  .discriminatedUnion("tipo", [
    /** El RUC dejó de figurar activo y habido (RF-TAL-04). */
    z.object({ tipo: z.literal("pausado"), ...DelAviso }),
    /** El equipo no lo publicó, con su motivo (RF-TAL-06). */
    z.object({ tipo: z.literal("no_publicado"), ...DelAviso, motivo: z.string().nullable() }),
    z.object({
      tipo: z.literal("esperan"),
      ...DelAviso,
      cuantas: z.number().int().min(1),
      /**
       * Hasta cuándo conviene responder: cuando la primera cumple sus días sin respuesta (RF-TAL-15) o cuando el aviso
       * termina, lo que llegue antes. null si la primera ya los cumplió: todavía se le puede responder.
       */
      hasta: z.string().nullable(),
      /** Los días que tenía la primera para recibir respuesta (RF-TAL-15), como eran cuando postuló. */
      dias: z.number().int().min(1),
      /** El huso del local, para escribir ese día (EX-19). */
      zonaHoraria: z.string(),
    }),
    /** En cuántas conversaciones el último mensaje es de la persona (RF-TAL-39). */
    z.object({ tipo: z.literal("escribieron"), ...DelAviso, cuantas: z.number().int().min(1) }),
    /** Los días de calendario que le quedan, a la hora de su local: 0 vence hoy (RF-TAL-51). */
    z.object({
      tipo: z.literal("por_vencer"),
      ...DelAviso,
      diasParaVencer: z.number().int().min(0),
      venceEn: z.string(),
      zonaHoraria: z.string(),
    }),
  ])
  .openapi("PorResolver");
export type PorResolver = z.infer<typeof PorResolver>;

export const InicioDelNegocio = z
  .object({
    /** El huso del negocio (el de su primer local), para el saludo y la fecha de hoy. null si no tiene locales. */
    zonaHoraria: z.string().nullable(),
    /** Los avisos de los locales donde publica o revisa; null si no hace ninguna de las dos en ninguno. */
    avisos: z
      .object({
        /** Si hay alguno, de cualquier situación: sin ninguno, Inicio enseña a publicar el primero. */
        hay: z.boolean(),
        /** El número del filtro «Abiertos» de Mis avisos (RF-TAL-51). */
        abiertos: z.number().int().min(0),
      })
      .nullable(),
    /** null si no revisa postulantes en ningún local. */
    revisa: z
      .object({
        /** Cuántas personas esperan su primera respuesta: la suma de Mis avisos (RF-TAL-39). */
        esperan: z.number().int().min(0),
        /** Cuántas personas muestran en total sus listas de postulantes. */
        postularon: z.number().int().min(0),
        /** A qué aviso lleva «Revisar postulantes» (RF-TAL-49); null si ninguno se publicó. */
        avisoQueLleva: z.uuid().nullable(),
        entrevistas: z.object({
          /** En cuántos días se cuentan. */
          dias: z.number().int().min(1),
          cuantas: z.number().int().min(0),
          proxima: z
            .object({
              iniciaEn: z.string(),
              zonaHoraria: z.string(),
              /** null si el negocio no abrió esa postulación, o es de quien mira (RF-TAL-10). */
              primerNombre: z.string().nullable(),
            })
            .nullable(),
        }),
      })
      .nullable(),
    porResolver: z.object({
      /** Las primeras, en su orden (RF-TAL-58). */
      filas: z.array(PorResolver).max(POR_RESOLVER_A_LA_VISTA),
      /** Cuántas hay, con las que no se muestran. */
      total: z.number().int().min(0),
    }),
  })
  .openapi("InicioDelNegocio");
export type InicioDelNegocio = z.infer<typeof InicioDelNegocio>;
