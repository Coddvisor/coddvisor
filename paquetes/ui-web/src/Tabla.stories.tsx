// La tabla con tres y con siete columnas: las secundarias se esconden en el teléfono (EX-08).
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Tarjeta } from "./Composicion.tsx";
import { Pastilla } from "./Estados.tsx";
import { IconoCopiar, IconoOpciones, IconoReloj, IconoUsuarios, IconoVer } from "./Iconos.tsx";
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
          estado: (
            <Pastilla forma="texto" tono="aviso" icono={<IconoReloj />}>
              Vence en 3 días
            </Pastilla>
          ),
          opciones: (
            <Menu
              etiqueta="Opciones de Ayudante de cocina"
              boton={<IconoOpciones />}
              grupos={[
                [
                  { texto: "Ver el aviso", href: "/avisos", icono: <IconoVer /> },
                  { texto: "Copiar el enlace", alElegir: () => {}, icono: <IconoCopiar /> },
                ],
              ]}
            />
          ),
        },
      },
    ],
  },
};

const postulaciones = {
  nombre: "Quienes postulan",
  filasEnAngosto: true,
  columnas: [
    { clave: "postulacion", titulo: "Postulación" },
    { clave: "va", titulo: "En qué va" },
    { clave: "abierta", titulo: "Abierta por primera vez" },
  ],
  filas: [
    {
      id: "1",
      href: "/uno",
      detalles: ["A las 10:30"],
      celdas: {
        postulacion: "Postulación de hoy",
        va: (
          <Pastilla tono="espera" forma="texto">
            Sin responder
          </Pastilla>
        ),
        abierta: "Sin abrir",
      },
    },
  ],
};

/** La misma tabla en una caja ancha: con sus columnas. */
export const FilasEnCajaAncha: Historia = {
  args: postulaciones,
  render: (args) => (
    <div style={{ width: 960 }}>
      <Tabla {...args} />
    </div>
  ),
};

/** En una caja angosta: una fila por cada una, sin los títulos de las columnas. */
export const FilasEnCajaAngosta: Historia = {
  args: postulaciones,
  render: (args) => (
    <div style={{ width: 420 }}>
      <Tabla {...args} />
    </div>
  ),
};

/** Con un detalle largo bajo el nombre: la primera columna no aplasta a las demás. */
export const FilasConDetalleLargo: Historia = {
  args: {
    ...postulaciones,
    filas: postulaciones.filas.map((f) => ({
      ...f,
      detalles: [
        "A las 10:30",
        "S/ 1,300.00 al mes, 48 horas por semana, en 6 días, por la mañana y por la tarde, para 2 personas",
      ],
      celdas: { ...f.celdas, abierta: "La abrió por primera vez el 05/12/2026." },
    })),
  },
  render: (args) => (
    <div style={{ width: 960 }}>
      <Tabla {...args} />
    </div>
  ),
};

/** Corta y dentro de una tarjeta angosta, con las respuestas al centro (R46). */
export const EnUnaTarjeta: Historia = {
  args: {
    nombre: "Cada dato y quién lo ve",
    enTarjeta: true,
    columnas: [
      { clave: "dato", titulo: "Dato" },
      { clave: "mira", titulo: "Quien mira el aviso" },
      { clave: "acepto", titulo: "Quien aceptó ir al local" },
    ],
    filas: [
      { id: "distrito", celdas: { dato: "Distrito del local", mira: "Sí", acepto: "Sí" } },
      { id: "direccion", celdas: { dato: "Dirección exacta", mira: "No", acepto: "Sí" } },
    ],
  },
  render: (args) => (
    <div style={{ maxWidth: 360 }}>
      <Tarjeta
        titulo="Qué ve cada persona"
        iconoDelTitulo={<IconoUsuarios />}
        juntoAlTitulo={<Pastilla tono="correcto">Al día</Pastilla>}
      >
        <Tabla {...args} />
      </Tarjeta>
    </div>
  ),
};

/** Tres que se comparan, con la de quien mira destacada (R55). */
export const ConUnaColumnaDestacada: Historia = {
  args: {
    nombre: "Comparación de los planes",
    enTarjeta: true,
    columnas: [
      { clave: "que", titulo: "Qué trae" },
      { clave: "uno", titulo: "Uno, su plan", destacada: true },
      { clave: "dos", titulo: "Dos" },
      { clave: "tres", titulo: "Tres" },
    ],
    filas: [
      { id: "avisos", celdas: { que: "Publicaciones al mes", uno: "3", dos: "12", tres: "30" } },
      { id: "personas", celdas: { que: "Personas con acceso", uno: "1", dos: "3", tres: "10" } },
    ],
  },
  render: (args) => (
    <Tarjeta titulo="Qué trae cada plan">
      <Tabla {...args} />
    </Tarjeta>
  ),
};
