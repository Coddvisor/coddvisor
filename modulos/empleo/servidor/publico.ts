// Lo que el servidor usa de empleo: sus rutas y las puertas que pide.

export { crearFrenoPorIp, type FrenoPorIp } from "./freno.ts";
export type {
  BaseDeEmpleo,
  LeerSesion,
  PorteroDeEmpleo,
  SesionDelPedido,
  Transaccion,
} from "./puertas.ts";
export type { DependenciasDeEmpleo } from "./rutas.ts";
export { REPORTES_POR_IP_POR_HORA, rutasDeEmpleo } from "./rutas.ts";
export type {
  DefinicionDeTrabajo,
  DependenciasDeTrabajos,
  LotesDeTrabajos,
  VueltaDeAnonimizar,
} from "./trabajos.ts";
export { LOTES_POR_DEFECTO, trabajosDeEmpleo } from "./trabajos.ts";
