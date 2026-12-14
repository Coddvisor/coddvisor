// RNF-PRI-01 (revisor de base, T7): sugerir busca por el rango
// [prefijo, prefijo || chr(1114111)). Un nombre que sigue al prefijo con
// U+10FFFF (válido en text) queda fuera, aunque empieza así.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseConTerceros } from "./revisor-terceros-apoyo.ts";
import { enNegocio, type Negocio } from "./talento.ts";

let db: PGlite;
let a: Negocio;
beforeAll(async () => {
  ({ db, a } = await baseConTerceros());
});
afterAll(async () => {
  await db.close();
});

describe("RNF-PRI-01: sugerir trae todo lo que empieza así", () => {
  it("RNF-PRI-01: un nombre con U+10FFFF después del prefijo también sale", async () => {
    const nombre = "Ab\u{10FFFF}z";
    await enNegocio(db, a, () => db.query("select tesoreria.rv_anotar($1)", [nombre]));
    const r = await enNegocio(db, a, () =>
      db.query<{ nombre: string }>("select nombre from tesoreria.rv_sugerir('ab')"),
    );
    assert.include(
      r.rows.map((f) => f.nombre),
      nombre,
    );
  });
});
