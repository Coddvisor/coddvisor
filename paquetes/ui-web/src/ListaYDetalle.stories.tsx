// La lista y el detalle: sin nada elegido (en la computadora, el lado dice qué hacer; en el teléfono, solo
// la lista) y con una cosa elegida (en la computadora, al lado; en el teléfono, solo el detalle). Las dos se
// ven en la computadora y en el celular cambiando el ancho.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Boton } from "./Boton.tsx";
import { IconoBuscar } from "./Iconos.tsx";
import { ListaDeFilas } from "./ListaDeFilas.tsx";
import { ListaYDetalle } from "./ListaYDetalle.tsx";
import { TarjetaDeCifra } from "./TarjetaDeCifra.tsx";
import { Parrafo, Titulo } from "./Texto.tsx";

const PUESTOS = [
  ["Cajera", "S/ 1,130.00"],
  ["Ayudante de cocina", "S/ 1,230.00"],
  ["Repartidor en moto", "S/ 60.00"],
  ["Mozo de fin de semana", "S/ 80.00"],
] as const;

const elementos = (elegido: string | null) =>
  PUESTOS.map(([p, cifra], i) => ({
    clave: p,
    nodo: (
      <TarjetaDeCifra
        titulo={p}
        href={`#${i}`}
        elegida={p === elegido}
        datos={["Comas"]}
        opciones={[{ cifra, unidad: "al mes" }]}
        pie="Publicado hoy"
      />
    ),
  }));

const meta: Meta<typeof ListaYDetalle> = {
  title: "Composición/Lista y detalle",
  component: ListaYDetalle,
  parameters: { layout: "padded" },
  args: {
    nombreDeLaLista: "Avisos",
    nombreDelDetalle: "El aviso elegido",
    sinElegir: "Elija un aviso de la lista para verlo aquí.",
    iconoSinElegir: <IconoBuscar />,
    pie: <Boton ancho="completo">Ver más avisos</Boton>,
  },
};
export default meta;
type Historia = StoryObj<typeof ListaYDetalle>;

export const SinElegir: Historia = { args: { elementos: elementos(null), detalle: null } };

export const ConElegido: Historia = {
  args: {
    elementos: elementos("Cajera"),
    detalle: (
      <>
        <Titulo nivel={2}>Cajera</Titulo>
        <Parrafo>Cobrar y cuadrar la caja al cierre. 48 horas por semana, en 6 días.</Parrafo>
      </>
    ),
  },
};

/** Una lista ya armada (ListaDeFilas) y un detalle hecho de varias piezas, separadas y con aire abajo. */
export const ConListaYPiezas: StoryObj<typeof ListaYDetalle> = {
  args: {
    lista: (
      <ListaDeFilas
        nombre="Quienes postulan"
        filas={[
          { id: "1", titulo: "Postulación de hoy", href: "#1", elegida: true },
          { id: "2", titulo: "Postulación de ayer", href: "#2" },
        ]}
      />
    ),
    detalle: (
      <>
        <Titulo nivel={2}>Lucía Ramos</Titulo>
        <Parrafo>Dos años en cocina.</Parrafo>
      </>
    ),
    detalleEnPiezas: true,
  },
};
