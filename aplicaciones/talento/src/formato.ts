// Cómo se muestran los montos y las fechas: con el idioma del catálogo y la
// moneda del dato, nunca escritas a mano. El monto llega como texto exacto y
// así se formatea, sin pasar por un número de coma flotante.
import { IDIOMA } from "@coddvisor/textos";

export function monto(valor: string, moneda: string): string {
  return new Intl.NumberFormat(IDIOMA, { style: "currency", currency: moneda }).format(
    valor as unknown as number,
  );
}

export function fecha(iso: string): string {
  return new Intl.DateTimeFormat(IDIOMA, { day: "numeric", month: "long" }).format(new Date(iso));
}

/** Varios nombres en una frase («Cocina, Caja y Reparto»), con la conjunción del idioma. */
export function lista(nombres: readonly string[]): string {
  return new Intl.ListFormat(IDIOMA, { type: "conjunction" }).format(nombres);
}

/**
 * El día y la hora de una entrevista, en el huso del local («martes, 9 de
 * diciembre, 10:30»): es la hora a la que la persona tiene que estar allá.
 */
export function diaYHora(iso: string, zonaHoraria: string): string {
  return new Intl.DateTimeFormat(IDIOMA, {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: zonaHoraria,
  }).format(new Date(iso));
}

/** Cuándo pasó algo (un mensaje, una vez que vieron su celular): el día y la hora de quien mira. */
export function momento(iso: string): string {
  return new Intl.DateTimeFormat(IDIOMA, {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(iso));
}

/** Hoy, como AAAA-MM-DD, para el primer día que se puede elegir en un campo de fecha. */
export function hoy(): string {
  const d = new Date();
  const dos = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
}

/** Un número para leer («1,000»), con el formateador del idioma. */
export function numero(n: number): string {
  return new Intl.NumberFormat(IDIOMA).format(n);
}
