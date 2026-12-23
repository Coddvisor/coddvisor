// La cifra grande con su unidad: lo que paga un aviso, sola, en partes en sus tres tamaños, y en el ancho
// de un teléfono con un monto largo.
// Los textos son de muestra: las pantallas usan el catálogo.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Cifra, type ParteDeLaCifra } from "./Texto.tsx";

const meta: Meta<typeof Cifra> = {
  title: "Texto/Cifra",
  component: Cifra,
  parameters: { layout: "padded" },
  args: { numero: "S/ 1,130.00", unidad: "al mes" },
};
export default meta;

/** Las partes como las da el formateador del país para el Perú. */
const enSoles = (entero: string): readonly ParteDeLaCifra[] => [
  // biome-ignore lint/plugin/vf-05: es una muestra; en una pantalla las partes las da el formateador del país
  { tipo: "simbolo", texto: "S/" },
  { tipo: "espacio", texto: "\u00a0" },
  { tipo: "entero", texto: entero },
  { tipo: "fraccion", texto: ".00" },
];
const enTresTamanos = (entero: string) => (
  <>
    {(["chica", "mediana", "grande"] as const).map((tamano) => (
      <Cifra key={tamano} tamano={tamano} numero={enSoles(entero)} unidad="al mes" />
    ))}
  </>
);

type Historia = StoryObj<typeof Cifra>;

export const ConUnidad: Historia = {};
export const SinUnidad: Historia = { args: { unidad: undefined } };
export const MontoLargo: Historia = { args: { numero: "S/ 1,234,567,890.00", unidad: "por día" } };
export const EnPartes: Historia = { render: () => enTresTamanos("1,300") };
export const NueveCifras: Historia = { render: () => enTresTamanos("123,456,789") };
