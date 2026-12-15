/**
 * La puerta del módulo de la comunidad: lo único que otros importan (FR-02).
 * Lee lo que la comunidad muestra y llama a sus puertas de la base, firmadas
 * como el servicio. Las páginas las arma el servicio
 * (aplicaciones/servicio/comunidad/).
 */
export { LIMITES_DE_LA_COMUNIDAD } from "./limites.ts";
export {
  escribirCursor, leerCursor, leerCursorDeLaVista, leerVista, TOPE_DEL_INSTANTE_US, VISTA_POR_OMISION, VISTAS, type Cursor, type Vista,
} from "./dominio/vistas.ts";
export { armarHilo, type RamaDelHilo, type RespuestaDelHilo } from "./dominio/hilo.ts";
export { verificadaDesde, type FuenteDelSello, type ProcedenciaDelSello } from "./dominio/sello.ts";
export { negocioJuntoASusEspacios, type LoQueDiceUnEspacio, type NegocioDescrito } from "./dominio/negocio.ts";
export {
  buscar, espaciosDeCadaPerfil, leerHilo, listarEspacios, listarHilos, listarParaElMapa, permiteLeer, zonaDelPais,
  type Alcance, type Autor, type Autoria, type Encontradas, type Espacio, type EspacioDeLaPublicacion, type FirmaDeGuia, type FuenteLeida, type HiloEnLista, type HiloLeido,
  type LoDelMapa,
  type PrimeraRespuesta,
  type Origen, type PaginaDeHilos, type Procedencia, type PublicacionDelHilo, type RespuestaLeida, type TipoDeEspacio,
  type TipoDePublicacion,
} from "./datos/lectura.ts";
export {
  casos, perfilDeLaCuenta, presentaciones, sacarUnaDeLaTanda, type Caso, type PerfilDeLaCuenta, type Presentacion,
} from "./datos/puertas.ts";
export {
  apartarDeGuia, copiasEnCirculacion, quitarDeGuia, recibirDeGuia, tambienDeGuia, terminarLaCopia, tomarLaCopia, type CopiaTomada, type PreguntaDelSitio,
} from "./datos/copia.ts";
