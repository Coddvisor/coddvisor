// @ts-check
// Lo que decide el inicio sobre «Proteja su negocio»: si toca mostrarlo ahora.
// Es una pieza pura, como entrar/rubros.js: recibe lo que dijo el servicio, la
// hora en que se tocó «Más tarde» y la de ahora, y no toca la página ni el
// navegador, para que las pruebas la puedan llamar sin él.
//
// Nada fijo: a quién se le recuerda y cada cuántos días lo dice el servicio, que
// lo lee de su catálogo en la base (identidad.recordatorio_de_app, por rol).

/**
 * Lo que manda el servicio con el inicio: si se recuerda, cada cuántos días y la
 * membresía con que la página guarda la hora de «Más tarde».
 * @typedef {{ recordar: boolean, cadaDias: number | null, membresia: string }} Proteccion
 */

/** Un día, en milisegundos: una constante del calendario, no un dato. */
export const MS_POR_DIA = 24 * 60 * 60 * 1000;

/**
 * La protección que mandó el servicio, si tiene la forma esperada. Un servicio
 * de antes no la manda: entonces no se recuerda nada.
 * @param {unknown} valor
 * @returns {Proteccion | null}
 */
export function proteccionDe(valor) {
  if (typeof valor !== "object" || valor === null) return null;
  const { recordar, cadaDias, membresia } = /** @type {Record<string, unknown>} */ (valor);
  if (typeof recordar !== "boolean" || typeof membresia !== "string" || membresia === "") return null;
  if (cadaDias !== null && (typeof cadaDias !== "number" || !Number.isInteger(cadaDias) || cadaDias < 1)) return null;
  return { recordar, cadaDias, membresia };
}

/**
 * Si toca mostrar el recordatorio: el servicio dice que se recuerda, y nunca se
 * tocó «Más tarde» o ya pasaron los días que manda el servicio.
 * @param {Proteccion | null} proteccion
 * @param {number | null} masTardeEn la hora de «Más tarde», en milisegundos, o null
 * @param {number} ahora en milisegundos
 */
export function tocaRecordar(proteccion, masTardeEn, ahora) {
  if (proteccion === null || !proteccion.recordar || proteccion.cadaDias === null) return false;
  return masTardeEn === null || ahora - masTardeEn >= proteccion.cadaDias * MS_POR_DIA;
}
