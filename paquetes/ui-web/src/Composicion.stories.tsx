// Cómo se acomodan las piezas: una pila de bloques, los bloques con su ícono de un aviso, las tarjetas de
// un formulario por pasos, los bloques sin caja y un formulario con sus campos uno debajo de otro. Los
// textos de las historias son de muestra: las pantallas usan el catálogo.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { BarraDeAvance } from "./BarraDeAvance.tsx";
import { Boton } from "./Boton.tsx";
import { CampoDeTexto } from "./Campos.tsx";
import { Apartado, ConIcono, FilaDeBotones, Formulario, Pila, Tarjeta } from "./Composicion.tsx";
import {
  IconoBajar,
  IconoBasura,
  IconoBillete,
  IconoCandado,
  IconoCorregir,
  IconoEntrar,
  IconoLista,
  IconoMaletin,
  IconoPin,
  IconoVolver,
} from "./Iconos.tsx";
import { ListaDePuntos } from "./ListaDePuntos.tsx";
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

/** Una ficha que se corrige por partes (R17): el título de la tarjeta y, dentro, cada parte con el suyo y lo que se hace. */
export const UnaFichaPorPartes: StoryObj<typeof Tarjeta> = {
  render: () => (
    <Pila espacio="grande">
      <Tarjeta titulo="Persona de muestra">
        <Parrafo>Comas</Parrafo>
        <Apartado titulo="Experiencia" nivel={3}>
          <Parrafo tono="rotulo">Cocina</Parrafo>
          <ListaDePuntos puntos={["Piqué y preparé ingredientes", "Lavé vajilla y ollas"]} />
          <FilaDeBotones>
            <Boton intent="discreto" icono={<IconoCorregir />}>
              Corregir
            </Boton>
            <Boton intent="discreto" icono={<IconoBasura />}>
              Quitar este trabajo
            </Boton>
          </FilaDeBotones>
        </Apartado>
      </Tarjeta>
      <Boton intent="principal" icono={<IconoBajar />}>
        Bajar en PDF
      </Boton>
    </Pila>
  ),
};

/** Una cosa corta con su ícono al lado, y lo que se lee primero de una tarjeta, escrito y por escribir. */
/** Un bloque con su título en la letra de máquina y sin caja: lo que va debajo trae la suya. */
export const UnaMuestraConSuRotulo: StoryObj<typeof Tarjeta> = {
  render: () => (
    <Apartado enRotulo conLinea={false} titulo="Uno de sus avisos, en la lista">
      <Tarjeta titulo="Ayudante de cocina">
        <Parrafo>S/ 1,300.00 al mes</Parrafo>
      </Tarjeta>
    </Apartado>
  ),
};

export const ParrafosConIcono: Historia = {
  render: () => (
    <Pila>
      <Parrafo icono={<IconoPin />}>Su distrito</Parrafo>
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

/** Lo que es de quien mira, en oscuro también de día (R55): su botón y su barra toman los colores del oscuro. */
export const UnaTarjetaOscura: StoryObj<typeof Tarjeta> = {
  render: () => (
    <Tarjeta
      tono="oscura"
      enRotulo
      titulo="Su plan hoy"
      pie={
        <FilaDeBotones>
          <Boton intent="principal">Publicar un aviso</Boton>
        </FilaDeBotones>
      }
    >
      <Parrafo tono="suave">Sus publicaciones vuelven el 1 de enero.</Parrafo>
      <ListaDePuntos puntos={["Vuelven solas cada mes"]} icono={<IconoLista />} />
      <BarraDeAvance valor={2} maximo={3} tono="marca">
        Usó 2 de 3 publicaciones de este mes.
      </BarraDeAvance>
    </Tarjeta>
  ),
};
