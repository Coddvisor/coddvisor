// Una cantidad que viene de la política (las horas que el negocio ve el celular, los días para
// proponer una entrevista) puede ser uno. «1 horas» no se escribe: la frase en singular tiene su
// propia clave, y esta función elige entre las dos con la regla del plural del idioma
// (Intl.PluralRules), la misma que usa `opciones.ts`. Otro idioma con otra regla no cambia aquí.
import { IDIOMA } from "@coddvisor/textos";

const PLURAL = new Intl.PluralRules(IDIOMA);

/**
 * La clave de la frase en singular si la cantidad es uno; la del plural en cualquier otro caso.
 * La cantidad es un entero plano («7», 7): un valor vacío o con separador de miles («1,000») no es
 * un número y cae en el plural.
 */
export function claveSegunCantidad(
  cantidad: string | number,
  claves: { readonly una: string; readonly varias: string },
): string {
  return PLURAL.select(Number(cantidad)) === "one" ? claves.una : claves.varias;
}
