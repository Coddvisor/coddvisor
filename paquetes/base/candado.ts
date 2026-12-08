// El candado de las migraciones (BD-15, RNF-PRO-05): una migración aceptada no
// se edita ni se borra, y las migraciones solo agregan. Guarda la huella de cada
// archivo en migraciones.candado.json. Portado de sistema/base-de-datos/verificador,
// con una diferencia: además se compara con el candado de main, para que nadie
// edite una migración ya unida y vuelva a sellarla en la misma solicitud.
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import type { Migracion } from "./aplicar.ts";
import { leerSql, todoElCodigo } from "./sql.ts";
import { ESQUEMAS_DE_PROVEEDOR } from "./verificador.ts";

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

// Lo que quita, cambia o apaga algo que ya existe. Se busca en el código sin
// comentarios ni textos, y también dentro de cada cuerpo $…$ (un bloque DO o
// una función). Solo vale en una migración que lo declara con «-- contraer: motivo».
const DESTRUCTIVAS: readonly [RegExp, string][] = [
  [/\bdrop\s+\w/i, "DROP"],
  [/\balter\s+[^;]*\brename\b/i, "ALTER ... RENAME"],
  [
    /\balter\s+table\b[^;]*\balter\s+(column\s+)?\w+\s+(set\s+data\s+)?type\b/i,
    "un cambio de tipo de una columna",
  ],
  [/\btruncate\s+(?!on\b)\w/i, "TRUNCATE"],
  [/\bdelete\s+from\s+(?!(only\s+)?pg_temp\s*\.)/i, "DELETE"],
  [
    /\bdisable\s+(row\s+level\s+security|trigger|rule)\b/i,
    "DISABLE de la seguridad por fila, un disparador o una regla",
  ],
  [
    /\benable\s+(replica\s+)?(trigger|rule)\b/i,
    "ENABLE sin ALWAYS, que deja apagar un disparador con session_replication_role",
  ],
  [/\bno\s+force\s+row\s+level\s+security\b/i, "NO FORCE ROW LEVEL SECURITY"],
  [/\b(create|alter)\s+policy\b/i, "una política fuera de nucleo.preparar_tabla"],
  [
    /\bupdate\s+(only\s+)?(nucleo\s*\.\s*)?tabla_registrada\b/i,
    "UPDATE de nucleo.tabla_registrada",
  ],
  [
    /\bsession_replication_role\b/i,
    "un cambio de session_replication_role, que apaga los disparadores",
  ],
];
const CONTRAER = /^\s*--\s*contraer:\s*\S+/;

/**
 * La migración que trae, tal cual, el SQL de cada esquema de proveedor
 * (02, «Esquemas de proveedor»). Solo en ella valen sus marcas: en cualquier
 * otra, lo que va entre ellas se revisa como lo nuestro. Subir la versión de
 * la herramienta es una migración nueva, que se agrega aquí.
 */
export const MIGRACIONES_DE_PROVEEDOR: Readonly<Record<string, readonly string[]>> = {
  trabajos: ["20261211100000_trabajos.sql"],
};

// Lo que cambia permisos, roles o el camino de búsqueda, o apaga disparadores:
// entre las marcas también se sigue revisando, aunque no nombre otro esquema.
const DELICADA =
  /\b(grant|revoke|search_path|session_replication_role|security\s+definer|owner\s+to|set\s+(local\s+|session\s+)?role|default\s+privileges|(create|alter|drop)\s+(role|user))\b/i;
// Un objeto con su esquema: después de una palabra que nombra un objeto, o
// una función llamada con su esquema. «on x.y» sin comparar después es un
// objeto (un índice, un disparador, un permiso); «on a.b = …» es una columna.
const OBJETO =
  /\b(?:from|join|into|update|table|references|truncate|function|procedure|trigger|sequence|view|type|domain|using|only|exists|call|perform)\s+(\w+)\s*\.\s*\w/gi;
const LLAMADA = /\b(\w+)\s*\.\s*\w+\s*\(/g;
const EN = /\bon\s+(\w+)\s*\.\s*\w+\b(?!\s*[=<>!])/gi;
const ESQUEMA = /\bschema\s+(?:if\s+(?:not\s+)?exists\s+)?(\w+)/gi;

/** Si la sentencia nombra un esquema que no es el del proveedor ni pg_catalog, o es delicada. */
function esAjena(sentencia: string, esquema: string): boolean {
  if (DELICADA.test(sentencia)) return true;
  const propios = new Set([esquema, "pg_catalog"]);
  for (const patron of [OBJETO, LLAMADA, EN, ESQUEMA])
    for (const m of sentencia.matchAll(patron))
      if (!propios.has((m[1] ?? "").toLowerCase())) return true;
  return false;
}

/** Las sentencias del bloque, a cualquier profundidad de cuerpos, que se siguen revisando. */
function ajenas(bloque: string, esquema: string): string[] {
  const lectura = leerSql(bloque);
  return [
    ...lectura.sentencias.filter((s) => esAjena(s, esquema)),
    ...lectura.cuerpos.flatMap((c) => ajenas(c, esquema)),
  ];
}

/**
 * Quita el SQL de un proveedor, tal cual lo da su herramienta, de lo que se
 * revisa (02, «Esquemas de proveedor»): va entre las líneas «-- proveedor:
 * esquema, desde aquí» y «-- proveedor: esquema, hasta aquí», el esquema está
 * en ESQUEMAS_DE_PROVEEDOR y la migración es la suya
 * (MIGRACIONES_DE_PROVEEDOR). Sus cuerpos borran sus propios trabajos y
 * particiones. Dentro del bloque se sigue revisando, a cualquier profundidad,
 * toda sentencia que nombre otro esquema que el suyo (salvo pg_catalog) o que
 * toque permisos, roles, el camino de búsqueda o los disparadores; lo de fuera
 * de las marcas, como siempre.
 */
export function sinProveedor(sql: string, nombre: string): string {
  let resto = sql;
  for (const esquema of ESQUEMAS_DE_PROVEEDOR) {
    if (!(MIGRACIONES_DE_PROVEEDOR[esquema] ?? []).includes(nombre)) continue;
    const desde = new RegExp(`^-- proveedor: ${esquema}, desde aquí\n`, "m");
    const hasta = new RegExp(`^-- proveedor: ${esquema}, hasta aquí\n`, "m");
    for (;;) {
      const i = resto.search(desde);
      if (i === -1) break;
      const inicio = i + `-- proveedor: ${esquema}, desde aquí\n`.length;
      const j = resto.slice(inicio).search(hasta);
      if (j === -1) break;
      const bloque = resto.slice(inicio, inicio + j);
      const fin = inicio + j + `-- proveedor: ${esquema}, hasta aquí\n`.length;
      const revisado = ajenas(bloque, esquema)
        .map((s) => `${s};\n`)
        .join("");
      resto = resto.slice(0, i) + revisado + resto.slice(fin);
    }
  }
  return resto;
}
const REEMPLAZO = /\bcreate\s+or\s+replace\b/i;
const MARCA_DE_REEMPLAZO = /^\s*--\s*reemplaza:\s*\S+/;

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
    const propio = sinProveedor(m.sql, m.nombre);
    const codigos = todoElCodigo(propio);
    const comentarios = leerSql(propio).comentariosDeLinea;
    if (!comentarios.some((c) => CONTRAER.test(c))) {
      for (const [patron, nombre] of DESTRUCTIVAS) {
        if (codigos.some((c) => patron.test(c))) {
          faltas.push(
            `${m.nombre}: contiene ${nombre}. Las migraciones solo agregan; para quitar algo, el archivo lleva «-- contraer: motivo»`,
          );
        }
      }
    }
    if (
      codigos.some((c) => REEMPLAZO.test(c)) &&
      !comentarios.some((c) => MARCA_DE_REEMPLAZO.test(c))
    ) {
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
    const anotada =
      ahora !== undefined &&
      r.correcciones.some(
        (c) =>
          c.archivo === nombre &&
          c.antes === deMain &&
          c.despues === ahora &&
          /^[0-9a-f]{64}$/.test(c.despues),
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
