// RF-TAL-54: las listas de la ficha del negocio y sus tres datos con fecha (R46, T2).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import talento from "../../textos/catalogo/es-PE/talento.json" with { type: "json" };
import { baseMigrada, codigoDeError, enTransaccion } from "./apoyo.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
});
afterAll(async () => {
  await db.close();
});

const CATALOGOS = ["giro_del_negocio", "tamano_del_negocio", "motivo_de_la_ficha"] as const;
const TEXTOS: Readonly<Record<string, string>> = talento;

describe("RF-TAL-54: los catálogos de la ficha del negocio", () => {
  it.each(CATALOGOS)("RF-TAL-54: en %s, cada opción tiene su texto", async (tabla) => {
    const { rows } = await db.query<{ codigo: string; clave: string }>(
      `select codigo, clave_de_texto as clave from empleo.${tabla} where estado = 'activo' order by orden`,
    );
    assert.isNotEmpty(rows);
    for (const f of rows) assert.isString(TEXTOS[f.clave], `${tabla}.${f.codigo}: ${f.clave}`);
  });

  it("RF-TAL-54: «Otro» está en la lista y el público no lo lee; lo demás, sí", async () => {
    const { rows } = await db.query<{ codigo: string }>(
      "select codigo from empleo.giro_del_negocio where not se_muestra",
    );
    assert.deepStrictEqual(rows, [{ codigo: "otro" }]);
  });

  it("RF-TAL-54: la aplicación lee las listas y no las cambia", async () => {
    await enTransaccion(db, async () => {
      await db.exec("set local role coddvisor_app");
      for (const tabla of CATALOGOS) {
        assert.isNull(await codigoDeError(db, `select codigo from empleo.${tabla}`));
        assert.strictEqual(
          await codigoDeError(db, `update empleo.${tabla} set orden = 9`),
          "42501",
          tabla,
        );
      }
    });
  });

  it("RF-TAL-54: los tres datos valen para todo país, y ninguno puede ser cero", async () => {
    const claves = {
      "talento.letras_de_la_frase": 160,
      "talento.letras_del_nombre_del_negocio": 120,
      "talento.dias_de_cambios_de_la_ficha": 180,
    };
    for (const [clave, valor] of Object.entries(claves)) {
      const { rows } = await db.query<{ v: number }>(
        "select empleo.politica_de_hoy('ZZ', $1) as v",
        [clave],
      );
      assert.strictEqual(rows[0]?.v, valor, clave);
      await enTransaccion(db, async () => {
        for (const mal of [0, 10001])
          assert.strictEqual(
            await codigoDeError(
              db,
              "insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values (gen_random_uuid(), 'XA', $1, '2027-01-01', $2, 'prueba')",
              [clave, mal],
            ),
            "23514",
            `${clave} = ${mal}`,
          );
      });
    }
  });
});
