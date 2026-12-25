// La entrada de la app de la prueba para Expo.
//
// Para pesar cada librería, EXPO_PUBLIC_SOLO deja en la app una sola versión
// del formulario: Expo escribe su valor en el código al exportar, y Metro quita
// las ramas que no corren, con las librerías que solo ellas usan. Sin esa
// variable, la app trae las tres versiones y los botones para elegir: es la que
// se compila para medir en el aparato.
import { registerRootComponent } from "expo";

let App;
if (process.env.EXPO_PUBLIC_SOLO === "a-mano") {
  App = require("./movil/solo/a-mano.tsx").default;
} else if (process.env.EXPO_PUBLIC_SOLO === "rhf") {
  App = require("./movil/solo/rhf.tsx").default;
} else if (process.env.EXPO_PUBLIC_SOLO === "tanstack") {
  App = require("./movil/solo/tanstack.tsx").default;
} else {
  App = require("./movil/App.tsx").default;
}

registerRootComponent(App);
