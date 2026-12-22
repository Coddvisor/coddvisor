// RF-TAL-10 y RF-TAL-16: las reglas de 02 en las tablas de control de Talento
// R3 (sus sellos, BD-09) y en el verificador (lo de una persona no se borra,
// BD-18). Vienen de la revisión de base de R3.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { revisarCatalogo } from "../publico.ts";
import { baseMigrada, enTransaccion } from "./apoyo.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
});
afterAll(async () => {
  await db.close();
});

const SELLOS = ["creado_en", "creado_por", "actualizado_en", "actualizado_por", "version"];

describe("RF-TAL-10 y RF-TAL-16: sellos y candados de las tablas de Talento", () => {
  // control.membresia_de_cuenta la edita su disparador (on conflict do update) y
  // control.postulacion_vista la edita olvidar_persona: las dos se editan.
  it("RF-TAL-10 y RF-TAL-16 (BD-09): las tablas de control de R3 que se editan llevan sus cinco sellos", async () => {
    const faltan: string[] = [];
    for (const tabla of ["membresia_de_cuenta", "postulacion_vista"]) {
      const cols = (
        await db.query<{ c: string }>(
          "select column_name as c from information_schema.columns where table_schema = 'control' and table_name = $1",
          [tabla],
        )
      ).rows.map((f) => f.c);
      for (const s of SELLOS) if (!cols.includes(s)) faltan.push(`control.${tabla}.${s}`);
    }
    assert.deepStrictEqual(faltan, []);
  });

  it("RF-TAL-16 (BD-18): el verificador señala una tabla de la persona que se puede borrar o vaciar", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`
        create schema prueba;
        comment on schema prueba is 'Pruebas.';
        grant usage on schema prueba to coddvisor_app, coddvisor_libros;
        create table prueba.nota (
          id uuid not null,
          cuenta_id uuid,
          creado_en timestamptz not null,
          actualizado_en timestamptz not null,
          version integer not null,
          constraint nota_pkey primary key (id)
        );
        select nucleo.preparar_tabla('prueba.nota', 'persona');
        comment on table prueba.nota is 'Una nota de prueba.';
        comment on column prueba.nota.id is 'UUIDv7.';
        comment on column prueba.nota.cuenta_id is 'La cuenta.';
        comment on column prueba.nota.creado_en is 'Cuándo.';
        comment on column prueba.nota.actualizado_en is 'Cuándo.';
        comment on column prueba.nota.version is 'Versión.';
        comment on column prueba.nota.estado is 'Estado.';
      `);
      const consultar = <T>(sql: string) => db.query<T>(sql).then((r) => r.rows);
      const antes = (await revisarCatalogo(consultar, "talento-comunidad")).filter((f) =>
        f.startsWith("prueba."),
      );
      assert.deepStrictEqual(
        antes,
        [],
        "control de la prueba: la tabla bien hecha no tiene faltas",
      );
      await db.exec(
        "drop trigger sin_borrar on prueba.nota; drop trigger sin_vaciar on prueba.nota;",
      );
      const despues = (await revisarCatalogo(consultar, "talento-comunidad")).filter((f) =>
        f.startsWith("prueba."),
      );
      assert.isNotEmpty(
        despues,
        "una tabla de la persona sin sin_borrar ni sin_vaciar pasa el verificador",
      );
    });
  });
});
