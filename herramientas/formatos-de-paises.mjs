// Escribe paquetes/textos/generado/formatos.json desde el formato de cada país
// (herramientas/formatos-de-paises.ts). Se corre cada vez que cambia un
// paquetes/paises/<país>/formato.json:
//
//   node herramientas/formatos-de-paises.mjs

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("../", import.meta.url));
const { ARCHIVO_GENERADO, formatosDeLosPaises, juntarFormatos } = await import(
  "./formatos-de-paises.ts"
);
const destino = join(raiz, ARCHIVO_GENERADO);
mkdirSync(dirname(destino), { recursive: true });
writeFileSync(destino, juntarFormatos(formatosDeLosPaises(raiz)));
console.log(ARCHIVO_GENERADO);
