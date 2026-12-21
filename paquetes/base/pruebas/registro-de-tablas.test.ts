// El registro de tablas dice la verdad en las dos bases (plan del paso 7, D13).
// Una migración que contrae y retira una tabla retira también su fila, y solo
// la de las tablas que ella misma retira. Lo cuidan dos reglas del
// verificador: «no está registrada» (se borró la fila de una tabla que sigue)
// y «está registrada y no existe» (quedó una fila sin su tabla). El registro
// lleva los candados de un libro, siempre encendidos, como el de las
// migraciones.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { NOMBRES_DE_BASES } from "../bases.ts";
import { revisarCatalogo, TABLAS_DE_CONTROL_QUE_SOLO_SE_ANEXAN } from "../verificador.ts";
import {
  baseMigrada,
  codigoDeError,
  comoRol,
  enTransaccion,
  MIGRADOR,
  monedasDePrueba,
  tablaDeCobros,
} from "./apoyo.ts";

const COLGADA = "está registrada y no existe";
const CANDADO = "le falta el candado";

for (const base of NOMBRES_DE_BASES) {
  describe(`BD-01, BD-16: el registro de tablas en la base ${base} (D13)`, () => {
    let db: PGlite;
    const consultar = async <T>(sql: string) => (await db.query<T>(sql)).rows;
    /** Las faltas del verificador que dicen ese texto: las demás reglas tienen sus pruebas. */
    const faltasDe = async (texto: string) =>
      (await revisarCatalogo(consultar, base)).filter((f) => f.includes(texto));

    beforeAll(async () => {
      db = await baseMigrada(base);
    });
    afterAll(async () => {
      await db?.close();
    });

    it("el registro solo se anexa, como el de las migraciones", () => {
      assert.include(TABLAS_DE_CONTROL_QUE_SOLO_SE_ANEXAN, "nucleo.tabla_registrada");
    });

    it("toda tabla registrada existe, y el registro lleva sus candados siempre encendidos", async () => {
      assert.deepStrictEqual(await faltasDe(COLGADA), []);
      assert.deepStrictEqual(await faltasDe(`nucleo.tabla_registrada: ${CANDADO}`), []);
    });

    it("una fila que queda sin su tabla es una falta", async () => {
      await enTransaccion(db, async () => {
        await monedasDePrueba(db);
        await tablaDeCobros(db);
        await db.exec("drop table prueba.cobro");
        assert.deepStrictEqual(await faltasDe(COLGADA), [
          `prueba.cobro: ${COLGADA}: una migración que retira una tabla retira también su fila (BD-01)`,
        ]);
      });
    });

    it("con el candado del registro apagado, es una falta", async () => {
      await enTransaccion(db, async () => {
        await db.exec("alter table nucleo.tabla_registrada disable trigger inmutable");
        assert.deepStrictEqual(await faltasDe(`nucleo.tabla_registrada: ${CANDADO}`), [
          `nucleo.tabla_registrada: ${CANDADO} inmutable siempre encendido`,
        ]);
      });
    });
  });
}

describe("BD-01: en la base del ERP, el nombre de una tabla retirada se puede volver a usar (D13)", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await baseMigrada("gestion");
  });
  afterAll(async () => {
    await db?.close();
  });

  it("preparar otra vez control.lectura_del_equipo no da CV003", async () => {
    await enTransaccion(db, async () => {
      await comoRol(db, MIGRADOR);
      await db.exec(`
        create table control.lectura_del_equipo (
          id uuid not null,
          creado_en timestamptz not null default pg_catalog.now(),
          constraint lectura_del_equipo_pkey primary key (id)
        );`);
      assert.isNull(
        await codigoDeError(
          db,
          "select nucleo.preparar_tabla('control.lectura_del_equipo', 'control')",
        ),
      );
    });
  });
});
