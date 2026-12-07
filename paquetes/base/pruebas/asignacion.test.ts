// RF-NEG-05 (BD-05): la asignación de roles no la escribe la aplicación, solo
// las puertas de identidad. Un integrante con el negocio abierto no se da a sí
// mismo el rol dueno (revisión adversaria de R1).
import { createHash } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, cuentaDePrueba, enTransaccion } from "./apoyo.ts";

const LLAVE = `llave-de-prueba-${crypto.randomUUID()}`;
const resumen = (texto: string) => createHash("sha256").update(texto).digest("hex");

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await db.query("select portero.poner_llave($1)", [resumen(LLAVE)]);
});
afterAll(async () => {
  await db.close();
});

const uno = async <T>(sql: string, params: unknown[] = []) =>
  (await db.query<T>(sql, params)).rows[0] as T;

describe("RF-NEG-05: la aplicación no escribe asignaciones", () => {
  it("RF-NEG-05: un vendedor con el negocio abierto no se da el rol dueno", async () => {
    const duena = await cuentaDePrueba(db);
    const vendedor = await cuentaDePrueba(db);
    await db.exec("begin");
    await comoRol(db, "coddvisor_app");
    await db.query("select portero.abrir_persona($1, $2)", [LLAVE, duena]);
    const negocio = (
      await uno<{ n: string }>(
        "select identidad.abrir_negocio($1, 'N', '1', 'XA', 'L', 'D', 'Distrito', 'XA-01', 'UTC') as n",
        [crypto.randomUUID()],
      )
    ).n;
    await db.exec("commit");
    const membresia = crypto.randomUUID();
    const asignacion = crypto.randomUUID();
    await db.query(
      "insert into identidad.membresia (tenant_id, id, cuenta_id) values ($1, $2, $3)",
      [negocio, membresia, vendedor],
    );
    await db.query(
      "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo) values ($1, $2, $3, 'vendedor')",
      [negocio, asignacion, membresia],
    );

    await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      const r = await uno<{ ok: boolean }>("select portero.abrir_negocio($1, $2, $3) as ok", [
        LLAVE,
        vendedor,
        negocio,
      ]);
      assert.strictEqual(r.ok, true);
      assert.strictEqual(
        await codigoDeError(
          db,
          "update identidad.asignacion set rol_codigo = 'dueno' where id = $1",
          [asignacion],
        ),
        "42501",
        "coddvisor_app cambió su propio rol a dueno",
      );
      assert.strictEqual(
        await codigoDeError(
          db,
          "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo) values ($1, $2, $3, 'dueno')",
          [negocio, crypto.randomUUID(), membresia],
        ),
        "42501",
        "coddvisor_app se dio una asignación de dueno",
      );
    });
  });
});
