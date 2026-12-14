// Los pagos mensuales (RF-CAJ-09, decisión D4 del plan de Gastos y compras).
// Reglas puras: el hoy de la sede llega como dato, nunca del reloj. Nada se
// genera por adelantado ni se anota solo: un mes está pendiente si su día ya
// llegó y nadie lo decidió, y cada mes usa la versión que regía ese mes.

/** Un mes, AAAA-MM. */
export type Mes = string;

/** Cómo es un gasto que se repite desde un mes. Una versión nueva reemplaza a la anterior desde su mes. */
export interface VersionDeRepetido {
  /** El primer mes en que rige. */
  readonly desde: Mes;
  /** El día elegido, de 1 a 31. */
  readonly dia: number;
  readonly importe: string;
  readonly categoriaId: string;
  readonly medioId: string;
  readonly nota?: string | null;
  /** Falso: lo quitó la dueña. No se borra, y lo ya anotado queda. */
  readonly activo: boolean;
}

/** Lo que se decidió de un mes: se pagó (con un pago) o se omitió. */
export interface DecisionDeMes {
  readonly mes: Mes;
  /** Una decisión nueva sobre el mismo mes lleva el número siguiente: manda la última. */
  readonly numero: number;
  readonly estado: "pagado" | "no_pagado";
  /** Verdadero si el pago de esta decisión se anuló: un gasto anulado no está pagado. */
  readonly anulado: boolean;
}

export interface Recordatorio {
  readonly mes: Mes;
  /** El día en que vence, AAAA-MM-DD. */
  readonly vence: string;
  readonly importe: string;
  readonly categoriaId: string;
  readonly medioId: string;
  readonly nota: string | null;
}

const mesDelDia = (dia: string): Mes => dia.slice(0, 7);

function partes(mes: Mes): { anio: number; mes: number } {
  const [anio, m] = mes.split("-").map(Number);
  return { anio: anio ?? 0, mes: m ?? 1 };
}

export function siguienteMes(mes: Mes): Mes {
  const p = partes(mes);
  const sigue = p.mes === 12 ? { anio: p.anio + 1, mes: 1 } : { anio: p.anio, mes: p.mes + 1 };
  return `${String(sigue.anio).padStart(4, "0")}-${String(sigue.mes).padStart(2, "0")}`;
}

function ultimoDiaDelMes(mes: Mes): number {
  const p = partes(mes);
  // El día 0 del mes siguiente es el último de este.
  return new Date(Date.UTC(p.anio, p.mes, 0)).getUTCDate();
}

/** El día en que vence un mes: el elegido, o el último del mes si este es más corto. AAAA-MM-DD. */
export function diaDelRecordatorio(mes: Mes, dia: number): string {
  return `${mes}-${String(Math.min(dia, ultimoDiaDelMes(mes))).padStart(2, "0")}`;
}

/** La versión que regía un mes: la última que empezó hasta entonces. */
function versionDelMes(
  versiones: readonly VersionDeRepetido[],
  mes: Mes,
): VersionDeRepetido | null {
  let regia: VersionDeRepetido | null = null;
  for (const v of versiones) {
    if (v.desde <= mes && (regia === null || v.desde >= regia.desde)) regia = v;
  }
  return regia;
}

/** Si un mes ya se decidió: manda la última decisión, y un pago anulado vuelve a dejarlo pendiente. */
function estaDecidido(decisiones: readonly DecisionDeMes[], mes: Mes): boolean {
  const ultima = decisiones
    .filter((d) => d.mes === mes)
    .reduce<DecisionDeMes | null>((u, d) => (u === null || d.numero > u.numero ? d : u), null);
  return ultima !== null && !(ultima.estado === "pagado" && ultima.anulado);
}

/**
 * Los recordatorios que están a la vista hoy, el más viejo primero: los meses
 * cuyo día ya llegó y nadie decidió. Mientras no se confirme ni se omita, el
 * recordatorio sigue a la vista los días siguientes, y si se juntan dos meses,
 * salen los dos. Un gasto que se quitó no recuerda nada.
 */
export function recordatoriosPendientes(
  versiones: readonly VersionDeRepetido[],
  decisiones: readonly DecisionDeMes[],
  hoy: string,
): Recordatorio[] {
  if (versiones.length === 0) return [];
  const ultima = versionDelMes(versiones, "9999-12");
  if (ultima === null || !ultima.activo) return [];
  const primero = versiones.reduce(
    (p, v) => (v.desde < p ? v.desde : p),
    versiones[0]?.desde ?? "",
  );
  const pendientes: Recordatorio[] = [];
  for (let mes = primero; mes <= mesDelDia(hoy); mes = siguienteMes(mes)) {
    const version = versionDelMes(versiones, mes);
    if (version === null || !version.activo) continue;
    const vence = diaDelRecordatorio(mes, version.dia);
    if (vence > hoy || estaDecidido(decisiones, mes)) continue;
    pendientes.push({
      mes,
      vence,
      importe: version.importe,
      categoriaId: version.categoriaId,
      medioId: version.medioId,
      nota: version.nota ?? null,
    });
  }
  return pendientes;
}

/**
 * Desde qué mes rige un cambio hecho hoy: desde este mes si su recordatorio
 * todavía no llegó, y si no, desde el siguiente. Lo ya vencido no cambia.
 */
export function mesDelCambio(hoy: string, diaVigente: number): Mes {
  const mes = mesDelDia(hoy);
  return diaDelRecordatorio(mes, diaVigente) > hoy ? mes : siguienteMes(mes);
}
