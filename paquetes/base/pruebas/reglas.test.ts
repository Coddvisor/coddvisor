// El verificador recorre el catálogo de PostgreSQL y señala lo que rompe las
// reglas de 02-base-de-datos.md. Primero se comprueba que señala lo mal hecho;
// después, que la base de verdad no tiene nada que señalar.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { revisarCatalogo } from "../publico.ts";
import { baseMigrada, enTransaccion, monedasDePrueba, tablaDeCobros } from "./apoyo.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
});
afterAll(async () => {
  await db.close();
});

const consultar = <T>(sql: string) => db.query<T>(sql).then((r) => r.rows);

describe("HAB-05: el verificador de la base", () => {
  it("la base recién migrada no rompe ninguna regla", async () => {
    assert.deepStrictEqual(await revisarCatalogo(consultar), []);
  });

  it("una tabla bien hecha por un módulo tampoco", async () => {
    await enTransaccion(db, async () => {
      await monedasDePrueba(db);
      await tablaDeCobros(db);
      await db.exec(`
        comment on schema prueba is 'Pruebas.';
        comment on table prueba.cobro is 'Un cobro de prueba.';
        ${[
          "tenant_id",
          "id",
          "monto",
          "moneda_codigo",
          "moneda_decimales",
          "creado_en",
          "creado_por",
          "actualizado_en",
          "actualizado_por",
          "version",
        ]
          .map((c) => `comment on column prueba.cobro.${c} is 'x';`)
          .join("\n")}
      `);
      assert.deepStrictEqual(await revisarCatalogo(consultar), []);
    });
  });

  it("señala cada cosa mal hecha, por su regla", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`
        create table public.suelta (id uuid primary key);
        create schema prueba;
        create table prueba.sin_registrar (id uuid primary key, precio numeric(12,2), monto nucleo.importe);
        create function prueba.abierta() returns int language sql as 'select 1';
        grant execute on function prueba.abierta() to public;
        alter role coddvisor_libros bypassrls;
      `);
      const faltas = (await revisarCatalogo(consultar)).join("\n");
      for (const esperada of [
        "public.suelta",
        "prueba.sin_registrar no está registrada",
        "prueba.sin_registrar.precio",
        "prueba.sin_registrar.monto",
        "prueba.abierta",
        "coddvisor_libros",
        "comentario",
      ]) {
        assert.include(faltas, esperada);
      }
    });
  });
});
