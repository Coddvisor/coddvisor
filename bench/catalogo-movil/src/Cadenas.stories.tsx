// Tres piezas cuyo color llega por una cadena de variables en los tokens: la
// línea de la franja lee el fondo (y en oscuro, el borde de los controles), y
// lo que flota lee la tarjeta y la tinta. Sirven para medir que cada cadena
// llega a su valor, en las dos escrituras del tema.
import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { Text, View } from "react-native";

function Vista() {
  return (
    <View className="flex-col gap-4">
      <View testID="franja" className="h-control rounded-control bg-brand-stripe-line" />
      <View testID="flota" className="rounded-panel bg-popover p-4">
        <Text testID="sobre-lo-que-flota" className="font-sans text-body text-popover-foreground">
          El color de esta caja sale de otra variable, y esa, de otra.
        </Text>
      </View>
    </View>
  );
}

const meta = { title: "Teléfono/Cadenas", component: Vista } satisfies Meta<typeof Vista>;
export default meta;

export const DeVariables: StoryObj<typeof meta> = {};
