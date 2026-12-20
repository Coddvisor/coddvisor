// Una cantidad que viene de la política (las horas que el negocio ve el celular, los días para
// proponer una entrevista) puede ser uno. «1 horas» no se escribe: la frase en singular tiene su
// propia clave, y esta función elige entre las dos. El idioma no es un detalle de la pantalla: si
// otro idioma pide otra regla para el plural, cambia aquí y en el catálogo, no en cada pantalla.

/** La clave de la frase en singular si la cantidad es uno; la del plural en cualquier otro caso. */
export function claveSegunCantidad(
  cantidad: string | number,
  claves: { readonly una: string; readonly varias: string },
): string {
  return Number(cantidad) === 1 ? claves.una : claves.varias;
}
