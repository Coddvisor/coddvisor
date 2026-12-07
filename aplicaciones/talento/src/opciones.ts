// Cómo se dice una opción de sueldo en una frase: el monto con su unidad («S/ 1,300.00
// al mes») y las horas con las personas que busca, con su plural. Las frases son del
// catálogo, con huecos; nunca se arman pegando pedazos.
import type { Opcion } from "@coddvisor/empleo/contratos";
import { existe, IDIOMA, texto } from "@coddvisor/textos";
import { monto } from "./formato.ts";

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
  una: "talento.publico.horas_y_personas.una",
  varias: "talento.publico.horas_y_personas.varias",
} as const;
type DeOpcion = Pick<Opcion, "sueldo" | "moneda" | "unidad" | "horasPorSemana" | "personas">;

/** «S/ 1,300.00 al mes», o null si falta el sueldo o la unidad. */
export function sueldoDeOpcion(o: DeOpcion): string | null {
  if (o.sueldo === null || o.unidad === null) return null;
  const enFrase = EN_FRASE[o.unidad];
  return texto("talento.publico.sueldo", {
    monto: monto(o.sueldo, o.moneda),
    unidad: texto(enFrase && existe(enFrase) ? enFrase : `talento.unidades.${o.unidad}`),
  });
}

/** «48 horas por semana, para 2 personas», o null si faltan las horas. */
export function detalleDeOpcion(o: DeOpcion): string | null {
  if (o.horasPorSemana === null) return null;
  const horas = String(o.horasPorSemana);
  if (o.personas === null) return texto("talento.publico.horas", { horas });
  const forma = PLURAL.select(o.personas) === "one" ? "una" : "varias";
  return texto(PERSONAS[forma], {
    horas,
    personas: String(o.personas),
  });
}

/** La opción entera en una frase, con lo que tenga. Vacía si no tiene nada. */
export function resumenDeOpcion(o: DeOpcion): string {
  const sueldo = sueldoDeOpcion(o);
  const detalle = detalleDeOpcion(o);
  if (sueldo && detalle) return texto("talento.publico.opcion", { sueldo, detalle });
  return sueldo ?? detalle ?? "";
}
