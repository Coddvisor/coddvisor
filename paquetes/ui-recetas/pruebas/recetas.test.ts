// Las recetas: solo clases de token, y la fusión de clases no borra un papel
// por confundirlo con un tamaño (RF-TAL-19: la marca y el contraste medidos en
// paquetes/tokens llegan a la página tal cual; EX-17).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { assert, describe, it } from "vitest";
import {
  areaDeTexto,
  avisoDeError,
  avisoFijo,
  boton,
  botonDeGoogle,
  campo,
  confirmacion,
  conversacion,
  copiarEnlace,
  encabezado,
  grupo,
  lineaDeTiempo,
  listaDeDatos,
  listaDeFilas,
  marco,
  panelLateral,
  parrafo,
  pastilla,
  pila,
  tarjeta,
  titulo,
} from "../publico.ts";

const FUENTE = readFileSync(join(import.meta.dirname, "..", "recetas.ts"), "utf8");
/**
 * La receta del cartel, la única que escribe medidas a mano: es un dibujo a escala del papel y cada
 * medida es una fracción de su ancho (`cqw`), que un token no puede decir (R19, RF-TAL-31).
 */
const RECETA_DEL_CARTEL = /export const cartel = tv\(\{[\s\S]*?\n\}\);/;
const clasesDe = (texto: string) =>
  [...texto.matchAll(/"([^"\n]*)"/g)].flatMap((m) => (m[1] as string).split(/\s+/).filter(Boolean));
/** Cada clase escrita en una cadena de recetas.ts, menos las del cartel. */
const clases = clasesDe(FUENTE.replace(RECETA_DEL_CARTEL, ""));
/**
 * En el cartel se permite a mano solo lo que se lee como lista cerrada: una medida entre corchetes
 * en `cqw`, una altura de línea sin unidad (`leading-[1.1]`) y `[print-color-adjust:exact]`. Todo
 * otro valor entre corchetes con un número (pt, mm, ch, px…), un color hexadecimal, una escala de
 * Tailwind (-50 a -950) o un color con nombre queda fuera.
 */
const fueraDeLoPermitidoEnElCartel = (c: string) => {
  const sinVariantes = c.replace(/^(?:[a-z0-9-]+:)+/, "");
  const conCorchetesYNumero = /\[[^\]]*\d[^\]]*\]/.test(sinVariantes);
  const permitido =
    /^-?[a-z-]+-\[\d+(?:\.\d+)?cqw\]$/.test(sinVariantes) ||
    /^leading-\[\d+(?:\.\d+)?\]$/.test(sinVariantes) ||
    sinVariantes === "[print-color-adjust:exact]";
  return (
    (conCorchetesYNumero && !permitido) ||
    /#[0-9a-f]{3,8}\b/i.test(c) ||
    /-(?:50|[1-9]00|950)\b/.test(c) ||
    /^(?:text|bg|border|outline|fill|stroke)-(?:red|blue|green|gray|slate|zinc|neutral|white|black|amber|orange|sky)\b/.test(
      sinVariantes,
    )
  );
};

describe("ui-recetas: solo clases de token", () => {
  it("RF-TAL-19: ninguna receta escribe un color, un tamaño o un tiempo a mano", () => {
    assert.isNotEmpty(clases);
    const aMano = clases.filter(
      (c) =>
        /#[0-9a-f]{3,8}\b/i.test(c) ||
        /\[(?!var\()[^\]]*\d(?:px|rem|em|ms|s|%|cqw|vw|vh)/.test(c) ||
        /-(?:50|[1-9]00|950)\b/.test(c) ||
        /^(?:[a-z-]+:)*(?:text|bg|border|outline)-(?:red|blue|green|gray|slate|zinc|neutral|white|black|amber|orange|sky)\b/.test(
          c,
        ) ||
        /^(?:[a-z-]+:)*duration-\d/.test(c),
    );
    assert.deepStrictEqual(aMano, []);
  });

  it("EX-17: toda medida con número es un paso de la escala que el tema genera", () => {
    // El tema borra la escala de Tailwind (--*: initial): una medida fuera de
    // la escala de los tokens no da error, simplemente no existe en el CSS y
    // el relleno queda en cero sin que nadie lo note.
    const TEMA = readFileSync(
      new URL(import.meta.resolve("@coddvisor/tokens/tema.web.css")),
      "utf8",
    );
    const pasos = new Set([...TEMA.matchAll(/--spacing-([0-9.]+):/g)].map((m) => m[1]));
    assert.isNotEmpty(pasos);
    const fuera = clases.filter((c) => {
      const m =
        /^(?:[a-z-]+:)*-?(?:p[xytbserl]?|m[xytbserl]?|gap(?:-[xy])?|space-[xy]|inset(?:-[xy])?|top|bottom|start|end|left|right|size|w|h|min-[wh]|max-[wh]|translate-[xy])-([0-9.]+)$/.exec(
          c,
        );
      return m !== null && !pasos.has(m[1] as string);
    });
    assert.deepStrictEqual(fuera, []);
  });

  it("RF-TAL-31: el cartel escribe a mano solo fracciones del ancho del papel, y ningún color", () => {
    const delCartel = clasesDe(RECETA_DEL_CARTEL.exec(FUENTE)?.[0] ?? "");
    assert.isNotEmpty(delCartel);
    assert.deepStrictEqual(delCartel.filter(fueraDeLoPermitidoEnElCartel), []);
  });

  it("control: en el cartel se ve cualquier medida que no sea cqw y cualquier color con nombre", () => {
    assert.deepStrictEqual(
      [
        "text-[12pt]",
        "w-[20mm]",
        "gap-[1ch]",
        "p-[3px]",
        "h-[2vh]",
        "bg-white",
        "md:text-black",
        "text-[#000]",
        "border-sky-500",
      ].filter((c) => !fueraDeLoPermitidoEnElCartel(c)),
      [],
    );
    assert.deepStrictEqual(
      [
        "text-[6cqw]",
        "gap-[0.6cqw]",
        "leading-[1.1]",
        "[print-color-adjust:exact]",
        "bg-qr-background",
      ].filter(fueraDeLoPermitidoEnElCartel),
      [],
    );
  });

  it("RF-TAL-19: la fusión de clases conserva el tamaño y el color del texto a la vez", () => {
    const principal = boton({ intent: "principal" });
    assert.include(principal, "text-body");
    assert.include(principal, "text-primary-foreground");
    const t = titulo({ nivel: 1 });
    assert.include(t, "text-h1");
    assert.include(t, "text-foreground");
    const p = parrafo({ tono: "suave" });
    assert.include(p, "text-small");
    assert.include(p, "text-muted-foreground");
  });

  it("RF-TAL-19: cada receta responde con sus clases", () => {
    for (const r of [
      marco().raiz(),
      avisoDeError().raiz(),
      campo().control(),
      listaDeDatos().valor(),
      pila(),
      tarjeta(),
      areaDeTexto(),
      grupo().fila(),
      pastilla({ tono: "correcto" }),
      lineaDeTiempo().paso(),
      confirmacion().raiz(),
      avisoFijo().raiz(),
      conversacion({ propio: true }).burbuja(),
      listaDeFilas().fila(),
      panelLateral().raiz(),
      copiarEnlace().enlace(),
    ])
      assert.isNotEmpty(r);
  });
});

describe("ui-recetas: el botón sin clases que se pisan", () => {
  it("RF-TAL-19: cada variante del botón lleva un solo relleno de los lados (la del enlace no compite con la base)", () => {
    for (const intent of ["principal", "secundario", "enlace", "discreto"] as const) {
      const rellenos = boton({ intent })
        .split(/\s+/)
        .filter((c) => /^px-/.test(c));
      assert.lengthOf(rellenos, 1, `${intent}: ${rellenos.join(" ")}`);
    }
  });
});

describe("ui-recetas: cada botón con el radio de los botones", () => {
  // El negocio elige su escala de radios (EX-17): en la redonda, el botón es una píldora y el campo
  // no. Si un botón usara el radio del campo, en esa escala se vería distinto del botón de al lado.
  it("EX-17: el botón y el de Google usan radius.button, no el del campo", () => {
    for (const intent of ["principal", "secundario", "enlace", "discreto"] as const) {
      const clases = boton({ intent }).split(/\s+/);
      assert.include(clases, "rounded-button", intent);
      assert.notInclude(clases, "rounded-control", intent);
    }
    assert.include(botonDeGoogle().raiz().split(/\s+/), "rounded-button");
  });
});

describe("ui-recetas: los colores de las excepciones no salen de su lugar", () => {
  /** Las recetas que leen un color, por su nombre: cada `export const x = tv(` hasta la siguiente. */
  const recetasQueLeen = (color: RegExp) =>
    FUENTE.split(/\nexport const /)
      .slice(1)
      .filter((bloque) => color.test(bloque))
      .map((bloque) => bloque.slice(0, bloque.indexOf(" ")));

  it("EX-17: los tonos del gato (illustration.cat.*) solo los lee la receta de la escena", () => {
    assert.deepEqual(recetasQueLeen(/--illustration-/), ["escenaDeEntrada"]);
  });

  it("EX-18: los colores de Google (color.google-*) solo los lee la receta de su botón", () => {
    assert.deepEqual(recetasQueLeen(/-google\b|-google-/), ["botonDeGoogle"]);
  });
});

describe("ui-recetas: el texto de una persona parte sus palabras largas", () => {
  // El distrito, el nombre o el puesto los escribe una persona y pueden traer una palabra de 40 letras sin
  // espacios. Sin `wrap-anywhere`, el párrafo no se achica más que esa palabra y la página se desliza de lado
  // (EX-18). La prueba de punta a punta de Talento lo mide en una pantalla; esta lo guarda en el catálogo,
  // donde lo comparten las demás aplicaciones, en las dos formas del encabezado.
  it("EX-18: el título y la bajada del encabezado, normal y de portada, parten palabras largas", () => {
    for (const portada of ["no", "baja", "alta"] as const) {
      const e = encabezado({ portada });
      for (const slot of ["titulo", "bajada"] as const)
        assert.include(e[slot]().split(/\s+/), "wrap-anywhere", `${slot}, portada=${portada}`);
    }
  });
});
