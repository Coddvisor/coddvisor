// La tabla con tres y con siete columnas: las secundarias se esconden en el teléfono (EX-08).
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Pastilla } from "./Estados.tsx";
import { IconoOpciones } from "./Iconos.tsx";
import { Menu } from "./Menu.tsx";
import { CeldaConDetalle, Tabla } from "./Tabla.tsx";

const meta: Meta<typeof Tabla> = {
  title: "Composición/Tabla",
  component: Tabla,
  args: {
    nombre: "Sus avisos",
    columnas: [
      { clave: "aviso", titulo: "Aviso" },
      { clave: "vence", titulo: "Vence", secundaria: true },
      { clave: "estado", titulo: "Estado" },
    ],
    filas: [
      {
        id: "1",
        celdas: {
          aviso: "Ayudante de cocina",
          vence: "15/01/2027",
          estado: <Pastilla tono="correcto">Publicado</Pastilla>,
        },
      },
    ],
  },
};
export default meta;
type Historia = StoryObj<typeof Tabla>;

export const TresColumnas: Historia = {};

/** Celdas de dos renglones: en el teléfono, lo de la columna que se esconde baja a la primera. */
export const ConDetalle: Historia = {
  args: {
    columnas: [
      { clave: "aviso", titulo: "Aviso" },
      { clave: "personas", titulo: "Personas", secundaria: true },
      { clave: "estado", titulo: "Estado" },
    ],
    filas: [
      {
        id: "1",
        celdas: {
          aviso: (
            <CeldaConDetalle detalles={["S/ 1,300.00 al mes"]} enElTelefono="8 personas">
              Ayudante de cocina
            </CeldaConDetalle>
          ),
          personas: <CeldaConDetalle detalles={["4 esperan"]}>8</CeldaConDetalle>,
          estado: <Pastilla tono="correcto">Publicado</Pastilla>,
        },
      },
    ],
  },
};

export const SieteColumnas: Historia = {
  args: {
    columnas: [
      { clave: "aviso", titulo: "Aviso" },
      { clave: "local", titulo: "Local", secundaria: true },
      { clave: "turno", titulo: "Turno", secundaria: true },
      { clave: "pago", titulo: "Pago al mes" },
      { clave: "vence", titulo: "Vence", secundaria: true },
      { clave: "estado", titulo: "Estado" },
      { clave: "horario", titulo: "Horario de atención" },
    ],
    filas: [
      {
        id: "1",
        celdas: {
          aviso: "Ayudante de cocina y atención en el mostrador",
          local: "San Juan de Lurigancho",
          turno: "Tarde",
          pago: "S/ 1,130.00",
          vence: "15/01/2027",
          estado: <Pastilla tono="aviso">Pausado</Pastilla>,
          horario: "De lunes a sábado",
        },
      },
    ],
  },
};

/** Con el menú de cada fila, en su columna angosta, y una sola fila: donde menos sitio tiene la lista. */
export const ConMenu: Historia = {
  args: {
    columnas: [
      { clave: "aviso", titulo: "Aviso" },
      { clave: "estado", titulo: "Estado" },
      { clave: "opciones", titulo: "Opciones", accion: true },
    ],
    filas: [
      {
        id: "1",
        celdas: {
          aviso: "Ayudante de cocina",
          estado: <Pastilla tono="correcto">Publicado</Pastilla>,
          opciones: (
            <Menu
              etiqueta="Opciones de Ayudante de cocina"
              boton={<IconoOpciones />}
              grupos={[[{ texto: "Ver el aviso", href: "/avisos" }]]}
            />
          ),
        },
      },
    ],
  },
};
