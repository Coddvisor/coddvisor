// RNF-SEG-01: repetir el op_id con que se abrió un negocio no lo vuelve a
// abrir a quien ya no es su integrante activo, ni abre un negocio eliminado.
// identidad.abrir_negocio, en la rama del op_id repetido, revisa lo mismo que
// portero.abrir_negocio antes de firmar el contexto (revisión adversaria de R1).
import { createHash } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, cuentaDePrueba, enTransaccion } from "./apoyo.ts";

const LLAVE = `llave-de-prueba-${crypto.randomUUID()}`;
const resumen = (texto: string) => createHash("sha256").update(texto).digest("hex");
const ABRIR =
  "select identidad.abrir_negocio($1, 'Negocio B', 'ruc-' || gen_random_uuid(), 'XA', 'Local', 'Calle 42', 'Distrito', 'XA-01', 'UTC') as n";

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

/** Como la ruta POST /api/negocios: abrir_persona y abrir_negocio, y confirma. */
async function abrirPorLaPuerta(cuenta: string, op: string): Promise<string> {
  await db.exec("begin");
  try {
    await comoRol(db, "coddvisor_app");
    await db.query("select portero.abrir_persona($1, $2)", [LLAVE, cuenta]);
    const n = (await uno<{ n: string }>(ABRIR, [op])).n;
    await db.exec("commit");
    return n;
  } catch (e) {
    await db.exec("rollback");
    throw e;
  }
}

/** Repite el op_id con la persona abierta: devuelve el error (o null), el negocio abierto y lo que ve. */
async function repetir(cuenta: string, op: string) {
  return enTransaccion(db, async () => {
    await comoRol(db, "coddvisor_app");
    await db.query("select portero.abrir_persona($1, $2)", [LLAVE, cuenta]);
    const codigo = await codigoDeError(db, ABRIR, [op]);
    const visto = await uno<{ t: string | null; empresas: string; locales: string }>(
      `select nucleo.tenant_actual() as t, (select count(*) from nucleo.empresa) as empresas,
              (select count(*) from nucleo.establecimiento) as locales`,
    );
    return { codigo, t: visto.t, filas: Number(visto.empresas) + Number(visto.locales) };
  });
}

describe("RNF-SEG-01: repetir el op_id del alta no se salta al portero", () => {
  it("RNF-SEG-01: una cuenta dada de baja no vuelve a ver el negocio repitiendo su op_id", async () => {
    const antigua = await cuentaDePrueba(db);
    const nueva = await cuentaDePrueba(db);
    const op = crypto.randomUUID();
    const negocio = await abrirPorLaPuerta(antigua, op);

    // Cede el principal y queda de baja (como lo harían las puertas de ceder y quitar).
    await db.exec("begin");
    await db.query(
      "update identidad.membresia set es_principal = false, situacion = 'de_baja' where tenant_id = $1 and cuenta_id = $2",
      [negocio, antigua],
    );
    const principalNueva = crypto.randomUUID();
    await db.query(
      "insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal) values ($1, $2, $3, true)",
      [negocio, principalNueva, nueva],
    );
    await db.query(
      "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo) values ($1, $2, $3, 'dueno')",
      [negocio, crypto.randomUUID(), principalNueva],
    );
    await db.exec("commit");

    const portero = await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      return (
        await uno<{ ok: boolean }>("select portero.abrir_negocio($1, $2, $3) as ok", [
          LLAVE,
          antigua,
          negocio,
        ])
      ).ok;
    });
    assert.strictEqual(portero, false);

    const r = await repetir(antigua, op);
    assert.strictEqual(r.codigo, "CV037", "repetir el op_id debe negarse con CV037");
    assert.strictEqual(r.t, null, "la cuenta de baja quedó con el negocio abierto");
    assert.strictEqual(r.filas, 0, "la cuenta de baja ve la empresa o los locales del negocio");
  });

  it("RNF-SEG-01: repetir el op_id no abre un negocio eliminado", async () => {
    const cuenta = await cuentaDePrueba(db);
    const op = crypto.randomUUID();
    const negocio = await abrirPorLaPuerta(cuenta, op);
    await db.query("update nucleo.tenant set estado = 'eliminado' where id = $1", [negocio]);
    const r = await repetir(cuenta, op);
    assert.strictEqual(r.codigo, "CV037");
    assert.strictEqual(r.t, null, "abrir_negocio dejó abierto un negocio eliminado");
  });

  it("RF-TAL-02: repetir el op_id con la membresía vigente devuelve el mismo negocio, abierto", async () => {
    const cuenta = await cuentaDePrueba(db);
    const op = crypto.randomUUID();
    const negocio = await abrirPorLaPuerta(cuenta, op);
    const r = await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      await db.query("select portero.abrir_persona($1, $2)", [LLAVE, cuenta]);
      const n = (await uno<{ n: string }>(ABRIR, [op])).n;
      const t = (await uno<{ t: string }>("select nucleo.tenant_actual() as t")).t;
      return { n, t };
    });
    assert.deepStrictEqual(r, { n: negocio, t: negocio });
  });
});
