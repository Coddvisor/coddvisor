// R10, solicitud 3 (T14): el esquema extensions (02-base-de-datos.md,
// «Extensiones de la base»). Ahí vive lo que trae una extensión, como
// btree_gist, que no es nuestro y no lleva nuestras reglas. Lo nuestro que se
// ponga ahí sin que lo traiga una extensión es una falta, lo de un
// superusuario (como las funciones propias de Supabase) no, y ningún rol de la
// aplicación crea ahí.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { revisarCatalogo } from "../publico.ts";
import { EXTENSIONES_DE_LA_BASE } from "../verificador.ts";
import { baseMigrada, comoRol, enTransaccion, MIGRADOR } from "./apoyo.ts";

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
    assert.deepStrictEqual(await revisarCatalogo(consultar, "talento-comunidad"), []);
  });

  it("BD-01: lo nuestro en extensions que no trae una extensión es una falta", async () => {
    await enTransaccion(db, async () => {
      await comoRol(db, MIGRADOR);
      await db.exec(`
        create function extensions.atajo() returns integer language sql as 'select 1';
        create table extensions.suelta (id uuid primary key);
        create type extensions.color as enum ('rojo');
        create domain extensions.monto as double precision;
        create type extensions.par as (a integer, b integer);
      `);
      const faltas = await revisarCatalogo(consultar, "talento-comunidad");
      const texto = "vive en extensions y no la trae una extensión de la lista";
      for (const nombre of ["atajo", "suelta", "color", "monto", "par"])
        assert.include(faltas, `extensions.${nombre}: ${texto}`);
    });
  });

  it("BD-01: lo que un superusuario puso en extensions, como Supabase, no es nuestro", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`
        create function extensions.funcion_del_proveedor() returns integer language sql as 'select 1';
        grant create on schema extensions to ${MIGRADOR};
      `);
      assert.deepStrictEqual(await revisarCatalogo(consultar, "talento-comunidad"), []);
    });
  });

  it("BD-05: extensions no se da a la aplicación ni a PUBLIC para crear", async () => {
    await enTransaccion(db, async () => {
      await db.exec("grant create on schema extensions to coddvisor_app");
      const faltas = await revisarCatalogo(consultar, "talento-comunidad");
      assert.include(
        faltas,
        "esquema extensions: deja crear a la aplicación, a un rol de puertas o a PUBLIC",
      );
      await db.exec("revoke create on schema extensions from coddvisor_app");
      await db.exec("grant create on schema extensions to public");
      const conPublic = await revisarCatalogo(consultar, "talento-comunidad");
      assert.include(
        conPublic,
        "esquema extensions: deja crear a la aplicación, a un rol de puertas o a PUBLIC",
      );
    });
  });
});
