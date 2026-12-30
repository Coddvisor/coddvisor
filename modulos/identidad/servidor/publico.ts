// Lo que el servidor usa de identidad: Better Auth configurado, el portero y
// las rutas. La web y la app no lo importan.

export { ENCABEZADO_DE_LA_CUENTA, ENCABEZADO_DEL_NEGOCIO } from "../contratos/pestana.ts";
export type {
  Autenticacion,
  EntradaDeLaAplicacion,
  OpcionesDeAutenticacion,
} from "./autenticacion.ts";
export { crearAutenticacion } from "./autenticacion.ts";
export type {
  CorreosMandados,
  DependenciasDeLosCorreosDelEquipo,
  InvitacionEnCarta,
} from "./correos-del-equipo.ts";
export { enlaceAlEquipo, mandarLosCorreosDelEquipo } from "./correos-del-equipo.ts";
export type { OpcionesDelCodigo } from "./entrar-con-codigo.ts";
export { seRepite } from "./fallos-de-la-base.ts";
export type { ReglasDeLaPestana, Ruta } from "./pestana.ts";
export {
  DE_LA_PERSONA_EN_IDENTIDAD,
  exigirLaPestana,
  LIBRES_DE_IDENTIDAD,
  SIN_VUELTA_ATRAS_EN_IDENTIDAD,
} from "./pestana.ts";
export type { BaseDeLaApp, Portero, Transaccion } from "./portero.ts";
export { CAMINO_DE_BUSQUEDA, crearPortero, ESPERA_POR_UN_CANDADO } from "./portero.ts";
export { respuestaDeProblema } from "./problema.ts";
export { PREFIJO_DEL_REGISTRO, resumenDelFallo } from "./registro.ts";
export type { AlEntrarAlNegocio, DependenciasDeIdentidad } from "./rutas.ts";
export { atenderLaEntrada, lectorDeSesion, rutasDeIdentidad } from "./rutas.ts";
export { rutasDeLaEntrada } from "./rutas-de-la-entrada.ts";
export type { DependenciasDeLaSesion, DependenciasDeNegocios } from "./rutas-de-la-sesion.ts";
export {
  DIAS_DE_UN_BORRADOR,
  llaveDeBorradores,
  rutasDeLaSesion,
  rutasDeNegocios,
} from "./rutas-de-la-sesion.ts";
export type { DependenciasDeModulos } from "./rutas-de-modulos.ts";
export { rutasDeModulos } from "./rutas-de-modulos.ts";
export type { DependenciasDelEquipo } from "./rutas-del-equipo.ts";
export { rutasDelEquipo } from "./rutas-del-equipo.ts";
export { codigoDelPaso, deBase32, pasoDe } from "./segundo-paso.ts";
export type { DependenciasDeTrabajosDeIdentidad, TrabajoDeIdentidad } from "./trabajos.ts";
export { trabajosDeIdentidad } from "./trabajos.ts";
export { lectorConSuNegocio } from "./unico-negocio.ts";
