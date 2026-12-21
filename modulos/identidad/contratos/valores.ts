// Las formas y los límites de identidad que la web necesita al correr, sin
// esquemas: importarlos no le suma Zod a lo que baja el teléfono (RF-TAL-27).
// Los contratos las usan también, así que la forma es una sola.

/** Lo que va después de «#» en el enlace de invitación: el negocio y el token. */
export const FORMA_DEL_CODIGO_DE_INVITACION = /^[0-9a-f-]{36}\.[A-Za-z0-9_-]{43}$/;
