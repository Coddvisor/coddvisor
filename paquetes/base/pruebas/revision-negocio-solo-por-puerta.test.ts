// Revisión adversaria de 2734c12d (BD-05, NEGOCIO_SOLO_POR_PUERTA).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { revisarCatalogo } from "../publico.ts";
import { NEGOCIO_SOLO_POR_PUERTA } from "../verificador.ts";
import { baseMigrada, enTransaccion, monedasDePrueba, tablaDeCobros } from "./apoyo.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
});
afterAll(async () => {
  await db.close();
});
const consultar = <T>(sql: string) => db.query<T>(sql).then((r) => r.rows);
const faltas = async () => (await revisarCatalogo(consultar, "talento-comunidad")).join("\n");

describe("BD-05: NEGOCIO_SOLO_POR_PUERTA en el verificador", () => {
  it("control: la base migrada no tiene faltas", async () => {
    assert.strictEqual(await faltas(), "");
  });

  it("control: si la aplicación recupera insert o update en una tabla de la lista, se señala", async () => {
    await enTransaccion(db, async () => {
      await db.exec("grant insert, update on table nucleo.empresa to coddvisor_app");
      assert.include(await faltas(), "nucleo.empresa: coddvisor_app tiene INSERT,SELECT,UPDATE");
    });
  });

  it("una entrada de la lista que ya no es una tabla de negocio se señala (como CONTROL_QUE_APUNTA_FUERA y APERTURAS_SIN_NEGOCIO)", async () => {
    const lista = NEGOCIO_SOLO_POR_PUERTA as Record<string, string>;
    lista["nucleo.no_existe"] = "una tabla que se fue";
    try {
      assert.include(await faltas(), "nucleo.no_existe");
    } finally {
      delete lista["nucleo.no_existe"];
    }
  });

  it("una tabla de otra clase en la lista se señala", async () => {
    const lista = NEGOCIO_SOLO_POR_PUERTA as Record<string, string>;
    lista["nucleo.moneda"] = "un catálogo puesto por error";
    try {
      assert.include(await faltas(), "nucleo.moneda");
    } finally {
      delete lista["nucleo.moneda"];
    }
  });

  it("control: una tabla nueva de negocio fuera de la lista recibe insert y update de su clase", async () => {
    await enTransaccion(db, async () => {
      await monedasDePrueba(db);
      await tablaDeCobros(db);
      const r = await db.query<{ p: string }>(
        `select string_agg(privilege_type, ',' order by privilege_type) as p
           from information_schema.role_table_grants
          where table_schema = 'prueba' and table_name = 'cobro' and grantee = 'coddvisor_app'`,
      );
      assert.strictEqual(r.rows[0]?.p, "INSERT,SELECT,UPDATE");
      assert.notInclude(await faltas(), "prueba.cobro: coddvisor_app");
    });
  });
});
