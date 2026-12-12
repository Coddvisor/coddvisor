// La base de las pruebas es la misma de Supabase, y la migración se aplica sin
// superusuario, como en la base real.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { aplicarMigraciones, listarMigraciones } from "../publico.ts";
import { baseMigrada, baseVacia, crearMigrador, MIGRADOR } from "./apoyo.ts";

describe("HAB-05: la base de las pruebas", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await baseMigrada();
  });
  afterAll(async () => {
    await db.close();
  });

  it("es PostgreSQL 17, el de Supabase: la 18 acepta lo que la 17 rechaza", async () => {
    const r = await db.query<{ version: string }>("select version()");
    assert.match(r.rows[0]?.version ?? "", /^PostgreSQL 17\./);
  });

  it("los roles de la aplicación no saltan la seguridad por fila ni entran solos", async () => {
    const r = await db.query<{
      rolname: string;
      rolsuper: boolean;
      rolbypassrls: boolean;
      rolcanlogin: boolean;
    }>(
      "select rolname, rolsuper, rolbypassrls, rolcanlogin from pg_roles where rolname like 'coddvisor%' order by 1",
    );
    assert.deepStrictEqual(r.rows, [
      { rolname: "coddvisor_app", rolsuper: false, rolbypassrls: false, rolcanlogin: false },
      {
        rolname: "coddvisor_autenticacion",
        rolsuper: false,
        rolbypassrls: false,
        rolcanlogin: false,
      },
      { rolname: "coddvisor_libros", rolsuper: false, rolbypassrls: false, rolcanlogin: false },
      {
        rolname: "coddvisor_puertas_configuracion",
        rolsuper: false,
        rolbypassrls: false,
        rolcanlogin: false,
      },
      {
        rolname: "coddvisor_puertas_contabilidad",
        rolsuper: false,
        rolbypassrls: false,
        rolcanlogin: false,
      },
      {
        rolname: "coddvisor_puertas_empleo",
        rolsuper: false,
        rolbypassrls: false,
        rolcanlogin: false,
      },
      {
        rolname: "coddvisor_puertas_identidad",
        rolsuper: false,
        rolbypassrls: false,
        rolcanlogin: false,
      },
      {
        rolname: "coddvisor_puertas_nucleo",
        rolsuper: false,
        rolbypassrls: false,
        rolcanlogin: false,
      },
      {
        rolname: "coddvisor_puertas_terceros",
        rolsuper: false,
        rolbypassrls: false,
        rolcanlogin: false,
      },
      {
        rolname: "coddvisor_puertas_tesoreria",
        rolsuper: false,
        rolbypassrls: false,
        rolcanlogin: false,
      },
      { rolname: "coddvisor_trabajos", rolsuper: false, rolbypassrls: false, rolcanlogin: false },
    ]);
  });
});

describe("HAB-05: los roles son del clúster", () => {
  it("si ya existen sin permisos de más, la migración pasa", async () => {
    const db = await baseVacia();
    await crearMigrador(db);
    await db.exec("create role coddvisor_app nologin; create role coddvisor_libros nologin;");
    await aplicarMigraciones((sql) => db.exec(sql), await listarMigraciones(), MIGRADOR);
    await db.close();
  });

  it("si uno ya existe con permisos de más, frena con CV028", async () => {
    const db = await baseVacia();
    await crearMigrador(db);
    await db.exec("create role coddvisor_app nologin bypassrls;");
    let codigo: unknown;
    try {
      await aplicarMigraciones((sql) => db.exec(sql), await listarMigraciones(), MIGRADOR);
    } catch (e) {
      codigo = ((e as Error).cause as { code?: unknown } | undefined)?.code;
    }
    assert.strictEqual(codigo, "CV028");
    await db.close();
  });
});
