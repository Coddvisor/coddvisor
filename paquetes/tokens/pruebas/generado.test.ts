// Lo que está en generado/ es lo que sale de fuente/. Si esta prueba falla,
// alguien cambió fuente/ sin correr «pnpm --filter @coddvisor/tokens generar»,
// o editó a mano lo generado.
import { readdir, readFile } from "node:fs/promises";
import { assert, describe, it } from "vitest";
import { escalasDeRadio, temas, variables } from "../generado/nombres.ts";
import { generar, nombreDeVariable, revisarNombres } from "../generar.ts";
import { hex, ids, PAQUETE, px, tokens } from "./apoyo.ts";

describe("lo generado está al día con fuente/", () => {
  it("cada archivo de generado/ dice lo mismo que genera fuente/, y no sobra ninguno", async () => {
    const esperados = await generar();
    const enDisco = (await readdir(new URL("generado/", PAQUETE))).sort();
    assert.deepEqual(enDisco, [...esperados.keys()].sort());
    for (const [nombre, contenido] of esperados) {
      const guardado = await readFile(new URL(`generado/${nombre}`, PAQUETE), "utf8");
      assert.equal(
        guardado,
        contenido,
        `generado/${nombre} no está al día: corra «pnpm --filter @coddvisor/tokens generar»`,
      );
    }
  });

  it("generar dos veces da lo mismo", async () => {
    const [a, b] = await Promise.all([generar(), generar()]);
    assert.deepEqual([...a.entries()], [...b.entries()]);
  });
});

/** Lo que hay entre la llave que abre el bloque de este selector y la que lo
 * cierra. */
function bloque(css: string, selector: string): string {
  const inicio = css.indexOf(`${selector} {`);
  if (inicio < 0) throw new Error(`variables.css: falta el bloque ${selector}`);
  const abre = css.indexOf("{", inicio);
  let hondura = 0;
  for (let i = abre; i < css.length; i++) {
    if (css[i] === "{") hondura++;
    if (css[i] === "}" && --hondura === 0) return css.slice(abre + 1, i);
  }
  throw new Error(`variables.css: el bloque ${selector} no cierra`);
}

/** Las variables que declara un bloque, con su valor. */
function declaradas(css: string): Map<string, string> {
  const mapa = new Map<string, string>();
  for (const [, nombre, valor] of css.matchAll(/(--[a-z0-9-]+):\s*([^;]+);/g)) {
    if (!nombre || !valor) continue;
    assert.notOk(mapa.has(nombre), `${nombre} se declara dos veces en el mismo bloque`);
    mapa.set(nombre, valor.trim());
  }
  return mapa;
}

/** El valor final de una variable del bloque, siguiendo sus var() hasta :root,
 * como lo haría el navegador. */
function resolverEn(
  nombre: string,
  bloque: Map<string, string>,
  raiz: Map<string, string>,
): string {
  const valor = bloque.get(nombre) ?? raiz.get(nombre);
  if (valor === undefined) throw new Error(`variables.css: falta ${nombre}`);
  const alias = /^var\((--[a-z0-9-]+)\)$/.exec(valor);
  return alias?.[1] ? resolverEn(alias[1], bloque, raiz) : valor;
}

/** Un color #RGB o #RRGGBB como #RRGGBB, en mayúsculas. */
function largo(color: string): string {
  const corto = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(color);
  const hex = corto ? `#${corto[1]}${corto[1]}${corto[2]}${corto[2]}${corto[3]}${corto[3]}` : color;
  return hex.toUpperCase();
}

/** La variable de cada token de un grupo, con su id. */
async function delGrupo(prefijo: string): Promise<Map<string, string>> {
  const t = await tokens();
  return new Map(ids(t, prefijo).map((id) => [nombreDeVariable(id), id]));
}

describe("variables.css: lo que dice cada bloque", () => {
  const leer = () => readFile(new URL("generado/variables.css", PAQUETE), "utf8");
  const [claro, oscuro] = temas;
  const [suave, ...otrasEscalas] = escalasDeRadio;

  it(":root trae todas las variables, una vez cada una", async () => {
    const raiz = declaradas(bloque(await leer(), ":root"));
    assert.deepEqual([...raiz.keys()].sort(), [...variables].sort());
  });

  it("los dos bloques del modo oscuro dicen lo mismo: todos los colores y las sombras, y nada más", async () => {
    const css = await leer();
    const porPreferencia = declaradas(bloque(css, `:root:not([data-tema="${claro}"])`));
    const porAtributo = declaradas(bloque(css, `[data-tema="${oscuro}"]`));
    assert.deepEqual([...porPreferencia.entries()], [...porAtributo.entries()]);
    // El bloque oscuro vuelve a declarar cada color: una variable se resuelve
    // donde se declara, y lo que hereda un bloque oscuro dentro de uno claro es
    // el valor ya resuelto. Si trajera un radio, el de fábrica le ganaría a la
    // escala del negocio.
    const esperadas = [...(await delGrupo("color.")).keys(), ...(await delGrupo("shadow.")).keys()];
    assert.deepEqual([...porAtributo.keys()].sort(), esperadas.sort());
  });

  it("cada color opaco del bloque oscuro vale lo del modo oscuro, y no lo del claro", async () => {
    const css = await leer();
    const raiz = declaradas(bloque(css, ":root"));
    const deNoche = declaradas(bloque(css, `[data-tema="${oscuro}"]`));
    const t = await tokens(oscuro, suave);
    let revisados = 0;
    for (const [variable, id] of await delGrupo("color.")) {
      let esperado: string;
      try {
        esperado = hex(t, id);
      } catch {
        continue; // transparente: lo cubre la prueba de las sombras en marca.test.ts
      }
      assert.equal(largo(resolverEn(variable, deNoche, raiz)), esperado, variable);
      revisados++;
    }
    assert.isAtLeast(revisados, 30);
  });

  for (const escala of otrasEscalas) {
    it(`el bloque de la escala ${escala} trae todos los radios con su medida, y nada más`, async () => {
      const css = await leer();
      const raiz = declaradas(bloque(css, ":root"));
      const radios = declaradas(bloque(css, `[data-radio="${escala}"]`));
      // Si trajera los colores, un negocio con esta escala perdería el modo oscuro.
      const esperados = await delGrupo("radius.");
      assert.deepEqual([...radios.keys()].sort(), [...esperados.keys()].sort());
      const t = await tokens(claro, escala);
      for (const [variable, id] of esperados) {
        const valor = resolverEn(variable, radios, raiz);
        const medida = Number.parseFloat(valor) * (valor.endsWith("rem") ? 16 : 1);
        assert.equal(medida, px(t, id), variable);
      }
    });
  }

  it("cada separación de letras sale en em: sin unidad, el navegador la ignora", async () => {
    const raiz = declaradas(bloque(await leer(), ":root"));
    const separaciones = [...raiz].filter(([n]) => n.startsWith("--tracking-"));
    assert.isNotEmpty(separaciones);
    for (const [nombre, valor] of separaciones) assert.match(valor, /^-?[0-9.]+em$/, nombre);
  });
});

describe("generar.ts frena los nombres que chocan", () => {
  it("un nombre repetido en el tema de Tailwind", () => {
    assert.throws(
      () =>
        revisarNombres(["--spacing-card: var(--space-card);", "--spacing-card: var(--size-card);"]),
      /--spacing-card sale dos veces/,
    );
  });

  it("un color y un tamaño de letra con el mismo nombre, que darían la misma clase text-", () => {
    assert.throws(
      () => revisarNombres(["--color-body: var(--body);", "--text-body: var(--font-size-body);"]),
      /--text-body y --color-body/,
    );
  });

  it("una sombra y un color con el mismo nombre, y una letra y un peso", () => {
    assert.throws(
      () => revisarNombres(["--color-menu: var(--menu);", "--shadow-menu: var(--shadow-menu);"]),
      /--shadow-menu y --color-menu/,
    );
    assert.throws(
      () =>
        revisarNombres([
          "--font-medium: var(--a);",
          "--font-weight-medium: var(--font-weight-medium);",
        ]),
      /--font-medium y --font-weight-medium/,
    );
  });

  it("lo que solo se parece no choca: el alto de línea de text-body es parte de text-body", () => {
    assert.doesNotThrow(() =>
      revisarNombres([
        "--color-foreground: var(--foreground);",
        "--text-body: var(--font-size-body);",
        "--text-body--line-height: var(--leading-body);",
        "--font-sans: var(--font-family-sans);",
        "--font-weight-medium: var(--font-weight-medium);",
      ]),
    );
  });
});
