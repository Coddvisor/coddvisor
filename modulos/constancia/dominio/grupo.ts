// El grupo de comparación (RF-CST-08). La base guarda, al empezar a vender, la
// huella SHA-256 de la sal del experimento y el negocio. Esta regla la reduce a
// una cubeta del 0 al 9999, igual en la base y aquí, y la compara con los
// puntos básicos del experimento (1000 es el 10 %). El sorteo se puede repetir
// para auditarlo, y no cambia si después cambia el porcentaje.

const CUBETAS = 10_000;
/** Cuántos caracteres de la huella se leen: 8 hexadecimales caben en un entero exacto. */
const LARGO_LEIDO = 8;
const HEXADECIMAL = 16;

/** La cubeta de una huella en hexadecimal: sus primeros 8 caracteres, módulo 10000. */
export function cubetaDeLaHuella(huellaHex: string): number {
  const inicio = huellaHex.slice(0, LARGO_LEIDO);
  if (!/^[0-9a-f]{8}$/i.test(inicio)) throw new Error(`Huella mal escrita: ${huellaHex}`);
  return Number.parseInt(inicio, HEXADECIMAL) % CUBETAS;
}

/** Si una cubeta cae en el grupo de comparación de un experimento. */
export function enGrupoDeComparacion(cubeta: number, puntosBasicos: number): boolean {
  return cubeta < puntosBasicos;
}
