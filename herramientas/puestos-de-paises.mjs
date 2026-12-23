// Escribe aplicaciones/talento/src/puestos/generado/<PAÍS>.json desde los puestos de
// cada país (herramientas/puestos-de-paises.ts). Se corre cada vez que cambia un
// paquetes/paises/<país>/puestos.json:
//
//   node herramientas/puestos-de-paises.mjs

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("../", import.meta.url));
const { CARPETA_GENERADA, generarPuestos, puestosDeLosPaises } = await import(
  "./puestos-de-paises.ts"
);
mkdirSync(join(raiz, CARPETA_GENERADA), { recursive: true });
for (const { archivo, texto } of generarPuestos(puestosDeLosPaises(raiz))) {
  writeFileSync(join(raiz, CARPETA_GENERADA, archivo), texto);
  console.log(`${CARPETA_GENERADA}/${archivo}`);
}
