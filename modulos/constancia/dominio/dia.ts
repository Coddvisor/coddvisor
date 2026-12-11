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

/** Si un hecho cuenta para su día, y cómo llegó. */
export function evaluarLlegada(_hecho: HechoQueLlega, _reglas: ReglasDeLlegada): Llegada {
  throw new Error("Sin hacer: T3");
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

/** A qué jornada pertenece una venta, con la hora de corte de la sede. */
export function fechaDeLaVenta(
  _instante: number,
  _desfaseMinutos: number,
  _minutoDeCorte: number,
): FechaLocal {
  throw new Error("Sin hacer: T3");
}

/** Si el día de una sede está completo, pendiente o sin jornada. */
export function evaluarDia(_entrada: EntradaDelDia): ResultadoDelDia {
  throw new Error("Sin hacer: T3");
}
