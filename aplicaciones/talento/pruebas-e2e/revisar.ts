// Lo que comparten las pruebas de punta a punta de Talento para revisar una página con ojos de persona.
//
// Lo que 04 pide revisar solo (EX-10, EX-17, EX-18): un solo botón ámbar, lo que se toca de 48 de alto
// y nada con sombra en reposo, salvo la que va hacia adentro. Una casilla o una opción se toca en toda su
// fila, que mide 48. Lo oculto hasta el foco («Ir al contenido») mide 1 px y no cuenta.
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/** Los dos anchos de la web: el teléfono, donde corren las pruebas, y la computadora (EX-26). */
const TAMANOS = [
  { width: 375, height: 812 },
  { width: 1280, height: 800 },
] as const;

export async function revisarReglasVisuales(page: Page, donde: string) {
  const faltas = await page.evaluate(() => {
    const salida: string[] = [];
    const nombre = (e: Element) =>
      `${e.tagName.toLowerCase()} «${(e.textContent ?? "").trim().slice(0, 30)}»`;
    const ambar = [...document.querySelectorAll("[class]")].filter((e) =>
      e.classList.contains("bg-primary"),
    );
    if (ambar.length > 1)
      salida.push(`${ambar.length} botones ámbar: ${ambar.map(nombre).join(", ")}`);
    const tocables = document.querySelectorAll(
      "button, a, input:not([type=checkbox]):not([type=radio]), select, label:has(input)",
    );
    for (const e of tocables) {
      const caja = e.getBoundingClientRect();
      if (caja.width <= 1 || caja.height <= 1) continue;
      if (caja.height < 48) salida.push(`${nombre(e)} mide ${caja.height} de alto`);
    }
    for (const e of document.querySelectorAll("body *")) {
      const sombra = getComputedStyle(e).boxShadow;
      if (sombra !== "none" && !sombra.includes("inset"))
        salida.push(`${nombre(e)} tiene sombra: ${sombra}`);
    }
    return salida;
  });
  expect(faltas, donde).toEqual([]);
}

/**
 * axe sin faltas, en claro y en oscuro, a 375 y a 1280 px (RF-TAL-19, EX-18). Deja la página como la
 * encontró: el mismo tamaño y el modo claro.
 */
export async function revisarConAxe(page: Page, nombre: string) {
  const antes = page.viewportSize();
  try {
    for (const tamano of TAMANOS) {
      await page.setViewportSize(tamano);
      for (const modo of ["light", "dark"] as const) {
        await page.emulateMedia({ colorScheme: modo });
        // Los colores cambian con su transición: axe mira cuando ya llegaron.
        await page.waitForFunction(() =>
          document.getAnimations().every((a) => a.playState !== "running"),
        );
        const { violations } = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
          .analyze();
        expect(
          violations.map(
            (v) =>
              `${v.id}: ${v.nodes.map((n) => `${n.target.join(" ")} ${n.failureSummary}`).join(", ")}`,
          ),
          `${nombre}, ${modo}, a ${tamano.width}`,
        ).toEqual([]);
      }
    }
  } finally {
    if (antes) await page.setViewportSize(antes);
    await page.emulateMedia({ colorScheme: "light" });
  }
}

/** Las reglas visuales y axe, en claro y en oscuro, a 375 y a 1280 px. */
export async function revisar(page: Page, nombre: string) {
  await revisarReglasVisuales(page, nombre);
  await revisarConAxe(page, nombre);
}
