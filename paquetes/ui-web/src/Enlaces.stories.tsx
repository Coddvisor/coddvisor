// Los enlaces: uno suelto o dentro de una frase, subrayado (EX-18), y uno con la forma de un botón. Los
// textos de las historias son de muestra: las pantallas usan el catálogo.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { BotonEnlace, Enlace, EnlaceEnFrase } from "./Boton.tsx";
import { Parrafo } from "./Texto.tsx";

const meta: Meta<typeof Enlace> = {
  title: "Botones/Enlace",
  component: Enlace,
  args: { href: "#", children: "Ver el aviso" },
};
export default meta;
type Historia = StoryObj<typeof Enlace>;

export const Suelto: Historia = {};
export const EnUnaFrase: Historia = {
  render: () => (
    <Parrafo>
      Para un reclamo formal, use el <EnlaceEnFrase href="#">libro de reclamaciones</EnlaceEnFrase>.
    </Parrafo>
  ),
};
export const ConLaFormaDeUnBoton: StoryObj<typeof BotonEnlace> = {
  render: () => (
    <BotonEnlace href="#" intent="secundario">
      Publicar un aviso
    </BotonEnlace>
  ),
};
