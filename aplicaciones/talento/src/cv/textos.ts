// RF-TAL-29 (R17, T2): las palabras del CV que el código necesita antes de que haya
// pantallas: los títulos del PDF y lo que se le dice a la persona cuando un tope
// frena un cambio. Todas salen del catálogo del CV (@coddvisor/textos/cv); aquí solo
// se elige la clave y se ponen los números que vienen de los topes.
import { aLetraDelPdf } from "./letra.ts";
import type { Motivo } from "./modelo.ts";
import type { Rotulos } from "./pdf.ts";
import topes from "./topes.json" with { type: "json" };

/** La función de textos de la entrada del CV (o de otra que tenga sus claves). */
export type Texto = (clave: string, datos?: Readonly<Record<string, string>>) => string;

/** Los títulos de las secciones del PDF. */
export function rotulosDelPdf(texto: Texto): Rotulos {
  return {
    celular: texto("talento.cv.pdf.celular"),
    busca: texto("talento.cv.pdf.busca"),
    horarios: texto("talento.cv.pdf.horarios"),
    experiencia: texto("talento.cv.pdf.experiencia"),
    sabeHacer: texto("talento.cv.pdf.primer_trabajo"),
    estudios: texto("talento.cv.pdf.estudios"),
  };
}

/** Lo que se le dice a la persona cuando un cambio no se hace: el hecho y qué hacer, sin código. */
export function textoDelMotivo(motivo: Motivo, texto: Texto): string {
  const n = (valor: number) => ({ maximo: String(valor) });
  switch (motivo) {
    case "tope_de_trabajos":
      return texto("talento.cv.error.tope_de_trabajos", n(topes.trabajos));
    case "tope_de_tareas":
      return texto("talento.cv.error.tope_de_tareas", n(topes.tareasPorTrabajo));
    case "tope_de_propias":
      return texto("talento.cv.error.tope_de_propias", n(topes.propiasPorTrabajo));
    case "propia_muy_larga":
      return texto("talento.cv.error.propia_muy_larga", n(topes.letrasPorPropia));
    case "propia_vacia":
      return texto("talento.cv.error.propia_vacia");
    case "campo_muy_largo":
      return texto("talento.cv.error.campo_muy_largo");
    case "celular_invalido":
      return texto("talento.cv.error.celular_invalido");
    default:
      return texto("talento.cv.error.generico");
  }
}

/** Cuántos signos se nombran: con más, la frase no se lee. */
const SIGNOS_QUE_SE_NOMBRAN = 4;

/**
 * Lo escrito, con las letras que tiene el PDF, y qué se le dice a la persona si algo que ella ve cambió (decisión 7). Un
 * espacio o un guion distinto que se ve igual no se avisa.
 */
export function arreglarLetras(
  escrito: string,
  texto: Texto,
): { readonly texto: string; readonly aviso: string | null } {
  const r = aLetraDelPdf(escrito);
  const dice = (clave: string, cuales: readonly string[]) =>
    cuales.length > 0
      ? [texto(clave, { signos: cuales.slice(0, SIGNOS_QUE_SE_NOMBRAN).join(" ") })]
      : [];
  const cambios = [
    ...dice("talento.cv.letras.quitadas", r.quitadas),
    ...dice("talento.cv.letras.cambiadas", r.cambiadas),
  ];
  if (cambios.length > 0)
    return {
      texto: r.texto.replace(/ {2,}/g, " ").trim(),
      aviso: [...cambios, texto("talento.cv.letras.revise")].join(" "),
    };
  return { texto: r.texto, aviso: null };
}
