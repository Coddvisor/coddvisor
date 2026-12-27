// Los contratos de la entrevista (RF-TAL-14) y del celular que libera
// (RF-TAL-11): el negocio la propone desde Me interesa, en el local del aviso
// o por llamada, la persona la acepta o la cancela, y el negocio la cancela.
// Aceptada, el negocio puede pedir el celular (hasta las horas de la política
// después de la entrevista) y, si es en el local, la persona ve la dirección exacta.
import { z } from "@hono/zod-openapi";
import { HORA_DE_ENTREVISTA, MODALIDADES_DE_ENTREVISTA } from "./valores.ts";

const Fecha = z.string();

/**
 * realizada: la persona la aceptó y su hora ya pasó. Ya no se acepta ni se
 * cancela, y no impide proponer la siguiente.
 */
export const SituacionDeEntrevista = z.enum([
  "propuesta",
  "aceptada",
  "realizada",
  "cancelada",
  "olvidada",
]);
export type SituacionDeEntrevista = z.infer<typeof SituacionDeEntrevista>;

/** Una de las modalidades de valores.ts. */
export const ModalidadDeEntrevista = z.enum(MODALIDADES_DE_ENTREVISTA);
export type ModalidadDeEntrevista = z.infer<typeof ModalidadDeEntrevista>;

/** El negocio propone una entrevista: la modalidad, el día y la hora en el huso del local del aviso. */
export const ProponerEntrevista = z
  .object({
    /** El número de la operación: repetirla no propone dos veces. */
    opId: z.uuid(),
    /** AAAA-MM-DD. */
    fecha: z.iso.date(),
    /** HH:MM, en el huso del local. */
    hora: z.string().regex(HORA_DE_ENTREVISTA),
    modalidad: ModalidadDeEntrevista,
  })
  .openapi("ProponerEntrevista");
export type ProponerEntrevista = z.infer<typeof ProponerEntrevista>;

export const EntrevistaPropuesta = z.object({ id: z.uuid() }).openapi("EntrevistaPropuesta");
export type EntrevistaPropuesta = z.infer<typeof EntrevistaPropuesta>;

/** Aceptar o cancelar una entrevista, con la versión que se vio. */
export const CambioDeEntrevista = z
  .object({ opId: z.uuid(), version: z.number().int().min(1) })
  .openapi("CambioDeEntrevista");
export type CambioDeEntrevista = z.infer<typeof CambioDeEntrevista>;

export const EntrevistaCambiada = z
  .object({ id: z.uuid(), situacion: SituacionDeEntrevista })
  .openapi("EntrevistaCambiada");
export type EntrevistaCambiada = z.infer<typeof EntrevistaCambiada>;

/** La última entrevista de una postulación, como la ve la persona. */
export const MiEntrevista = z
  .object({
    id: z.uuid(),
    situacion: SituacionDeEntrevista,
    /** La versión que se vio: se devuelve al aceptar o cancelar. */
    version: z.number().int(),
    /** La ve antes de aceptar. */
    modalidad: ModalidadDeEntrevista,
    iniciaEn: Fecha,
    /** El huso del local, para mostrar el día y la hora de allá. */
    zonaHoraria: z.string(),
    distrito: z.string().nullable(),
    /** El nombre del local. */
    local: z.string().nullable(),
    /** La dirección exacta, solo con la entrevista aceptada y en el local (RF-TAL-11). */
    direccion: z.string().nullable(),
    /**
     * Desde el 12-dic-2026 (RF-TAL-14): una primera entrevista en el local cuyo
     * local de hoy ya no la permite (la dirección cambió o ya no está
     * verificada). No se acepta y la dirección no se entrega.
     */
    direccionPorRevisar: z.boolean(),
    /**
     * Una propuesta cuya hora ya pasó, según el reloj de la base: ya no se
     * acepta. Solo puede ser verdadero en una propuesta.
     */
    yaPaso: z.boolean(),
    /**
     * Una propuesta cuyo proceso está detenido (RF-TAL-09, RF-TAL-23): no se
     * acepta, y no dice por qué. Solo puede ser verdadero en una propuesta.
     */
    procesoDetenido: z.boolean(),
    /** coddvisor desde R5: el equipo retiró el aviso (RF-TAL-17). */
    canceladaPor: z.enum(["persona", "negocio", "coddvisor"]).nullable(),
    propuestaEn: Fecha,
    aceptadaEn: Fecha.nullable(),
    canceladaEn: Fecha.nullable(),
    /**
     * Cuántas horas después de la entrevista ve el negocio su celular: la
     * política vigente al aceptar, o la de hoy si todavía no aceptó. null sin política.
     */
    horasCelularDespues: z.number().int().min(1).nullable(),
  })
  .openapi("MiEntrevista");
export type MiEntrevista = z.infer<typeof MiEntrevista>;

/** La entrevista vigente de una postulación, como la ve el negocio: sin datos personales. */
export const EntrevistaDelNegocio = z
  .object({
    id: z.uuid(),
    situacion: SituacionDeEntrevista,
    modalidad: ModalidadDeEntrevista,
    iniciaEn: Fecha,
    zonaHoraria: z.string(),
    version: z.number().int(),
    propuestaEn: Fecha,
    aceptadaEn: Fecha.nullable(),
    /**
     * Desde el 12-dic-2026 (RF-TAL-14): una primera entrevista en el local cuyo
     * local de hoy ya no la permite. La persona no la acepta ni recibe la dirección.
     */
    direccionPorRevisar: z.boolean(),
  })
  .openapi("EntrevistaDelNegocio");
export type EntrevistaDelNegocio = z.infer<typeof EntrevistaDelNegocio>;

/**
 * El celular que envió la persona: solo con una entrevista aceptada y vigente,
 * hasta las horas de la política después de su hora. Cada entrega queda
 * anotada y la persona la ve.
 */
export const Contacto = z
  .object({
    celular: z.string().nullable(),
    /** Hasta cuándo se puede ver. Al llegar, la pantalla deja de mostrarlo. */
    visibleHasta: Fecha,
    /** La hora del servidor al entregarlo: con ella se cuenta lo que falta, sin creerle al reloj del equipo. */
    vistoEn: Fecha,
  })
  .openapi("Contacto");
export type Contacto = z.infer<typeof Contacto>;
