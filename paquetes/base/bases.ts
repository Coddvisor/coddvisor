// Las bases de Coddvisor y las migraciones que recibe cada una (BD-15). Desde
// el 20-dic-2026 el ERP vive en su propia base, separada de la base pública de
// Talento y la comunidad (arquitectura/propuestas/bases-por-producto.md; plan
// del paso 7 en arquitectura/funciones/2026-12-20-cada-migracion-dice-su-base/).
//
// Cada base junta tres carpetas y las ordena por la fecha del nombre de cada
// archivo. El lugar donde se guarda una migración dice a qué base llega:
//   migraciones/                     lo ya despachado. Llega a las dos. Cerrada
//   migraciones-comun/               llega a las dos bases
//   migraciones-talento-comunidad/   solo a coddvisor-talento-comunidad
//   migraciones-gestion/             solo a coddvisor-gestion
import { readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { listarMigraciones, type Migracion } from "./aplicar.ts";

/** Una base: su proyecto de Supabase, las carpetas que recibe, su sello, sus correcciones y su foto. */
export interface DefinicionDeBase {
  readonly proyecto: string;
  readonly carpetas: readonly string[];
  /** El sello de la base (BD-15), en paquetes/base. */
  readonly sello: string;
  /** Las correcciones de su sello, la única excepción de BD-15. */
  readonly correcciones: string;
  /** La carpeta de su foto del esquema, en paquetes/base. */
  readonly foto: string;
}

/** Lo ya despachado: llega a las dos bases y no recibe ningún archivo más. */
export const DESPACHADO = "migraciones";
/** Lo que llega a las dos bases. */
export const COMUN = "migraciones-comun";

/**
 * Las bases. La clave es la que usa el código; `proyecto`, el nombre del
 * proyecto de Supabase. La base del ERP todavía no existe en Supabase: se crea
 * en el paso 11 de la propuesta, y hasta entonces solo vive en las pruebas.
 */
export const BASES = {
  "talento-comunidad": {
    proyecto: "coddvisor-talento-comunidad",
    carpetas: [DESPACHADO, COMUN, "migraciones-talento-comunidad"],
    sello: "migraciones.candado.json",
    correcciones: "migraciones.correcciones.json",
    foto: "foto",
  },
  gestion: {
    proyecto: "coddvisor-gestion",
    carpetas: [DESPACHADO, COMUN, "migraciones-gestion"],
    sello: "migraciones-gestion.candado.json",
    correcciones: "migraciones-gestion.correcciones.json",
    foto: "foto-gestion",
  },
} as const satisfies Record<string, DefinicionDeBase>;

export type Base = keyof typeof BASES;
export const NOMBRES_DE_BASES = Object.keys(BASES) as Base[];

/** Las cuatro carpetas de migraciones, sin repetir. */
export const CARPETAS_DE_MIGRACIONES: readonly string[] = [
  ...new Set(NOMBRES_DE_BASES.flatMap((b) => BASES[b].carpetas)),
];

/**
 * Lo ya despachado (D3): las 64 migraciones selladas hasta el paso 7. Su
 * carpeta está cerrada: no recibe ningún archivo más, ni nuevo ni de fecha
 * vieja.
 */
export const LO_DESPACHADO = {
  ultima: "20270101100000_direccion_del_aviso.sql",
  cuantas: 64,
} as const;

/** La carpeta paquetes/base, con la barra al final. */
export const RAIZ_DE_LA_BASE = fileURLToPath(new URL("./", import.meta.url));

/** La ruta de una carpeta de migraciones, con la barra al final. */
export function carpetaDe(carpeta: string, raiz = RAIZ_DE_LA_BASE): string {
  return `${raiz}${carpeta}/`;
}

/** La ruta de un archivo de paquetes/base (un sello, sus correcciones). */
export function archivoDe(nombre: string, raiz = RAIZ_DE_LA_BASE): string {
  return `${raiz}${nombre}`;
}

/**
 * Las migraciones que recibe una base, de todas sus carpetas, en orden por la
 * fecha del nombre. `raiz` la cambia solo una prueba.
 */
export async function migracionesDe(base: Base, raiz = RAIZ_DE_LA_BASE): Promise<Migracion[]> {
  const listas = await Promise.all(
    BASES[base].carpetas.map((c) => listarMigraciones(carpetaDe(c, raiz))),
  );
  return listas.flat().sort((a, b) => (a.nombre < b.nombre ? -1 : a.nombre > b.nombre ? 1 : 0));
}

/** La carpeta de cada migración: el nombre de un archivo → la carpeta donde vive. */
export async function carpetaDeCadaMigracion(raiz = RAIZ_DE_LA_BASE): Promise<Map<string, string>> {
  const donde = new Map<string, string>();
  for (const c of CARPETAS_DE_MIGRACIONES) {
    for (const m of await listarMigraciones(carpetaDe(c, raiz))) donde.set(m.nombre, c);
  }
  return donde;
}

const ADONDE_VA = `si es solo de Talento, las cuentas o la comunidad, va en migraciones-talento-comunidad/; si es de las dos bases, en ${COMUN}/; si es del ERP, en migraciones-gestion/`;

/**
 * Lo que impide saber a qué base llega una migración (D3): un archivo nuevo en
 * lo despachado, una carpeta migraciones* que no está en BASES y una
 * subcarpeta, que readdir no lee y nadie aplicaría.
 */
export async function revisarCarpetas(
  raiz = RAIZ_DE_LA_BASE,
  despachado: { readonly ultima: string; readonly cuantas: number } = LO_DESPACHADO,
): Promise<string[]> {
  const faltas: string[] = [];
  for (const e of await readdir(raiz, { withFileTypes: true })) {
    if (
      e.isDirectory() &&
      e.name.startsWith("migraciones") &&
      !CARPETAS_DE_MIGRACIONES.includes(e.name)
    ) {
      faltas.push(
        `paquetes/base/${e.name}/: no es la carpeta de ninguna base (bases.ts) y nadie la aplica; ${ADONDE_VA}`,
      );
    }
  }
  for (const c of CARPETAS_DE_MIGRACIONES) {
    for (const e of await readdir(carpetaDe(c, raiz), { withFileTypes: true })) {
      if (e.isDirectory()) {
        faltas.push(
          `paquetes/base/${c}/${e.name}/: una subcarpeta no se lee y nada de ella llegaría a una base; sus archivos van sueltos en ${c}/`,
        );
      }
    }
  }
  const viejas = (await listarMigraciones(carpetaDe(DESPACHADO, raiz))).map((m) => m.nombre);
  const nuevas = viejas.filter((n) => n > despachado.ultima);
  for (const n of nuevas) {
    faltas.push(
      `paquetes/base/${DESPACHADO}/${n}: lo ya despachado está cerrado y no recibe migraciones nuevas; ${ADONDE_VA}`,
    );
  }
  if (nuevas.length === 0 && viejas.length !== despachado.cuantas) {
    faltas.push(
      `paquetes/base/${DESPACHADO}/: tiene ${viejas.length} archivos y lo ya despachado son ${despachado.cuantas}. Está cerrada: no se agrega ni se borra nada; ${ADONDE_VA}`,
    );
  }
  return faltas;
}
