// La puerta del núcleo: lo que el resto del monorepo puede usar. Lo que no
// sale de aquí es del núcleo y de nadie más.

export { claveDeLaConexion } from "./conexion.ts";
export type {
  Dinero,
  ErrorDinero,
  FilaParaRepartir,
  ModoDeRedondeo,
  PartesParaMostrar,
  RepartoParaMostrar,
} from "./dinero.ts";
export {
  cero,
  comparar,
  decimalesUsados,
  dineroATexto,
  dineroDesdeBase,
  dineroDesdePantalla,
  dineroDesdeTexto,
  dineroEnSuMoneda,
  ESCALA_DE_LA_BASE,
  esIgual,
  esNegativo,
  fraccionHaciaArriba,
  MODOS_DE_REDONDEO,
  partesParaMostrar,
  repartir,
  repartirParaMostrar,
  restar,
  sumar,
  sumarTodos,
} from "./dinero.ts";
export type { Decimales, Moneda } from "./moneda.ts";
export { esCodigoDeMoneda, monedaDesdeCatalogo } from "./moneda.ts";
export { nacioEnOtraPagina } from "./pedido.ts";
export type { Result } from "./result.ts";
export { err, ok } from "./result.ts";
export type { ColaDeTrabajos, DefinicionDeTrabajo } from "./trabajos.ts";
export { SEGUNDOS_POR_TRANSACCION } from "./trabajos.ts";
