// Cómo se dice cada situación de una postulación: para la persona que postuló,
// para el negocio que la recibe y en la línea de tiempo. Cada mapa lleva la
// clave escrita entera: el catálogo revisa que exista y que se use.
import type { SituacionDePostulacion } from "@coddvisor/empleo/contratos";

type Situaciones = Readonly<Record<SituacionDePostulacion, string>>;

export const PARA_LA_PERSONA: Situaciones = {
  enviada: "talento.situacion_persona.enviada",
  me_interesa: "talento.situacion_persona.me_interesa",
  para_la_proxima: "talento.situacion_persona.para_la_proxima",
  esta_vez_no: "talento.situacion_persona.esta_vez_no",
  retirada: "talento.situacion_persona.retirada",
  olvidada: "talento.situacion_persona.olvidada",
};

export const PARA_EL_NEGOCIO: Situaciones = {
  enviada: "talento.situacion_negocio.enviada",
  me_interesa: "talento.situacion_negocio.me_interesa",
  para_la_proxima: "talento.situacion_negocio.para_la_proxima",
  esta_vez_no: "talento.situacion_negocio.esta_vez_no",
  retirada: "talento.situacion_negocio.retirada",
  olvidada: "talento.situacion_negocio.olvidada",
};

export const EN_LA_LINEA: Situaciones = {
  enviada: "talento.eventos.enviada",
  me_interesa: "talento.eventos.me_interesa",
  para_la_proxima: "talento.eventos.para_la_proxima",
  esta_vez_no: "talento.eventos.esta_vez_no",
  retirada: "talento.eventos.retirada",
  olvidada: "talento.eventos.olvidada",
};

/** El tono de la pastilla: esperando, bien, o cerrada. */
export const TONO: Readonly<Record<SituacionDePostulacion, "espera" | "correcto" | "cerrado">> = {
  enviada: "espera",
  me_interesa: "correcto",
  para_la_proxima: "espera",
  esta_vez_no: "cerrado",
  retirada: "cerrado",
  olvidada: "cerrado",
};

/**
 * Cómo se dice cada toque del negocio. Qué toques hay y si piden motivo lo
 * dice el servidor (PostulacionLeida.pasos), desde el catálogo de pasos: aquí
 * solo vive su texto. Un toque sin texto no se muestra: nunca se ve un código.
 */
export const TOQUES: Readonly<Record<string, string>> = {
  me_interesa: "talento.postulante.me_interesa",
  para_la_proxima: "talento.postulante.para_la_proxima",
  esta_vez_no: "talento.postulante.esta_vez_no",
};
