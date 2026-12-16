// Cómo van los 2 bits de cada número dentro de un bloque del padrón (R9; plan
// de R9, decisión 7). Lo escriben la carga y sus pruebas, y lo lee
// nucleo.situacion_en_padron: si uno cambia, cambian los dos, y la prueba de
// la base lo comprueba. La base no sabe qué significa cada valor; lo dice el
// paquete del país.

/** Cuántos números cubre un bloque. */
export const NUMEROS_POR_BLOQUE = 32_768;

/** Lo que pesa un bloque: 4 números por byte. */
export const BYTES_POR_BLOQUE = NUMEROS_POR_BLOQUE / 4;

/** El número más alto de un tramo: ocho cifras. */
export const NUMERO_MAXIMO_DEL_PADRON = 99_999_999;

/** Los 4 valores que caben en 2 bits. El 0 es «no está». */
export type EstadoDeBits = 0 | 1 | 2 | 3;

/** En qué bloque del tramo cae un número. */
export function bloqueDe(numero: number): number {
  return Math.floor(numero / NUMEROS_POR_BLOQUE);
}

/** Escribe el estado de un número en su bloque; los bits bajos son el primero. */
export function ponerEnBloque(bits: Uint8Array, numero: number, estado: EstadoDeBits): void {
  const dentro = numero % NUMEROS_POR_BLOQUE;
  const byte = dentro >> 2;
  const corrimiento = (dentro & 3) * 2;
  bits[byte] = ((bits[byte] ?? 0) & ~(3 << corrimiento)) | (estado << corrimiento);
}

/** El estado de un número en su bloque. */
export function leerDeBloque(bits: Uint8Array, numero: number): EstadoDeBits {
  const dentro = numero % NUMEROS_POR_BLOQUE;
  return (((bits[dentro >> 2] ?? 0) >> ((dentro & 3) * 2)) & 3) as EstadoDeBits;
}
