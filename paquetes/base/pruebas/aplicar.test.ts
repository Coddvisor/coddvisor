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

describe("HAB-05: lo que el aplicador no se deja esconder (revisión adversaria del 6-dic-2026)", () => {
  const faltas = (sql: string) => revisarNombres([m("20261207120000_a.sql", sql)]);

  it("un COMMIT o un BEGIN en medio de una línea", () => {
    for (const sql of [
      "create schema a; commit; create schema b;",
      "select 1; begin; select 2;",
      "select 1;end;",
    ]) {
      assert.isNotEmpty(faltas(sql), sql);
    }
  });

  it("un COMMIT escondido detrás de un comentario con apóstrofo o con $$", () => {
    assert.isNotEmpty(faltas("-- it's fine\ncommit;\nselect 'x';"));
    assert.isNotEmpty(faltas("-- con $$ adentro\ncommit;\nselect $$x$$;"));
    assert.isNotEmpty(faltas("/* it's */ commit;"));
  });

  it("no confunde con una transacción el begin de un cuerpo con etiqueta de letras y números", () => {
    assert.deepStrictEqual(faltas("do $cuerpo1$\nbegin\n  perform 1;\nend\n$cuerpo1$;"), []);
  });

  it("un texto o un comentario con la palabra commit no es una transacción", () => {
    assert.deepStrictEqual(
      faltas("comment on schema x is 'commit;\nbegin;';\n-- commit;\nselect 1;"),
      [],
    );
  });

  it("una migración no sale del rol de quien migra", () => {
    for (const sql of [
      "reset role;",
      "set role postgres;",
      "set local role postgres;",
      "set session authorization postgres;",
      "reset session authorization;",
      "reset all;",
      "discard all;",
    ]) {
      assert.isNotEmpty(faltas(sql), sql);
    }
  });
});
