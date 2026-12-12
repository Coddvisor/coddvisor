// La meta de constancia del dueño (RF-CST-05). Regla pura: cuenta los días
// completos de todas las sedes frente a sus días de atención, con días de
// reserva. Reutiliza el día de la semana de la primera parte.
import type { FechaLocal } from "./calendario.ts";
import { type DiaDeLaSemana, motivoNeutro, umbralDeLaSemana } from "./semana.ts";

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
  sedes: readonly (readonly DiaDeLaSemana[])[],
  diasDeReserva: number | null,
  hoy: FechaLocal,
): MetaDelMes | null {
  if (diasDeReserva === null) return null;
  const dias = sedes.flat();
  const deAtencion = dias.filter((d) => motivoNeutro(d) === null);
  const completos = dias.filter((d) => d.situacion === "completa").length;
  const faltas = deAtencion.filter((d) => d.fecha < hoy && d.situacion !== "completa").length;
  // Un día que no se atiende y se completó (un domingo de campaña) compensa una falta.
  const extras = dias.filter((d) => motivoNeutro(d) !== null && d.situacion === "completa").length;
  const usadas = Math.max(0, faltas - extras);
  const reservaRestante = Math.max(0, diasDeReserva - usadas);
  const diasDeAtencion = deAtencion.length;
  const base = { diasDeReserva, diasDeAtencion, completos, faltas, reservaRestante };
  if (usadas > diasDeReserva) return { ...base, situacion: "sin_reserva" };
  const cumplida = completos >= umbralDeLaSemana(diasDeAtencion, diasDeReserva);
  return { ...base, situacion: cumplida ? "cumplida" : "en_curso" };
}
