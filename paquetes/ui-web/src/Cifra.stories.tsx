// La cifra grande con su unidad: lo que paga un aviso, sola y en el ancho de un teléfono con un monto largo.
// Los textos son de muestra: las pantallas usan el catálogo.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Cifra } from "./Texto.tsx";

const meta: Meta<typeof Cifra> = {
  title: "Texto/Cifra",
  component: Cifra,
  parameters: { layout: "padded" },
  args: { numero: "S/ 1,130.00", unidad: "al mes" },
};
export default meta;
type Historia = StoryObj<typeof Cifra>;

export const ConUnidad: Historia = {};
export const SinUnidad: Historia = { args: { unidad: undefined } };
export const MontoLargo: Historia = { args: { numero: "S/ 1,234,567,890.00", unidad: "por día" } };
