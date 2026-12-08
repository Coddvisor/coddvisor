// La pastilla en sus cuatro tonos, la línea de tiempo y la confirmación abierta.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Confirmacion } from "./Confirmacion.tsx";
import { LineaDeTiempo, Pastilla } from "./Estados.tsx";

const meta: Meta<typeof Pastilla> = {
  title: "Estados/Pastilla",
  component: Pastilla,
  args: { children: "Esperando respuesta" },
};
export default meta;
type Historia = StoryObj<typeof Pastilla>;

export const Espera: Historia = {};
export const Correcto: Historia = { args: { tono: "correcto", children: "Le interesa" } };
export const Aviso: Historia = { args: { tono: "aviso", children: "Vence pronto" } };
export const Cerrado: Historia = { args: { tono: "cerrado", children: "Retirada" } };
export const UnaLineaDeTiempo: StoryObj<typeof LineaDeTiempo> = {
  render: () => (
    <LineaDeTiempo
      nombre="Lo que pasó"
      pasos={[
        { titulo: "Usted postuló", detalle: "7 de diciembre" },
        { titulo: "Le interesa al negocio", detalle: "8 de diciembre" },
      ]}
    />
  ),
};
export const UnaConfirmacion: StoryObj<typeof Confirmacion> = {
  render: () => (
    <Confirmacion
      abierta
      titulo="¿Retirar su postulación?"
      confirmar="Retirar"
      volver="Volver"
      alConfirmar={() => {}}
      alVolver={() => {}}
    >
      <p>El negocio ya no verá sus datos.</p>
    </Confirmacion>
  ),
};
