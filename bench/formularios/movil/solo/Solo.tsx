// La pantalla de una sola versión del formulario, sin los botones de la
// prueba: es la que se exporta para pesar cada librería (medir/peso.mjs).
import type { ComponentType } from "react";
import { ScrollView } from "react-native";
import type { PropsDeFormulario } from "../../comun/controles.ts";

const nada = () => {};

export function Solo({ Formulario }: { readonly Formulario: ComponentType<PropsDeFormulario> }) {
  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="always">
      <Formulario validar="al-enviar" alEnviar={nada} />
    </ScrollView>
  );
}
