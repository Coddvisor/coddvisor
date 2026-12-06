// El candado de las migraciones (BD-15, RNF-PRO-05): una migración aceptada no
// se edita ni se borra, y las migraciones solo agregan. Guarda la huella de cada
// archivo en migraciones.candado.json. Portado de sistema/base-de-datos/verificador,
// con una diferencia: además se compara con el candado de main, para que nadie
// edite una migración ya unida y vuelva a sellarla en la misma solicitud.
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import type { Migracion } from "./aplicar.ts";

export const ARCHIVO_CANDADO = fileURLToPath(
  new URL("./migraciones.candado.json", import.meta.url),
);
export const ARCHIVO_CORRECCIONES = fileURLToPath(
  new URL("./migraciones.correcciones.json", import.meta.url),
);

/** Nombre de archivo → huella sha256 de su contenido. */
export type Candado = Readonly<Record<string, string>>;

/** La única excepción de BD-15: una migración unida que nunca llegó a una base real y no se puede aplicar. */
export interface Correccion {
  readonly archivo: string;
  readonly antes: string;
  readonly despues: string;
  readonly fecha: string;
  readonly motivo: string;
  readonly aprobo: string;
}

export function huella(contenido: string): string {
  return createHash("sha256").update(contenido).digest("hex");
}

// Una línea por migración, en orden de punto de código: la migración nueva
// queda siempre al final, y dos solicitudes que sellan una cada una chocan.
const porPuntoDeCodigo = ([a]: [string, string], [b]: [string, string]) =>
  a < b ? -1 : a > b ? 1 : 0;

export function textoDelCandado(candado: Candado): string {
  return `${JSON.stringify(Object.fromEntries(Object.entries(candado).sort(porPuntoDeCodigo)), null, 2)}\n`;
}

/** El candado con las migraciones nuevas selladas. Nunca cambia la huella de una ya sellada. */
export function sellar(
  migraciones: readonly Migracion[],
  candado: Candado,
): { candado: Candado; cambiadas: string[] } {
  const nuevo: Record<string, string> = { ...candado };
  const cambiadas: string[] = [];
  for (const m of migraciones) {
    const h = huella(m.sql);
    const sellada = candado[m.nombre];
    if (sellada === undefined) nuevo[m.nombre] = h;
    else if (sellada !== h) cambiadas.push(m.nombre);
  }
  return { candado: nuevo, cambiadas };
}

// Sentencias que quitan o cambian algo que ya existe. Solo valen en una
// migración que lo declara con «-- contraer: motivo».
const DESTRUCTIVAS: readonly [RegExp, string][] = [
  [
    /\bdrop\s+(table|schema|column|function|procedure|index|type|domain|policy|trigger|view|materialized\s+view|constraint|role|owned)\b/i,
    "DROP",
  ],
  [/\balter\s+table\b[^;]*\bdrop\b/i, "ALTER TABLE ... DROP"],
  [/\balter\s+table\b[^;]*\brename\b/i, "ALTER TABLE ... RENAME"],
  [
    /\balter\s+table\b[^;]*\balter\s+(column\s+)?\w+\s+(set\s+data\s+)?type\b/i,
    "un cambio de tipo de una columna",
  ],
  [/(^|;)\s*truncate\b/im, "TRUNCATE"],
  [/(^|;)\s*delete\s+from\s+(?!(only\s+)?"?pg_temp"?\s*\.)/im, "DELETE"],
  [
    /\bdisable\s+(row\s+level\s+security|trigger)\b/i,
    "DISABLE de la seguridad por fila o de un disparador",
  ],
  [/\bno\s+force\s+row\s+level\s+security\b/i, "NO FORCE ROW LEVEL SECURITY"],
  [
    /\bupdate\s+(only\s+)?("?nucleo"?\s*\.\s*)?"?tabla_registrada"?\b/i,
    "UPDATE de nucleo.tabla_registrada",
  ],
  [
    /\bsession_replication_role\b/i,
    "un cambio de session_replication_role, que apaga los disparadores",
  ],
];
const CONTRAER = /^--\s*contraer:\s*\S+/m;
const REEMPLAZO = /\bcreate\s+or\s+replace\b/i;
const MARCA_DE_REEMPLAZO = /^--\s*reemplaza:\s*\S+/m;

const sinComentarios = (sql: string) =>
  sql.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/--[^\n]*/g, " ");

export interface Revision {
  readonly migraciones: readonly Migracion[];
  readonly candado: Candado;
  /** El texto del archivo tal como está, para exigir que lo haya escrito «pnpm candado». */
  readonly textoDelArchivo: string;
  /** El candado de main: lo ya unido. */
  readonly candadoDeMain: Candado;
  readonly correcciones: readonly Correccion[];
}

/** Cada falta en una línea. Vacío si las migraciones cumplen BD-15. */
export function revisarCandado(r: Revision): string[] {
  const faltas: string[] = [];
  if (r.textoDelArchivo !== textoDelCandado(r.candado)) {
    faltas.push(
      "migraciones.candado.json: no está escrito como lo escribe «pnpm candado»; córralo y suba el archivo",
    );
  }

  for (const m of r.migraciones) {
    const sql = sinComentarios(m.sql);
    if (!CONTRAER.test(m.sql)) {
      for (const [patron, nombre] of DESTRUCTIVAS) {
        if (patron.test(sql)) {
          faltas.push(
            `${m.nombre}: contiene ${nombre}. Las migraciones solo agregan; para quitar algo, el archivo lleva «-- contraer: motivo»`,
          );
        }
      }
    }
    if (REEMPLAZO.test(sql) && !MARCA_DE_REEMPLAZO.test(m.sql)) {
      faltas.push(
        `${m.nombre}: contiene CREATE OR REPLACE sin una línea «-- reemplaza: qué y por qué»`,
      );
    }
    const sellada = r.candado[m.nombre];
    if (sellada === undefined) faltas.push(`${m.nombre}: no está sellada; corra «pnpm candado»`);
    else if (sellada !== huella(m.sql))
      faltas.push(`${m.nombre}: cambió después de sellarse; se corrige con una migración nueva`);
  }

  const presentes = new Set(r.migraciones.map((m) => m.nombre));
  for (const nombre of Object.keys(r.candado)) {
    if (!presentes.has(nombre))
      faltas.push(
        `${nombre}: está en el candado y el archivo ya no existe; una migración aceptada no se borra`,
      );
  }

  // Lo unido en main no cambia, salvo una corrección anotada con su huella de antes y de después.
  for (const [nombre, deMain] of Object.entries(r.candadoDeMain)) {
    const ahora = r.candado[nombre];
    if (ahora === deMain) continue;
    const anotada = r.correcciones.some(
      (c) => c.archivo === nombre && c.antes === deMain && c.despues === ahora,
    );
    if (!anotada) {
      faltas.push(
        `${nombre}: ya estaba sellada en main con otra huella. Una migración unida no se edita; la única excepción va en migraciones.correcciones.json`,
      );
    }
  }

  // Una migración nueva va después de todas las ya unidas.
  const ultimaDeMain = Object.keys(r.candadoDeMain).sort().at(-1);
  for (const m of r.migraciones) {
    if (
      r.candadoDeMain[m.nombre] === undefined &&
      ultimaDeMain !== undefined &&
      m.nombre < ultimaDeMain
    ) {
      faltas.push(
        `${m.nombre}: es nueva y su fecha es anterior a ${ultimaDeMain}; las migraciones nuevas van al final`,
      );
    }
  }
  return faltas;
}

export async function leerJson<T>(archivo: string, siNoExiste: T): Promise<T> {
  try {
    return JSON.parse(await readFile(archivo, "utf8")) as T;
  } catch (e) {
    if ((e as { code?: unknown }).code === "ENOENT") return siNoExiste;
    throw e;
  }
}
