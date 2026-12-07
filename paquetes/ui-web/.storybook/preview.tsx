// Cada historia, con la hoja de la web y el modo elegido arriba: claro u oscuro.
import type { Decorator, Preview } from "@storybook/react-vite";
import "../src/estilos.css";

const conModo: Decorator = (Historia, contexto) => {
  document.documentElement.dataset.theme = contexto.globals.modo === "oscuro" ? "dark" : "light";
  return <Historia />;
};

const preview: Preview = {
  decorators: [conModo],
  globalTypes: {
    modo: {
      description: "Claro u oscuro",
      toolbar: { items: ["claro", "oscuro"], dynamicTitle: true },
    },
  },
  initialGlobals: { modo: "claro" },
};

export default preview;
