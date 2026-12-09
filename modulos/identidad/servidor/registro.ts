// Lo que el servidor escribe en su registro cuando algo falla. En el motor de
// Supabase ese registro lo guarda Supabase, y olvidar a una persona
// (RF-TAL-16) no llega hasta ahí: por eso no lleva datos de nadie. De un error
// se anota su nombre y su código, y los de su causa; nunca su mensaje, que en
// un error de la base trae la consulta con sus parámetros (el correo, el
// nombre, el identificador de Google). Lo encontró la revisión adversaria de R9.

/** El nombre y el código de un error, y los de su causa. Nunca el mensaje ni los datos. */
export function resumenDelFallo(error: unknown): string {
  if (!(error instanceof Error)) return typeof error;
  const codigo = (error as { code?: unknown }).code;
  const propio = typeof codigo === "string" ? `${error.name} ${codigo}` : error.name;
  return error.cause instanceof Error ? `${propio} (por ${resumenDelFallo(error.cause)})` : propio;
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
