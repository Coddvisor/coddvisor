// RNF-PRI-01 y regla 4 (revisor de base, T7): olvidar deja la fila eliminado y
// lo olvidado ya no cambia. El check tercero_nombre_u_olvido no ata olvidado_en
// a estado ni hay disparador: una fila olvidada puede quedar activo (y
// terceros.nombres la devuelve, con el nombre vacío) o recuperar un nombre.
// Hoy ningún rol de la aplicación hace update: se prueba como quien migra,
// para que la primera puerta de olvidar no herede el hueco.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { codigoDeError, enTransaccion } from "./apoyo.ts";
import { baseConTerceros } from "./revisor-terceros-apoyo.ts";
import { enNegocio, type Negocio } from "./talento.ts";

let db: PGlite;
let a: Negocio;
let id: string;
beforeAll(async () => {
  ({ db, a } = await baseConTerceros());
  id = await enNegocio(
    db,
    a,
    async () =>
      (await db.query<{ id: string }>("select tesoreria.rv_anotar('Rosa') as id")).rows[0]
        ?.id as string,
  );
});
afterAll(async () => {
  await db.close();
});

describe("RNF-PRI-01: lo olvidado queda eliminado y ya no cambia", () => {
  it("RNF-PRI-01: no se olvida dejando la fila activo", async () => {
    const codigo = await enTransaccion(db, () =>
      codigoDeError(
        db,
        `update terceros.tercero set olvidado_en = now(), nombre = null, nombre_comparable = null
          where id = $1`,
        [id],
      ),
    );
    assert.isNotNull(codigo, "quedó olvidado y activo");
  });

  it("RNF-PRI-01: un olvidado no recupera su nombre", async () => {
    const codigo = await enTransaccion(db, async () => {
      await db.query(
        `update terceros.tercero set olvidado_en = now(), nombre = null, nombre_comparable = null,
                estado = 'eliminado' where id = $1`,
        [id],
      );
      return codigoDeError(
        db,
        `update terceros.tercero set olvidado_en = null, nombre = 'Rosa', nombre_comparable = 'rosa',
                estado = 'activo' where id = $1`,
        [id],
      );
    });
    assert.isNotNull(codigo, "lo olvidado volvió con su nombre");
  });
});
