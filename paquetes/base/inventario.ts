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
// Asume: las marcas y las políticas de cada base las leen columnasMarcadas y
// politicasSembradas del catálogo real, y las bases se nombran por su proyecto
// de Supabase (BASES[...].proyecto).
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

/**
 * Las claves de empleo.politica que un plazo puede citar: las que tienen una
 * fila activa que ya rige. Solo la base de Talento tiene empleo.politica; en
 * otra base, ninguna.
 */
export async function politicasSembradas(consultar: Consultar): Promise<string[]> {
  const [tabla] = await consultar<{ existe: boolean }>(
    "select pg_catalog.to_regclass('empleo.politica') is not null as existe",
  );
  if (!tabla?.existe) return [];
  const filas = await consultar<{ clave: string }>(
    `select distinct clave from empleo.politica
      where estado = 'activo' and vigente_desde <= current_date
      order by clave`,
  );
  return filas.map((f) => f.clave);
}

/** Las claves que puede tener un plazo. */
const CLAVES_DEL_PLAZO: readonly string[] = ["politica", "desde", "regla"];

/**
 * Una política es un plazo si su clave dice días u horas, como las de
 * empleo.politica (talento.dias_perfil_sin_uso, talento.horas_…). La edad
 * mínima o el cupo de postulaciones no dicen cuánto se guarda algo.
 */
const POLITICA_DE_TIEMPO = /^[a-z][a-z_]*\.(?:dias|horas)_[a-z_]+$/;

/**
 * Lo que falta en la forma de un plazo: una política con desde cuándo corre, o
 * una regla escrita sola. Vacío si está bien. No mira si la política está
 * sembrada: eso depende de la base.
 */
export function faltaEnLaFormaDelPlazo(plazo: Plazo | undefined): string | null {
  const otra = Object.keys(plazo ?? {}).find((k) => !CLAVES_DEL_PLAZO.includes(k));
  if (otra !== undefined)
    return `su plazo tiene la clave «${otra}», y solo puede tener politica, desde o regla`;
  const politica = plazo?.politica?.trim() ?? "";
  const regla = plazo?.regla?.trim() ?? "";
  const desde = plazo?.desde?.trim() ?? "";
  if ((politica === "") === (regla === ""))
    return "su plazo dice una política («politica») o una regla escrita («regla»), una de las dos";
  if (regla !== "" && plazo?.desde !== undefined)
    return "su plazo es una regla escrita y dice «desde», que solo va con una política";
  if (politica !== "" && desde === "")
    return "su plazo cita una política y no dice desde cuándo corre («desde»)";
  if (politica !== "" && !POLITICA_DE_TIEMPO.test(politica))
    return `su plazo cita la política ${politica}, que no es un plazo: su clave no dice días ni horas (talento.dias_…, talento.horas_…)`;
  return null;
}

/** Si la política del plazo no está sembrada en `politicas`; `base` la nombra en la falta. */
function faltaLaPolitica(
  plazo: Plazo | undefined,
  politicas: readonly string[],
  base?: string,
): string | null {
  const politica = plazo?.politica?.trim() ?? "";
  if (politica === "" || politicas.includes(politica)) return null;
  const donde = base === undefined ? "empleo.politica" : `empleo.politica de ${base}`;
  return `su plazo cita la política ${politica}, que no está sembrada en ${donde}`;
}

/** Lo que falta en un plazo: su forma, y la política, sembrada en `politicas`. Vacío si está bien. */
export function faltaDelPlazo(
  plazo: Plazo | undefined,
  politicas: readonly string[],
): string | null {
  return faltaEnLaFormaDelPlazo(plazo) ?? faltaLaPolitica(plazo, politicas);
}

const CAMPOS = ["de_quien", "para", "al_olvidar"] as const;
const PROYECTOS: readonly string[] = NOMBRES_DE_BASES.map((b) => BASES[b].proyecto);

/**
 * Compara «tablas» con las columnas marcadas de cada base, en los dos
 * sentidos. `marcadas` va por proyecto; solo se comparan las bases que trae.
 * `politicas`, también por proyecto, son las claves sembradas que un plazo
 * puede citar: una columna cita una política sembrada en cada base donde vive.
 */
export function compararColumnas(
  tablas: readonly ColumnaDelInventario[],
  marcadas: Readonly<Record<string, readonly string[]>>,
  politicas: Readonly<Record<string, readonly string[]>>,
): string[] {
  const faltas: string[] = [];
  const vistas = new Set<string>();
  for (const f of tablas) {
    if (vistas.has(f.columna)) faltas.push(`${f.columna}: está más de una vez en el inventario`);
    vistas.add(f.columna);
    for (const campo of CAMPOS)
      if ((f[campo] ?? "").trim() === "") faltas.push(`${f.columna}: le falta ${campo}`);
    const forma = faltaEnLaFormaDelPlazo(f.plazo);
    if (forma) faltas.push(`${f.columna}: ${forma}`);
    const bases = f.bases ?? [];
    if (bases.length === 0) faltas.push(`${f.columna}: no nombra ninguna base`);
    for (const [i, b] of bases.entries()) {
      if (bases.indexOf(b) !== i) faltas.push(`${f.columna}: nombra la base ${b} más de una vez`);
      else if (!PROYECTOS.includes(b))
        faltas.push(`${f.columna}: nombra la base ${b}, que no está en paquetes/base/bases.ts`);
      else if (!forma && politicas[b] !== undefined) {
        const politica = faltaLaPolitica(f.plazo, politicas[b], b);
        if (politica) faltas.push(`${f.columna}: ${politica}`);
      }
    }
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
