// Acceso entre sistemas, T11 (RF-NEG-12, RF-TAL-06): la puerta
// identidad.suspender_en_todos. Quien administra el equipo en un sistema, con su
// segundo paso, cierra de una vez todos los accesos que una persona consiguió por
// pedido, en todos los sistemas, y queda anotado quién lo hizo. El piso no se
// suspende y nadie se suspende a sí mismo. Corre con PGlite, como coddvisor_app.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { pedidoDePrueba } from "./acceso.ts";
import { baseMigrada, codigoDeError, comoRol, cuentaDePrueba } from "./apoyo.ts";
import { enNegocio, equipo, LLAVE, negocioNuevo, sembrarTalento } from "./talento.ts";

describe("RF-NEG-12: suspender en todos los sistemas", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await baseMigrada();
    await sembrarTalento(db);
    // Dos sistemas más y sus roles: uno que administra los accesos en «sistema», y roles que se ofrecen por pedido.
    await db.exec(`
      insert into control.sistema_del_equipo (codigo, clave_de_texto, orden) values
        ('tercero', 'identidad.sistemas_del_equipo.sistema', 3),
        ('cuarto', 'identidad.sistemas_del_equipo.sistema', 4);
      insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, sistema, ofrecible_por_pedido) values
        ('admin_de_sistema', 'identidad.roles_del_equipo.administrador', 20, timestamptz '2026-12-01 00:00:00+00', 'sistema', false),
        ('cifras_de_sistema', 'identidad.roles_del_equipo.solo_cifras', 21, timestamptz '2026-12-01 00:00:00+00', 'sistema', true),
        ('cifras_de_tercero', 'identidad.roles_del_equipo.solo_cifras', 22, timestamptz '2026-12-01 00:00:00+00', 'tercero', true);
      insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde) values
        ('admin_de_sistema', 'cifras', timestamptz '2026-12-01 00:00:00+00'),
        ('admin_de_sistema', 'accesos', timestamptz '2026-12-01 00:00:00+00'),
        ('cifras_de_sistema', 'cifras', timestamptz '2026-12-01 00:00:00+00'),
        ('cifras_de_tercero', 'cifras', timestamptz '2026-12-01 00:00:00+00');`);
  });
  afterAll(async () => {
    await db.close();
  });

  async function conTransaccion<T>(fn: () => Promise<T>): Promise<T> {
    await db.exec("begin");
    try {
      return await fn();
    } finally {
      await db.exec("rollback");
    }
  }

  async function abrir(t: { cuenta: string; sesion: string }, sistema: string) {
    await comoRol(db, "coddvisor_app");
    const r = await db.query<{ ok: boolean }>(
      "select portero.abrir_equipo_de($1, $2, $3, $4) as ok",
      [LLAVE, t.cuenta, t.sesion, sistema],
    );
    assert.isTrue(r.rows[0]?.ok, "el portero no abrió");
  }

  const suspender = (op: string, cuenta: string) =>
    codigoDeError(db, "select identidad.suspender_en_todos($1, $2)", [op, cuenta]);
  const suspenderYLeer = async (op: string, cuenta: string) =>
    (
      await db.query<{ n: number }>("select identidad.suspender_en_todos($1, $2) as n", [
        op,
        cuenta,
      ])
    ).rows[0]?.n;
  const accesos = async (cuenta: string) =>
    (
      await db.query<{ sistema: string; origen: string; estado: string }>(
        "select sistema, origen, estado from control.equipo_coddvisor where cuenta_id = $1 order by sistema",
        [cuenta],
      )
    ).rows;

  /**
   * Quien administra los accesos en «sistema» y una persona con su piso en «sistema» y dos accesos por
   * pedido, en Talento y en «tercero»; además, un pedido suyo todavía abierto hacia «cuarto».
   */
  async function escena() {
    const admin = await equipo(db, "admin_de_sistema", true, "sistema");
    const persona = await equipo(db, "cifras_de_sistema", true, "sistema");
    const talento = await pedidoDePrueba(db, {
      cuenta: persona.cuenta,
      origen: "sistema",
      destino: "talento",
      situacion: "aceptado",
      rol: "revisor",
    });
    const tercero = await pedidoDePrueba(db, {
      cuenta: persona.cuenta,
      origen: "sistema",
      destino: "tercero",
      situacion: "aceptado",
      rol: "cifras_de_tercero",
    });
    const abierto = await pedidoDePrueba(db, {
      cuenta: persona.cuenta,
      origen: "sistema",
      destino: "cuarto",
    });
    return { admin, persona, pedidos: { talento, tercero, abierto } };
  }

  it("RF-NEG-12: suspender todo cierra los dos accesos y anota quién", async () => {
    await conTransaccion(async () => {
      const { admin, persona, pedidos } = await escena();
      await abrir(admin, "sistema");
      assert.equal(await suspenderYLeer(crypto.randomUUID(), persona.cuenta), 2);
      await db.exec("reset role");
      assert.deepEqual(await accesos(persona.cuenta), [
        { sistema: "sistema", origen: "piso", estado: "activo" },
        { sistema: "talento", origen: "pedido", estado: "inactivo" },
        { sistema: "tercero", origen: "pedido", estado: "inactivo" },
      ]);
      const notas = (
        await db.query<{
          tipo: string;
          actor_id: string;
          cuenta_id: string;
          sistema: string;
          pedido_id: string | null;
        }>(
          "select tipo, actor_id, cuenta_id, sistema, pedido_id from control.anotacion_del_equipo where cuenta_id = $1 and tipo = 'suspension' order by sistema",
          [persona.cuenta],
        )
      ).rows;
      assert.deepEqual(notas, [
        {
          tipo: "suspension",
          actor_id: admin.cuenta,
          cuenta_id: persona.cuenta,
          sistema: "talento",
          pedido_id: null,
        },
        {
          tipo: "suspension",
          actor_id: admin.cuenta,
          cuenta_id: persona.cuenta,
          sistema: "tercero",
          pedido_id: null,
        },
      ]);
      // Los pedidos que dieron esos accesos y el que seguía abierto quedan cerrados.
      const situaciones = (
        await db.query<{ id: string; situacion: string }>(
          "select id, situacion from control.pedido_de_acceso where cuenta_id = $1",
          [persona.cuenta],
        )
      ).rows;
      for (const p of situaciones) assert.equal(p.situacion, "cerrado", p.id);
      assert.equal(situaciones.length, Object.keys(pedidos).length);
    });
  });

  it("RF-NEG-12: después de suspender, la persona ya no entra a esos sistemas", async () => {
    await conTransaccion(async () => {
      const { admin, persona } = await escena();
      await abrir(admin, "sistema");
      await suspenderYLeer(crypto.randomUUID(), persona.cuenta);
      const entra = async (sistema: string) =>
        (
          await db.query<{ ok: boolean }>("select portero.abrir_equipo_de($1, $2, $3, $4) as ok", [
            LLAVE,
            persona.cuenta,
            persona.sesion,
            sistema,
          ])
        ).rows[0]?.ok;
      assert.isFalse(await entra("talento"));
      assert.isFalse(await entra("tercero"));
      assert.isTrue(await entra("sistema"), "su piso sigue");
    });
  });

  it("RF-TAL-06: el piso no se suspende: quien solo tiene piso conserva todos sus accesos", async () => {
    await conTransaccion(async () => {
      const admin = await equipo(db, "admin_de_sistema", true, "sistema");
      const persona = await equipo(db, "cifras_de_sistema", true, "sistema");
      await db.query(
        "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (gen_random_uuid(), $1, 'revisor', now() - interval '1 hour', 'talento', 'piso')",
        [persona.cuenta],
      );
      await abrir(admin, "sistema");
      assert.equal(await suspenderYLeer(crypto.randomUUID(), persona.cuenta), 0);
      await db.exec("reset role");
      assert.deepEqual(await accesos(persona.cuenta), [
        { sistema: "sistema", origen: "piso", estado: "activo" },
        { sistema: "talento", origen: "piso", estado: "activo" },
      ]);
    });
  });

  it("RF-NEG-12: nadie se suspende a sí mismo (CV113)", async () => {
    await conTransaccion(async () => {
      const admin = await equipo(db, "admin_de_sistema", true, "sistema");
      await abrir(admin, "sistema");
      assert.equal(await suspender(crypto.randomUUID(), admin.cuenta), "CV113");
    });
  });

  it("RF-NEG-12: solo suspende quien administra el equipo en su sistema (CV052), y a alguien de ese sistema (CV101)", async () => {
    await conTransaccion(async () => {
      const { persona } = await escena();
      // Quien solo ve cifras no suspende.
      const otro = await equipo(db, "cifras_de_sistema", true, "sistema");
      await abrir(otro, "sistema");
      assert.equal(await suspender(crypto.randomUUID(), persona.cuenta), "CV052");
    });
    await conTransaccion(async () => {
      // A quien no tiene acceso en el sistema de quien suspende, no lo suspende.
      const admin = await equipo(db, "admin_de_sistema", true, "sistema");
      const ajena = await equipo(db, "revisor", true, "talento");
      const sinCuentaDeEquipo = await cuentaDePrueba(db);
      await abrir(admin, "sistema");
      assert.equal(await suspender(crypto.randomUUID(), ajena.cuenta), "CV101");
      assert.equal(await suspender(crypto.randomUUID(), sinCuentaDeEquipo), "CV101");
    });
  });

  it("RF-NEG-12: un contexto de negocio no suspende (CV052)", async () => {
    const g = await negocioNuevo(db);
    const persona = await equipo(db, "cifras_de_sistema", true, "sistema");
    await enNegocio(db, g, async () => {
      assert.equal(await suspender(crypto.randomUUID(), persona.cuenta), "CV052");
    });
  });

  it("RF-NEG-12: repetir con el mismo número de operación da lo mismo; con otros datos, CV051", async () => {
    await conTransaccion(async () => {
      const { admin, persona } = await escena();
      const otra = await equipo(db, "cifras_de_sistema", true, "sistema");
      await abrir(admin, "sistema");
      const op = crypto.randomUUID();
      assert.equal(await suspenderYLeer(op, persona.cuenta), 2);
      assert.equal(await suspenderYLeer(op, persona.cuenta), 2);
      assert.equal(await suspender(op, otra.cuenta), "CV051");
      await db.exec("reset role");
      const n = (
        await db.query<{ n: number }>(
          "select count(*)::int as n from control.anotacion_del_equipo where cuenta_id = $1 and tipo = 'suspension'",
          [persona.cuenta],
        )
      ).rows[0]?.n;
      assert.equal(n, 2);
    });
  });

  it("RF-NEG-12: es una puerta con su dueño (BD-14): la aplicación la ejecuta; el rol de libros y el público, no", async () => {
    const r = (
      await db.query<{ dueno: string; app: boolean; libros: boolean; publico: boolean }>(
        `select pg_get_userbyid(proowner) as dueno,
                has_function_privilege('coddvisor_app', oid, 'execute') as app,
                has_function_privilege('coddvisor_libros', oid, 'execute') as libros,
                has_function_privilege('public', oid, 'execute') as publico
           from pg_proc where oid = 'identidad.suspender_en_todos(uuid, uuid)'::regprocedure`,
      )
    ).rows[0];
    assert.equal(r?.dueno, "coddvisor_puertas_identidad");
    assert.isTrue(r?.app);
    assert.isFalse(r?.libros);
    assert.isFalse(r?.publico);
  });
});
