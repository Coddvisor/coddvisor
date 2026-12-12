// El gato de la entrada, solo: normal, con duda, contento y chico. Sobre la tarjeta, con el cielo, se
// ve en las historias del marco («Con el gato»).
import type { Meta, StoryObj } from "@storybook/react-vite";
import { EscenaDeEntrada } from "./EscenaDeEntrada.tsx";

const meta: Meta<typeof EscenaDeEntrada> = {
  title: "Entrada/Escena de entrada",
  component: EscenaDeEntrada,
};
export default meta;
type Historia = StoryObj<typeof EscenaDeEntrada>;

/** Despierto: mira lo que tiene el foco y el puntero, parpadea y flota. */
export const Normal: Historia = {};

/** Ante un error: inclina la cabeza, y se endereza cuando la pantalla vuelve a «normal». */
export const ConDuda: Historia = { args: { animo: "duda" } };

/** Al entrar: ojos contentos. */
export const Contento: Historia = { args: { animo: "contento" } };

/** En el teléfono, cuando el paso pide escribir. */
export const Chico: Historia = { args: { compacta: true } };
