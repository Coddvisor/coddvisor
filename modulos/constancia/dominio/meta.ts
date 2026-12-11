// La meta de constancia del dueño (RF-CST-05). Regla pura: cuenta los días
// completos de todas las sedes frente a sus días de atención, con días de
// reserva. Reutiliza el día de la semana de la primera parte.
import type { FechaLocal } from "./calendario.ts";
import type { DiaDeLaSemana } from "./semana.ts";

export type SituacionDeLaMeta = "en_curso" | "cumplida" | "sin_reserva";

export interface MetaDelMes {
  readonly diasDeReserva: number;
  readonly diasDeAtencion: number;
  readonly completos: number;
  /** Días de atención que ya pasaron sin completarse; hoy no cuenta. */
  readonly faltas: number;
  readonly reservaRestante: number;
  readonly situacion: SituacionDeLaMeta;
}

/**
 * Cómo va la meta del mes, con los días del mes de cada sede. null si el dueño
 * no tiene meta: la tarjeta no aparece.
 */
export function evaluarMetaDelMes(
  _sedes: readonly (readonly DiaDeLaSemana[])[],
  _diasDeReserva: number | null,
  _hoy: FechaLocal,
): MetaDelMes | null {
  throw new Error("Sin hacer: T4");
}
