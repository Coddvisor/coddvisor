// Lo que el servidor escribe en su registro cuando algo falla. En el motor de
// Supabase ese registro lo guarda Supabase, y olvidar a una persona
// (RF-TAL-16) no llega hasta ahí: por eso no lleva datos de nadie. De un error
// se anota su nombre y su código, y los de su causa; nunca su mensaje, que en
// un error de la base trae la consulta con sus parámetros (el correo, el
// nombre, el identificador de Google). Lo encontró la revisión adversaria de R9.

/**
 * El comienzo de toda línea que deja en el registro un fallo del servidor. Es
 * estable para contar las fallas por él: Better Auth deja otra línea propia al
 * fallar la sesión («[autenticación] error: …»), que no se cuenta dos veces si
 * se cuenta por este. Lo usan alFallar y los dos que no responden error pero sí
 * anotan: entrar al único negocio y volver de Google con la base caída.
 */
export const PREFIJO_DEL_REGISTRO = "[servidor]";

/**
 * Hasta cuántos errores de la cadena de causas se anotan. El más largo que se
 * vio tiene tres; el tope corta una cadena circular, que si no dejaría al
 * pedido sin respuesta (alFallar anota todo 5xx con este resumen).
 */
const NIVELES_EN_EL_REGISTRO = 8;

/** El nombre y el código de un error, y los de su causa. Nunca el mensaje ni los datos. */
export function resumenDelFallo(error: unknown): string {
  return resumir(error, 1);
}

function resumir(error: unknown, nivel: number): string {
  if (!(error instanceof Error)) return typeof error;
  const codigo = (error as { code?: unknown }).code;
  const propio = typeof codigo === "string" ? `${error.name} ${codigo}` : error.name;
  if (!(error.cause instanceof Error)) return propio;
  if (nivel >= NIVELES_EN_EL_REGISTRO) return `${propio} (por …)`;
  return `${propio} (por ${resumir(error.cause, nivel + 1)})`;
}

/**
 * Lo que Better Auth anota (su opción logger.log): el nivel y el resumen de
 * cada error que trae. Su mensaje no se anota: a veces lleva el de la base.
 */
export function registroSinDatos(
  nivel: "debug" | "info" | "warn" | "error",
  _mensaje: string,
  ...datos: unknown[]
): void {
  const errores = datos.filter((d) => d instanceof Error).map(resumenDelFallo);
  const linea = `[autenticación] ${nivel}${errores.length > 0 ? `: ${errores.join(", ")}` : ""}`;
  if (nivel === "error") console.error(linea);
  else if (nivel === "warn") console.warn(linea);
  else console.log(linea);
}

/** Si la base respondió con ese código, en cualquier nivel de la cadena de causas. */
export function esDe(error: unknown, codigo: string): boolean {
  for (let e = error, nivel = 0; nivel < 4 && e instanceof Error; e = e.cause, nivel++)
    if ((e as { code?: unknown }).code === codigo) return true;
  return false;
}
