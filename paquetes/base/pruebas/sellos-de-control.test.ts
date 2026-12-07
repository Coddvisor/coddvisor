// RNF-INT-02 (BD-09): una tabla de control que alguien edita lleva sus sellos
// (creado_en, creado_por, actualizado_en, actualizado_por, version) y los pone
// la base, no el programa. Better Auth edita control.cuenta, sesion,
// proveedor_cuenta y verificacion (revisión adversaria de R1).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, cuentaDePrueba, enTransaccion } from "./apoyo.ts";

const SELLOS = ["creado_en", "creado_por", "actualizado_en", "actualizado_por", "version"];

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
});
afterAll(async () => {
  await db.close();
});

describe("RNF-INT-02: las tablas de control que se editan llevan sus sellos", () => {
  it("RNF-INT-02: toda tabla de control con update para un rol lleva los cinco sellos", async () => {
    const editadas = (
      await db.query<{ t: string }>(
        `select distinct r.esquema || '.' || r.tabla as t
           from nucleo.tabla_registrada r
           join information_schema.role_table_grants g
             on g.table_schema = r.esquema and g.table_name = r.tabla
          where r.clase = 'control' and g.privilege_type = 'UPDATE'
            and g.grantee in ('coddvisor_app', 'coddvisor_libros', 'coddvisor_autenticacion')
          order by 1`,
      )
    ).rows.map((f) => f.t);
    assert.isNotEmpty(editadas);
    const faltan: string[] = [];
    for (const t of editadas) {
      const [esquema, tabla] = t.split(".");
      const cols = (
        await db.query<{ c: string }>(
          "select column_name as c from information_schema.columns where table_schema = $1 and table_name = $2",
          [esquema, tabla],
        )
      ).rows.map((f) => f.c);
      for (const s of SELLOS) if (!cols.includes(s)) faltan.push(`${t}.${s}`);
    }
    assert.deepStrictEqual(faltan, [], "BD-09: les faltan sellos");
  });

  it("RNF-INT-02: Better Auth no falsea creado_en ni actualizado_en, y version sube", async () => {
    await enTransaccion(db, async () => {
      const id = await cuentaDePrueba(db);
      await db.exec("set local role coddvisor_autenticacion");
      await db.query(
        "update control.cuenta set nombre = 'Otro', creado_en = '2000-01-01', actualizado_en = '2000-01-01', version = 40 where id = $1",
        [id],
      );
      const r = (
        await db.query<{ creado: boolean; actualizado: boolean; version: number }>(
          "select creado_en > '2001-01-01' as creado, actualizado_en > '2001-01-01' as actualizado, version from control.cuenta where id = $1",
          [id],
        )
      ).rows[0];
      assert.deepStrictEqual(r, { creado: true, actualizado: true, version: 2 });
    });
  });
});
