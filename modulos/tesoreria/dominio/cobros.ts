// Lo que se ofrece al cobrar y lo que suma un cierre (RF-CAJ-01). Las cuentas
// leen la foto que guardó cada cobro, nunca el medio de hoy: por eso renombrar,
// mover o apagar un medio no cambia nada de lo de antes (RNF-CFG-02).
import {
  cero,
  type Dinero,
  type Moneda,
  ok,
  type Result,
  sumar,
  sumarTodos,
} from "@coddvisor/nucleo";
import type { Destino, MedioDeCobro } from "./medio.ts";

/** Lo que un cobro guarda de su medio, tal como era al cobrar. */
export interface FotoDeCobro {
  readonly medio: string;
  readonly nombre: string;
  readonly destino: Destino;
  readonly importe: Dinero;
}

export interface LineaPorMedio {
  readonly medio: string;
  readonly nombre: string;
  readonly destino: Destino;
  readonly total: Dinero;
}

type ErrorAlSumar = "monedas_distintas" | "fuera_de_rango";

/** Los prendidos, en su orden. Si dos comparten lugar, decide su id: siempre sale igual. */
export function mediosAlCobrar(medios: readonly MedioDeCobro[]): MedioDeCobro[] {
  return medios
    .filter((m) => m.estado === "activo")
    .sort((a, b) => a.orden - b.orden || (a.id < b.id ? -1 : 1));
}

/**
 * La copia del medio que guarda un cobro. Acepta uno apagado: una caja sin red
 * pudo cobrar con él antes de enterarse, y esa venta se respeta tal cual.
 */
export function fotoDeCobro(medio: MedioDeCobro, importe: Dinero): FotoDeCobro {
  return { medio: medio.id, nombre: medio.nombre, destino: medio.destino, importe };
}

/** Cuánto de lo cobrado cayó en la caja. El fondo, las entradas y las salidas son de RF-CAJ-03. */
export function esperadoEnCaja(
  moneda: Moneda,
  cobros: readonly FotoDeCobro[],
): Result<Dinero, ErrorAlSumar> {
  // Parte del resumen, y no solo de lo que cae en la caja: así un cobro en otra
  // moneda se nota siempre.
  const porMedio = resumenPorMedio(moneda, cobros);
  if (!porMedio.ok) return porMedio;
  return sumarTodos(
    moneda,
    porMedio.value.filter((l) => l.destino === "caja").map((l) => l.total),
  );
}

/**
 * Cuánto se cobró con cada medio, en el orden en que aparecieron. Un medio que
 * cambió de nombre o de destino a mitad del turno sale en dos líneas, cada una
 * con lo que decía al cobrar.
 */
export function resumenPorMedio(
  moneda: Moneda,
  cobros: readonly FotoDeCobro[],
): Result<LineaPorMedio[], ErrorAlSumar> {
  const lineas = new Map<string, LineaPorMedio>();
  for (const { medio, nombre, destino, importe } of cobros) {
    const clave = JSON.stringify([medio, nombre, destino]);
    const total = sumar(lineas.get(clave)?.total ?? cero(moneda), importe);
    if (!total.ok) return total;
    lineas.set(clave, { medio, nombre, destino, total: total.value });
  }
  return ok([...lineas.values()]);
}
