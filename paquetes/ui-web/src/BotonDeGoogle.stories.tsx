// El botón de Google: normal, con el foco, presionado, trabajando y apagado. Los textos son de muestra:
// las pantallas usan el catálogo. Al tocarlo, la historia avisa con «historia:toque» (lo cuentan las
// pruebas del navegador) y no vuelve, como cuando el navegador se va a Google.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { BotonDeGoogle } from "./BotonDeGoogle.tsx";

const meta: Meta<typeof BotonDeGoogle> = {
  title: "Entrada/Boton de Google",
  component: BotonDeGoogle,
  args: {
    children: "Continuar con Google",
    alTocar: () => {
      dispatchEvent(new CustomEvent("historia:toque"));
      return new Promise(() => {});
    },
  },
};
export default meta;
type Historia = StoryObj<typeof BotonDeGoogle>;

export const Normal: Historia = {};

/** Con el foco del teclado: el anillo en el papel del enlace, separado del botón. */
export const ConFoco: Historia = {
  play: ({ canvasElement }) => {
    canvasElement.querySelector("button")?.focus();
  },
};

/** Manténgalo presionado: baja apenas; con «reducir movimiento», toma el gris de Google. */
export const Presionado: Historia = {};

export const Trabajando: Historia = { args: { cargando: true } };

export const Apagado: Historia = { args: { disabled: true } };

/** No pudo ir a Google (sin red, o el servidor no respondió): deja de trabajar al instante. */
export const NoPudoIr: Historia = {
  args: { alTocar: () => Promise.resolve("identidad.errores.sin_red") },
};
