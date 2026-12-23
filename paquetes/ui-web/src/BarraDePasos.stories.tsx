// La barra de pasos: el primero, el del medio y el último; y dentro del encabezado de una página, como en
// «Publicar un aviso». Los textos son de muestra: las pantallas usan el catálogo.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { BarraDePasos } from "./BarraDePasos.tsx";
import { Pila } from "./Composicion.tsx";
import { Encabezado } from "./Encabezado.tsx";

const meta: Meta<typeof BarraDePasos> = {
  title: "Composición/Barra de pasos",
  component: BarraDePasos,
  parameters: { layout: "padded" },
};
export default meta;
type Historia = StoryObj<typeof BarraDePasos>;

export const LosTresPasos: Historia = {
  render: () => (
    <Pila>
      {[1, 2, 3].map((paso) => (
        <BarraDePasos key={paso} paso={paso} total={3}>
          Paso {paso} de 3
        </BarraDePasos>
      ))}
    </Pila>
  ),
};

export const EnElEncabezado: Historia = {
  render: () => (
    <Encabezado
      volver={{ texto: "Volver a mis avisos", href: "#avisos" }}
      titulo="Publicar un aviso"
      pasos={
        <BarraDePasos paso={1} total={3}>
          Paso 1 de 3
        </BarraDePasos>
      }
      pregunta="¿Qué puesto busca?"
      bajada="En el paso siguiente pone dónde es, el horario y el pago."
    />
  ),
};
