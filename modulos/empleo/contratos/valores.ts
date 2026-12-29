// Los valores de empleo que la web necesita de sus contratos: límites, formas y
// listas. No importa nada, y así debe seguir: la web los toma de aquí
// (@coddvisor/empleo/contratos/valores) para no bajar Zod (RF-TAL-27). Los
// esquemas también leen de aquí: cada límite está escrito en un solo lugar.

/** Los límites de cada número de una opción, con nombre: los usan el contrato y la pantalla. */
export const LIMITES_DE_OPCION = {
  horasPorSemana: { desde: 1, hasta: 168 },
  diasPorSemana: { desde: 1, hasta: 7 },
  personas: { desde: 1, hasta: 999 },
} as const;

/** Las horas de un día: las horas por semana caben en los días que se trabaja. */
export const HORAS_DE_UN_DIA = 24;

/** Si las horas por semana caben en los días por semana. Sin uno de los dos, todavía no se sabe. */
export const horasCabenEnLosDias = (
  horas: number | null,
  dias: number | null | undefined,
): boolean =>
  horas === null || dias === null || dias === undefined || horas <= HORAS_DE_UN_DIA * dias;

/**
 * Los límites del perfil, con nombre: los usan el contrato y la pantalla, y son
 * los mismos de los checks de empleo.perfil_postulante (una prueba del servidor
 * revisa que la base acepte lo mismo que el contrato).
 */
export const LIMITES_DEL_PERFIL = {
  nombre: 120,
  distrito: 120,
  presentacion: 500,
  experiencia: 500,
  oficios: 10,
  // Los de lo que se elige (RF-TAL-53) solo frenan el tamaño del pedido: cuánto se
  // puede elegir es la política de Talento, que llega con las listas.
  codigo: 60,
  trabajosAnteriores: 10,
  porLista: 100,
} as const;

/** El código de quien busca su primer trabajo, en la lista de años de experiencia de todo país (RF-TAL-53). */
export const SIN_EXPERIENCIA = "sin_experiencia";

/**
 * El celular: cómo se guarda (solo números, con un + al inicio si lo tiene) y
 * cuánto se deja escribir en el campo, con los espacios y guiones que la
 * pantalla perdona antes de guardarlo (EX-13). Lo usan el contrato y la pantalla.
 */
export const CELULAR = {
  forma: /^\+?\d{6,15}$/,
  largoAlEscribir: 20,
} as const;

/**
 * El largo de un mensaje, sin los espacios de los lados: el mismo del check de
 * empleo.mensaje. Lo usan el contrato y la pantalla.
 */
export const LARGO_DEL_MENSAJE = { minimo: 1, maximo: 1000 } as const;

/**
 * Dónde es la entrevista (decisión del 7-dic-2026): en el local del aviso o por
 * llamada al celular de la persona. Nadie escribe enlaces ni direcciones.
 */
export const MODALIDADES_DE_ENTREVISTA = ["en_local", "por_llamada"] as const;

/** Si lo que llegó de un formulario es una de las modalidades. */
export const esModalidadDeEntrevista = (
  valor: unknown,
): valor is (typeof MODALIDADES_DE_ENTREVISTA)[number] =>
  (MODALIDADES_DE_ENTREVISTA as readonly unknown[]).includes(valor);

/** La hora de la entrevista en el huso del local, de 00:00 a 23:59. La usan el contrato y la pantalla. */
export const HORA_DE_ENTREVISTA = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Por qué entró un caso a la cola: el primer aviso del negocio, el negocio
 * que canceló demasiadas entrevistas aceptadas (decisión del 7-dic-2026) o
 * un aviso reportado (RF-TAL-17, desde R5), o un aviso que el equipo retiró
 * por un reporte y el negocio vuelve a publicar (aviso_retirado, desde R5).
 * Se decide como un primer aviso.
 */
export const MOTIVOS_DE_ENTRADA = [
  "primer_aviso",
  "cancelaciones",
  "reporte",
  "aviso_retirado",
] as const;

/** La clave del texto de cada motivo de entrada. */
export const CLAVE_DEL_MOTIVO_DE_ENTRADA: Readonly<
  Record<(typeof MOTIVOS_DE_ENTRADA)[number], string>
> = {
  primer_aviso: "talento.equipo.motivo_de_entrada.primer_aviso",
  cancelaciones: "talento.equipo.motivo_de_entrada.cancelaciones",
  reporte: "talento.equipo.motivo_de_entrada.reporte",
  aviso_retirado: "talento.equipo.motivo_de_entrada.aviso_retirado",
};

/** Cómo figura el identificador tributario en la consulta de su país (el puerto de puertos.ts). */
export const SITUACIONES_DEL_IDENTIFICADOR = [
  "activo_y_habido",
  "no_habido",
  "de_baja",
  "no_existe",
] as const;

/**
 * Las etapas de Postulantes, en el orden en que se muestran (RF-TAL-49). En cuál
 * está cada postulación lo decide solo la base (empleo.etapa_de_postulacion).
 */
export const ETAPAS_DE_POSTULACION = [
  "nuevos",
  "me_interesan",
  "entrevista",
  "para_la_proxima",
  "esta_vez_no",
  "cerradas",
] as const;
