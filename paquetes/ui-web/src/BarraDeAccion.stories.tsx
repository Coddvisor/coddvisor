// La barra de la acción al pie de una página larga: en la página, con su nota, y dentro del panel del
// detalle. Se ve fija abajo al bajar por el texto de muestra. Los textos son de muestra: las pantallas
// usan el catálogo.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { BarraDeAccion } from "./BarraDeAccion.tsx";
import { Boton } from "./Boton.tsx";
import { Pila, Tarjeta } from "./Composicion.tsx";
import { Parrafo } from "./Texto.tsx";

const meta: Meta<typeof BarraDeAccion> = {
  title: "Composición/Barra de acción",
  component: BarraDeAccion,
  parameters: { layout: "padded" },
};
export default meta;
type Historia = StoryObj<typeof BarraDeAccion>;

const TEXTO_LARGO = Array.from({ length: 8 }, (_, i) => (
  <Tarjeta key={i} titulo={`Bloque ${i + 1}`}>
    <Parrafo>Un texto de muestra para que la página sea más alta que la pantalla.</Parrafo>
  </Tarjeta>
));

export const EnLaPagina: Historia = {
  render: () => (
    <Pila>
      {TEXTO_LARGO}
      <BarraDeAccion nota="Postular no le cuesta nada.">
        <Boton intent="principal" ancho="completo">
          Quiero postular
        </Boton>
      </BarraDeAccion>
    </Pila>
  ),
};

export const EnElPanel: Historia = {
  render: () => (
    <Tarjeta titulo="Cajera">
      <Parrafo>El aviso elegido, al lado de la lista.</Parrafo>
      <BarraDeAccion dentro="panel" nota="Postular no le cuesta nada.">
        <Boton intent="principal" ancho="completo">
          Quiero postular
        </Boton>
      </BarraDeAccion>
    </Tarjeta>
  ),
};

/** En una columna, con otra al lado: la barra no corre hacia los lados. */
export const EnUnaColumna: Historia = {
  render: () => (
    <Pila>
      {TEXTO_LARGO}
      <BarraDeAccion dentro="columna">
        <Boton intent="secundario">Guardar sin publicar</Boton>
        <Boton intent="principal">Publicar el aviso</Boton>
      </BarraDeAccion>
    </Pila>
  ),
};
