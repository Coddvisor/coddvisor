// Lo que comparten las pruebas del navegador: abrir una historia de Storybook por su título y su nombre,
// en un modo y un ancho, y revisarla con axe.
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/** Los dos anchos de la web: el teléfono y la computadora (EX-18, RNF-POR-01). */
export const ANCHOS = [
  { width: 375, height: 812 },
  { width: 1280, height: 800 },
] as const;

interface Entrada {
  readonly id: string;
  readonly title: string;
  readonly exportName: string;
  readonly type: string;
}

let indice: Promise<readonly Entrada[]> | undefined;

/** Las historias que armó Storybook, con su título y el nombre con que se exportan. */
export async function historias(page: Page): Promise<readonly Entrada[]> {
  indice ??= page.request
    .get("/index.json")
    .then((r) => r.json() as Promise<{ entries: Record<string, Entrada> }>)
    .then((j) => Object.values(j.entries).filter((e) => e.type === "story"));
  return indice;
}

/** Abre una historia sola, en el modo de la barra de Storybook (claro u oscuro). */
export async function abrir(
  page: Page,
  titulo: string,
  nombre: string,
  { modo = "claro" }: { modo?: string } = {},
) {
  const entrada = (await historias(page)).find(
    (e) => e.title === titulo && e.exportName === nombre,
  );
  if (!entrada) throw new Error(`No hay historia «${titulo}», «${nombre}»`);
  await page.goto(`/iframe.html?id=${entrada.id}&viewMode=story&globals=modo:${modo}`);
  await page.locator("#storybook-root > *").first().waitFor();
}

/**
 * Espera a que nada se mueva, salvo lo que se repite sin fin. Antes de medir algo que entra deslizándose:
 * a mitad de camino, 48 px se leen 47.99994.
 */
export async function esperarQueSeAquiete(page: Page) {
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every(
        (a) => a.playState !== "running" || (a.effect?.getTiming().iterations ?? 1) === Infinity,
      ),
  );
}

/** axe sin faltas de WCAG 2.2 AA en lo que dibuja la historia. */
export async function sinFaltasDeAxe(page: Page, donde: string) {
  // Los colores cambian con su transición: axe mira cuando ya llegaron.
  await esperarQueSeAquiete(page);
  const { violations } = await new AxeBuilder({ page })
    .include("#storybook-root")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
    .analyze();
  expect(
    violations.map(
      (v) =>
        `${v.id}: ${v.nodes.map((n) => `${n.target.join(" ")} ${n.failureSummary}`).join(", ")}`,
    ),
    donde,
  ).toEqual([]);
}

/** Un navegador que no conoce el atributo popover. */
export async function sinPopover(page: Page) {
  await page.addInitScript(() => {
    for (const nombre of ["popover", "showPopover", "hidePopover", "togglePopover"])
      delete (HTMLElement.prototype as unknown as Record<string, unknown>)[nombre];
  });
}
