// Las piezas de las cifras del panel del equipo (RF-TAL-24): el gráfico de una
// semana, con hoy destacado, y lo más visto. Con datos de ejemplo.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { GraficoDeBarras } from "./Graficos.tsx";

const DIAS = [
  ["lun", "Lunes", 42],
  ["mar", "Martes", 58],
  ["mie", "Miércoles", 31],
  ["jue", "Jueves", 77],
  ["vie", "Viernes", 64],
  ["sab", "Sábado", 12],
  ["dom", "Domingo", 25],
] as const;

const meta: Meta<typeof GraficoDeBarras> = {
  title: "Cifras/Grafico de barras",
  component: GraficoDeBarras,
  args: {
    nombre: "Visitas de los últimos 7 días",
    barras: DIAS.map(([id, dia, n]) => ({
      id,
      valor: n,
      texto: id === "dom" ? `${dia}, hoy: ${n} visitas` : `${dia}: ${n} visitas`,
    })),
    destacada: "dom",
  },
};
export default meta;

export const Semana: StoryObj<typeof GraficoDeBarras> = {};
export const SinVisitas: StoryObj<typeof GraficoDeBarras> = {
  args: {
    barras: DIAS.map(([id, dia]) => ({
      id,
      valor: 0,
      texto: id === "dom" ? `${dia}, hoy: 0 visitas` : `${dia}: 0 visitas`,
    })),
  },
};
