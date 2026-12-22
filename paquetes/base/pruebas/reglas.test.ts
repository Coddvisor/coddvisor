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
    assert.deepStrictEqual(await revisarCatalogo(consultar, "talento-comunidad"), []);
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
      assert.deepStrictEqual(await revisarCatalogo(consultar, "talento-comunidad"), []);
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
        create table prueba.de_control (id uuid primary key);
        select nucleo.preparar_tabla('prueba.de_control', 'control');
        create table prueba.de_persona (id uuid primary key, cuenta_id uuid, creado_en timestamptz not null,
          actualizado_en timestamptz not null, version integer not null);
        select nucleo.preparar_tabla('prueba.de_persona', 'persona');
        alter policy aislamiento on prueba.de_persona using (true) with check (true);
      `);
      // Línea por línea: cada regla se comprueba sola, no por un texto que otra falta también trae.
      const faltas = await revisarCatalogo(consultar, "talento-comunidad");
      for (const esperada of [
        "public.suelta: vive en public; cada tabla va en el esquema de su módulo",
        "prueba.sin_registrar: no está registrada: toda tabla pasa por nucleo.preparar_tabla",
        "prueba.sin_registrar.precio: es un número con decimales fuera de un dominio del núcleo",
        "prueba.sin_registrar.monto: es un importe sin su moneda: llame a nucleo.poner_moneda o pase la tabla por nucleo.preparar_tabla",
        "prueba.abierta: no fija search_path = pg_catalog, pg_temp",
        "prueba.abierta: la puede ejecutar cualquiera (PUBLIC)",
        "prueba.abierta: no tiene comentario",
        "coddvisor_libros: es un rol de la aplicación con permisos de más",
        "esquema prueba: no tiene comentario",
        "prueba.sin_registrar.precio: no tiene comentario",
        "prueba.de_control: es de clase control y no figura en la lista cerrada del plano de control (BD-16)",
        "prueba.de_persona: no tiene la seguridad por fila forzada con la política de la clase persona",
      ]) {
        assert.include(faltas, esperada);
      }
    });
  });
});
