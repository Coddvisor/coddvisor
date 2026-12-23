// Límites técnicos del proveedor, no reglas del negocio: por eso no son datos.

/** Cuánto se espera al proveedor. Quien pide un código está mirando la pantalla. */
export const ESPERA_MAXIMA_MS = 5_000;

/** Cuánto recuerda Resend una llave de idempotencia. Después, repetir el correo manda otro. */
export const VIGENCIA_DE_LA_LLAVE_MS = 24 * 60 * 60 * 1000;

/** El largo de la llave de idempotencia que acepta Resend. */
const LARGO_MAXIMO_DE_LA_LLAVE = 256;

/** Lo que cabe en un encabezado: letras ASCII que se ven, sin espacios. */
export const cabeEnUnEncabezado = (texto: string): boolean => /^[!-~]+$/.test(texto);

export const llaveValida = (llave: string): boolean =>
  llave.length <= LARGO_MAXIMO_DE_LA_LLAVE && cabeEnUnEncabezado(llave);
