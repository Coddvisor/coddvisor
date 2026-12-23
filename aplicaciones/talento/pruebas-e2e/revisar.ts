// Lo que comparten las pruebas de punta a punta de Talento para revisar una página con ojos de persona.
//
// Lo que 04 pide revisar solo (EX-10, EX-17, EX-18): un solo botón ámbar, lo que se toca de 48 de alto
// y nada con sombra en reposo, salvo la que va hacia adentro. Una casilla o una opción se toca en toda su
// fila, que mide 48. Lo oculto hasta el foco («Ir al contenido») mide 1 px y no cuenta.
import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { texto } from "@coddvisor/textos";
import { expect, type Locator, type Page } from "@playwright/test";

/** La «G» oficial de Google: el archivo del catálogo que solo usa BotonDeGoogle (EX-18). */
const LOGO_DE_GOOGLE = readFileSync(
  new URL("../../../paquetes/ui-web/src/recursos/google-g.svg", import.meta.url),
  "utf8",
);

/** Un SVG como lo deja Vite al ponerlo dentro de la página: sin espacios de más y con comillas simples. */
const comoLoSirve = (svg: string) =>
  svg.trim().replaceAll(/>\s+</g, "><").replaceAll('"', "'").replaceAll(/\s+/g, " ");

/**
 * Las letras con que Chromium pintó de verdad el texto de un elemento, ya cargadas las de la página.
 * «De la página» es una que la página carga con @font-face; si no, el navegador la tomó del equipo.
 */
async function letrasPintadas(
  elemento: Locator,
): Promise<{ readonly nombre: string; readonly deLaPagina: boolean }[]> {
  const page = elemento.page();
  await page.evaluate(() => document.fonts.ready);
  await elemento.evaluate((e) => e.setAttribute("data-revisar-letras", ""));
  const cdp = await page.context().newCDPSession(page);
  try {
    await cdp.send("DOM.enable");
    await cdp.send("CSS.enable");
    const { root } = await cdp.send("DOM.getDocument");
    const { nodeId } = await cdp.send("DOM.querySelector", {
      nodeId: root.nodeId,
      selector: "[data-revisar-letras]",
    });
    const { fonts } = await cdp.send("CSS.getPlatformFontsForNode", { nodeId });
    return fonts.map((f) => ({ nombre: f.familyName, deLaPagina: f.isCustomFont }));
  } finally {
    await cdp.detach();
    await elemento.evaluate((e) => e.removeAttribute("data-revisar-letras"));
  }
}

/**
 * El botón para entrar con Google es el del catálogo (EX-18): lleva la «G» oficial tal cual, y no es
 * ámbar, porque las reglas de marca de Google no dejan recolorearlo. Donde está, la acción principal
 * es él (EX-10). Su texto sale en la letra de Google y, si el equipo no la tiene, en la de la página:
 * nunca en otra que la página no carga (EX-17, un solo sistema de letras).
 */
export async function revisarBotonDeGoogle(boton: Locator, donde: string) {
  const logo = boton.locator("img");
  await expect(logo, donde).toHaveCount(1);
  const svg = await logo.evaluate(async (img: HTMLImageElement) => {
    await img.decode();
    return (await fetch(img.currentSrc)).text();
  });
  expect(comoLoSirve(svg), `${donde}: la «G» oficial`).toBe(comoLoSirve(LOGO_DE_GOOGLE));
  await expect(boton, donde).not.toHaveClass(/\bbg-primary\b/);

  const otras = (await letrasPintadas(boton)).filter(
    (l) => !l.deLaPagina && !/^(Google Sans|Roboto)\b/.test(l.nombre),
  );
  expect(otras, `${donde}: la letra del botón`).toEqual([]);
}

/** Los dos anchos de la web: el teléfono, donde corren las pruebas, y la computadora (EX-26). */
const TAMANOS = [
  { width: 375, height: 812 },
  { width: 1280, height: 800 },
] as const;

export async function revisarReglasVisuales(page: Page, donde: string) {
  // Se mide lo que queda quieto: un panel que todavía entra corre medio píxel y una medida de 48
  // sale 47,99997. Como en revisarConAxe, se espera a que terminen las transiciones.
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState !== "running"),
  );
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
 * Pone la página en claro o en oscuro, sin recargarla: puede haber un formulario a medio llenar. Talento abre claro
 * aunque el dispositivo esté en oscuro (RF-TAL-43), así que emular el dispositivo no basta: comprueba que la página
 * de verdad quedó en el modo pedido, para que una revisión «en oscuro» nunca mire el claro. Devuelve cómo dejarla
 * como estaba.
 */
export async function ponerModo(page: Page, modo: "claro" | "oscuro") {
  const antes = await page.evaluate((m) => {
    const raiz = document.documentElement;
    const tenia = raiz.getAttribute("data-tema");
    raiz.setAttribute("data-tema", m);
    return tenia;
  }, modo);
  expect(
    await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme),
    `la página en ${modo}`,
  ).toBe(modo === "claro" ? "light" : "dark");
  // Los colores cambian con su transición: quien mira espera a que lleguen.
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState !== "running"),
  );
  return () =>
    page.evaluate((m) => {
      if (m === null) document.documentElement.removeAttribute("data-tema");
      else document.documentElement.setAttribute("data-tema", m);
    }, antes);
}

/**
 * axe sin faltas, en claro y en oscuro, a 375 y a 1280 px (RF-TAL-19, EX-18). Deja la página como la
 * encontró: el mismo tamaño y el mismo modo.
 */
export async function revisarConAxe(page: Page, nombre: string) {
  const antes = page.viewportSize();
  let restaurar: (() => Promise<void>) | undefined;
  try {
    for (const tamano of TAMANOS) {
      await page.setViewportSize(tamano);
      for (const modo of ["claro", "oscuro"] as const) {
        const volver = await ponerModo(page, modo);
        restaurar ??= volver;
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
    await restaurar?.();
  }
}

/** Las reglas visuales y axe, en claro y en oscuro, a 375 y a 1280 px. */
export async function revisar(page: Page, nombre: string) {
  await revisarReglasVisuales(page, nombre);
  await revisarConAxe(page, nombre);
}

/** Lo que toda página dice (RF-TAL-19): el nombre, la línea de servicio privado y el enlace al libro. */
export async function revisarMarco(page: Page) {
  await expect(page.getByRole("banner")).toContainText(texto("talento.marco.nombre"));
  await expect(page.getByRole("banner")).toContainText(texto("talento.marco.linea_privada"));
  await expect(
    page.getByRole("contentinfo").getByRole("link", { name: texto("talento.marco.libro") }),
  ).toHaveAttribute("href", texto("talento.marco.libro_direccion"));
}
