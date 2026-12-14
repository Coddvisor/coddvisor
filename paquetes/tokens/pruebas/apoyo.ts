// Lo que comparten las pruebas de los tokens: leer fuente/ resuelta para un modo
// y una escala de radio, pasar un color a su hexadecimal y medir el contraste
// con la fórmula de WCAG 2.2.
import { readFile } from "node:fs/promises";
import type { TokenNormalizedSet } from "@terrazzo/parser";
import { defineConfig, parse } from "@terrazzo/parser";
import type { EscalaDeRadio, Tema } from "../generado/nombres.ts";
import { escalasDeRadio, temas } from "../generado/nombres.ts";

export const PAQUETE = new URL("../", import.meta.url);
const RESOLVER = new URL("fuente/resolver.json", PAQUETE);

let lector: Promise<(entrada: Record<string, string>) => TokenNormalizedSet> | undefined;

async function crearLector() {
  const config = defineConfig(
    { tokens: ["./fuente/resolver.json"], plugins: [] },
    { cwd: PAQUETE },
  );
  const { resolver } = await parse(
    [{ src: await readFile(RESOLVER, "utf8"), filename: RESOLVER }],
    {
      config,
      req: async (url) => readFile(url, "utf8"),
    },
  );
  return (entrada: Record<string, string>) => resolver.apply(entrada);
}

/** Los tokens con sus alias ya resueltos, para un modo y una escala de radio. Con `producto`, la variante
 * de un producto (la letra de Talento): sin él, la de fábrica. */
export async function tokens(
  tema: Tema = temas[0],
  radio: EscalaDeRadio = escalasDeRadio[0],
  producto?: string,
): Promise<TokenNormalizedSet> {
  lector ??= crearLector();
  return (await lector)({ tema, radio, ...(producto ? { producto } : {}) });
}

interface Color {
  colorSpace: string;
  components: number[];
  alpha?: number;
  hex?: string;
}

/** El color de un token, como #RRGGBB. Solo colores sRGB opacos: el contraste
 * de un color transparente depende de lo que tenga debajo. */
export function hex(conjunto: TokenNormalizedSet, id: string): string {
  const token = conjunto[id];
  if (!token) throw new Error(`no existe el token ${id}`);
  if (token.$type !== "color") throw new Error(`${id} no es un color`);
  const valor = token.$value as Color;
  if (valor.colorSpace !== "srgb") throw new Error(`${id} no está en sRGB`);
  if ((valor.alpha ?? 1) !== 1) throw new Error(`${id} es transparente`);
  return `#${valor.components
    .map((c) =>
      Math.round(c * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`.toUpperCase();
}

/** Un color sRGB con su transparencia: sus tres canales de 0 a 1 y su alfa. */
export interface ColorConAlfa {
  readonly canales: readonly [number, number, number];
  readonly alfa: number;
}

/** El color de un token con su transparencia, para ponerlo sobre otro (la luz del cielo, el vidrio). */
export function conAlfa(conjunto: TokenNormalizedSet, id: string): ColorConAlfa {
  const token = conjunto[id];
  if (!token) throw new Error(`no existe el token ${id}`);
  if (token.$type !== "color") throw new Error(`${id} no es un color`);
  const valor = token.$value as Color;
  if (valor.colorSpace !== "srgb") throw new Error(`${id} no está en sRGB`);
  const [r = 0, g = 0, b = 0] = valor.components;
  return { canales: [r, g, b], alfa: valor.alpha ?? 1 };
}

/** Lo que se ve al poner un color con transparencia sobre otro opaco (#RRGGBB): mezcla en sRGB,
 * como la pinta el navegador. */
export function sobre(arriba: ColorConAlfa, abajo: string): string {
  const fondo = [1, 3, 5].map((i) => Number.parseInt(abajo.slice(i, i + 2), 16) / 255);
  return `#${arriba.canales
    .map((c, i) =>
      Math.round((c * arriba.alfa + (fondo[i] ?? 0) * (1 - arriba.alfa)) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`.toUpperCase();
}

function luminancia(color: string): number {
  const canales = [1, 3, 5].map((i) => Number.parseInt(color.slice(i, i + 2), 16) / 255);
  const [r, g, b] = canales.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
}

/** La razón de contraste de WCAG 2.2 entre dos colores #RRGGBB. */
export function contraste(a: string, b: string): number {
  const [claro, oscuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return ((claro ?? 0) + 0.05) / ((oscuro ?? 0) + 0.05);
}

/** Una dimensión en píxeles (1 rem = 16 px). */
export function px(conjunto: TokenNormalizedSet, id: string): number {
  const token = conjunto[id];
  if (token?.$type !== "dimension") throw new Error(`${id} no es una dimensión`);
  const { value, unit } = token.$value as { value: number; unit: string };
  if (unit === "px") return value;
  if (unit === "rem") return value * 16;
  throw new Error(`${id}: unidad ${unit}`);
}

/** Los ids de un grupo, sin las claves de DTCG. */
export function ids(conjunto: TokenNormalizedSet, prefijo: string): string[] {
  return Object.keys(conjunto)
    .filter((id) => id.startsWith(prefijo))
    .sort();
}

/** El valor de un token, o un error si no existe. */
export function valor<T>(conjunto: TokenNormalizedSet, id: string): T {
  const token = conjunto[id];
  if (!token) throw new Error(`no existe el token ${id}`);
  return token.$value as T;
}
