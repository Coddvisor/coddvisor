// El país que este servidor conecta a la carga, la consulta y la vigía del
// padrón. Es el único lugar, con la entrada que siembra (migrar-talento.ts),
// que nombra un país (FR-01; paquetes/paises/LEEME.md: lo conecta el
// servidor). Hoy Talento nace en un solo país; con el segundo, esto pasa a ser
// una lista por código.
import {
  consultaDelPadron,
  ESTADOS_EN_PADRON,
  esDePersonaNatural,
  esEncabezadoDelPadron,
  esLineaRota,
  leerLineaDelPadron,
  leerRazonSocialDelPadron,
  PAIS,
  RUC_QUE_SIEMPRE_ESTAN,
  reglaDelRuc,
  rucDeLaLinea,
  rucEnPadron,
  ZONA_HORARIA,
} from "@coddvisor/pais-pe";

export type { PreguntarALaBase } from "@coddvisor/pais-pe";

/** Todo lo que el servidor necesita saber del padrón de un país. */
export const PADRON = {
  pais: PAIS,
  /** La zona en la que se lee la fecha del archivo. */
  zona: ZONA_HORARIA,
  /** Los identificadores que todo padrón trae activos. */
  conocidos: RUC_QUE_SIEMPRE_ESTAN,
  /** Lo que guardan los 2 bits de cada número. */
  estados: ESTADOS_EN_PADRON,
  esEncabezado: esEncabezadoDelPadron,
  leerLinea: leerLineaDelPadron,
  estaRota: esLineaRota,
  /** El identificador de una línea, y su razón social o null si no se puede leer. */
  identificadorDe: rucDeLaLinea,
  razonSocialDe: leerRazonSocialDelPadron,
  /** Si el identificador es de una persona natural: su nombre nunca se guarda. */
  esDePersonaNatural,
  /** En qué tramo y número cae un identificador, o null si está mal escrito. */
  donde: rucEnPadron,
  consulta: consultaDelPadron,
} as const;

/** La regla del identificador tributario del país: qué es un RUC bien escrito (R29). */
export const IDENTIFICADOR_TRIBUTARIO = {
  pais: PAIS,
  regla: reglaDelRuc,
} as const;
