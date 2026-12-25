// R43, T2 (RF-TAL-51): con cuántos días un aviso está «por vencer». Es una política de Talento, con fecha: cinco de
// fábrica, en todo país, y la lee el servidor con el rol de la aplicación.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, enTransaccion } from "./apoyo.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
}, 180_000);
afterAll(async () => {
  await db.close();
});

const dias = async (pais: string) =>
  (await db.query<{ n: number }>("select empleo.dias_por_vencer($1) as n", [pais])).rows[0]?.n;

describe("RF-TAL-51: los días de «Por vencer»", () => {
  it("RF-TAL-51: de fábrica son cinco, en cualquier país, y los lee la aplicación", async () => {
    await db.exec("begin");
    try {
      await comoRol(db, "coddvisor_app");
      assert.strictEqual(await dias("PE"), 5);
      assert.strictEqual(await dias("CO"), 5);
    } finally {
      await db.exec("rollback");
    }
  });

  it("RF-TAL-51: la fila de un país manda sobre la de todos", async () => {
    await db.exec("begin");
    try {
      await db.query(
        `insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente)
           values (gen_random_uuid(), 'CO', 'talento.dias_por_vencer', current_date - 1, 3, 'prueba')`,
      );
      assert.strictEqual(await dias("CO"), 3);
      assert.strictEqual(await dias("PE"), 5);
    } finally {
      await db.exec("rollback");
    }
  });

  it("RF-TAL-51: cero o un número negativo se rechaza", async () => {
    for (const valor of [0, -1])
      assert.strictEqual(
        await enTransaccion(db, () =>
          codigoDeError(
            db,
            `insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente)
               values (gen_random_uuid(), null, 'talento.dias_por_vencer', '2030-01-01', $1, 'prueba')`,
            [valor],
          ),
        ),
        "23514",
      );
  });
});
