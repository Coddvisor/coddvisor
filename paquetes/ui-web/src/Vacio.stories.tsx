// La pantalla vacía: con ícono y siguiente paso, solo con el título, y la de «al día», que celebra.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Boton, BotonEnlace } from "./Boton.tsx";
import { IconoAlerta, IconoBuscar, IconoCampana, IconoCorrecto, IconoEscudo } from "./Iconos.tsx";
import { Vacio } from "./Vacio.tsx";

const meta: Meta<typeof Vacio> = {
  title: "Composición/Pantalla vacía",
  component: Vacio,
  parameters: { layout: "padded" },
};
export default meta;

export const ConSiguientePaso: StoryObj<typeof Vacio> = {
  render: () => (
    <Vacio
      icono={<IconoBuscar />}
      titulo="Todavía no se postuló a ningún aviso."
      detalle="Cuando lo haga, verá aquí en qué va cada postulación."
    >
      <BotonEnlace href="#avisos" intent="principal">
        Ver los avisos
      </BotonEnlace>
    </Vacio>
  ),
};

export const AlDia: StoryObj<typeof Vacio> = {
  render: () => <Vacio icono={<IconoCorrecto />} titulo="La cola está al día." />,
};

export const SoloTitulo: StoryObj<typeof Vacio> = {
  render: () => <Vacio titulo="Nadie en esta etapa." />,
};

/** Una página que falló: su título es el h1 y deja reintentar. */
export const ConError: StoryObj<typeof Vacio> = {
  render: () => (
    <Vacio nivel={1} icono={<IconoAlerta />} titulo="No pudimos mostrar esta página">
      <Boton intent="secundario" ancho="completo">
        Intentar otra vez
      </Boton>
    </Vacio>
  ),
};

/** La cuenta ya no es parte del negocio: no hay qué reintentar. */
export const SinAcceso: StoryObj<typeof Vacio> = {
  render: () => (
    <Vacio nivel={1} icono={<IconoEscudo />} titulo="Ya no tiene acceso a este negocio">
      <BotonEnlace href="#cuenta" intent="secundario" ancho="completo">
        Ir a su cuenta
      </BotonEnlace>
    </Vacio>
  ),
};

export const SinNovedades: StoryObj<typeof Vacio> = {
  render: () => (
    <Vacio
      icono={<IconoCampana />}
      titulo="Todo al día"
      detalle="No tiene nada pendiente ni novedades de los últimos 30 días."
    />
  ),
};
