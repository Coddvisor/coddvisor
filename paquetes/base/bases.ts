// Las bases de Coddvisor y las migraciones que recibe cada una (BD-15). Desde
// el 20-dic-2026 el ERP vive en su propia base, separada de la base pública de
// Talento y la comunidad (arquitectura/propuestas/bases-por-producto.md). Cada
// base junta las carpetas que le tocan y las ordena por la fecha del nombre de
// cada archivo: el lugar donde se guarda una migración dice a qué base llega.
import { fileURLToPath } from "node:url";
import { listarMigraciones, type Migracion } from "./aplicar.ts";

/** Una base: el nombre de su proyecto de Supabase y las carpetas de paquetes/base que recibe. */
export interface DefinicionDeBase {
  readonly proyecto: string;
  readonly carpetas: readonly string[];
}

/**
 * Las bases. La clave es la que usa el código; `proyecto`, el nombre del
 * proyecto de Supabase. La base del ERP todavía no existe en Supabase: se crea
 * en el paso 11 de la propuesta.
 */
export const BASES = {
  "talento-comunidad": { proyecto: "coddvisor-talento-comunidad", carpetas: ["migraciones"] },
  gestion: { proyecto: "coddvisor-gestion", carpetas: ["migraciones"] },
} as const satisfies Record<string, DefinicionDeBase>;

export type Base = keyof typeof BASES;

/** La ruta de una carpeta de migraciones de paquetes/base, con la barra al final. */
export function carpetaDe(carpeta: string): string {
  return fileURLToPath(new URL(`./${carpeta}/`, import.meta.url));
}

/** Las migraciones que recibe una base, de todas sus carpetas, en orden por nombre. */
export async function migracionesDe(base: Base): Promise<Migracion[]> {
  const listas = await Promise.all(
    BASES[base].carpetas.map((c) => listarMigraciones(carpetaDe(c))),
  );
  return listas.flat().sort((a, b) => (a.nombre < b.nombre ? -1 : a.nombre > b.nombre ? 1 : 0));
}
