// Lo que comparten las pruebas del migrador (migrar.ts): un ejecutor sobre
// PGlite y un conjunto pequeño de migraciones que se parece a las de verdad
// (los cimientos, el registro y lo que sigue), para no migrar los 58 archivos
// en cada caso.
import { createHash } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import type { Ejecutor } from "../migrar.ts";
import type { Migracion } from "../publico.ts";
import { baseVacia, crearMigrador, MIGRADOR } from "./apoyo.ts";

/** Un ejecutor sobre PGlite: lo que hace psql o postgres.js contra una base real. */
export function ejecutorDePGlite(db: PGlite): Ejecutor {
  return {
    async consultar(sql, params = []) {
      const r = await db.query<unknown[]>(sql, [...params], { rowMode: "array" });
      return r.rows.map((fila) => fila.map((v) => (v === null ? null : String(v))));
    },
    async aplicar(guion) {
      try {
        await db.exec(guion);
      } catch (e) {
        // Como una conexión que se cierra: la transacción abierta se deshace.
        await db.exec("rollback");
        throw e;
      }
    },
  };
}

/** Una base vacía con el rol que migra, como la deja Supabase. */
export async function baseSinMigrar(): Promise<PGlite> {
  const db = await baseVacia();
  await crearMigrador(db);
  return db;
}

export const ROL = MIGRADOR;

export const huellaDe = (sql: string): string => createHash("sha256").update(sql).digest("hex");

/** El candado de un conjunto de migraciones: la huella de cada una. */
export function candadoDe(migraciones: readonly Migracion[]): Record<string, string> {
  return Object.fromEntries(migraciones.map((m) => [m.nombre, huellaDe(m.sql)]));
}

/** El nombre de la migración que crea el registro en el conjunto pequeño. */
export const REGISTRO = "20270101090000_registro.sql";

/** Un conjunto pequeño: cimientos, el registro, y dos migraciones que le siguen. */
export function conjuntoPequeno(): Migracion[] {
  return [
    {
      nombre: "20270101080000_cimientos.sql",
      sql: `create schema nucleo;
create table nucleo.tabla_registrada (esquema text not null, tabla text not null, primary key (esquema, tabla));
create schema control;`,
    },
    {
      nombre: REGISTRO,
      sql: `create table control.migracion_aplicada (
  nombre text primary key,
  huella bytea not null,
  aplicada_en timestamptz not null default clock_timestamp(),
  rol_que_aplico text not null default current_user
);`,
    },
    { nombre: "20270101100000_a.sql", sql: "create table control.a (x integer);" },
    { nombre: "20270101110000_b.sql", sql: "create table control.b (x integer);" },
  ];
}

/** Los nombres que el registro de la base tiene anotados, en orden. */
export async function anotadas(db: PGlite): Promise<string[]> {
  const r = await db.query<{ nombre: string }>(
    "select nombre from control.migracion_aplicada order by nombre",
  );
  return r.rows.map((f) => f.nombre);
}

/** Si el esquema existe en la base. */
export async function hayEsquema(db: PGlite, nombre: string): Promise<boolean> {
  const r = await db.query("select 1 from pg_namespace where nspname = $1", [nombre]);
  return r.rows.length > 0;
}

/**
 * Lo que dice cómo quedó una base: sus objetos y permisos, el texto de cada
 * función, cada restricción con su modo, cada disparador y cada fila de los
 * registros del núcleo. Dos bases con el mismo retrato son la misma base.
 */
export async function retrato(db: PGlite): Promise<string[]> {
  const r = await db.query<{ linea: string }>(`
    select 'objeto ' || n.nspname || '.' || c.relname || ':' || c.relkind::text || ' ' || coalesce(array_to_string(c.relacl, ','), '') as linea
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname not in ('pg_catalog', 'information_schema', 'pg_toast')
    union all
    select 'funcion ' || n.nspname || '.' || p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ') '
           || md5(pg_get_functiondef(p.oid)) || coalesce(array_to_string(p.proacl, ','), '')
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname not in ('pg_catalog', 'information_schema') and p.prokind in ('f', 'p')
    union all
    select 'restriccion ' || n.nspname || '.' || c.conname || ' ' || pg_get_constraintdef(c.oid)
           || ' diferible=' || c.condeferrable::text || ' diferida=' || c.condeferred::text
      from pg_constraint c join pg_namespace n on n.oid = c.connamespace
     where n.nspname not in ('pg_catalog', 'information_schema')
    union all
    select 'disparador ' || tgname || ' ' || tgenabled::text || ' ' || pg_get_triggerdef(oid)
      from pg_trigger where not tgisinternal
    union all
    select 'politica ' || schemaname || '.' || tablename || '.' || policyname || ' ' || coalesce(qual, '') || coalesce(with_check, '')
      from pg_policies
    union all
    select 'tabla_registrada ' || esquema || '.' || tabla || ':' || clase from nucleo.tabla_registrada
    order by 1`);
  return r.rows.map((f) => f.linea);
}
