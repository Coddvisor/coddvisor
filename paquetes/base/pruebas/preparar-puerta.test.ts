// BD-14: toda puerta (función security definer) nace con el rol de puertas de
// su área como dueño, por nucleo.preparar_puerta, en la migración que la crea.
// Así la seguridad por fila vale también detrás de la puerta, aunque quien
// migra se la salte, como el «postgres» de Supabase.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { aplicarMigraciones, listarMigraciones } from "../publico.ts";
import {
  baseMigrada,
  baseVacia,
  codigoDeError,
  crearMigrador,
  enTransaccion,
  MIGRADOR,
} from "./apoyo.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
});
afterAll(async () => {
  await db.close();
});

/** Crea, como quien migra, una función de prueba en el esquema dado. */
async function crear(
  esquema: string,
  como = "security definer set search_path = ''",
): Promise<string> {
  await db.exec(`set local role ${MIGRADOR}`);
  await db.exec(
    `create function ${esquema}.puerta_de_prueba() returns int language sql ${como} as 'select 1'`,
  );
  return `${esquema}.puerta_de_prueba()`;
}

async function estado(firma: string, rol: string) {
  const r = await db.query<{ dueno: string; publico: boolean; crea: boolean }>(
    `select pg_catalog.pg_get_userbyid(p.proowner) as dueno,
            exists (select 1 from pg_catalog.aclexplode(coalesce(p.proacl, pg_catalog.acldefault('f', p.proowner))) x
                     where x.grantee = 0) as publico,
            pg_catalog.has_schema_privilege($2, n.oid, 'create') as crea
       from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid = p.pronamespace
      where p.oid = $1::regprocedure`,
    [firma, rol],
  );
  return r.rows[0];
}

describe("BD-14: nucleo.preparar_puerta le da a cada puerta el dueño de su área", () => {
  for (const [esquema, rol] of [
    ["nucleo", "coddvisor_puertas_nucleo"],
    ["portero", "coddvisor_puertas_nucleo"],
    ["identidad", "coddvisor_puertas_identidad"],
    ["empleo", "coddvisor_puertas_empleo"],
  ] as const) {
    it(`BD-14: una puerta de ${esquema} queda de ${rol}, sin permiso para PUBLIC y sin create en su esquema`, () =>
      enTransaccion(db, async () => {
        const firma = await crear(esquema);
        await db.exec(`grant execute on function ${firma} to public`);
        await db.query("select nucleo.preparar_puerta($1::regprocedure)", [firma]);
        assert.deepEqual(await estado(firma, rol), { dueno: rol, publico: false, crea: false });
      }));
  }

  it("BD-14: después, quien migra la reemplaza con create or replace y el dueño no cambia", () =>
    enTransaccion(db, async () => {
      const firma = await crear("empleo");
      await db.query("select nucleo.preparar_puerta($1::regprocedure)", [firma]);
      await db.exec(
        `create or replace function empleo.puerta_de_prueba() returns int language sql security definer set search_path = '' as 'select 2'`,
      );
      assert.strictEqual(
        (await estado(firma, "coddvisor_puertas_empleo"))?.dueno,
        "coddvisor_puertas_empleo",
      );
    }));

  it("BD-14: una función que no es security definer no es puerta: CV096", () =>
    enTransaccion(db, async () => {
      const firma = await crear("empleo", "set search_path = ''");
      assert.strictEqual(
        await codigoDeError(db, "select nucleo.preparar_puerta($1::regprocedure)", [firma]),
        "CV096",
      );
    }));

  it("BD-14: una puerta cuyo search_path no está vacío no se prepara: CV096", () =>
    enTransaccion(db, async () => {
      const firma = await crear("empleo", "security definer set search_path = pg_catalog");
      assert.strictEqual(
        await codigoDeError(db, "select nucleo.preparar_puerta($1::regprocedure)", [firma]),
        "CV096",
      );
    }));

  it("BD-14: una puerta de un esquema sin rol de puertas no se prepara: CV097", () =>
    enTransaccion(db, async () => {
      const firma = await crear("configuracion");
      assert.strictEqual(
        await codigoDeError(db, "select nucleo.preparar_puerta($1::regprocedure)", [firma]),
        "CV097",
      );
    }));

  it("BD-14: la aplicación no puede llamar a preparar_puerta", () =>
    enTransaccion(db, async () => {
      await db.exec("set local role coddvisor_app");
      assert.strictEqual(
        await codigoDeError(
          db,
          "select nucleo.preparar_puerta('nucleo.tenant_actual()'::regprocedure)",
        ),
        "42501",
      );
    }));
});

describe("BD-14: los roles de puertas son del clúster", () => {
  it("BD-14: si uno ya existe con permisos de más, la migración frena con CV028", async () => {
    const vacia = await baseVacia();
    await crearMigrador(vacia);
    await vacia.exec("create role coddvisor_puertas_empleo login;");
    let codigo: unknown;
    try {
      await aplicarMigraciones((sql) => vacia.exec(sql), await listarMigraciones(), MIGRADOR);
    } catch (e) {
      codigo = ((e as Error).cause as { code?: unknown } | undefined)?.code;
    }
    assert.strictEqual(codigo, "CV028");
    await vacia.close();
  });

  it("BD-14: si uno ya existe y recibe el rol de otro, también frena con CV028: heredaría sus permisos", async () => {
    const vacia = await baseVacia();
    await crearMigrador(vacia);
    await vacia.exec(
      "create role prueba_todopoderoso nologin bypassrls; create role coddvisor_puertas_identidad nologin; grant prueba_todopoderoso to coddvisor_puertas_identidad;",
    );
    let codigo: unknown;
    try {
      await aplicarMigraciones((sql) => vacia.exec(sql), await listarMigraciones(), MIGRADOR);
    } catch (e) {
      codigo = ((e as Error).cause as { code?: unknown } | undefined)?.code;
    }
    assert.strictEqual(codigo, "CV028");
    await vacia.close();
  });
});
