// Las clases de cada receta no cambian («El tema y los primeros componentes de
// la app», decisiones 3 y 14). pruebas/clases-congeladas.json guarda lo que
// armaba cada receta, en cada combinación de sus variantes, antes de partirlas
// en capas. Talento y la web del sistema se ven con esas clases: si una
// entra, sale o cambia sin querer, esta prueba lo dice.
//
// Si una receta cambia a propósito, se vuelve a congelar con «pnpm --filter
// @coddvisor/ui-recetas congelar», y el archivo cambiado va en la solicitud.
import { readFileSync } from "node:fs";
import { assert, describe, it } from "vitest";
import * as recetas from "../publico.ts";
import {
  type ClasesCongeladas,
  type ClasesDeLasRecetas,
  clasesQueArman,
  congelar,
  DE_FABRICA,
  descongelar,
  diferencias,
} from "./clases-de-las-recetas.ts";

const guardado = JSON.parse(
  readFileSync(new URL("./clases-congeladas.json", import.meta.url), "utf8"),
) as ClasesCongeladas;
const congeladas = descongelar(guardado);
const deHoy = clasesQueArman(recetas);

/** Una copia de lo de hoy con una receta cambiada, para los casos de control. */
const con = (receta: string, cambio: (variantes: Record<string, unknown>) => void) => {
  const copia = structuredClone(deHoy) as Record<string, Record<string, unknown>>;
  const suyas = copia[receta];
  if (suyas === undefined) assert.fail(`no existe la receta ${receta}`);
  cambio(suyas);
  return copia as ClasesDeLasRecetas;
};

describe("EX-17: las clases de cada receta no cambian", () => {
  it("EX-17: cada receta arma hoy, en cada variante, las mismas clases que se congelaron", () => {
    assert.deepStrictEqual(diferencias(congeladas, deHoy), []);
  });

  it("EX-17: lo congelado cubre todas las recetas del catálogo, en todas sus variantes", () => {
    assert.isAtLeast(Object.keys(deHoy).length, 55);
    assert.deepStrictEqual(Object.keys(congeladas).sort(), Object.keys(deHoy).sort());
    const variantes = Object.values(deHoy).reduce((n, v) => n + Object.keys(v).length, 0);
    assert.isAtLeast(variantes, 300);
    // El botón, en sus cuatro intenciones y sus dos anchos.
    assert.lengthOf(Object.keys(deHoy.boton ?? {}), 8);
    // Una variante que solo se enciende también se congela apagada.
    assert.property(deHoy.parrafo, "tono=normal");
    assert.property(deHoy.parrafo, "conIcono=true tono=normal");
  });

  it("EX-17: el archivo guardado es lo que sale de congelar, sin juegos de clases de sobra", () => {
    assert.deepStrictEqual(guardado, congelar(congeladas));
  });

  it("EX-17: una clase de más frena, y dice en qué receta y en qué variante", () => {
    const conUnaDeMas = con("boton", (variantes) => {
      variantes["ancho=completo intent=principal"] =
        `${variantes["ancho=completo intent=principal"]} p-9`;
    });
    assert.deepStrictEqual(diferencias(congeladas, conUnaDeMas), [
      "boton, ancho=completo intent=principal: de más p-9",
    ]);
  });

  it("EX-17: una clase de menos, o cambiada, también frena", () => {
    const conUnaDeMenos = con("tarjeta", (variantes) => {
      variantes[DE_FABRICA] = String(variantes[DE_FABRICA]).replace("bg-card", "bg-muted");
    });
    assert.deepStrictEqual(diferencias(congeladas, conUnaDeMenos), [
      `tarjeta, ${DE_FABRICA}: de más bg-muted de menos bg-card`,
    ]);
  });

  it("EX-17: una ranura que cambia, una variante que desaparece y una receta nueva o quitada frenan", () => {
    const ranura = con("campo", (variantes) => {
      const deFabrica = variantes[DE_FABRICA] as Record<string, string>;
      deFabrica.etiqueta = `${deFabrica.etiqueta} uppercase`;
    });
    assert.deepStrictEqual(diferencias(congeladas, ranura), [
      `campo, ${DE_FABRICA}, etiqueta: de más uppercase`,
    ]);
    const sinVariante = con("pila", (variantes) => {
      delete variantes["espacio=chico"];
    });
    assert.deepStrictEqual(diferencias(congeladas, sinVariante), [
      "pila, espacio=chico: ya no existe",
    ]);
    const { tarjeta: _, ...sinTarjeta } = deHoy;
    assert.deepStrictEqual(diferencias(congeladas, sinTarjeta), [
      "tarjeta: la receta ya no existe",
    ]);
    assert.deepStrictEqual(diferencias(congeladas, { ...deHoy, nueva: { [DE_FABRICA]: "p-4" } }), [
      "nueva: es una receta nueva",
    ]);
  });

  it("EX-17: el orden de las clases no cuenta, porque no cambia lo que se ve", () => {
    const alReves = con("tarjeta", (variantes) => {
      variantes[DE_FABRICA] = String(variantes[DE_FABRICA]).split(" ").reverse().join(" ");
    });
    // clasesQueArman ordena lo que arma una receta; aquí se desordena después, para ver que comparar
    // mira el juego de clases y no la cadena.
    assert.deepStrictEqual(diferencias(congeladas, alReves), []);
  });
});
