// Lo que hay que comprobar dentro de un párrafo: pesa más y va en el color del texto, también en la bajada.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Parrafo, Resaltado } from "./Texto.tsx";

const meta = {
  title: "Resaltado",
  component: Resaltado,
  args: { children: "rosa.quispe@example.com" },
} satisfies Meta<typeof Resaltado>;
export default meta;

export const EnLaBajada: StoryObj<typeof meta> = {
  render: (args) => (
    <Parrafo tono="bajada">
      Enviamos un código de 6 números a <Resaltado {...args} />.
    </Parrafo>
  ),
};
