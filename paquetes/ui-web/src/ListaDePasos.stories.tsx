// Los tres pasos de un negocio.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ListaDePasos } from "./ListaDePasos.tsx";

const meta: Meta<typeof ListaDePasos> = {
  title: "Composición/Lista de pasos",
  component: ListaDePasos,
  parameters: { layout: "padded" },
  args: {
    pasos: [
      { nombre: "Registre su negocio", texto: "Con su RUC y la dirección de su local." },
      { nombre: "Publique su aviso", texto: "Diga el puesto, el sueldo y las horas." },
      {
        nombre: "Responda a quienes postulan",
        texto: "Invite a una entrevista a quien le interese.",
      },
    ],
  },
};
export default meta;
type Historia = StoryObj<typeof ListaDePasos>;

export const TresPasos: Historia = {};
