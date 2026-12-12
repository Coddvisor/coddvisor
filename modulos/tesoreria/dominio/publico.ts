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
