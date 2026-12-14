// La lista con barras de las cifras del panel del equipo (RF-TAL-24): lo más
// visto, por tipo de página. Con datos de ejemplo.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ListaConBarras } from "./Graficos.tsx";

const meta: Meta<typeof ListaConBarras> = {
  title: "Cifras/Lista con barras",
  component: ListaConBarras,
  args: {
    nombre: "Lo más visto",
    filas: [
      { id: "avisos", texto: "La lista de avisos", valor: 412, valorTexto: "412" },
      { id: "aviso", texto: "Un aviso", valor: 288, valorTexto: "288" },
      { id: "portada", texto: "La portada", valor: 150, valorTexto: "150" },
      { id: "otra", texto: "Otras páginas", valor: 9, valorTexto: "9" },
    ],
  },
};
export default meta;

export const LoMasVisto: StoryObj<typeof ListaConBarras> = {};
