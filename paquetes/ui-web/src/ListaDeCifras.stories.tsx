// Lo que paga cada opción: pocas, y muchas que se desplazan en la computadora.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ListaDeCifras } from "./ListaDeCifras.tsx";

const opciones = (n: number) =>
  Array.from({ length: n }, (_, i) => ({
    // biome-ignore lint/plugin/vf-05: es una muestra; en una pantalla la cifra la da el formateador del país
    cifra: `S/ ${(1130 + i * 10).toLocaleString("en-US")}.00`,
    unidad: "al mes",
    detalle: "48 horas por semana, en 6 días, para 1 persona",
  }));

const meta: Meta<typeof ListaDeCifras> = {
  title: "Composición/Lista de cifras",
  component: ListaDeCifras,
  parameters: { layout: "padded" },
  args: { opciones: opciones(3) },
};
export default meta;
type Historia = StoryObj<typeof ListaDeCifras>;

export const TresOpciones: Historia = {};
export const VeinteOpciones: Historia = {
  args: { opciones: opciones(20), nombreSiSeDesplaza: "Todas las opciones de pago" },
};
