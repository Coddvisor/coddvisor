// Lo que suma el sistema de gestión a la app del servidor: los medios de cobro,
// los módulos que se apagan y lo que recibe un negocio al entrar a él. Aquí se
// conectan los módulos que no se conocen entre sí: identidad no sabe que
// tesorería existe (plan de los medios de cobro, «Los medios nacen en la misma
// transacción»).
import type { AlEntrarAlNegocio } from "@coddvisor/identidad/servidor";

/**
 * Le da al negocio los módulos y los medios de fábrica de su plan, y los
 * tiempos de la sesión de cada rol (RF-NEG-13). Las tres puertas se repiten sin
 * daño: el que nació en Talento recibe lo suyo la primera vez que se lo elige
 * aquí.
 */
export const darLoDeFabrica: AlEntrarAlNegocio = async (tx) => {
  await tx.consultar("select configuracion.sembrar_modulos()");
  await tx.consultar("select tesoreria.sembrar_medios()");
  await tx.consultar("select identidad.sembrar_tiempos_de_sesion()");
};
