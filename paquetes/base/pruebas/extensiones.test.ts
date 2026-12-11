// R10, solicitud 3 (T14): el esquema extensions (02-base-de-datos.md,
// «Extensiones de la base»). Ahí vive lo que trae una extensión, como
// btree_gist, que no es nuestro y no lleva nuestras reglas. Lo demás que se
// ponga ahí es una falta, y ningún rol de la aplicación lo usa.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { revisarCatalogo } from "../publico.ts";
import { EXTENSIONES_DE_LA_BASE } from "../verificador.ts";
import { baseMigrada, enTransaccion } from "./apoyo.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
});
afterAll(async () => {
  await db.close();
});

const consultar = <T>(sql: string) => db.query<T>(sql).then((r) => r.rows);

describe("BD-01: el esquema extensions", () => {
  it("BD-01: btree_gist vive en extensions y la base migrada no tiene faltas", async () => {
    assert.deepStrictEqual(EXTENSIONES_DE_LA_BASE, ["btree_gist"]);
    const r = await db.query<{ esquema: string }>(
      "select n.nspname as esquema from pg_extension e join pg_namespace n on n.oid = e.extnamespace where e.extname = 'btree_gist'",
    );
    assert.equal(r.rows[0]?.esquema, "extensions");
    assert.deepStrictEqual(await revisarCatalogo(consultar), []);
  });

  it("BD-01: una función o una tabla nuestra en extensions es una falta", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`
        create function extensions.atajo() returns integer language sql as 'select 1';
        create table extensions.suelta (id uuid primary key);
      `);
      const faltas = await revisarCatalogo(consultar);
      const texto = "vive en extensions y no la trae una extensión de la lista";
      assert.include(faltas, `extensions.atajo: ${texto}`);
      assert.include(faltas, `extensions.suelta: ${texto}`);
    });
  });

  it("BD-05: extensions no se da a la aplicación ni a PUBLIC para crear", async () => {
    await enTransaccion(db, async () => {
      await db.exec("grant create on schema extensions to coddvisor_app");
      const faltas = await revisarCatalogo(consultar);
      assert.include(faltas, "esquema extensions: deja crear a un rol que no migra");
    });
  });
});
