// jest-expo preparado para Uniwind: las tres piezas que hacen falta para que
// una prueba vea el estilo que sale de className (el informe dice por qué).
/** @type {import("jest").Config} */
module.exports = {
  preset: "jest-expo",
  roots: ["<rootDir>/pruebas/preparado"],
  // 1. «react-native» lleva a los componentes de Uniwind, como en Metro.
  resolver: "<rootDir>/pruebas/apoyo/resolvedor.cjs",
  // 2. Uniwind llega al teléfono como TypeScript sin compilar: Babel lo lee.
  //    Es la lista de jest-expo con «uniwind» al final.
  transformIgnorePatterns: [
    "/node_modules/(?!(.pnpm|react-native|@react-native|@react-native-community|expo|@expo|@expo-google-fonts|react-navigation|@react-navigation|@sentry/react-native|native-base|standard-navigation|uniwind))",
    "/node_modules/react-native-reanimated/plugin/",
    "/node_modules/@react-native/babel-preset/",
  ],
  // 3. La hoja, compilada para el teléfono antes de correr.
  globalSetup: "<rootDir>/pruebas/apoyo/compilar-estilos.cjs",
};
