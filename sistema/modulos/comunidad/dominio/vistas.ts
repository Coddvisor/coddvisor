/**
 * Las tres vistas de la comunidad y cómo se sigue una lista (comunidad-etapa-2.md,
 * sección 8). Código puro: no lee la base, ni el reloj, ni el idioma del aparato.
 *
 * Promete: leer la vista y el cursor que trae una dirección sin creerle nada, y
 * escribir el cursor de la página siguiente. Un cursor es la clave de orden del
 * último hilo mostrado (su puntaje, o el instante en que salió, en
 * microsegundos) y su id: la lista sigue donde quedó aunque entren hilos nuevos.
 * Asume: la base ordena cada vista por esa clave y por el id, de mayor a menor.
 */

/** «Lo que más sirvió», «Lo nuevo» y «Sin responder». */
export type Vista = "sirvio" | "nuevo" | "sin_responder";

export const VISTAS: readonly Vista[] = ["sirvio", "nuevo", "sin_responder"];

/** La que se muestra si la dirección no pide otra: lo que más sirvió primero. */
export const VISTA_POR_OMISION: Vista = "sirvio";

/** La vista que pide la dirección, o null si pide una que no existe. Sin pedir ninguna, la de omisión. */
export function leerVista(texto: string | null): Vista | null {
  if (texto === null || texto === "") return VISTA_POR_OMISION;
  return VISTAS.find((v) => v === texto) ?? null;
}

/** Dónde sigue una lista: la clave de orden del último hilo mostrado, como texto decimal, y su id. */
export interface Cursor {
  readonly clave: string;
  readonly raiz: string;
}

const FORMA_DEL_CURSOR = /^(-?)([0-9]{1,19})[.]([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/;
// El número más grande que cabe en un entero de 64 bits de la base (bigint).
const TOPE_DE_UN_BIGINT = "9223372036854775807";
/**
 * El instante más lejano de un cursor de «Lo nuevo» o «Sin responder», en
 * microsegundos: el 1 de enero del año 10000. La base no admite uno más lejano.
 */
export const TOPE_DEL_INSTANTE_US = "253402300800000000";
const SIN_CEROS_ADELANTE = /^(0|[1-9][0-9]*)$/;

/** Si un número decimal, escrito sin signo y sin ceros adelante, cabe en un bigint. Sin convertirlo: se compara como texto. */
function cabeEnUnBigint(digitos: string): boolean {
  if (!SIN_CEROS_ADELANTE.test(digitos)) return false;
  if (digitos.length !== TOPE_DE_UN_BIGINT.length) return digitos.length < TOPE_DE_UN_BIGINT.length;
  return digitos <= TOPE_DE_UN_BIGINT;
}

/**
 * El cursor que trae la dirección: null si no trae ninguno, undefined si trae
 * uno que no tiene forma (la página responde que no existe, nunca un error de
 * la base).
 */
export function leerCursor(texto: string | null): Cursor | null | undefined {
  if (texto === null || texto === "") return null;
  const partes = FORMA_DEL_CURSOR.exec(texto);
  if (partes === null) return undefined;
  const [, signo = "", digitos = "", raiz = ""] = partes;
  if (!cabeEnUnBigint(digitos)) return undefined;
  if (signo === "-" && digitos === "0") return undefined;
  return { clave: `${signo}${digitos}`, raiz };
}

/** Un número decimal sin signo, sin ceros adelante, comparado con otro igual: sin convertirlos. */
function noPasaDe(digitos: string, tope: string): boolean {
  return digitos.length !== tope.length ? digitos.length < tope.length : digitos <= tope;
}

/**
 * El cursor de una dirección para una vista: el de «Lo nuevo» y «Sin
 * responder» es un instante, que no puede ser negativo ni pasar del tope. Un
 * cursor que no cabe en su vista no existe (undefined), nunca un error de la base.
 */
export function leerCursorDeLaVista(texto: string | null, vista: Vista): Cursor | null | undefined {
  const cursor = leerCursor(texto);
  if (cursor === null || cursor === undefined || vista === "sirvio") return cursor;
  return !cursor.clave.startsWith("-") && noPasaDe(cursor.clave, TOPE_DEL_INSTANTE_US) ? cursor : undefined;
}

/** El cursor de la página siguiente, para la dirección. */
export function escribirCursor(cursor: Cursor): string {
  return `${cursor.clave}.${cursor.raiz}`;
}
