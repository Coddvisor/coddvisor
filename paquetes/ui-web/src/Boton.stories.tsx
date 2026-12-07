// Los botones: el principal (uno por vista), el secundario, el enlace, ocupado
// y apagado. Los textos de las historias son de muestra: las pantallas usan el catálogo.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Boton } from "./Boton.tsx";
import { BotonDeGoogle } from "./BotonDeGoogle.tsx";

const meta: Meta<typeof Boton> = {
  title: "Botones/Boton",
  component: Boton,
  args: { children: "Guardar" },
};
export default meta;
type Historia = StoryObj<typeof Boton>;

export const Principal: Historia = { args: { intent: "principal" } };
export const Secundario: Historia = { args: { intent: "secundario" } };
export const Enlace: Historia = { args: { intent: "enlace" } };
export const Ocupado: Historia = { args: { intent: "principal", cargando: true } };
export const Apagado: Historia = { args: { disabled: true } };
export const ATodoElAncho: Historia = { args: { intent: "principal", ancho: "completo" } };
export const DeGoogle: StoryObj<typeof BotonDeGoogle> = {
  render: () => <BotonDeGoogle>Entrar con Google</BotonDeGoogle>,
};
