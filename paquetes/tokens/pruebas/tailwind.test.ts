// El tema de la web compilado con Tailwind 4, como lo hará la web (F5): cada
// clase lee su variable, nada de lo que Tailwind trae de fábrica existe, y el
// bloque «inline» no copia ningún valor (skill sistema-de-diseno).
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { compile } from "tailwindcss";
import { assert, describe, it } from "vitest";
import { PAQUETE, px, tokens } from "./apoyo.ts";

const TEMA = fileURLToPath(new URL("generado/tema.web.css", PAQUETE));
const requerir = createRequire(TEMA);

const ENTRADA = `@import "tailwindcss";\n@import "${TEMA}";\n`;

/** Un compilador nuevo: el de Tailwind suma las clases de cada llamada a las
 * de las anteriores, y una consulta vería lo que pidió otra. */
async function compilador() {
  return compile(ENTRADA, {
    base: path.dirname(TEMA),
    loadStylesheet: async (id, base) => {
      const archivo =
        id.startsWith(".") || path.isAbsolute(id)
          ? path.resolve(base, id)
          : requerir.resolve(id === "tailwindcss" ? "tailwindcss/index.css" : id, {
              paths: [base],
            });
      return {
        path: archivo,
        base: path.dirname(archivo),
        content: await readFile(archivo, "utf8"),
      };
    },
  });
}

/** Todo lo que Tailwind escribe para estas clases. */
async function todo(...nombres: string[]): Promise<string> {
  return (await compilador()).build(nombres);
}

/** Solo las reglas de estas clases, sin el tema ni la base. */
async function clases(...nombres: string[]): Promise<string> {
  const css = await todo(...nombres);
  const inicio = css.indexOf("@layer utilities {");
  if (inicio < 0) return "";
  // Hasta la llave que cierra la capa: después vienen las variables del tema.
  let hondura = 0;
  for (let i = css.indexOf("{", inicio); i < css.length; i++) {
    if (css[i] === "{") hondura++;
    if (css[i] === "}" && --hondura === 0) return css.slice(inicio, i + 1);
  }
  return css.slice(inicio);
}

/** Cada bloque «@layer theme { ... }» del CSS compilado, entero. Tailwind
 * escribe uno con sus --default-* y otro con lo que importa tema.web.css. */
function capasDeTema(css: string): string[] {
  const capas: string[] = [];
  for (let inicio = css.indexOf("@layer theme {"); inicio >= 0; ) {
    let hondura = 0;
    let fin = css.length;
    for (let i = css.indexOf("{", inicio); i < css.length; i++) {
      if (css[i] === "{") hondura++;
      if (css[i] === "}" && --hondura === 0) {
        fin = i + 1;
        break;
      }
    }
    capas.push(css.slice(inicio, fin));
    inicio = css.indexOf("@layer theme {", fin);
  }
  return capas;
}

describe("el tema de la web en Tailwind 4", () => {
  it("cada clase lee su variable, sin copiar el valor", async () => {
    const casos: [string, string][] = [
      ["bg-primary", "background-color: var(--primary)"],
      ["text-foreground", "color: var(--foreground)"],
      ["border-border-control", "border-color: var(--border-control)"],
      ["rounded-pill", "border-radius: var(--radius-pill)"],
      ["rounded-card", "border-radius: var(--radius-card)"],
      ["p-card", "padding: var(--space-card)"],
      ["p-4", "padding: var(--space-4)"],
      ["p-6", "padding: var(--space-6)"],
      ["p-0", "padding: var(--space-0)"],
      ["h-control", "height: var(--size-control)"],
      ["text-body", "font-size: var(--font-size-body)"],
      ["font-sans", "font-family: var(--font-family-sans)"],
      ["font-medium", "font-weight: var(--font-weight-medium)"],
      ["font-bold", "font-weight: var(--font-weight-bold)"],
      ["text-eyebrow", "font-size: var(--font-size-eyebrow)"],
      ["ease-ui", "transition-timing-function: var(--ease-ui)"],
      ["shadow-menu", "var(--shadow-menu)"],
    ];
    for (const [clase, esperado] of casos) {
      assert.include(await clases(clase), esperado, clase);
    }
  });

  it("cada color tiene su clase de fondo, de texto y de borde", async () => {
    const t = await tokens();
    for (const id of Object.keys(t).filter((id) => id.startsWith("color."))) {
      const nombre = id.slice("color.".length);
      const css = await clases(`bg-${nombre}`, `text-${nombre}`, `border-${nombre}`);
      assert.include(css, `background-color: var(--${nombre})`, id);
      assert.include(css, `color: var(--${nombre})`, id);
      assert.include(css, `border-color: var(--${nombre})`, id);
    }
  });

  it("cada tamaño de letra tiene su clase, y ningún nombre choca con un color", async () => {
    // text- sirve para el color y para el tamaño: text-card daría el color de la
    // tarjeta y no el tamaño de su título.
    const t = await tokens();
    for (const id of Object.keys(t).filter((id) => id.startsWith("font.size."))) {
      const nombre = id.slice("font.size.".length);
      assert.notProperty(t, `color.${nombre}`, `${id} choca con color.${nombre}`);
      assert.include(await clases(`text-${nombre}`), `font-size: var(--font-size-${nombre})`, id);
    }
  });

  it("el número de un espacio es el de Tailwind: p-6 mide 24 px, como en todas partes", async () => {
    // Una clase copiada de un catálogo de componentes (p-6, size-4, gap-2) mide
    // lo mismo que allá. La escala no tiene todos los pasos: el que falta no
    // existe, en vez de medir otra cosa.
    const t = await tokens();
    const espacios = Object.keys(t).filter((id) => /^space\.\d+$/.test(id));
    assert.isNotEmpty(espacios);
    for (const id of espacios) {
      assert.equal(px(t, id), Number(id.slice("space.".length)) * 4, id);
    }
  });

  it("nada de lo que Tailwind trae de fábrica existe", async () => {
    for (const clase of [
      "bg-red-500",
      "text-white",
      "p-5",
      "h-9",
      "h-10",
      "size-5",
      "p-11",
      "gap-2.5",
      "rounded-lg",
      "shadow-lg",
      "text-xl",
      "font-black",
      "md:p-4",
      "ease-out",
    ]) {
      assert.equal(await clases(clase), "", `${clase} no debería existir`);
    }
  });

  it("los anchos son los de los tokens", async () => {
    assert.include(await clases("tablet:p-4"), "@media (width >= 47.5rem)");
    assert.include(await clases("desktop:p-4"), "@media (width >= 61.25rem)");
    assert.include(await clases("wide:p-4"), "@media (width >= 75rem)");
  });

  it("dark: sigue al modo, por preferencia o por data-tema", async () => {
    const css = await clases("dark:bg-card");
    assert.include(css, "prefers-color-scheme: dark");
    assert.include(css, '[data-tema="oscuro"]');
    assert.include(css, '[data-tema="claro"]');
  });

  it("el texto toma su alto de línea y la separación de sus letras", async () => {
    const css = await clases("text-card-title");
    assert.include(css, "line-height: var(--tw-leading, var(--leading-card-title))");
    assert.include(css, "letter-spacing: var(--tw-tracking, var(--tracking-card-title))");
  });

  it("la página usa Geist y un movimiento sin tiempo no se mueve", async () => {
    const css = await todo();
    assert.include(css, "--default-font-family: var(--font-family-sans)");
    assert.include(await clases("transition"), "transition-duration: var(--tw-duration, 0s)");
  });

  it("Tailwind no declara variables propias: su bloque solo trae las --default-*", async () => {
    const css = await todo("bg-primary", "rounded-card", "ease-ui", "shadow-menu", "p-card");
    const capas = capasDeTema(css);
    const deTailwind = capas.find((c) => c.includes(":root, :host"));
    assert.ok(deTailwind, "falta el bloque de tema de Tailwind");
    const declaradas = [...deTailwind.matchAll(/(--[a-z0-9-]+):/g)].map((m) => m[1] ?? "");
    assert.deepEqual(
      declaradas.filter((v) => !v.startsWith("--default-")),
      [],
    );
    // Sin «reference», Tailwind escribiría --radius-card: var(--radius-card):
    // una variable que se lee a sí misma no vale nada.
    for (const [, nombre, valor] of capas.join("\n").matchAll(/(--[a-z0-9-]+):\s*([^;]+);/g)) {
      assert.notEqual(valor?.trim(), `var(${nombre})`, `${nombre} se lee a sí misma`);
    }
  });

  it("las variables van en la capa de tema: el tema del negocio, sin capa, siempre les gana", async () => {
    const css = await todo("bg-primary");
    const capas = capasDeTema(css);
    const capa = capas.join("\n");
    assert.include(capa, "--primary:");
    assert.include(capa, '[data-tema="oscuro"]');
    const fuera = capas.reduce((resto, c) => resto.replace(c, ""), css);
    assert.notInclude(fuera, "--primary:", "una variable quedó fuera de la capa");
  });
});

describe("tema.web.css", () => {
  it("el bloque inline solo lee variables: nunca un valor escrito", async () => {
    const css = await readFile(TEMA, "utf8");
    const bloque = /@theme inline reference \{([\s\S]*?)\n\}/.exec(css)?.[1];
    assert.ok(bloque, "falta el bloque @theme inline reference");
    for (const linea of bloque.split("\n").filter((l) => l.includes(":"))) {
      const valor = linea.slice(linea.indexOf(":") + 1).trim();
      assert.match(valor, /^var\(--[a-z0-9-]+\);$/, linea);
    }
  });

  it("ningún nombre sale dos veces: space y size comparten --spacing-*", async () => {
    const css = await readFile(TEMA, "utf8");
    const nombres = [...css.matchAll(/^\s*(--[a-z0-9-]+):/gm)].map((m) => m[1]);
    assert.deepEqual(
      nombres.filter((n, i) => nombres.indexOf(n) !== i),
      [],
    );
  });
});
