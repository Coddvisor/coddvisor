// Acceso entre sistemas, T8 (RF-NEG-12): la puerta identidad.pedir_acceso.
// Quien administra el equipo en un sistema, abierto por el portero con ese
// sistema firmado, pide que una persona del equipo con su acceso allí entre
// también a otro sistema. El origen sale del sistema firmado, nunca de la
// solicitud. Corre con PGlite y siempre como coddvisor_app.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { pedidoDePrueba } from "./acceso.ts";
import { baseMigrada, codigoDeError, comoRol, cuentaDePrueba } from "./apoyo.ts";
import { ponerEnEspera, quitarSuApp } from "./app-apoyo.ts";
import { llaveDe, sembrarElSistema } from "./sistema.ts";
import { enNegocio, equipo, LLAVE, negocioNuevo, sembrarTalento } from "./talento.ts";

describe("RF-NEG-12: pedir acceso para alguien del equipo en otro sistema", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await baseMigrada();
    await sembrarTalento(db);
    await sembrarElSistema(db);
    // Un tercer sistema, y roles del sistema «sistema»: uno que administra los accesos,
    // uno que se ofrece por pedido y uno que no.
    await db.exec(`
      insert into control.sistema_del_equipo (codigo, clave_de_texto, orden)
        values ('tercero', 'identidad.sistemas_del_equipo.sistema', 3);
      insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, sistema, es_ofrecible_por_pedido) values
        ('admin_de_sistema', 'identidad.roles_del_equipo.administrador', 20, timestamptz '2026-12-01 00:00:00+00', 'sistema', false),
        ('cifras_de_sistema', 'identidad.roles_del_equipo.solo_cifras', 21, timestamptz '2026-12-01 00:00:00+00', 'sistema', true);
      insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde) values
        ('admin_de_sistema', 'cifras', timestamptz '2026-12-01 00:00:00+00'),
        ('admin_de_sistema', 'accesos', timestamptz '2026-12-01 00:00:00+00'),
        ('cifras_de_sistema', 'cifras', timestamptz '2026-12-01 00:00:00+00');`);
  });
  afterAll(async () => {
    await db.close();
  });

  /** Corre fn dentro de una transacción que se deshace; antes, `preparar` corre como el dueño de la base. */
  async function conTransaccion<T>(fn: () => Promise<T>): Promise<T> {
    await db.exec("begin");
    try {
      return await fn();
    } finally {
      await db.exec("rollback");
    }
  }

  /** Abre al equipo en el sistema dado como coddvisor_app. */
  async function abrir(t: { cuenta: string; sesion: string }, sistema: string) {
    await comoRol(db, "coddvisor_app");
    const r = await db.query<{ ok: boolean }>(
      "select portero.abrir_equipo_de($1, $2, $3, $4) as ok",
      [llaveDe(sistema), t.cuenta, t.sesion, sistema],
    );
    assert.isTrue(r.rows[0]?.ok, "el portero no abrió");
  }

  const pedir = (op: string, cuenta: string, destino: string) =>
    codigoDeError(db, "select identidad.pedir_acceso($1, $2, $3)", [op, cuenta, destino]);
  const pedirYLeer = async (op: string, cuenta: string, destino: string) =>
    (
      await db.query<{ id: string }>("select identidad.pedir_acceso($1, $2, $3) as id", [
        op,
        cuenta,
        destino,
      ])
    ).rows[0]?.id as string;

  /** Quien administra los accesos en «sistema» y una persona del equipo con acceso allí. */
  async function escena() {
    const admin = await equipo(db, "admin_de_sistema", true, "sistema");
    const persona = await equipo(db, "cifras_de_sistema", true, "sistema");
    return { admin, persona };
  }

  it("RF-NEG-12: el pedido sale con el origen firmado, el rol de la persona en el origen y el vencimiento de la regla", async () => {
    await conTransaccion(async () => {
      const { admin, persona } = await escena();
      await abrir(admin, "sistema");
      const id = await pedirYLeer(crypto.randomUUID(), persona.cuenta, "talento");
      await db.exec("reset role");
      const p = (
        await db.query<{
          sistema_origen: string;
          sistema_destino: string;
          pedido_por: string;
          cuenta_id: string;
          rol_de_origen: string;
          situacion: string;
          dias: number;
        }>(
          `select sistema_origen, sistema_destino, pedido_por, cuenta_id, rol_de_origen, situacion,
                  round(extract(epoch from (vence_en - creado_en)) / 86400)::int as dias
             from control.pedido_de_acceso where id = $1`,
          [id],
        )
      ).rows[0];
      assert.deepEqual(p, {
        sistema_origen: "sistema",
        sistema_destino: "talento",
        pedido_por: admin.cuenta,
        cuenta_id: persona.cuenta,
        rol_de_origen: "cifras_de_sistema",
        situacion: "pendiente_destino",
        dias: 7,
      });
      const nota = (
        await db.query<{ tipo: string; actor_id: string; cuenta_id: string; sistema: string }>(
          "select tipo, actor_id, cuenta_id, sistema from control.anotacion_del_equipo where pedido_id = $1",
          [id],
        )
      ).rows;
      assert.deepEqual(nota, [
        { tipo: "pedido", actor_id: admin.cuenta, cuenta_id: persona.cuenta, sistema: "talento" },
      ]);
    });
  });

  it("RF-NEG-12: el origen lo pone el servidor: la puerta no recibe origen y el pedido sale del sistema en que se abrió", async () => {
    const args = (
      await db.query<{ args: string }>(
        "select pg_get_function_identity_arguments('identidad.pedir_acceso(uuid, uuid, text)'::regprocedure) as args",
      )
    ).rows[0]?.args;
    assert.notMatch(args ?? "", /origen/i);
    await conTransaccion(async () => {
      // Una persona con acceso en Talento que administra: abre en Talento y el pedido sale de Talento.
      const admin = await equipo(db, "administrador", true, "talento");
      const persona = await equipo(db, "revisor", true, "talento");
      await abrir(admin, "talento");
      const id = await pedirYLeer(crypto.randomUUID(), persona.cuenta, "sistema");
      await db.exec("reset role");
      const o = (
        await db.query<{ sistema_origen: string }>(
          "select sistema_origen from control.pedido_de_acceso where id = $1",
          [id],
        )
      ).rows[0];
      assert.equal(o?.sistema_origen, "talento");
    });
  });

  it("RF-NEG-12: solo pide quien administra el equipo en ese sistema, con su segundo paso (CV052)", async () => {
    await conTransaccion(async () => {
      const { persona } = await escena();
      // Quien solo ve cifras no pide.
      await abrir(persona, "sistema");
      assert.equal(await pedir(crypto.randomUUID(), persona.cuenta, "talento"), "CV052");
    });
    await conTransaccion(async () => {
      // Un revisor de Talento no administra accesos, ni aunque abra en su sistema.
      const revisor = await equipo(db, "revisor", true, "talento");
      const otra = await cuentaDePrueba(db);
      await abrir(revisor, "talento");
      assert.equal(await pedir(crypto.randomUUID(), otra, "sistema"), "CV052");
    });
    await conTransaccion(async () => {
      // Con una persona abierta solo por abrir_persona (sin portero del equipo), tampoco.
      const { admin, persona } = await escena();
      await comoRol(db, "coddvisor_app");
      await db.query("select portero.abrir_persona($1, $2)", [LLAVE, admin.cuenta]);
      assert.equal(await pedir(crypto.randomUUID(), persona.cuenta, "talento"), "CV052");
    });
  });

  it("RF-NEG-15 y RF-NEG-12: con la app de códigos en espera no se pide un acceso (CV361), ni sin una (CV360)", async () => {
    await conTransaccion(async () => {
      const { admin, persona } = await escena();
      await ponerEnEspera(db, admin.cuenta);
      await abrir(admin, "sistema");
      assert.strictEqual(await pedir(crypto.randomUUID(), persona.cuenta, "talento"), "CV361");
      await db.exec("reset role");
      await quitarSuApp(db, admin.cuenta);
      await comoRol(db, "coddvisor_app");
      assert.strictEqual(await pedir(crypto.randomUUID(), persona.cuenta, "talento"), "CV360");
    });
  });

  it("RF-NEG-12: un contexto de negocio no pide acceso del equipo (CV052)", async () => {
    const g = await negocioNuevo(db);
    await enNegocio(db, g, async () => {
      assert.equal(await pedir(crypto.randomUUID(), g.cuenta, "talento"), "CV052");
    });
  });

  it("RF-NEG-12: solo se pide para cuentas que ya existen (CV100) y que tienen su acceso en el origen (CV101)", async () => {
    await conTransaccion(async () => {
      const { admin } = await escena();
      await abrir(admin, "sistema");
      assert.equal(await pedir(crypto.randomUUID(), crypto.randomUUID(), "talento"), "CV100");
    });
    await conTransaccion(async () => {
      const { admin } = await escena();
      // Una cuenta que existe pero no es del equipo en «sistema»: solo lo es en Talento.
      const otra = await equipo(db, "revisor", true, "talento");
      const sinEquipo = await cuentaDePrueba(db);
      await abrir(admin, "sistema");
      assert.equal(await pedir(crypto.randomUUID(), otra.cuenta, "talento"), "CV101");
      assert.equal(await pedir(crypto.randomUUID(), sinEquipo, "talento"), "CV101");
    });
  });

  it("RF-NEG-12: el destino tiene que ser otro sistema del catálogo (22023)", async () => {
    await conTransaccion(async () => {
      const { admin, persona } = await escena();
      await abrir(admin, "sistema");
      assert.equal(
        await pedir(crypto.randomUUID(), persona.cuenta, "sistema"),
        "22023",
        "el mismo",
      );
      assert.equal(
        await pedir(crypto.randomUUID(), persona.cuenta, "inventado"),
        "22023",
        "uno que no existe",
      );
    });
  });

  it("RF-NEG-12: un acceso por pedido no puede pedir un tercer sistema, sin excepciones (CV102)", async () => {
    await conTransaccion(async () => {
      const { admin } = await escena();
      // La persona entró a «sistema» por un pedido aceptado desde Talento.
      const cuenta = await cuentaDePrueba(db);
      await pedidoDePrueba(db, {
        cuenta,
        situacion: "aceptado",
        origen: "talento",
        destino: "sistema",
        rol: "cifras_de_sistema",
      });
      await abrir(admin, "sistema");
      assert.equal(await pedir(crypto.randomUUID(), cuenta, "tercero"), "CV102");
    });
  });

  it("RF-NEG-12: quien ya tiene acceso en el destino no se vuelve a pedir (CV103), ni con un pedido abierto (CV104)", async () => {
    await conTransaccion(async () => {
      const { admin, persona } = await escena();
      await db.query(
        "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (gen_random_uuid(), $1, 'revisor', now() - interval '1 hour', 'talento', 'piso')",
        [persona.cuenta],
      );
      await abrir(admin, "sistema");
      assert.equal(await pedir(crypto.randomUUID(), persona.cuenta, "talento"), "CV103");
    });
    await conTransaccion(async () => {
      const { admin, persona } = await escena();
      await abrir(admin, "sistema");
      assert.isString(await pedirYLeer(crypto.randomUUID(), persona.cuenta, "talento"));
      assert.equal(await pedir(crypto.randomUUID(), persona.cuenta, "talento"), "CV104");
    });
  });

  it("RF-NEG-12: repetir el pedido con el mismo número de operación deja uno solo; con otros datos, CV051", async () => {
    await conTransaccion(async () => {
      const { admin, persona } = await escena();
      await abrir(admin, "sistema");
      const op = crypto.randomUUID();
      const uno = await pedirYLeer(op, persona.cuenta, "talento");
      const otro = await pedirYLeer(op, persona.cuenta, "talento");
      assert.equal(otro, uno, "repetirlo da el mismo pedido");
      assert.equal(await pedir(op, persona.cuenta, "tercero"), "CV051", "con otros datos");
      await db.exec("reset role");
      const n = (
        await db.query<{ n: number }>(
          "select count(*)::int as n from control.pedido_de_acceso where cuenta_id = $1",
          [persona.cuenta],
        )
      ).rows[0]?.n;
      assert.equal(n, 1);
    });
  });

  it("RF-NEG-12: un pedido vencido se puede pedir de inmediato como pedido nuevo", async () => {
    await conTransaccion(async () => {
      const { admin, persona } = await escena();
      const viejo = await pedidoDePrueba(db, {
        cuenta: persona.cuenta,
        pidio: admin.cuenta,
        origen: "sistema",
        destino: "talento",
      });
      // Hace 8 días que se pidió y nadie lo atendió: la fecha de vencimiento ya pasó.
      await db.exec(
        "alter table control.pedido_de_acceso disable trigger ciclo, disable trigger sello",
      );
      await db.query(
        "update control.pedido_de_acceso set vence_en = now() - interval '1 day', creado_en = now() - interval '8 days' where id = $1",
        [viejo.id],
      );
      await db.exec(
        "alter table control.pedido_de_acceso enable always trigger ciclo, enable always trigger sello",
      );
      await abrir(admin, "sistema");
      const nuevo = await pedirYLeer(crypto.randomUUID(), persona.cuenta, "talento");
      assert.notEqual(nuevo, viejo.id);
      await db.exec("reset role");
      const s = (
        await db.query<{ situacion: string }>(
          "select situacion from control.pedido_de_acceso where id = $1",
          [viejo.id],
        )
      ).rows[0];
      assert.equal(s?.situacion, "vencido");
      // Y el vencimiento queda anotado, con quién pidió de nuevo.
      const nota = (
        await db.query<{ tipo: string; actor_id: string }>(
          "select tipo, actor_id from control.anotacion_del_equipo where pedido_id = $1",
          [viejo.id],
        )
      ).rows;
      assert.deepEqual(nota, [{ tipo: "vencio", actor_id: admin.cuenta }]);
    });
  });

  it("RF-NEG-12: un pedido rechazado espera 24 horas para repetirse (CV105)", async () => {
    await conTransaccion(async () => {
      const { admin, persona } = await escena();
      await pedidoDePrueba(db, {
        cuenta: persona.cuenta,
        pidio: admin.cuenta,
        origen: "sistema",
        destino: "talento",
        situacion: "rechazado_persona",
      });
      await abrir(admin, "sistema");
      assert.equal(await pedir(crypto.randomUUID(), persona.cuenta, "talento"), "CV105");
    });
    await conTransaccion(async () => {
      const { admin, persona } = await escena();
      const viejo = await pedidoDePrueba(db, {
        cuenta: persona.cuenta,
        pidio: admin.cuenta,
        origen: "sistema",
        destino: "talento",
        situacion: "rechazado_persona",
      });
      await db.exec("alter table control.pedido_de_acceso disable trigger ciclo");
      await db.query(
        "update control.pedido_de_acceso set rechazado_en = now() - interval '25 hours' where id = $1",
        [viejo.id],
      );
      await db.exec("alter table control.pedido_de_acceso enable always trigger ciclo");
      await abrir(admin, "sistema");
      assert.isString(await pedirYLeer(crypto.randomUUID(), persona.cuenta, "talento"));
    });
  });

  it("RF-NEG-12: un sistema que ya llegó al tope de pedidos del día no envía otro (CV106)", async () => {
    await conTransaccion(async () => {
      const { admin, persona } = await escena();
      // El tope es un dato: se baja a dos para la prueba.
      await db.exec(
        "update identidad.regla set valor = 2 where clave = 'identidad.pedidos_por_dia_y_sistema'",
      );
      for (let i = 0; i < 2; i++) {
        await pedidoDePrueba(db, { pidio: admin.cuenta, origen: "sistema", destino: "talento" });
      }
      // Los de otro sistema de origen no cuentan.
      await pedidoDePrueba(db, { origen: "talento", destino: "sistema" });
      await abrir(admin, "sistema");
      assert.equal(await pedir(crypto.randomUUID(), persona.cuenta, "talento"), "CV106");
    });
    await conTransaccion(async () => {
      const { admin, persona } = await escena();
      await db.exec(
        "update identidad.regla set valor = 3 where clave = 'identidad.pedidos_por_dia_y_sistema'",
      );
      for (let i = 0; i < 2; i++) {
        await pedidoDePrueba(db, { pidio: admin.cuenta, origen: "sistema", destino: "talento" });
      }
      await abrir(admin, "sistema");
      assert.isString(await pedirYLeer(crypto.randomUUID(), persona.cuenta, "talento"));
    });
  });

  it("RF-NEG-12: de los pedidos, la puerta lee solo las columnas que usa y no las de decisión (BD-14)", async () => {
    const lee = async (columna: string) =>
      (
        await db.query<{ p: boolean }>(
          "select has_column_privilege('coddvisor_puertas_identidad', 'control.pedido_de_acceso', $1, 'select') as p",
          [columna],
        )
      ).rows[0]?.p;
    for (const usada of [
      "cuenta_id",
      "sistema_origen",
      "sistema_destino",
      "situacion",
      "vence_en",
      "rechazado_en",
      // T10: responder_pedido lee el rol que eligió el destino.
      "rol_dado",
      // RF-NEG-15: decidir y responder miran la app de quien pidió y de quien aceptó.
      "pedido_por",
      "creado_en",
      "decidio_por",
      "decidio_en",
    ]) {
      assert.isTrue(await lee(usada), `la puerta no lee ${usada}`);
    }
    for (const ajena of ["rol_de_origen", "persona_respondio_en", "acceso_id"]) {
      assert.isFalse(await lee(ajena), `la puerta lee ${ajena}`);
    }
  });

  it("RF-NEG-12: es una puerta con su dueño (BD-14): la aplicación la ejecuta; el rol de libros y el público, no", async () => {
    const r = (
      await db.query<{ dueno: string; app: boolean; libros: boolean; publico: boolean }>(
        `select pg_get_userbyid(proowner) as dueno,
                has_function_privilege('coddvisor_app', oid, 'execute') as app,
                has_function_privilege('coddvisor_libros', oid, 'execute') as libros,
                has_function_privilege('public', oid, 'execute') as publico
           from pg_proc where oid = 'identidad.pedir_acceso(uuid, uuid, text)'::regprocedure`,
      )
    ).rows[0];
    assert.equal(r?.dueno, "coddvisor_puertas_identidad");
    assert.isTrue(r?.app);
    assert.isFalse(r?.libros);
    assert.isFalse(r?.publico);
  });
});
