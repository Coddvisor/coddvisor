// Lo que comparten las pruebas del navegador, igual que en paquetes/ui-web:
// abrir una historia por su título y su nombre, en un modo y con unas
// esquinas, y revisarla con axe. Lo que debe verse sale del tema armado desde
// los tokens (tema/tema.movil.json): aquí no se escribe ningún valor.
import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page } from "@playwright/test";

interface Valor {
  readonly valor: string;
  /** Rojo, verde, azul (0 a 255) y opacidad (0 a 1), si es un color. */
  readonly canales?: readonly [number, number, number, number];
  /** En píxeles, si es una medida. */
  readonly pixeles?: number;
}

interface Tema {
  readonly modos: readonly { readonly nombre: string; readonly uniwind: string }[];
  readonly escalasDeRadio: Readonly<Record<string, Readonly<Record<string, number>>>>;
  readonly valores: Readonly<Record<string, Readonly<Record<string, Valor>>>>;
}

export const tema: Tema = JSON.parse(
  readFileSync(new URL("../tema/tema.movil.json", import.meta.url), "utf8"),
);

export const [MODO_DE_FABRICA] = tema.modos.map((modo) => modo.nombre) as [string, ...string[]];
export const ESCALAS = Object.keys(tema.escalasDeRadio);
export const [ESCALA_DE_FABRICA] = ESCALAS as [string, ...string[]];

/** Las historias del catálogo: su título y el nombre con que se exportan. */
export const HISTORIAS = [
  ["Teléfono/Boton", "Principal"],
  ["Teléfono/Boton", "Secundario"],
  ["Teléfono/Boton", "Deshabilitado"],
  ["Teléfono/Cadenas", "DeVariables"],
  ["Teléfono/Esquinas", "ConLaVistaAbierta"],
  ["Teléfono/Muestra", "Todo"],
] as const;

interface Entrada {
  readonly id: string;
  readonly title: string;
  readonly exportName: string;
  readonly type: string;
}

/** Las historias que armó Storybook, con su título y el nombre con que se exportan. */
export async function historias(page: Page): Promise<readonly Entrada[]> {
  const respuesta = await page.request.get("index.json");
  const indice = (await respuesta.json()) as { entries: Record<string, Entrada> };
  return Object.values(indice.entries).filter((entrada) => entrada.type === "story");
}

/** Abre una historia sola, con el modo y las esquinas de la barra de Storybook. */
export async function abrir(
  page: Page,
  titulo: string,
  nombre: string,
  { modo = MODO_DE_FABRICA, radios = ESCALA_DE_FABRICA }: { modo?: string; radios?: string } = {},
) {
  const entrada = (await historias(page)).find(
    (e) => e.title === titulo && e.exportName === nombre,
  );
  if (!entrada) throw new Error(`No hay historia «${titulo}», «${nombre}»`);
  await page.goto(
    `iframe.html?id=${entrada.id}&viewMode=story&globals=modo:${modo};radios:${radios}`,
  );
  await page.locator("#storybook-root > *").first().waitFor();
}

/** Cambia el modo o las esquinas como la barra de Storybook: por su canal, sin recargar el marco. */
export async function cambiarEnLaBarra(page: Page, globales: Record<string, string>) {
  await page.evaluate((g) => {
    const vista = (
      window as unknown as {
        __STORYBOOK_PREVIEW__: { channel: { emit: (evento: string, datos: unknown) => void } };
      }
    ).__STORYBOOK_PREVIEW__;
    vista.channel.emit("updateGlobals", { globals: g });
  }, globales);
}

/** El valor de una clave del tema en un modo. */
export function valorDe(modo: string, clave: string): Valor {
  const valor = tema.valores[modo]?.[clave];
  if (!valor) throw new Error(`El tema no trae ${clave} en ${modo}`);
  return valor;
}

/** Como el navegador escribe un color ya calculado. */
function colorCalculado(valor: Valor): string {
  if (!valor.canales) throw new Error(`«${valor.valor}» no es un color`);
  const [r, g, b, a] = valor.canales;
  if (a !== 1) throw new Error(`«${valor.valor}» es translúcido: compárelo por canales`);
  return `rgb(${r}, ${g}, ${b})`;
}

/** La pieza se pinta con el color que los tokens dan a esa clave en ese modo. */
export async function esperarColor(pieza: Locator, propiedad: string, modo: string, clave: string) {
  await expect(pieza, `${propiedad} debe ser ${clave} en ${modo}`).toHaveCSS(
    propiedad,
    colorCalculado(valorDe(modo, clave)),
  );
}

/** La pieza mide lo que los tokens dan a esa clave. */
export async function esperarMedida(pieza: Locator, propiedad: string, clave: string) {
  const { pixeles } = valorDe(MODO_DE_FABRICA, clave);
  if (pixeles === undefined) throw new Error(`${clave} no es una medida`);
  await expect(pieza, `${propiedad} debe ser ${clave}`).toHaveCSS(propiedad, `${pixeles}px`);
}

/** La pieza tiene las esquinas de esa escala. */
export async function esperarRadio(pieza: Locator, escala: string, clave: string) {
  const pixeles = tema.escalasDeRadio[escala]?.[clave];
  if (pixeles === undefined) throw new Error(`La escala ${escala} no trae ${clave}`);
  await expect(pieza, `las esquinas deben ser ${clave} de la escala ${escala}`).toHaveCSS(
    "border-top-left-radius",
    `${pixeles}px`,
  );
}

/** axe sin faltas de WCAG 2.2 AA en lo que dibuja la historia: las mismas reglas que la web. */
export async function faltasDeAxe(page: Page): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page })
    .include("#storybook-root")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
    .analyze();
  return violations.map(
    (v) => `${v.id}: ${v.nodes.map((n) => `${n.target.join(" ")} ${n.failureSummary}`).join(", ")}`,
  );
}
