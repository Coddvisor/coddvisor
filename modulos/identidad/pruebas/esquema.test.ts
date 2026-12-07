// El esquema de Drizzle de las tablas de entrada dice lo mismo que la base: si
// alguien cambia uno sin el otro, Better Auth escribiría en columnas que no
// existen. Esta prueba frena antes.

import { baseMigrada } from "@coddvisor/base/pruebas";
import type { PGlite } from "@electric-sql/pglite";
import { getTableConfig, type PgTable } from "drizzle-orm/pg-core";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { esquema } from "../base/esquema.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
});
afterAll(async () => {
  await db.close();
});

describe("HAB-05: el esquema de Drizzle de identidad coincide con la base", () => {
  it("cada tabla de entrada tiene las mismas columnas, tipos y nulos", async () => {
    for (const tabla of Object.values(esquema) as PgTable[]) {
      const config = getTableConfig(tabla);
      const nombre = `${config.schema}.${config.name}`;
      const deDrizzle = config.columns
        .map((c) => ({ nombre: c.name, tipo: c.getSQLType(), nulo: !c.notNull }))
        .sort((a, b) => a.nombre.localeCompare(b.nombre));
      const r = await db.query<{ nombre: string; tipo: string; nulo: boolean }>(
        `select a.attname as nombre, format_type(a.atttypid, a.atttypmod) as tipo, not a.attnotnull as nulo
         from pg_attribute a where a.attrelid = $1::regclass and a.attnum > 0 and not a.attisdropped`,
        [nombre],
      );
      const deLaBase = r.rows.sort((a, b) => a.nombre.localeCompare(b.nombre));
      assert.deepStrictEqual(deDrizzle, deLaBase, nombre);
    }
  });
});
