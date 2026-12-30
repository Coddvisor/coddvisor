// Las pestañas de una lista partida en grupos: con pocas, que caben, y con las que se deslizan en el teléfono.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Pestanas } from "./Pestanas.tsx";
import { Parrafo } from "./Texto.tsx";

const ETAPAS = [
  { clave: "todas", texto: "Todas", cuenta: "1,204" },
  { clave: "nuevos", texto: "Nuevos", cuenta: "4" },
  { clave: "me_interesan", texto: "Me interesan", cuenta: "1" },
  { clave: "entrevista", texto: "Entrevista", cuenta: "1" },
  { clave: "para_la_proxima", texto: "Para la próxima", cuenta: "0" },
  { clave: "esta_vez_no", texto: "Esta vez no", cuenta: "12" },
];

function Ejemplo({ pestanas, inicial }: { pestanas: typeof ETAPAS; inicial: string }) {
  const [elegida, setElegida] = useState(inicial);
  return (
    <Pestanas nombre="Etapas" pestanas={pestanas} elegida={elegida} alElegir={setElegida}>
      <Parrafo>Se ve: {pestanas.find((p) => p.clave === elegida)?.texto}.</Parrafo>
    </Pestanas>
  );
}

const meta: Meta<typeof Pestanas> = {
  title: "Navegación/Pestañas",
  component: Pestanas,
  parameters: { layout: "padded" },
};
export default meta;

export const Dos: StoryObj = {
  render: () => <Ejemplo pestanas={ETAPAS.slice(0, 2)} inicial="todas" />,
};
/** En el teléfono no caben: la fila se desliza y la elegida queda a la vista. */
export const Seis: StoryObj = { render: () => <Ejemplo pestanas={ETAPAS} inicial="todas" /> };
export const LaUltimaElegida: StoryObj = {
  render: () => <Ejemplo pestanas={ETAPAS} inicial="esta_vez_no" />,
};
