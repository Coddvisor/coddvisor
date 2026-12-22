// El código para escanear del cartel: una dirección corta, una con letras del español y una larga,
// que pide más módulos. En oscuro sigue oscuro sobre claro.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { CodigoQR } from "./CodigoQR.tsx";

const meta: Meta<typeof CodigoQR> = {
  title: "Composición/CodigoQR",
  component: CodigoQR,
  args: {
    direccion: "https://talento.coddvisor.com/aviso/k7m2qx-cocinero-la-victoria?de=cartel",
    etiqueta: "Código para abrir el aviso en el teléfono",
  },
  decorators: [
    (Historia) => (
      <div className="max-w-aside-narrow">
        <Historia />
      </div>
    ),
  ],
};
export default meta;
type Historia = StoryObj<typeof CodigoQR>;

export const UnaDireccion: Historia = {};
export const ConLetrasDelEspanol: Historia = {
  args: { direccion: "https://talento.coddvisor.com/aviso/k7m2qx-panadería-breña?de=cartel" },
};
export const UnaDireccionLarga: Historia = {
  args: {
    direccion:
      "https://talento.coddvisor.com/aviso/k7m2qx-ayudante-de-cocina-con-experiencia-san-juan-de-lurigancho?de=cartel",
  },
};
