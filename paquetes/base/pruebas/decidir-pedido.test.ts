// Acceso entre sistemas, T9 (RF-NEG-12): la puerta identidad.decidir_pedido.
// Quien administra el equipo en el sistema destino, abierto por el portero
// con su segundo paso, acepta (eligiendo el rol) o rechaza un pedido. El rol
// que elige es de los que se ofrecen por pedido en ese sistema; el rol del
// origen no viaja. Corre con PGlite y siempre como coddvisor_app.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { pedidoDePrueba } from "./acceso.ts";
import { baseMigrada, codigoDeError, comoRol, cuentaDePrueba } from "./apoyo.ts";
import { ponerEnEspera } from "./app-apoyo.ts";
import { llaveDe, sembrarElSistema } from "./sistema.ts";
import { equipo, LLAVE, sembrarTalento } from "./talento.ts";

describe("RF-NEG-12: decidir un pedido de acceso", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await baseMigrada();
    await sembrarTalento(db);
    await sembrarElSistema(db);
    // Roles del sistema «sistema»: uno que administra los accesos y uno que se ofrece por pedido.
    await db.exec(`
      insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, sistema, es_ofrecible_por_pedido) values
        ('admin_de_sistema', 'identidad.roles_del_equipo.administrador', 20, timestamptz '2026-12-01 00:00:00+00', 'sistema', false),
        ('cifras_de_sistema', 'identidad.roles_del_equipo.solo_cifras', 21, timestamptz '2026-12-01 00:00:00+00', 'sistema', true);
      insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde) values
        ('admin_de_sistema', 'cifras', timestamptz '2026-12-01 00:00:00+00'),
        ('admin_de_sistema', 'accesos', timestamptz '2026-12-01 00:00:00+00'),
        ('cifras_de_sistema', 'cifras', timestamptz '2026-12-01 00:00:00+00');
      -- Tres roles de Talento que se ofrecen por pedido pero hoy no rigen: uno que ya terminó, uno que
      -- empieza en 2099 y uno cuyas partes ya terminaron.
      insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, vigente_hasta, sistema, es_ofrecible_por_pedido) values
        ('rol_vencido', 'identidad.roles_del_equipo.solo_cifras', 30, timestamptz '2026-01-01 00:00:00+00', timestamptz '2026-06-01 00:00:00+00', 'talento', true),
        ('rol_futuro', 'identidad.roles_del_equipo.solo_cifras', 31, timestamptz '2099-01-01 00:00:00+00', null, 'talento', true),
        ('rol_partes_vencidas', 'identidad.roles_del_equipo.solo_cifras', 32, timestamptz '2026-01-01 00:00:00+00', null, 'talento', true);
      insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde, vigente_hasta) values
        ('rol_vencido', 'cifras', timestamptz '2026-01-01 00:00:00+00', timestamptz '2026-06-01 00:00:00+00'),
        ('rol_futuro', 'cifras', timestamptz '2099-01-01 00:00:00+00', null),
        ('rol_partes_vencidas', 'cifras', timestamptz '2026-01-01 00:00:00+00', timestamptz '2026-06-01 00:00:00+00');`);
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
      [llaveDe(sistema), t.cuenta, t.sesion, sistema],
    );
    assert.isTrue(r.rows[0]?.ok, "el portero no abrió");
  }

  const decidir = (op: string, pedido: string, acepta: boolean, rol: string | null) =>
    codigoDeError(db, "select identidad.decidir_pedido($1, $2, $3, $4)", [op, pedido, acepta, rol]);
  const decidirYLeer = async (op: string, pedido: string, acepta: boolean, rol: string | null) =>
    (
      await db.query<{ s: string }>("select identidad.decidir_pedido($1, $2, $3, $4) as s", [
        op,
        pedido,
        acepta,
        rol,
      ])
    ).rows[0]?.s;

  /** Quien administra los accesos en Talento y un pedido de «sistema» hacia Talento para otra persona. */
  async function escena() {
    const admin = await equipo(db, "administrador", true, "talento");
    const persona = await cuentaDePrueba(db);
    const pidio = await cuentaDePrueba(db);
    const pedido = await pedidoDePrueba(db, {
      cuenta: persona,
      pidio,
      origen: "sistema",
      destino: "talento",
    });
    // Lo que la persona tiene hoy en el origen: solo informa y no viaja.
    await db.query(
      "update control.pedido_de_acceso set rol_de_origen = 'cifras_de_sistema' where id = $1",
      [pedido.id],
    );
    return { admin, persona, pedido };
  }
  const del = async (id: string) =>
    (
      await db.query<{
        situacion: string;
        rol_dado: string | null;
        rol_de_origen: string | null;
        decidio_por: string | null;
        rechazado_en: string | null;
      }>(
        "select situacion, rol_dado, rol_de_origen, decidio_por, rechazado_en::text from control.pedido_de_acceso where id = $1",
        [id],
      )
    ).rows[0];

  it("RF-NEG-12: el rol es el elegido: al aceptar, el pedido espera a la persona con ese rol y queda anotado quién decidió", async () => {
    await conTransaccion(async () => {
      const { admin, persona, pedido } = await escena();
      await abrir(admin, "talento");
      assert.equal(
        await decidirYLeer(crypto.randomUUID(), pedido.id, true, "solo_cifras"),
        "pendiente_persona",
      );
      await db.exec("reset role");
      const p = await del(pedido.id);
      assert.equal(p?.situacion, "pendiente_persona");
      assert.equal(p?.rol_dado, "solo_cifras", "el rol dado es el que eligió el destino");
      assert.notEqual(p?.rol_dado, p?.rol_de_origen, "el rol de origen no viaja");
      assert.equal(p?.decidio_por, admin.cuenta);
      const nota = (
        await db.query<{ tipo: string; actor_id: string; cuenta_id: string; sistema: string }>(
          "select tipo, actor_id, cuenta_id, sistema from control.anotacion_del_equipo where pedido_id = $1",
          [pedido.id],
        )
      ).rows;
      assert.deepEqual(nota, [
        {
          tipo: "decision_destino",
          actor_id: admin.cuenta,
          cuenta_id: persona,
          sistema: "talento",
        },
      ]);
    });
  });

  it("RF-NEG-12: al rechazar, el pedido queda rechazado por el destino con su fecha y se espera 24 horas para repetirlo", async () => {
    await conTransaccion(async () => {
      const { admin, pedido } = await escena();
      await abrir(admin, "talento");
      assert.equal(
        await decidirYLeer(crypto.randomUUID(), pedido.id, false, null),
        "rechazado_destino",
      );
      await db.exec("reset role");
      const p = await del(pedido.id);
      assert.equal(p?.situacion, "rechazado_destino");
      assert.isNotNull(p?.rechazado_en);
      assert.isNull(p?.rol_dado);
      assert.equal(p?.decidio_por, admin.cuenta);
      const n = (
        await db.query<{ n: number }>(
          "select count(*)::int as n from control.anotacion_del_equipo where pedido_id = $1 and tipo = 'decision_destino'",
          [pedido.id],
        )
      ).rows[0]?.n;
      assert.equal(n, 1);
    });
  });

  it("RF-NEG-12: sin el código no se acepta: recién entrado con Google el portero abre solo la revisión, y la puerta no lo deja decidir (CV052)", async () => {
    await conTransaccion(async () => {
      const { pedido } = await escena();
      const sinPaso = await equipo(db, "administrador", false, "talento");
      await comoRol(db, "coddvisor_app");
      const abierto = (
        await db.query<{ ok: boolean }>("select portero.abrir_equipo_de($1, $2, $3, $4) as ok", [
          LLAVE,
          sinPaso.cuenta,
          sinPaso.sesion,
          "talento",
        ])
      ).rows[0]?.ok;
      assert.isTrue(abierto, "abre la revisión (RF-TAL-06)");
      assert.equal(await decidir(crypto.randomUUID(), pedido.id, true, "solo_cifras"), "CV052");
    });
  });

  it("RF-NEG-15 y RF-NEG-12: con la app de códigos en espera no se acepta un pedido (CV361), y rechazarlo sí se puede", async () => {
    await conTransaccion(async () => {
      const { admin, pedido } = await escena();
      await ponerEnEspera(db, admin.cuenta);
      await abrir(admin, "talento");
      assert.strictEqual(
        await decidir(crypto.randomUUID(), pedido.id, true, "solo_cifras"),
        "CV361",
      );
      assert.isNull(await decidir(crypto.randomUUID(), pedido.id, false, null));
    });
  });

  it("RF-NEG-12: solo decide quien administra el equipo en el sistema destino (CV052, CV107)", async () => {
    await conTransaccion(async () => {
      // Un revisor de Talento no administra accesos.
      const { pedido } = await escena();
      const revisor = await equipo(db, "revisor", true, "talento");
      await abrir(revisor, "talento");
      assert.equal(await decidir(crypto.randomUUID(), pedido.id, true, "solo_cifras"), "CV052");
    });
    await conTransaccion(async () => {
      // Quien administra «sistema» no decide un pedido hacia Talento: para él no existe.
      const { pedido } = await escena();
      const otro = await equipo(db, "admin_de_sistema", true, "sistema");
      await abrir(otro, "sistema");
      assert.equal(await decidir(crypto.randomUUID(), pedido.id, true, "solo_cifras"), "CV107");
    });
    await conTransaccion(async () => {
      const { admin } = await escena();
      await abrir(admin, "talento");
      assert.equal(
        await decidir(crypto.randomUUID(), crypto.randomUUID(), true, "solo_cifras"),
        "CV107",
      );
    });
  });

  it("RF-NEG-12: un rol no ofrecible, como administra, se rechaza (CV110); y solo con un rol del destino", async () => {
    await conTransaccion(async () => {
      const { admin, pedido } = await escena();
      await abrir(admin, "talento");
      assert.equal(
        await decidir(crypto.randomUUID(), pedido.id, true, "administrador"),
        "CV110",
        "administra",
      );
      assert.equal(
        await decidir(crypto.randomUUID(), pedido.id, true, "cifras_de_sistema"),
        "CV110",
        "de otro sistema",
      );
      assert.equal(
        await decidir(crypto.randomUUID(), pedido.id, true, "no_existe"),
        "CV110",
        "que no existe",
      );
      assert.equal(await decidir(crypto.randomUUID(), pedido.id, true, null), "CV110", "sin rol");
      await db.exec("reset role");
      assert.equal((await del(pedido.id))?.situacion, "pendiente_destino");
    });
  });

  it("RF-NEG-12: un rol que hoy no rige no se da por pedido, ni vencido, ni futuro, ni con sus partes terminadas (CV110)", async () => {
    await conTransaccion(async () => {
      const { admin, pedido } = await escena();
      await abrir(admin, "talento");
      for (const rol of ["rol_vencido", "rol_futuro", "rol_partes_vencidas"]) {
        assert.equal(await decidir(crypto.randomUUID(), pedido.id, true, rol), "CV110", rol);
      }
      await db.exec("reset role");
      assert.equal((await del(pedido.id))?.situacion, "pendiente_destino");
    });
  });

  it("RF-NEG-12: al aceptar se mira de nuevo a la persona: cuenta que ya no está activa (CV100) o que ya entró al destino (CV103); rechazar sí se puede", async () => {
    for (const [cambio, codigo] of [
      ["situacion = 'suspendida'", "CV100"],
      ["estado = 'eliminado'", "CV100"],
    ] as const) {
      await conTransaccion(async () => {
        const { admin, persona, pedido } = await escena();
        await db.query(`update control.cuenta set ${cambio} where id = $1`, [persona]);
        await abrir(admin, "talento");
        assert.equal(
          await decidir(crypto.randomUUID(), pedido.id, true, "solo_cifras"),
          codigo,
          cambio,
        );
        assert.equal(
          await decidirYLeer(crypto.randomUUID(), pedido.id, false, null),
          "rechazado_destino",
        );
      });
    }
    await conTransaccion(async () => {
      const { admin, persona, pedido } = await escena();
      await db.query(
        "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (gen_random_uuid(), $1, 'revisor', now() - interval '1 hour', 'talento', 'piso')",
        [persona],
      );
      await abrir(admin, "talento");
      assert.equal(await decidir(crypto.randomUUID(), pedido.id, true, "solo_cifras"), "CV103");
      assert.equal(
        await decidirYLeer(crypto.randomUUID(), pedido.id, false, null),
        "rechazado_destino",
      );
    });
  });

  it("RF-NEG-12: el catálogo no cambia el rol a mitad de una decisión: decidir toma el candado compartido del rol y el catálogo espera el exclusivo", async () => {
    // El disparador del catálogo existe y toma el candado exclusivo por rol.
    const t = (
      await db.query<{ n: number }>(
        "select count(*)::int as n from pg_trigger where tgrelid = 'control.rol_del_equipo'::regclass and tgname = 'espera_decisiones' and tgenabled = 'A'",
      )
    ).rows[0]?.n;
    assert.equal(t, 1, "el catálogo no espera a las decisiones en curso (con enable always)");
    await conTransaccion(async () => {
      const { admin, pedido } = await escena();
      await abrir(admin, "talento");
      await decidirYLeer(crypto.randomUUID(), pedido.id, true, "solo_cifras");
      await db.exec("reset role");
      const n = (
        await db.query<{ n: number }>(
          `select count(*)::int as n from pg_locks
            where locktype = 'advisory' and mode = 'ShareLock' and granted
              and ((classid::bigint << 32) | objid::bigint) = pg_catalog.hashtextextended('identidad.equipo.rol|solo_cifras', 0)`,
        )
      ).rows[0]?.n;
      assert.equal(n, 1, "decidir no toma el candado compartido del rol elegido");
    });
  });

  it("RF-NEG-12: si el rol dado deja de regir, los pedidos que esperaban a la persona con ese rol se cierran y los demás siguen", async () => {
    await conTransaccion(async () => {
      const a = await escena();
      const b = await escena();
      await abrir(a.admin, "talento");
      await decidirYLeer(crypto.randomUUID(), a.pedido.id, true, "solo_cifras");
      await decidirYLeer(crypto.randomUUID(), b.pedido.id, true, "revisor");
      await db.exec("reset role");
      await db.exec(
        "update control.rol_del_equipo set es_ofrecible_por_pedido = false where codigo = 'solo_cifras'",
      );
      assert.equal((await del(a.pedido.id))?.situacion, "cerrado");
      assert.equal((await del(b.pedido.id))?.situacion, "pendiente_persona");
    });
  });

  it("RF-NEG-12: un pedido vencido no se acepta (CV109) y uno ya decidido no se vuelve a decidir (CV108)", async () => {
    await conTransaccion(async () => {
      const { admin, pedido } = await escena();
      await db.exec(
        "alter table control.pedido_de_acceso disable trigger ciclo, disable trigger sello",
      );
      await db.query(
        "update control.pedido_de_acceso set vence_en = now() - interval '1 day', creado_en = now() - interval '8 days' where id = $1",
        [pedido.id],
      );
      await db.exec(
        "alter table control.pedido_de_acceso enable always trigger ciclo, enable always trigger sello",
      );
      await abrir(admin, "talento");
      assert.equal(await decidir(crypto.randomUUID(), pedido.id, true, "solo_cifras"), "CV109");
    });
    await conTransaccion(async () => {
      const { admin, pedido } = await escena();
      await abrir(admin, "talento");
      await decidirYLeer(crypto.randomUUID(), pedido.id, false, null);
      assert.equal(await decidir(crypto.randomUUID(), pedido.id, true, "solo_cifras"), "CV108");
    });
  });

  it("RF-NEG-12: repetir la decisión con el mismo número de operación da lo mismo; con otros datos, CV051", async () => {
    await conTransaccion(async () => {
      const { admin, pedido } = await escena();
      await abrir(admin, "talento");
      const op = crypto.randomUUID();
      assert.equal(await decidirYLeer(op, pedido.id, true, "solo_cifras"), "pendiente_persona");
      assert.equal(await decidirYLeer(op, pedido.id, true, "solo_cifras"), "pendiente_persona");
      assert.equal(await decidir(op, pedido.id, true, "revisor"), "CV051");
      await db.exec("reset role");
      const n = (
        await db.query<{ n: number }>(
          "select count(*)::int as n from control.anotacion_del_equipo where pedido_id = $1 and tipo = 'decision_destino'",
          [pedido.id],
        )
      ).rows[0]?.n;
      assert.equal(n, 1);
    });
  });

  it("RF-NEG-12: un contexto de negocio o de una persona sola no decide (CV052)", async () => {
    await conTransaccion(async () => {
      const { admin, pedido } = await escena();
      await comoRol(db, "coddvisor_app");
      await db.query("select portero.abrir_persona($1, $2)", [LLAVE, admin.cuenta]);
      assert.equal(await decidir(crypto.randomUUID(), pedido.id, true, "solo_cifras"), "CV052");
    });
  });

  it("RF-NEG-12: decidir no necesita permiso de bloqueo sobre el catálogo de roles: el disparador no pide candados que la puerta no tiene", async () => {
    // Antes de T9 el disparador tomaba for share sobre el rol dado; con el rol de la puerta daba 42501.
    await conTransaccion(async () => {
      const { admin, pedido } = await escena();
      await abrir(admin, "talento");
      assert.isNull(await decidir(crypto.randomUUID(), pedido.id, true, "revisor"));
    });
  });

  it("RF-NEG-12: es una puerta con su dueño (BD-14): la aplicación la ejecuta; el rol de libros y el público, no", async () => {
    const r = (
      await db.query<{ dueno: string; app: boolean; libros: boolean; publico: boolean }>(
        `select pg_get_userbyid(proowner) as dueno,
                has_function_privilege('coddvisor_app', oid, 'execute') as app,
                has_function_privilege('coddvisor_libros', oid, 'execute') as libros,
                has_function_privilege('public', oid, 'execute') as publico
           from pg_proc where oid = 'identidad.decidir_pedido(uuid, uuid, boolean, text)'::regprocedure`,
      )
    ).rows[0];
    assert.equal(r?.dueno, "coddvisor_puertas_identidad");
    assert.isTrue(r?.app);
    assert.isFalse(r?.libros);
    assert.isFalse(r?.publico);
  });
});
