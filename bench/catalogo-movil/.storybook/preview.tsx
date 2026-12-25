// Cada historia, con la hoja del catálogo, el modo y las esquinas elegidos
// arriba. Los nombres son los de los tokens (claro u oscuro; suave, recto o
// redondo), como en el Storybook de la web.
import type { Decorator, Preview } from "@storybook/react-native-web-vite";
import { View } from "react-native";
import "hoja-del-catalogo";
import { ESCALA_DE_FABRICA, ESCALAS, MODO_DE_FABRICA, MODOS, Tema } from "../src/Tema";

const conTema: Decorator = (Historia, contexto) => (
  <Tema modo={contexto.globals.modo} radios={contexto.globals.radios}>
    <View testID="fondo" className="min-h-screen bg-background p-4">
      <Historia />
    </View>
  </Tema>
);

const preview: Preview = {
  decorators: [conTema],
  parameters: { layout: "fullscreen" },
  globalTypes: {
    modo: {
      description: "Claro u oscuro",
      toolbar: { items: [...MODOS], dynamicTitle: true },
    },
    radios: {
      description: "Las esquinas del negocio",
      toolbar: { items: [...ESCALAS], dynamicTitle: true },
    },
  },
  initialGlobals: { modo: MODO_DE_FABRICA, radios: ESCALA_DE_FABRICA },
};

export default preview;
