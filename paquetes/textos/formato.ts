// El formateador de importes y números («La app arranca», decisiones 2 y 3):
// escribe con el formato del país y la moneda, que le llegan como datos. Ni
// nombra un país ni escribe un símbolo, un separador o un decimal: todo sale del
// formato (paquetes/paises/<país>/formato.json, junto en lo generado) y de la
// moneda (nucleo.moneda). Cumple EX-19 y PL-04.
//
// Promete: un importe sale redondeado a los decimales de su moneda, con el modo
// del país y con enteros (paquetes/nucleo: partesParaMostrar), sin pasar por un
// número de coma flotante ni por Intl: así Hermes en Android y en iPhone escribe
// lo mismo que la web. Solo se muestra: cobrar y guardar siguen exactos. Lo que
// falta se ve como la raya que dice quien llama, que sale del catálogo.

import { type Dinero, type Moneda, partesParaMostrar } from "@coddvisor/nucleo";
import type { FormatoDePais } from "./formato-de-pais.ts";

/** Grupos de tres cifras desde la derecha, con el separador de miles del país. */
function agrupar(enteros: string, separador: string): string {
  return enteros.replace(/\B(?=(\d{3})+(?!\d))/g, separador);
}

/** Una letra al final del símbolo, como en un código de moneda («USD», «PEN»). */
const TERMINA_EN_LETRA = /\p{L}$/u;

/** Un pedazo de un importe ya escrito: qué es y cómo se lee. */
export interface ParteDelImporte {
  /** La «fraccion» lleva su separador («.00»); el «entero», los de miles («1,300»). */
  readonly tipo: "signo" | "simbolo" | "espacio" | "entero" | "fraccion";
  readonly texto: string;
}

/**
 * Un importe en sus partes, en el orden en que las escribe el país, para quien muestra la
 * cifra más grande que su moneda (EX-08). Juntas son el importe de `formatearImporte`:
 * quien las pinta no arma el importe ni supone la moneda delante.
 * Un monto de otra moneda que la dada es un error de quien programa.
 */
export function partesDelImporte(
  importe: Dinero,
  moneda: Moneda,
  formato: FormatoDePais,
): readonly ParteDelImporte[] {
  const partes = partesParaMostrar(importe, moneda, formato.redondeo);
  if (!partes.ok) throw new TypeError("El monto y la moneda dada no son de la misma moneda.");
  const { negativo, enteros, fraccion } = partes.value;
  const simbolo = formato.simbolos[moneda.codigo] ?? moneda.codigo;
  const plantilla = negativo ? formato.importe.negativo : formato.importe.positivo;
  // Un código pegado a la cifra se lee mal («PEN1.234,50»): se separa con un
  // espacio de no cortar, como lo hace Intl con un código de moneda.
  const pegado =
    TERMINA_EN_LETRA.test(simbolo) && plantilla.includes("{simbolo}{numero}")
      ? plantilla.replace("{simbolo}{numero}", "{simbolo} {numero}")
      : plantilla;
  return pegado
    .split(/(\{simbolo\}|\{numero\}|\s+)/)
    .filter((pedazo) => pedazo !== "")
    .flatMap((pedazo): ParteDelImporte[] => {
      if (pedazo === "{simbolo}") return [{ tipo: "simbolo", texto: simbolo }];
      if (pedazo !== "{numero}")
        return [{ tipo: pedazo.trim() === "" ? "espacio" : "signo", texto: pedazo }];
      const entero = {
        tipo: "entero",
        texto: agrupar(enteros, formato.separadorDeMiles),
      } as const;
      return fraccion === ""
        ? [entero]
        : [entero, { tipo: "fraccion", texto: formato.separadorDecimal + fraccion }];
    });
}

/**
 * Un importe como lo escribe el país: «S/ 1,234.50», «-S/ 1.01». Un negativo que
 * redondea a cero se ve sin signo. Una moneda que el formato no tiene se ve con
 * su código, separado de la cifra. Un dato que falta se ve como `sinDato`.
 * Un monto de otra moneda que la dada es un error de quien programa.
 */
export function formatearImporte(
  importe: Dinero | null | undefined,
  moneda: Moneda,
  formato: FormatoDePais,
  sinDato: string,
): string {
  if (importe === null || importe === undefined) return sinDato;
  return partesDelImporte(importe, moneda, formato)
    .map((p) => p.texto)
    .join("");
}

/**
 * Un entero para leer («1,234,567»), con los separadores del país. Solo enteros:
 * un conteo, una cantidad. Un decimal es un error de quien programa.
 */
export function formatearNumero(
  valor: number | bigint | null | undefined,
  formato: FormatoDePais,
  sinDato?: string,
): string {
  if (valor === null || valor === undefined) {
    if (sinDato === undefined) throw new TypeError("Falta lo que se ve cuando el dato falta.");
    return sinDato;
  }
  if (typeof valor === "number" && !Number.isInteger(valor)) {
    throw new RangeError("formatearNumero solo escribe enteros.");
  }
  const entero = BigInt(valor);
  const negativo = entero < BigInt(0);
  const cifras = (negativo ? -entero : entero).toString();
  return (negativo ? "-" : "") + agrupar(cifras, formato.separadorDeMiles);
}
