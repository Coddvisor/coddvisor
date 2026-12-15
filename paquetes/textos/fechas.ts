// Las fechas, escritas con el patrón del país, que llega como dato (EX-19): en el
// Perú, «19/11/2026»; en Chile, «19-11-2026». Junto a un registro, «Hoy» y
// «Ayer», contados con el día del local en su zona horaria, nunca con la hora del
// aparato. La zona y «ahora» llegan como datos: quien llama sabe de qué local es
// y qué hora es. Una frase con fecha tiene una clave para cada caso: aquí se elige
// la clave entera, nunca se pega un pedazo.
//
// Promete: Intl solo dice el año, el mes, el día, la hora y el minuto en la zona
// del local (con el reloj de 24 horas y las cifras de siempre); cada parte se
// revisa como dígitos, y el orden y los separadores salen del formato del país
// («La app arranca», decisión 4). No elige el patrón por el idioma del aparato,
// que cambia con la versión de Android. No importa ningún catálogo: la frase la
// pone quien llama (conFecha recibe su `texto`), y así la app no carga lo de otros.
import type { FormatoDePais } from "./formato-de-pais.ts";

/** Un instante: el texto ISO que manda el servidor, o una fecha ya leída. */
export type Instante = string | Date;

/** Qué día es un instante frente a hoy, en la zona del local. */
export type Dia = "hoy" | "ayer" | "otro";

const aFecha = (instante: Instante): Date =>
  instante instanceof Date ? instante : new Date(instante);

/** Las cinco partes de un instante en una zona, ya revisadas como cifras. */
interface Partes {
  readonly anio: string;
  readonly mes: string;
  readonly dia: string;
  readonly hora: string;
  readonly minuto: string;
}

/**
 * Los formateadores, uno por zona, guardados: armar uno cuesta mucho más que
 * usarlo, y una lista de mensajes formatea cientos de fechas por vuelta (EX-20).
 * El idioma solo manda en cómo viene la lista de partes, no en lo que se escribe.
 */
const guardados = new Map<string, Intl.DateTimeFormat>();
function formateador(zona: string): Intl.DateTimeFormat {
  let f = guardados.get(zona);
  if (f === undefined) {
    f = new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      numberingSystem: "latn",
      timeZone: zona,
    });
    guardados.set(zona, f);
  }
  return f;
}

const SOLO_CIFRAS = /^\d{1,4}$/;

/** Las partes del instante en la zona del local. Una parte que no son cifras es un error. */
function partesEn(instante: Instante, zona: string): Partes {
  const dadas = formateador(zona).formatToParts(aFecha(instante));
  const parte = (tipo: Intl.DateTimeFormatPartTypes, largo: number): string => {
    const valor = dadas.find((p) => p.type === tipo)?.value ?? "";
    if (!SOLO_CIFRAS.test(valor)) {
      throw new RangeError(`Intl no dio cifras para «${tipo}» en la zona «${zona}»: «${valor}».`);
    }
    return valor.padStart(largo, "0");
  };
  return {
    anio: parte("year", 4),
    mes: parte("month", 2),
    dia: parte("day", 2),
    hora: parte("hour", 2),
    minuto: parte("minute", 2),
  };
}

/** El día de un instante en una zona horaria, como AAAA-MM-DD: para comparar días, no para mostrar. */
export function diaEn(instante: Instante, zona: string): string {
  const { anio, mes, dia } = partesEn(instante, zona);
  return `${anio}-${mes}-${dia}`;
}

/** El día anterior a un AAAA-MM-DD, contado en el calendario: cruza meses y años. */
function diaAnterior(dia: string): string {
  const [ano = 0, mes = 1, d = 1] = dia.split("-").map(Number);
  // Date.UTC trata los años 0 a 99 como 1900 a 1999: el año se pone aparte.
  const fecha = new Date(0);
  fecha.setUTCFullYear(ano, mes - 1, d - 1);
  return fecha.toISOString().slice(0, 10);
}

/** Si el instante cae hoy, ayer u otro día, en la zona del local. `ahora` llega como dato. */
export function cualDia(instante: Instante, zona: string, ahora: Instante): Dia {
  const dia = diaEn(instante, zona);
  const hoy = diaEn(ahora, zona);
  if (dia === hoy) return "hoy";
  return dia === diaAnterior(hoy) ? "ayer" : "otro";
}

/**
 * «09/12/2026»: día, mes y año en el orden y con el separador del país, en la
 * zona del local. Para lo que se lee otro día o fuera de un registro.
 */
export function fechaCompleta(instante: Instante, zona: string, formato: FormatoDePais): string {
  const partes = partesEn(instante, zona);
  return formato.fecha.orden.map((parte) => partes[parte]).join(formato.fecha.separador);
}

/** «23:30», en la zona del local. */
export function hora(instante: Instante, zona: string): string {
  const { hora: h, minuto } = partesEn(instante, zona);
  return `${h}:${minuto}`;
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

/** La frase de una clave con sus datos puestos: el `texto` del catálogo de quien llama. */
export type Texto = (clave: string, datos?: Readonly<Record<string, string>>) => string;

/**
 * La frase entera del caso que toca, con {fecha} y {hora} puestas en la zona
 * del local, además de los otros datos de la frase.
 */
export function conFecha(
  texto: Texto,
  claves: ClavesDeFecha,
  instante: Instante,
  zona: string,
  formato: FormatoDePais,
  ahora: Instante,
  datos: Readonly<Record<string, string>> = {},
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
    fecha: fechaCompleta(instante, zona, formato),
    hora: hora(instante, zona),
  });
}

/** Hoy en la zona del local, como AAAA-MM-DD: el primer día que se puede elegir en un campo de fecha. */
export function hoyEn(zona: string, ahora: Instante): string {
  return diaEn(ahora, zona);
}
