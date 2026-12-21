// Aplica las migraciones de paquetes/base en orden por nombre: un archivo, una
// transacción. Lo usan las pruebas; la herramienta que migra la base real es
// migrar.ts (HAB-06) y nadie ejecuta SQL a mano en una base real.
import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { leerSql } from "./sql.ts";

export interface Migracion {
  readonly nombre: string;
  readonly sql: string;
}

/** Ejecuta un texto SQL con varias sentencias (el protocolo simple). */
export type Ejecutar = (sql: string) => Promise<unknown>;

export const CARPETA_DE_MIGRACIONES = fileURLToPath(new URL("./migraciones/", import.meta.url));

const NOMBRE = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})_[a-z0-9]+(?:_[a-z0-9]+)*\.sql$/;

/**
 * Las migraciones de una carpeta, en orden por nombre. No tiene carpeta por
 * defecto: lo que recibe una base lo dice migracionesDe(base), de bases.ts, que
 * junta todas sus carpetas.
 */
export async function listarMigraciones(carpeta: string): Promise<Migracion[]> {
  const nombres = (await readdir(carpeta)).filter((n) => n.endsWith(".sql")).sort();
  return Promise.all(
    nombres.map(async (nombre) => ({ nombre, sql: await readFile(`${carpeta}${nombre}`, "utf8") })),
  );
}

/**
 * Lo que impide aplicar un conjunto de migraciones: un nombre que no es
 * AAAAMMDDHHMMSS_descripcion.sql con una fecha real, dos con la misma fecha, o
 * un archivo que abre o cierra su propia transacción o usa comandos de psql.
 */
export function revisarNombres(migraciones: readonly Migracion[]): string[] {
  const faltas: string[] = [];
  const fechas = new Map<string, string>();
  for (const { nombre, sql } of migraciones) {
    const partes = NOMBRE.exec(nombre);
    if (!partes) {
      faltas.push(
        `${nombre}: el nombre es AAAAMMDDHHMMSS_descripcion.sql, en minúsculas y con guiones bajos`,
      );
    } else {
      const [, a, me, d, h, mi, s] = partes.map(Number);
      const t = new Date(Date.UTC(a ?? 0, (me ?? 0) - 1, d, h, mi, s));
      const real =
        t.getUTCFullYear() === a &&
        t.getUTCMonth() + 1 === me &&
        t.getUTCDate() === d &&
        t.getUTCHours() === h &&
        t.getUTCMinutes() === mi &&
        t.getUTCSeconds() === s;
      if (!real) faltas.push(`${nombre}: la fecha del nombre no existe`);
      const fecha = nombre.slice(0, 14);
      const otra = fechas.get(fecha);
      if (otra) faltas.push(`${nombre}: tiene la misma fecha que ${otra}`);
      fechas.set(fecha, nombre);
    }
    for (const sentencia of leerSql(sql).sentencias) {
      const inicio = sentencia.toLowerCase().replace(/\s+/g, " ");
      if (
        /^(begin|commit|rollback|end|abort|start transaction|prepare transaction|commit prepared|rollback prepared)\b/.test(
          inicio,
        )
      ) {
        faltas.push(
          `${nombre}: no abre ni cierra su transacción; la abre y la cierra el aplicador («${sentencia.slice(0, 40)}»)`,
        );
      } else if (
        /^(set (local |session )?role|reset role|set (local |session )?session authorization|reset session authorization|reset all|discard)\b/.test(
          inicio,
        )
      ) {
        faltas.push(
          `${nombre}: no cambia de rol; corre entera con el de quien migra («${sentencia.slice(0, 40)}»)`,
        );
      } else if (/^\\/.test(inicio)) {
        faltas.push(`${nombre}: usa un comando de psql`);
      }
    }
  }
  return faltas;
}

/**
 * Aplica las migraciones en orden. Cada archivo corre en su transacción, con
 * el rol de quien migra: si falla, no deja nada a medias y no sigue.
 */
export async function aplicarMigraciones(
  ejecutar: Ejecutar,
  migraciones: readonly Migracion[],
  rol: string,
): Promise<void> {
  const faltas = revisarNombres(migraciones);
  if (faltas.length > 0) throw new Error(`No se aplica ninguna migración:\n${faltas.join("\n")}`);
  if (!/^[a-z_][a-z0-9_]*$/.test(rol)) throw new Error(`«${rol}» no es un nombre de rol`);
  const enOrden = [...migraciones].sort((a, b) => (a.nombre < b.nombre ? -1 : 1));
  for (const { nombre, sql } of enOrden) {
    try {
      await ejecutar(`begin;\nset local role ${rol};\n${sql}\n;\ncommit;`);
    } catch (e) {
      await ejecutar("rollback");
      throw new Error(`${nombre} no se aplicó`, { cause: e });
    }
  }
}
