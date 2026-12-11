// El aviso suave (RF-CST-06). Un planificador puro: dice qué avisos deben
// existir en este teléfono. La app los reconcilia con los programados por su
// identificador, así suenan sin conexión y se cancelan al sincronizar. Los
// instantes se calculan con el desfase de la sede, nunca con la zona del
// teléfono. Nada de lo que suena sube al servidor.
import type { FechaLocal } from "./calendario.ts";
import type { ResultadoDeLaSemana } from "./semana.ts";

export type TipoDeAviso = "cierre" | "semana" | "primeros_pasos";

export interface SedeParaAvisos {
  readonly sedeId: string;
  readonly nombreDelNegocio: string;
  readonly nombreDeLaSede: string;
  readonly llevaCaja: boolean;
  /** La hora de cierre en minutos desde la medianoche de la jornada: la elegida o la aprendida. */
  readonly minutoDeCierre: number | null;
  readonly desfaseMinutos: number;
}

export interface TurnoParaAvisos {
  readonly turnoId: string;
  readonly sedeId: string;
  readonly fechaJornada: FechaLocal;
  /** El aviso de cierre le llega a quien abrió la caja. */
  readonly abiertoEnEsteTelefono: boolean;
  readonly cerrado: boolean;
}

export interface SemanaParaAvisos {
  readonly sedeId: string;
  readonly semana: ResultadoDeLaSemana;
}

export interface PasosParaAvisos {
  readonly negocioId: string;
  readonly nombreDelNegocio: string;
  readonly desfaseMinutos: number;
  /** El día en que se reconoció el último paso. */
  readonly ultimoAvance: FechaLocal;
  /** La clave de texto del paso siguiente; null si la lista terminó o no se ve. */
  readonly pasoSiguiente: string | null;
}

export interface EstadoParaAvisos {
  readonly ahora: number;
  /** Cuándo termina la semana en curso del país, en la hora de la sede. */
  readonly finDeLaSemana: number;
  readonly sedes: readonly SedeParaAvisos[];
  readonly turnos: readonly TurnoParaAvisos[];
  readonly semanas: readonly SemanaParaAvisos[];
  readonly pasos: readonly PasosParaAvisos[];
  /** Los tipos que apagó la persona o el dueño. */
  readonly apagados: ReadonlySet<TipoDeAviso>;
  /** Los avisos de la semana y de primeros pasos que ya sonaron esta semana en este teléfono. */
  readonly sonadosEstaSemana: number;
}

/** Los valores que cambia Coddvisor, no la tienda. */
export interface ReglasDeAvisos {
  readonly minutosDeMargen: number;
  readonly topeDeCierrePorDia: number;
  readonly topeSemanalCompartido: number;
  readonly diasSinAvanzar: number;
  /** Para cuántos días se programa el aviso de una caja que sigue abierta. */
  readonly diasProgramados: number;
  /** A qué hora suenan los avisos de la semana y de primeros pasos. */
  readonly minutoDeLosAvisosDelDia: number;
  /** Cuántos avisos puede tener programados la app a la vez. */
  readonly limiteTecnico: number;
}

export interface AvisoPlaneado {
  /** Fijo: el mismo aviso tiene siempre el mismo identificador. */
  readonly id: string;
  readonly tipo: TipoDeAviso;
  readonly instante: number;
  readonly claveDeTexto: string;
  readonly negocio: string;
  readonly sede: string | null;
  readonly paso: string | null;
}

/** Los avisos que deben existir en este teléfono, ordenados por instante. */
export function planDeAvisos(_estado: EstadoParaAvisos, _reglas: ReglasDeAvisos): AvisoPlaneado[] {
  throw new Error("Sin hacer: T6");
}

/** Qué cancelar y qué programar para que lo programado sea el plan. */
export function diferenciaDeAvisos(
  _programados: readonly string[],
  _plan: readonly AvisoPlaneado[],
): { readonly cancelar: string[]; readonly programar: AvisoPlaneado[] } {
  throw new Error("Sin hacer: T6");
}
