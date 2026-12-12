// La lista para elegir: los negocios de una persona, uno abriéndose, y un nombre largo. Los textos y
// los negocios son de muestra: las pantallas usan el catálogo y los datos del servidor. Al elegir, la
// historia avisa con «historia:elegir» (lo cuentan las pruebas del navegador) y no vuelve, como cuando
// la pantalla se va al negocio.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ListaParaElegir } from "./ListaParaElegir.tsx";

const meta: Meta<typeof ListaParaElegir> = {
  title: "Entrada/Lista para elegir",
  component: ListaParaElegir,
  args: {
    nombre: "Sus negocios",
    opciones: [
      { id: "a", titulo: "Tienda Mery", detalle: "Dueño", nota: "El último que usó" },
      { id: "b", titulo: "Bodega La Esquina", detalle: "Contador" },
      { id: "c", titulo: "Ferretería San José", detalle: "Encargado" },
    ],
    alElegir: (id: string) => {
      dispatchEvent(new CustomEvent("historia:elegir", { detail: id }));
      return new Promise(() => {});
    },
  },
};
export default meta;
type Historia = StoryObj<typeof ListaParaElegir>;

export const TresNegocios: Historia = {};

/** Abriendo uno: ese trabaja y los demás no se tocan. */
export const Abriendo: Historia = { args: { abriendo: "a" } };

/** Un nombre largo se parte donde haga falta, sin salirse en el teléfono. */
export const NombreLargo: Historia = {
  args: {
    opciones: [
      {
        id: "a",
        titulo: "Distribuidora de Abarrotes y Productos de Limpieza Hermanos Quispe Mamani",
        detalle: "Dueño",
        nota: "El último que usó",
      },
      { id: "b", titulo: "Bodega La Esquina", detalle: "Contador" },
    ],
  },
};
