// Los cinco anchos de página, con un encabezado y un párrafo: la ancha, la angosta, la de lectura, la de entrar y la columna
// de hoy.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Encabezado } from "./Encabezado.tsx";
import { Pagina } from "./Pagina.tsx";
import { Parrafo } from "./Texto.tsx";

const meta: Meta<typeof Pagina> = {
  title: "Marco/Página",
  component: Pagina,
  parameters: { layout: "fullscreen" },
  args: {
    children: (
      <>
        <Encabezado titulo="Mis avisos" bajada="Lo que publicó su negocio." />
        <Parrafo>El contenido de la página va aquí, dentro de su ancho.</Parrafo>
      </>
    ),
  },
};
export default meta;
type Historia = StoryObj<typeof Pagina>;

export const Ancha: Historia = { args: { ancho: "ancha" } };
export const Angosta: Historia = { args: { ancho: "angosta" } };
export const DeLectura: Historia = { args: { ancho: "lectura" } };
export const DeEntrar: Historia = { args: { ancho: "entrar" } };
export const Columna: Historia = { args: { ancho: "columna" } };
