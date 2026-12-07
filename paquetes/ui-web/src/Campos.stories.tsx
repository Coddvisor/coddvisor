// Los campos: con ayuda, con error y el selector.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { CampoDeTexto, Selector } from "./Campos.tsx";

const meta: Meta<typeof CampoDeTexto> = {
  title: "Campos/CampoDeTexto",
  component: CampoDeTexto,
  args: { etiqueta: "RUC", ayuda: "Los once números de su RUC." },
};
export default meta;
type Historia = StoryObj<typeof CampoDeTexto>;

export const ConAyuda: Historia = {};
export const ConError: Historia = { args: { error: "Revise el RUC: tiene once números." } };
export const ConValorYError: Historia = {
  args: { defaultValue: "123", error: "Revise el RUC: tiene once números." },
};
export const UnSelector: StoryObj<typeof Selector> = {
  render: () => (
    <Selector
      etiqueta="Zona horaria"
      opciones={[
        { valor: "America/Lima", texto: "America/Lima" },
        { valor: "UTC", texto: "UTC" },
      ]}
    />
  ),
};
