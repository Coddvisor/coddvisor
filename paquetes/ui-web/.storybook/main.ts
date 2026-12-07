// Storybook de los componentes de la web: cada componente con su historia, en
// claro y en oscuro (preview.tsx). «pnpm --filter @coddvisor/ui-web historias».

import type { StorybookConfig } from "@storybook/react-vite";
import tailwindcss from "@tailwindcss/vite";

const configuracion: StorybookConfig = {
  framework: "@storybook/react-vite",
  stories: ["../src/**/*.stories.tsx"],
  core: { disableTelemetry: true },
  viteFinal: async (vite) => ({ ...vite, plugins: [...(vite.plugins ?? []), tailwindcss()] }),
};

export default configuracion;
