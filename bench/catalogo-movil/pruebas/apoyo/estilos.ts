// Carga en Uniwind la hoja ya compilada para el teléfono, como la carga la app
// al arrancar: el archivo llama a Uniwind.__reinit con las clases y las
// variables. Cada archivo de pruebas carga una sola hoja.
import { join } from "node:path";

export type Hoja = "global" | "global.encadenado";

export function cargarEstilos(hoja: Hoja = "global") {
  require(join(process.cwd(), ".estilos-del-telefono", `${hoja}.ios.js`));
}
