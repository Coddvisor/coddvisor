// Cómo se dice una opción de sueldo en una frase: el monto con su unidad («S/ 1,300.00
// al mes») y las horas, los días y las personas que busca, con su plural. Las frases son del
// catálogo, con huecos; nunca se arman pegando pedazos. Las dicen la web y la
// cabecera que el servidor arma para un enlace compartido (RF-TAL-31): cada uno
// pone cómo escribe el monto, con el país que le toca.
import { existe, IDIOMA, texto } from "@coddvisor/textos";
import type { Opcion } from "./aviso.ts";

const PLURAL = new Intl.PluralRules(IDIOMA);
// Cómo se dice cada unidad dentro de una frase («al mes»). Una unidad nueva del
// catálogo que no esté aquí se dice con su nombre.
const EN_FRASE: Readonly<Record<string, string>> = {
  hora: "talento.unidades_en_frase.hora",
  dia: "talento.unidades_en_frase.dia",
  semana: "talento.unidades_en_frase.semana",
  mes: "talento.unidades_en_frase.mes",
};
const PERSONAS = {
  una: "talento.publico.jornada_y_personas.una",
  varias: "talento.publico.jornada_y_personas.varias",
} as const;
const DIAS = {
  una: "talento.publico.jornada.un_dia",
  varias: "talento.publico.jornada.varios_dias",
} as const;
export type DeOpcion = Pick<Opcion, "sueldo" | "moneda" | "unidad" | "horasPorSemana"> & {
  /** Vacío cuando no se dice cuántas personas busca, como en un enlace. */
  readonly personas: number | null;
  /** Vacío en lo guardado o publicado antes de que se pidiera. */
  readonly diasPorSemana?: number | null;
};
const forma = (n: number) => (PLURAL.select(n) === "one" ? "una" : "varias");

/**
 * El sueldo de una opción en sus dos partes, para mostrarlas aparte, como la cifra grande de una tarjeta
 * y su unidad al lado: «S/ 1,300.00» y «al mes». Null si falta el sueldo o la unidad. El monto sale como
 * lo escriba quien llama: en una frase o en sus partes.
 */
export function sueldoEnPartes<Monto>(
  o: DeOpcion,
  monto: (valor: string, moneda: string) => Monto,
): { monto: Monto; unidad: string } | null {
  if (o.sueldo === null || o.unidad === null) return null;
  const enFrase = EN_FRASE[o.unidad];
  return {
    monto: monto(o.sueldo, o.moneda),
    unidad: texto(enFrase && existe(enFrase) ? enFrase : `talento.unidades.${o.unidad}`),
  };
}

/** «S/ 1,300.00 al mes», o null si falta el sueldo o la unidad. */
export function sueldoEnFrase(
  o: DeOpcion,
  monto: (valor: string, moneda: string) => string,
): string | null {
  const partes = sueldoEnPartes(o, monto);
  return partes ? texto("talento.publico.sueldo", partes) : null;
}

/** «48 horas por semana, en 6 días, para 2 personas», o null si faltan las horas. */
export function detalleEnFrase(o: DeOpcion): string | null {
  if (o.horasPorSemana === null) return null;
  const horas = String(o.horasPorSemana);
  const dias = o.diasPorSemana ?? null;
  const jornada =
    dias === null
      ? texto("talento.publico.horas", { horas })
      : texto(DIAS[forma(dias)], { horas, dias: String(dias) });
  if (o.personas === null) return jornada;
  return texto(PERSONAS[forma(o.personas)], { jornada, personas: String(o.personas) });
}

/** La opción entera en una frase, con lo que tenga. Vacía si no tiene nada. */
export function opcionEnFrase(
  o: DeOpcion,
  monto: (valor: string, moneda: string) => string,
): string {
  const sueldo = sueldoEnFrase(o, monto);
  const detalle = detalleEnFrase(o);
  if (sueldo && detalle) return texto("talento.publico.opcion", { sueldo, detalle });
  return sueldo ?? detalle ?? "";
}
