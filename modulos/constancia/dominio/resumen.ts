// El resumen que devuelve el registro (RF-CST-01): al cerrar la caja o, en un
// negocio que no lleva la caja (RF-CAJ-07), en el resumen del día (RF-REP-07).
// No tiene cifras propias: las trae cada módulo por su puerta, y aquí solo se
// decide qué partes ve quién. Los textos los pone la pantalla, desde el
// catálogo.
import type { Dinero } from "@coddvisor/nucleo";
import { type QuienVe, reconocimientosVisibles } from "./reconocimientos.ts";
import type { ResultadoDeLaSemana } from "./semana.ts";

/** Cómo le fue frente al mismo día de la semana pasada, según los reportes (RF-REP-04). */
export interface ComparacionDelCobro {
  readonly sentido: "sube" | "baja" | "igual";
  readonly porcentaje: number;
}

export interface CifrasDelDia {
  readonly cobrado: Dinero;
  /** null: todavía no hay con qué comparar. */
  readonly comparacion: ComparacionDelCobro | null;
  readonly ventasHoy: number;
  /** Las ventas del mismo día de la semana pasada; null si no hubo. */
  readonly ventasMismoDiaAnterior: number | null;
}

export interface EntradaDelResumen {
  readonly momento: "cierre_de_caja" | "resumen_del_dia";
  /** Quien solo ve lo suyo en los reportes del día (RF-NEG-05). */
  readonly soloLoPropio: boolean;
  readonly propias: CifrasDelDia;
  readonly deLaSede: CifrasDelDia;
  /** Lo que falta para la meta del mes; null si no tiene meta (RF-REP-05). */
  readonly meta: { readonly faltante: Dinero } | null;
  readonly puedeVerMeta: boolean;
  /** Lo que se está acabando (RF-CAT-11), como lo nombra el catálogo. */
  readonly seAcaba: readonly string[];
  readonly semana: ResultadoDeLaSemana | null;
  readonly reconocimientos: QuienVe;
}

export type ParteDelResumen =
  | {
      readonly tipo: "cobrado";
      readonly cobrado: Dinero;
      readonly comparacion: ComparacionDelCobro | null;
    }
  | { readonly tipo: "ventas"; readonly cantidad: number; readonly diferencia: number | null }
  | { readonly tipo: "meta"; readonly faltante: Dinero }
  | { readonly tipo: "se_acaba"; readonly productos: readonly string[] }
  | { readonly tipo: "semana"; readonly semana: ResultadoDeLaSemana };

export interface Resumen {
  readonly momento: EntradaDelResumen["momento"];
  readonly alcance: "propio" | "sede";
  readonly partes: readonly ParteDelResumen[];
}

/**
 * Las partes del resumen, en orden. Las ventas son información, sin premio.
 * La semana aparece solo si la persona ve los reconocimientos; el resto
 * aparece siempre.
 */
export function armarResumen(e: EntradaDelResumen): Resumen {
  const cifras = e.soloLoPropio ? e.propias : e.deLaSede;
  const partes: ParteDelResumen[] = [
    { tipo: "cobrado", cobrado: cifras.cobrado, comparacion: cifras.comparacion },
    {
      tipo: "ventas",
      cantidad: cifras.ventasHoy,
      diferencia:
        cifras.ventasMismoDiaAnterior === null
          ? null
          : cifras.ventasHoy - cifras.ventasMismoDiaAnterior,
    },
  ];
  if (e.meta !== null && e.puedeVerMeta) partes.push({ tipo: "meta", faltante: e.meta.faltante });
  if (e.seAcaba.length > 0) partes.push({ tipo: "se_acaba", productos: e.seAcaba });
  if (e.semana !== null && reconocimientosVisibles(e.reconocimientos)) {
    partes.push({ tipo: "semana", semana: e.semana });
  }
  return { momento: e.momento, alcance: e.soloLoPropio ? "propio" : "sede", partes };
}
