// Las esquinas del teléfono, escala por escala («El tema y los primeros
// componentes de la app», decisiones 2 y 7). La hoja del teléfono lleva las de
// fábrica; cuando el negocio elige otra escala, la app pone estas con Uniwind
// sin cerrarse. Van en píxeles y como número: React Native no acepta «12px».
import { readFile } from "node:fs/promises";
import { assert, describe, it } from "vitest";
import { escalasDeRadio, temas } from "../generado/nombres.ts";
import { nombreDeVariable } from "../generar.ts";
import { radiosMovil, variablesDeRadio } from "../publico.ts";
import { ids, PAQUETE, px, tokens } from "./apoyo.ts";

/** Lo que declara un bloque de variables.css, tal como está escrito. */
function declaradas(css: string, selector: string): Map<string, string> {
  const inicio = css.indexOf(`${selector} {`);
  if (inicio < 0) throw new Error(`variables.css: falta el bloque ${selector}`);
  const cuerpo = css.slice(css.indexOf("{", inicio) + 1, css.indexOf("}", inicio));
  const mapa = new Map<string, string>();
  for (const [, nombre, valor] of cuerpo.matchAll(/(--[a-z0-9-]+):\s*([^;]+);/g)) {
    if (nombre && valor) mapa.set(nombre, valor.trim());
  }
  return mapa;
}

/** Los radios que la web declara para un selector, en píxeles (1 rem = 16 px), siguiendo su alias
 * hasta la escala de :root, como lo haría el navegador. */
async function radiosDeLaWeb(selector: string): Promise<Map<string, number>> {
  const css = await readFile(new URL("generado/variables.css", PAQUETE), "utf8");
  const raiz = declaradas(css, ":root");
  const mapa = new Map<string, number>();
  for (const [nombre, escrito] of declaradas(css, selector)) {
    if (!/^--radius-(?!scale-)/.test(nombre)) continue;
    const alias = /^var\((--[a-z0-9-]+)\)$/.exec(escrito)?.[1];
    const valor = alias ? raiz.get(alias) : escrito;
    const medida = /^(-?[0-9.]+)(px|rem)$/.exec(valor ?? "");
    if (!medida) throw new Error(`variables.css: ${nombre} no llega a una medida`);
    mapa.set(nombre, Number(medida[1]) * (medida[2] === "rem" ? 16 : 1));
  }
  return mapa;
}

describe("EX-17: las esquinas del teléfono, escala por escala", () => {
  it("EX-17: hay una lista de esquinas por cada escala que el negocio puede elegir, y todas traen las mismas", () => {
    assert.deepEqual(Object.keys(radiosMovil), [...escalasDeRadio]);
    assert.isAtLeast(variablesDeRadio.length, 5);
    for (const escala of escalasDeRadio) {
      assert.deepEqual(Object.keys(radiosMovil[escala]), [...variablesDeRadio], escala);
    }
  });

  for (const escala of escalasDeRadio) {
    it(`EX-17: la escala ${escala} del teléfono tiene los mismos radios que la web`, async () => {
      // Contra la fuente, en cada modo: una esquina no cambia con el modo.
      for (const tema of temas) {
        const fuente = await tokens(tema, escala);
        const esperadas = ids(fuente, "radius.");
        assert.deepEqual([...variablesDeRadio].sort(), esperadas.map(nombreDeVariable).sort());
        for (const id of esperadas) {
          const variable = nombreDeVariable(id) as (typeof variablesDeRadio)[number];
          assert.strictEqual(radiosMovil[escala][variable], px(fuente, id), `${id}, ${tema}`);
        }
      }
      // Y contra lo que la web declara para esa escala.
      const enLaWeb = await radiosDeLaWeb(
        escala === escalasDeRadio[0] ? ":root" : `[data-radio="${escala}"]`,
      );
      assert.deepEqual(
        Object.entries(radiosMovil[escala]).sort(),
        [...enLaWeb].sort(),
        "variables.css",
      );
    });
  }

  it("EX-17: cada esquina es un número de píxeles, nunca un texto", () => {
    for (const escala of escalasDeRadio) {
      for (const [variable, valor] of Object.entries(radiosMovil[escala])) {
        assert.isTrue(
          typeof valor === "number" && Number.isFinite(valor) && valor >= 0,
          `${escala} ${variable}`,
        );
      }
    }
  });

  it("EX-17: las escalas no son todas iguales: elegir recto o redondo cambia algo", () => {
    const [deFabrica, ...otras] = escalasDeRadio;
    for (const escala of otras) {
      assert.notDeepEqual(radiosMovil[escala], radiosMovil[deFabrica], escala);
    }
  });
});
