// Antes de las pruebas preparadas: compila cada hoja para el teléfono con el
// transformador de Metro de Uniwind (medir/estilos-del-telefono.cjs). Las
// pruebas cargan el resultado con pruebas/apoyo/estilos.ts.
const { escribir } = require("../../medir/estilos-del-telefono.cjs");

const HOJAS = ["src/global.css", "src/global.encadenado.css"];

module.exports = async () => {
  for (const hoja of HOJAS) await escribir(hoja, "ios");
};
