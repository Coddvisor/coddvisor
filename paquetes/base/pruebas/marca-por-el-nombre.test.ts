// RNF-PRI-06 (BD-13): una columna cuyo nombre sugiere un dato de una persona
// (un celular, un correo, una dirección) dice en su comentario si lo es. Sin
// esa marca, el inventario de datos personales no la ve: lee solo
// [personal] y [sensible]. La regla ya existía en sistema/
// (sistema/base-de-datos/verificador/reglas.mjs, BD-13) y el monorepo no la
// tenía (plan de R21, fila 17).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { type Base, revisarCatalogo } from "../publico.ts";
import { baseMigrada, enTransaccion } from "./apoyo.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
});
afterAll(async () => {
  await db.close();
});

const BASES: readonly Base[] = ["talento-comunidad", "gestion"];

const consultar = <T>(sql: string) => db.query<T>(sql).then((r) => r.rows);

const FALTA =
  "su nombre sugiere un dato de una persona: su comentario empieza con [personal] o [sensible], o con [no personal] si no lo es (BD-13)";

describe("RNF-PRI-06: la marca por el nombre de la columna", () => {
  it("RNF-PRI-06: una columna con nombre de dato personal y sin marca sale señalada", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`
        create schema prueba;
        comment on schema prueba is 'Pruebas.';
        create table prueba.contacto (id uuid primary key, celular text, correo text);
        comment on table prueba.contacto is 'Un contacto de prueba.';
        comment on column prueba.contacto.id is 'Su identificador.';
        comment on column prueba.contacto.celular is 'El número para escribirle.';
      `);
      const faltas = await revisarCatalogo(consultar, "talento-comunidad");
      assert.include(faltas, `prueba.contacto.celular: ${FALTA}`);
      // Sin ningún comentario, la falta es doble: no explica qué guarda y
      // tampoco dice si es de una persona.
      assert.include(faltas, `prueba.contacto.correo: ${FALTA}`);
    });
  });

  it("RNF-PRI-06: la marca [personal], [sensible] o [no personal] la deja pasar", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`
        create schema prueba;
        create table prueba.contacto (id uuid primary key, direccion text, telefono text, email text, nombre text);
        comment on column prueba.contacto.direccion is '[personal] Dónde vive.';
        comment on column prueba.contacto.telefono is '[sensible] El número de su consulta médica.';
        comment on column prueba.contacto.email is '[no personal] El buzón de ventas de la empresa.';
        comment on column prueba.contacto.nombre is 'Cómo se llama el contacto.';
      `);
      const faltas = await revisarCatalogo(consultar, "talento-comunidad");
      for (const columna of ["direccion", "telefono", "email"]) {
        assert.notInclude(faltas, `prueba.contacto.${columna}: ${FALTA}`);
      }
      // «nombre» no está en la lista: el nombre de un negocio o de un local no
      // siempre es el de una persona. Esa columna se marca a mano, y la
      // pregunta de 06-antes-de-unir.md la pide en la revisión.
      assert.notInclude(faltas, `prueba.contacto.nombre: ${FALTA}`);
    });
  });

  it.each(BASES)(
    "RNF-PRI-06: ninguna columna de la base %s sale señalada",
    async (base) => {
      const la = await baseMigrada(base);
      try {
        const faltas = await revisarCatalogo(
          <T>(sql: string) => la.query<T>(sql).then((r) => r.rows),
          base,
        );
        assert.deepStrictEqual(
          faltas.filter((f) => f.endsWith(FALTA)),
          [],
        );
      } finally {
        await la.close();
      }
    },
    300_000,
  );
});
