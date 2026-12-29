// Cómo escribe un país un importe y una fecha, y con qué empieza el número de
// una empresa, como dato («La app arranca», decisión 2). Cada país lo escribe en su paquete (paquetes/paises/<país>/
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
  /**
   * La moneda en que el país paga, con sus decimales: para mostrar un monto que todavía no llegó del
   * servidor, como la muestra de un aviso mientras se escribe. Un país que no la dice no la muestra.
   */
  readonly moneda?: { readonly codigo: string; readonly decimales: number } | undefined;
  /**
   * Con qué cifras empieza el número tributario de una empresa: para mostrar, mientras se escribe, si el
   * negocio es de una empresa o de una persona. Un país que no lo dice no muestra la diferencia.
   */
  readonly prefijoDeEmpresa?: string | undefined;
  /** El código del país en un teléfono, con su +: va delante del campo del celular y no se guarda. */
  readonly prefijoTelefonico?: string | undefined;
  /**
   * Desde qué hora se saluda con «buenos días», «buenas tardes» y «buenas noches», de 0 a 23 (RF-TAL-58). De la
   * noche a la mañana siguiente es noche. Un país que no lo dice saluda sin la hora.
   */
  readonly saludo?:
    | { readonly dia: number; readonly tarde: number; readonly noche: number }
    | undefined;
  /** El orden de la fecha y su separador: día, mes y año con «/». */
  readonly fecha: { readonly orden: readonly ParteDeFecha[]; readonly separador: string };
  /** Cómo se redondea un importe al mostrarlo (paquetes/nucleo). */
  readonly redondeo: ModoDeRedondeo;
}

const PARTES: readonly ParteDeFecha[] = ["dia", "mes", "anio"];

function texto(valor: unknown): valor is string {
  return typeof valor === "string" && valor !== "";
}

/** Una plantilla lleva {simbolo} y {numero} una vez cada uno: más de una dejaría una llave en pantalla. */
function plantilla(valor: unknown): valor is string {
  return (
    texto(valor) && valor.split("{simbolo}").length === 2 && valor.split("{numero}").length === 2
  );
}

/** Un separador que es una cifra haría que 5.00 se leyera 5050. */
const SIN_CIFRAS = /^\P{Nd}+$/u;
function separador(valor: unknown): valor is string {
  return texto(valor) && SIN_CIFRAS.test(valor);
}

const hora = (v: unknown): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 23;

/** El formato de un país, revisado. «pais» solo nombra el origen en el error. */
export function leerFormatoDePais(datos: unknown, pais: string): FormatoDePais {
  const falta = (que: string) =>
    new Error(`El formato del país «${pais}» ${que} (paquetes/paises/${pais}/formato.json).`);
  if (typeof datos !== "object" || datos === null) throw falta("no es un objeto");
  const {
    separadorDeMiles,
    separadorDecimal,
    importe,
    simbolos,
    prefijoDeEmpresa,
    prefijoTelefonico,
    saludo,
    fecha,
    redondeo,
  } = datos as Record<string, unknown>;
  if (!separador(separadorDeMiles) || !separador(separadorDecimal)) {
    throw falta("no dice sus separadores, o uno de ellos tiene una cifra");
  }
  if (separadorDeMiles === separadorDecimal) {
    throw falta("usa el mismo separador para los miles y los decimales");
  }
  const { positivo, negativo } = (importe ?? {}) as Record<string, unknown>;
  if (!plantilla(positivo) || !plantilla(negativo)) {
    throw falta("no tiene las plantillas del importe, con {simbolo} y {numero} una vez cada uno");
  }
  if (positivo === negativo) {
    throw falta(
      "escribe igual un importe positivo y uno negativo: un negativo se leería como positivo",
    );
  }
  if (typeof simbolos !== "object" || simbolos === null) throw falta("no dice sus símbolos");
  const deMonedas = Object.entries(simbolos as Record<string, unknown>);
  if (deMonedas.length === 0) throw falta("no dice el símbolo de ninguna moneda");
  for (const [codigo, simbolo] of deMonedas) {
    if (!/^[A-Z]{3}$/.test(codigo) || !texto(simbolo)) {
      throw falta("tiene un símbolo que no es de un código de moneda de tres mayúsculas");
    }
  }
  const moneda = (datos as Record<string, unknown>).moneda;
  let delPais: FormatoDePais["moneda"];
  if (moneda !== undefined) {
    const { codigo, decimales } = (moneda ?? {}) as Record<string, unknown>;
    if (
      typeof codigo !== "string" ||
      !deMonedas.some(([c]) => c === codigo) ||
      typeof decimales !== "number" ||
      !Number.isInteger(decimales) ||
      decimales < 0 ||
      decimales > 4
    ) {
      throw falta("dice una moneda que no tiene símbolo, o sus decimales no son de 0 a 4");
    }
    delPais = Object.freeze({ codigo, decimales });
  }
  if (
    prefijoDeEmpresa !== undefined &&
    !(typeof prefijoDeEmpresa === "string" && /^\d+$/.test(prefijoDeEmpresa))
  ) {
    throw falta("dice con qué empieza el número de una empresa, y no son solo cifras");
  }
  if (
    prefijoTelefonico !== undefined &&
    !(typeof prefijoTelefonico === "string" && /^\+\d{1,4}$/.test(prefijoTelefonico))
  ) {
    throw falta("dice un código telefónico que no es un + y de una a cuatro cifras");
  }
  let horas: FormatoDePais["saludo"];
  if (saludo !== undefined) {
    const { dia, tarde, noche } = (saludo ?? {}) as Record<string, unknown>;
    if (!hora(dia) || !hora(tarde) || !hora(noche) || !(dia < tarde && tarde < noche)) {
      throw falta("no dice las horas del saludo, de 0 a 23 y en orden: día, tarde y noche");
    }
    horas = Object.freeze({ dia, tarde, noche });
  }
  const { orden, separador: separadorDeFecha } = (fecha ?? {}) as Record<string, unknown>;
  if (
    !Array.isArray(orden) ||
    orden.length !== PARTES.length ||
    !PARTES.every((p) => orden.includes(p)) ||
    !separador(separadorDeFecha)
  ) {
    throw falta("no dice el orden del día, el mes y el año, y su separador (sin cifras)");
  }
  if (!MODOS_DE_REDONDEO.includes(redondeo as ModoDeRedondeo)) {
    throw falta(`no dice un modo de redondeo de la lista (${MODOS_DE_REDONDEO.join(", ")})`);
  }
  return Object.freeze({
    separadorDeMiles,
    separadorDecimal,
    importe: Object.freeze({ positivo, negativo }),
    simbolos: Object.freeze(Object.fromEntries(deMonedas as [string, string][])),
    fecha: Object.freeze({
      orden: Object.freeze([...orden]) as ParteDeFecha[],
      separador: separadorDeFecha,
    }),
    redondeo: redondeo as ModoDeRedondeo,
    ...(delPais ? { moneda: delPais } : {}),
    ...(prefijoDeEmpresa ? { prefijoDeEmpresa } : {}),
    ...(prefijoTelefonico ? { prefijoTelefonico } : {}),
    ...(horas ? { saludo: horas } : {}),
  });
}
