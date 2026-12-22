// La primera pantalla. Hoy la app solo tiene la pantalla de muestra
// («La app arranca»): en la variante de pruebas lleva a ella. En la de las
// tiendas no muestra nada todavía; las pantallas de la ola 1 llegan después,
// con los componentes de paquetes/ui-movil.
import { Redirect } from "expo-router";

export default function Inicio() {
  if (process.env.EXPO_PUBLIC_VARIANTE === "pruebas") return <Redirect href="/muestra" />;
  return null;
}
