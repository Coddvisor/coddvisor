// RF-TAL-25, RF-TAL-04, BD-14 y BD-18: intentos de leer lo del panel del equipo
// (nombres de negocios, quién ve el panel, lo anotado) sin deber. Salieron de la
// revisión adversaria de R13, solicitud 3 (plan:
// arquitectura/talento/rondas/r13-el-panel-del-equipo). Todo corre como
// coddvisor_app (set local role), nunca como superusuario. Corre con PGlite.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, comoSuperusuario } from "./apoyo.ts";
import { LLAVE_DEL_SISTEMA, sembrarElSistema } from "./sistema.ts";
import {
  avisoVisible,
  type Equipo,
  enEquipo,
  enNegocio,
  equipo,
  equipoSinAbrir,
  negocioNuevo,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let revisa: Equipo;
let administra: Equipo;
let cifras: Equipo;

beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  await sembrarElSistema(db);
  revisa = await equipo(db);
  administra = await equipo(db, "administrador");
  cifras = await equipo(db, "solo_cifras");
});
afterAll(async () => {
  await db.close();
});

/** Como la aplicación, sin abrir nada. */
async function comoAppSinContexto<T>(fn: () => Promise<T>): Promise<T> {
  await db.exec("begin");
  try {
    await comoRol(db, "coddvisor_app");
    return await fn();
  } finally {
    await db.exec("rollback");
  }
}

describe("BD-14: las puertas de identidad del panel no las llama la aplicación", () => {
  it("BD-14: coddvisor_app no ejecuta identidad.nombres_del_equipo con una lista arbitraria", async () => {
    const codigo = await comoAppSinContexto(() =>
      codigoDeError(db, "select * from identidad.nombres_del_equipo($1::uuid[])", [
        [administra.cuenta, revisa.cuenta],
      ]),
    );
    assert.equal(codigo, "42501");
  });

  it("BD-14: coddvisor_app no ejecuta identidad.vigentes_del_equipo", async () => {
    const codigo = await comoAppSinContexto(() =>
      codigoDeError(db, "select * from identidad.vigentes_del_equipo()"),
    );
    assert.equal(codigo, "42501");
  });

  it("BD-14: ni siquiera con el equipo abierto como administrador", async () => {
    const codigo = await enEquipo(db, administra, () =>
      codigoDeError(db, "select * from identidad.nombres_del_equipo($1::uuid[])", [
        [administra.cuenta],
      ]),
    );
    assert.equal(codigo, "42501");
  });
});

describe("RF-TAL-25: sin contexto, con un negocio o con el sistema equivocado", () => {
  const PUERTAS = [
    "select empleo.negocios_del_equipo(null, 10)",
    "select empleo.quienes_ven_el_panel()",
    "select empleo.lo_anotado(null, 10)",
    "select empleo.equipo_ve('quienes')",
  ];

  it("RF-TAL-25: sin abrir nada: CV052 en todas", async () => {
    for (const sql of PUERTAS)
      assert.equal(await comoAppSinContexto(() => codigoDeError(db, sql)), "CV052", sql);
  });

  it("RF-TAL-25: con un negocio abierto (su dueño): CV052 en todas", async () => {
    const g = await negocioNuevo(db);
    for (const sql of PUERTAS)
      assert.equal(await enNegocio(db, g, () => codigoDeError(db, sql)), "CV052", sql);
  });

  it("RF-TAL-25: administrador sin el código, que entró hace 13 horas: CV052 en todas", async () => {
    const sin = await equipoSinAbrir(db, "administrador");
    for (const sql of PUERTAS)
      assert.equal(await enEquipo(db, sin, () => codigoDeError(db, sql)), "CV052", sql);
  });

  it("RF-TAL-25, RF-TAL-06: administrador recién entrado y sin el código: solo la lista de negocios", async () => {
    const sin = await equipo(db, "administrador", false);
    for (const sql of PUERTAS)
      assert.equal(
        await enEquipo(db, sin, () => codigoDeError(db, sql)),
        sql.includes("negocios_del_equipo") ? null : "CV052",
        sql,
      );
  });

  it("RF-TAL-25: solo cifras: CV052 en todas", async () => {
    for (const sql of PUERTAS)
      assert.equal(await enEquipo(db, cifras, () => codigoDeError(db, sql)), "CV052", sql);
  });

  it("RF-TAL-25: administrador de otro sistema, abierto en su sistema con «quienes» y «cola»: CV052", async () => {
    await comoSuperusuario(db);
    await db.exec(`
      insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, sistema)
        values ('fuga_admin_sistema', 'identidad.roles_del_equipo.administrador', 19, timestamptz '2026-12-01 00:00:00+00', 'sistema');
      insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde) values
        ('fuga_admin_sistema', 'cifras', timestamptz '2026-12-01 00:00:00+00'),
        ('fuga_admin_sistema', 'cola', timestamptz '2026-12-01 00:00:00+00'),
        ('fuga_admin_sistema', 'quienes', timestamptz '2026-12-01 00:00:00+00');`);
    const otro = await equipo(db, "fuga_admin_sistema", true, "sistema");
    for (const sql of PUERTAS) {
      await db.exec("begin");
      try {
        await comoRol(db, "coddvisor_app");
        const ok = (
          await db.query<{ ok: boolean }>(
            "select portero.abrir_equipo_de($1, $2, $3, 'sistema') as ok",
            [LLAVE_DEL_SISTEMA, otro.cuenta, otro.sesion],
          )
        ).rows[0]?.ok;
        assert.isTrue(ok);
        assert.equal(await codigoDeError(db, sql), "CV052", sql);
      } finally {
        await db.exec("rollback");
      }
    }
  });

  it("RF-TAL-25: después de leer los negocios, la aplicación no queda con un negocio abierto", async () => {
    const g = await negocioNuevo(db, { nombre: "Fuga Contexto", ruc: "fuga-ctx", direccion: "D" });
    await avisoVisible(db, g, revisa);
    const visto = await enEquipo(db, revisa, async () => {
      await db.query("select empleo.negocios_del_equipo(null, 100)");
      return (
        await db.query<{ t: string | null; n: number }>(
          "select nucleo.tenant_actual()::text as t, (select count(*)::int from nucleo.tenant) as n",
        )
      ).rows[0];
    });
    assert.isNull(visto?.t ?? null);
    assert.equal(visto?.n, 0);
  });
});

describe("BD-18: lo eliminado no se muestra", () => {
  it("BD-18, RF-TAL-04: un negocio «eliminado» no sale en la lista del panel con su nombre", async () => {
    const g = await negocioNuevo(db, {
      nombre: "Negocio Eliminado Fuga",
      ruc: `fuga-${crypto.randomUUID()}`,
      direccion: "D",
    });
    await avisoVisible(db, g, revisa);
    await comoSuperusuario(db);
    await db.query("update nucleo.tenant set estado = 'eliminado' where id = $1", [g.negocio]);
    const nombres: string[] = [];
    let cursor: string | null = null;
    for (let i = 0; i < 50; i++) {
      const p = await enEquipo(db, revisa, async () => {
        const r = await db.query<{
          p: { filas: { id: string; nombre: string | null }[]; cursor: string | null };
        }>("select empleo.negocios_del_equipo($1, 100) as p", [cursor]);
        return r.rows[0]?.p;
      });
      for (const f of p?.filas ?? []) if (f.nombre) nombres.push(f.nombre);
      cursor = p?.cursor ?? null;
      if (!cursor) break;
    }
    assert.notInclude(nombres, "Negocio Eliminado Fuga");
  });
});
