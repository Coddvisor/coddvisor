// Las frases de una opción de sueldo, con el monto escrito como en el país de
// quien mira. Las frases viven en @coddvisor/empleo: el servidor dice las mismas
// en la cabecera de un enlace compartido (RF-TAL-31).
import {
  type DeOpcion,
  detalleEnFrase,
  opcionEnFrase,
  sueldoEnFrase,
  sueldoEnPartes,
} from "@coddvisor/empleo/contratos/frases";
import { monto, partesDelMonto } from "./formato.ts";

/**
 * El sueldo de una opción en sus dos partes, para mostrarlas aparte, como la cifra grande de una tarjeta
 * y su unidad al lado: «S/ 1,300.00» y «al mes». Null si falta el sueldo o la unidad.
 */
export const partesDelSueldo = (o: DeOpcion): { monto: string; unidad: string } | null =>
  sueldoEnPartes(o, monto);

/** El mismo sueldo para la pieza Cifra, que escribe grande solo los enteros: su número, en partes, y su unidad. */
export function cifraDelSueldo(o: DeOpcion) {
  const partes = sueldoEnPartes(o, partesDelMonto);
  return partes && { numero: partes.monto, unidad: partes.unidad };
}

/** «S/ 1,300.00 al mes», o null si falta el sueldo o la unidad. */
export const sueldoDeOpcion = (o: DeOpcion): string | null => sueldoEnFrase(o, monto);

/** «48 horas por semana, en 6 días, para 2 personas», o null si faltan las horas. */
export const detalleDeOpcion = detalleEnFrase;

/** La opción entera en una frase, con lo que tenga. Vacía si no tiene nada. */
export const resumenDeOpcion = (o: DeOpcion): string => opcionEnFrase(o, monto);
