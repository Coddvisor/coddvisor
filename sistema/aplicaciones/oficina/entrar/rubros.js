// @ts-check
// Lo que decide «Abra su negocio» sobre los rubros: qué lista se muestra según
// la respuesta del RUC, qué rubro sigue elegido al cambiar de lista, cuándo se
// ve «¿A qué se dedica?» y qué texto se manda. Es una pieza pura, como
// roles.js: recibe los datos y no toca la página, para que las pruebas la
// puedan llamar sin navegador.
//
// Nada fijo: las listas y lo que cada rubro permite llegan del servicio
// (pideDetalle, un dato del catálogo de la base). Aquí no se nombra ningún rubro.

/**
 * Un rubro para mostrar: su código, la clave de su nombre en el catálogo de
 * textos y si deja escribir a qué se dedica.
 * @typedef {{ respuesta: string, clave: string, pideDetalle: boolean }} Opcion
 */

/**
 * Las dos listas de rubros, cada una en el orden que tiene el país.
 * @typedef {{ conRuc: Opcion[], sinRuc: Opcion[] }} ListasDeRubros
 */

/**
 * Las opciones de un catálogo que tienen su nombre en el catálogo de textos. Una
 * sin nombre no se muestra: sería un código suelto en la pantalla. Cada una dice
 * si deja escribir a qué se dedica; un servicio de antes no lo dice, y entonces no.
 * @param {unknown} lista
 * @param {string} familia el comienzo de la clave de su nombre, como «rubro.»
 * @param {(clave: string) => boolean} hayTexto
 * @returns {Opcion[]}
 */
export function opcionesDe(lista, familia, hayTexto) {
  const filas = Array.isArray(lista) ? lista.filter((o) => o !== null && typeof o === "object") : [];
  return filas
    .map((o) => ({ codigo: String(o.codigo ?? ""), pideDetalle: o.pideDetalle === true }))
    .filter((o) => o.codigo !== "" && hayTexto(`${familia}${o.codigo}`))
    .map((o) => ({ respuesta: o.codigo, clave: `${familia}${o.codigo}`, pideDetalle: o.pideDetalle }));
}

/**
 * Las dos listas de rubros que mandó el servicio. Un servicio de antes manda solo
 * «rubros», la de siempre: sirve para las dos respuestas.
 * @param {{ rubros: unknown, rubrosSinIdentificador: unknown }} opciones
 * @param {(clave: string) => boolean} hayTexto
 * @returns {ListasDeRubros}
 */
export function listasDeRubros(opciones, hayTexto) {
  const conRuc = opcionesDe(opciones.rubros, "rubro.", hayTexto);
  const sinRuc = Array.isArray(opciones.rubrosSinIdentificador) ? opcionesDe(opciones.rubrosSinIdentificador, "rubro.", hayTexto) : conRuc;
  return { conRuc, sinRuc };
}

/**
 * La lista que toca según la respuesta del RUC. Sin respuesta todavía, o con RUC,
 * la de quien tiene RUC.
 * @param {ListasDeRubros} listas
 * @param {boolean} sinRuc si contestó que todavía no tiene RUC
 * @returns {Opcion[]}
 */
export function rubrosQueTocan(listas, sinRuc) {
  return sinRuc ? listas.sinRuc : listas.conRuc;
}

/**
 * El rubro que sigue elegido con la lista que se muestra: el mismo si está en
 * ella; si no, ninguno («»), y la persona elige otra vez.
 * @param {readonly Opcion[]} lista
 * @param {string} rubro el elegido hasta ahora, o «» si no eligió
 * @returns {string}
 */
export function rubroQueSigue(lista, rubro) {
  return lista.some((o) => o.respuesta === rubro) ? rubro : "";
}

/**
 * Si se ve el campo «¿A qué se dedica?»: el rubro elegido está en la lista que
 * se muestra y deja escribirlo.
 * @param {readonly Opcion[]} lista
 * @param {string} rubro
 * @returns {boolean}
 */
export function seVeElDetalle(lista, rubro) {
  return lista.find((o) => o.respuesta === rubro)?.pideDetalle === true;
}

/**
 * Lo que se manda como «detalle»: lo escrito, tal cual, solo si el campo se ve
 * y escribió algo más que espacios; si no, null. Si escribió y después eligió
 * un rubro que no lo permite, no se manda. El servicio lo vuelve a revisar.
 * @param {readonly Opcion[]} lista
 * @param {string} rubro
 * @param {string} escrito lo que tiene el campo
 * @returns {string | null}
 */
export function detalleQueSeManda(lista, rubro, escrito) {
  return seVeElDetalle(lista, rubro) && escrito.trim().length > 0 ? escrito : null;
}

/**
 * Cuántos caracteres tiene un texto, como los cuenta la base: una letra con su
 * tilde aparte o un emoji cuentan como allá, no como unidades de UTF-16.
 * @param {string} t
 * @returns {number}
 */
export const largoDe = (t) => Array.from(t).length;

/**
 * Si lo escrito es más corto que el mínimo: tiene algo, pero no alcanza. Vacío
 * no es corto, porque el texto es opcional.
 * @param {string} escrito
 * @param {number} minimo
 * @returns {boolean}
 */
export function detalleCorto(escrito, minimo) {
  const largo = largoDe(escrito.trim());
  return largo > 0 && largo < minimo;
}
