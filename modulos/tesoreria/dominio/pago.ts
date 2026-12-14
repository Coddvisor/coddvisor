// El formulario de un pago y los períodos de la lista (RF-CAJ-08, RF-CAJ-10 y
// EX-13). Reglas puras: el hoy y el primer día de la semana llegan como datos,
// nunca del reloj. Los errores son claves del catálogo de textos: la frase la
// pone el catálogo, en el idioma de la persona.

export type TipoDePago = "gasto" | "compra";

/** Lo que lleva el formulario. El importe es el monto ya leído por leerMonto, o vacío si no se pudo leer. */
export interface Formulario {
  readonly tipo: TipoDePago;
  readonly importe: string;
  readonly categoriaId: string | null;
  /** AAAA-MM-DD. */
  readonly fecha: string | null;
  readonly medioId: string | null;
}

export type CampoDelPago = "importe" | "categoria" | "fecha" | "medio";
export interface ErrorDelPago {
  readonly campo: CampoDelPago;
  readonly clave: string;
}

/** Un monto exacto y mayor que cero, como lo deja leerMonto. */
const IMPORTE = /^(?:0|[1-9][0-9]*)(?:\.[0-9]+)?$/;
const esImporte = (t: string) => IMPORTE.test(t) && /[1-9]/.test(t);

/**
 * El primer error, en el orden en que la persona los ve: monto, categoría,
 * fecha y medio. Uno a la vez; null si todo está bien. Las fechas AAAA-MM-DD se
 * comparan como texto.
 */
export function revisarFormulario(f: Formulario, hoy: string): ErrorDelPago | null {
  if (!esImporte(f.importe)) return { campo: "importe", clave: "tesoreria.pago.errores.monto" };
  if (f.categoriaId === null)
    return { campo: "categoria", clave: "tesoreria.pago.errores.categoria" };
  if (f.fecha === null) return { campo: "fecha", clave: "tesoreria.pago.errores.fecha" };
  if (f.fecha > hoy) return { campo: "fecha", clave: "tesoreria.pago.errores.fecha_futura" };
  if (f.medioId === null) return { campo: "medio", clave: "tesoreria.pago.errores.medio" };
  return null;
}

/** Cambiar de «Gasto» a «Compra» o al revés: se queda lo escrito, salvo una categoría que el otro tipo no tiene. */
export function cambiarTipo(
  f: Formulario,
  tipo: TipoDePago,
  categorias: readonly { readonly id: string; readonly tipo: TipoDePago }[],
): Formulario {
  const sigue = categorias.some((c) => c.id === f.categoriaId && c.tipo === tipo);
  return { ...f, tipo, categoriaId: sigue ? f.categoriaId : null };
}

/** Lo especificado con «Otros», sin espacios a los lados; con otra categoría, o vacío, no se guarda. */
export function revisarOtros(
  categoria: { readonly esOtros: boolean },
  escrito: string,
): string | null {
  const limpio = escrito.trim();
  return categoria.esOtros && limpio !== "" ? limpio : null;
}

/** El medio que viene elegido: el primero prendido cuyo dinero cae en la caja, o si no hay, el primero prendido. */
export function medioDeFabrica(
  medios: readonly {
    readonly id: string;
    readonly destino: string;
    readonly orden: number;
    readonly prendido: boolean;
  }[],
): string | null {
  const prendidos = medios.filter((m) => m.prendido).toSorted((a, b) => a.orden - b.orden);
  return (prendidos.find((m) => m.destino === "caja") ?? prendidos[0])?.id ?? null;
}

export type Periodo = "hoy" | "semana" | "mes" | "todo" | "fechas";
export interface PeriodoPedido {
  readonly periodo: Periodo;
  readonly desde?: string;
  readonly hasta?: string;
}
/** Desde y hasta, los dos incluidos. Desde null: sin límite («Todo»). */
export type Rango =
  | { readonly desde: string | null; readonly hasta: string }
  | { readonly error: string };

/** El día de la semana ISO de una fecha AAAA-MM-DD: 1 es lunes y 7 domingo. */
function diaDeLaSemana(dia: string): number {
  const [a, m, d] = dia.split("-").map(Number);
  const semana = new Date(Date.UTC(a ?? 0, (m ?? 1) - 1, d ?? 1)).getUTCDay();
  return semana === 0 ? 7 : semana;
}
function restarDias(dia: string, dias: number): string {
  const [a, m, d] = dia.split("-").map(Number);
  return new Date(Date.UTC(a ?? 0, (m ?? 1) - 1, (d ?? 1) - dias)).toISOString().slice(0, 10);
}

/**
 * El rango de un período, en el día del negocio. La semana empieza el día que
 * dice el país (1 lunes … 7 domingo) y el mes el día 1. «Fechas» no pasa de hoy.
 */
export function rangoDelPeriodo(p: PeriodoPedido, hoy: string, primerDiaDeLaSemana: number): Rango {
  switch (p.periodo) {
    case "hoy":
      return { desde: hoy, hasta: hoy };
    case "semana":
      return {
        desde: restarDias(hoy, (diaDeLaSemana(hoy) - primerDiaDeLaSemana + 7) % 7),
        hasta: hoy,
      };
    case "mes":
      return { desde: `${hoy.slice(0, 8)}01`, hasta: hoy };
    case "todo":
      return { desde: null, hasta: hoy };
    case "fechas": {
      if (p.desde === undefined || p.hasta === undefined)
        return { error: "tesoreria.periodo.errores.falta" };
      if (p.desde > p.hasta) return { error: "tesoreria.periodo.errores.desde_despues" };
      if (p.hasta > hoy) return { error: "tesoreria.periodo.errores.hasta_futura" };
      return { desde: p.desde, hasta: p.hasta };
    }
  }
}
