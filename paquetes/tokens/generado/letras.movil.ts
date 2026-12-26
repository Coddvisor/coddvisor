// Generado por paquetes/tokens/generar.ts desde fuente/. No se edita a mano: se cambia la fuente y se corre «pnpm --filter @coddvisor/tokens generar».

import type { Producto } from "./nombres.ts";

/** Un archivo de una letra que va dentro de la app: un TTF fijo, de un solo peso. */
export interface ArchivoDeLetra {
  readonly familia: string;
  /** El peso que pide una clase: font-regular, font-medium o font-bold. */
  readonly peso: number;
  /** El nombre del archivo, dentro de la carpeta de las letras. */
  readonly archivo: string;
  /** Si la letra no tiene ese peso: el peso del archivo con que se ve, como hace la web sola. */
  readonly prestadoDe?: number;
}

/** Dónde viven los archivos de las letras, desde la raíz del repositorio. */
export const carpetaDeLasLetras = "marca/fuentes";

/** Los archivos de letra que lleva la app de cada producto, uno por cada letra y cada peso: así se
 * ve igual sin internet. null: las letras de ese producto todavía no van dentro de ninguna app. */
export const letrasMovil: Readonly<Record<Producto, readonly ArchivoDeLetra[] | null>> = {
  "sistema": [
    { familia: "Geist", peso: 400, archivo: "geist-400.ttf" },
    { familia: "Geist", peso: 500, archivo: "geist-500.ttf" },
    { familia: "Geist", peso: 700, archivo: "geist-700.ttf" },
    { familia: "Geist Mono", peso: 400, archivo: "geist-mono-400.ttf" },
    { familia: "Geist Mono", peso: 500, archivo: "geist-mono-500.ttf" },
    { familia: "Geist Mono", peso: 700, archivo: "geist-mono-700.ttf" },
  ],
  "talento": [
    { familia: "Space Grotesk", peso: 400, archivo: "space-grotesk-400.ttf" },
    { familia: "Space Grotesk", peso: 500, archivo: "space-grotesk-500.ttf" },
    { familia: "Space Grotesk", peso: 700, archivo: "space-grotesk-700.ttf" },
    { familia: "Space Mono", peso: 400, archivo: "space-mono-400.ttf" },
    { familia: "Space Mono", peso: 500, archivo: "space-mono-400.ttf", prestadoDe: 400 },
    { familia: "Space Mono", peso: 700, archivo: "space-mono-700.ttf" },
  ],
  "entrada": null,
};
