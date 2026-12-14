// RNF-PRI-01 (revisor de base, T7): CV160 dice «el nombre no tiene nada que se
// vea», pero nombre_limpio solo junta los espacios que \s conoce con el ctype
// de la base (C.UTF-8): el espacio de no separación, el de ancho cero, la
// marca BOM y los de control pasan como nombre, y «Juan<NBSP>Pérez» es otro
// tercero que «Juan Pérez».
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { codigoDeError } from "./apoyo.ts";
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

const anotar = (nombre: string) =>
  enNegocio(
    db,
    a,
    async () =>
      (await db.query<{ id: string }>("select tesoreria.rv_anotar($1) as id", [nombre])).rows[0]
        ?.id,
  );

describe("RNF-PRI-01: un nombre sin nada que se vea no se anota", () => {
  for (const [que, nombre] of [
    ["espacio de no separación", " "],
    ["espacio de ancho cero", "​"],
    ["marca BOM", "﻿"],
    ["carácter de control", "\u0001"],
  ] as const) {
    it(`RNF-PRI-01: ${que} solo es CV160`, async () => {
      const codigo = await enNegocio(db, a, () =>
        codigoDeError(db, "select tesoreria.rv_anotar($1)", [nombre]),
      );
      assert.equal(codigo, "CV160");
    });
  }

  it("RNF-PRI-01: un espacio de no separación cuenta como espacio al comparar", async () => {
    const normal = await anotar("Juan Pérez");
    const conNbsp = await anotar("Juan Pérez");
    assert.equal(conNbsp, normal, "el mismo nombre quedó como dos terceros");
  });
});
