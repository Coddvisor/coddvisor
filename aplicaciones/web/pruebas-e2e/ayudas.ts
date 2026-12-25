// Lo que comparten las pruebas de la entrada: tocar el botón y elegir en la lista
// que el ensayo pone en el lugar de Google (ensayo/google.ts).
import { AxeBuilder } from "@axe-core/playwright";
import { expect, type Locator, type Page } from "@playwright/test";
import { type ClaveDePersona, PERSONAS } from "./ensayo/personas.ts";

export const botonDeGoogle = (page: Page): Locator =>
  page.getByRole("button", { name: "Continuar con Google" });

/** Va a Google y toca lo que diga: una persona, «Cancelar» o la falla. */
export async function enGoogleElige(page: Page, enlace: string): Promise<void> {
  await botonDeGoogle(page).click();
  await page.getByRole("link", { name: enlace }).click();
}

/** Entra desde el principio con esa persona. */
export async function entrarComo(page: Page, quien: ClaveDePersona): Promise<void> {
  await page.goto("/entrar");
  await enGoogleElige(page, PERSONAS[quien].nombre);
}

/** axe sin faltas de WCAG 2.2 AA, de noche y de día. Deja la página en el modo en que la encontró. */
export async function sinFaltasDeAxe(page: Page): Promise<void> {
  for (let i = 0; i < 2; i++) {
    // Los colores cambian con su transición: axe mira cuando ya llegaron. Lo que se repite sin fin no se espera.
    await page.waitForFunction(() =>
      document
        .getAnimations()
        .every((a) => a.playState !== "running" || a.effect?.getTiming().iterations === Infinity),
    );
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
      .analyze();
    const modo = await page.locator("html").getAttribute("data-tema");
    expect(
      violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.failureSummary).join(", ")}`),
      `en ${modo}`,
    ).toEqual([]);
    await page.getByRole("button", { name: /^Modo (día|noche)$/ }).click();
  }
}
