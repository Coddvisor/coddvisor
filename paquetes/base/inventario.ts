// El inventario de datos personales, del lado de la base (RNF-PRI-06; plan de
// R21, filas 13 y 14). El inventario vive en
// arquitectura/consultas/datos-personales.json; aquí se leen sus «tablas» y se
// comparan con las columnas marcadas [personal] o [sensible] de cada base
// migrada. Los «lugares» fuera de la base los revisa
// herramientas/inventario-de-datos-personales.ts.
//
// Promete: compararColumnas devuelve una falta por cada diferencia, en una
// línea que nombra la columna y, si la falta es de una base, esa base; vacío
// si el inventario dice lo mismo que las bases, ni de menos ni de más.
// Asume: las marcas de cada base las lee columnasMarcadas del catálogo real, y
// las bases se nombran por su proyecto de Supabase (BASES[...].proyecto).
import { readFile } from "node:fs/promises";
import { BASES, NOMBRES_DE_BASES } from "./bases.ts";

/** Cuánto tiempo se guarda: una clave de empleo.politica, o una regla escrita. Una de las dos. */
export interface Plazo {
  readonly politica?: string;
  readonly regla?: string;
  /** Con una política: desde cuándo corre. */
  readonly desde?: string;
}

/** Una fila de «tablas»: una columna con un dato personal. */
export interface ColumnaDelInventario {
  /** esquema.tabla.columna */
  readonly columna: string;
  /** Los proyectos de Supabase donde existe (BASES[...].proyecto). */
  readonly bases: readonly string[];
  readonly de_quien: string;
  readonly para: string;
  readonly plazo: Plazo;
  readonly al_olvidar: string;
}

/** El inventario entero. Los lugares los tipa quien los revisa. */
export interface Inventario {
  readonly tablas: readonly ColumnaDelInventario[];
  readonly lugares: readonly unknown[];
}

/** Hace una consulta y devuelve sus filas. */
export type Consultar = <T>(sql: string) => Promise<T[]>;

/** Dónde vive el inventario. */
export const RUTA_DEL_INVENTARIO = new URL(
  "../../arquitectura/consultas/datos-personales.json",
  import.meta.url,
);

/** Lee el inventario del repositorio. */
export async function leerInventario(): Promise<Inventario> {
  return JSON.parse(await readFile(RUTA_DEL_INVENTARIO, "utf8")) as Inventario;
}

/** La marca de un dato personal, al principio del comentario de la columna (BD-13). */
const MARCA = "^\\[(personal|sensible)\\]";

/** Las columnas marcadas [personal] o [sensible] de una base, como esquema.tabla.columna. */
export async function columnasMarcadas(consultar: Consultar): Promise<string[]> {
  const filas = await consultar<{ columna: string }>(
    `select n.nspname || '.' || c.relname || '.' || a.attname as columna
       from pg_catalog.pg_attribute a
       join pg_catalog.pg_class c on c.oid = a.attrelid
       join pg_catalog.pg_namespace n on n.oid = c.relnamespace
      where a.attnum > 0 and not a.attisdropped and c.relkind in ('r', 'p')
        and pg_catalog.col_description(c.oid, a.attnum) ~ '${MARCA}'
      order by 1`,
  );
  return filas.map((f) => f.columna);
}

/** Las claves sembradas en empleo.politica, que un plazo puede citar. Solo existen en la base de Talento. */
export async function politicasSembradas(consultar: Consultar): Promise<string[]> {
  const filas = await consultar<{ clave: string }>(
    "select distinct clave from empleo.politica where estado = 'activo' order by clave",
  );
  return filas.map((f) => f.clave);
}

/** Lo que falta en un plazo: una de las dos formas, y la política, sembrada. Vacío si está bien. */
export function faltaDelPlazo(
  plazo: Plazo | undefined,
  politicas: readonly string[],
): string | null {
  const politica = plazo?.politica?.trim() ?? "";
  const regla = plazo?.regla?.trim() ?? "";
  if ((politica === "") === (regla === ""))
    return "su plazo dice una política («politica») o una regla escrita («regla»), una de las dos";
  if (politica !== "" && !politicas.includes(politica))
    return `su plazo cita la política ${politica}, que no está sembrada en empleo.politica`;
  return null;
}

const CAMPOS = ["de_quien", "para", "al_olvidar"] as const;
const PROYECTOS: readonly string[] = NOMBRES_DE_BASES.map((b) => BASES[b].proyecto);

/**
 * Compara «tablas» con las columnas marcadas de cada base, en los dos
 * sentidos. `marcadas` va por proyecto; solo se comparan las bases que trae.
 * `politicas` son las claves sembradas que un plazo puede citar.
 */
export function compararColumnas(
  tablas: readonly ColumnaDelInventario[],
  marcadas: Readonly<Record<string, readonly string[]>>,
  politicas: readonly string[],
): string[] {
  const faltas: string[] = [];
  const vistas = new Set<string>();
  for (const f of tablas) {
    if (vistas.has(f.columna)) faltas.push(`${f.columna}: está más de una vez en el inventario`);
    vistas.add(f.columna);
    for (const campo of CAMPOS)
      if ((f[campo] ?? "").trim() === "") faltas.push(`${f.columna}: le falta ${campo}`);
    const plazo = faltaDelPlazo(f.plazo, politicas);
    if (plazo) faltas.push(`${f.columna}: ${plazo}`);
    for (const b of f.bases ?? [])
      if (!PROYECTOS.includes(b))
        faltas.push(`${f.columna}: nombra la base ${b}, que no está en paquetes/base/bases.ts`);
  }
  for (const [base, columnas] of Object.entries(marcadas)) {
    const nombradas = new Set(
      tablas.filter((f) => (f.bases ?? []).includes(base)).map((f) => f.columna),
    );
    for (const c of columnas)
      if (!nombradas.has(c))
        faltas.push(
          `${c}, en ${base}: está marcada como dato personal y el inventario no la nombra con esa base`,
        );
    for (const c of nombradas)
      if (!columnas.includes(c))
        faltas.push(
          `${c}, en ${base}: el inventario la nombra y en esa base no existe o no está marcada como dato personal`,
        );
  }
  return faltas;
}
