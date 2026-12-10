// Lo que comparten las pruebas de punta a punta de Talento para revisar una página con ojos de persona.
//
// Lo que 04 pide revisar solo (EX-10, EX-17, EX-18): un solo botón ámbar, lo que se toca de 48 de alto
// y nada con sombra en reposo, salvo la que va hacia adentro. Una casilla o una opción se toca en toda su
// fila, que mide 48. Lo oculto hasta el foco («Ir al contenido») mide 1 px y no cuenta.
import { expect, type Page } from "@playwright/test";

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
