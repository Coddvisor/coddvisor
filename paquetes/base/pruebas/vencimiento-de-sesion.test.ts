// Cuándo vence la sesión del sistema (RF-NEG-13; plan de «Entrar con Google»,
// decisión 2), con el reloj como dato. Es lo más temprano de tres momentos:
// el último uso más el tiempo sin uso; el tope, o el último uso más la pausa, lo
// que llegue después; y el tope más el día de más. Los tiempos son los más
// cortos entre los de sus roles, en todos sus negocios con el sistema. Un rol
// sin tiempos en el catálogo usa los más cortos.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, cuentaDePrueba, enTransaccion } from "./apoyo.ts";
import { darElSistema, sembrarElSistema } from "./sistema.ts";
import { integrante, type Negocio, negocioNuevo, resumen, sembrarTalento } from "./talento.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  await sembrarElSistema(db);
  // Un rol que el catálogo de tiempos no conoce.
  await db.query(
    "insert into identidad.rol (codigo, clave_de_texto, orden) values ('prueba_sin_tiempo', 'x', 99)",
  );
}, 120_000);
afterAll(async () => {
  await db?.close();
});

/** Un lunes a las 9, la hora en que entró. */
const ENTRO = Date.parse("2026-03-02T14:00:00Z");
const MIN = 60_000;
const HORA = 60 * MIN;
const DIA = 24 * HORA;

/** Cuándo vence una sesión del sistema de la cuenta que entró a esa hora y se usó por última vez a esa otra. */
async function vence(cuenta: string, ultimoUso: number, entro = ENTRO): Promise<number> {
  const r = await db.query<{ v: Date }>(
    "select identidad.vencimiento_de_sesion($1, 'sistema', $2, $3) as v",
    [cuenta, new Date(entro), new Date(ultimoUso)],
  );
  const v = r.rows[0]?.v;
  assert.instanceOf(v, Date, "la sesión tiene que tener cuándo vence");
  return (v as Date).getTime();
}

/** Un negocio con el sistema. */
async function conElSistema(): Promise<Negocio> {
  const g = await negocioNuevo(db);
  await darElSistema(db, g.negocio);
  return g;
}

/** Suma una cuenta que ya existe a un negocio, con un rol. */
async function sumar(g: Negocio, cuenta: string, rol: string): Promise<void> {
  const m = crypto.randomUUID();
  await db.query(
    "insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion) values ($1, $2, $3, false, 'activa')",
    [g.negocio, m, cuenta],
  );
  await db.query(
    "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo) values ($1, gen_random_uuid(), $2, $3)",
    [g.negocio, m, rol],
  );
}

describe("RF-NEG-13: la sesión no se cierra mientras se usa", () => {
  it("RF-NEG-13: a las 2 horas sigue, a las 12 sin uso se cerró", async () => {
    const g = await conElSistema();
    const v = await vence(g.cuenta, ENTRO);
    assert.isAbove(v, ENTRO + 2 * HORA);
    assert.isAtMost(v, ENTRO + 12 * HORA);
    assert.equal(v, ENTRO + 12 * HORA);
  });

  it("RF-NEG-13: el vendedor del lunes sigue el martes", async () => {
    const g = await conElSistema();
    const vendedor = await integrante(db, g, "vendedor");
    const v = await vence(vendedor, ENTRO);
    assert.isAbove(v, ENTRO + DIA + 9 * HORA);
    assert.equal(v, ENTRO + 7 * DIA);
  });

  it("RF-NEG-13: a las 24 horas trabajando no se corta", async () => {
    const g = await conElSistema();
    const v = await vence(g.cuenta, ENTRO + 24 * HORA - MIN);
    assert.isAbove(v, ENTRO + 24 * HORA);
    assert.equal(v, ENTRO + 24 * HORA + 14 * MIN);
  });

  it("RF-NEG-13: con 15 minutos de pausa después del tope se cierra", async () => {
    const g = await conElSistema();
    assert.equal(await vence(g.cuenta, ENTRO + 30 * HORA), ENTRO + 30 * HORA + 15 * MIN);
  });

  it("RF-NEG-13: un día después del tope se cierra igual, aunque la use", async () => {
    const g = await conElSistema();
    assert.equal(await vence(g.cuenta, ENTRO + 48 * HORA - MIN), ENTRO + 48 * HORA);
  });

  it("RF-NEG-13: el tope del vendedor es de 30 días", async () => {
    const g = await conElSistema();
    const vendedor = await integrante(db, g, "vendedor");
    assert.equal(await vence(vendedor, ENTRO + 30 * DIA - MIN), ENTRO + 30 * DIA + 14 * MIN);
    assert.equal(await vence(vendedor, ENTRO + 31 * DIA - MIN), ENTRO + 31 * DIA);
  });
});

describe("RF-NEG-13: los tiempos más cortos de sus roles", () => {
  it("RF-NEG-13: vendedora en uno y dueña de otro tiene los de dueña", async () => {
    const a = await conElSistema();
    const b = await conElSistema();
    await sumar(a, b.cuenta, "vendedor");
    assert.equal(await vence(b.cuenta, ENTRO), ENTRO + 12 * HORA);
  });

  it("RF-NEG-13: un negocio sin el sistema no cuenta", async () => {
    const sinElSistema = await negocioNuevo(db);
    const conEl = await conElSistema();
    await sumar(conEl, sinElSistema.cuenta, "vendedor");
    assert.equal(await vence(sinElSistema.cuenta, ENTRO), ENTRO + 7 * DIA);
  });

  it("RF-NEG-13: un rol sin tiempos usa los más cortos", async () => {
    const g = await conElSistema();
    const cuenta = await cuentaDePrueba(db);
    await sumar(g, cuenta, "prueba_sin_tiempo");
    assert.equal(await vence(cuenta, ENTRO), ENTRO + 12 * HORA);
    assert.equal(await vence(cuenta, ENTRO + 48 * HORA - MIN), ENTRO + 48 * HORA);
  });

  it("RF-NEG-13: lo que eligió el negocio para el rol manda", async () => {
    const g = await conElSistema();
    const vendedor = await integrante(db, g, "vendedor");
    await db.query(
      "insert into identidad.sesion_del_negocio (tenant_id, id, rol_codigo, minutos_sin_uso, vigente_desde) values ($1, gen_random_uuid(), 'vendedor', 60, now() - interval '1 minute')",
      [g.negocio],
    );
    assert.equal(await vence(vendedor, ENTRO), ENTRO + HORA);
    assert.equal(await vence(g.cuenta, ENTRO), ENTRO + 12 * HORA);
  });

  it("RF-NEG-13: una membresía suspendida no cuenta", async () => {
    const a = await conElSistema();
    const b = await conElSistema();
    const cuenta = await cuentaDePrueba(db);
    await sumar(a, cuenta, "vendedor");
    await sumar(b, cuenta, "encargado");
    assert.equal(await vence(cuenta, ENTRO), ENTRO + 12 * HORA);
    await db.query(
      "update identidad.membresia set situacion = 'suspendida' where tenant_id = $1 and cuenta_id = $2",
      [b.negocio, cuenta],
    );
    // Ya no es encargada de b: le quedan los de vendedora de a.
    assert.equal(await vence(cuenta, ENTRO), ENTRO + 7 * DIA);
  });
});

describe("RF-NEG-13: la sesión nace con su vencimiento", () => {
  it("RF-NEG-13: la de la dueña nace para 12 horas sin uso, pida lo que pida Better Auth", async () => {
    const g = await conElSistema();
    const id = crypto.randomUUID();
    const r = await enTransaccion(db, async () => {
      await db.exec("set local role coddvisor_autenticacion");
      await db.query(
        "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, sistema_codigo) values ($1, $2, $3, now() + interval '30 days', 'sistema')",
        [id, g.cuenta, resumen(id)],
      );
      await db.exec("reset role");
      return (
        await db.query<{ falta: number }>(
          "select extract(epoch from vence_en - now())::int as falta from control.sesion where id = $1",
          [id],
        )
      ).rows[0]?.falta;
    });
    assert.equal(r, (12 * HORA) / 1000);
  });

  it("RF-NEG-13: la de Talento nace como siempre", async () => {
    const g = await negocioNuevo(db);
    const id = crypto.randomUUID();
    const r = await enTransaccion(db, async () => {
      await db.query(
        "insert into control.sesion (id, cuenta_id, token_resumido, vence_en) values ($1, $2, $3, now() + interval '7 days')",
        [id, g.cuenta, resumen(id)],
      );
      return (
        await db.query<{ falta: number }>(
          "select extract(epoch from vence_en - now())::int as falta from control.sesion where id = $1",
          [id],
        )
      ).rows[0]?.falta;
    });
    assert.equal(r, (7 * DIA) / 1000);
  });
});
