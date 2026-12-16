// RF-NEG-04: «En ningún momento existe un negocio sin dueño principal. La base
// de datos lo impide.» Un negocio inactivo cuyo principal se suspende no
// vuelve a activo sin dueño (revisión adversaria de R1). La carrera de las dos
// transacciones a la vez la prueba aplicaciones/servidor/pruebas/carreras.
import { createHash } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, cuentaDePrueba } from "./apoyo.ts";

const LLAVE = `llave-de-prueba-${crypto.randomUUID()}`;
const resumen = (t: string) => createHash("sha256").update(t).digest("hex");

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await db.query("select portero.poner_llave($1)", [resumen(LLAVE)]);
});
afterAll(async () => {
  await db.close();
});

describe("RF-NEG-04: nunca un negocio activo sin dueño principal", () => {
  it("RF-NEG-04: un negocio que vuelve a activo sin dueño principal se rechaza", async () => {
    const cuenta = await cuentaDePrueba(db);
    await db.exec("begin");
    await comoRol(db, "coddvisor_app");
    await db.query("select portero.abrir_persona($1, $2)", [LLAVE, cuenta]);
    const negocio = (
      await db.query<{ n: string }>(
        "select identidad.abrir_negocio($1, 'N', '1', 'XA', 'L', 'D', 'Distrito', 'XA-01', 'UTC') as n",
        [crypto.randomUUID()],
      )
    ).rows[0]?.n;
    await db.exec("commit");

    await db.query("update nucleo.tenant set estado = 'inactivo' where id = $1", [negocio]);
    await db.query(
      "update identidad.membresia set situacion = 'suspendida' where tenant_id = $1 and es_principal",
      [negocio],
    );
    await db.exec("begin");
    await db.exec("set constraints all immediate");
    const codigo = await codigoDeError(
      db,
      "update nucleo.tenant set estado = 'activo' where id = $1",
      [negocio],
    );
    await db.exec("rollback");
    assert.strictEqual(codigo, "CV034");
  });
});
