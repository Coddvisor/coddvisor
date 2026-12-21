// BD-14: toda puerta (función security definer) nace con el rol de puertas de
// su área como dueño, por nucleo.preparar_puerta, en la migración que la crea.
// Así la seguridad por fila vale también detrás de la puerta, aunque quien
// migra se la salte, como el «postgres» de Supabase.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { aplicarMigraciones, migracionesDe } from "../publico.ts";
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
  como = "security definer set search_path = pg_catalog, pg_temp",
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
    ["tesoreria", "coddvisor_puertas_tesoreria"],
    ["configuracion", "coddvisor_puertas_configuracion"],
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
        `create or replace function empleo.puerta_de_prueba() returns int language sql security definer set search_path = pg_catalog, pg_temp as 'select 2'`,
      );
      assert.strictEqual(
        (await estado(firma, "coddvisor_puertas_empleo"))?.dueno,
        "coddvisor_puertas_empleo",
      );
    }));

  it("BD-14: una función que no es security definer no es puerta: CV096", () =>
    enTransaccion(db, async () => {
      const firma = await crear("empleo", "set search_path = pg_catalog, pg_temp");
      assert.strictEqual(
        await codigoDeError(db, "select nucleo.preparar_puerta($1::regprocedure)", [firma]),
        "CV096",
      );
    }));

  // El vacío buscaba los tipos primero en pg_temp (pruebas/tipos-temporales.test.ts), y el valor
  // entre comillas es un solo esquema llamado «pg_catalog, pg_temp»: pg_temp volvería a ir primero.
  for (const [cual, valor] of [
    ["vacío", "''"],
    ["solo pg_catalog", "pg_catalog"],
    ["con pg_temp primero", "pg_temp, pg_catalog"],
    ["entre comillas, como un solo esquema", "'pg_catalog, pg_temp'"],
  ] as const) {
    it(`BD-14: una puerta con el search_path ${cual} no se prepara: CV096`, () =>
      enTransaccion(db, async () => {
        const firma = await crear("empleo", `security definer set search_path = ${valor}`);
        assert.strictEqual(
          await codigoDeError(db, "select nucleo.preparar_puerta($1::regprocedure)", [firma]),
          "CV096",
        );
      }));
  }

  it("BD-14: una puerta de un esquema sin rol de puertas no se prepara: CV097", () =>
    enTransaccion(db, async () => {
      const firma = await crear("control");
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

/**
 * Aplica las migraciones a una base nueva, con `preparar` corrido antes de la
 * migración que crea los roles de puertas (después de las demás si `despues`
 * es verdadero, porque un permiso sobre una tabla pide que la tabla exista), y
 * devuelve el código del error con que frenó, o undefined.
 */
async function codigoAlMigrar(preparar: string, despues = false): Promise<unknown> {
  const vacia = await baseVacia();
  await crearMigrador(vacia);
  const todas = await migracionesDe("talento-comunidad");
  const antes = todas.filter((m) => m.nombre < "20261215090000");
  const resto = todas.filter((m) => m.nombre >= "20261215090000");
  let codigo: unknown;
  try {
    if (despues) await aplicarMigraciones((sql) => vacia.exec(sql), antes, MIGRADOR);
    await vacia.exec(preparar);
    await aplicarMigraciones((sql) => vacia.exec(sql), despues ? resto : todas, MIGRADOR);
  } catch (e) {
    codigo = ((e as Error).cause as { code?: unknown } | undefined)?.code;
  }
  await vacia.close();
  return codigo;
}

describe("BD-14: los roles de puertas son del clúster", () => {
  it("BD-14: si uno ya existe con permisos de más, la migración frena con CV028", async () =>
    assert.strictEqual(
      await codigoAlMigrar("create role coddvisor_puertas_empleo login;"),
      "CV028",
    ));

  it("BD-14: lo mismo el de configuracion, que nace después: CV028", async () =>
    assert.strictEqual(
      await codigoAlMigrar("create role coddvisor_puertas_configuracion login;"),
      "CV028",
    ));

  it("BD-14: si uno ya existe y recibe el rol de otro, también frena con CV028: heredaría sus permisos", async () =>
    assert.strictEqual(
      await codigoAlMigrar(
        "create role prueba_todopoderoso nologin bypassrls; create role coddvisor_puertas_identidad nologin; grant prueba_todopoderoso to coddvisor_puertas_identidad;",
      ),
      "CV028",
    ));

  it("BD-14: si uno ya existe y otro rol que no migra lo recibe, frena con CV028: actuaría como dueño de sus puertas", async () =>
    assert.strictEqual(
      await codigoAlMigrar(
        "create role coddvisor_puertas_empleo nologin; create role prueba_plataforma nologin; grant coddvisor_puertas_empleo to prueba_plataforma;",
      ),
      "CV028",
    ));

  it("BD-14: si uno ya existe con un permiso sobre una tabla de otra área, frena con CV028: ese permiso no se ve en la migración", async () =>
    assert.strictEqual(
      await codigoAlMigrar(
        "create role coddvisor_puertas_empleo nologin; grant select on control.secreto_del_portero to coddvisor_puertas_empleo;",
        true,
      ),
      "CV028",
    ));

  it("BD-14: si uno ya existe con un permiso por omisión, frena con CV028: llegaría solo a cada tabla nueva", async () =>
    assert.strictEqual(
      await codigoAlMigrar(
        `create role coddvisor_puertas_empleo nologin; alter default privileges for role ${MIGRADOR} grant select on tables to coddvisor_puertas_empleo;`,
      ),
      "CV028",
    ));

  it("BD-14: si ya existen limpios, como los deja esta migración en otra base del clúster, la migración pasa", async () =>
    assert.isUndefined(
      await codigoAlMigrar(
        `set role ${MIGRADOR};
         create role coddvisor_puertas_nucleo nologin; create role coddvisor_puertas_identidad nologin; create role coddvisor_puertas_empleo nologin;
         grant coddvisor_puertas_nucleo, coddvisor_puertas_identidad, coddvisor_puertas_empleo to ${MIGRADOR};
         reset role;`,
      ),
    ));
});
