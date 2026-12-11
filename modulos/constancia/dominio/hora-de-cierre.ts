// La hora de cierre que se aprende de los cierres de una sede (RF-CST-06),
// mientras el dueño no elija una. Es la mediana de los últimos cierres, en
// minutos desde la medianoche de la jornada: un bar que cierra a la 1:00
// aprende 1500, no 60.
import { type FechaLocal, inicioDelDia, MS_POR_MINUTO } from "./calendario.ts";

export interface CierreParaAprender {
  readonly fechaJornada: FechaLocal;
  readonly instante: number;
}

/** Los valores que cambia Coddvisor: cuántos cierres mira y cuántos pide. */
export interface ReglasDeLaHoraAprendida {
  readonly cierresParaAprender: number;
  readonly cierresMinimos: number;
}

export function horaDeCierreAprendida(
  cierres: readonly CierreParaAprender[],
  desfaseMinutos: number,
  reglas: ReglasDeLaHoraAprendida,
): number | null {
  const ultimos = [...cierres]
    .sort((a, b) => b.instante - a.instante)
    .slice(0, reglas.cierresParaAprender);
  if (ultimos.length < reglas.cierresMinimos || ultimos.length === 0) return null;
  const minutos = ultimos
    .map((c) =>
      Math.round((c.instante - inicioDelDia(c.fechaJornada, desfaseMinutos)) / MS_POR_MINUTO),
    )
    .sort((a, b) => a - b);
  const medio = Math.floor(minutos.length / 2);
  const alto = minutos[medio] ?? 0;
  if (minutos.length % 2 === 1) return alto;
  const bajo = minutos[medio - 1] ?? alto;
  return Math.floor((bajo + alto) / 2);
}
