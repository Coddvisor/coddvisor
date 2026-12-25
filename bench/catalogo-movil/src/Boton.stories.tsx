import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { Boton } from "./Boton";

const meta = { title: "Teléfono/Boton", component: Boton } satisfies Meta<typeof Boton>;
export default meta;
type Historia = StoryObj<typeof meta>;

export const Principal: Historia = { args: { children: "Guardar", testID: "boton" } };

export const Secundario: Historia = {
  args: { children: "Cancelar", intent: "secundario", testID: "boton" },
};

export const Deshabilitado: Historia = {
  args: { children: "Guardar", deshabilitado: true, testID: "boton" },
};
