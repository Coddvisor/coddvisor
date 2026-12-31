// Lo que mide el armado de una pantalla (EX-10, EX-17, EX-18, R36): dónde quedó cada cosa y cómo se ve, sin
// mirar con qué clases se pintó. Son las mismas medidas con que se revisa la maqueta
// (sistema/herramientas/maqueta-y-requerimientos.test.mjs): la web y su dibujo se miden igual.
//
// Cada medida mira una sola vez y no espera a lo que no está: devuelve lo que falta, en palabras. Quien la
// llama ya esperó a que la página cargue. Así, a una pantalla que le falta una pieza se le anota la falta y la
// prueba no se queda esperándola hasta agotar su tiempo.
import { expect, type Locator, type Page } from "@playwright/test";

/** De 320 a 1440 px, los de la maqueta: los teléfonos, la tableta y la computadora (EX-26). */
export const ANCHOS = [320, 360, 375, 390, 768, 1024, 1440] as const;
export const TELEFONO = 375;
export const COMPUTADORA = 1440;

/** El ancho de un panel (size.aside): en la computadora, un botón más ancho ya no va del ancho de su texto. */
const ANCHO_DEL_PANEL = 360;
/** Lo que mide un control (size.control). */
const ALTO_DE_UN_CONTROL = 48;

/** Lo que cambia de ancho ya se acomodó y nada se está moviendo: una medida a medio camino no dice nada. */
async function quieta(page: Page) {
  await page.evaluate(
    () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
  );
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState !== "running"),
  );
}

/** Cambia el ancho de la pantalla sin recargar la página. */
export async function aLoAncho(page: Page, ancho: number) {
  await page.setViewportSize({ width: ancho, height: ancho < 760 ? 812 : 900 });
  await quieta(page);
}

export interface BotonAmbar {
  readonly dice: string;
  readonly ancho: number;
  /** El ancho del lugar donde va, sin su relleno: en el teléfono el ámbar lo llena. */
  readonly lugar: number;
}

export interface Medidas {
  /**
   * Los enlaces subrayados que no van dentro de una frase (EX-18). Sin contar los del pie, que van así en la maqueta
   * que manda (RF-TAL-66): los revisa marco.e2e.ts de ui-web.
   */
  readonly sueltos: readonly string[];
  /** Los botones de la página más anchos que un panel: en la computadora van del ancho de su texto (EX-10). */
  readonly anchos: readonly string[];
  /** Lo que se sale de la pantalla y los botones que cortan su texto (EX-18). */
  readonly seSale: readonly string[];
  /** Los botones ámbar a la vista (EX-10). */
  readonly ambar: readonly BotonAmbar[];
}

/** La pantalla y la barra de abajo del Marco, sin su cabecera ni su pie. */
const PANTALLA_Y_BARRA = ":is(main, [data-barra-de-abajo])";

/** Mide la página como está ahora. Lo que se sale se busca en toda ella o solo en una parte. */
export async function medir(
  page: Page,
  donde: "body" | typeof PANTALLA_Y_BARRA = "body",
): Promise<Medidas> {
  await quieta(page);
  return page.evaluate(
    ({ panel, donde }) => {
      const seVe = (e: Element) => {
        const c = e.getBoundingClientRect();
        const s = getComputedStyle(e);
        // Lo que solo oye un lector de pantalla mide 1 px.
        return c.width > 1 && c.height > 1 && s.visibility !== "hidden" && s.opacity !== "0";
      };
      const dice = (e: Element) =>
        (e.textContent || e.getAttribute("aria-label") || "")
          .replaceAll(/\s+/g, " ")
          .trim()
          .slice(0, 40);
      const conTextoAlLado = (e: Element) =>
        [...(e.parentNode?.childNodes ?? [])].some(
          (n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim(),
        );
      const subrayado = (e: Element) =>
        getComputedStyle(e).textDecorationLine.includes("underline");
      // Un enlace que se ve como botón lleva relleno o borde; el de una fila o una tarjeta, no.
      const pareceBoton = (e: Element) => {
        const s = getComputedStyle(e);
        return (
          e.matches("button") ||
          // Sin relleno, el navegador escribe el color con su transparencia en cero.
          !s.backgroundColor.endsWith(", 0)") ||
          s.borderTopWidth !== "0px"
        );
      };
      // Lo que va en una caja que se desliza de lado se puede ver entero. Una caja que solo recorta, no.
      const seDesliza = (e: Element) => {
        for (let n = e.parentElement; n; n = n.parentElement)
          if (/auto|scroll/.test(getComputedStyle(n).overflowX) && n !== document.scrollingElement)
            return true;
        return false;
      };

      const tocables = [...document.querySelectorAll("a, button, summary")].filter(seVe);
      const botones = tocables.filter(pareceBoton);
      const borde = document.documentElement.clientWidth;
      const corre = document.documentElement.scrollWidth;
      return {
        sueltos: tocables
          .filter(
            (e) =>
              !e.closest("footer") &&
              !conTextoAlLado(e) &&
              [e, ...e.querySelectorAll("*")].some(subrayado),
          )
          .map(dice),
        anchos: botones
          .filter((e) => e.closest("main") && e.getBoundingClientRect().width > panel)
          .map((e) => `«${dice(e)}» mide ${Math.round(e.getBoundingClientRect().width)} px`),
        seSale: [
          ...(donde === "body" && corre > borde
            ? [`la página corre de lado: ${corre} de ${borde}`]
            : []),
          ...[...document.querySelectorAll(`${donde} *`)]
            .filter((e) => seVe(e) && !e.closest("svg") && !seDesliza(e))
            .filter((e) => {
              const c = e.getBoundingClientRect();
              return c.right > borde + 1 || c.left < -1;
            })
            .map((e) => `${e.tagName.toLowerCase()} «${dice(e)}» se sale de la pantalla`),
          ...botones
            .filter((e) => e.closest(donde) && e.scrollWidth > e.clientWidth + 1)
            .map((e) => `«${dice(e)}» corta su texto`),
        ],
        ambar: [...document.querySelectorAll(".bg-primary")].filter(seVe).map((e) => {
          const lugar = e.parentElement ?? e;
          const s = getComputedStyle(lugar);
          return {
            dice: dice(e),
            ancho: Math.round(e.getBoundingClientRect().width),
            lugar: Math.round(
              lugar.clientWidth -
                Number.parseFloat(s.paddingLeft) -
                Number.parseFloat(s.paddingRight),
            ),
          };
        }),
      };
    },
    { panel: ANCHO_DEL_PANEL, donde },
  );
}

export interface Caja {
  readonly izquierda: number;
  readonly arriba: number;
  readonly derecha: number;
  readonly abajo: number;
  readonly ancho: number;
}

/** Las cajas de lo que se ve, en su orden. Vacío si no hay ninguno: no espera. */
export function cajasDe(l: Locator): Promise<Caja[]> {
  return l.evaluateAll((es) =>
    es
      .map((e) => e.getBoundingClientRect())
      .filter((c) => c.width > 1 && c.height > 1)
      .map((c) => ({
        izquierda: c.left,
        arriba: c.top + window.scrollY,
        derecha: c.right,
        abajo: c.bottom + window.scrollY,
        ancho: c.width,
      })),
  );
}

/** Si se ve `b` a la derecha de `a`, sin taparse. Falso si falta alguno. */
export async function aLaDerecha(a: Locator, b: Locator): Promise<boolean> {
  const [[izquierdo], [derecho]] = await Promise.all([cajasDe(a), cajasDe(b)]);
  return !!izquierdo && !!derecho && derecho.izquierda >= izquierdo.derecha;
}

/** Si cada uno se ve debajo del anterior, sin taparse. Falso si falta alguno. */
export async function unoDebajoDeOtro(...piezas: readonly Locator[]): Promise<boolean> {
  const cajas = (await Promise.all(piezas.map(cajasDe))).map(([primera]) => primera);
  return cajas.every((c, i) => {
    const anterior = cajas[i - 1];
    return !!c && (i === 0 || (!!anterior && c.arriba >= anterior.abajo - 1));
  });
}

/**
 * Lo que le falta a un botón para ser discreto (EX-18): su ícono, su palabra, ningún subrayado, ningún relleno
 * ni borde, el alto de un control y el gris del texto, nunca el azul de los enlaces.
 */
export async function leFaltaParaDiscreto(boton: Locator, nombre: string): Promise<string[]> {
  const faltas = await boton.evaluateAll((es, alto) => {
    const [e] = es;
    if (!e) return ["no está"];
    const s = getComputedStyle(e);
    const salida: string[] = [];
    if (![...e.querySelectorAll("svg")].some((i) => i.getBoundingClientRect().width > 1))
      salida.push("no lleva ícono");
    if (!e.textContent?.trim()) salida.push("no lleva su palabra");
    if (s.textDecorationLine.includes("underline")) salida.push("va subrayado");
    if (!s.backgroundColor.endsWith(", 0)") || s.borderTopWidth !== "0px" || s.boxShadow !== "none")
      salida.push("lleva relleno o borde");
    if (e.getBoundingClientRect().height < alto) salida.push("mide menos que un control");
    const muestra = e.appendChild(document.createElement("i"));
    muestra.style.color = "var(--subtle-foreground)";
    if (s.color !== getComputedStyle(muestra).color) salida.push("no va en el gris del texto");
    muestra.remove();
    return salida;
  }, ALTO_DE_UN_CONTROL);
  return faltas.map((f) => `«${nombre}» no es un botón discreto: ${f}`);
}

/**
 * Lo que le falta a la portada de una pantalla (RF-TAL-19, EX-08): abre la página con su único título, dice lo
 * suyo y «Volver» lleva a donde dice. La página que sigue va en la ancha. Que la franja la cierre y que
 * todo empiece en el mismo borde lo mide marco-en-todas-las-rutas.e2e.ts.
 */
export async function leFaltaALaPortada(
  page: Page,
  portada: {
    readonly tamano: "alta" | "baja";
    readonly dice: readonly string[];
    readonly volver?: { readonly texto: string; readonly href: string };
  },
): Promise<string[]> {
  return page.locator("main").evaluate((main, { tamano, dice, volver }) => {
    const bloque = main.querySelector(":scope > [data-portada]");
    if (!bloque) return ["no abre con su portada"];
    const salida: string[] = [];
    if (bloque.getAttribute("data-portada") !== tamano) salida.push(`su portada no es ${tamano}`);
    const titulos = [...document.querySelectorAll("h1")];
    if (titulos.length !== 1 || !titulos.every((t) => bloque.contains(t)))
      salida.push("su único título no está en la portada");
    for (const d of dice)
      if (!bloque.textContent?.includes(d)) salida.push(`la portada no dice «${d}»`);
    if (volver) {
      const enlace = [...bloque.querySelectorAll("a")].find(
        (a) => a.textContent?.trim() === volver.texto,
      );
      if (enlace?.getAttribute("href") !== volver.href)
        salida.push(`la portada no tiene «${volver.texto}»`);
    }
    return salida;
  }, portada);
}

/**
 * Cada pieza se toca entera: sus cuatro esquinas y su centro llevan a su enlace o a su botón. Las esquinas se
 * tocan a 8 px del borde: más afuera, una tarjeta redondeada ya no es la tarjeta.
 */
export async function dondeNoSeToca(piezas: Locator, nombre: string): Promise<string[]> {
  return piezas.evaluateAll((es, cual) => {
    if (es.length === 0) return [`${cual}: no hay ninguna`];
    return es.flatMap((e) => {
      e.scrollIntoView({ block: "center", behavior: "instant" });
      const c = e.getBoundingClientRect();
      const destino = e.matches("a, button") ? e : e.querySelector("a, button");
      const puntos: readonly (readonly [number, number])[] = [
        [c.left + 8, c.top + 8],
        [c.right - 8, c.top + 8],
        [c.left + 8, c.bottom - 8],
        [c.right - 8, c.bottom - 8],
        [c.left + c.width / 2, c.top + c.height / 2],
      ];
      const muertos = puntos.filter(
        ([x, y]) => !destino || document.elementFromPoint(x, y)?.closest("a, button") !== destino,
      );
      return muertos.length > 0
        ? [
            `${cual} «${(e.textContent ?? "").slice(0, 30)}» no se toca en ${muertos.length} de 5 puntos`,
          ]
        : [];
    });
  }, nombre);
}

/** El tamaño de la letra con que se ve un texto, y 0 si no se ve: el de lo más chico que lo contiene entero. */
export async function letraDe(donde: Locator, dice: string): Promise<number> {
  const letras = await donde.evaluateAll(
    (es, buscado) =>
      es.flatMap((raiz) =>
        [raiz, ...raiz.querySelectorAll("*")]
          .filter(
            (e) =>
              e.getBoundingClientRect().width > 1 &&
              [...e.childNodes].some(
                (n) => n.nodeType === Node.TEXT_NODE && n.textContent?.includes(buscado),
              ),
          )
          .map((e) => Number.parseFloat(getComputedStyle(e).fontSize)),
      ),
    dice,
  );
  return letras.length > 0 ? Math.min(...letras) : 0;
}

/**
 * Lo que se sale o se corta en la pantalla con la letra del navegador al doble, en el teléfono y en la computadora
 * (EX-18). Se cambia el ajuste del navegador, como quien la agranda: también cambian los cortes de la pantalla, que
 * están en rem. Con el tamaño puesto en la página no cambiarían, y se mediría otra cosa. Mira la pantalla y la barra
 * de abajo, que es por donde se navega en el teléfono; no la cabecera, que es del Marco. Deja la página en la
 * computadora.
 */
export async function loQueNoCabeAlDoble(page: Page): Promise<string[]> {
  const cdp = await page.context().newCDPSession(page);
  const poner = async (standard: number, fixed: number) => {
    await cdp.send("Page.setFontSizes", { fontSizes: { standard, fixed } });
    await expect
      .poll(() => page.evaluate(() => getComputedStyle(document.documentElement).fontSize))
      .toBe(`${standard}px`);
  };
  const faltas: string[] = [];
  try {
    await poner(32, 26);
    for (const ancho of [TELEFONO, COMPUTADORA]) {
      await aLoAncho(page, ancho);
      for (const f of (await medir(page, PANTALLA_Y_BARRA)).seSale)
        faltas.push(`con la letra al doble, a ${ancho}: ${f}`);
    }
  } finally {
    await poner(16, 13);
    await cdp.detach();
  }
  return faltas;
}

/** Junta lo que le falta al armado en vez de parar en lo primero: quien construye ve la lista entera. */
export function apuntes() {
  const faltas: string[] = [];
  return {
    faltas,
    /** Anota la falta si no se cumple. */
    pide(cumple: boolean, falta: string) {
      if (!cumple) faltas.push(falta);
    },
    suma(otras: readonly string[]) {
      faltas.push(...otras);
    },
  };
}
