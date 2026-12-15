// Las iniciales en un círculo: un nombre, uno de una letra, uno sin nombre y la grande.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Iniciales } from "./Iniciales.tsx";

const meta: Meta<typeof Iniciales> = {
  title: "Composición/Iniciales",
  component: Iniciales,
  args: { nombre: "Rosa Quispe" },
};
export default meta;
type Historia = StoryObj<typeof Iniciales>;

export const UnNombre: Historia = {};
export const UnNombreConPalabrasQueUnen: Historia = { args: { nombre: "María de los Ángeles" } };
export const UnaLetra: Historia = { args: { nombre: "A" } };
export const SinNombre: Historia = { args: { nombre: "" } };
export const Grande: Historia = { args: { tamano: "grande" } };
