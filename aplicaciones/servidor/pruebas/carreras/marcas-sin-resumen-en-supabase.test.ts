// RNF-PRI-06 (BD-17): las marcas nuevas en la imagen de Supabase, la de la
// base real, migrando con su «postgres», que no es superusuario y es el dueño
// de las tablas. Cada columna que ya existía sin marca queda con [personal],
// estadísticas 0 y sin el resumen que ANALYZE ya había guardado. Lo mismo que
// paquetes/base/pruebas/marcas-sin-resumen.test.ts con PGlite, en las dos
// bases; aquí, la de Talento, que tiene todas las columnas. Corre sobre la
// imagen de Supabase (PostgreSQL 17).
import { migracionesDe } from "@coddvisor/base";
import {
  type EstadoDeLaColumna,
  type MarcaNueva,
  marcasDe,
  PRIMERA_DE_LAS_MARCAS,
  SQL_DE_LA_COLUMNA,
  sqlDeLaCarga,
} from "@coddvisor/base/pruebas/marcas";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { entornoDePrueba } from "../apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase, migrarComoPostgres } from "./supabase.ts";

const marcas = marcasDe("talento-comunidad");
const nombre = (m: MarcaNueva) => `${m.esquema}.${m.tabla}.${m.columna}`;

let b: BaseDeSupabase;
const antes = new Map<string, EstadoDeLaColumna>();

const estado = async (m: MarcaNueva): Promise<EstadoDeLaColumna> => {
  const filas = await b.dueno.unsafe<EstadoDeLaColumna[]>(SQL_DE_LA_COLUMNA, [
    `${m.esquema}.${m.tabla}`,
    m.columna,
  ]);
  const [fila] = filas;
  if (filas.length !== 1 || !fila) throw new Error(`${nombre(m)} no existe`);
  return {
    resumenes: fila.resumenes,
    estadisticas: fila.estadisticas,
    marcada: fila.marcada,
    archivo: fila.archivo,
  };
};

beforeAll(async () => {
  const todas = await migracionesDe("talento-comunidad");
  expect(todas.some((m) => m.nombre === PRIMERA_DE_LAS_MARCAS)).toBe(true);
  b = await baseDeSupabase(
    entornoDePrueba(),
    undefined,
    todas.filter((m) => m.nombre < PRIMERA_DE_LAS_MARCAS),
  );
  await b.dueno.unsafe(sqlDeLaCarga(marcas));
  for (const m of marcas) antes.set(nombre(m), await estado(m));
  await migrarComoPostgres(
    b.base,
    todas.filter((m) => m.nombre >= PRIMERA_DE_LAS_MARCAS),
  );
}, 300_000);
afterAll(async () => {
  await b?.dueno.end();
  await b?.contenedor.stop();
});

describe("RNF-PRI-06: las marcas nuevas en la imagen de Supabase", () => {
  it.each(marcas.map((m) => [nombre(m), m] as const))(
    "RNF-PRI-06: %s queda con [personal], estadísticas 0 y sin el resumen que ya tenía, sin reescribir la tabla",
    async (_, m) => {
      // Sin resumen antes, la prueba no mediría nada.
      expect(antes.get(nombre(m))?.resumenes).toBeGreaterThan(0);
      // El mismo archivo: la migración no reescribió la tabla.
      expect(await estado(m)).toEqual({
        resumenes: 0,
        estadisticas: 0,
        marcada: true,
        archivo: antes.get(nombre(m))?.archivo,
      });
    },
  );
});
