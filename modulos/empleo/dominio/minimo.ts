// Si el sueldo de una opción llega al mínimo de ley (RF-TAL-03), para decirlo mientras
// el negocio escribe. Es la misma regla que empleo.publicar_aviso, que es quien decide:
// si cambia una, cambia la otra, y la prueba minimo-antes-de-publicar del servidor las
// compara. Los valores (el mínimo, sus fracciones, el umbral) son parámetros del país
// con fecha y los entrega la ruta para-publicar: aquí no hay ninguno.
import {
  comparar,
  dineroDesdeBase,
  dineroEnSuMoneda,
  fraccionHaciaArriba,
  monedaDesdeCatalogo,
} from "@coddvisor/nucleo";

/** Los parámetros de un país en una fecha. Los importes y las fracciones van como texto exacto. */
export interface ParametrosDelMinimo {
  /** El mínimo del mes, como lo guarda la base: «1230». */
  readonly monto: string;
  readonly moneda: string;
  readonly decimales: number;
  /** Qué parte del mes es una semana: «7/30». */
  readonly semana: string;
  /** Desde cuántas horas al día, en promedio, el mes entero no baja del mínimo. */
  readonly umbralHorasAlDia: number;
  /** Entre cuántos días se reparte la semana: lo menos y lo más. */
  readonly diasMinimos: number;
  readonly diasMaximos: number;
  /** Cuántas jornadas de descanso se pagan por semana. */
  readonly descansoPagado: number;
  readonly unidades: readonly {
    readonly codigo: string;
    /** Con qué crece lo que se gana en la semana. */
    readonly creceCon: "ninguna" | "horas" | "dias";
    /** Qué parte del mínimo del mes le toca: «1/240» a la hora. */
    readonly fraccion: string;
  }[];
}

export interface OpcionConSueldo {
  /** Como viaja al servidor, con punto: «1300», «5.98». Un cero delante no cambia lo que vale. */
  readonly sueldo: string;
  readonly unidad: string;
  readonly horasPorSemana: number;
  readonly diasPorSemana: number;
}

export interface RevisionDelMinimo {
  readonly llega: boolean;
  /** Lo menos que se puede pagar en esa unidad, con los decimales de su moneda: «1230.00». */
  readonly minimo: string;
  readonly moneda: string;
}

const FRACCION = /^(\d{1,18})\/([1-9]\d{0,17})$/;

function partes(fraccion: string): readonly [bigint, bigint] | null {
  const m = FRACCION.exec(fraccion);
  return m ? [BigInt(m[1] ?? "0"), BigInt(m[2] ?? "1")] : null;
}

/**
 * Compara el sueldo con lo menos que se puede pagar por esas horas y esos días. Null si no
 * se puede saber (un dato que no se entiende o una unidad sin su parámetro): no es que llegue.
 */
export function revisarMinimo(
  p: ParametrosDelMinimo,
  o: OpcionConSueldo,
): RevisionDelMinimo | null {
  const unidad = p.unidades.find((u) => u.codigo === o.unidad);
  const moneda = monedaDesdeCatalogo(p.moneda, p.decimales);
  if (!unidad || !moneda.ok) return null;
  const delMes = dineroDesdeBase(p.moneda, p.monto);
  const sueldo = dineroDesdeBase(p.moneda, o.sueldo);
  const suya = partes(unidad.fraccion);
  if (!delMes.ok || !sueldo.ok || !suya) return null;
  // Más chico que la unidad de su moneda no se puede pagar: la base no lo guarda.
  if (!dineroEnSuMoneda(sueldo.value, moneda.value).ok) return null;
  if (!Number.isInteger(o.horasPorSemana) || !Number.isInteger(o.diasPorSemana)) return null;

  // Por unidad: la hora, el día o la semana como parte del mes.
  const porUnidad = fraccionHaciaArriba(delMes.value, suya[0], suya[1], moneda.value);
  if (!porUnidad.ok) return null;
  let minimo = porUnidad.value;

  // Por semana: con el promedio del día en el umbral o más, lo trabajado y su descanso en
  // proporción, llevados al mes, no bajan del mínimo entero.
  const cantidad = { ninguna: 0, horas: o.horasPorSemana, dias: o.diasPorSemana }[unidad.creceCon];
  const dias = Math.min(Math.max(o.diasPorSemana, p.diasMinimos), p.diasMaximos);
  if (cantidad > 0 && o.horasPorSemana >= p.umbralHorasAlDia * dias) {
    const semana = partes(p.semana);
    if (!semana) return null;
    const porSemana = fraccionHaciaArriba(
      delMes.value,
      semana[0] * BigInt(dias),
      semana[1] * BigInt(cantidad) * BigInt(dias + p.descansoPagado),
      moneda.value,
    );
    if (!porSemana.ok) return null;
    const mayor = comparar(porSemana.value, minimo);
    if (mayor.ok && mayor.value > 0) minimo = porSemana.value;
  }

  const contra = comparar(sueldo.value, minimo);
  const escrito = dineroEnSuMoneda(minimo, moneda.value);
  if (!contra.ok || !escrito.ok) return null;
  return { llega: contra.value >= 0, minimo: escrito.value, moneda: p.moneda };
}
