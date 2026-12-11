// La semana del negocio (RF-CST-03). Reglas puras: sin reloj, sin red, sin
// base. Se cuentan semanas que perdonan, nunca días seguidos.
import type { FechaLocal, SituacionDelDia } from "./dia.ts";

/** Un valor de una regla desde una fecha. */
export interface Vigencia<T> {
  readonly desde: FechaLocal;
  readonly valor: T;
}

/** El valor que regía en una fecha: el de la vigencia más reciente que ya empezó. */
export function valorVigente<T>(
  _historial: readonly Vigencia<T>[],
  _fecha: FechaLocal,
): T | undefined {
  throw new Error("Sin hacer: T5");
}

/** El día de la semana ISO de una fecha: 1 es lunes y 7, domingo. */
export function diaIso(_fecha: FechaLocal): number {
  throw new Error("Sin hacer: T5");
}

/** Los siete días de la semana a la que pertenece una fecha, desde el día de inicio del país. */
export function diasDeLaSemana(_fecha: FechaLocal, _diaDeInicio: number): FechaLocal[] {
  throw new Error("Sin hacer: T5");
}

/** Un día de la semana de una sede, con lo que dicen sus reglas y su jornada. */
export interface DiaDeLaSemana {
  readonly fecha: FechaLocal;
  /** La sede atiende ese día de la semana, según la regla vigente ese día. */
  readonly atiende: boolean;
  /** Feriado del país o de la región de la sede. */
  readonly feriado: boolean;
  /** El dueño lo declaró cerrado. */
  readonly cerrado: boolean;
  /** Es anterior al alta de la sede. */
  readonly antesDelAlta: boolean;
  readonly situacion: SituacionDelDia;
}

/** Los valores de la semana: la reserva la cambia el dueño; el mínimo, Coddvisor. */
export interface ReglasDeLaSemana {
  readonly diasDeReserva: number;
  readonly diasMinimosParaEvaluar: number;
}

export type MotivoNeutro = "no_atiende" | "feriado" | "cerrado" | "antes_del_alta";

export type EstadoDelDia =
  | { readonly estado: "completo"; readonly fecha: FechaLocal }
  | { readonly estado: "neutro"; readonly fecha: FechaLocal; readonly motivo: MotivoNeutro }
  | { readonly estado: "pendiente"; readonly fecha: FechaLocal }
  | { readonly estado: "por_venir"; readonly fecha: FechaLocal }
  | { readonly estado: "sin_registro"; readonly fecha: FechaLocal };

export type SituacionDeLaSemana =
  | "cumplida"
  | "en_curso"
  | "ya_no_se_cumple"
  | "no_cumplida"
  | "no_se_evalua";

export interface ResultadoDeLaSemana {
  readonly completos: number;
  readonly diasDeAtencion: number;
  readonly umbral: number;
  readonly evaluable: boolean;
  readonly situacion: SituacionDeLaSemana;
  readonly dias: readonly EstadoDelDia[];
}

/** Los días completos que pide la semana: los que atiende menos la reserva, nunca menos de 1. */
export function umbralDeLaSemana(_diasDeAtencion: number, _diasDeReserva: number): number {
  throw new Error("Sin hacer: T5");
}

/**
 * Cómo va la semana de una sede. hoy es null para una semana que ya terminó.
 */
export function evaluarSemana(
  _dias: readonly DiaDeLaSemana[],
  _reglas: ReglasDeLaSemana,
  _hoy: FechaLocal | null,
): ResultadoDeLaSemana {
  throw new Error("Sin hacer: T5");
}

/** «9 de 12»: los días completos y los de atención de todas las sedes. */
export function proporcionDelNegocio(_semanas: readonly ResultadoDeLaSemana[]): {
  readonly completos: number;
  readonly diasDeAtencion: number;
} {
  throw new Error("Sin hacer: T5");
}

/** El total de semanas cumplidas, que solo crece. */
export function totalDeSemanasCumplidas(
  _anterior: number,
  _semana: ResultadoDeLaSemana,
  _yaContada: boolean,
): number {
  throw new Error("Sin hacer: T5");
}
