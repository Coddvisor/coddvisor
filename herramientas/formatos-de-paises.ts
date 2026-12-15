// Junta el formato de cada país (paquetes/paises/<país>/formato.json) en un
// archivo generado de paquetes/textos, sin nombrar ningún país: recorre las
// carpetas de paquetes/paises/ («La app arranca», decisión 2). Así el
// formateador de textos lee el formato como dato y no importa el paquete de un
// país (FR-01).
//
// Promete: lo generado tiene { comentario, paises: { <CÓDIGO>: formato } }, con
// cada país por su código en mayúsculas y en orden, y cada formato revisado por
// leerFormatoDePais. Lo escribe herramientas/formatos-de-paises.mjs; la prueba de
// la raíz exige que coincida con su fuente. Chile no está: vive solo en las
// pruebas de textos.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { leerFormatoDePais } from "../paquetes/textos/formato-de-pais.ts";

/** Dónde queda lo generado, desde la raíz del repositorio. */
export const ARCHIVO_GENERADO = "paquetes/textos/generado/formatos.json";

export interface FormatoLeido {
  /** La carpeta del país en paquetes/paises/: «pe». */
  readonly pais: string;
  readonly texto: string;
}

/** Los formato.json de cada carpeta de paquetes/paises/ que tiene uno. */
export function formatosDeLosPaises(raiz: string): FormatoLeido[] {
  const carpeta = join(raiz, "paquetes", "paises");
  return readdirSync(carpeta, { withFileTypes: true })
    .filter((e) => e.isDirectory() && existsSync(join(carpeta, e.name, "formato.json")))
    .map((e) => ({
      pais: e.name,
      texto: readFileSync(join(carpeta, e.name, "formato.json"), "utf8"),
    }));
}

/** El texto de lo generado, siempre igual para la misma fuente. */
export function juntarFormatos(formatos: readonly FormatoLeido[]): string {
  const paises: Record<string, unknown> = {};
  for (const { pais, texto } of [...formatos].sort((a, b) => a.pais.localeCompare(b.pais))) {
    paises[pais.toUpperCase()] = leerFormatoDePais(JSON.parse(texto), pais);
  }
  const generado = {
    comentario:
      "Generado por herramientas/formatos-de-paises.mjs desde paquetes/paises/*/formato.json. No se edita a mano.",
    paises,
  };
  return `${JSON.stringify(generado, null, 2)}\n`;
}
