// RNF-PRI-01 (revisor de base, T7): los nombres salen solo por las puertas de
// tesorería, que revisan el permiso. Hoy terceros.tercero es custodia sin
// estar en CUSTODIA_SIN_LECTURA: la aplicación (cualquier integrante) y el rol
// de los libros la leen con un select, también los nombres eliminados y su
// forma comparable, y sin el límite de 10 de sugerir.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { codigoDeError } from "./apoyo.ts";
import { baseConTerceros } from "./revisor-terceros-apoyo.ts";
import { enNegocio, type Negocio } from "./talento.ts";

let db: PGlite;
let a: Negocio;
beforeAll(async () => {
  ({ db, a } = await baseConTerceros());
  await enNegocio(db, a, () => db.query("select tesoreria.rv_anotar('Doña Rosa Pérez')"));
});
afterAll(async () => {
  await db.close();
});

describe("RNF-PRI-01: el nombre de un tercero no se lee directo", () => {
  it("RNF-PRI-01: la aplicación no lee terceros.tercero con un select", async () => {
    const codigo = await enNegocio(db, a, () =>
      codigoDeError(db, "select nombre, nombre_comparable from terceros.tercero"),
    );
    assert.equal(codigo, "42501", "la aplicación leyó los nombres sin pasar por la puerta");
  });

  it("RNF-PRI-01: ni la aplicación ni el rol de los libros tienen select en la tabla", async () => {
    const r = await db.query<{ rol: string; puede: boolean }>(
      `select r as rol, has_table_privilege(r, 'terceros.tercero', 'select') as puede
         from unnest(array['coddvisor_app', 'coddvisor_libros']) r order by 1`,
    );
    assert.deepEqual(
      r.rows.filter((f) => f.puede).map((f) => f.rol),
      [],
    );
  });
});
