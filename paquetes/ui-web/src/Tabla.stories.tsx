// La tabla con tres y con siete columnas: las secundarias se esconden en el teléfono (EX-08).
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Pastilla } from "./Estados.tsx";
import { IconoOpciones } from "./Iconos.tsx";
import { Menu } from "./Menu.tsx";
import { Tabla } from "./Tabla.tsx";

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
          vence: "15 ene 2027",
          estado: <Pastilla tono="correcto">Publicado</Pastilla>,
        },
      },
    ],
  },
};
export default meta;
type Historia = StoryObj<typeof Tabla>;

export const TresColumnas: Historia = {};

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
          vence: "15 ene 2027",
          estado: <Pastilla tono="aviso">Pausado</Pastilla>,
          horario: "De lunes a sábado",
        },
      },
    ],
  },
};

/** Con el menú de cada fila, en su columna angosta. */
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
        nota: "Una aclaración de la fila, a todo el ancho.",
      },
    ],
  },
};
