// El tablero de columnas, con sus tarjetas: con una sin nadie, y con seis, que en 1024 px se deslizan.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Boton } from "./Boton.tsx";
import { Pastilla } from "./Estados.tsx";
import { Iniciales, tonoDe } from "./Iniciales.tsx";
import { type FilaDeLista, ListaDeFilas } from "./ListaDeFilas.tsx";
import { type ColumnaDelTablero, Tablero } from "./Tablero.tsx";
import { Parrafo } from "./Texto.tsx";

const NUEVOS: readonly FilaDeLista[] = [
  {
    id: "1",
    titulo: "Postulación de ayer",
    href: "#1",
    detalles: ["A las 11:05", "Espera su respuesta desde ayer"],
  },
  {
    id: "2",
    titulo: "Carlos Mendoza",
    antes: <Iniciales nombre="Carlos Mendoza" tono={tonoDe("Carlos Mendoza")} />,
    href: "#2",
    elegida: true,
    detalles: ["Postulación del 05/12/2026", "Espera su respuesta hace 2 días"],
    accion: <Boton intent="secundario">Responder</Boton>,
  },
];
const ENTREVISTA: readonly FilaDeLista[] = [
  {
    id: "3",
    titulo: "Ana Torres",
    antes: <Iniciales nombre="Ana Torres" tono={tonoDe("Ana Torres")} />,
    href: "#3",
    detalles: ["Postulación del 01/12/2026"],
    estado: (
      <Pastilla tono="espera" forma="texto">
        Entrevista propuesta para el 10/12/2026
      </Pastilla>
    ),
    accion: <Boton intent="secundario">Responder</Boton>,
  },
];

const columna = (
  clave: string,
  titulo: string,
  filas: readonly FilaDeLista[],
  tono?: ColumnaDelTablero["tono"],
) => ({
  clave,
  tono,
  titulo,
  cuenta: String(filas.length),
  contenido:
    filas.length > 0 ? (
      <ListaDeFilas forma="tarjetas" nombre={titulo} filas={filas} />
    ) : (
      <Parrafo tono="suave">Nadie en esta etapa.</Parrafo>
    ),
});
const CINCO = [
  columna("nuevos", "Nuevos", NUEVOS, "celeste"),
  columna("me_interesan", "Me interesan", [], "ambar"),
  columna("entrevista", "Entrevista", ENTREVISTA, "azul"),
  columna("para_la_proxima", "Para la próxima", [], "ambar"),
  columna("esta_vez_no", "Esta vez no", []),
];

const meta: Meta<typeof Tablero> = {
  title: "Composición/Tablero",
  component: Tablero,
  parameters: { layout: "padded" },
  args: { nombre: "Postulantes por etapa", columnas: CINCO },
};
export default meta;

export const CincoColumnas: StoryObj<typeof Tablero> = {};
export const SeisColumnas: StoryObj<typeof Tablero> = {
  args: { columnas: [...CINCO, columna("cerradas", "Cerradas", [])] },
};
