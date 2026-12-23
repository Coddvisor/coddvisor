// El catálogo del teléfono en el navegador (prueba T9): Storybook para React
// Native Web con Vite, Tailwind 4 y Uniwind. Las historias son las de src/.
// Con TEMA=encadenado usa la escritura encadenada del tema
// (src/global.encadenado.css); sin él, la resuelta (src/global.css).
// Se corre desde bench/catalogo-movil/: Uniwind busca su hoja desde ahí.
import { fileURLToPath } from "node:url";
import type { StorybookConfig } from "@storybook/react-native-web-vite";
import tailwindcss from "@tailwindcss/vite";
import { uniwind } from "uniwind/vite";

const HOJA = process.env.TEMA === "encadenado" ? "src/global.encadenado.css" : "src/global.css";

const configuracion: StorybookConfig = {
  framework: "@storybook/react-native-web-vite",
  stories: ["../src/**/*.stories.tsx"],
  core: { disableTelemetry: true },
  viteFinal: async (vite) => {
    const { mergeConfig } = await import("vite");
    return mergeConfig(vite, {
      plugins: [tailwindcss(), uniwind({ cssEntryFile: HOJA })],
      resolve: {
        alias: [
          {
            find: "hoja-del-catalogo",
            replacement: fileURLToPath(new URL(`../${HOJA}`, import.meta.url)),
          },
        ],
      },
    });
  },
};

export default configuracion;
