// Las tarjetas en dos columnas, y en una en el teléfono.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Tarjeta } from "./Composicion.tsx";
import { Pastilla } from "./Estados.tsx";
import { IconoCorrecto } from "./Iconos.tsx";
import { ListaDePuntos } from "./ListaDePuntos.tsx";
import { Rejilla } from "./Rejilla.tsx";
import { TarjetaDeCifra } from "./TarjetaDeCifra.tsx";

const meta: Meta<typeof Rejilla> = {
  title: "Composición/Rejilla",
  component: Rejilla,
  parameters: { layout: "padded" },
  args: {
    nombre: "Trabajos publicados",
    elementos: ["Cajera", "Ayudante de cocina", "Repartidor"].map((p) => ({
      clave: p,
      nodo: (
        <TarjetaDeCifra
          titulo={p}
          href="#aviso"
          opciones={[{ cifra: "S/ 1,130.00", unidad: "al mes" }]}
          pie="Publicado hoy"
        />
      ),
    })),
  },
};
export default meta;
type Historia = StoryObj<typeof Rejilla>;

export const TresTarjetas: Historia = {};

const plan = (nombre: string, puntos: readonly string[], tono: "elegida" | "suave") => ({
  clave: nombre,
  nodo: (
    <Tarjeta titulo={nombre} tono={tono} pie={<Pastilla tono="correcto">Al pie</Pastilla>}>
      <ListaDePuntos puntos={puntos} icono={<IconoCorrecto />} />
    </Tarjeta>
  ),
});

/** Tres que se comparan (R55): la elegida con su borde, y lo último de cada una al pie. */
export const TresQueSeComparan: Historia = {
  args: {
    nombre: "Planes",
    columnas: 3,
    elementos: [
      plan("Uno", ["3 al mes"], "elegida"),
      plan(
        "Dos",
        ["12 al mes", "Hasta 3 personas", "Hasta 5 formas de trabajo por aviso"],
        "suave",
      ),
      plan("Tres", ["30 al mes", "Hasta 10 personas"], "suave"),
    ],
  },
};
