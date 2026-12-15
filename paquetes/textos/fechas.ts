// Las fechas, escritas por el formateador del idioma y el país (EX-19): en el
// Perú, «19/11/2026». Junto a un registro, «Hoy» y «Ayer», contados con el día
// del local en su zona horaria, nunca con la hora del aparato. Una frase con
// fecha tiene una clave para cada caso: aquí se elige la clave entera, nunca se
// pega un pedazo. La zona llega como dato: quien llama sabe de qué local es.
import { IDIOMA } from "./idioma.ts";
import { texto } from "./textos.ts";

/** Un instante: el texto ISO que manda el servidor, o una fecha ya leída. */
export type Instante = string | Date;

/** Qué día es un instante frente a hoy, en la zona del local. */
export type Dia = "hoy" | "ayer" | "otro";

const aFecha = (instante: Instante): Date =>
  instante instanceof Date ? instante : new Date(instante);

/**
 * Los formateadores, uno por forma y zona, guardados: armar uno cuesta mucho
 * más que usarlo, y una lista de mensajes formatea cientos de fechas por vuelta
 * (EX-20).
 */
const FORMAS = {
  dia: { year: "numeric", month: "2-digit", day: "2-digit", numberingSystem: "latn" },
  fecha: { day: "2-digit", month: "2-digit", year: "numeric" },
  hora: { hour: "2-digit", minute: "2-digit", hourCycle: "h23" },
} as const satisfies Record<string, Intl.DateTimeFormatOptions>;
const guardados = new Map<string, Intl.DateTimeFormat>();
function formateador(forma: keyof typeof FORMAS, zona: string): Intl.DateTimeFormat {
  const llave = `${forma}|${zona}`;
  let f = guardados.get(llave);
  if (f === undefined) {
    f = new Intl.DateTimeFormat(IDIOMA, { ...FORMAS[forma], timeZone: zona });
    guardados.set(llave, f);
  }
  return f;
}

/** El día de un instante en una zona horaria, como AAAA-MM-DD: para comparar días, no para mostrar. */
export function diaEn(instante: Instante, zona: string): string {
  const partes = formateador("dia", zona).formatToParts(aFecha(instante));
  const parte = (tipo: Intl.DateTimeFormatPartTypes) =>
    partes.find((p) => p.type === tipo)?.value ?? "";
  return `${parte("year")}-${parte("month")}-${parte("day")}`;
}

/** El día anterior a un AAAA-MM-DD, contado en el calendario: cruza meses y años. */
function diaAnterior(dia: string): string {
  const [ano = 0, mes = 1, d = 1] = dia.split("-").map(Number);
  return new Date(Date.UTC(ano, mes - 1, d - 1)).toISOString().slice(0, 10);
}

/** Si el instante cae hoy, ayer u otro día, en la zona del local. `ahora` llega como dato en las pruebas. */
export function cualDia(instante: Instante, zona: string, ahora: Instante = new Date()): Dia {
  const dia = diaEn(instante, zona);
  const hoy = diaEn(ahora, zona);
  if (dia === hoy) return "hoy";
  return dia === diaAnterior(hoy) ? "ayer" : "otro";
}

/** «09/12/2026»: día, mes y año, en la zona del local. Para lo que se lee otro día o fuera de un registro. */
export function fechaCompleta(instante: Instante, zona: string): string {
  return formateador("fecha", zona).format(aFecha(instante));
}

/** «23:30», en la zona del local. */
export function hora(instante: Instante, zona: string): string {
  return formateador("hora", zona).format(aFecha(instante));
}

/**
 * Las claves de una frase con fecha, una por caso. Sin clave para ayer, ayer
 * va con la de los demás días, con su fecha completa: sirve a lo que no puede
 * ser de ayer, como lo que vence y ya no se muestra vencido.
 */
export interface ClavesDeFecha {
  readonly hoy: string;
  readonly ayer?: string;
  readonly otro: string;
}

/**
 * La frase entera del caso que toca, con {fecha} y {hora} puestas en la zona
 * del local, además de los otros datos de la frase.
 */
export function conFecha(
  claves: ClavesDeFecha,
  instante: Instante,
  zona: string,
  datos: Readonly<Record<string, string>> = {},
  ahora: Instante = new Date(),
): string {
  const dia = cualDia(instante, zona, ahora);
  const clave =
    dia === "hoy"
      ? claves.hoy
      : dia === "ayer" && claves.ayer !== undefined
        ? claves.ayer
        : claves.otro;
  return texto(clave, {
    ...datos,
    fecha: fechaCompleta(instante, zona),
    hora: hora(instante, zona),
  });
}

/** Hoy en la zona del local, como AAAA-MM-DD: el primer día que se puede elegir en un campo de fecha. */
export function hoyEn(zona: string, ahora: Instante = new Date()): string {
  return diaEn(ahora, zona);
}
