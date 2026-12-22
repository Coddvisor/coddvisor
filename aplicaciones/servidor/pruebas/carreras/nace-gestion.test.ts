// RNF-PRO-05, BD-16 (plan del paso 7, D9; prueba 21): la base del ERP nace en
// la imagen de Supabase de la base real, con el «postgres» de la imagen, que no
// es superusuario, y el migrador de verdad. Migra dos veces (la segunda no
// aplica nada) y queda con el mismo inventario que en PGlite: sin el esquema
// empleo, sin las tablas de control de Talento ni sus filas del registro, y
// sin el rol de sus puertas. Es el ensayo que PGlite no puede dar: el retiro
// con DROP OWNED y DROP ROLE, con el rol que de verdad migra.
//
// La conexión es la de un contenedor que se tira al terminar: nada de esto
// toca una base real.
//
// Correr: cd aplicaciones/servidor && pnpm vitest run pruebas/carreras/nace-gestion.test.ts
import { leerCandado, migracionesDe, migrar } from "@coddvisor/base";
import { baseMigrada } from "@coddvisor/base/pruebas";
import type postgres from "postgres";
import type { StartedTestContainer } from "testcontainers";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { abrirConexion, ejecutorDe } from "../../src/conexion-de-talento.ts";
import { arrancarSupabase } from "./a-la-vez-apoyo.ts";
import { conectar } from "./supabase.ts";

let contenedor: StartedTestContainer;
let conexion: string;
let dueno: postgres.Sql;

beforeAll(async () => {
  const { contenedor: c, base } = await arrancarSupabase();
  contenedor = c;
  conexion = `postgres://postgres:postgres@${base}?sslmode=disable`;
  dueno = await conectar(`postgres://supabase_admin:postgres@${base}`);
}, 300_000);

afterAll(async () => {
  await dueno?.end();
  await contenedor?.stop();
});

/** Corre el migrador de verdad sobre la base del ERP del contenedor. */
async function migrarGestion(informar: (l: string) => void = () => {}): Promise<string[]> {
  const sql = await abrirConexion({ conexion, ensayo: true });
  try {
    return await migrar({
      migraciones: await migracionesDe("gestion"),
      candado: await leerCandado("gestion"),
      ejecutor: ejecutorDe(sql),
      informar,
    });
  } finally {
    await sql.end();
  }
}

type Consultar = (q: string) => Promise<{ n: string }[]>;

/**
 * Lo que una base tiene de Coddvisor, en los esquemas dados: relaciones,
 * funciones (sin las de una extensión, que cada imagen trae a su manera),
 * roles de Coddvisor y el registro de tablas. Sin filas ni datos de corrida.
 */
async function inventario(consultar: Consultar, esquemas: readonly string[]): Promise<string[]> {
  const lista = esquemas.map((e) => `'${e}'`).join(", ");
  const deUnaExtension = (clase: string, oid: string) =>
    `exists (select 1 from pg_depend d where d.classid = '${clase}'::regclass and d.objid = ${oid} and d.deptype = 'e')`;
  const filas = await consultar(`
    select 'esquema ' || nspname as n from pg_namespace where nspname in (${lista}) or nspname in ('empleo', 'comunidad')
    union all
    select 'relacion ' || n.nspname || '.' || c.relname || ':' || c.relkind::text
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname in (${lista}) and not ${deUnaExtension("pg_class", "c.oid")}
    union all
    select 'funcion ' || n.nspname || '.' || p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')'
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname in (${lista}) and not ${deUnaExtension("pg_proc", "p.oid")}
    union all
    select 'rol ' || rolname from pg_roles where rolname like 'coddvisor\\_%'
    union all
    select 'registrada ' || esquema || '.' || tabla from nucleo.tabla_registrada
    order by 1`);
  return filas.map((f) => f.n);
}

describe("RNF-PRO-05, BD-16: la base del ERP nace en la imagen de Supabase", () => {
  it("la primera vez aplica todas y las anota; la segunda no aplica nada", async () => {
    const todas = (await migracionesDe("gestion")).map((m) => m.nombre);
    expect(await migrarGestion()).toEqual(todas);
    const anotadas = await dueno.unsafe<{ nombre: string }[]>(
      "select nombre from control.migracion_aplicada order by nombre",
    );
    expect(anotadas.map((a) => a.nombre)).toEqual(todas);

    const dicho: string[] = [];
    expect(await migrarGestion((l) => dicho.push(l))).toEqual([]);
    expect(dicho.some((l) => l.includes("No hay migraciones nuevas"))).toBe(true);
  }, 240_000);

  it("queda con el mismo inventario que en PGlite: sin nada de Talento", async () => {
    const pglite = await baseMigrada("gestion");
    try {
      const consultarPglite: Consultar = async (q) => (await pglite.query<{ n: string }>(q)).rows;
      // Los esquemas de Coddvisor son los que tiene la base de PGlite; los de
      // la imagen (auth, storage y los demás) no entran. Tampoco extensions
      // ni pgmq: son de las extensiones y del proveedor (02, «Extensiones de
      // la base»), y la imagen de Supabase pone en extensions funciones
      // suyas, sin extensión dueña, que PGlite no tiene.
      const esquemas = (
        await consultarPglite(
          `select nspname as n from pg_namespace
            where nspname not like 'pg\\_%'
              and nspname not in ('information_schema', 'public', 'extensions', 'pgmq')`,
        )
      ).map((f) => f.n);
      expect(esquemas).toContain("nucleo");
      expect(esquemas).not.toContain("empleo");
      const consultarSupabase: Consultar = async (q) => [
        ...(await dueno.unsafe<{ n: string }[]>(q)),
      ];
      const deSupabase = await inventario(consultarSupabase, esquemas);
      expect(deSupabase.filter((l) => /empleo|comunidad/.test(l))).toEqual([]);
      expect(deSupabase).toEqual(await inventario(consultarPglite, esquemas));
    } finally {
      await pglite.close();
    }
  }, 240_000);
});
