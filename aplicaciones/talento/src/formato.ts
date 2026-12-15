// Cómo se muestran los montos y las fechas: con el idioma del catálogo y la
// moneda del dato, nunca escritas a mano. El monto llega como texto exacto y
// así se formatea, sin pasar por un número de coma flotante. Las fechas siguen
// EX-19: «09/12/2026», y junto a un registro «Hoy» o «Ayer», contados en la
// zona del local, nunca con la hora del aparato.
import {
  type ClavesDeFecha,
  conFecha,
  fechaCompleta,
  formatoDe,
  hoyEn,
  IDIOMA,
} from "@coddvisor/textos";
import { paisDelCatalogo, zonaDelDia } from "./pais.ts";

/** Cómo escribe su país las fechas: el formato del país del catálogo, como dato. */
const formatoDelPais = () => formatoDe(paisDelCatalogo());

export function monto(valor: string, moneda: string): string {
  return new Intl.NumberFormat(IDIOMA, { style: "currency", currency: moneda }).format(
    valor as unknown as number,
  );
}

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

/** Un número para leer («1,000»), con el formateador del idioma. */
export function numero(n: number): string {
  return new Intl.NumberFormat(IDIOMA).format(n);
}
