// La configuración de la app del teléfono para Expo («La app arranca»).
//
// La variante se fija al compilar, con EXPO_PUBLIC_VARIANTE (decisión 11):
// «pruebas» trae la pantalla de muestra, que GitHub abre en un emulador; con
// cualquier otro valor, o sin él, es la versión para las tiendas, sin la
// muestra. Así, olvidarse de la variante nunca deja la muestra en una tienda.
// Expo pone el valor en el código al compilar, y Metro quita la rama que no
// corre; «revisar-tienda» comprueba que de verdad la quitó.
//
// Aquí no va ningún país (FR-01): el país, su formato y su zona llegan como
// datos del negocio.
import type { ExpoConfig } from "expo/config";

const configuracion: ExpoConfig = {
  name: "Coddvisor",
  slug: "coddvisor",
  scheme: "coddvisor",
  version: "0.0.0",
  orientation: "portrait",
  userInterfaceStyle: "automatic",
  ios: { bundleIdentifier: "com.coddvisor.app", supportsTablet: false },
  android: { package: "com.coddvisor.app" },
  plugins: ["expo-router"],
  experiments: { typedRoutes: false },
};

export default configuracion;
