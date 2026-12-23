// Hace en Jest lo que el resolvedor de Uniwind hace en Metro
// (uniwind/src/bundler/adapters/metro/resolvers.ts): cuando un archivo de la
// app, fuera de node_modules, pide «react-native», recibe los componentes de
// Uniwind, que son los que entienden className. Lo de adentro de node_modules
// (React Native y el propio Uniwind) sigue recibiendo React Native.
const path = require("node:path");
const deReactNative = require("@react-native/jest-preset/jest/resolver.js");

const REACT_NATIVE = path.dirname(require.resolve("react-native/package.json"));

module.exports = (pedido, opciones) => {
  // jest-expo ya cambió «react-native» por la ruta de su carpeta.
  const pideReactNative = pedido === "react-native" || path.resolve(pedido) === REACT_NATIVE;
  const desdeLaApp = !opciones.basedir.split(path.sep).includes("node_modules");
  if (pideReactNative && desdeLaApp) return deReactNative("uniwind/components", opciones);
  return deReactNative(pedido, opciones);
};
