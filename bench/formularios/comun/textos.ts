// Los textos de la prueba salen del catálogo de verdad (paquetes/textos): la
// prueba no escribe ninguna frase. Cada etiqueta, ayuda y error es una clave
// que ya existe, y una clave que no existe no compila.
//
// Se leen los espacios que traen un formulario parecido: el de las cuentas
// («identidad») y los de Talento, que hoy tiene los formularios más completos.
// La app de verdad no carga el de Talento: aquí pesa igual en las tres
// versiones del formulario, así que no cambia la comparación.
import identidad from "../../../paquetes/textos/catalogo/es-PE/identidad.json";
import talento from "../../../paquetes/textos/catalogo/es-PE/talento.json";
import talentoNegocio from "../../../paquetes/textos/catalogo/es-PE/talento-negocio.json";

/** Una clave que existe en el catálogo. */
export type Clave = keyof typeof identidad | keyof typeof talento | keyof typeof talentoNegocio;

// Solo se leen los archivos de frases: la prueba no usa el código de
// paquetes/textos, para no depender de cómo está armado por dentro.
const frases: Readonly<Record<string, string>> = {
  ...identidad,
  ...talento,
  ...talentoNegocio,
};

/** La frase de una clave. */
export function texto(clave: Clave): string {
  return frases[clave] as string;
}

/** Las opciones de una lista, cada una con su frase. */
export function opcionesConTexto(
  opciones: readonly { readonly valor: string; readonly clave: Clave }[],
): { valor: string; texto: string }[] {
  return opciones.map((o) => ({ valor: o.valor, texto: texto(o.clave) }));
}

/**
 * Las dos librerías guardan el error como un texto cualquiera: aquí se
 * comprueba que ese texto sea una clave antes de pedir su frase.
 */
export function esClave(valor: unknown): valor is Clave {
  return typeof valor === "string" && Object.hasOwn(frases, valor);
}

/** La frase de un error que llega de una librería, o nada si no hay error. */
export function textoDelError(mensaje: unknown): string | undefined {
  if (mensaje === undefined || mensaje === null || mensaje === "") return undefined;
  if (!esClave(mensaje)) {
    throw new Error(`El error «${String(mensaje)}» no es una clave del catálogo de textos`);
  }
  return texto(mensaje);
}
