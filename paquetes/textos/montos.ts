// Leer el monto que escribe una persona (EX-13): «35», «35.50», «S/ 35.50»,
// «35,50» o «1,234.50». Los separadores salen del formateador del idioma, no
// del código: en es-PE, el punto separa los decimales y la coma los miles. Una
// sola coma seguida de pocas cifras se lee como decimales, porque así lo
// escribe mucha gente. Nunca redondea (RNF-INT-03): lo que no cabe en los
// decimales de la moneda se rechaza. Devuelve el monto con punto y sin miles,
// listo para dineroDesdePantalla del núcleo.
import { IDIOMA } from "./textos.ts";

/** Lo que hace falta saber de la moneda: sus decimales y el símbolo que puede venir escrito. */
export interface MonedaParaLeer {
  readonly decimales: number;
  readonly simbolo: string;
}

export type ErrorDeMonto = "vacio" | "formato_invalido" | "decimales_de_mas" | "cero";

export type MontoLeido =
  | { readonly ok: true; readonly value: string }
  | { readonly ok: false; readonly error: ErrorDeMonto };

function separadores(): { readonly decimal: string; readonly miles: string } {
  const partes = new Intl.NumberFormat(IDIOMA, { useGrouping: true }).formatToParts(1234.5);
  return {
    decimal: partes.find((p) => p.type === "decimal")?.value ?? ".",
    miles: partes.find((p) => p.type === "group")?.value ?? ",",
  };
}
const { decimal: DECIMAL, miles: MILES } = separadores();

const escapar = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Enteros con sus miles bien puestos: 1,234,567. */
const CON_MILES = new RegExp(`^[1-9][0-9]{0,2}(?:${escapar(MILES)}[0-9]{3})+$`);
const SIN_MILES = /^(?:0|[1-9][0-9]*)$/;

const mal = (error: ErrorDeMonto): MontoLeido => ({ ok: false, error });

export function leerMonto(texto: string, moneda: MonedaParaLeer): MontoLeido {
  let t = texto.replace(/\s+/g, "");
  if (moneda.simbolo !== "" && t.startsWith(moneda.simbolo)) t = t.slice(moneda.simbolo.length);
  if (t === "") return mal("vacio");

  let enteros: string;
  let fraccion = "";
  const ultimoDecimal = t.lastIndexOf(DECIMAL);
  if (ultimoDecimal >= 0) {
    enteros = t.slice(0, ultimoDecimal);
    fraccion = t.slice(ultimoDecimal + DECIMAL.length);
    if (fraccion === "" || !/^[0-9]+$/.test(fraccion)) return mal("formato_invalido");
  } else {
    // Sin el separador decimal, una sola coma con pocas cifras detrás son decimales:
    // «35,50». Con tres, son miles: «1,234».
    const partes = t.split(MILES);
    const ultima = partes.at(-1) ?? "";
    if (
      partes.length === 2 &&
      ultima.length >= 1 &&
      ultima.length <= Math.max(moneda.decimales, 2) &&
      ultima.length !== 3
    ) {
      enteros = partes[0] ?? "";
      fraccion = ultima;
      if (!/^[0-9]+$/.test(fraccion)) return mal("formato_invalido");
    } else {
      enteros = t;
    }
  }
  if (!SIN_MILES.test(enteros) && !CON_MILES.test(enteros)) return mal("formato_invalido");
  enteros = enteros.split(MILES).join("");
  if (fraccion.length > moneda.decimales) return mal("decimales_de_mas");
  if (!/[1-9]/.test(enteros + fraccion)) return mal("cero");
  return { ok: true, value: fraccion === "" ? enteros : `${enteros}.${fraccion}` };
}
