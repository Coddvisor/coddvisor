// Las clases que arma cada receta en cada variante, para congelarlas («El tema
// y los primeros componentes de la app», decisión 3). Antes de partir las
// recetas en capas se guarda lo que arma cada una; después, la prueba exige que
// la web siga armando lo mismo. Se compara el juego de clases y no su orden:
// sin fusión de clases, el orden no cambia lo que se ve.
import { createHash } from "node:crypto";

/** Las clases de una receta sin ranuras, o las de cada una de sus ranuras: ordenadas y sin repetir. */
export type ClasesDeUnaVariante = string | Readonly<Record<string, string>>;

/** Receta → variante («intent=principal ancho=completo») → sus clases. */
export type ClasesDeLasRecetas = Readonly<
  Record<string, Readonly<Record<string, ClasesDeUnaVariante>>>
>;

/** Lo que se guarda: cada juego de clases una sola vez, con su huella, y cada variante con la huella
 * del suyo. Así el archivo pesa poco, y un cambio toca solo los renglones de lo que cambió. */
export interface ClasesCongeladas {
  readonly clases: Readonly<Record<string, string>>;
  readonly recetas: Readonly<
    Record<string, Readonly<Record<string, string | Readonly<Record<string, string>>>>>
  >;
}

/** Una receta de tailwind-variants: se llama con sus variantes y dice cuáles tiene. */
interface Receta {
  (variantes?: Record<string, unknown>): string | Record<string, () => string>;
  readonly variants?: Record<string, Record<string, unknown>>;
  readonly defaultVariants?: Record<string, unknown>;
}

const esReceta = (algo: unknown): algo is Receta =>
  typeof algo === "function" && "variants" in algo && "defaultVariants" in algo;

/** Las clases de una cadena, ordenadas y sin repetir. */
export const juegoDeClases = (clases: string): string =>
  [...new Set(clases.split(/\s+/).filter(Boolean))].sort().join(" ");

/** La variante de fábrica: la receta sin ninguna opción. */
export const DE_FABRICA = "(de fábrica)";

/** Cada combinación de las variantes de una receta. Una variante sin valor de fábrica también se
 * prueba sin decirla: es su forma apagada. */
function combinaciones(receta: Receta): Record<string, string>[] {
  const variantes = receta.variants ?? {};
  const deFabrica = receta.defaultVariants ?? {};
  let lista: Record<string, string>[] = [{}];
  for (const nombre of Object.keys(variantes).sort()) {
    const valores = Object.keys(variantes[nombre] ?? {});
    const opciones = nombre in deFabrica ? valores : [undefined, ...valores];
    lista = lista.flatMap((hasta) =>
      opciones.map((valor) => (valor === undefined ? hasta : { ...hasta, [nombre]: valor })),
    );
  }
  return lista;
}

/** «true» y «false» son los valores de una variante de sí o no. */
const valorDe = (texto: string): string | boolean =>
  texto === "true" ? true : texto === "false" ? false : texto;

/** Las clases que arma hoy cada receta de un módulo, en cada combinación de sus variantes. */
export function clasesQueArman(modulo: Readonly<Record<string, unknown>>): ClasesDeLasRecetas {
  const todas: Record<string, Record<string, ClasesDeUnaVariante>> = {};
  for (const nombre of Object.keys(modulo).sort()) {
    const receta = modulo[nombre];
    if (!esReceta(receta)) continue;
    const deLaReceta: Record<string, ClasesDeUnaVariante> = {};
    for (const combinacion of combinaciones(receta)) {
      const variante =
        Object.entries(combinacion)
          .map(([clave, valor]) => `${clave}=${valor}`)
          .join(" ") || DE_FABRICA;
      const armado = receta(
        Object.fromEntries(Object.entries(combinacion).map(([c, v]) => [c, valorDe(v)])),
      );
      deLaReceta[variante] =
        typeof armado === "string"
          ? juegoDeClases(armado)
          : Object.fromEntries(
              Object.keys(armado)
                .sort()
                .map((ranura) => [ranura, juegoDeClases(armado[ranura]?.() ?? "")]),
            );
    }
    todas[nombre] = deLaReceta;
  }
  return todas;
}

const huellaDe = (clases: string): string =>
  createHash("sha256").update(clases).digest("hex").slice(0, 12);

/** La forma en que se guardan: cada juego de clases una vez, con su huella. */
export function congelar(todas: ClasesDeLasRecetas): ClasesCongeladas {
  const clases = new Map<string, string>();
  const guardar = (juego: string): string => {
    const huella = huellaDe(juego);
    const antes = clases.get(huella);
    if (antes !== undefined && antes !== juego)
      throw new Error(`Dos juegos de clases dan ${huella}`);
    clases.set(huella, juego);
    return huella;
  };
  const recetas = Object.fromEntries(
    Object.entries(todas).map(([receta, variantes]) => [
      receta,
      Object.fromEntries(
        Object.entries(variantes).map(([variante, suyas]) => [
          variante,
          typeof suyas === "string"
            ? guardar(suyas)
            : Object.fromEntries(Object.entries(suyas).map(([r, juego]) => [r, guardar(juego)])),
        ]),
      ),
    ]),
  );
  return {
    clases: Object.fromEntries([...clases].sort(([a], [b]) => (a < b ? -1 : 1))),
    recetas,
  };
}

/** Lo guardado, otra vez con cada juego de clases en su lugar. */
export function descongelar(guardado: ClasesCongeladas): ClasesDeLasRecetas {
  const juegoDe = (huella: string): string => {
    const juego = guardado.clases[huella];
    if (juego === undefined) throw new Error(`Lo congelado no trae las clases de ${huella}`);
    return juego;
  };
  return Object.fromEntries(
    Object.entries(guardado.recetas).map(([receta, variantes]) => [
      receta,
      Object.fromEntries(
        Object.entries(variantes).map(([variante, suyas]) => [
          variante,
          typeof suyas === "string"
            ? juegoDe(suyas)
            : Object.fromEntries(Object.entries(suyas).map(([r, huella]) => [r, juegoDe(huella)])),
        ]),
      ),
    ]),
  );
}

/** Lo que cambió entre lo congelado y lo que se arma hoy, renglón por renglón. Sin nada, no cambió. */
export function diferencias(congeladas: ClasesDeLasRecetas, deHoy: ClasesDeLasRecetas): string[] {
  const lista: string[] = [];
  const comparar = (donde: string, antes: string | undefined, hoy: string | undefined): void => {
    if (antes === hoy) return;
    if (antes === undefined) return void lista.push(`${donde}: es nueva`);
    if (hoy === undefined) return void lista.push(`${donde}: ya no existe`);
    const viejas = new Set(antes.split(" ").filter(Boolean));
    const nuevas = new Set(hoy.split(" ").filter(Boolean));
    const deMas = [...nuevas].filter((clase) => !viejas.has(clase));
    const deMenos = [...viejas].filter((clase) => !nuevas.has(clase));
    // El mismo juego en otro orden no es un cambio.
    if (deMas.length === 0 && deMenos.length === 0) return;
    lista.push(
      `${donde}:${deMas.length > 0 ? ` de más ${deMas.join(" ")}` : ""}${deMenos.length > 0 ? ` de menos ${deMenos.join(" ")}` : ""}`,
    );
  };
  for (const receta of [...new Set([...Object.keys(congeladas), ...Object.keys(deHoy)])].sort()) {
    const antes = congeladas[receta];
    const hoy = deHoy[receta];
    if (antes === undefined) {
      lista.push(`${receta}: es una receta nueva`);
      continue;
    }
    if (hoy === undefined) {
      lista.push(`${receta}: la receta ya no existe`);
      continue;
    }
    for (const variante of [...new Set([...Object.keys(antes), ...Object.keys(hoy)])].sort()) {
      const a = antes[variante];
      const h = hoy[variante];
      if (typeof a === "object" || typeof h === "object") {
        const ranurasDeAntes = typeof a === "object" ? a : {};
        const ranurasDeHoy = typeof h === "object" ? h : {};
        if (typeof a === "string" || typeof h === "string") {
          lista.push(`${receta}, ${variante}: cambió entre tener ranuras y no tenerlas`);
          continue;
        }
        const ranuras = new Set([...Object.keys(ranurasDeAntes), ...Object.keys(ranurasDeHoy)]);
        for (const ranura of [...ranuras].sort()) {
          comparar(
            `${receta}, ${variante}, ${ranura}`,
            ranurasDeAntes[ranura],
            ranurasDeHoy[ranura],
          );
        }
      } else {
        comparar(`${receta}, ${variante}`, a, h);
      }
    }
  }
  return lista;
}
