// jest-expo preparado para Uniwind: las tres piezas que hacen falta para que
// una prueba vea el estilo que sale de className (el informe dice por qué).
const deFabrica = require("jest-expo/jest-preset");

// Lo que Babel no transforma dentro de node_modules: la lista de jest-expo
// («todo, menos estos paquetes»), con uniwind sumado a los paquetes. Se lee de
// jest-expo para no copiarla: si jest-expo la cambia, esta la sigue.
const MENOS_ESTOS = "/node_modules/(?!(";
const loQueNoSeTransforma = deFabrica.transformIgnorePatterns.map((patron) =>
  patron.startsWith(MENOS_ESTOS) ? patron.replace(MENOS_ESTOS, `${MENOS_ESTOS}uniwind|`) : patron,
);
if (!loQueNoSeTransforma.some((patron) => patron.includes("uniwind|"))) {
  throw new Error("jest-expo cambió su lista de paquetes que se transforman: revise este archivo");
}

/** @type {import("jest").Config} */
module.exports = {
  preset: "jest-expo",
  roots: ["<rootDir>/pruebas/preparado"],
  // 1. «react-native» lleva a los componentes de Uniwind, como en Metro.
  resolver: "<rootDir>/pruebas/apoyo/resolvedor.cjs",
  // 2. Uniwind llega al teléfono como TypeScript sin compilar: Babel lo lee.
  transformIgnorePatterns: loQueNoSeTransforma,
  // 3. La hoja, compilada para el teléfono antes de correr.
  globalSetup: "<rootDir>/pruebas/apoyo/compilar-estilos.cjs",
};
