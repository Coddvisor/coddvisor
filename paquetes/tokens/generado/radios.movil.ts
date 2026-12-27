// Generado por paquetes/tokens/generar.ts desde fuente/. No se edita a mano: se cambia la fuente y se corre «pnpm --filter @coddvisor/tokens generar».

import type { EscalaDeRadio } from "./nombres.ts";

/** Las variables de las esquinas: las que cambian cuando el negocio elige otra escala. */
export const variablesDeRadio = [
  "--radius-button",
  "--radius-card",
  "--radius-check",
  "--radius-control",
  "--radius-panel",
  "--radius-pill",
] as const;

export type VariableDeRadio = (typeof variablesDeRadio)[number];

/** Las esquinas de una escala, en píxeles y como número: React Native no acepta «12px». */
export type RadiosMovil = Readonly<Record<VariableDeRadio, number>>;

/** Las esquinas del teléfono, escala por escala. La hoja del teléfono (tema.movil.css) lleva las de
 * fábrica; cuando el negocio elige otra, la app pone estas con Uniwind, sin cerrarse. */
export const radiosMovil: Readonly<Record<EscalaDeRadio, RadiosMovil>> = {
  "suave": {
    "--radius-button": 8,
    "--radius-card": 20,
    "--radius-check": 6,
    "--radius-control": 8,
    "--radius-panel": 12,
    "--radius-pill": 999,
  },
  "recto": {
    "--radius-button": 4,
    "--radius-card": 8,
    "--radius-check": 6,
    "--radius-control": 4,
    "--radius-panel": 6,
    "--radius-pill": 999,
  },
  "redondo": {
    "--radius-button": 999,
    "--radius-card": 24,
    "--radius-check": 6,
    "--radius-control": 10,
    "--radius-panel": 16,
    "--radius-pill": 999,
  },
};
