// Las reglas puras de tesorería: sin reloj, sin red y sin base.
export type { FotoDeCobro, LineaPorMedio } from "./cobros.ts";
export { esperadoEnCaja, fotoDeCobro, mediosAlCobrar, resumenPorMedio } from "./cobros.ts";
export type { Destino, MedioDeCobro } from "./medio.ts";
export {
  nombreComparable,
  revisarApagar,
  revisarEliminar,
  revisarMover,
  revisarNombre,
} from "./medio.ts";
export type {
  CampoDelPago,
  ErrorDelPago,
  Formulario,
  Periodo,
  PeriodoPedido,
  Rango,
  TipoDePago,
} from "./pago.ts";
export {
  cambiarTipo,
  medioDeFabrica,
  rangoDelPeriodo,
  revisarFormulario,
  revisarOtros,
} from "./pago.ts";
export type { DecisionDeMes, Mes, Recordatorio, VersionDeRepetido } from "./repetidos.ts";
export {
  diaDelRecordatorio,
  mesDelCambio,
  recordatoriosPendientes,
  siguienteMes,
} from "./repetidos.ts";
