// Lo que el servidor usa de identidad: Better Auth configurado, el portero y
// las rutas. La web y la app no lo importan.
export type {
  Autenticacion,
  EntradaDeLaAplicacion,
  OpcionesDeAutenticacion,
} from "./autenticacion.ts";
export { crearAutenticacion } from "./autenticacion.ts";
export type { BaseDeLaApp, Portero, Transaccion } from "./portero.ts";
export { crearPortero, ESPERA_POR_UN_CANDADO } from "./portero.ts";
export { respuestaDeProblema } from "./problema.ts";
export { resumenDelFallo } from "./registro.ts";
export type { DependenciasDeIdentidad } from "./rutas.ts";
export { lectorDeSesion, rutasDeIdentidad } from "./rutas.ts";
export { codigoDelPaso, deBase32, pasoDe } from "./segundo-paso.ts";
