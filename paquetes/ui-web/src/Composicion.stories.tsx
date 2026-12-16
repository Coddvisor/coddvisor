// Cómo se acomodan las piezas: una pila de bloques y un formulario con sus campos uno debajo de otro. Los
// textos de las historias son de muestra: las pantallas usan el catálogo.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { AvisoDeError } from "./AvisoDeError.tsx";
import { Boton } from "./Boton.tsx";
import { BotonDeGoogle } from "./BotonDeGoogle.tsx";
import { CampoDeTexto } from "./Campos.tsx";
import { Formulario, Pila, Tarjeta } from "./Composicion.tsx";
import { Pagina } from "./Pagina.tsx";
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

// La tarjeta que es la página entera, centrada en su ancho de entrar: su título es el de la página.
export const LaTarjetaDeEntrar: Historia = {
  parameters: { layout: "fullscreen" },
  render: () => (
    <Pagina ancho="entrar">
      <Tarjeta titulo="Entre a la muestra" nivel={1}>
        <Parrafo>Use su cuenta de Google. No necesita crear otra contraseña.</Parrafo>
        <AvisoDeError>Google no respondió. Inténtelo otra vez.</AvisoDeError>
        <BotonDeGoogle alTocar={() => undefined}>Continuar con Google</BotonDeGoogle>
      </Tarjeta>
    </Pagina>
  ),
};
