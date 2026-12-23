// Cómo se acomodan las piezas: una pila de bloques, los bloques con su ícono de un aviso, las tarjetas de
// un formulario por pasos, los bloques sin caja y un formulario con sus campos uno debajo de otro. Los
// textos de las historias son de muestra: las pantallas usan el catálogo.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Boton } from "./Boton.tsx";
import { CampoDeTexto } from "./Campos.tsx";
import { Apartado, ConIcono, FilaDeBotones, Formulario, Pila, Tarjeta } from "./Composicion.tsx";
import {
  IconoBillete,
  IconoCandado,
  IconoDocumento,
  IconoEntrar,
  IconoLista,
  IconoMaletin,
  IconoPin,
  IconoVolver,
} from "./Iconos.tsx";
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

/** Lo que va al final de una página, sin caja y con lo que se hace con él. */
export const UnApartadoConSuAccion: StoryObj<typeof Apartado> = {
  render: () => (
    <Apartado titulo="Olvidar mis datos" accion={<Boton>Olvidar mis datos</Boton>}>
      <Parrafo>Borramos su perfil y lo que envió. Los negocios dejan de ver sus datos.</Parrafo>
    </Apartado>
  ),
};

/** Lo que va al final de una página y no es como lo demás: con más aire encima, se lee como zona aparte. */
export const UnApartadoAparte: StoryObj<typeof Apartado> = {
  render: () => (
    <Pila>
      <Tarjeta titulo="Cómo se ve">
        <Parrafo>Claro u oscuro.</Parrafo>
      </Tarjeta>
      <Apartado aparte titulo="Olvidar mis datos" accion={<Boton>Olvidar mis datos</Boton>}>
        <Parrafo>Borramos su perfil y lo que envió. Los negocios dejan de ver sus datos.</Parrafo>
      </Apartado>
    </Pila>
  ),
};

/** Los grupos de un formulario, cada uno con su línea arriba. El campo del RUC no se estira. */
export const GruposDeUnFormulario: StoryObj<typeof Formulario> = {
  render: () => (
    <Formulario>
      <Apartado titulo="Su empresa">
        <Pila espacio="grande">
          <CampoDeTexto
            etiqueta="RUC"
            medida="identificador"
            name="ruc"
            ayuda="Los once números de su RUC."
          />
          <CampoDeTexto etiqueta="Nombre de su negocio" name="nombre" />
        </Pila>
      </Apartado>
      <Apartado titulo="Su primer local">
        <CampoDeTexto etiqueta="Distrito" name="distrito" />
      </Apartado>
      <FilaDeBotones>
        <Boton intent="principal" type="submit">
          Registrar
        </Boton>
        <Boton intent="discreto" icono={<IconoVolver />}>
          Volver
        </Boton>
      </FilaDeBotones>
    </Formulario>
  ),
};

/** Una cosa corta con su ícono al lado; dos, en un renglón si caben. */
export const ParrafosConIcono: Historia = {
  render: () => (
    <Pila>
      <Pila espacio="chico" enFila>
        <Parrafo icono={<IconoDocumento />}>Su RUC</Parrafo>
        <Parrafo icono={<IconoPin />}>La dirección de su local</Parrafo>
      </Pila>
      <Parrafo tono="porEscribir">El nombre de su negocio</Parrafo>
      <Parrafo tono="destacado">Panadería de muestra</Parrafo>
      <Parrafo tono="suave" icono={<IconoCandado />}>
        La dirección exacta solo la ve quien acepta una entrevista ahí. Mientras tanto, quien mira
        el aviso ve el distrito.
      </Parrafo>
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
