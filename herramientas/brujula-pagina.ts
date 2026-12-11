// Arma los datos de la página de la brújula (arquitectura/brujula/) para
// publicarla como artefacto. La brújula cambia a medida que el equipo decide;
// la página se vuelve a armar con un comando y nunca se edita a mano
// (arquitectura/brujula/LEEME.md, «Cómo se actualiza la página»).
//
// Contrato (lo que promete y lo que asume):
//   - Promete: una sección por archivo «NN-nombre.md», en orden, sin la línea
//     de navegación de arriba ni la de abajo, con sus enlaces vueltos de la
//     página (#sN para otra sección, la dirección del repositorio para otro
//     archivo) y la cuenta de cada sello. Y la lista de cambios, del más nuevo
//     al más viejo.
//   - Asume: recibe lo leído de la carpeta, la dirección del repositorio en
//     GitHub y lo que imprime git log con el formato de FORMATO_DEL_LOG.
//
// Código puro: no lee archivos. brujula-pagina.mjs los lee y escribe.

import { posix } from "node:path";

/** Los sellos de la sección 0 de la brújula, en el orden en que se muestran. */
export const SELLOS = ["DECIDIDO", "APROBADO", "PROPUESTA", "HIPÓTESIS", "ABIERTO"] as const;
export type Sello = (typeof SELLOS)[number];

export interface Archivo {
  readonly nombre: string;
  readonly texto: string;
}

export interface Seccion {
  /** El ancla de la página: «s» y el número de la sección. */
  readonly id: string;
  readonly numero: number;
  readonly titulo: string;
  readonly archivo: string;
  readonly md: string;
  readonly sellos: Readonly<Record<Sello, number>>;
}

export interface Cambio {
  /** AAAA-MM-DD. */
  readonly fecha: string;
  readonly resumen: string;
}

/** Lo que se le pide a git log: la fecha corta, un tabulador y el asunto. */
export const FORMATO_DEL_LOG = "--format=%ad%x09%s";

const DE_SECCION = /^(\d{2})-[a-z0-9-]+\.md$/;

/** El ancla que GitHub le pone a un encabezado. */
export function anclaDe(encabezado: string): string {
  return encabezado
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}_\- ]/gu, "")
    .replaceAll(" ", "-");
}

/** Cuántas veces aparece cada sello: «[DECIDIDO 11-dic]», «[ABIERTO: …]». */
export function contarSellos(md: string): Record<Sello, number> {
  const cuenta = Object.fromEntries(SELLOS.map((s) => [s, 0])) as Record<Sello, number>;
  for (const [, sello] of md.matchAll(/\[(DECIDIDO|APROBADO|PROPUESTA|HIPÓTESIS|ABIERTO)\b/g)) {
    cuenta[sello as Sello] += 1;
  }
  return cuenta;
}

/** Quita el título de arriba y la línea de «Anterior | Índice | Siguiente». */
function sinNavegacion(texto: string): string {
  const desde = texto.search(/^## \d+\. /m);
  const cuerpo = desde === -1 ? texto : texto.slice(desde);
  return cuerpo.replace(/\n---\n\n(?:Anterior:|\[Índice\]).*\s*$/s, "").trimEnd();
}

export function armarSecciones(archivos: readonly Archivo[], repositorio: string): Seccion[] {
  const deSeccion = archivos
    .filter((a) => DE_SECCION.test(a.nombre))
    .toSorted((a, b) => a.nombre.localeCompare(b.nombre));

  const idDeArchivo = new Map(deSeccion.map((a) => [a.nombre, `s${Number(a.nombre.slice(0, 2))}`]));
  const idDeAncla = new Map<string, string>();
  for (const a of deSeccion) {
    for (const [, encabezado = ""] of a.texto.matchAll(/^#{2,6} (.*)$/gm)) {
      const ancla = anclaDe(encabezado);
      if (!idDeAncla.has(ancla)) idDeAncla.set(ancla, idDeArchivo.get(a.nombre) as string);
    }
  }

  const volverEnlace = (texto: string, destino: string): string => {
    if (/^[a-z]+:/.test(destino)) return `[${texto}](${destino})`;
    const [ruta = "", ancla = ""] = destino.split("#");
    if (ruta === "LEEME.md") return `[${texto}](#indice)`;
    if (ruta === "" || idDeArchivo.has(ruta)) {
      const id = idDeAncla.get(ancla) ?? idDeArchivo.get(ruta) ?? "indice";
      return `[${texto}](#${id})`;
    }
    const enRepo = posix.normalize(posix.join("arquitectura/brujula", ruta));
    return `[${texto}](${repositorio}/blob/main/${enRepo}${ancla ? `#${ancla}` : ""})`;
  };

  return deSeccion.map((a) => {
    const md = sinNavegacion(a.texto).replace(/\[([^\]]*)\]\(([^)\s]+)\)/g, (_, t, d) =>
      volverEnlace(t, d),
    );
    const titulo = md.match(/^## \d+\. (.*)$/m)?.[1] ?? a.nombre;
    return {
      id: idDeArchivo.get(a.nombre) as string,
      numero: Number(a.nombre.slice(0, 2)),
      titulo,
      archivo: a.nombre,
      md,
      sellos: contarSellos(md),
    };
  });
}

/** Lee lo que imprime git log con FORMATO_DEL_LOG. */
export function leerCambios(log: string): Cambio[] {
  return log
    .split("\n")
    .map((linea) => linea.match(/^(\d{4}-\d{2}-\d{2})\t(.+)$/))
    .filter((m): m is RegExpMatchArray => m !== null)
    .map(([, fecha, resumen]) => ({ fecha: fecha as string, resumen: resumen as string }));
}
