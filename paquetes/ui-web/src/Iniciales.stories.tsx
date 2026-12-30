// Las iniciales en un círculo: un nombre, uno de una letra, uno sin nombre y la grande.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ConIniciales, Iniciales } from "./Iniciales.tsx";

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
/** Un negocio va en un cuadro, y sin nombre lleva una tienda (R46). */
export const DeUnNegocio: Historia = {
  args: { nombre: "Panadería Trigo Dorado", forma: "cuadro", tamano: "grande", tono: "suave" },
};
export const DeUnNegocioSinNombre: Historia = {
  args: { nombre: "", forma: "cuadro", tamano: "grande", tono: "suave" },
};
/** En una fila de una tabla: las iniciales y, al lado, el nombre y su correo. */
export const ConSusDatos: Historia = {
  render: ({ nombre }) => (
    <ConIniciales nombre={nombre}>
      <span>{nombre}</span>
      <span>rosa.quispe.de.la.cruz@example.com</span>
    </ConIniciales>
  ),
};
