// Cuánto espera un pedido a la base, en un solo lugar: las esperas dependen
// unas de otras y, separadas, se desordenan.

/**
 * Lo más que espera un pedido por una conexión libre de su grupo. Con las
 * esperas por un candado cortas (ESPERA_POR_UN_CANDADO), una conexión se
 * suelta pronto; si igual no hay, el pedido falla y se puede repetir, en vez
 * de esperar hasta que el motor corta la copia a los 150 s.
 */
export const ESPERA_POR_UNA_CONEXION_S = 10;
