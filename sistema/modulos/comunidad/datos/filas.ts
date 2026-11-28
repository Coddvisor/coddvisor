/**
 * Cómo se lee una fila que devuelve la base, sin creerle la forma: si una
 * columna no es lo que se espera, se falla con su nombre, nunca se sigue con un
 * valor a medias. Las consultas del módulo piden los ids, los enteros grandes y
 * los instantes como texto (::text), así los dos controladores (postgres.js y
 * PGlite) los entregan igual.
 */
import type { Fila } from "#nucleo";

function falla(columna: string, esperado: string): never {
  throw new TypeError(`La base devolvió «${columna}» sin la forma esperada (${esperado}).`);
}

export function texto(fila: Fila, columna: string): string {
  const v = fila[columna];
  return typeof v === "string" ? v : falla(columna, "texto");
}

export function textoONulo(fila: Fila, columna: string): string | null {
  const v = fila[columna];
  if (v === null || v === undefined) return null;
  return typeof v === "string" ? v : falla(columna, "texto o nada");
}

export function booleano(fila: Fila, columna: string): boolean {
  const v = fila[columna];
  return typeof v === "boolean" ? v : falla(columna, "sí o no");
}

const ENTERO = /^-?[0-9]{1,15}$/;

/** Un entero que cabe sin perder exactitud en un número de JavaScript. La base lo manda como número (int4) o como texto (int8::text). */
export function entero(fila: Fila, columna: string): number {
  const v = fila[columna];
  if (typeof v === "number" && Number.isSafeInteger(v)) return v;
  if (typeof v === "string" && ENTERO.test(v)) return Number(v);
  return falla(columna, "entero");
}

export function enteroONulo(fila: Fila, columna: string): number | null {
  const v = fila[columna];
  return v === null || v === undefined ? null : entero(fila, columna);
}

/** Uno de los valores que admite la columna, o falla. */
export function unoDe<T extends string>(fila: Fila, columna: string, valores: readonly T[]): T {
  const v = fila[columna];
  const hallado = valores.find((x) => x === v);
  return hallado ?? falla(columna, valores.join(", "));
}
