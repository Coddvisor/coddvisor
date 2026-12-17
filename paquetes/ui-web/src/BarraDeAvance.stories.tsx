// La barra de avance: el texto antes y la barra después (EX-21), vacía, a medias y llena.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { BarraDeAvance } from "./BarraDeAvance.tsx";

const meta: Meta<typeof BarraDeAvance> = {
  title: "Estados/Barra de avance",
  component: BarraDeAvance,
  args: { valor: 3, maximo: 12, children: "Tiene 3 de 12 postulaciones abiertas." },
};
export default meta;
type Historia = StoryObj<typeof BarraDeAvance>;

export const AMedias: Historia = {};
export const Vacia: Historia = {
  args: { valor: 0, children: "Tiene 0 de 12 postulaciones abiertas." },
};
export const Llena: Historia = {
  args: { valor: 12, children: "Tiene 12 de 12 postulaciones abiertas." },
};
