// RNF-PRO-05 (R9, T34): la siembra del Perú que corre el
// migrador al terminar. migrar.ts la llama con «ejecutar» = ejecutor.consultar,
// y en postgres.js (conexion-de-talento.ts) cada consultar es una sentencia en
// su propia transacción: no hay una transacción que envuelva la siembra.
import { createHash } from "node:crypto";
import { leerCandado, migracionesDe, migrar } from "@coddvisor/base";
import { baseMigrada } from "@coddvisor/base/pruebas";
import { sembrarPeru } from "@coddvisor/pais-pe";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
}, 120_000);
afterAll(async () => {
  await db?.close();
});

const n = async (sql: string) => Number((await db.query<{ n: string }>(sql)).rows[0]?.n);

describe("estado imposible: un país a medias tras una caída en medio de la siembra", () => {
  it("si la conexión se cae después de la moneda y los parámetros, la base no queda con un país sin sus medios de cobro", async () => {
    // La base ya está al día: se anota cada migración con su huella, como lo deja el migrador.
    const candado = await leerCandado("talento-comunidad");
    for (const m of await migracionesDe("talento-comunidad"))
      await db.query(
        "insert into control.migracion_aplicada (nombre, huella) values ($1, decode($2, 'hex'))",
        [m.nombre, createHash("sha256").update(m.sql).digest("hex")],
      );
    const ejecutor = {
      async consultar(sql: string, params: readonly unknown[] = []) {
        // Como la conexión de postgres.js: cada sentencia sale sola, y la de los medios se cae.
        if (sql.includes("tesoreria.medio_de_fabrica")) throw new Error("se cayó la conexión");
        const r = await db.query<unknown[]>(sql, [...params], { rowMode: "array" });
        return r.rows.map((fila) => fila.map((v) => (v === null ? null : String(v))));
      },
      async aplicar(guion: string) {
        await db.exec(guion);
      },
    };
    let cayo = false;
    try {
      await migrar({
        migraciones: await migracionesDe("talento-comunidad"),
        candado,
        ejecutor,
        sembrar: sembrarPeru,
        informar: () => {},
      });
    } catch {
      cayo = true;
    }
    assert.ok(cayo, "la siembra debía caerse");
    const monedas = await n("select count(*) as n from nucleo.moneda where codigo = 'PEN'");
    const parametros = await n(
      "select count(*) as n from nucleo.parametro_legal where pais_codigo = 'PE'",
    );
    const medios = await n(
      "select count(*) as n from tesoreria.medio_de_fabrica where pais_codigo = 'PE'",
    );
    // Todo o nada: o está la moneda con sus parámetros y sus medios, o no está ninguno.
    assert.ok(
      (monedas > 0 && parametros > 0 && medios > 0) ||
        (monedas === 0 && parametros === 0 && medios === 0),
      `país a medias: ${monedas} moneda(s), ${parametros} parámetro(s), ${medios} medio(s)`,
    );
  });
});
