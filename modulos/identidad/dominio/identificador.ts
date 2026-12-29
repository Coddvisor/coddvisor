// Revisar el identificador tributario con la regla del país del negocio.
// Regla pura: sin red ni base. El país llega como dato; aquí no se nombra ninguno.
import type { ReglasDeIdentificadorPorPais } from "../contratos/identificador.ts";

/** Por qué no pasa: «mal_escrito» lo dice la regla del país; «pais_sin_regla», que el país no tiene una. */
export type RevisionPorPais =
  | { readonly pasa: true; readonly identificador: string }
  | { readonly pasa: false; readonly motivo: "mal_escrito" | "pais_sin_regla" };

/**
 * Pasa el identificador por la regla del país, y devuelve el identificador limpio.
 * Un país sin regla no pasa nada («pais_sin_regla»): cerrado por defecto, porque
 * el país lo manda quien pide y dejar pasar lo escrito tal cual sería la forma de
 * saltarse la regla de los demás.
 */
export function revisarIdentificador(
  reglas: ReglasDeIdentificadorPorPais,
  paisCodigo: string,
  escrito: string,
): RevisionPorPais {
  if (!Object.hasOwn(reglas, paisCodigo)) return { pasa: false, motivo: "pais_sin_regla" };
  const regla = reglas[paisCodigo];
  if (!regla) return { pasa: false, motivo: "pais_sin_regla" };
  const r = regla.revisar(escrito);
  return r.pasa ? r : { pasa: false, motivo: "mal_escrito" };
}

/**
 * Si el identificador es de una persona natural, con la regla de su país. Un país
 * sin regla responde que sí: mostrar menos es lo seguro (RF-TAL-04).
 */
export function esDePersonaNatural(
  reglas: ReglasDeIdentificadorPorPais,
  paisCodigo: string,
  identificador: string,
): boolean {
  if (!Object.hasOwn(reglas, paisCodigo)) return true;
  return reglas[paisCodigo]?.esDePersonaNatural(identificador) ?? true;
}
