// Cada historia, con la hoja de la web y el modo elegido arriba: claro u oscuro.

import { temas } from "@coddvisor/tokens";
import type { Decorator, Preview } from "@storybook/react-vite";
import "../src/estilos.css";

// Los nombres del modo son los de los tokens y los de la web (data-tema="claro" u "oscuro"): con otro nombre,
// Storybook se vería siempre en claro.
const [claro, oscuro] = temas;

const conModo: Decorator = (Historia, contexto) => {
  document.documentElement.dataset.tema = contexto.globals.modo === oscuro ? oscuro : claro;
  return <Historia />;
};

const preview: Preview = {
  decorators: [conModo],
  globalTypes: {
    modo: {
      description: "Claro u oscuro",
      toolbar: { items: [...temas], dynamicTitle: true },
    },
  },
  initialGlobals: { modo: claro },
};

export default preview;
