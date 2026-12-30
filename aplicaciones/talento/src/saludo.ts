// El saludo del Inicio del negocio (RF-TAL-58): según la hora de su local y no la del celular, con las horas que dice
// el formato del país (paquetes/paises/<país>/formato.json). Un país que no las dice saluda sin la hora.
import { type FormatoDePais, formatoDe } from "@coddvisor/textos";
import { texto } from "@coddvisor/textos/negocio";
import { paisDelCatalogo } from "./pais.ts";

/** La primera palabra de un nombre, o null si no hay ninguna. */
export const primerNombre = (nombre: string | null): string | null =>
  nombre?.trim().split(/\s+/u)[0] || null;

/** Cada saludo, con el nombre y sin él. */
const SALUDOS = {
  dias: [
    "talento.inicio_del_negocio.saludo.dias",
    "talento.inicio_del_negocio.saludo.dias_sin_nombre",
  ],
  tardes: [
    "talento.inicio_del_negocio.saludo.tardes",
    "talento.inicio_del_negocio.saludo.tardes_sin_nombre",
  ],
  noches: [
    "talento.inicio_del_negocio.saludo.noches",
    "talento.inicio_del_negocio.saludo.noches_sin_nombre",
  ],
  sin_hora: [
    "talento.inicio_del_negocio.saludo.sin_hora",
    "talento.inicio_del_negocio.saludo.sin_hora_sin_nombre",
  ],
} as const;
type Momento = keyof typeof SALUDOS;

function momentoDelDia(horas: FormatoDePais["saludo"], zona: string, ahora: Date): Momento {
  if (!horas) return "sin_hora";
  const hora = Number(
    new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone: zona }).format(
      ahora,
    ),
  );
  // De la noche a la mañana siguiente es noche.
  if (hora < horas.dia || hora >= horas.noche) return "noches";
  return hora < horas.tarde ? "dias" : "tardes";
}

/** «Buenos días, Rosa»: con el primer nombre de la cuenta, si lo tiene. */
export function saludo({
  nombre,
  zona,
  ahora = new Date(),
  horas,
}: {
  readonly nombre: string | null;
  readonly zona: string;
  readonly ahora?: Date;
  readonly horas: FormatoDePais["saludo"];
}): string {
  const [conNombre, sinNombre] = SALUDOS[momentoDelDia(horas, zona, ahora)];
  const primero = primerNombre(nombre);
  return primero ? texto(conNombre, { nombre: primero }) : texto(sinNombre);
}

/** Las horas del saludo en el país del catálogo. */
export const horasDelSaludo = (): FormatoDePais["saludo"] => formatoDe(paisDelCatalogo()).saludo;
