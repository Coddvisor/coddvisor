// El esquema de Drizzle dice lo mismo que la base: si alguien cambia uno sin el
// otro, esta prueba frena.
import type { PGlite } from "@electric-sql/pglite";
import { getTableConfig } from "drizzle-orm/pg-core";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { moneda } from "../publico.ts";
import { baseMigrada } from "./apoyo.ts";
import { cobroDePrueba } from "./esquema-de-prueba.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
});
afterAll(async () => {
  await db.close();
});

describe("HAB-05: el esquema de Drizzle coincide con la base", () => {
  it("nucleo.moneda tiene las mismas columnas, tipos y nulos", async () => {
    const config = getTableConfig(moneda);
    assert.strictEqual(config.schema, "nucleo");
    const deDrizzle = config.columns
      .map((c) => ({ nombre: c.name, tipo: c.getSQLType(), nulo: !c.notNull }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre));
    const r = await db.query<{ nombre: string; tipo: string; nulo: boolean }>(
      `select a.attname as nombre, format_type(a.atttypid, a.atttypmod) as tipo, not a.attnotnull as nulo
       from pg_attribute a where a.attrelid = 'nucleo.moneda'::regclass and a.attnum > 0 and not a.attisdropped`,
    );
    const deLaBase = r.rows.sort((a, b) => a.nombre.localeCompare(b.nombre));
    assert.deepStrictEqual(deDrizzle, deLaBase);
  });

  it("la columna importe se declara con el dominio del núcleo y va y vuelve como texto, nunca como number", () => {
    const monto = getTableConfig(cobroDePrueba).columns.find((c) => c.name === "monto");
    assert.strictEqual(monto?.getSQLType(), "nucleo.importe");
    assert.strictEqual(monto?.mapToDriverValue("10.0500"), "10.0500");
    assert.strictEqual(monto?.mapFromDriverValue("10.0500"), "10.0500");
  });
});

describe("HAB-05: lo que la base llena sola, Drizzle no lo pide", () => {
  it("creado_en y estado de nucleo.moneda tienen su valor por defecto", () => {
    const columnas = getTableConfig(moneda).columns;
    for (const nombre of ["creado_en", "estado"]) {
      assert.isTrue(columnas.find((c) => c.name === nombre)?.hasDefault, nombre);
    }
  });
});
