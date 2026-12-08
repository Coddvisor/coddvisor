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
