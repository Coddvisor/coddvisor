// Las cuentas de fechas del dominio, en un solo lugar. Toda fecha es local de
// la sede (AAAA-MM-DD); todo instante, en milisegundos desde 1970; la
// diferencia de la sede con UTC llega como dato, así no depende de lo que sepa
// el teléfono de zonas horarias.

/** Una fecha local de la sede, AAAA-MM-DD. */
export type FechaLocal = string;

export const MS_POR_MINUTO = 60_000;
export const MINUTOS_POR_HORA = 60;
export const MS_POR_DIA = 86_400_000;
export const DIAS_POR_SEMANA = 7;

/** La medianoche UTC del día de una fecha local, sin desfase. */
export function enUtc(fecha: FechaLocal): number {
  const [a, m, d] = fecha.split("-").map(Number);
  if (a === undefined || m === undefined || d === undefined) {
    throw new Error(`Fecha local mal escrita: ${fecha}`);
  }
  return Date.UTC(a, m - 1, d);
}

/** El instante en que empieza un día local de la sede. */
export function inicioDelDia(fecha: FechaLocal, desfaseMinutos: number): number {
  return enUtc(fecha) - desfaseMinutos * MS_POR_MINUTO;
}

/** La fecha que queda dias después (o antes, si es negativo). */
export function sumarDias(fecha: FechaLocal, dias: number): FechaLocal {
  return new Date(enUtc(fecha) + dias * MS_POR_DIA).toISOString().slice(0, 10);
}

/** La fecha local de la sede en un instante. */
export function fechaLocal(instante: number, desfaseMinutos: number): FechaLocal {
  return new Date(instante + desfaseMinutos * MS_POR_MINUTO).toISOString().slice(0, 10);
}
