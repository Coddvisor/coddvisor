// La ruta de la pantalla de muestra. Solo la variante de pruebas trae su
// pantalla: en la de las tiendas, Expo escribe la variante en el código al
// compilar y Metro quita esta rama, con todo lo que la muestra importa
// (decisión 11). Por eso es un require dentro de la condición y no un import
// arriba: un import arriba siempre entra.
import type { ComponentType } from "react";

const Muestra: ComponentType | null =
  process.env.EXPO_PUBLIC_VARIANTE === "pruebas"
    ? (require("../src/muestra/pantalla.tsx") as { Muestra: ComponentType }).Muestra
    : null;

export default function RutaDeLaMuestra() {
  return Muestra === null ? null : <Muestra />;
}
