// Las tarjetas en dos columnas, y en una en el teléfono.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Rejilla } from "./Rejilla.tsx";
import { TarjetaDeCifra } from "./TarjetaDeCifra.tsx";

const meta: Meta<typeof Rejilla> = {
  title: "Composición/Rejilla",
  component: Rejilla,
  parameters: { layout: "padded" },
  args: {
    nombre: "Trabajos publicados",
    elementos: ["Cajera", "Ayudante de cocina", "Repartidor"].map((p) => ({
      clave: p,
      nodo: (
        <TarjetaDeCifra
          titulo={p}
          href="#aviso"
          opciones={[{ cifra: "S/ 1,130.00", unidad: "al mes" }]}
          pie="Publicado hoy"
        />
      ),
    })),
  },
};
export default meta;
type Historia = StoryObj<typeof Rejilla>;

export const TresTarjetas: Historia = {};
