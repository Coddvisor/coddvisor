// El aplicador de migraciones: un archivo, una transacción, en orden por nombre.
import { PGlite } from "@electric-sql/pglite";
import { assert, describe, it } from "vitest";
import { aplicarMigraciones, type Migracion, revisarNombres } from "../publico.ts";
import { crearMigrador, MIGRADOR } from "./apoyo.ts";

const m = (nombre: string, sql: string): Migracion => ({ nombre, sql });

describe("HAB-05: las migraciones se aplican enteras o no se aplican", () => {
  it("un archivo que falla a la mitad no deja nada a medias", async () => {
    const db = await PGlite.create();
    await crearMigrador(db);
    let error: unknown;
    try {
      await aplicarMigraciones(
        (sql) => db.exec(sql),
        [m("20261207000000_a.sql", "create schema a; select 1/0;")],
        MIGRADOR,
      );
    } catch (e) {
      error = e;
    }
    assert.ok(error, "debió fallar");
    const r = await db.query("select 1 from pg_namespace where nspname = 'a'");
    assert.strictEqual(r.rows.length, 0);
    await db.close();
  });

  it("aplica en orden por nombre, sin importar el orden en que llegan", async () => {
    const db = await PGlite.create();
    await crearMigrador(db);
    await aplicarMigraciones(
      (sql) => db.exec(sql),
      [
        m("20261207000001_b.sql", "create table a.t (x text);"),
        m("20261207000000_a.sql", "create schema a;"),
      ],
      MIGRADOR,
    );
    const r = await db.query("select 1 from pg_class where relname = 't'");
    assert.strictEqual(r.rows.length, 1);
    await db.close();
  });
});

describe("HAB-05: el nombre y el texto de una migración", () => {
  it("acepta AAAAMMDDHHMMSS_descripcion.sql con una fecha real", () => {
    assert.deepStrictEqual(revisarNombres([m("20261207120000_cimientos.sql", "select 1;")]), []);
  });

  it("frena un nombre mal escrito, una fecha imposible o dos fechas iguales", () => {
    const faltas = revisarNombres([
      m("cimientos.sql", ""),
      m("20261307120000_mes_trece.sql", ""),
      m("20261207120000_Mayusculas.sql", ""),
      m("20261208000000_uno.sql", ""),
      m("20261208000000_otro.sql", ""),
    ]);
    assert.strictEqual(faltas.length, 4, faltas.join("\n"));
  });

  it("frena un archivo que abre o cierra su propia transacción", () => {
    for (const sql of [
      "begin;",
      "BEGIN TRANSACTION;",
      "commit;",
      "rollback;",
      "start transaction;",
      "\\i otro.sql",
    ]) {
      assert.strictEqual(
        revisarNombres([m("20261207120000_a.sql", `select 1;\n${sql}\n`)]).length,
        1,
        sql,
      );
    }
  });

  it("no confunde begin de plpgsql con el de una transacción", () => {
    const sql = "do $$\nbegin\n  perform 1;\nend\n$$;";
    assert.deepStrictEqual(revisarNombres([m("20261207120000_a.sql", sql)]), []);
  });
});
