// Arma una entrada del paquete («La app arranca», decisión 12): los espacios del
// catálogo que le tocan y el formato de los países que le tocan. La web, la app y
// las pruebas son tres entradas con distintos espacios y países; nada más cambia.
import type { Dinero, Moneda } from "@coddvisor/nucleo";
import { crearCatalogo } from "./armar-catalogo.ts";
import {
  type ClavesDeFecha,
  conFecha,
  conFechaEnPalabras,
  fechaEnPalabras,
  type Instante,
} from "./fechas.ts";
import { formatearImporte, formatearNumero } from "./formato.ts";
import type { FormatoDePais } from "./formato-de-pais.ts";
import { IDIOMA } from "./idioma.ts";

/** La clave de lo que se ve cuando un dato falta: «—» (EX-19), en el espacio «formato». */
const CLAVE_DE_LO_QUE_FALTA = "formato.dato.falta";

/**
 * Lo que una entrada ofrece: el catálogo, el formato del país por su código, y el
 * importe, el número y la frase con fecha, con el catálogo y la raya de la entrada puestos.
 */
export function crearEntrada(
  espacios: readonly Readonly<Record<string, string>>[],
  formatos: Readonly<Record<string, FormatoDePais>>,
) {
  const catalogo = crearCatalogo(espacios);
  return {
    existe: catalogo.existe,
    texto: catalogo.texto,
    todas: catalogo.todas,
    /** El formato de un país, por su código («PE»). Un país que esta entrada no tiene es un error. */
    formatoDe(pais: string): FormatoDePais {
      const formato = formatos[pais.toUpperCase()];
      if (formato === undefined) {
        throw new Error(`No hay formato del país «${pais.toUpperCase()}» en esta entrada.`);
      }
      return formato;
    },
    /** Un importe con el formato del país; si falta, la raya del catálogo. */
    importe(importe: Dinero | null | undefined, moneda: Moneda, formato: FormatoDePais): string {
      return formatearImporte(importe, moneda, formato, catalogo.texto(CLAVE_DE_LO_QUE_FALTA));
    },
    /**
     * La frase con fecha de una clave entera del caso que toca («Hoy», «Ayer» o la
     * fecha), con el catálogo de esta entrada. La zona y «ahora» llegan como datos.
     */
    conFecha(
      claves: ClavesDeFecha,
      instante: Instante,
      zona: string,
      formato: FormatoDePais,
      ahora: Instante,
      datos: Readonly<Record<string, string>> = {},
    ): string {
      return conFecha(catalogo.texto, claves, instante, zona, formato, ahora, datos);
    },
    /** «lunes 25 de enero», con el año si no es el de «ahora», dentro de una frase (EX-19, en Talento). */
    fechaEnPalabras(instante: Instante, zona: string, ahora: Instante): string {
      return fechaEnPalabras(catalogo.texto, IDIOMA, instante, zona, ahora);
    },
    /** Como conFecha, con la fecha en palabras. */
    conFechaEnPalabras(
      claves: ClavesDeFecha,
      instante: Instante,
      zona: string,
      ahora: Instante,
    ): string {
      return conFechaEnPalabras(catalogo.texto, IDIOMA, claves, instante, zona, ahora);
    },
    /** Un entero con el formato del país; si falta, la raya del catálogo. */
    numero(valor: number | bigint | null | undefined, formato: FormatoDePais): string {
      return formatearNumero(valor, formato, catalogo.texto(CLAVE_DE_LO_QUE_FALTA));
    },
  };
}
