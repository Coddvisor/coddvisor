// Escribe aplicaciones/talento/src/cv/generado/cv.json desde el CV de cada país
// (herramientas/cv-de-paises.ts). Se corre cada vez que cambia un
// paquetes/paises/<país>/cv.json:
//
//   node herramientas/cv-de-paises.mjs

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("../", import.meta.url));
const { ARCHIVO_GENERADO, cvDeLosPaises, juntarCv } = await import("./cv-de-paises.ts");
const destino = join(raiz, ARCHIVO_GENERADO);
mkdirSync(dirname(destino), { recursive: true });
writeFileSync(destino, juntarCv(cvDeLosPaises(raiz)));
console.log(ARCHIVO_GENERADO);
