// Lo que el servidor usa de tesorería: sus rutas y las puertas que pide.
export type {
  BaseDeTesoreria,
  LeerSesion,
  PorteroDeTesoreria,
  Transaccion,
} from "./puertas.ts";
export type { DependenciasDeTesoreria } from "./rutas.ts";
export { rutasDeTesoreria } from "./rutas.ts";
