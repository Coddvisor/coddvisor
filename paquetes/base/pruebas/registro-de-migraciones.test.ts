// RNF-PRO-05 (R9, T33): el registro de las migraciones que llegaron a una base
// real. Plan: arquitectura/talento/rondas/r9-entorno-de-prueba, decisión 11.
//
// El migrador (migrar.ts) anota aquí cada archivo que aplica, con su huella, en
// la misma transacción que lo aplica. Si se pudiera editar o borrar una fila,
// alguien taparía la huella de una migración cambiada y el migrador no lo
// notaría: por eso solo se anexa, ni siquiera quien migra la cambia. Y nadie
// más la lee: ni la aplicación ni las puertas.
// Corre con PGlite (PostgreSQL 17).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, comoSuperusuario, enTransaccion } from "./apoyo.ts";

const NOMBRE = "20270101000000_una_prueba.sql";
const HUELLA = `'\\x${"ab".repeat(32)}'::bytea`;

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
});
afterAll(async () => {
  await db.close();
});

describe("RNF-PRO-05: el registro de migraciones aplicadas", () => {
  it("existe, es del plano de control y se registró como tal", async () => {
    const r = await db.query<{ clase: string }>(
      "select clase from nucleo.tabla_registrada where esquema = 'control' and tabla = 'migracion_aplicada'",
    );
    assert.deepStrictEqual(
      r.rows.map((f) => f.clase),
      ["control"],
    );
  });

  it("quien migra anota una migración con su huella, y la base pone cuándo y con qué rol", () =>
    enTransaccion(db, async () => {
      await comoSuperusuario(db);
      await db.exec(`set local role prueba_migrador`);
      await db.exec(
        `insert into control.migracion_aplicada (nombre, huella) values ('${NOMBRE}', ${HUELLA})`,
      );
      const r = await db.query<{ rol: string; reciente: boolean }>(
        `select rol_que_aplico as rol, aplicada_en > now() - interval '1 minute' as reciente
           from control.migracion_aplicada where nombre = '${NOMBRE}'`,
      );
      assert.strictEqual(r.rows[0]?.rol, "prueba_migrador");
      assert.strictEqual(r.rows[0]?.reciente, true);
    }));

  it("solo se anexa: ni quien migra edita, borra ni vacía una fila", () =>
    enTransaccion(db, async () => {
      await db.exec(`set local role prueba_migrador`);
      await db.exec(
        `insert into control.migracion_aplicada (nombre, huella) values ('${NOMBRE}', ${HUELLA})`,
      );
      assert.strictEqual(
        await codigoDeError(
          db,
          `update control.migracion_aplicada set huella = '\\x${"cd".repeat(32)}'::bytea`,
        ),
        "CV002",
      );
      assert.strictEqual(
        await codigoDeError(db, "delete from control.migracion_aplicada"),
        "CV002",
      );
      assert.strictEqual(await codigoDeError(db, "truncate control.migracion_aplicada"), "CV002");
    }));

  it("el nombre tiene la forma de una migración y la huella son 32 bytes", () =>
    enTransaccion(db, async () => {
      await db.exec(`set local role prueba_migrador`);
      for (const nombre of [
        "cimientos.sql",
        "20270101000000_Mayusculas.sql",
        "20270101_corta.sql",
      ]) {
        const falla = await codigoDeError(
          db,
          `insert into control.migracion_aplicada (nombre, huella) values ('${nombre}', ${HUELLA})`,
        );
        assert.strictEqual(falla, "23514", nombre);
      }
      assert.strictEqual(
        await codigoDeError(
          db,
          `insert into control.migracion_aplicada (nombre, huella) values ('${NOMBRE}', '\\x00'::bytea)`,
        ),
        "23514",
      );
    }));

  it("una migración no se anota dos veces", () =>
    enTransaccion(db, async () => {
      await db.exec(`set local role prueba_migrador`);
      await db.exec(
        `insert into control.migracion_aplicada (nombre, huella) values ('${NOMBRE}', ${HUELLA})`,
      );
      assert.strictEqual(
        await codigoDeError(
          db,
          `insert into control.migracion_aplicada (nombre, huella) values ('${NOMBRE}', ${HUELLA})`,
        ),
        "23505",
      );
    }));

  it("la aplicación y los libros no la leen ni la escriben", async () => {
    for (const rol of ["coddvisor_app", "coddvisor_libros"] as const) {
      await enTransaccion(db, async () => {
        await comoRol(db, rol);
        assert.strictEqual(
          await codigoDeError(db, "select * from control.migracion_aplicada"),
          "42501",
          `${rol} lee`,
        );
        assert.strictEqual(
          await codigoDeError(
            db,
            `insert into control.migracion_aplicada (nombre, huella) values ('${NOMBRE}', ${HUELLA})`,
          ),
          "42501",
          `${rol} escribe`,
        );
      });
    }
  });
});
