// Junta el CV de cada país (paquetes/paises/<país>/cv.json) en un archivo generado
// de la web de Talento, sin nombrar ningún país: recorre las carpetas de
// paquetes/paises/ (RF-TAL-29, R17). Así la página lee las tarjetas como dato y no
// importa el paquete de un país.
//
// Promete: lo generado tiene { comentario, paises: { <CÓDIGO>: cv } }, con cada país
// por su código en mayúsculas y en orden, y cada cv revisado por leerCvDePais. Lo
// escribe herramientas/cv-de-paises.mjs; la prueba de la raíz exige que coincida con
// su fuente.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { leerCvDePais } from "../aplicaciones/talento/src/cv/datos.ts";

/** Dónde queda lo generado, desde la raíz del repositorio. */
export const ARCHIVO_GENERADO = "aplicaciones/talento/src/cv/generado/cv.json";

export interface CvLeido {
  /** La carpeta del país en paquetes/paises/: «pe». */
  readonly pais: string;
  readonly texto: string;
}

/** Los cv.json de cada carpeta de paquetes/paises/ que tiene uno. */
export function cvDeLosPaises(raiz: string): CvLeido[] {
  const carpeta = join(raiz, "paquetes", "paises");
  return readdirSync(carpeta, { withFileTypes: true })
    .filter((e) => e.isDirectory() && existsSync(join(carpeta, e.name, "cv.json")))
    .map((e) => ({ pais: e.name, texto: readFileSync(join(carpeta, e.name, "cv.json"), "utf8") }));
}

/** El texto de lo generado, siempre igual para la misma fuente. */
export function juntarCv(cvs: readonly CvLeido[]): string {
  const paises: Record<string, unknown> = {};
  for (const { pais, texto } of [...cvs].sort((a, b) => a.pais.localeCompare(b.pais))) {
    paises[pais.toUpperCase()] = leerCvDePais(JSON.parse(texto), pais);
  }
  const generado = {
    comentario:
      "Generado por herramientas/cv-de-paises.mjs desde paquetes/paises/*/cv.json. No se edita a mano.",
    paises,
  };
  return `${JSON.stringify(generado, null, 2)}\n`;
}
