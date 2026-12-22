// RNF-PRI-06 (BD-17): una columna con datos de una persona que ya existía sin
// marca queda marcada y sin resumen en pg_statistic. SET STATISTICS 0 solo
// impide el resumen que viene; el que ANALYZE ya guardó, con muestras de lo
// que dice la columna, se queda si la migración no lo vacía. Migra como la
// base real: todas las migraciones de antes, filas, ANALYZE, y después las
// nuevas. La misma prueba corre en la imagen de Supabase
// (aplicaciones/servidor/pruebas/carreras/marcas-sin-resumen-en-supabase.test.ts).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { aplicarMigraciones, type Base, migracionesDe } from "../publico.ts";
import { baseVacia, crearMigrador, MIGRADOR } from "./apoyo.ts";
import {
  type EstadoDeLaColumna,
  type MarcaNueva,
  marcasDe,
  PRIMERA_DE_LAS_MARCAS,
  SQL_DE_LA_COLUMNA,
  sqlDeLaCarga,
} from "./marcas.ts";

const BASES: readonly Base[] = ["talento-comunidad", "gestion"];

const nombre = (m: MarcaNueva) => `${m.esquema}.${m.tabla}.${m.columna}`;

describe.each(BASES)("RNF-PRI-06: las marcas nuevas en la base %s", (base) => {
  const marcas = marcasDe(base);
  let db: PGlite;
  const antes = new Map<string, EstadoDeLaColumna>();

  const estado = async (esquema: string, tabla: string, columna: string) => {
    const r = await db.query<EstadoDeLaColumna>(SQL_DE_LA_COLUMNA, [
      `${esquema}.${tabla}`,
      columna,
    ]);
    assert.lengthOf(r.rows, 1, `${esquema}.${tabla}.${columna} existe`);
    return r.rows[0] as EstadoDeLaColumna;
  };

  beforeAll(async () => {
    const todas = await migracionesDe(base);
    assert.isTrue(
      todas.some((m) => m.nombre === PRIMERA_DE_LAS_MARCAS),
      `falta la migración ${PRIMERA_DE_LAS_MARCAS}`,
    );
    db = await baseVacia();
    await crearMigrador(db);
    await aplicarMigraciones(
      (sql) => db.exec(sql),
      todas.filter((m) => m.nombre < PRIMERA_DE_LAS_MARCAS),
      MIGRADOR,
    );
    await db.exec(sqlDeLaCarga(marcas));
    for (const m of marcas) antes.set(nombre(m), await estado(m.esquema, m.tabla, m.columna));
    await aplicarMigraciones(
      (sql) => db.exec(sql),
      todas.filter((m) => m.nombre >= PRIMERA_DE_LAS_MARCAS),
      MIGRADOR,
    );
  }, 300_000);
  afterAll(async () => {
    await db?.close();
  });

  it.each(marcas.map((m) => [nombre(m), m] as const))(
    "RNF-PRI-06: %s queda con [personal], estadísticas 0 y sin el resumen que ya tenía, sin reescribir la tabla",
    async (_, m) => {
      const previo = antes.get(nombre(m));
      assert.isDefined(previo);
      // Sin resumen antes, la prueba no mediría nada.
      assert.isAbove(previo.resumenes, 0, "antes tenía resumen");
      // El mismo archivo: la migración no reescribió la tabla.
      assert.deepStrictEqual(await estado(m.esquema, m.tabla, m.columna), {
        resumenes: 0,
        estadisticas: 0,
        marcada: true,
        archivo: previo.archivo,
      });
    },
  );
});
