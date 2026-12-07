// RF-NEG-05: cada membresía tiene un rol en todo el negocio o en un local, una
// sola vez. La misma asignación (negocio, membresía, rol y local, o sin local)
// no se anota dos veces mientras no esté eliminada; eliminada, se puede volver
// a anotar. Revisión adversaria de R1.
import { createHash } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, cuentaDePrueba, enTransaccion } from "./apoyo.ts";

const LLAVE = `llave-de-prueba-${crypto.randomUUID()}`;
const resumen = (t: string) => createHash("sha256").update(t).digest("hex");

let db: PGlite;
let negocio: string;
let local: string;
beforeAll(async () => {
  db = await baseMigrada();
  await db.query("select portero.poner_llave($1)", [resumen(LLAVE)]);
  const cuenta = await cuentaDePrueba(db);
  await db.exec("begin");
  await comoRol(db, "coddvisor_app");
  await db.query("select portero.abrir_persona($1, $2)", [LLAVE, cuenta]);
  negocio = (
    await db.query<{ n: string }>(
      "select identidad.abrir_negocio($1, 'N', '1', 'XA', 'L', 'D', 'Distrito', 'XA-01', 'UTC') as n",
      [crypto.randomUUID()],
    )
  ).rows[0]?.n as string;
  await db.exec("commit");
  local = (
    await db.query<{ id: string }>("select id from nucleo.establecimiento where tenant_id = $1", [
      negocio,
    ])
  ).rows[0]?.id as string;
});
afterAll(async () => {
  await db.close();
});

/** Una membresía nueva en el negocio. Escribe el superusuario de PGlite, en lugar de una puerta de identidad. */
async function membresiaNueva(): Promise<string> {
  const cuenta = await cuentaDePrueba(db);
  const id = crypto.randomUUID();
  await db.query("insert into identidad.membresia (tenant_id, id, cuenta_id) values ($1, $2, $3)", [
    negocio,
    id,
    cuenta,
  ]);
  return id;
}

const ANOTAR =
  "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo, establecimiento_id) values ($1, nucleo.uuid_nuevo(), $2, $3, $4)";

describe("RF-NEG-05: la misma asignación no se anota dos veces", () => {
  it("RF-NEG-05: el mismo rol en todo el negocio, dos veces, se rechaza", async () => {
    await enTransaccion(db, async () => {
      const m = await membresiaNueva();
      assert.strictEqual(await codigoDeError(db, ANOTAR, [negocio, m, "vendedor", null]), null);
      assert.strictEqual(await codigoDeError(db, ANOTAR, [negocio, m, "vendedor", null]), "23505");
    });
  });

  it("RF-NEG-05: el mismo rol en el mismo local, dos veces, se rechaza", async () => {
    await enTransaccion(db, async () => {
      const m = await membresiaNueva();
      assert.strictEqual(await codigoDeError(db, ANOTAR, [negocio, m, "encargado", local]), null);
      assert.strictEqual(
        await codigoDeError(db, ANOTAR, [negocio, m, "encargado", local]),
        "23505",
      );
    });
  });

  it("RF-NEG-05: el mismo rol en todo el negocio y en un local son dos asignaciones distintas", async () => {
    await enTransaccion(db, async () => {
      const m = await membresiaNueva();
      assert.strictEqual(await codigoDeError(db, ANOTAR, [negocio, m, "vendedor", null]), null);
      assert.strictEqual(await codigoDeError(db, ANOTAR, [negocio, m, "vendedor", local]), null);
    });
  });

  it("RF-NEG-05: una asignación eliminada se puede volver a anotar", async () => {
    await enTransaccion(db, async () => {
      const m = await membresiaNueva();
      await db.query(ANOTAR, [negocio, m, "vendedor", null]);
      await db.query(
        "update identidad.asignacion set estado = 'eliminado' where tenant_id = $1 and membresia_id = $2",
        [negocio, m],
      );
      assert.strictEqual(await codigoDeError(db, ANOTAR, [negocio, m, "vendedor", null]), null);
    });
  });

  it("RF-NEG-05: el índice es único, parcial sin lo eliminado y empieza por tenant_id", async () => {
    const r = await db.query<{ definicion: string }>(
      `select pg_get_indexdef(i.indexrelid) as definicion from pg_index i
       where i.indrelid = 'identidad.asignacion'::regclass and i.indisunique and not i.indisprimary`,
    );
    assert.strictEqual(r.rows.length, 1, JSON.stringify(r.rows));
    const d = r.rows[0]?.definicion ?? "";
    assert.match(
      d,
      /\(tenant_id, membresia_id, rol_codigo, establecimiento_id\) NULLS NOT DISTINCT/,
    );
    assert.match(d, /WHERE \(estado <> 'eliminado'::text\)/);
  });
});
