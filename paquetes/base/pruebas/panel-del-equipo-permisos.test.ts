// BD-14 y RF-TAL-25: lo que alcanzan las ayudas de identidad del panel del
// equipo (vigentes_del_equipo y nombres_del_equipo). Salió de la revisión de
// base de R13, solicitud 3 (plan: arquitectura/talento/rondas/r13-el-panel-del-equipo).
// Corre con PGlite (PostgreSQL 17), con «set local role» al rol de puertas de
// empleo: lo que ese rol alcanza es lo que alcanza cualquier puerta de empleo.
//
// El rol de empleo no lee a propósito control.equipo_coddvisor.sistema ni
// control.cuenta.nombre (BD-14). Las ayudas no se lo dan de más: piden, como
// las puertas que las llaman, una persona del equipo abierta con la parte
// «quienes», y solo miran el sistema en que se abrió.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoSuperusuario, enTransaccion } from "./apoyo.ts";
import { type Equipo, equipo, LLAVE, sembrarTalento } from "./talento.ts";

let db: PGlite;
let deTalento: Equipo;
let deOtroSistema: Equipo;

beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  deTalento = await equipo(db, "administrador");
  await db.exec(`
    insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, sistema)
      values ('de_revision_base', 'identidad.roles_del_equipo.revisor', 9, timestamptz '2026-12-01 00:00:00+00', 'sistema');
    insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde)
      values ('de_revision_base', 'cifras', timestamptz '2026-12-01 00:00:00+00');`);
  deOtroSistema = await equipo(db, "de_revision_base", true, "sistema");
  await db.query("update control.cuenta set nombre = 'Persona de Otro Sistema' where id = $1", [
    deOtroSistema.cuenta,
  ]);
});
afterAll(async () => {
  await db.close();
});

/** Corre fn como el rol de puertas de empleo, sin nadie abierto, y lo deshace. */
const comoPuertasDeEmpleo = <T>(fn: () => Promise<T>) =>
  enTransaccion(db, async () => {
    await db.exec("set local role coddvisor_puertas_empleo");
    try {
      return await fn();
    } finally {
      await comoSuperusuario(db);
    }
  });

/** Abre al administrador de Talento como la aplicación y corre fn como el rol de puertas de empleo. */
const conTalentoAbierto = <T>(fn: () => Promise<T>) =>
  enTransaccion(db, async () => {
    await db.exec("set local role coddvisor_app");
    await db.query("select portero.abrir_equipo($1, $2, $3)", [
      LLAVE,
      deTalento.cuenta,
      deTalento.sesion,
    ]);
    await db.exec("reset role");
    await db.exec("set local role coddvisor_puertas_empleo");
    try {
      return await fn();
    } finally {
      await comoSuperusuario(db);
    }
  });

describe("BD-14: lo que el rol de puertas de empleo alcanza con las ayudas del panel", () => {
  it("BD-14 (control): el rol de empleo no lee el sistema del equipo ni el nombre de una cuenta", async () => {
    await comoPuertasDeEmpleo(async () => {
      assert.equal(
        await codigoDeError(db, "select sistema from control.equipo_coddvisor"),
        "42501",
      );
      assert.equal(await codigoDeError(db, "select nombre from control.cuenta"), "42501");
    });
  });

  it("BD-14 (control): la aplicación no ejecuta las ayudas de identidad", async () => {
    await enTransaccion(db, async () => {
      await db.exec("set local role coddvisor_app");
      assert.equal(
        await codigoDeError(db, "select * from identidad.vigentes_del_equipo()"),
        "42501",
      );
      assert.equal(
        await codigoDeError(db, "select * from identidad.nombres_del_equipo($1)", [
          [deTalento.cuenta],
        ]),
        "42501",
      );
    });
  });

  it("BD-14: con un administrador de Talento abierto, el rol de empleo no lee quién es del equipo de otro sistema", async () => {
    const filas = await conTalentoAbierto(
      async () =>
        (
          await db.query<{ cuenta_id: string; nombre: string | null; ultima_vez: string | null }>(
            "select cuenta_id, nombre, ultima_vez from identidad.vigentes_del_equipo()",
          )
        ).rows,
    );
    const cuentas = filas.map((f) => f.cuenta_id);
    assert.include(cuentas, deTalento.cuenta, "la ayuda no entregó al equipo de Talento");
    assert.notInclude(
      cuentas,
      deOtroSistema.cuenta,
      `el rol de empleo leyó al equipo de otro sistema: ${JSON.stringify(filas)}`,
    );
  });

  it("BD-14: con un administrador de Talento abierto, el rol de empleo no lee el nombre de alguien que solo es del equipo de otro sistema", async () => {
    const filas = await conTalentoAbierto(
      async () =>
        (
          await db.query<{ cuenta_id: string; nombre: string | null }>(
            "select cuenta_id, nombre from identidad.nombres_del_equipo($1)",
            [[deOtroSistema.cuenta]],
          )
        ).rows,
    );
    assert.deepEqual(filas, [], `salió el nombre de otro sistema: ${JSON.stringify(filas)}`);
  });

  it("BD-14: sin una persona del equipo abierta, nombres_del_equipo no entrega ningún nombre", async () => {
    const codigo = await comoPuertasDeEmpleo(() =>
      codigoDeError(db, "select * from identidad.nombres_del_equipo($1)", [[deTalento.cuenta]]),
    );
    assert.equal(codigo, "CV052");
  });

  it("BD-14: sin una persona del equipo abierta con la parte «quienes», la ayuda no entrega al equipo de Talento", async () => {
    const codigo = await comoPuertasDeEmpleo(async () => {
      await db.exec("savepoint ayuda");
      try {
        const n = (
          await db.query<{ n: number }>(
            "select count(*)::int as n from identidad.vigentes_del_equipo()",
          )
        ).rows[0]?.n;
        await db.exec("release savepoint ayuda");
        return n === 0 ? "vacio" : `entrego ${n} personas`;
      } catch (e) {
        await db.exec("rollback to savepoint ayuda");
        return String((e as { code?: unknown }).code);
      }
    });
    assert.include(["CV052", "vacio"], codigo, `sin nadie abierto, la ayuda ${codigo}`);
  });
});

describe("RF-TAL-25: quién ve el panel cuando un rol deja de regir", () => {
  it("RF-TAL-25: una persona cuyo rol del catálogo ya no rige no figura entre quienes ven el panel", async () => {
    await comoSuperusuario(db);
    await db.exec(`
      insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, sistema)
        values ('de_retiro_panel', 'identidad.roles_del_equipo.revisor', 9, timestamptz '2026-12-01 00:00:00+00', 'talento');
      insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde)
        values ('de_retiro_panel', 'cifras', timestamptz '2026-12-01 00:00:00+00');`);
    const retirado = await equipo(db, "de_retiro_panel");
    // El rol deja de regir (lo cambia una migración que aprueba un administrador).
    await db.exec(
      "update control.rol_del_equipo set vigente_hasta = now() - interval '1 second' where codigo = 'de_retiro_panel'",
    );
    // equipo_puede ya no le da ninguna parte: no ve el panel.
    const ve = await enTransaccion(db, async () => {
      await db.exec("set local role coddvisor_app");
      await db.query("select portero.abrir_equipo($1, $2, $3)", [
        LLAVE,
        retirado.cuenta,
        retirado.sesion,
      ]);
      await db.exec("reset role");
      await db.exec("set local role coddvisor_puertas_empleo");
      return (await db.query<{ v: boolean }>("select identidad.equipo_puede('cifras') as v"))
        .rows[0]?.v;
    });
    assert.isFalse(ve, "la persona con el rol retirado todavía ve las cifras");
    const personas = await enTransaccion(db, async () => {
      await db.exec("set local role coddvisor_app");
      await db.query("select portero.abrir_equipo($1, $2, $3)", [
        LLAVE,
        deTalento.cuenta,
        deTalento.sesion,
      ]);
      return (
        (await db.query<{ p: { cuentaId: string }[] }>("select empleo.quienes_ven_el_panel() as p"))
          .rows[0]?.p ?? []
      );
    });
    assert.notInclude(
      personas.map((p) => p.cuentaId),
      retirado.cuenta,
      "quienes_ven_el_panel lista a alguien cuyo rol ya no rige y no ve nada del panel",
    );
  });
});
