// R10, solicitud 3 (T14): los tramos del plan de un negocio no se cruzan.
// Una restricción de exclusión con btree_gist lo hace cumplir en la tabla,
// aunque el camino que la escribe se equivoque. La tabla es custodia: la
// escribe solo quien cobra, con el rol que migra (no superusuario, como el
// postgres de Supabase), y la aplicación solo la lee.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, enTransaccion, MIGRADOR } from "./apoyo.ts";
import { type Negocio, negocioNuevo, sembrarTalento } from "./talento.ts";

let db: PGlite;
let g: Negocio;
let otro: Negocio;

beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  g = await negocioNuevo(db);
  otro = await negocioNuevo(db);
}, 120_000);

afterAll(async () => {
  await db?.close();
});

const GUARDAR = `insert into configuracion.plan_del_negocio (tenant_id, id, plan_codigo, vigente_desde, vigente_hasta, estado)
  values ($1, gen_random_uuid(), (select codigo from configuracion.plan where estado = 'activo' order by codigo limit 1), $2::timestamptz, $3::timestamptz, $4)`;

/** Guarda un tramo como quien cobra y devuelve el código de error, o null. */
function tramo(
  n: Negocio,
  desde: string,
  hasta: string | null,
  estado = "activo",
): Promise<string | null> {
  return codigoDeError(db, GUARDAR, [n.negocio, desde, hasta, estado]);
}

/** Corre la prueba como quien cobra y deshace todo al terminar. */
function comoQuienCobra(fn: () => Promise<void>): Promise<void> {
  return enTransaccion(db, async () => {
    await comoRol(db, MIGRADOR);
    await fn();
  });
}

describe("RF-TAL-05: los tramos del plan de un negocio no se cruzan", () => {
  it("RF-TAL-05: dos tramos que se cruzan no se guardan", async () => {
    await comoQuienCobra(async () => {
      assert.isNull(await tramo(g, "2027-01-01", "2027-02-01"));
      assert.equal(await tramo(g, "2027-01-15", "2027-02-15"), "23P01");
    });
  });

  it("RF-TAL-05: un tramo que empieza cuando el otro termina sí se guarda", async () => {
    await comoQuienCobra(async () => {
      assert.isNull(await tramo(g, "2027-01-01", "2027-02-01"));
      assert.isNull(await tramo(g, "2027-02-01", "2027-03-01"));
    });
  });

  it("RF-TAL-05: los tramos de otro negocio sí se guardan", async () => {
    await comoQuienCobra(async () => {
      assert.isNull(await tramo(g, "2027-01-01", "2027-02-01"));
      assert.isNull(await tramo(otro, "2027-01-15", "2027-02-15"));
    });
  });

  it("RF-TAL-05: dos tramos sin fin del mismo negocio se cruzan siempre, y el segundo no se guarda", async () => {
    await comoQuienCobra(async () => {
      assert.isNull(await tramo(g, "2027-01-01", null));
      assert.equal(await tramo(g, "2027-06-01", null), "23P01");
    });
  });

  it("RF-TAL-05: un tramo inactivo o eliminado no cuenta para el cruce", async () => {
    await comoQuienCobra(async () => {
      assert.isNull(await tramo(g, "2027-01-01", "2027-02-01", "eliminado"));
      assert.isNull(await tramo(g, "2027-01-01", "2027-02-01", "inactivo"));
      assert.isNull(await tramo(g, "2027-01-15", "2027-02-15"));
    });
  });

  it("RF-TAL-05: la aplicación sigue leyendo el plan sin permiso sobre extensions", async () => {
    await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      assert.isNull(await codigoDeError(db, "select count(*) from configuracion.plan_del_negocio"));
      const permiso = await db.query<{ usa: boolean }>(
        "select has_schema_privilege('coddvisor_app', 'extensions', 'usage') as usa",
      );
      assert.isFalse(permiso.rows[0]?.usa);
    });
  });
});
