// RF-TAL-08 y RF-TAL-16: control.membresia_de_cuenta se llena con las
// membresías que ya existen al migrar. Quien migra no es superusuario ni salta
// la seguridad por fila (apoyo.ts, «como el postgres de Supabase»), e
// identidad.membresia la tiene forzada: la migración deja de forzarla solo para
// copiarlas (revisión de base de R3).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { aplicarMigraciones, migracionesDe } from "../publico.ts";
import { baseVacia, crearMigrador, MIGRADOR } from "./apoyo.ts";
import { enPersona, type Negocio, negocioNuevo, sembrarTalento } from "./talento.ts";

const R3 = "20261209100000_empleo_postulaciones.sql";
let db: PGlite;
let g: Negocio;
beforeAll(async () => {
  const todas = await migracionesDe("talento-comunidad");
  db = await baseVacia();
  await crearMigrador(db);
  await aplicarMigraciones(
    (sql) => db.exec(sql),
    todas.filter((m) => m.nombre < R3),
    MIGRADOR,
  );
  await sembrarTalento(db);
  g = await negocioNuevo(db); // un negocio con su dueño, antes de R3
  await aplicarMigraciones(
    (sql) => db.exec(sql),
    todas.filter((m) => m.nombre >= R3),
    MIGRADOR,
  );
});
afterAll(async () => {
  await db.close();
});

describe("RF-TAL-16: el índice de membresías al migrar", () => {
  it("RF-TAL-16: la membresía que ya existía queda en control.membresia_de_cuenta", async () => {
    const r = await db.query<{ n: number }>(
      "select count(*)::int as n from control.membresia_de_cuenta where cuenta_id = $1 and negocio_id = $2",
      [g.cuenta, g.negocio],
    );
    assert.strictEqual(r.rows[0]?.n, 1, "la migración no copió la membresía que ya existía");
  });

  it("RF-TAL-16: identidad.membresia sigue con la seguridad por fila forzada después de migrar", async () => {
    const r = await db.query<{ forzada: boolean }>(
      "select relrowsecurity and relforcerowsecurity as forzada from pg_class where oid = 'identidad.membresia'::regclass",
    );
    assert.isTrue(r.rows[0]?.forzada);
  });

  it("RF-TAL-16: el dueño de un negocio de antes de R3 pide olvidarse y su cuenta sigue", async () => {
    await enPersona(db, g.cuenta, () =>
      db.query("select empleo.olvidar_persona(gen_random_uuid())"),
    );
    const r = await db.query<{ nombre: string; correo: string }>(
      "select nombre, correo from control.cuenta where id = $1",
      [g.cuenta],
    );
    assert.strictEqual(
      r.rows[0]?.nombre,
      "Persona de Prueba",
      "se olvidó la identidad de un integrante",
    );
  });
});
