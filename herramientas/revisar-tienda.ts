// Lo que la versión de una app para las tiendas no puede llevar («La app
// arranca», decisión 11): la pantalla de muestra, los países que viven solo en
// las pruebas (hoy, Chile) y los textos de Talento. La tarea «revisar-tienda»
// de la app arma su JavaScript y le pasa aquí; el trabajo «App en Android» de
// GitHub la llama.
//
// Promete: las marcas salen de los datos del repositorio, no de una lista a
// mano, para que no se queden viejas: los países de pruebas son los formatos de
// paquetes/textos/pruebas/formatos/ que no están en lo generado del producto, y
// su zona, la de su corrida en herramientas/corridas-de-flujos.json; Talento son
// las claves de su catálogo, que el JavaScript armado guarda tal cual (sus
// frases pueden salir con las tildes escritas de otra forma). La muestra la
// marca la app que la tiene. Una revisión sin marcas es un error: no revisaría
// nada. Con «control», revisa al revés: que la versión de pruebas sí lleve una
// marca de cada cosa, para saber que la búsqueda encuentra lo que busca.
// Asume: se lee el JavaScript sin bytecode (expo export --no-bytecode).

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("../", import.meta.url));
const leerJson = (ruta: string): unknown => JSON.parse(readFileSync(join(raiz, ruta), "utf8"));

/** Una cosa que no va en la tienda, y los textos que delatan que está. */
export interface LoQueNoVa {
  readonly que: string;
  readonly marcas: readonly string[];
}

/** Cuántas marcas de cada cosa nombra una falta: con tres se sabe qué buscar. */
const MARCAS_POR_FALTA = 3;

function exigirMarcas(prohibido: readonly LoQueNoVa[]): void {
  for (const { que, marcas } of prohibido) {
    if (marcas.length === 0 || marcas.some((m) => m.trim() === "")) {
      throw new Error(`La revisión de la tienda no tiene marcas de ${que}: no revisaría nada.`);
    }
  }
}

/** Los países que solo viven en las pruebas, con su zona y el comienzo de su formato. */
function paisesDePruebas(): string[] {
  const carpeta = "paquetes/textos/pruebas/formatos";
  const delProducto = Object.keys(
    (leerJson("paquetes/textos/generado/formatos.json") as { paises: Record<string, unknown> })
      .paises,
  );
  const corridas = leerJson("herramientas/corridas-de-flujos.json") as {
    pais: string;
    zona: string;
  }[];
  return readdirSync(join(raiz, carpeta))
    .filter((archivo) => archivo.endsWith(".json"))
    .flatMap((archivo) => {
      const pais = archivo.replace(/\.json$/, "").toUpperCase();
      if (delProducto.includes(pais)) return [];
      const zonas = corridas.filter((c) => c.pais === pais).map((c) => c.zona);
      // El comienzo del comentario de su formato, hasta la primera letra que no
      // es ASCII: el JavaScript armado puede escribir las demás de otra forma.
      const { comentario } = leerJson(`${carpeta}/${archivo}`) as { comentario?: string };
      const comienzo = /^[\x20-\x7e]{20,}/.exec(comentario ?? "")?.[0];
      return comienzo === undefined ? zonas : [...zonas, comienzo];
    });
}

/** Lo que no va en la tienda: la muestra de la app, los países de pruebas y Talento. */
export function loQueNoVaEnLaTienda({
  muestra,
}: {
  readonly muestra: readonly string[];
}): LoQueNoVa[] {
  // Los de toda la web y los que bajan con las pantallas de la cuenta y del negocio (RF-TAL-27).
  const talento = ["talento", "talento-cuenta", "talento-negocio"].flatMap((espacio) =>
    Object.keys(
      leerJson(`paquetes/textos/catalogo/es-PE/${espacio}.json`) as Record<string, string>,
    ),
  );
  const prohibido = [
    { que: "la pantalla de muestra", marcas: muestra },
    { que: "un país de pruebas", marcas: paisesDePruebas() },
    { que: "los textos de Talento", marcas: talento },
  ];
  exigirMarcas(prohibido);
  return prohibido;
}

/**
 * Las faltas de una versión: una por cada cosa que lleva y no debería. Con
 * «control», al revés: una por cada cosa de la que no lleva ninguna marca.
 */
export function faltasDeLaTienda(
  codigo: string,
  prohibido: readonly LoQueNoVa[],
  { control = false }: { readonly control?: boolean } = {},
): string[] {
  exigirMarcas(prohibido);
  return prohibido.flatMap(({ que, marcas }) => {
    const halladas = marcas.filter((marca) => codigo.includes(marca));
    if (control) {
      return halladas.length > 0
        ? []
        : [
            `La versión de pruebas no lleva ninguna marca de ${que}: la revisión de la de las tiendas no vale.`,
          ];
    }
    if (halladas.length === 0) return [];
    const nombradas = halladas
      .slice(0, MARCAS_POR_FALTA)
      .map((m) => `«${m}»`)
      .join(", ");
    return [`La versión para las tiendas lleva ${que}: ${nombradas}.`];
  });
}
