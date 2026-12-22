// El encabezado de una página: con «Volver», título, bajada y acciones; solo el título; y la portada
// oscura de una página de inicio.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Boton } from "./Boton.tsx";
import { Encabezado } from "./Encabezado.tsx";

const meta: Meta<typeof Encabezado> = {
  title: "Marco/Encabezado",
  component: Encabezado,
  args: { titulo: "Mis avisos" },
};
export default meta;
type Historia = StoryObj<typeof Encabezado>;

export const Completo: Historia = {
  args: {
    volver: { texto: "Volver a su cuenta", href: "#cuenta" },
    bajada: "Lo que publicó su negocio, con lo que falta para que se vea.",
    acciones: <Boton>Invitar a alguien</Boton>,
  },
};
export const SoloElTitulo: Historia = {};
export const Portada: Historia = {
  args: {
    portada: true,
    antetitulo: "Muestre su talento y consiga trabajo cerca de casa",
    titulo: "Trabajos cerca de usted",
    bajada: "Postular no le cuesta nada. Usted elige a qué negocio le muestra su celular.",
  },
  parameters: { layout: "fullscreen" },
};
