// La línea de la ficha de un aviso.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Pastilla } from "./Estados.tsx";
import { IconoPin, IconoReloj } from "./Iconos.tsx";
import { LineaDeDatos } from "./LineaDeDatos.tsx";

const meta: Meta<typeof LineaDeDatos> = {
  title: "Composición/Línea de datos",
  component: LineaDeDatos,
  parameters: { layout: "padded" },
  args: {
    datos: [
      {
        clave: "ruc",
        dato: (
          <Pastilla tono="correcto" forma="texto">
            RUC activo y habido
          </Pastilla>
        ),
      },
      { clave: "distrito", icono: <IconoPin />, dato: "Comas" },
      { clave: "publicado", icono: <IconoReloj />, dato: "Publicado hoy" },
    ],
  },
};
export default meta;
type Historia = StoryObj<typeof LineaDeDatos>;

export const DeUnAviso: Historia = {};
