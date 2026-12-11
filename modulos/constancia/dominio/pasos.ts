// Los primeros pasos (RF-CST-04). Reglas puras: la lista es un dato por país y
// rubro, con su versión; el criterio de cada paso es de una lista cerrada que
// entiende el código, y sus números son datos.
import type { FechaLocal } from "./calendario.ts";

export type Criterio =
  | "al_iniciar"
  | "catalogo_cargado"
  | "primera_venta"
  | "primera_caja_cerrada"
  | "primer_cierre_honesto"
  | "ventas_netas"
  | "semana_cumplida";

export interface PasoDeLista {
  readonly codigo: string;
  readonly orden: number;
  readonly criterio: Criterio;
  /** Cuántos hacen falta (productos, ventas); null si el criterio no cuenta. */
  readonly umbral: number | null;
  /** La función que pide encendida (la caja, RF-CAJ-07); null si ninguna. */
  readonly requiereFuncion: string | null;
  readonly claveDeTexto: string;
}

/** Lo que pasó en el negocio y puede reconocer un paso. */
export type HechoDelNegocio =
  | { readonly tipo: "inicio" }
  | { readonly tipo: "productos_activos"; readonly cantidad: number }
  | { readonly tipo: "venta" }
  | {
      readonly tipo: "cierre";
      readonly requiereExplicacion: boolean;
      readonly tieneExplicacion: boolean;
    }
  | { readonly tipo: "ventas_netas"; readonly cantidad: number }
  | { readonly tipo: "semana_cumplida" };

/** Los códigos de los pasos que un hecho reconoce y todavía no estaban reconocidos. */
export function evaluarPasos(
  _lista: readonly PasoDeLista[],
  _reconocidos: ReadonlySet<string>,
  _hecho: HechoDelNegocio,
): string[] {
  throw new Error("Sin hacer: T2");
}

export interface ListaVisible {
  readonly visible: boolean;
  readonly pasos: readonly { readonly codigo: string; readonly hecho: boolean }[];
  readonly hechos: number;
  readonly total: number;
}

/**
 * La lista que ve el negocio: sin los pasos de una función apagada, en orden.
 * Lo reconocido va por código, así una versión nueva no lo retira. Deja de
 * verse cuando todo lo visible está hecho.
 */
export function pasosVisibles(
  _lista: readonly PasoDeLista[],
  _reconocidos: ReadonlySet<string>,
  _funcionesEncendidas: ReadonlySet<string>,
): ListaVisible {
  throw new Error("Sin hacer: T2");
}

export interface VentaParaContar {
  readonly sedeId: string;
  readonly fecha: FechaLocal;
  readonly anulada: boolean;
  readonly devueltaDelTodo: boolean;
}

/** La clave de un día de una sede, para los días en alerta. */
export function claveDeDia(sedeId: string, fecha: FechaLocal): string {
  return `${sedeId}|${fecha}`;
}

/** Las ventas que cuentan para los hitos: sin anuladas, devueltas del todo ni días en alerta. */
export function ventasNetas(
  _ventas: readonly VentaParaContar[],
  _diasEnAlerta: ReadonlySet<string>,
): number {
  throw new Error("Sin hacer: T2");
}
