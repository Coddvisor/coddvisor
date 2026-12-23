// La punta a punta de un paquete en varios trozos a la vez, en la misma máquina:
// cada trozo es otro Playwright, con su servidor, su base y su puerto. Es para
// una prueba que usa una sola base y por eso corre de a una (Talento).
//
// Promete: ordenes() da un Playwright por trozo, que entre todos corren cada
// prueba una vez; con «--shard=2/3», lo que toca a la segunda de tres máquinas
// (reparto.ts), también en trozos; con otros argumentos (un archivo, --grep, --ui) da uno solo, tal
// como se pidió, para trabajar en su computadora. juntarTrozos() une lo que
// dejó cada trozo en la hoja del paquete, y frena si falta el de alguno: el
// informe por ola creería que el paquete corrió entero.
// Asume: playwright.config.ts usa reporter-playwright.ts y pide su puerto con
// puerto-libre.ts, así dos trozos no chocan.

import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { archivoDeResultados } from "./reporter-playwright.ts";

/** Qué máquina es esta y de cuántas, según «--shard=2/3». Sin él, la única. */
function maquina(argumentos: readonly string[]): { esta: number; de: number } | null {
  const [primero, ...otros] = argumentos;
  if (primero === undefined) return { esta: 1, de: 1 };
  if (otros.length > 0 || !primero.startsWith("--shard=")) return null;
  const [, esta = 0, de = 0] = (primero.match(/^--shard=(\d+)\/(\d+)$/) ?? []).map(Number);
  if (esta < 1 || esta > de) throw new Error(`No se entiende ${primero}: use --shard=1/2.`);
  return { esta, de };
}

/** Los números de los trozos que corren aquí, o ninguno si corre un solo Playwright. */
export function numeros(trozos: number, argumentos: readonly string[]): number[] {
  if (!Number.isInteger(trozos) || trozos < 1) {
    throw new Error("Diga en cuántos trozos: node e2e-en-trozos.mjs . 2");
  }
  const donde = maquina(argumentos);
  if (donde === null || trozos * donde.de === 1) return [];
  return Array.from({ length: trozos }, (_, i) => (donde.esta - 1) * trozos + i + 1);
}

/** Los argumentos de cada Playwright que se corre. */
export function ordenes(trozos: number, argumentos: readonly string[]): string[][] {
  const suyos = numeros(trozos, argumentos);
  if (suyos.length === 0) return [["test", ...argumentos]];
  const total = trozos * (maquina(argumentos)?.de ?? 1);
  // Cada uno con su carpeta de rastros: Playwright la vacía al empezar.
  return suyos.map((numero) => [
    "test",
    `--shard=${numero}/${total}`,
    `--output=test-results/trozo-${numero}`,
  ]);
}

/** Une las hojas de esos trozos en la del paquete, y borra las de los trozos. */
export function juntarTrozos(configuracion: string, suyos: readonly number[]): void {
  const hojas = suyos.map((numero) => archivoDeResultados(configuracion, numero));
  const faltan = hojas.filter((hoja) => !existsSync(hoja));
  if (faltan.length > 0) throw new Error(`Faltan los resultados de un trozo: ${faltan.join(", ")}`);
  const pruebas = hojas.flatMap(
    (hoja) => (JSON.parse(readFileSync(hoja, "utf8")) as { pruebas: unknown[] }).pruebas,
  );
  writeFileSync(archivoDeResultados(configuracion), `${JSON.stringify({ pruebas }, null, 2)}\n`);
  for (const hoja of hojas) rmSync(hoja);
}
