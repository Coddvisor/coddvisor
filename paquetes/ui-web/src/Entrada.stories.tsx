// El lema con su franja y las píldoras que llevan de una página a otra: las piezas de la tarjeta de
// Entrar de Coddvisor Talento (R12).
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Lema } from "./Lema.tsx";
import { PildorasDeEnlaces } from "./PildorasDeEnlaces.tsx";

const meta: Meta<typeof Lema> = { title: "Composición/Entrada", component: Lema };
export default meta;

export const UnLema: StoryObj<typeof Lema> = {
  render: () => <Lema>Muestre su talento y consiga trabajo cerca de casa</Lema>,
};
export const DosLados: StoryObj<typeof PildorasDeEnlaces> = {
  render: () => (
    <PildorasDeEnlaces
      nombre="¿Qué busca?"
      enlaces={[
        { texto: "Busco trabajo", href: "#trabajo", actual: true },
        { texto: "Busco gente", href: "#gente" },
      ]}
    />
  ),
};
