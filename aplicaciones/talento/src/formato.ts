// Cómo se muestran los montos, los números y las fechas: con el formateador
// compartido de @coddvisor/textos, el formato del país del catálogo y la moneda
// del dato, nunca escritos a mano. El monto llega como texto exacto y así se
// formatea, sin pasar por un número de coma flotante. Las fechas siguen EX-19:
// «09/12/2026», y junto a un registro «Hoy» o «Ayer», contados en la zona del
// local, nunca con la hora del aparato.
import { dineroDesdeBase, monedaDesdeCatalogo } from "@coddvisor/nucleo";
import {
  type ClavesDeFecha,
  conFecha,
  conFechaEnPalabras as conFechaEnPalabrasDelCatalogo,
  fechaEnPalabras as enPalabras,
  fechaCompleta,
  formatoDe,
  hoyEn,
  IDIOMA,
  importe,
  numero as numeroDelFormato,
  type ParteDelImporte,
  partesDelImporte,
} from "@coddvisor/textos";
import { paisDelCatalogo, zonaDelDia } from "./pais.ts";

/** Cómo escribe su país las fechas: el formato del país del catálogo, como dato. */
const formatoDelPais = () => formatoDe(paisDelCatalogo());

/** La moneda en que paga el país del catálogo, o undefined si su formato no la dice. */
export const monedaDelPais = () => formatoDelPais().moneda;

/**
 * El monto y su moneda, para el formateador. El servidor manda el monto como texto
 * exacto y ya con los decimales de su moneda («1300.00», «1300»), y de ahí salen.
 */
function enDinero(valor: string, moneda: string) {
  const decimales = (valor.split(".")[1] ?? "").length;
  const laMoneda = monedaDesdeCatalogo(moneda, decimales);
  const elMonto = dineroDesdeBase(moneda, valor);
  if (!laMoneda.ok || !elMonto.ok) {
    // Sin el valor: es el sueldo de una persona y un error va a los registros.
    throw new TypeError(`Un monto en «${moneda}» no es uno que el servidor mande.`);
  }
  return [elMonto.value, laMoneda.value] as const;
}

/**
 * «S/ 1,300.00»: un monto con el formateador compartido, con el formato del
 * país y los decimales de su moneda.
 */
export const monto = (valor: string, moneda: string): string =>
  importe(...enDinero(valor, moneda), formatoDelPais());

/** El mismo monto en sus partes, en el orden del país, para la pieza que escribe grande solo la cifra. */
export const partesDelMonto = (valor: string, moneda: string): readonly ParteDelImporte[] =>
  partesDelImporte(...enDinero(valor, moneda), formatoDelPais());

/**
 * «09/12/2026»: la fecha completa. Para lo que no va junto a un registro (un
 * error, un enlace que se manda) y para lo que se lee otro día.
 */
export function fecha(iso: string, zona = zonaDelDia()): string {
  return fechaCompleta(iso, zona, formatoDelPais());
}

const DIA: ClavesDeFecha = {
  hoy: "talento.fecha.hoy",
  ayer: "talento.fecha.ayer",
  otro: "talento.fecha.otro",
};

/** En una tabla o junto a un registro: «Hoy», «Ayer» o «09/12/2026». */
export function dia(iso: string, zona = zonaDelDia()): string {
  return conFecha(DIA, iso, zona, formatoDelPais(), new Date());
}

/** Una frase con fecha junto a un registro: la clave entera del caso, con {fecha} puesta. */
export function frase(
  claves: ClavesDeFecha,
  iso: string,
  datos: Readonly<Record<string, string>> = {},
  zona = zonaDelDia(),
): string {
  return conFecha(claves, iso, zona, formatoDelPais(), new Date(), datos);
}

/** «lunes 25 de enero», con el año si no es el actual: dentro de una frase, como la maqueta (EX-19). */
export const fechaEnPalabras = (iso: string, zona = zonaDelDia()): string =>
  enPalabras(iso, zona, new Date());

/** Lo mismo sola, en una tabla o una ficha: «Hoy», «Ayer» o «Lunes 25 de enero». */
export function diaEnPalabras(iso: string, zona = zonaDelDia()): string {
  const dicho = conFechaEnPalabrasDelCatalogo(DIA, iso, zona, new Date());
  return dicho.charAt(0).toLocaleUpperCase(IDIOMA) + dicho.slice(1);
}

/** Una frase con la fecha en palabras: «Venció hoy», «Venció el domingo 27 de diciembre». */
export const fraseEnPalabras = (claves: ClavesDeFecha, iso: string, zona = zonaDelDia()): string =>
  conFechaEnPalabrasDelCatalogo(claves, iso, zona, new Date());

/** Varios nombres en una frase («Cocina, Caja y Reparto»), con la conjunción del idioma. */
export function lista(nombres: readonly string[]): string {
  return new Intl.ListFormat(IDIOMA, { type: "conjunction" }).format(nombres);
}

const MOMENTO: ClavesDeFecha = {
  hoy: "talento.momento.hoy",
  ayer: "talento.momento.ayer",
  otro: "talento.momento.otro",
};

/**
 * Cuándo pasó o pasa algo, con su hora: «Hoy, 10:30», «Ayer, 23:30» o
 * «08/12/2026, 17:15». Una entrevista pasa su zona, la de su local: es la
 * hora a la que la persona tiene que estar allá.
 */
export function momento(iso: string, zona = zonaDelDia()): string {
  return conFecha(MOMENTO, iso, zona, formatoDelPais(), new Date());
}

/** Hoy, como AAAA-MM-DD en la zona del local, para el primer día que se puede elegir en un campo de fecha. */
export function hoy(zona = zonaDelDia()): string {
  return hoyEn(zona, new Date());
}

/** Cuántos días pasaron desde un instante, contados por el calendario del local: lo de anoche es de hace uno. */
export const diasDesde = (iso: string, zona = zonaDelDia()): number =>
  Math.round((Date.parse(hoy(zona)) - Date.parse(hoyEn(zona, new Date(iso)))) / 86_400_000);

/** El día de hoy más tantos días, como lo pide un campo de fecha. */
export const enDias = (dias: number): string =>
  new Date(Date.parse(hoy()) + dias * 86_400_000).toISOString().slice(0, 10);

/** Un número para leer («1,000»), con el formateador compartido. */
export function numero(n: number): string {
  return numeroDelFormato(n, formatoDelPais());
}
