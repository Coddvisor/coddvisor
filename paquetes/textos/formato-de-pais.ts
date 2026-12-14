// Cómo escribe un país un importe y una fecha, como dato («La app arranca»,
// decisión 2). Cada país lo escribe en su paquete (paquetes/paises/<país>/
// formato.json); una herramienta los junta en un archivo generado de este
// paquete, y el formateador lo lee sin importar el paquete de ningún país (FR-01).
//
// Promete: leerFormatoDePais revisa la forma y devuelve el formato, o lanza con
// el país en el error: un formato mal escrito es un error de quien lo escribió,
// no de la dueña. Asume: el símbolo de cada moneda es del par país y moneda
// (en el Perú, los soles son «S/»), y vive aquí, en JSON, no en el código
// (VF-05).

import { MODOS_DE_REDONDEO, type ModoDeRedondeo } from "@coddvisor/nucleo";

/** Las partes de una fecha, en el orden en que el país las escribe. */
export type ParteDeFecha = "dia" | "mes" | "anio";

export interface FormatoDePais {
  /** Entre grupos de tres cifras: «,» en el Perú, «.» en Chile. */
  readonly separadorDeMiles: string;
  /** Entre los enteros y la fracción. */
  readonly separadorDecimal: string;
  /** Las plantillas, con {simbolo} y {numero}: «{simbolo} {numero}», «-{simbolo} {numero}». */
  readonly importe: { readonly positivo: string; readonly negativo: string };
  /** El símbolo de cada moneda que usa el país, por su código: { "PEN": "S/" }. */
  readonly simbolos: Readonly<Record<string, string>>;
  /** El orden de la fecha y su separador: día, mes y año con «/». */
  readonly fecha: { readonly orden: readonly ParteDeFecha[]; readonly separador: string };
  /** Cómo se redondea un importe al mostrarlo (paquetes/nucleo). */
  readonly redondeo: ModoDeRedondeo;
}

const PARTES: readonly ParteDeFecha[] = ["dia", "mes", "anio"];

function texto(valor: unknown): valor is string {
  return typeof valor === "string" && valor !== "";
}

function plantilla(valor: unknown): valor is string {
  return texto(valor) && valor.includes("{simbolo}") && valor.includes("{numero}");
}

/** El formato de un país, revisado. «pais» solo nombra el origen en el error. */
export function leerFormatoDePais(datos: unknown, pais: string): FormatoDePais {
  const falta = (que: string) =>
    new Error(`El formato del país «${pais}» ${que} (paquetes/paises/${pais}/formato.json).`);
  if (typeof datos !== "object" || datos === null) throw falta("no es un objeto");
  const { separadorDeMiles, separadorDecimal, importe, simbolos, fecha, redondeo } =
    datos as Record<string, unknown>;
  if (!texto(separadorDeMiles) || !texto(separadorDecimal)) {
    throw falta("no dice sus separadores");
  }
  if (separadorDeMiles === separadorDecimal) {
    throw falta("usa el mismo separador para los miles y los decimales");
  }
  const { positivo, negativo } = (importe ?? {}) as Record<string, unknown>;
  if (!plantilla(positivo) || !plantilla(negativo)) {
    throw falta("no tiene las plantillas del importe, con {simbolo} y {numero}");
  }
  if (typeof simbolos !== "object" || simbolos === null) throw falta("no dice sus símbolos");
  const deMonedas = Object.entries(simbolos as Record<string, unknown>);
  if (deMonedas.length === 0) throw falta("no dice el símbolo de ninguna moneda");
  for (const [codigo, simbolo] of deMonedas) {
    if (!/^[A-Z]{3}$/.test(codigo) || !texto(simbolo)) {
      throw falta("tiene un símbolo que no es de un código de moneda de tres mayúsculas");
    }
  }
  const { orden, separador } = (fecha ?? {}) as Record<string, unknown>;
  if (
    !Array.isArray(orden) ||
    orden.length !== PARTES.length ||
    !PARTES.every((p) => orden.includes(p)) ||
    !texto(separador)
  ) {
    throw falta("no dice el orden del día, el mes y el año, y su separador");
  }
  if (!MODOS_DE_REDONDEO.includes(redondeo as ModoDeRedondeo)) {
    throw falta(`no dice un modo de redondeo de la lista (${MODOS_DE_REDONDEO.join(", ")})`);
  }
  return Object.freeze({
    separadorDeMiles,
    separadorDecimal,
    importe: Object.freeze({ positivo, negativo }),
    simbolos: Object.freeze(Object.fromEntries(deMonedas as [string, string][])),
    fecha: Object.freeze({ orden: Object.freeze([...orden]) as ParteDeFecha[], separador }),
    redondeo: redondeo as ModoDeRedondeo,
  });
}
