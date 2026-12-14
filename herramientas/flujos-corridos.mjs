// Convierte los informes JUnit de Maestro en el archivo -flujos.json de la app,
// donde el informe por ola lo busca (herramientas/flujos-corridos.ts). Lo llama
// la tarea «flujos» de la app, después de las corridas de Maestro:
//
//   node herramientas/flujos-corridos.mjs <carpeta de la app> <informe.xml>...

import { resolve } from "node:path";

const [carpeta, ...informes] = process.argv.slice(2);
if (carpeta === undefined || informes.length === 0) {
  console.error(
    "Uso: node herramientas/flujos-corridos.mjs <carpeta de la app> <informe JUnit de Maestro>...",
  );
  process.exit(1);
}
const { escribirFlujos } = await import("./flujos-corridos.ts");
escribirFlujos(
  resolve(carpeta),
  informes.map((i) => resolve(i)),
);
