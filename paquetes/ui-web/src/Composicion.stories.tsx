// Cómo se acomodan las piezas: una pila de bloques, los bloques con su ícono de un aviso, las tarjetas de
// un formulario por pasos y un formulario con sus campos uno debajo de otro. Los textos de las historias
// son de muestra: las pantallas usan el catálogo.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Boton } from "./Boton.tsx";
import { CampoDeTexto } from "./Campos.tsx";
import { ConIcono, FilaDeBotones, Formulario, Pila, Tarjeta } from "./Composicion.tsx";
import { IconoBillete, IconoEntrar, IconoLista, IconoMaletin } from "./Iconos.tsx";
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

export const BloquesConIcono: Historia = {
  render: () => (
    <Pila>
      <Tarjeta titulo="Lo que hará" icono={<IconoMaletin />}>
        <Parrafo>Cobrar y cuadrar la caja al cierre.</Parrafo>
      </Tarjeta>
      <Tarjeta titulo="Qué le piden" icono={<IconoLista />}>
        <Parrafo>No necesita experiencia.</Parrafo>
      </Tarjeta>
      <Tarjeta titulo="Lo que paga" icono={<IconoBillete />}>
        <Parrafo>48 horas por semana, en 6 días, para 1 persona</Parrafo>
      </Tarjeta>
    </Pila>
  ),
};

export const PorPasos: Historia = {
  render: () => (
    <Pila>
      <Tarjeta titulo="El puesto" paso={1}>
        <Parrafo>Qué hará la persona y dónde.</Parrafo>
      </Tarjeta>
      <Tarjeta titulo="Lo que paga" paso={2}>
        <Parrafo>El sueldo de cada opción.</Parrafo>
      </Tarjeta>
    </Pila>
  ),
};

export const UnaCosaConSuIcono: Historia = {
  render: () => (
    <Tarjeta titulo="Cómo entra">
      <ConIcono icono={<IconoEntrar />} titulo="Con su cuenta">
        <Parrafo tono="suave">rosa.quispe.de.la.cruz@example.com</Parrafo>
      </ConIcono>
    </Tarjeta>
  ),
};

export const BotonesDeUnBloque: Historia = {
  render: () => (
    <Tarjeta titulo="Si busca trabajo">
      <Parrafo>Arme su perfil una vez.</Parrafo>
      <FilaDeBotones>
        <Boton>Mi perfil</Boton>
        <Boton>Mis postulaciones</Boton>
      </FilaDeBotones>
    </Tarjeta>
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
