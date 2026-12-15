// Cómo se acomodan las piezas: una pila de bloques y un formulario con sus campos uno debajo de otro. Los
// textos de las historias son de muestra: las pantallas usan el catálogo.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Boton } from "./Boton.tsx";
import { CampoDeTexto } from "./Campos.tsx";
import { Formulario, Pila, Tarjeta } from "./Composicion.tsx";
import { Parrafo } from "./Texto.tsx";

const meta: Meta<typeof Pila> = {
  title: "Composición/Pila y formulario",
  component: Pila,
};
export default meta;
type Historia = StoryObj<typeof Pila>;

export const UnaPila: Historia = {
  render: () => (
    <Pila>
      <Tarjeta titulo="Su negocio">
        <Parrafo>Panadería de muestra</Parrafo>
      </Tarjeta>
      <Tarjeta titulo="Sus avisos">
        <Parrafo>Dos avisos a la vista</Parrafo>
      </Tarjeta>
    </Pila>
  ),
};

export const UnFormulario: StoryObj<typeof Formulario> = {
  render: () => (
    <Formulario>
      <CampoDeTexto etiqueta="Nombre del negocio" name="nombre" />
      <Boton intent="principal" type="submit">
        Guardar
      </Boton>
    </Formulario>
  ),
};
