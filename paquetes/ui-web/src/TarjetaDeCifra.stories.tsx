// La tarjeta con su cifra: con una sola parte, con veinte (se ven tres y cuántas más), la elegida y la de
// un título de 120 caracteres en el ancho de un teléfono.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { TarjetaDeCifra } from "./TarjetaDeCifra.tsx";

const meta: Meta<typeof TarjetaDeCifra> = {
  title: "Composición/Tarjeta con su cifra",
  component: TarjetaDeCifra,
  parameters: { layout: "padded" },
  args: {
    titulo: "Cajera",
    href: "#aviso",
    datos: ["Comas", "Caja"],
    opciones: [
      {
        cifra: "S/ 1,300.00",
        unidad: "al mes",
        detalle: "48 horas por semana, en 6 días, para 1 persona",
      },
    ],
    pie: "Publicado hoy",
    accion: "Ver el aviso",
  },
};
export default meta;
type Historia = StoryObj<typeof TarjetaDeCifra>;

export const UnaParte: Historia = {};
export const VeintePartes: Historia = {
  args: {
    opciones: [1130, 1140, 1150].map((monto, i) => ({
      // biome-ignore lint/plugin/vf-05: es una muestra; en una pantalla la cifra la da el formateador del país
      cifra: `S/ ${monto.toLocaleString("en-US")}.00`,
      unidad: "al mes",
      detalle: `48 horas por semana, en 6 días, para ${i + 1} personas`,
    })),
    resto: "y 17 opciones más",
  },
};
/** La vista previa al publicar: igual, sin enlace. */
export const Muestra: Historia = {
  args: { muestra: true, opciones: [{ cifra: "Sueldo por definir" }], pie: undefined },
};
export const Elegida: Historia = { args: { elegida: true } };
export const TituloLargo: Historia = {
  args: {
    titulo:
      "Ayudante de cocina y de atención en el mostrador de una pollería de barrio, con turno rotativo de lunes a sábado........",
    datos: ["San Juan de Lurigancho", "Cocina"],
    pie: "Publicado el 09/12/2026",
  },
};
