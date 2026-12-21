// Los fallos de la base que se pueden repetir, dichos en un solo lugar para
// Talento y el sistema (RNF-DIS-03). En estos cinco la base no aplicó el paso
// que falló: lo deshizo entero o ni lo empezó. Lo que el pedido ya había
// confirmado antes queda, y repetirlo con el mismo op_id no lo duplica, así
// que la persona lee «inténtelo otra vez» y no «algo falló».
//
// Vive en identidad porque lo usan el servidor (alFallar) y las rutas de
// identidad que responden distinto ante un cruce (entrar al único negocio,
// abrir uno). Empleo y tesorería no lo importan: sueltan el error y alFallar
// lo traduce. Si un día lo necesitan, se mueve a un paquete propio (decisión 1
// del plan de 2026-12-20-errores-de-la-base-en-un-lugar).

/** Los cinco códigos: dos pedidos se cruzaron, un candado no esperó, la base cortó la consulta, o no hubo conexión libre. */
const SE_REPITEN: ReadonlySet<string> = new Set([
  "40P01", // bloqueo mutuo: dos pedidos se esperaron en círculo
  "40001", // serialización: dos pedidos se cruzaron
  "55P03", // un candado que no esperó (ESPERA_POR_UN_CANDADO)
  "57014", // la base cortó la consulta por su tope (BASE_DE_DATOS_SEGUNDOS_POR_CONSULTA)
  "QUEUE_TIMEOUT", // postgres.js: el pedido esperó demasiado una conexión libre, antes de empezar
]);

/**
 * Hasta cuántos errores de la cadena de causas se miran: el propio y tres
 * causas. El más largo que se vio tiene tres (APIError de Better Auth,
 * DrizzleQueryError y el de la base). El tope también corta una cadena circular.
 */
export const NIVELES_DE_CAUSA = 4;

/**
 * Si el fallo es uno de los cinco que se pueden repetir. Lee el código en cada
 * nivel de la cadena de causas, porque Drizzle y Better Auth envuelven el
 * error de la base sin copiar su código.
 */
export function seRepite(error: unknown): boolean {
  let actual: unknown = error;
  for (let nivel = 0; nivel < NIVELES_DE_CAUSA; nivel++) {
    if (typeof actual !== "object" || actual === null) return false;
    const { code, cause } = actual as { code?: unknown; cause?: unknown };
    if (typeof code === "string" && SE_REPITEN.has(code)) return true;
    actual = cause;
  }
  return false;
}
