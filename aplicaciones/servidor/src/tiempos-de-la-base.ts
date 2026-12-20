// Cuánto espera un pedido de la aplicación a la base: las esperas dependen
// unas de otras (el tope de cada consulta tiene que caber entre la espera por
// un candado y la espera por una conexión) y, separadas, se desordenan. Que el
// tope quepa entre las dos le guarda la conexión que se suelta al primero de
// la fila, no a toda la fila: los demás pueden rendirse (QUEUE_TIMEOUT) y
// responden 503, como la consulta cortada. No están aquí las de los trabajos
// de fondo (su lock_timeout en trabajos.ts y su statement_timeout,
// SEGUNDOS_POR_TRANSACCION, en modulos/empleo/servidor/trabajos.ts) ni la
// espera por un candado, que vive en identidad (ESPERA_POR_UN_CANDADO).
import { ESPERA_POR_UN_CANDADO } from "@coddvisor/identidad/servidor";

/**
 * Lo más que espera un pedido por una conexión libre de su grupo. Con las
 * esperas por un candado cortas (ESPERA_POR_UN_CANDADO), una conexión se
 * suelta pronto; si igual no hay, el pedido falla y se puede repetir, en vez
 * de esperar hasta que el motor corta la copia a los 150 s.
 */
export const ESPERA_POR_UNA_CONEXION_S = 10;

/** ESPERA_POR_UN_CANDADO en segundos: así se compara con los demás topes. */
export const SEGUNDOS_DE_ESPERA_POR_UN_CANDADO = (() => {
  const m = /^(\d+)s$/.exec(ESPERA_POR_UN_CANDADO);
  if (!m?.[1])
    throw new Error(`ESPERA_POR_UN_CANDADO no está en segundos: ${ESPERA_POR_UN_CANDADO}`);
  return Number(m[1]);
})();

/**
 * El tope de cada consulta de un pedido si el entorno no dice otro
 * (BASE_DE_DATOS_SEGUNDOS_POR_CONSULTA). 8 s: el mismo que trae Supabase para
 * las consultas de quien entró a una app suya (el rol authenticated). Una
 * consulta de Talento tarda milisegundos; 8 s solo los pasa algo roto.
 */
export const SEGUNDOS_POR_CONSULTA_POR_DEFECTO = 8;
