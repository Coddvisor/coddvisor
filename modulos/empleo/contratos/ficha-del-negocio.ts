// La ficha del negocio (RF-TAL-54, R46): lo que ve y guarda «Mi negocio», lo que el
// aviso dice del negocio, y el cambio de nombre o de frase que lee el equipo.
import { z } from "@hono/zod-openapi";
import { SITUACIONES_DEL_IDENTIFICADOR } from "./valores.ts";

const Codigo = z.string().regex(/^[a-z][a-z_]*$/);
/** El mayor tope que admite la política (politica_ficha_entre_uno_y_techo): el que rige lo dice la base, con su campo. */
const TextoEscrito = z.string().max(10_000);

/** Lo que el negocio cuenta de sí mismo en su aviso. Lo que no llenó va en null. */
export const NegocioDelAviso = z.object({
  /** De Catalogos.giros. null también si eligió uno que no se publica («Otro»). */
  giro: z.string().nullable(),
  desdeAnio: z.number().int().nullable(),
  /** De Catalogos.tamanos. */
  tamano: z.string().nullable(),
  /** Siempre null con RUC de persona natural (RF-TAL-04). Nunca la que espera al equipo. */
  frase: z.string().nullable(),
});
export type NegocioDelAviso = z.infer<typeof NegocioDelAviso>;

/**
 * Cómo responde el negocio a quienes postulan (RF-TAL-65, R58). Con RUC de persona, o si no se sabe de quién es, solo
 * `rapido`: el porcentaje y los días van en null (RF-TAL-04). `dias` también es null si nadie recibió respuesta.
 */
export const ComoResponde = z.object({
  porcentaje: z.number().int().min(0).max(100).nullable(),
  dias: z.number().int().min(1).nullable(),
  /** Si gana «Responde rápido». */
  rapido: z.boolean(),
});
export type ComoResponde = z.infer<typeof ComoResponde>;

/** Las opciones de la ficha. `sePublica` en falso: el aviso no lo muestra, y la vista previa tampoco. */
export const GiroDelNegocio = z.object({
  codigo: z.string(),
  clave: z.string(),
  sePublica: z.boolean(),
});

export const FichaDelNegocio = z
  .object({
    /** Con qué versión se guarda: si cambió mientras tanto, no se pisa. 0 si nunca se guardó. */
    version: z.number().int().min(0),
    /** Lo que se ve hoy. */
    nombre: z.string(),
    giro: z.string().nullable(),
    desdeAnio: z.number().int().nullable(),
    tamano: z.string().nullable(),
    frase: z.string().nullable(),
    /** Si quien mira administra todo el negocio. */
    puedeCambiar: z.boolean(),
    /** Si un nombre o una frase nuevos los lee antes el equipo de Coddvisor. */
    loNuevoEspera: z.boolean(),
    /** El cambio que espera al equipo: cada dato en null si no cambia. */
    enEspera: z
      .object({
        id: z.uuid(),
        nombre: z.string().nullable(),
        frase: z.string().nullable(),
        desde: z.string(),
      })
      .nullable(),
    /** Lo último que el equipo no aprobó, hasta que se guarde otra cosa. El motivo, de Catalogos.motivosDeLaFicha. */
    noAprobado: z
      .object({ nombre: z.string().nullable(), frase: z.string().nullable(), motivo: z.string() })
      .nullable(),
    ruc: z.object({
      /**
       * El número. El de una persona natural lleva su DNI: solo lo recibe quien
       * administra todo el negocio. null si no le toca verlo, o si no se sabe
       * todavía de quién es (RF-TAL-04).
       */
      numero: z.string().nullable(),
      /** La de una empresa, si ya se leyó. */
      razonSocial: z.string().nullable(),
      /** null si todavía no se revisó: se revisa al publicar. */
      situacion: z.enum(SITUACIONES_DEL_IDENTIFICADOR).nullable(),
      /** El público no lee su nombre, y Talento no le pide una frase. */
      esDePersona: z.boolean(),
    }),
    /** Los largos que rigen hoy, en letras. */
    letrasDelNombre: z.number().int(),
    letrasDeLaFrase: z.number().int(),
    /** Desde R58: cómo responde, igual que lo lee el público en sus avisos. null si no se dice nada. */
    comoResponde: ComoResponde.nullable().optional(),
    /** Desde R58: con qué se mide, para decir por qué todavía no sale. */
    medicion: z
      .object({ minimoDePersonas: z.number().int(), diasParaResponder: z.number().int() })
      .optional(),
  })
  .openapi("FichaDelNegocio");
export type FichaDelNegocio = z.infer<typeof FichaDelNegocio>;

export const GuardarFicha = z
  .object({
    /** El número de la operación: repetirla no guarda dos veces. */
    opId: z.uuid(),
    version: z.number().int().min(0),
    nombre: TextoEscrito,
    giro: Codigo.nullable(),
    /** Cualquier entero que cabe en la base: ella dice si ese año no sirve, con su campo. */
    desdeAnio: z.number().int().min(0).max(2_147_483_647).nullable(),
    tamano: Codigo.nullable(),
    frase: TextoEscrito.nullable(),
  })
  .openapi("GuardarFicha");
export type GuardarFicha = z.infer<typeof GuardarFicha>;

export const CancelarCambioDeFicha = z
  .object({
    /** El número de la operación: repetirla no cancela dos veces. */
    opId: z.uuid(),
    /** La de la ficha que se vio: si otra persona guardó después, no se le borra lo suyo. */
    version: z.number().int().min(1),
  })
  .openapi("CancelarCambioDeFicha");
export type CancelarCambioDeFicha = z.infer<typeof CancelarCambioDeFicha>;

/** Un cambio en la cola del equipo: qué cambia, sin decir de quién ni qué escribió. */
export const CambioDeFichaEnLaCola = z.object({
  id: z.uuid(),
  cambiaNombre: z.boolean(),
  cambiaFrase: z.boolean(),
  entroEn: z.string(),
});
export type CambioDeFichaEnLaCola = z.infer<typeof CambioDeFichaEnLaCola>;

export const CambioDeFicha = z
  .object({
    id: z.uuid(),
    /** La que se lee: se devuelve al resolver. */
    version: z.number().int(),
    entroEn: z.string(),
    /** Lo que se ve hoy, y lo nuevo. Lo nuevo va en null si no cambia. */
    nombre: z.string(),
    nombreNuevo: z.string().nullable(),
    frase: z.string().nullable(),
    fraseNueva: z.string().nullable(),
    /** Su RUC y su razón social, para compararlos con el nombre. null si no se sabe que es una empresa. */
    empresa: z
      .object({
        identificadorTributario: z.string(),
        razonSocial: z.string().nullable(),
        miradaEn: z.string().nullable(),
      })
      .nullable(),
  })
  .openapi("CambioDeFicha");
export type CambioDeFicha = z.infer<typeof CambioDeFicha>;

const Version = z.number().int().min(1);
export const ResolverCambioDeFicha = z
  .discriminatedUnion("decision", [
    z.object({ decision: z.literal("aprobar"), version: Version }),
    z.object({ decision: z.literal("no_aprobar"), version: Version, motivo: Codigo }),
  ])
  .openapi("ResolverCambioDeFicha");
export type ResolverCambioDeFicha = z.infer<typeof ResolverCambioDeFicha>;

export const CambioDeFichaResuelto = z
  .object({ id: z.uuid(), situacion: z.enum(["aprobado", "no_aprobado"]) })
  .openapi("CambioDeFichaResuelto");
export type CambioDeFichaResuelto = z.infer<typeof CambioDeFichaResuelto>;
