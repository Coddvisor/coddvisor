// Cómo se dice cada situación de una postulación: para la persona que postuló,
// para el negocio que la recibe y en la línea de tiempo. Cada mapa lleva la
// clave escrita entera: el catálogo revisa que exista y que se use.
import type {
  EventoDePostulacion,
  ModalidadDeEntrevista,
  PasoDeLaLinea,
  PostulacionEnLista,
  Seguimiento,
  SituacionDePostulacion,
} from "@coddvisor/empleo/contratos";

type Situaciones = Readonly<Record<SituacionDePostulacion, string>>;

export const PARA_LA_PERSONA: Situaciones = {
  enviada: "talento.situacion_persona.enviada",
  me_interesa: "talento.situacion_persona.me_interesa",
  para_la_proxima: "talento.situacion_persona.para_la_proxima",
  esta_vez_no: "talento.situacion_persona.esta_vez_no",
  retirada: "talento.situacion_persona.retirada",
  olvidada: "talento.situacion_persona.olvidada",
  aviso_cerrado: "talento.situacion_persona.aviso_cerrado",
  aviso_vencido: "talento.situacion_persona.aviso_vencido",
};

export const PARA_EL_NEGOCIO: Situaciones = {
  enviada: "talento.situacion_negocio.enviada",
  me_interesa: "talento.situacion_negocio.me_interesa",
  para_la_proxima: "talento.situacion_negocio.para_la_proxima",
  esta_vez_no: "talento.situacion_negocio.esta_vez_no",
  retirada: "talento.situacion_negocio.retirada",
  olvidada: "talento.situacion_negocio.olvidada",
  aviso_cerrado: "talento.situacion_negocio.aviso_cerrado",
  aviso_vencido: "talento.situacion_negocio.aviso_vencido",
};

type Pasos = Readonly<Record<PasoDeLaLinea, string>>;

/** La línea de tiempo de la persona: las situaciones y los pasos de su entrevista. */
export const EN_LA_LINEA: Pasos = {
  enviada: "talento.eventos.enviada",
  me_interesa: "talento.eventos.me_interesa",
  para_la_proxima: "talento.eventos.para_la_proxima",
  esta_vez_no: "talento.eventos.esta_vez_no",
  retirada: "talento.eventos.retirada",
  olvidada: "talento.eventos.olvidada",
  aviso_cerrado: "talento.eventos.aviso_cerrado",
  aviso_vencido: "talento.eventos.aviso_vencido",
  entrevista_propuesta: "talento.eventos.entrevista_propuesta",
  entrevista_aceptada: "talento.eventos.entrevista_aceptada",
  entrevista_realizada: "talento.eventos.entrevista_realizada",
  entrevista_cancelada: "talento.eventos.entrevista_cancelada",
};

/** La línea de tiempo del negocio: lo mismo, dicho desde su lado. */
export const EN_LA_LINEA_DEL_NEGOCIO: Pasos = {
  enviada: "talento.eventos_negocio.enviada",
  me_interesa: "talento.eventos_negocio.me_interesa",
  para_la_proxima: "talento.eventos_negocio.para_la_proxima",
  esta_vez_no: "talento.eventos_negocio.esta_vez_no",
  retirada: "talento.eventos_negocio.retirada",
  olvidada: "talento.eventos_negocio.olvidada",
  aviso_cerrado: "talento.eventos_negocio.aviso_cerrado",
  aviso_vencido: "talento.eventos_negocio.aviso_vencido",
  entrevista_propuesta: "talento.eventos_negocio.entrevista_propuesta",
  entrevista_aceptada: "talento.eventos_negocio.entrevista_aceptada",
  entrevista_realizada: "talento.eventos_negocio.entrevista_realizada",
  entrevista_cancelada: "talento.eventos_negocio.entrevista_cancelada",
};

/** Quién cancela una entrevista: un aviso que termina no cancela ninguna (RF-TAL-23). */
type QuienCancela = Exclude<EventoDePostulacion["quien"], "aviso">;

/** Quién canceló la entrevista, dicho a la persona. Coddvisor, al retirar un aviso reportado. */
const CANCELADA_PARA_LA_PERSONA: Readonly<Record<QuienCancela, string>> = {
  persona: "talento.eventos.entrevista_cancelada_por_usted",
  negocio: "talento.eventos.entrevista_cancelada",
  coddvisor: "talento.eventos.entrevista_cancelada_por_coddvisor",
};

/** Quién canceló la entrevista, dicho al negocio. */
const CANCELADA_PARA_EL_NEGOCIO: Readonly<Record<QuienCancela, string>> = {
  persona: "talento.eventos_negocio.entrevista_cancelada_por_la_persona",
  negocio: "talento.eventos_negocio.entrevista_cancelada",
  coddvisor: "talento.eventos_negocio.entrevista_cancelada_por_coddvisor",
};

/**
 * La entrevista cancelada dice quién la canceló; los demás pasos, su texto.
 * Sirve a las dos líneas: la de la persona y la del negocio.
 */
export function pasoDeLaLinea(
  e: Pick<EventoDePostulacion, "hacia" | "quien">,
  lado: "persona" | "negocio",
): string {
  if (e.hacia === "entrevista_cancelada" && e.quien !== "aviso")
    return (lado === "persona" ? CANCELADA_PARA_LA_PERSONA : CANCELADA_PARA_EL_NEGOCIO)[e.quien];
  return (lado === "persona" ? EN_LA_LINEA : EN_LA_LINEA_DEL_NEGOCIO)[e.hacia];
}

/** Cómo se dice dónde es la entrevista, a la persona. */
export const MODALIDAD: Readonly<Record<ModalidadDeEntrevista, string>> = {
  en_local: "talento.entrevista.modalidad.en_local",
  por_llamada: "talento.entrevista.modalidad.por_llamada",
};

/** Lo mismo, dicho al negocio: el celular es de la persona, no suyo. */
export const MODALIDAD_PARA_EL_NEGOCIO: Readonly<Record<ModalidadDeEntrevista, string>> = {
  en_local: "talento.entrevista.modalidad.en_local",
  por_llamada: "talento.entrevista_negocio.modalidad.por_llamada",
};

/**
 * El orden en que el negocio elige la modalidad: primero por llamada, que es
 * como conviene conocerse (decisión del 12-dic-2026).
 */
export const MODALIDADES_EN_ORDEN: readonly ModalidadDeEntrevista[] = ["por_llamada", "en_local"];

/** Por qué la primera entrevista no se ofrece en el local, al negocio. */
export const SIN_EN_LOCAL: Readonly<Record<NonNullable<Seguimiento["enLocal"]["motivo"]>, string>> =
  {
    persona_natural: "talento.entrevista_negocio.primera_por_llamada",
    direccion_sin_verificar: "talento.entrevista_negocio.en_local_sin_verificar",
  };

/** Cómo se dice cada modalidad al negocio, cuando la elige. */
export const MODALIDAD_AL_ELEGIR: Readonly<Record<ModalidadDeEntrevista, string>> = {
  en_local: "talento.entrevista_negocio.modalidad.en_local",
  por_llamada: "talento.entrevista_negocio.modalidad.por_llamada",
};

/** El tono de la pastilla: esperando, bien, o cerrada. */
export const TONO: Readonly<Record<SituacionDePostulacion, "espera" | "correcto" | "cerrado">> = {
  enviada: "espera",
  me_interesa: "correcto",
  para_la_proxima: "espera",
  esta_vez_no: "cerrado",
  retirada: "cerrado",
  olvidada: "cerrado",
  aviso_cerrado: "cerrado",
  aviso_vencido: "cerrado",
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

/** Una página de la lista, con el cursor de la que sigue. */
export interface PaginaDeFilas<F> {
  readonly filas: readonly F[];
  readonly siguiente: string | null;
}

/**
 * La lista leída otra vez hasta donde estaba cargada con «Ver más»: desde su primera página, pide las que
 * siguen hasta tener tantas filas como había. Todo sale del servidor de ahora, así que no queda a la vista una
 * que ya no está ni un hueco en medio. Si una página no llega (null), se queda con lo leído y su cursor.
 */
export async function leerHasta<F>(
  primera: PaginaDeFilas<F>,
  cuantas: number,
  pedirla: (cursor: string) => Promise<PaginaDeFilas<F> | null>,
): Promise<PaginaDeFilas<F>> {
  let leido = primera;
  while (leido.siguiente !== null && leido.filas.length < cuantas) {
    const otra = await pedirla(leido.siguiente);
    if (!otra) break;
    leido = { filas: [...leido.filas, ...otra.filas], siguiente: otra.siguiente };
  }
  return leido;
}

/** Lo que la ficha abierta sabe de su fila. `entrevista`: la vigente, null si no hay, undefined si no se sabe. */
export interface LoAnotado {
  readonly id: string;
  readonly situacion: PostulacionEnLista["situacion"];
  readonly abiertaEn: string;
  readonly entrevista: { readonly situacion: string; readonly iniciaEn: string } | null | undefined;
}

/** La fila con lo que dice su ficha, sin pedirla otra vez. */
export function filaAnotada(fila: PostulacionEnLista, a: LoAnotado): PostulacionEnLista {
  if (fila.id !== a.id) return fila;
  const base = {
    ...fila,
    situacion: a.situacion,
    // La primera vez que se abrió ya la sabe la fila: no se cambia.
    vistaPrimeraEn: fila.vistaPrimeraEn ?? a.abiertaEn,
  };
  if (a.entrevista === undefined) return base;
  if (a.entrevista)
    return {
      ...base,
      entrevistaSituacion: a.entrevista.situacion as PostulacionEnLista["entrevistaSituacion"],
      entrevistaEn: a.entrevista.iniciaEn,
    };
  // La ficha solo trae la vigente: sin ella, la que estaba en pie se canceló, y lo demás lo sabe la fila.
  const estabaEnPie =
    fila.entrevistaSituacion === "propuesta" || fila.entrevistaSituacion === "aceptada";
  return estabaEnPie ? { ...base, entrevistaSituacion: "cancelada" } : base;
}
