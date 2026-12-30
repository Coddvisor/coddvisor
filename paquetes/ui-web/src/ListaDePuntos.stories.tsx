// Lo que hizo una persona en un trabajo, con viñeta; y lo que conviene saber antes de empezar, con su ícono.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { IconoCorrecto } from "./Iconos.tsx";
import { ListaDePuntos } from "./ListaDePuntos.tsx";

const meta: Meta<typeof ListaDePuntos> = {
  title: "Composición/Lista de puntos",
  component: ListaDePuntos,
  parameters: { layout: "padded" },
  args: {
    puntos: [
      "Piqué y preparé ingredientes",
      "Lavé vajilla y ollas",
      "Preparé las salsas de la casa, los postres y los pedidos para llevar de los fines de semana",
    ],
  },
};
export default meta;
type Historia = StoryObj<typeof ListaDePuntos>;

export const ConVineta: Historia = {};
export const ConIcono: Historia = { args: { icono: <IconoCorrecto /> } };
