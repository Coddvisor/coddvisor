// La línea entre dos caminos, con su palabra.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Separador } from "./Separador.tsx";

const meta: Meta<typeof Separador> = {
  title: "Composicion/Separador",
  component: Separador,
  args: { children: "o con su correo" },
};
export default meta;
export const Normal: StoryObj<typeof Separador> = {};
