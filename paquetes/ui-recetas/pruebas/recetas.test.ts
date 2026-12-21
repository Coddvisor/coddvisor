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
/** Cada clase escrita en una cadena de recetas.ts. */
const clases = [...FUENTE.matchAll(/"([^"\n]*)"/g)].flatMap((m) =>
  (m[1] as string).split(/\s+/).filter(Boolean),
);

describe("ui-recetas: solo clases de token", () => {
  it("RF-TAL-19: ninguna receta escribe un color, un tamaño o un tiempo a mano", () => {
    assert.isNotEmpty(clases);
    const aMano = clases.filter(
      (c) =>
        /#[0-9a-f]{3,8}\b/i.test(c) ||
        /\[(?!var\()[^\]]*\d(?:px|rem|em|ms|s|%)/.test(c) ||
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
    for (const intent of ["principal", "secundario", "enlace"] as const) {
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
    for (const intent of ["principal", "secundario", "enlace"] as const) {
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
    for (const portada of [false, true]) {
      const e = encabezado({ portada });
      for (const slot of ["titulo", "bajada"] as const)
        assert.include(e[slot]().split(/\s+/), "wrap-anywhere", `${slot}, portada=${portada}`);
    }
  });
});
