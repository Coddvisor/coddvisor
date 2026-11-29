/**
 * La puerta del módulo de configuración. Hoy: lo que se puede elegir al abrir
 * un negocio (los rubros que se ofrecen en un país, con o sin número
 * tributario, y los regímenes tributarios de un país). El rubro elegido y lo
 * que la persona escribe al elegir «Otro» los anexa la base, con
 * configuracion.anotar_rubro y configuracion.anotar_detalle_del_rubro, dentro
 * de las puertas de identidad que abren el negocio: este módulo no los escribe
 * desde aquí.
 *
 * Después llegan los derechos del plan, los perfiles, las plantillas de rubro y
 * los campos propios (05-modulos.md).
 */
export { listarRegimenes, listarRubros, type RubroParaElegir } from "./datos/opciones.ts";
export { LIMITES as LIMITES_DE_CONFIGURACION } from "./limites.ts";
