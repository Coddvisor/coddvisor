// Deja los puestos de cada país (paquetes/paises/<país>/puestos.json) en un archivo por
// país para la web de Talento, sin nombrar ninguno: recorre las carpetas de
// paquetes/paises/ (RF-TAL-48, R40). Uno por país, y no todos juntos como el CV: el
// negocio baja solo los del suyo (RF-TAL-27).
//
// Promete: un <CÓDIGO>.json por país que tenga la lista, ya revisada por
// leerPuestosDePais, y siempre igual para la misma fuente. Los escribe
// herramientas/puestos-de-paises.mjs; la prueba de la raíz exige que estén al día.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { leerPuestosDePais } from "../aplicaciones/talento/src/puestos/datos.ts";

/** Dónde queda lo generado, desde la raíz del repositorio. */
export const CARPETA_GENERADA = "aplicaciones/talento/src/puestos/generado";

export interface PuestosLeidos {
  /** La carpeta del país en paquetes/paises/: «pe». */
  readonly pais: string;
  readonly texto: string;
}

/** Los puestos.json de cada carpeta de paquetes/paises/ que tiene uno. */
export function puestosDeLosPaises(raiz: string): PuestosLeidos[] {
  const carpeta = join(raiz, "paquetes", "paises");
  return readdirSync(carpeta, { withFileTypes: true })
    .filter((e) => e.isDirectory() && existsSync(join(carpeta, e.name, "puestos.json")))
    .map((e) => ({
      pais: e.name,
      texto: readFileSync(join(carpeta, e.name, "puestos.json"), "utf8"),
    }));
}

/** Los archivos que lee la web, con su nombre y su texto. */
export function generarPuestos(
  leidos: readonly PuestosLeidos[],
): { archivo: string; texto: string }[] {
  return leidos.map(({ pais, texto }) => ({
    archivo: `${pais.toUpperCase()}.json`,
    texto: `${JSON.stringify(leerPuestosDePais(JSON.parse(texto), pais), null, 2)}\n`,
  }));
}
