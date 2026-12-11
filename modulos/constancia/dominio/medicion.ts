// La medición (RF-CST-08). Las medidas de alerta y la medida de la semana, que
// comparan negocios y nunca personas.
import { comparar, type Dinero } from "@coddvisor/nucleo";
import type { ResultadoDeLaSemana } from "./semana.ts";

export interface VentaDeLaCaja {
  readonly instanteEquipo: number;
  readonly total: Dinero;
}

/** Los valores que cambia Coddvisor: el importe máximo lleva la moneda del país. */
export interface ReglasDeLaRafaga {
  readonly ventasMinimas: number;
  readonly segundosDeVentana: number;
  readonly importeMaximo: Dinero;
}

const MS_POR_SEGUNDO = 1000;

/**
 * Si una caja tuvo una ráfaga de ventas mínimas: tantas ventas o más de menos
 * del importe máximo dentro de la ventana. Devuelve dónde empezó y cuántas.
 */
export function detectarRafaga(
  ventas: readonly VentaDeLaCaja[],
  reglas: ReglasDeLaRafaga,
): { readonly inicio: number; readonly cantidad: number } | null {
  const minimas = ventas
    .filter((v) => {
      const r = comparar(v.total, reglas.importeMaximo);
      return r.ok && r.value < 0;
    })
    .map((v) => v.instanteEquipo)
    .sort((a, b) => a - b);
  const ventana = reglas.segundosDeVentana * MS_POR_SEGUNDO;
  let desde = 0;
  for (let hasta = 0; hasta < minimas.length; hasta++) {
    const fin = minimas[hasta] ?? 0;
    while ((minimas[desde] ?? fin) <= fin - ventana) desde++;
    const cantidad = hasta - desde + 1;
    if (cantidad >= reglas.ventasMinimas) return { inicio: minimas[desde] ?? fin, cantidad };
  }
  return null;
}

/** Lo que se guarda de una sede y una semana para medir: sin personas ni montos. */
export function medidaDeLaSemana(
  semana: ResultadoDeLaSemana,
  diasEnAlerta: number,
): { readonly completos: number; readonly diasDeAtencion: number; readonly diasEnAlerta: number } {
  return { completos: semana.completos, diasDeAtencion: semana.diasDeAtencion, diasEnAlerta };
}
