// El aviso suave (RF-CST-06). Un planificador puro: dice qué avisos deben
// existir en este teléfono. La app los reconcilia con los programados por su
// identificador, así suenan sin conexión y se cancelan al sincronizar. Los
// instantes se calculan con el desfase de la sede, nunca con la zona del
// teléfono. Nada de lo que suena sube al servidor.
import { type FechaLocal, inicioDelDia, MS_POR_MINUTO, sumarDias } from "./calendario.ts";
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
export function planDeAvisos(estado: EstadoParaAvisos, reglas: ReglasDeAvisos): AvisoPlaneado[] {
  const sedes = new Map(estado.sedes.map((sede) => [sede.sedeId, sede]));
  const cierre = estado.apagados.has("cierre") ? [] : avisosDeCierre(estado, sedes, reglas);
  // La semana y los primeros pasos comparten su tope, contado en esta semana.
  const quedan = Math.max(0, reglas.topeSemanalCompartido - estado.sonadosEstaSemana);
  const otros = [
    ...(estado.apagados.has("semana") ? [] : avisosDeLaSemana(estado, sedes, reglas)),
    ...(estado.apagados.has("primeros_pasos") ? [] : avisosDePasos(estado, reglas)),
  ]
    .filter((a) => a.instante > estado.ahora && a.instante < estado.finDeLaSemana)
    .sort(porInstante)
    .slice(0, quedan);
  return [...cierre, ...otros].sort(porInstante).slice(0, reglas.limiteTecnico);
}

/** Qué cancelar y qué programar para que lo programado sea el plan. */
export function diferenciaDeAvisos(
  programados: readonly string[],
  plan: readonly AvisoPlaneado[],
): { readonly cancelar: string[]; readonly programar: AvisoPlaneado[] } {
  const yaEstan = new Set(programados);
  const deben = new Set(plan.map((a) => a.id));
  return {
    cancelar: programados.filter((id) => !deben.has(id)),
    programar: plan.filter((a) => !yaEstan.has(a.id)),
  };
}

function porInstante(a: AvisoPlaneado, b: AvisoPlaneado): number {
  if (a.instante !== b.instante) return a.instante - b.instante;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/** Un instante a cierta hora de un día local, con el desfase de la sede. */
function aLaHora(fecha: FechaLocal, desfaseMinutos: number, minuto: number): number {
  return inicioDelDia(fecha, desfaseMinutos) + minuto * MS_POR_MINUTO;
}

/**
 * Cada caja abierta en este teléfono avisa cada día, a la hora de cierre más
 * el margen, mientras siga abierta; con un tope por sede y por día.
 */
function avisosDeCierre(
  estado: EstadoParaAvisos,
  sedes: ReadonlyMap<string, SedeParaAvisos>,
  reglas: ReglasDeAvisos,
): AvisoPlaneado[] {
  const porDia = new Map<string, AvisoPlaneado[]>();
  for (const t of estado.turnos) {
    const sede = sedes.get(t.sedeId);
    if (t.cerrado || !t.abiertoEnEsteTelefono || !sede?.llevaCaja) continue;
    if (sede.minutoDeCierre === null) continue;
    for (let d = 0; d < reglas.diasProgramados; d++) {
      const fecha = sumarDias(t.fechaJornada, d);
      const instante = aLaHora(
        fecha,
        sede.desfaseMinutos,
        sede.minutoDeCierre + reglas.minutosDeMargen,
      );
      if (instante <= estado.ahora) continue;
      const clave = `${sede.sedeId}|${fecha}`;
      const lista = porDia.get(clave) ?? [];
      lista.push({
        id: `cierre:${t.turnoId}:${fecha}`,
        tipo: "cierre",
        instante,
        claveDeTexto: "constancia.aviso.cierre",
        negocio: sede.nombreDelNegocio,
        sede: sede.nombreDeLaSede,
        paso: null,
      });
      porDia.set(clave, lista);
    }
  }
  return [...porDia.values()].flatMap((l) =>
    l.sort(porInstante).slice(0, reglas.topeDeCierrePorDia),
  );
}

/** El último día de atención de la semana, solo si con ese día se cumple. */
function avisosDeLaSemana(
  estado: EstadoParaAvisos,
  sedes: ReadonlyMap<string, SedeParaAvisos>,
  reglas: ReglasDeAvisos,
): AvisoPlaneado[] {
  const avisos: AvisoPlaneado[] = [];
  for (const { sedeId, semana } of estado.semanas) {
    const sede = sedes.get(sedeId);
    if (!sede || semana.situacion !== "en_curso" || semana.completos + 1 !== semana.umbral) {
      continue;
    }
    const ultimo = semana.dias.filter((d) => d.estado !== "neutro").at(-1);
    if (!ultimo || ultimo.estado === "completo") continue;
    avisos.push({
      id: `semana:${sedeId}:${ultimo.fecha}`,
      tipo: "semana",
      instante: aLaHora(ultimo.fecha, sede.desfaseMinutos, reglas.minutoDeLosAvisosDelDia),
      claveDeTexto: "constancia.aviso.semana",
      negocio: sede.nombreDelNegocio,
      sede: sede.nombreDeLaSede,
      paso: null,
    });
  }
  return avisos;
}

/** Si pasan unos días sin avanzar, un aviso que nombra el paso siguiente. */
function avisosDePasos(estado: EstadoParaAvisos, reglas: ReglasDeAvisos): AvisoPlaneado[] {
  return estado.pasos.flatMap((p) => {
    if (p.pasoSiguiente === null) return [];
    const fecha = sumarDias(p.ultimoAvance, reglas.diasSinAvanzar);
    return [
      {
        id: `primeros_pasos:${p.negocioId}:${p.pasoSiguiente}`,
        tipo: "primeros_pasos" as const,
        instante: aLaHora(fecha, p.desfaseMinutos, reglas.minutoDeLosAvisosDelDia),
        claveDeTexto: "constancia.aviso.primeros_pasos",
        negocio: p.nombreDelNegocio,
        sede: null,
        paso: p.pasoSiguiente,
      },
    ];
  });
}
