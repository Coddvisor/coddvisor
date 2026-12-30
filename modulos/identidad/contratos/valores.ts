// Las formas y los límites de identidad que la web necesita al correr, sin
// esquemas: importarlos no le suma Zod a lo que baja el teléfono (RF-TAL-27).
// Los contratos las usan también, así que la forma es una sola.

/** Lo que va después de «#» en el enlace de invitación: el negocio y el token. */
export const FORMA_DEL_CODIGO_DE_INVITACION = /^[0-9a-f-]{36}\.[A-Za-z0-9_-]{43}$/;

/** El largo más grande de un correo (RFC 5321). */
export const LARGO_DEL_CORREO = 254;
/** Lo más largo que se lee como un código: con espacios o guiones de más, todavía cabe. */
export const LARGO_DE_LO_ESCRITO_COMO_CODIGO = 40;
/** El largo más grande del nombre de una persona. */
export const LARGO_DEL_NOMBRE = 120;

/**
 * Un correo completo, con las letras que admite un campo de correo del navegador: una sola
 * dirección, sin espacios, comas ni letras que se parecen a otras.
 */
const FORMA_DEL_CORREO =
  /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]([a-z0-9-]{0,61}[a-z0-9])$/i;

/** El correo como se guarda, en minúsculas y sin espacios a los lados, o null si está incompleto. */
export function correoCompleto(escrito: string): string | null {
  const correo = escrito.trim();
  return correo.length <= LARGO_DEL_CORREO && FORMA_DEL_CORREO.test(correo)
    ? correo.toLowerCase()
    : null;
}
