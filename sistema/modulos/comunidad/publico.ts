/**
 * La puerta del módulo de la comunidad: lo único que otros importan (FR-02).
 * Lee lo que la comunidad muestra y llama a sus puertas de la base, firmadas
 * como el servicio. Las páginas las arma el servicio
 * (aplicaciones/servicio/comunidad/).
 */
export { LIMITES_DE_LA_COMUNIDAD } from "./limites.ts";
export { escribirCursor, leerCursor, leerVista, VISTA_POR_OMISION, VISTAS, type Cursor, type Vista } from "./dominio/vistas.ts";
export { armarHilo, type RamaDelHilo, type RespuestaDelHilo } from "./dominio/hilo.ts";
export {
  buscar, leerHilo, listarEspacios, listarHilos, permiteLeer, presentaciones,
  type Alcance, type Autor, type Autoria, type Espacio, type FirmaDeGuia, type HiloEnLista, type HiloLeido, type Origen,
  type PaginaDeHilos, type Presentacion, type Procedencia, type PublicacionDelHilo, type RespuestaLeida, type TipoDeEspacio,
  type TipoDePublicacion,
} from "./datos/lectura.ts";
export { casos, sacarUnaDeLaTanda, type Caso } from "./datos/puertas.ts";
