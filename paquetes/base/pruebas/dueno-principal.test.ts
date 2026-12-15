// RF-NEG-04: «En ningún momento existe un negocio sin dueño principal. La base
// de datos lo impide.» Ser dueño principal es tener la membresía principal
// activa y, además, la asignación del rol dueno en todo el negocio. Quitarle o
// eliminarle esa asignación al principal en un negocio activo se frena al
// confirmar, también cuando la escribe una puerta de identidad, que es la
// única que puede (la asignación es custodia, RF-NEG-05). Revisión adversaria
// de R1.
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

/** Un negocio recién abierto, confirmado, con su dueño principal. */
async function negocioAbierto(): Promise<{ negocio: string; cuenta: string }> {
  const cuenta = await cuentaDePrueba(db);
  await db.exec("begin");
  await comoRol(db, "coddvisor_app");
  await db.query("select portero.abrir_persona($1, $2)", [LLAVE, cuenta]);
  const negocio = (
    await db.query<{ n: string }>(
      "select identidad.abrir_negocio($1, 'N', 'ruc-' || gen_random_uuid(), 'XA', 'L', 'D', 'Distrito', 'XA-01', 'UTC') as n",
      [crypto.randomUUID()],
    )
  ).rows[0]?.n as string;
  await db.exec("commit");
  return { negocio, cuenta };
}

const DEL_PRINCIPAL = `
  update identidad.asignacion a set %CAMBIO%
  from identidad.membresia m
  where m.tenant_id = a.tenant_id and m.id = a.membresia_id
    and a.tenant_id = $1 and m.es_principal and a.rol_codigo = 'dueno'`;

/**
 * Corre el cambio con quien sí puede escribir la asignación (aquí el
 * superusuario de PGlite, en lugar de una puerta de identidad) y confirma:
 * devuelve el código con que se frenó la transacción, o null.
 */
async function alConfirmar(cambio: string, negocio: string): Promise<string | null> {
  await db.exec("begin");
  const r = await db.query(DEL_PRINCIPAL.replace("%CAMBIO%", cambio), [negocio]);
  assert.strictEqual(r.affectedRows, 1, "el cambio no tocó la asignación del principal");
  try {
    await db.exec("commit");
    return null;
  } catch (e) {
    await db.exec("rollback").catch(() => undefined);
    return (e as { code?: string }).code ?? null;
  }
}

describe("RF-NEG-04: el dueño principal conserva su rol de dueño", () => {
  it("RF-NEG-04: la aplicación, con el negocio abierto, no le quita la asignación de dueño al principal", async () => {
    const { negocio, cuenta } = await negocioAbierto();
    await db.exec("begin");
    await comoRol(db, "coddvisor_app");
    await db.query("select portero.abrir_negocio($1, $2, $3)", [LLAVE, cuenta, negocio]);
    const codigos = [
      await codigoDeError(db, DEL_PRINCIPAL.replace("%CAMBIO%", "estado = 'eliminado'"), [negocio]),
      await codigoDeError(db, DEL_PRINCIPAL.replace("%CAMBIO%", "rol_codigo = 'vendedor'"), [
        negocio,
      ]),
    ];
    await db.exec("rollback");
    assert.deepStrictEqual(codigos, ["42501", "42501"]);
  });

  it("RF-NEG-04: eliminar la asignación de dueño del principal se frena al confirmar", async () => {
    const { negocio } = await negocioAbierto();
    assert.strictEqual(await alConfirmar("estado = 'eliminado'", negocio), "CV034");
  });

  it("RF-NEG-04: desactivar la asignación de dueño del principal se frena al confirmar", async () => {
    const { negocio } = await negocioAbierto();
    assert.strictEqual(await alConfirmar("estado = 'inactivo'", negocio), "CV034");
  });

  it("RF-NEG-04: cambiarle el rol al principal se frena al confirmar", async () => {
    const { negocio } = await negocioAbierto();
    assert.strictEqual(await alConfirmar("rol_codigo = 'vendedor'", negocio), "CV034");
  });

  it("RF-NEG-04: dejar al principal como dueño de un solo local se frena al confirmar", async () => {
    const { negocio } = await negocioAbierto();
    assert.strictEqual(
      await alConfirmar(
        "establecimiento_id = (select e.id from nucleo.establecimiento e where e.tenant_id = a.tenant_id limit 1)",
        negocio,
      ),
      "CV034",
    );
  });

  it("RF-NEG-04: cambiar la asignación en dos pasos dentro de una transacción sí se puede", async () => {
    const { negocio } = await negocioAbierto();
    await db.exec("begin");
    await db.query(DEL_PRINCIPAL.replace("%CAMBIO%", "estado = 'eliminado'"), [negocio]);
    await db.query(
      `insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo)
       select m.tenant_id, nucleo.uuid_nuevo(), m.id, 'dueno' from identidad.membresia m
       where m.tenant_id = $1 and m.es_principal`,
      [negocio],
    );
    await db.exec("commit");
    const { n } = (
      await db.query<{ n: number }>(
        "select count(*)::int as n from identidad.asignacion where tenant_id = $1 and estado = 'activo'",
        [negocio],
      )
    ).rows[0] as { n: number };
    assert.strictEqual(n, 1);
  });

  it("RF-NEG-04: en un negocio inactivo se puede, y no vuelve a activo sin su dueño", async () => {
    const { negocio } = await negocioAbierto();
    await db.query("update nucleo.tenant set estado = 'inactivo' where id = $1", [negocio]);
    assert.strictEqual(await alConfirmar("estado = 'inactivo'", negocio), null);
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
