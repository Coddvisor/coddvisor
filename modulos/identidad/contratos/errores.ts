// Lo que la pantalla de entrar muestra cuando la entrada vuelve con un error.
// Better Auth vuelve a /entrar con ?error=<código>; aquí se pasa a una clave
// del catálogo de textos. La pantalla nunca muestra el código.

const CLAVES: Readonly<Record<string, string>> = {
  // El mismo correo llegó con otro identificador de Google: no se une a la
  // cuenta que ya existe (identidad.md, «Entrar»). La persona escribe a soporte.
  account_not_linked: "identidad.entrar.errores.cuenta_ya_existe",
  // La cuenta nació con un código y Google no asegura de quién es ese correo: se
  // entra con otro código (RF-TAL-55).
  correo_pide_codigo: "identidad.entrar.errores.google_no_asegura",
  // Nació con un código y está suspendida: tampoco entra con su Google.
  cuenta_suspendida: "identidad.codigo.errores.suspendida",
  // Sin alta permitida vigente o con el correo sin verificar.
  unable_to_create_user: "identidad.entrar.errores.sin_alta",
  // Google no entregó el código ni los datos de la persona: es de Google.
  invalid_code: "identidad.entrar.errores.google_no_responde",
  unable_to_get_user_info: "identidad.entrar.errores.google_no_responde",
  // El sistema: la cuenta no trabaja en ningún negocio con el sistema, o ya no.
  sin_acceso: "identidad.entrar.errores.sin_acceso",
  sin_negocio: "identidad.entrar.errores.sin_negocio",
};

/**
 * La clave de texto de un error de entrada. Lo desconocido es nuestro: se dice
 * «Algo falló de nuestro lado», para no culpar a Google ni a su internet.
 */
export function claveDelErrorAlEntrar(codigo: string | null): string {
  return (
    (codigo !== null && Object.hasOwn(CLAVES, codigo) && CLAVES[codigo]) ||
    "identidad.errores.algo_fallo"
  );
}
