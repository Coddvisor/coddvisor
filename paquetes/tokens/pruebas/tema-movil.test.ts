// El tema del teléfono sale de la misma fuente que el de la web («El tema y los
// primeros componentes de la app», decisión 2). Uniwind lo lee en
// generado/tema.movil.css, uno por producto: los modos con los nombres de
// Uniwind (light y dark), cada valor ya resuelto y una sola letra por familia.
// Aquí se compara con lo que la web calcula de variables.css y tema.web.css, y
// con la fuente.
import { assert, describe, it } from "vitest";
import { escalasDeRadio, productos, temas } from "../generado/nombres.ts";
import { generar, nombreDeVariable } from "../generar.ts";
import { hex, ids, tokens } from "./apoyo.ts";

/** El nombre del archivo del tema del teléfono de un producto: el de fábrica no lleva nombre. */
const archivoDe = (producto: string) =>
  producto === productos[0] ? "tema.movil.css" : `tema.movil.${producto}.css`;

/** Cómo llama Uniwind a cada modo. */
const MODO_DE_UNIWIND = new Map<string, string>([
  [temas[0], "light"],
  [temas[1], "dark"],
]);

const generado = generar();
async function leer(nombre: string): Promise<string> {
  const contenido = (await generado).get(nombre);
  if (contenido === undefined) assert.fail(`generar() no arma ${nombre}`);
  return contenido;
}

const sinComentarios = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");

/** Lo que hay entre la llave que abre el primer bloque con esta cabecera y la que lo cierra. */
function bloque(css: string, cabecera: string): string {
  const inicio = css.indexOf(`${cabecera} {`);
  if (inicio < 0) throw new Error(`falta el bloque «${cabecera}»`);
  const abre = css.indexOf("{", inicio);
  let hondura = 0;
  for (let i = abre; i < css.length; i++) {
    if (css[i] === "{") hondura++;
    if (css[i] === "}" && --hondura === 0) return css.slice(abre + 1, i);
  }
  throw new Error(`el bloque «${cabecera}» no cierra`);
}

/** El cuerpo de un bloque sin los bloques que lleva adentro. */
function sinAnidados(cuerpo: string): string {
  let salida = "";
  let hondura = 0;
  let desde = 0;
  for (let i = 0; i < cuerpo.length; i++) {
    if (cuerpo[i] === "{") {
      if (hondura === 0) {
        // Lo que va desde el último «;» o «}» hasta la llave es la cabecera del bloque anidado.
        const corte = Math.max(cuerpo.lastIndexOf(";", i), cuerpo.lastIndexOf("}", i)) + 1;
        salida += cuerpo.slice(desde, Math.max(corte, desde));
      }
      hondura++;
    } else if (cuerpo[i] === "}") {
      hondura--;
      if (hondura === 0) desde = i + 1;
    }
  }
  return salida + cuerpo.slice(desde);
}

/** Las variables que declara un trozo de hoja, con su valor. Ninguna dos veces. */
function declaradas(css: string): Map<string, string> {
  const mapa = new Map<string, string>();
  for (const [, nombre, valor] of css.matchAll(/(--[a-z0-9*-]+):\s*([^;]+);/g)) {
    if (!nombre || !valor) continue;
    assert.notOk(mapa.has(nombre), `${nombre} se declara dos veces en el mismo bloque`);
    mapa.set(nombre, valor.trim());
  }
  return mapa;
}

/** El valor con cada var() reemplazado por lo que vale, mirando las capas en orden: como el navegador
 * cuando el modo, la escala y el producto van en la raíz de la página. */
function resolver(valor: string, capas: readonly Map<string, string>[]): string {
  return valor.replace(/var\((--[a-z0-9-]+)\)/g, (_, nombre: string) => {
    const capa = capas.find((c) => c.has(nombre));
    if (!capa) throw new Error(`ningún bloque de la web declara ${nombre}`);
    return resolver(capa.get(nombre) ?? "", capas);
  });
}

/** React Native no acepta una lista de letras: queda la primera. */
const primeraLetra = (lista: string) => (lista.split(",")[0] ?? "").trim();

/** Lo que la web calcula para cada clase de Tailwind y para cada variable, con un modo, una escala y
 * un producto en la raíz de la página. */
async function loQueCalculaLaWeb(tema: string, escala: string, producto: string) {
  const variables = sinComentarios(await leer("variables.css"));
  const temaWeb = sinComentarios(await leer("tema.web.css"));
  const raiz = declaradas(bloque(variables, ":root"));
  const capas = [
    ...(producto === productos[0]
      ? []
      : [declaradas(bloque(variables, `[data-producto="${producto}"]`))]),
    ...(escala === escalasDeRadio[0]
      ? []
      : [declaradas(bloque(variables, `[data-radio="${escala}"]`))]),
    ...(tema === temas[0] ? [] : [declaradas(bloque(variables, `[data-tema="${tema}"]`))]),
    raiz,
  ];
  const valores = new Map<string, string>();
  const esLetra = new Set<string>();
  const anotar = (nombre: string, valor: string) => {
    if (/var\(--font-family-/.test(valor) || nombre.startsWith("--font-family-"))
      esLetra.add(nombre);
    valores.set(nombre, resolver(valor, capas));
  };
  // Las variables con su nombre de la web: las recetas leen algunas así, sin pasar por una clase.
  for (const nombre of raiz.keys()) anotar(nombre, `var(${nombre})`);
  // Las claves de Tailwind: los cortes y la letra de fábrica, y qué variable lee cada clase.
  for (const [clave, valor] of declaradas(bloque(temaWeb, "@theme"))) {
    if (clave !== "--*") anotar(clave, valor);
  }
  for (const [clave, valor] of declaradas(bloque(temaWeb, "@theme inline reference"))) {
    anotar(clave, valor);
  }
  return { valores, esLetra };
}

/** Lo que dice el tema del teléfono de un producto, bloque por bloque. */
async function temaDelTelefono(producto: string) {
  const css = sinComentarios(await leer(archivoDe(producto)));
  const capa = bloque(css, "@layer theme");
  const raiz = bloque(capa, ":root");
  const porModo = new Map(
    temas.map((tema) => [tema, declaradas(bloque(raiz, `@variant ${MODO_DE_UNIWIND.get(tema)}`))]),
  );
  return {
    css,
    fijas: new Map([...declaradas(bloque(capa, "@theme")), ...declaradas(sinAnidados(raiz))]),
    porModo,
    soloEnElNavegador: declaradas(bloque(raiz, "@variant web")),
  };
}

/** Un color #RGB o #RRGGBB como #RRGGBB, en mayúsculas. */
function largo(color: string): string {
  const corto = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(color);
  const hexa = corto
    ? `#${corto[1]}${corto[1]}${corto[2]}${corto[2]}${corto[3]}${corto[3]}`
    : color;
  return hexa.toUpperCase();
}

describe("EX-17: el tema del teléfono sale de la misma fuente que el de la web", () => {
  it("EX-17: hay un tema por producto, y el de fábrica no lleva nombre", async () => {
    const archivos = [...(await generado).keys()].filter((n) => n.startsWith("tema.movil."));
    assert.deepEqual(archivos.sort(), productos.map(archivoDe).sort());
    assert.include(archivos, "tema.movil.css");
  });

  it("EX-17: Uniwind tiene un nombre para cada modo de los tokens", () => {
    assert.deepEqual([...MODO_DE_UNIWIND.keys()], [...temas]);
  });

  for (const producto of productos) {
    describe(`el producto ${producto}`, () => {
      it("EX-18: cada variable que cambia con el modo existe en claro y en oscuro", async () => {
        const { porModo, fijas } = await temaDelTelefono(producto);
        const [claro, oscuro] = temas.map((tema) => porModo.get(tema) ?? new Map());
        if (!claro || !oscuro) assert.fail("faltan los modos");
        // Uniwind exige que los dos modos traigan las mismas variables.
        assert.deepEqual([...claro.keys()], [...oscuro.keys()]);
        assert.isAtLeast(claro.size, 60);
        // Y ninguna está, además, entre las que no cambian.
        assert.deepEqual(
          [...claro.keys()].filter((nombre) => fijas.has(nombre)),
          [],
        );
      });

      for (const tema of temas) {
        for (const escala of escalasDeRadio) {
          it(`EX-17: en ${tema} y con esquinas de la escala ${escala}, cada variable vale lo mismo que en la web`, async () => {
            const { valores: enLaWeb, esLetra } = await loQueCalculaLaWeb(tema, escala, producto);
            const telefono = await temaDelTelefono(producto);
            const enElTelefono = new Map([
              ...telefono.fijas,
              ...(telefono.porModo.get(tema) ?? []),
            ]);

            // El teléfono trae todo lo de la web, y solo suma --spacing.
            assert.deepEqual(
              [...enElTelefono.keys()].filter((nombre) => nombre !== "--spacing").sort(),
              [...enLaWeb.keys()].sort(),
            );
            let comparadas = 0;
            for (const [nombre, esperado] of enLaWeb) {
              // La hoja lleva las esquinas de fábrica; las de las otras escalas van en
              // radios.movil.ts, que la app pone sin cerrarse.
              if (escala !== escalasDeRadio[0] && nombre.startsWith("--radius-")) continue;
              assert.equal(
                enElTelefono.get(nombre),
                esLetra.has(nombre) ? primeraLetra(esperado) : esperado,
                nombre,
              );
              comparadas++;
            }
            assert.isAtLeast(comparadas, 400);
          });
        }

        it(`EX-17: en ${tema}, cada color opaco vale lo que dice la fuente`, async () => {
          const telefono = await temaDelTelefono(producto);
          const enElTelefono = new Map([...telefono.fijas, ...(telefono.porModo.get(tema) ?? [])]);
          const fuente = await tokens(tema, escalasDeRadio[0], producto);
          let revisados = 0;
          for (const id of ids(fuente, "color.")) {
            let esperado: string;
            try {
              esperado = hex(fuente, id);
            } catch {
              continue; // transparente: no tiene un solo hexadecimal
            }
            const clave = `--color-${id.slice("color.".length).replaceAll(".", "-")}`;
            assert.equal(largo(enElTelefono.get(clave) ?? ""), esperado, clave);
            assert.equal(largo(enElTelefono.get(nombreDeVariable(id)) ?? ""), esperado, id);
            revisados++;
          }
          assert.isAtLeast(revisados, 30);
        });
      }

      it("EX-17: ningún valor queda encadenado, y todo va en la capa del tema", async () => {
        const { css } = await temaDelTelefono(producto);
        assert.notInclude(css, "var(");
        assert.notInclude(css, "data-tema");
        assert.notInclude(css, "data-radio");
        // Fuera de la capa no queda nada: si quedara, taparía los colores de cada modo.
        const capa = bloque(css, "@layer theme");
        assert.equal(css.replace(capa, "").replace(/\s+/g, ""), "@layertheme{}");
      });

      it("EX-17: cada letra tiene un solo nombre en el teléfono, y la lista entera solo en el navegador", async () => {
        const telefono = await temaDelTelefono(producto);
        const { valores: enLaWeb, esLetra } = await loQueCalculaLaWeb(
          temas[0],
          escalasDeRadio[0],
          producto,
        );
        assert.isAtLeast(esLetra.size, 5);
        for (const nombre of esLetra) {
          const valor = telefono.fijas.get(nombre) ?? "";
          assert.notInclude(valor, ",", nombre);
          assert.match(valor, /^"[^"]+"$/, nombre);
        }
        // En el navegador, para el catálogo, la lista entera: sin el archivo de la letra cae a la
        // del sistema, como la web.
        assert.deepEqual(
          [...telefono.soloEnElNavegador].sort(),
          [...esLetra].map((nombre) => [nombre, enLaWeb.get(nombre)]).sort(),
        );
      });

      it("EX-17: el tema declara el paso de la escala, que Uniwind pide para sus utilidades", async () => {
        const telefono = await temaDelTelefono(producto);
        assert.equal(telefono.fijas.get("--spacing"), telefono.fijas.get("--space-1"));
        assert.match(telefono.fijas.get("--spacing") ?? "", /^[0-9.]+rem$/);
      });
    });
  }

  it("EX-17: de un producto a otro solo cambian las letras", async () => {
    const [deFabrica, ...otros] = productos;
    const base = await temaDelTelefono(deFabrica);
    for (const producto of otros) {
      const otro = await temaDelTelefono(producto);
      const distintas = [...base.fijas]
        .filter(([nombre, valor]) => otro.fijas.get(nombre) !== valor)
        .map(([nombre]) => nombre);
      assert.isNotEmpty(distintas, producto);
      for (const nombre of distintas) assert.match(nombre, /font/, `${producto}: ${nombre}`);
      for (const tema of temas) {
        assert.deepEqual(
          [...(otro.porModo.get(tema) ?? [])],
          [...(base.porModo.get(tema) ?? [])],
          `${producto}, ${tema}`,
        );
      }
    }
  });
});
