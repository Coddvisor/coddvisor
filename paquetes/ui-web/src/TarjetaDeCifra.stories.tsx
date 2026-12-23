// La tarjeta con su cifra: con una sola parte, con veinte (se ven tres y cuántas más), la elegida y la de
// un título de 120 caracteres en el ancho de un teléfono.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { TarjetaDeCifra } from "./TarjetaDeCifra.tsx";

const meta: Meta<typeof TarjetaDeCifra> = {
  title: "Composición/Tarjeta con su cifra",
  component: TarjetaDeCifra,
  parameters: { layout: "padded" },
  args: {
    cifra: "S/ 1,300.00",
    unidad: "al mes",
    titulo: "Cajera",
    href: "#aviso",
    datos: ["Comas", "Caja", "Publicado hoy"],
  },
};
export default meta;
type Historia = StoryObj<typeof TarjetaDeCifra>;

export const UnaParte: Historia = {
  args: { partes: ["48 horas por semana, en 6 días, para 1 persona"] },
};
export const VeintePartes: Historia = {
  args: {
    partes: [
      "S/ 1,130.00 al mes, 48 horas por semana, en 6 días, para 1 persona",
      "S/ 1,140.00 al mes, 48 horas por semana, en 6 días, para 2 personas",
      "S/ 1,150.00 al mes, 48 horas por semana, en 6 días, para 3 personas",
    ],
    resto: "y 17 opciones más",
  },
};
/** La vista previa al publicar: igual, sin enlace. */
export const Muestra: Historia = {
  args: { muestra: true, cifra: "Sueldo por definir", unidad: "" },
};
export const Elegida: Historia = { args: { elegida: true } };
export const TituloLargo: Historia = {
  args: {
    titulo:
      "Ayudante de cocina y de atención en el mostrador de una pollería de barrio, con turno rotativo de lunes a sábado........",
    datos: ["San Juan de Lurigancho", "Cocina", "Publicado el 09/12/2026"],
  },
};
