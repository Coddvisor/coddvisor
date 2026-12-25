// Las esquinas con la vista abierta: los tres botones de abajo llaman a
// Uniwind.updateCSSVariables sin pasar por Storybook ni recargar nada. La
// prueba mira que el botón y la tarjeta de arriba, ya dibujados, cambien.
import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { View } from "react-native";
import { Boton } from "./Boton";
import { Tarjeta } from "./Tarjeta";
import { ESCALAS, ponerRadios } from "./Tema";
import { Parrafo } from "./Texto";

function Vista() {
  return (
    <View className="flex-col gap-4">
      <Tarjeta testID="tarjeta">
        <Parrafo>Lo de esta tarjeta ya está dibujado.</Parrafo>
        <Boton testID="boton">Guardar</Boton>
      </Tarjeta>
      <View className="flex-row gap-2">
        {ESCALAS.map((escala) => (
          <Boton
            key={escala}
            intent="secundario"
            testID={`escala-${escala}`}
            alTocar={() => ponerRadios(escala)}
          >
            {escala}
          </Boton>
        ))}
      </View>
    </View>
  );
}

const meta = { title: "Teléfono/Esquinas", component: Vista } satisfies Meta<typeof Vista>;
export default meta;

export const ConLaVistaAbierta: StoryObj<typeof meta> = {};
