// El catálogo de textos por claves. Una pantalla o un error nunca escriben la
// frase: piden su clave, y la frase sale de aquí (skill textos). Hoy hay un solo
// idioma, es-PE; otro idioma es otra carpeta con las mismas claves.
import configuracion from "./catalogo/es-PE/configuracion.json" with { type: "json" };
import contabilidad from "./catalogo/es-PE/contabilidad.json" with { type: "json" };
import identidad from "./catalogo/es-PE/identidad.json" with { type: "json" };
import talento from "./catalogo/es-PE/talento.json" with { type: "json" };
import tesoreria from "./catalogo/es-PE/tesoreria.json" with { type: "json" };

const CATALOGO: Readonly<Record<string, string>> = {
  ...configuracion,
  ...contabilidad,
  ...identidad,
  ...talento,
  ...tesoreria,
};

/** El idioma y el país del catálogo que se sirve: la página lo declara en su lang. */
export const IDIOMA = "es-PE";

/** Si la clave existe en el catálogo. */
export function existe(clave: string): boolean {
  return Object.hasOwn(CATALOGO, clave);
}

/**
 * La frase de una clave, con sus datos puestos en cada {nombre}. Una clave que
 * no existe es un error del programa: se lanza, no se muestra la clave.
 */
export function texto(clave: string, datos: Readonly<Record<string, string>> = {}): string {
  const frase = CATALOGO[clave];
  if (frase === undefined) throw new Error(`La clave «${clave}» no está en el catálogo de textos`);
  return frase.replace(/\{(\w+)\}/g, (todo, nombre: string) => datos[nombre] ?? todo);
}

/** Todas las claves con su frase: para las pruebas de palabras y para las pantallas. */
export function todas(): Readonly<Record<string, string>> {
  return CATALOGO;
}

/**
 * La forma de una frase con cantidad: `uno` para el singular y `otros` para lo
 * demás, según el idioma. La frase tiene una clave para cada una
 * («…compras_uno», «…compras_otros») y quien la pide elige con esto, nunca con
 * un «si es 1» escrito a mano.
 */
export function formaDeCantidad(cantidad: number): "uno" | "otros" {
  return new Intl.PluralRules(IDIOMA).select(cantidad) === "one" ? "uno" : "otros";
}
