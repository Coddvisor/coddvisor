// Las etiquetas: solo para leer, y las que se quitan. Los textos son de muestra.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { type Etiqueta, Etiquetas } from "./Etiquetas.tsx";

const meta: Meta<typeof Etiquetas> = {
  title: "Listas/Etiquetas",
  component: Etiquetas,
  parameters: { layout: "padded" },
};
export default meta;
type Historia = StoryObj<typeof Etiquetas>;

const DISTRITOS: readonly Etiqueta[] = [
  { valor: "1", texto: "San Juan de Lurigancho, Lima" },
  { valor: "2", texto: "Comas, Lima" },
  { valor: "3", texto: "Ate, Lima" },
];

export const ParaLeer: Historia = {
  render: () => (
    <Etiquetas
      nombre="Trabajos que busca"
      etiquetas={[
        { valor: "panaderia", texto: "Panadería" },
        { valor: "almacen", texto: "Almacén" },
      ]}
    />
  ),
};

export const QueSeQuitan: Historia = {
  render: function Historia() {
    const [quedan, setQuedan] = useState(DISTRITOS);
    return (
      <Etiquetas
        nombre="Distritos a los que puede ir"
        etiquetas={quedan}
        alQuitar={(valor) => setQuedan((q) => q.filter((d) => d.valor !== valor))}
        quitar={(texto) => `Quitar ${texto}`}
      />
    );
  },
};
