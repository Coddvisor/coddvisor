// Qué hace que un día cuente (RF-CST-02). Reglas puras: sin reloj, sin red,
// sin base. Toda fecha es local de la sede (AAAA-MM-DD); todo instante, en
// milisegundos desde 1970; la diferencia de la sede con UTC llega como dato.

/** Una fecha local de la sede, AAAA-MM-DD. */
export type FechaLocal = string;

/** Cómo llegó al servidor un hecho que se hizo en el teléfono. */
export type Llegada = "a_tiempo" | "repara" | "fuera_de_ventana" | "hora_no_creible";

/** Los valores que cambia Coddvisor, no la tienda, para la llegada tardía. */
export interface ReglasDeLlegada {
  /** La ventana de reparación, en horas, desde el fin del día de la jornada. */
  readonly horasDeReparacion: number;
  /** Cuánto puede pasar la hora del equipo a la de llegada, en minutos. */
  readonly minutosDeDesfaseTolerado: number;
}

export interface HechoQueLlega {
  /** La fecha de la jornada a la que pertenece el hecho. */
  readonly fechaJornada: FechaLocal;
  /** Cuándo pasó según el equipo. */
  readonly instanteEquipo: number;
  /** Cuándo llegó al servidor. */
  readonly instanteLlegada: number;
  /** Desde cuándo vale la hora del equipo: la apertura de su turno, si tiene. */
  readonly desde: number | null;
  /** La diferencia de la sede con UTC, en minutos (Lima: -300). */
  readonly desfaseMinutos: number;
}

const MS_POR_MINUTO = 60_000;
const MINUTOS_POR_HORA = 60;

/**
 * Si un hecho cuenta para su día, y cómo llegó. La hora del equipo vale si no
 * es anterior a su turno y no pasa en más que el desfase tolerado a la hora de
 * llegada. La ventana se cuenta desde el fin del día de la jornada.
 */
export function evaluarLlegada(hecho: HechoQueLlega, reglas: ReglasDeLlegada): Llegada {
  const tolerado = reglas.minutosDeDesfaseTolerado * MS_POR_MINUTO;
  if (hecho.desde !== null && hecho.instanteEquipo < hecho.desde) return "hora_no_creible";
  if (hecho.instanteEquipo > hecho.instanteLlegada + tolerado) return "hora_no_creible";
  const finDelDia = inicioDelDia(diaSiguiente(hecho.fechaJornada), hecho.desfaseMinutos);
  if (hecho.instanteLlegada <= finDelDia) return "a_tiempo";
  const ventana = reglas.horasDeReparacion * MINUTOS_POR_HORA * MS_POR_MINUTO;
  if (hecho.instanteLlegada <= finDelDia + ventana) return "repara";
  return "fuera_de_ventana";
}

/** Una llegada que cuenta para su día. */
export function cuenta(llegada: Llegada): boolean {
  return llegada === "a_tiempo" || llegada === "repara";
}

export interface Apertura {
  readonly instante: number;
  readonly llegada: Llegada;
}

export interface Cierre {
  readonly instante: number;
  readonly llegada: Llegada;
  /** La diferencia quedó fuera de la tolerancia del cierre (RF-CAJ-04). */
  readonly requiereExplicacion: boolean;
  readonly tieneExplicacion: boolean;
  /** Lo contado coincide con lo esperado: una marca aparte, que ve el dueño. */
  readonly estaCuadrado: boolean;
}

/** Un turno de caja, con su fecha de jornada congelada al abrirse. */
export interface Turno {
  readonly fechaJornada: FechaLocal;
  readonly apertura: Apertura;
  readonly cierre: Cierre | null;
  /** Los instantes de las ventas del turno. */
  readonly ventas: readonly number[];
}

/** Una venta sin turno, de un negocio que no lleva la caja (RF-CAJ-07). */
export interface VentaSinTurno {
  readonly fecha: FechaLocal;
  readonly llegada: Llegada;
}

export interface EntradaDelDia {
  readonly fecha: FechaLocal;
  /** Los turnos de la sede que abrieron ese día o antes y pueden tocarlo. */
  readonly turnos: readonly Turno[];
  readonly ventasSinTurno: readonly VentaSinTurno[];
  readonly desfaseMinutos: number;
  /** La hora de corte de la sede, en minutos desde la medianoche. */
  readonly minutoDeCorte: number;
}

export type SituacionDelDia = "completa" | "pendiente" | "sin_jornada";

export interface ResultadoDelDia {
  readonly situacion: SituacionDelDia;
  /** Todas sus cajas cuadraron. Sin caja, null. */
  readonly estaCuadrada: boolean | null;
  /** Cuenta por una caja que abrió otro día y se cerró este. */
  readonly porArrastre: boolean;
}

/**
 * A qué jornada pertenece una venta de una caja que pasa de un día al
 * siguiente: lo vendido antes de la hora de corte es del día anterior.
 */
export function fechaDeLaVenta(
  instante: number,
  desfaseMinutos: number,
  minutoDeCorte: number,
): FechaLocal {
  return fechaLocal(instante - minutoDeCorte * MS_POR_MINUTO, desfaseMinutos);
}

/**
 * Si el día de una sede está completo, pendiente o sin jornada. Con caja, cada
 * caja del día se cerró y cada diferencia fuera de la tolerancia tiene su
 * explicación; una caja de otro día lo hace contar si vendió en él después de
 * la hora de corte y se cerró ese día. Sin caja, se registró al menos una
 * venta. Vale cualquiera de las dos reglas. Lo que llegó fuera de la ventana o
 * con una hora no creíble no cambia el día.
 */
export function evaluarDia(e: EntradaDelDia): ResultadoDelDia {
  const vendioEseDia = (t: Turno) =>
    t.ventas.some((v) => fechaDeLaVenta(v, e.desfaseMinutos, e.minutoDeCorte) === e.fecha);
  const vivos = e.turnos.filter((t) => cuenta(t.apertura.llegada));
  const delDia = vivos.filter((t) => t.fechaJornada === e.fecha);
  const deAntes = vivos.filter((t) => t.fechaJornada < e.fecha && vendioEseDia(t));
  const arrastre = deAntes.filter((t) => {
    const c = cierreQueCuenta(t);
    return c !== null && fechaLocal(c.instante, e.desfaseMinutos) === e.fecha;
  });
  const sigueAbierta = deAntes.some((t) => cierreQueCuenta(t) === null);

  const conCaja = [...delDia, ...arrastre];
  const cajaCompleta =
    conCaja.length > 0 &&
    conCaja.every((t) => {
      const c = cierreQueCuenta(t);
      return c !== null && (!c.requiereExplicacion || c.tieneExplicacion);
    });
  const vendioSinCaja = e.ventasSinTurno.some((v) => v.fecha === e.fecha && cuenta(v.llegada));

  const estaCuadrada =
    conCaja.length > 0 ? conCaja.every((t) => cierreQueCuenta(t)?.estaCuadrado === true) : null;
  if (cajaCompleta || vendioSinCaja) {
    return {
      situacion: "completa",
      estaCuadrada,
      porArrastre: cajaCompleta && arrastre.length > 0,
    };
  }
  const situacion = conCaja.length > 0 || sigueAbierta ? "pendiente" : "sin_jornada";
  return { situacion, estaCuadrada, porArrastre: false };
}

function cierreQueCuenta(t: Turno): Cierre | null {
  return t.cierre !== null && cuenta(t.cierre.llegada) ? t.cierre : null;
}

function partes(fecha: FechaLocal): [number, number, number] {
  const [a, m, d] = fecha.split("-").map(Number);
  if (a === undefined || m === undefined || d === undefined) {
    throw new Error(`Fecha local mal escrita: ${fecha}`);
  }
  return [a, m, d];
}

/** El instante en que empieza un día local de la sede. */
function inicioDelDia(fecha: FechaLocal, desfaseMinutos: number): number {
  const [a, m, d] = partes(fecha);
  return Date.UTC(a, m - 1, d) - desfaseMinutos * MS_POR_MINUTO;
}

function diaSiguiente(fecha: FechaLocal): FechaLocal {
  const [a, m, d] = partes(fecha);
  return new Date(Date.UTC(a, m - 1, d + 1)).toISOString().slice(0, 10);
}

/** La fecha local de la sede en un instante. */
export function fechaLocal(instante: number, desfaseMinutos: number): FechaLocal {
  return new Date(instante + desfaseMinutos * MS_POR_MINUTO).toISOString().slice(0, 10);
}
