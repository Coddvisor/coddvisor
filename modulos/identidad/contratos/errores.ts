// Lo que la pantalla de entrar muestra cuando la entrada vuelve con un error.
// Better Auth vuelve a /entrar con ?error=<código>; aquí se pasa a una clave
// del catálogo de textos. La pantalla nunca muestra el código.

const CLAVES: Readonly<Record<string, string>> = {
  // El mismo correo llegó con otro identificador de Google: no se une a la
  // cuenta que ya existe (identidad.md, «Entrar»). La persona escribe a soporte.
  account_not_linked: "identidad.entrar.errores.cuenta_ya_existe",
  // Sin alta permitida vigente o con el correo sin verificar.
  unable_to_create_user: "identidad.entrar.errores.sin_alta",
};

/** La clave de texto de un error de entrada. Lo desconocido se dice como «Google no respondió». */
export function claveDelErrorAlEntrar(codigo: string | null): string {
  return (codigo !== null && CLAVES[codigo]) || "identidad.entrar.errores.google_no_responde";
}
