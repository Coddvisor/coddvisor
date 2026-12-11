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
  historial: readonly Vigencia<T>[],
  fecha: FechaLocal,
): T | undefined {
  let vigente: Vigencia<T> | undefined;
  for (const v of historial) {
    if (v.desde <= fecha && (vigente === undefined || v.desde > vigente.desde)) vigente = v;
  }
  return vigente?.valor;
}

/** El día de la semana ISO de una fecha: 1 es lunes y 7, domingo. */
export function diaIso(fecha: FechaLocal): number {
  const dia = new Date(enUtc(fecha)).getUTCDay();
  return dia === 0 ? DIAS_POR_SEMANA : dia;
}

/** Los siete días de la semana a la que pertenece una fecha, desde el día de inicio del país. */
export function diasDeLaSemana(fecha: FechaLocal, diaDeInicio: number): FechaLocal[] {
  const atras = (diaIso(fecha) - diaDeInicio + DIAS_POR_SEMANA) % DIAS_POR_SEMANA;
  const inicio = enUtc(fecha) - atras * MS_POR_DIA;
  return Array.from({ length: DIAS_POR_SEMANA }, (_, i) =>
    new Date(inicio + i * MS_POR_DIA).toISOString().slice(0, 10),
  );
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
export function umbralDeLaSemana(diasDeAtencion: number, diasDeReserva: number): number {
  return Math.max(1, diasDeAtencion - diasDeReserva);
}

/**
 * Cómo va la semana de una sede. hoy es null para una semana que ya terminó.
 */
export function evaluarSemana(
  semana: readonly DiaDeLaSemana[],
  reglas: ReglasDeLaSemana,
  hoy: FechaLocal | null,
): ResultadoDeLaSemana {
  const dias = semana.map((d) => estadoDelDia(d, hoy));
  const deAtencion = semana.filter((d) => motivoNeutro(d) === null);
  const completos = semana.filter((d) => d.situacion === "completa").length;
  const diasDeAtencion = deAtencion.length;
  const umbral = umbralDeLaSemana(diasDeAtencion, reglas.diasDeReserva);
  const evaluable = diasDeAtencion >= reglas.diasMinimosParaEvaluar;
  const base = { completos, diasDeAtencion, umbral, evaluable, dias };
  if (!evaluable) return { ...base, situacion: "no_se_evalua" };
  if (completos >= umbral) return { ...base, situacion: "cumplida" };
  const ultimo = semana.at(-1)?.fecha;
  if (hoy === null || ultimo === undefined || hoy > ultimo) {
    return { ...base, situacion: "no_cumplida" };
  }
  const posibles = deAtencion.filter((d) => d.situacion !== "completa" && d.fecha >= hoy).length;
  return { ...base, situacion: completos + posibles < umbral ? "ya_no_se_cumple" : "en_curso" };
}

/** «9 de 12»: los días completos y los de atención de todas las sedes. */
export function proporcionDelNegocio(semanas: readonly ResultadoDeLaSemana[]): {
  readonly completos: number;
  readonly diasDeAtencion: number;
} {
  return {
    completos: semanas.reduce((n, s) => n + s.completos, 0),
    diasDeAtencion: semanas.reduce((n, s) => n + s.diasDeAtencion, 0),
  };
}

/** El total de semanas cumplidas, que solo crece. */
export function totalDeSemanasCumplidas(
  anterior: number,
  semana: ResultadoDeLaSemana,
  yaContada: boolean,
): number {
  return semana.situacion === "cumplida" && !yaContada ? anterior + 1 : anterior;
}

const DIAS_POR_SEMANA = 7;
const MS_POR_DIA = 86_400_000;

function enUtc(fecha: FechaLocal): number {
  const [a, m, d] = fecha.split("-").map(Number);
  if (a === undefined || m === undefined || d === undefined) {
    throw new Error(`Fecha local mal escrita: ${fecha}`);
  }
  return Date.UTC(a, m - 1, d);
}

/** Por qué un día no cuenta ni resta; null si es un día de atención. */
function motivoNeutro(d: DiaDeLaSemana): MotivoNeutro | null {
  if (d.antesDelAlta) return "antes_del_alta";
  if (!d.atiende) return "no_atiende";
  if (d.feriado) return "feriado";
  if (d.cerrado) return "cerrado";
  return null;
}

/** Cómo se ve un día en el calendario. Un día completo gana sobre uno neutro. */
function estadoDelDia(d: DiaDeLaSemana, hoy: FechaLocal | null): EstadoDelDia {
  const fecha = d.fecha;
  if (d.situacion === "completa") return { estado: "completo", fecha };
  const motivo = motivoNeutro(d);
  if (motivo !== null) return { estado: "neutro", fecha, motivo };
  if (hoy !== null && fecha > hoy) return { estado: "por_venir", fecha };
  if (hoy === fecha || d.situacion === "pendiente") return { estado: "pendiente", fecha };
  return { estado: "sin_registro", fecha };
}
