// La lógica pura de la guardia de la memoria de Turbo (memoria-de-pruebas.test.ts):
// qué rutas nombra un archivo, desde qué carpetas se pueden resolver, si una
// lista de turbo.json las cubre, y qué lecturas no se pueden resolver (git, la
// carpeta desde donde se corre).
//
// Promete: rutasRelativas devuelve cada ruta que empieza con «./» o «../»
// entre comillas, después de un espacio, de «(» o de «=» (un script de
// package.json, un url() de CSS), y «..» solo entre comillas como «../»; si
// lleva una parte que cambia (${...}), solo su carpeta fija, terminada en «/».
// rutasArmadas junta, desde la carpeta del archivo, las piezas fijas de
// join() o resolve() que parten de ella, cada fila de «..» seguidos con lo
// fijo que les sigue (aunque partan de una variable), y lo que una plantilla o
// una suma le pega a la carpeta («${import.meta.dirname}/../x»). Asume: lo que no se escribe así (una ruta que se arma en otra
// función, o con barras invertidas) no se ve; lo cubre la corrida diaria de
// main, que corre todo: una memoria no vive más que VIGENCIA_H (reparto.ts).

import { matchesGlob, posix } from "node:path";

const ENTRE_COMILLAS = /["'`](\.{1,2}\/[^"'`\s]*)/g;
const SUELTA = /(?<=[\s(=])(\.{1,2}\/[^"'`\s);]+)/g;
const DOS_PUNTOS = /["'`]\.\.["'`]/g;
const ARMADA =
  /\b(?:join|resolve)\(\s*(?:import\.meta\.dirname|__dirname)((?:\s*,\s*["'`][^"'`$]*["'`])*)/g;
const PUNTOS_SEGUIDOS = /(?:["'`]\.\.["'`]\s*,\s*)*["'`]\.\.["'`](?:\s*,\s*["'`][^"'`$]*["'`])*/g;
const PEGADA =
  /(?:\$\{[^}]*(?:dirname|import\.meta\.url)[^}]*\}|\b(?:import\.meta\.dirname|__dirname)\s*\+\s*["'`])\/((?:\.\.\/)+[^"'`\s$]*)/g;
const PIEZA = /["'`]([^"'`]*)["'`]/g;

/** La parte fija de una ruta: si lleva ${...}, hasta la última «/» antes. */
function fija(ruta: string): string {
  const cambia = ruta.indexOf("${");
  return cambia === -1 ? ruta : ruta.slice(0, ruta.lastIndexOf("/", cambia) + 1);
}

/** Las rutas relativas que nombra un texto, tal como están escritas. */
export function rutasRelativas(texto: string): string[] {
  return [
    ...[...texto.matchAll(ENTRE_COMILLAS)].map(([, ruta = ""]) => fija(ruta)),
    ...[...texto.matchAll(SUELTA)].map(([, ruta = ""]) => fija(ruta)),
    ...[...texto.matchAll(DOS_PUNTOS)].map(() => "../"),
  ];
}

/** Las rutas armadas por piezas desde la carpeta del archivo: join(import.meta.dirname, "..", "x"). */
export function rutasArmadas(texto: string): string[] {
  const juntar = (piezas: string) =>
    posix.join(...[...piezas.matchAll(PIEZA)].map(([, pieza = ""]) => pieza));
  return [
    ...new Set([
      ...[...texto.matchAll(ARMADA)].map(([, piezas = ""]) => juntar(piezas)),
      ...[...texto.matchAll(PUNTOS_SEGUIDOS)].map(([piezas]) => juntar(piezas)),
      ...[...texto.matchAll(PEGADA)].map(([, ruta = ""]) => fija(ruta)),
    ]),
  ];
}

/** Si un texto le pregunta algo a git: lo que responde no está en ningún archivo. */
export function usaGit(texto: string): boolean {
  return /["'`](?:[^"'`\s]*\/)?git(?:\s[^"'`]*)?["'`]|["'`]simple-git["'`]/.test(texto);
}

/** Si un texto lee desde la carpeta donde se corre, que cambia con quien lo corre. */
export function usaElDirectorioDeTrabajo(texto: string): boolean {
  return /\bprocess\.cwd\(\)/.test(texto);
}

/** Si un archivo es de pruebas: solo lo corre su paquete, ningún otro lo importa. */
export function esDePrueba(ruta: string): boolean {
  return /(^|\/)(pruebas|pruebas-e2e)\//.test(ruta) || /\.(test|e2e)\.[cm]?[jt]sx?$/.test(ruta);
}

/** Una ruta relativa resuelta desde una carpeta: relativa a la raíz y con «/». La raíz es «./». */
export function resolver(carpeta: string, ruta: string): string {
  const resuelta = posix.normalize(posix.join(carpeta, ruta));
  if (resuelta === "." || resuelta === "./") return "./";
  return ruta.endsWith("/") && !resuelta.endsWith("/") ? `${resuelta}/` : resuelta;
}

/**
 * Las carpetas desde las que un archivo puede estar resolviendo una ruta: la
 * suya y cada una hacia arriba hasta la de su paquete. Una prueba resuelve
 * desde su carpeta (import.meta.url) o desde la de su paquete (como
 * new URL("../../marca/colores.css", PAQUETE)).
 */
export function bases(archivo: string, paquete: string): string[] {
  const carpetas = [posix.dirname(archivo)];
  while (dentroDe(carpetas.at(-1) ?? paquete, paquete) && carpetas.at(-1) !== paquete) {
    carpetas.push(posix.dirname(carpetas.at(-1) ?? paquete));
  }
  return carpetas;
}

/** Si una ruta está dentro de una carpeta (o es ella). */
export function dentroDe(ruta: string, carpeta: string): boolean {
  return ruta === carpeta || ruta.startsWith(`${carpeta}/`);
}

/**
 * Si una lista de turbo.json (globalDependencies, outputs) cubre una ruta: la
 * incluye una línea y ninguna línea con «!» la saca. Una carpeta (terminada en
 * «/») está cubierta si lo está cualquier archivo de adentro. La raíz entera
 * («./») no la cubre nada.
 */
export function cubre(lineas: readonly string[], ruta: string): boolean {
  if (ruta === "./") return false;
  const comparada = ruta.endsWith("/") ? `${ruta}cualquiera` : ruta;
  const incluye = lineas.some((l) => !l.startsWith("!") && matchesGlob(comparada, l));
  const saca = lineas.some((l) => l.startsWith("!") && matchesGlob(comparada, l.slice(1)));
  return incluye && !saca;
}
