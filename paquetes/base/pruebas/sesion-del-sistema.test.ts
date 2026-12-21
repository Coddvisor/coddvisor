// Una sesión es de un solo sistema (RF-NEG-01, decisión 1 y 4 del plan de
// «Entrar con Google»). control.sesion dice de qué sistema es y cuándo la usó la
// persona por última vez. Una sesión del sistema nace solo para quien trabaja
// en un negocio que tiene el sistema: lo exige la base, además del gancho de
// Better Auth. Ninguna cambia de sistema, y Better Auth no cambia ni el sistema
// ni el último uso.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { aplicarMigraciones, migracionesDe } from "../publico.ts";
import {
  baseMigrada,
  baseVacia,
  codigoDeError,
  crearMigrador,
  cuentaDePrueba,
  enTransaccion,
  MIGRADOR,
} from "./apoyo.ts";
import { darElSistema, sembrarElSistema } from "./sistema.ts";
import { integrante, negocioNuevo, resumen, sembrarTalento } from "./talento.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  await sembrarElSistema(db);
}, 120_000);
afterAll(async () => {
  await db?.close();
});

const NUEVA =
  "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, sistema_codigo) values ($1, $2, $3, now() + interval '1 hour', $4)";

/** El código con que la base rechaza una sesión nueva de ese sistema, o null si la deja nacer. Con rol, como ese rol. */
async function nacer(cuenta: string, sistema: string, rol?: string): Promise<string | null> {
  const id = crypto.randomUUID();
  return enTransaccion(db, async () => {
    if (rol) await db.exec(`set local role ${rol}`);
    return codigoDeError(db, NUEVA, [id, cuenta, resumen(id), sistema]);
  });
}

/** Una sesión que queda guardada. Devuelve su id. */
async function sesion(cuenta: string, sistema = "sistema"): Promise<string> {
  const id = crypto.randomUUID();
  await db.query(NUEVA, [id, cuenta, resumen(id), sistema]);
  return id;
}

describe("RF-NEG-01: una sesión del sistema nace solo con el acceso del negocio", () => {
  it("RF-NEG-01: insertar a mano una sesión del sistema para quien solo está en Talento falla", async () => {
    const g = await negocioNuevo(db);
    const encargado = await integrante(db, g, "encargado");
    assert.equal(await nacer(g.cuenta, "sistema"), "CV142");
    assert.equal(await nacer(encargado, "sistema"), "CV142");
    assert.equal(await nacer(g.cuenta, "sistema", "coddvisor_autenticacion"), "CV142");
  });

  it("RF-NEG-01: quien no trabaja en ningún negocio no tiene sesión del sistema", async () => {
    assert.equal(await nacer(await cuentaDePrueba(db), "sistema"), "CV142");
  });

  it("RF-NEG-01: quien trabaja en un negocio con el sistema tiene su sesión, con su último uso", async () => {
    const g = await negocioNuevo(db);
    const vendedora = await integrante(db, g, "vendedor");
    await darElSistema(db, g.negocio);
    assert.isNull(await nacer(g.cuenta, "sistema", "coddvisor_autenticacion"));
    const id = await sesion(vendedora);
    const r = await db.query<{ sistema: string; reciente: boolean }>(
      "select sistema_codigo as sistema, ultimo_uso_en > now() - interval '1 minute' as reciente from control.sesion where id = $1",
      [id],
    );
    assert.deepEqual(r.rows[0], { sistema: "sistema", reciente: true });
  });

  it("RF-NEG-01: una membresía suspendida o un acceso vencido no dan sesión del sistema", async () => {
    const g = await negocioNuevo(db);
    const suspendida = await integrante(db, g, "vendedor");
    await db.query(
      "update identidad.membresia set situacion = 'suspendida' where tenant_id = $1 and cuenta_id = $2",
      [g.negocio, suspendida],
    );
    await darElSistema(db, g.negocio);
    assert.equal(await nacer(suspendida, "sistema"), "CV142");
    const vencido = await negocioNuevo(db);
    await darElSistema(db, vencido.negocio, {
      desde: "now() - interval '2 days'",
      hasta: "now() - interval '1 day'",
    });
    assert.equal(await nacer(vencido.cuenta, "sistema"), "CV142");
  });

  it("RF-NEG-01: una sesión de Talento nace como siempre, también para quien no trabaja en ningún negocio", async () => {
    assert.isNull(await nacer(await cuentaDePrueba(db), "talento", "coddvisor_autenticacion"));
  });

  it("RF-NEG-01: una sesión de Talento nace como siempre, sin el acceso", async () => {
    const g = await negocioNuevo(db);
    assert.isNull(await nacer(g.cuenta, "talento", "coddvisor_autenticacion"));
    const id = crypto.randomUUID();
    await db.query(
      "insert into control.sesion (id, cuenta_id, token_resumido, vence_en) values ($1, $2, $3, now() + interval '1 hour')",
      [id, g.cuenta, resumen(id)],
    );
    const r = await db.query<{ sistema: string; uso: string | null }>(
      "select sistema_codigo as sistema, ultimo_uso_en as uso from control.sesion where id = $1",
      [id],
    );
    assert.deepEqual(r.rows[0], { sistema: "talento", uso: null });
  });
});

describe("RF-NEG-01: una sesión no cambia de sistema", () => {
  it("RF-NEG-01: una sesión no cambia de sistema, ni de Talento al sistema ni al revés", async () => {
    const g = await negocioNuevo(db);
    await darElSistema(db, g.negocio);
    const delSistema = await sesion(g.cuenta);
    const deTalento = await sesion(g.cuenta, "talento");
    await enTransaccion(db, async () => {
      assert.equal(
        await codigoDeError(
          db,
          "update control.sesion set sistema_codigo = 'talento' where id = $1",
          [delSistema],
        ),
        "CV143",
      );
      assert.equal(
        await codigoDeError(
          db,
          "update control.sesion set sistema_codigo = 'sistema' where id = $1",
          [deTalento],
        ),
        "CV143",
      );
    });
  });

  it("RF-NEG-01: Better Auth no cambia el sistema ni el último uso", async () => {
    const g = await negocioNuevo(db);
    await darElSistema(db, g.negocio);
    const id = await sesion(g.cuenta);
    await enTransaccion(db, async () => {
      await db.exec("set local role coddvisor_autenticacion");
      assert.equal(
        await codigoDeError(db, "update control.sesion set ultimo_uso_en = now() where id = $1", [
          id,
        ]),
        "42501",
      );
      assert.equal(
        await codigoDeError(
          db,
          "update control.sesion set sistema_codigo = 'sistema' where id = $1",
          [id],
        ),
        "42501",
      );
      // Lo que sí cambia: cerrarla, y el negocio activo.
      assert.isNull(
        await codigoDeError(db, "update control.sesion set estado = 'eliminado' where id = $1", [
          id,
        ]),
      );
    });
  });
});

describe("RF-NEG-01: lo de antes de la migración", () => {
  it("RF-NEG-01: una sesión que ya existía queda como de Talento, y la llave de antes también", async () => {
    const ESTA = "20261222090000_acceso_al_sistema.sql";
    const todas = await migracionesDe("talento-comunidad");
    const vieja = await baseVacia();
    try {
      await crearMigrador(vieja);
      await aplicarMigraciones(
        (sql) => vieja.exec(sql),
        todas.filter((m) => m.nombre < ESTA),
        MIGRADOR,
      );
      const cuenta = await cuentaDePrueba(vieja);
      const id = crypto.randomUUID();
      await vieja.query(
        "insert into control.sesion (id, cuenta_id, token_resumido, vence_en) values ($1, $2, $3, now() + interval '7 days')",
        [id, cuenta, resumen(id)],
      );
      await vieja.query("select portero.poner_llave($1)", [resumen(id)]);
      await aplicarMigraciones(
        (sql) => vieja.exec(sql),
        todas.filter((m) => m.nombre >= ESTA),
        MIGRADOR,
      );
      const s = await vieja.query<{ sistema: string; uso: string | null }>(
        "select sistema_codigo as sistema, ultimo_uso_en as uso from control.sesion where id = $1",
        [id],
      );
      assert.deepEqual(s.rows[0], { sistema: "talento", uso: null });
      const l = await vieja.query<{ sistema: string }>(
        "select sistema_codigo as sistema from control.llave_del_portero where resumen = $1",
        [resumen(id)],
      );
      assert.deepEqual(l.rows[0], { sistema: "talento" });
    } finally {
      await vieja.close();
    }
  }, 180_000);
});
