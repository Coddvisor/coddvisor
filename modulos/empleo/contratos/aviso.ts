// Los contratos del aviso (RF-TAL-03 a 07): lo que entra al guardarlo, lo que
// ve el negocio, lo que ve cualquiera sin entrar y lo que lee el equipo.
// El sueldo viaja como texto exacto («1300.50»), nunca como número.
import { z } from "@hono/zod-openapi";
import { Escribanos } from "./escribanos.ts";
import { ComoResponde, GiroDelNegocio, NegocioDelAviso } from "./ficha-del-negocio.ts";
import { TerminosQueRigen } from "./terminos.ts";
import { horasCabenEnLosDias, LIMITES_DE_OPCION } from "./valores.ts";

/** Un monto exacto escrito con punto, hasta 4 decimales. La base revisa los de su moneda. */
export const Monto = z.string().regex(/^\d{1,12}(\.\d{1,4})?$/);

/** Una opción como la escribe el negocio. En un borrador puede faltar algo; publicar lo exige todo. */
export const OpcionParaGuardar = z
  .object({
    sueldo: Monto.nullable(),
    unidad: z
      .string()
      .regex(/^[a-z_]+$/)
      .nullable(),
    horasPorSemana: z
      .number()
      .int()
      .min(LIMITES_DE_OPCION.horasPorSemana.desde)
      .max(LIMITES_DE_OPCION.horasPorSemana.hasta)
      .nullable(),
    /**
     * Desde el 8-dic-2026 (RF-TAL-03): cuántos días por semana se trabaja.
     * Con las horas da el promedio del día, que decide si el total del mes
     * no puede bajar del mínimo. Opcional para quien guarda como antes;
     * publicar lo exige.
     */
    diasPorSemana: z
      .number()
      .int()
      .min(LIMITES_DE_OPCION.diasPorSemana.desde)
      .max(LIMITES_DE_OPCION.diasPorSemana.hasta)
      .nullable()
      .optional(),
    personas: z
      .number()
      .int()
      .min(LIMITES_DE_OPCION.personas.desde)
      .max(LIMITES_DE_OPCION.personas.hasta)
      .nullable(),
  })
  .refine((o) => horasCabenEnLosDias(o.horasPorSemana, o.diasPorSemana), {
    path: ["horasPorSemana"],
  });
export type OpcionParaGuardar = z.infer<typeof OpcionParaGuardar>;

export const DatosDelAviso = z.object({
  /** El número de la operación: repetirla no guarda dos veces. */
  opId: z.uuid(),
  establecimientoId: z.uuid(),
  oficio: z.string().regex(/^[a-z_]+$/),
  puesto: z.string().trim().min(1).max(120),
  tareas: z.string().trim().max(2000),
  pideExperiencia: z.boolean(),
  opciones: z.array(OpcionParaGuardar).min(1).max(20),
});
export type DatosDelAviso = z.infer<typeof DatosDelAviso>;

/** Cambiar un aviso: con la versión que se vio, para no pisar lo que otra persona guardó antes. */
export const CambioDelAviso = DatosDelAviso.extend({ version: z.number().int().min(1) }).openapi(
  "CambioDelAviso",
);
export type CambioDelAviso = z.infer<typeof CambioDelAviso>;

/** Crear un aviso: su id lo crea quien lo origina, para que repetir el pedido dé el mismo. */
export const AvisoNuevo = DatosDelAviso.extend({ id: z.uuid() }).openapi("AvisoNuevo");
export type AvisoNuevo = z.infer<typeof AvisoNuevo>;

export const Operacion = z.object({ opId: z.uuid() }).openapi("Operacion");
export type Operacion = z.infer<typeof Operacion>;

export const SituacionDelAviso = z.enum([
  "borrador",
  "en_revision",
  "publicado",
  "pausado",
  "rechazado",
  "cerrado",
]);
export type SituacionDelAviso = z.infer<typeof SituacionDelAviso>;

export const Opcion = z.object({
  orden: z.number().int(),
  sueldo: z.string().nullable(),
  moneda: z.string(),
  unidad: z.string().nullable(),
  horasPorSemana: z.number().int().nullable(),
  /** Desde el 8-dic-2026. Vacío en un borrador y en lo guardado antes. */
  diasPorSemana: z.number().int().nullable(),
  personas: z.number().int().nullable(),
});
export type Opcion = z.infer<typeof Opcion>;

/** Lo que el negocio ve de su aviso. */
export const Aviso = z
  .object({
    id: z.uuid(),
    establecimientoId: z.uuid(),
    oficio: z.string(),
    puesto: z.string(),
    tareas: z.string(),
    pideExperiencia: z.boolean(),
    situacion: SituacionDelAviso,
    /** La versión de la fila: se devuelve al cambiarlo. */
    version: z.number().int(),
    motivoDelEquipo: z.string().nullable(),
    publicadoEn: z.string().nullable(),
    venceEn: z.string().nullable(),
    opciones: z.array(Opcion),
    /** Lo que va tras /aviso/ al compartirlo. Vacío hasta que se publica (RF-TAL-31). */
    direccion: z.string().nullable(),
  })
  .openapi("Aviso");
export type Aviso = z.infer<typeof Aviso>;

/** Los filtros de Mis avisos (RF-TAL-51). «Por vencer» sale también en «Abiertos». */
export const GrupoDeAvisos = z.enum(["abiertos", "por_vencer", "cerrados", "todos"]);
export type GrupoDeAvisos = z.infer<typeof GrupoDeAvisos>;

/** Un aviso en Mis avisos: con lo que espera al negocio (RF-TAL-39) y cuánto le queda (RF-TAL-51). */
export const AvisoEnMisAvisos = Aviso.extend({
  /**
   * Cuántas postulaciones esperan su primera respuesta. null si la cuenta no
   * revisa postulantes en ese local (RF-TAL-18): no es cero, es que no lo ve.
   */
  esperanRespuesta: z.number().int().min(0).nullable(),
  /** En cuántas conversaciones el último mensaje es de la persona, o null como el anterior. */
  leEscribieron: z.number().int().min(0).nullable(),
  /** Cuántas personas muestra su lista de quienes postulan, o null como los anteriores. */
  postularon: z.number().int().min(0).nullable(),
  /** Estuvo a la vista, o pausado, y su fecha ya pasó. */
  vencido: z.boolean(),
  /** Los días de calendario que le quedan, a la hora de su local: 0 vence hoy. null si no está a la vista. */
  diasParaVencer: z.number().int().min(0).nullable(),
  /** Le quedan los días de «Por vencer» o menos (RF-TAL-51). */
  porVencer: z.boolean(),
  /** La zona de su local: con ella se escribe el día en que vence (EX-19). */
  zonaHoraria: z.string(),
}).openapi("AvisoEnMisAvisos");
export type AvisoEnMisAvisos = z.infer<typeof AvisoEnMisAvisos>;

/** Cuántos avisos tiene cada filtro, contados todos y no solo los de la página. */
export const CuentasDeAvisos = z
  .object({
    abiertos: z.number().int().min(0),
    porVencer: z.number().int().min(0),
    cerrados: z.number().int().min(0),
    todos: z.number().int().min(0),
  })
  .openapi("CuentasDeAvisos");
export type CuentasDeAvisos = z.infer<typeof CuentasDeAvisos>;

export const MisAvisos = z
  .object({
    avisos: z.array(AvisoEnMisAvisos),
    /** El filtro que muestra: el pedido o, sin pedirlo, los abiertos si hay alguno y si no todos. */
    grupo: GrupoDeAvisos,
    /** Solo en la primera página; en las demás, null: los números no cambian al pedir más. */
    cuentas: CuentasDeAvisos.nullable(),
    /** El cursor de la página siguiente, o null en la última (RF-TAL-40). */
    siguiente: z.string().nullable(),
  })
  .openapi("MisAvisos");
export type MisAvisos = z.infer<typeof MisAvisos>;

export const AvisoGuardado = z
  .object({ id: z.uuid(), version: z.number().int() })
  .openapi("AvisoGuardado");
export type AvisoGuardado = z.infer<typeof AvisoGuardado>;
/**
 * Publicar, desde la situación en que la persona vio el aviso (RF-TAL-04). Si
 * ya cambió, no se hace nada y se responde cómo está: un segundo «Publicar otra
 * vez» no renueva el aviso. Sin `desde`, cuenta la situación que el servidor lee
 * al recibir el pedido.
 */
export const PedidoDePublicar = Operacion.extend({ desde: SituacionDelAviso.optional() }).openapi(
  "PedidoDePublicar",
);
export type PedidoDePublicar = z.infer<typeof PedidoDePublicar>;

export const ResultadoDePublicar = z
  .object({ id: z.uuid(), situacion: SituacionDelAviso })
  .openapi("ResultadoDePublicar");
export type ResultadoDePublicar = z.infer<typeof ResultadoDePublicar>;

/**
 * Por qué se cierra (RF-TAL-23): terminó, y quien esperaba recibe el cierre, o
 * se cierra para corregirlo, y nadie recibe nada mientras dure el plazo.
 */
export const MotivoDeCierre = z.enum(["termino", "corregir"]);
export type MotivoDeCierre = z.infer<typeof MotivoDeCierre>;

/** Cerrar desde lo que vio la persona: si ya no está así, no se toca nada. */
export const PedidoDeCerrar = Operacion.extend({
  motivo: MotivoDeCierre,
  desde: SituacionDelAviso,
}).openapi("PedidoDeCerrar");
export type PedidoDeCerrar = z.infer<typeof PedidoDeCerrar>;

export const ResultadoDeCerrar = z
  .object({
    id: z.uuid(),
    /** Cómo quedó el aviso, o cómo estaba si ya no estaba como se vio. */
    situacion: SituacionDelAviso,
    /** A cuántas personas que esperaban respuesta les llegó el cierre. */
    avisadas: z.number().int(),
    /** Verdadero si este pedido no cambió nada. */
    yaEstaba: z.boolean(),
  })
  .openapi("ResultadoDeCerrar");
export type ResultadoDeCerrar = z.infer<typeof ResultadoDeCerrar>;

/** Lo que se muestra antes de cerrar: a cuántas personas les llegaría el cierre ahora. */
export const VistaDelCierre = z
  .object({
    situacion: SituacionDelAviso,
    avisadas: z.number().int(),
    /** Hasta cuándo se podría corregir. Vacío si el aviso no se muestra ni está pausado, o si ya venció: no hay plazo que dar. */
    corregirHasta: z.string().nullable(),
  })
  .openapi("VistaDelCierre");
export type VistaDelCierre = z.infer<typeof VistaDelCierre>;

/** Una opción pública: con su sueldo a la vista. */
export const OpcionPublica = z.object({
  sueldo: z.string(),
  moneda: z.string(),
  unidad: z.string(),
  horasPorSemana: z.number().int(),
  /** Desde el 8-dic-2026. Vacío solo en lo publicado antes. */
  diasPorSemana: z.number().int().nullable(),
  personas: z.number().int(),
});

/** Una fila de la lista pública: sin la dirección y sin el negocio (RF-TAL-07). */
export const AvisoPublico = z
  .object({
    id: z.uuid(),
    puesto: z.string(),
    oficio: z.string(),
    distrito: z.string(),
    publicadoEn: z.string(),
    opciones: z.array(OpcionPublica),
    /** Lo que va tras /aviso/ al compartirlo (RF-TAL-31). */
    direccion: z.string(),
  })
  .openapi("AvisoPublico");
export type AvisoPublico = z.infer<typeof AvisoPublico>;

export const ListaPublica = z
  .object({
    avisos: z.array(AvisoPublico),
    /** El cursor de la página siguiente, o null si no hay más. */
    siguiente: z.string().nullable(),
  })
  .openapi("ListaPublica");
export type ListaPublica = z.infer<typeof ListaPublica>;

/** Una opción de la ficha: con su id, para postular a ella (R3). */
export const OpcionDeLaFicha = OpcionPublica.extend({ id: z.uuid() });

/**
 * La ficha pública: el nombre del negocio y su razón social (nunca los de un RUC 10) y la
 * insignia, nunca el RUC. Desde R3 trae además el id de cada opción y el
 * número de la versión que se muestra: postular los pide.
 */
export const FichaPublica = AvisoPublico.extend({
  opciones: z.array(OpcionDeLaFicha),
  numeroDeVersion: z.number().int(),
  tareas: z.string(),
  pideExperiencia: z.boolean(),
  venceEn: z.string(),
  nombrePublico: z.string().nullable(),
  /** Desde R29: la razón social de una empresa en la SUNAT. null si no se leyó todavía, y siempre en una persona natural. */
  razonSocial: z.string().nullable().optional(),
  rucActivoYHabido: z.boolean(),
  /** Desde R46: lo que el negocio cuenta de sí mismo (RF-TAL-54). null si no llenó nada. */
  negocio: NegocioDelAviso.nullable().optional(),
  /** Desde R58: cómo responde el negocio (RF-TAL-65). null si no hay nada que decir. */
  comoResponde: ComoResponde.nullable().optional(),
}).openapi("FichaPublica");
export type FichaPublica = z.infer<typeof FichaPublica>;

const DeCatalogo = z.object({ codigo: z.string(), clave: z.string() });
/** Un motivo de «Esta vez no»: requiereDelAviso dice qué debe pedir el aviso para usarlo. */
const MotivoDeRespuesta = DeCatalogo.extend({ requiereDelAviso: z.string().nullable() });
export const Catalogos = z
  .object({
    unidades: z.array(DeCatalogo),
    oficios: z.array(DeCatalogo),
    motivosDelEquipo: z.array(DeCatalogo),
    /** Desde R3: los motivos para responder y el consentimiento que se pide hoy al postular. */
    motivosDeRespuesta: z.array(MotivoDeRespuesta),
    consentimiento: z.object({ numero: z.number().int(), clave: z.string() }).nullable(),
    /** Desde R5: los motivos para reportar un aviso (RF-TAL-17), en su orden. */
    motivosDeReporte: z.array(DeCatalogo),
    /** Desde R39: lo que hace falta para escribirle a Coddvisor (RF-TAL-47). Un servidor de antes no lo trae. */
    escribanos: Escribanos.optional(),
    /** Desde R46: las opciones de la ficha del negocio, y por qué el equipo no aprueba un nombre o una frase (RF-TAL-54). */
    giros: z.array(GiroDelNegocio).optional(),
    tamanos: z.array(DeCatalogo).optional(),
    motivosDeLaFicha: z.array(DeCatalogo).optional(),
    /** Desde R21: la versión de los términos que rige en cada parte y país (RF-TAL-34). Vacía mientras no haya textos. */
    terminos: z.array(TerminosQueRigen),
  })
  .openapi("Catalogos");
export type Catalogos = z.infer<typeof Catalogos>;
