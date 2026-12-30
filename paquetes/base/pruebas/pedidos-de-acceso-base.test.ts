// Acceso entre sistemas, T4, T5 y T6 (RF-NEG-12): los datos del pedido de
// acceso. La tabla de pedidos y su ciclo de vida, las anotaciones (un libro
// que solo se anexa), el número de operación de cada pedido y las cuatro
// reglas como datos. Corre con PGlite.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { pedidoDePrueba } from "./acceso.ts";
import { baseMigrada, codigoDeError, cuentaDePrueba, enTransaccion } from "./apoyo.ts";
import { sembrarTalento } from "./talento.ts";

describe("RF-NEG-12: el pedido de acceso entre sistemas", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await baseMigrada();
    await sembrarTalento(db);
  });
  afterAll(async () => {
    await db.close();
  });

  it("RF-NEG-12: un solo pedido abierto por persona y destino (23505)", async () => {
    await enTransaccion(db, async () => {
      const p = await pedidoDePrueba(db);
      const otro = await codigoDeError(
        db,
        `insert into control.pedido_de_acceso (id, cuenta_id, sistema_origen, sistema_destino, pedido_por, vence_en)
         values (gen_random_uuid(), $1, 'sistema', 'talento', $2, now() + interval '7 days')`,
        [p.cuenta, p.pidio],
      );
      assert.equal(otro, "23505");
    });
  });

  it("RF-NEG-12: cuando el pedido ya no está abierto, se puede pedir de nuevo", async () => {
    await enTransaccion(db, async () => {
      const p = await pedidoDePrueba(db, { situacion: "rechazado_persona" });
      assert.isNull(
        await codigoDeError(
          db,
          `insert into control.pedido_de_acceso (id, cuenta_id, sistema_origen, sistema_destino, pedido_por, vence_en)
           values (gen_random_uuid(), $1, 'sistema', 'talento', $2, now() + interval '7 days')`,
          [p.cuenta, p.pidio],
        ),
      );
    });
  });

  it("RF-NEG-12: el origen es distinto del destino (23514)", async () => {
    await enTransaccion(db, async () => {
      const cuenta = await cuentaDePrueba(db);
      const codigo = await codigoDeError(
        db,
        `insert into control.pedido_de_acceso (id, cuenta_id, sistema_origen, sistema_destino, pedido_por, vence_en)
         values (gen_random_uuid(), $1, 'talento', 'talento', $1, now() + interval '7 days')`,
        [cuenta],
      );
      assert.equal(codigo, "23514");
    });
  });

  it("RF-NEG-12: la situación del pedido es una de las siete del ciclo, y nada más (23514)", async () => {
    await enTransaccion(db, async () => {
      const cuenta = await cuentaDePrueba(db);
      const codigo = await codigoDeError(
        db,
        `insert into control.pedido_de_acceso (id, cuenta_id, sistema_origen, sistema_destino, pedido_por, situacion, vence_en)
         values (gen_random_uuid(), $1, 'sistema', 'talento', $1, 'otra', now() + interval '7 days')`,
        [cuenta],
      );
      assert.equal(codigo, "23514");
    });
  });

  it("RF-NEG-12: un pedido aceptado dice el rol que se dio y el acceso que creó; uno que espera al destino, no (23514)", async () => {
    await enTransaccion(db, async () => {
      const cuenta = await cuentaDePrueba(db);
      assert.equal(
        await codigoDeError(
          db,
          `insert into control.pedido_de_acceso (id, cuenta_id, sistema_origen, sistema_destino, pedido_por, situacion, vence_en)
           values (gen_random_uuid(), $1, 'sistema', 'talento', $1, 'aceptado', now() + interval '7 days')`,
          [cuenta],
        ),
        "23514",
        "un pedido aceptado sin rol ni acceso",
      );
      assert.equal(
        await codigoDeError(
          db,
          `insert into control.pedido_de_acceso (id, cuenta_id, sistema_origen, sistema_destino, pedido_por, situacion, rol_dado, vence_en)
           values (gen_random_uuid(), $1, 'sistema', 'talento', $1, 'pendiente_destino', 'revisor', now() + interval '7 days')`,
          [cuenta],
        ),
        "23514",
        "un pedido que espera al destino con un rol ya dado",
      );
    });
  });

  it("RF-NEG-12: los sellos de la tabla los pone la base: quién y cuándo, y la versión sube con cada cambio", async () => {
    await enTransaccion(db, async () => {
      const p = await pedidoDePrueba(db);
      const antes = (
        await db.query<{ version: number }>(
          "select version from control.pedido_de_acceso where id = $1",
          [p.id],
        )
      ).rows[0];
      assert.equal(antes?.version, 1);
      await db.query("update control.pedido_de_acceso set situacion = 'vencido' where id = $1", [
        p.id,
      ]);
      const despues = (
        await db.query<{ version: number }>(
          "select version from control.pedido_de_acceso where id = $1",
          [p.id],
        )
      ).rows[0];
      assert.equal(despues?.version, 2);
    });
  });

  it("RF-NEG-12: nada se borra: un pedido no se quita (CV033)", async () => {
    await enTransaccion(db, async () => {
      const p = await pedidoDePrueba(db);
      assert.isNotNull(
        await codigoDeError(db, "delete from control.pedido_de_acceso where id = $1", [p.id]),
      );
    });
  });

  it("RF-NEG-12: la aplicación y los libros no leen los pedidos: son del plano de control", async () => {
    for (const rol of ["coddvisor_app", "coddvisor_libros"]) {
      const r = await db.query<{ p: boolean }>(
        "select has_table_privilege($1, 'control.pedido_de_acceso', 'select') as p",
        [rol],
      );
      assert.isFalse(r.rows[0]?.p, `${rol} lee los pedidos`);
    }
  });

  it("RF-NEG-12: la fila del equipo que da un pedido apunta a un pedido que existe (23514)", async () => {
    await enTransaccion(db, async () => {
      const cuenta = await cuentaDePrueba(db);
      const codigo = await codigoDeError(
        db,
        `insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen, pedido_id)
         values (gen_random_uuid(), $1, 'revisor', now() - interval '1 hour', 'talento', 'pedido', gen_random_uuid())`,
        [cuenta],
      );
      assert.equal(codigo, "23514");
    });
  });
});

describe("RF-NEG-12: el ciclo del pedido y su vínculo con el acceso, cerrados en la base", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await baseMigrada();
    await sembrarTalento(db);
  });
  afterAll(async () => {
    await db.close();
  });

  const cambiar = (id: string, set: string, params: unknown[] = []) =>
    codigoDeError(db, `update control.pedido_de_acceso set ${set} where id = $1`, [id, ...params]);
  const acceso = (cuenta: string, pedido: string, rol = "revisor", sistema = "talento") =>
    codigoDeError(
      db,
      `insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen, pedido_id)
       values (gen_random_uuid(), $1, $2, now() - interval '1 hour', $4, 'pedido', $3)`,
      [cuenta, rol, pedido, sistema],
    );

  it("RF-NEG-12: un pedido nace pendiente del destino, y nada más (23514)", async () => {
    await enTransaccion(db, async () => {
      const cuenta = await cuentaDePrueba(db);
      assert.equal(
        await codigoDeError(
          db,
          `insert into control.pedido_de_acceso (id, cuenta_id, sistema_origen, sistema_destino, pedido_por, situacion, vence_en)
           values (gen_random_uuid(), $1, 'sistema', 'talento', $1, 'rechazado_persona', now() + interval '7 days')`,
          [cuenta],
        ),
        "23514",
      );
    });
  });

  it("RF-NEG-12: el ciclo sigue un solo camino: lo cerrado no vuelve a abrirse (23514)", async () => {
    await enTransaccion(db, async () => {
      for (const [desde, hacia] of [
        ["vencido", "pendiente_destino"],
        ["cerrado", "pendiente_persona"],
        ["rechazado_destino", "pendiente_destino"],
        ["rechazado_persona", "pendiente_persona"],
        ["aceptado", "rechazado_persona"],
        ["pendiente_destino", "aceptado"],
      ] as const) {
        const p = await pedidoDePrueba(db, { situacion: desde });
        assert.equal(
          await cambiar(p.id, `situacion = '${hacia}'`),
          "23514",
          `de ${desde} a ${hacia}`,
        );
      }
    });
  });

  it("RF-NEG-12: cada situación dice lo que ya pasó (23514)", async () => {
    await enTransaccion(db, async () => {
      const a = await pedidoDePrueba(db);
      assert.equal(
        await cambiar(a.id, "situacion = 'rechazado_destino'"),
        "23514",
        "sin quién decidió",
      );
      assert.equal(
        await cambiar(
          a.id,
          "situacion = 'rechazado_destino', decidio_por = $2, decidio_en = now()",
          [a.pidio],
        ),
        "23514",
        "sin cuándo se rechazó",
      );
      assert.equal(
        await cambiar(a.id, "situacion = 'pendiente_persona'"),
        "23514",
        "sin rol ni quién decidió",
      );
      const b = await pedidoDePrueba(db, { situacion: "pendiente_persona" });
      assert.equal(
        await cambiar(b.id, "situacion = 'rechazado_persona'"),
        "23514",
        "sin respuesta ni fecha",
      );
      assert.equal(
        await codigoDeError(
          db,
          "update control.pedido_de_acceso set vence_en = creado_en where id = $1",
          [b.id],
        ),
        "23514",
        "vence al nacer",
      );
    });
  });

  it("RF-NEG-12 y RF-TAL-25: sin cadenas, el pedido da un rol que se ofrece por pedido en el sistema destino (23514)", async () => {
    await enTransaccion(db, async () => {
      const p = await pedidoDePrueba(db);
      const decidio =
        "situacion = 'pendiente_persona', decidio_por = $2, decidio_en = now(), rol_dado = $3";
      assert.equal(
        await cambiar(p.id, decidio, [p.pidio, "administrador"]),
        "23514",
        "administrador",
      );
      assert.equal(
        await cambiar(p.id, decidio, [p.pidio, "no_existe"]),
        "23514",
        "un rol que no existe",
      );
      assert.isNull(await cambiar(p.id, decidio, [p.pidio, "solo_cifras"]));
    });
  });

  it("RF-NEG-12: lo que ya se decidió no cambia, ni quién ni dónde ni cuándo vence (23514)", async () => {
    await enTransaccion(db, async () => {
      const p = await pedidoDePrueba(db, { situacion: "pendiente_persona" });
      assert.equal(await cambiar(p.id, "rol_dado = 'solo_cifras'"), "23514", "el rol dado");
      assert.equal(await cambiar(p.id, "decidio_por = cuenta_id"), "23514", "quién decidió");
      assert.equal(
        await cambiar(p.id, "sistema_destino = 'sistema', sistema_origen = 'talento'"),
        "23514",
        "el sistema",
      );
      assert.equal(
        await cambiar(p.id, "vence_en = vence_en + interval '1 day'"),
        "23514",
        "cuándo vence",
      );
    });
  });

  it("RF-NEG-12: el acceso de un pedido aceptado es de la misma persona, del sistema destino y con el rol dado", async () => {
    await enTransaccion(db, async () => {
      const p = await pedidoDePrueba(db, { situacion: "pendiente_persona" });
      // Un acceso de otra persona, de otro pedido o con otro rol no lo da este pedido.
      assert.equal(await acceso(await cuentaDePrueba(db), p.id), "23514", "otra persona");
      assert.equal(await acceso(p.cuenta, p.id, "solo_cifras"), "23514", "otro rol");
      assert.equal(await acceso(p.cuenta, p.id, "revisor", "sistema"), "23514", "otro sistema");
      assert.isNull(await acceso(p.cuenta, p.id));
      const fila = await db.query<{ id: string }>(
        "select id from control.equipo_coddvisor where pedido_id = $1",
        [p.id],
      );
      const otra = await pedidoDePrueba(db, { situacion: "pendiente_persona" });
      assert.equal(
        await cambiar(
          otra.id,
          "situacion = 'aceptado', persona_respondio_en = now(), acceso_id = $2",
          [fila.rows[0]?.id],
        ),
        "23514",
        "el acceso es de otro pedido",
      );
      assert.isNull(
        await cambiar(
          p.id,
          "situacion = 'aceptado', persona_respondio_en = now(), acceso_id = $2",
          [fila.rows[0]?.id],
        ),
      );
    });
  });

  it("RF-NEG-12: un acceso por pedido solo entra mientras el pedido espera a la persona (23514)", async () => {
    await enTransaccion(db, async () => {
      for (const situacion of ["pendiente_destino", "vencido", "rechazado_persona", "cerrado"]) {
        const p = await pedidoDePrueba(db, { situacion });
        assert.equal(await acceso(p.cuenta, p.id), "23514", situacion);
      }
      assert.equal(
        await acceso(await cuentaDePrueba(db), crypto.randomUUID()),
        "23514",
        "un pedido que no existe",
      );
    });
  });

  it("RF-NEG-12: un pedido que ya dio un acceso no vence ni se rechaza sin él (23514)", async () => {
    await enTransaccion(db, async () => {
      const p = await pedidoDePrueba(db, { situacion: "pendiente_persona" });
      assert.isNull(await acceso(p.cuenta, p.id));
      assert.equal(await cambiar(p.id, "situacion = 'vencido'"), "23514");
      assert.equal(
        await cambiar(
          p.id,
          "situacion = 'rechazado_persona', persona_respondio_en = now(), rechazado_en = now()",
        ),
        "23514",
      );
    });
  });

  it("RF-NEG-12: el acceso de un pedido no cambia de pedido, de persona ni de sistema (23514)", async () => {
    await enTransaccion(db, async () => {
      const p = await pedidoDePrueba(db, { situacion: "aceptado" });
      const otro = await pedidoDePrueba(db, { situacion: "pendiente_persona" });
      assert.equal(
        await codigoDeError(
          db,
          "update control.equipo_coddvisor set pedido_id = $2 where pedido_id = $1",
          [p.id, otro.id],
        ),
        "23514",
      );
      assert.equal(
        await codigoDeError(
          db,
          "update control.equipo_coddvisor set sistema = 'sistema' where pedido_id = $1",
          [p.id],
        ),
        "23514",
      );
    });
  });

  it("RF-NEG-12: un acceso lo da, a lo más, un pedido (23505)", async () => {
    await enTransaccion(db, async () => {
      const a = await pedidoDePrueba(db, { situacion: "aceptado" });
      const b = await pedidoDePrueba(db, { situacion: "pendiente_persona" });
      const fila = await db.query<{ id: string }>(
        "select id from control.equipo_coddvisor where pedido_id = $1",
        [a.id],
      );
      assert.equal(
        await cambiar(
          b.id,
          "situacion = 'aceptado', persona_respondio_en = now(), acceso_id = $2",
          [fila.rows[0]?.id],
        ),
        "23514",
      );
    });
  });
});

describe("RF-NEG-12: las anotaciones del equipo solo se anexan, y cada pedido se repite sin daño", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await baseMigrada();
    await sembrarTalento(db);
  });
  afterAll(async () => {
    await db.close();
  });

  const anotar = (actor: string, cuenta: string, pedido: string | null) =>
    db.query(
      `insert into control.anotacion_del_equipo (id, tipo, actor_id, cuenta_id, sistema, pedido_id)
       values (gen_random_uuid(), 'pedido', $1, $2, 'talento', $3)`,
      [actor, cuenta, pedido],
    );

  it("RF-NEG-12: una anotación no se edita ni se borra, y solo lleva identificadores", async () => {
    await enTransaccion(db, async () => {
      const p = await pedidoDePrueba(db);
      await anotar(p.pidio, p.cuenta, p.id);
      assert.isNotNull(
        await codigoDeError(
          db,
          "update control.anotacion_del_equipo set tipo = 'vencio' where pedido_id = $1",
          [p.id],
        ),
        "una anotación se editó",
      );
      assert.isNotNull(
        await codigoDeError(db, "delete from control.anotacion_del_equipo where pedido_id = $1", [
          p.id,
        ]),
        "una anotación se borró",
      );
      const columnas = await db.query<{ column_name: string }>(
        `select column_name from information_schema.columns
          where table_schema = 'control' and table_name = 'anotacion_del_equipo' order by 1`,
      );
      assert.deepEqual(
        columnas.rows.map((c) => c.column_name),
        ["actor_id", "creado_en", "cuenta_id", "estado", "id", "pedido_id", "sistema", "tipo"],
      );
    });
  });

  it("RF-NEG-12: pasados los años de retención, una anotación deja de decir quién y nada más (CV002)", async () => {
    await enTransaccion(db, async () => {
      const p = await pedidoDePrueba(db);
      await anotar(p.pidio, p.cuenta, p.id);
      const vaciar =
        "update control.anotacion_del_equipo set actor_id = null, cuenta_id = null where pedido_id = $1";
      // Antes de los años, vaciar a la persona no se puede.
      assert.equal(await codigoDeError(db, vaciar, [p.id]), "CV002");
      // Pasados los años, la persona se vacía y la fila sigue.
      await db.query(
        "alter table control.anotacion_del_equipo disable trigger solo_vacia_la_persona",
      );
      await db.query(
        "update control.anotacion_del_equipo set creado_en = now() - interval '3 years' where pedido_id = $1",
        [p.id],
      );
      await db.query(
        "alter table control.anotacion_del_equipo enable always trigger solo_vacia_la_persona",
      );
      assert.isNull(await codigoDeError(db, vaciar, [p.id]));
      const fila = await db.query<{ actor_id: string | null; tipo: string }>(
        "select actor_id, tipo from control.anotacion_del_equipo where pedido_id = $1",
        [p.id],
      );
      assert.equal(fila.rows[0]?.actor_id, null);
      assert.equal(fila.rows[0]?.tipo, "pedido");
      // Lo demás sigue sin cambiar.
      assert.equal(
        await codigoDeError(
          db,
          "update control.anotacion_del_equipo set tipo = 'vencio' where pedido_id = $1",
          [p.id],
        ),
        "CV002",
      );
    });
  });

  it("RF-NEG-12: una anotación nueva sin quién se rechaza (23502)", async () => {
    await enTransaccion(db, async () => {
      const p = await pedidoDePrueba(db);
      assert.equal(
        await codigoDeError(
          db,
          `insert into control.anotacion_del_equipo (id, tipo, actor_id, cuenta_id, sistema, pedido_id)
           values (gen_random_uuid(), 'pedido', null, $1, 'talento', $2)`,
          [p.cuenta, p.id],
        ),
        "23502",
      );
    });
  });

  it("RF-NEG-12: el tipo de una anotación es uno de los cinco, y nada más (23514)", async () => {
    await enTransaccion(db, async () => {
      const p = await pedidoDePrueba(db);
      const codigo = await codigoDeError(
        db,
        `insert into control.anotacion_del_equipo (id, tipo, actor_id, cuenta_id, sistema, pedido_id)
         values (gen_random_uuid(), 'otro', $1, $2, 'talento', $3)`,
        [p.pidio, p.cuenta, p.id],
      );
      assert.equal(codigo, "23514");
    });
  });

  it("RF-NEG-12: la aplicación no lee las anotaciones ni las operaciones", async () => {
    for (const rol of ["coddvisor_app", "coddvisor_libros"]) {
      for (const tabla of ["control.anotacion_del_equipo", "control.operacion_del_equipo"]) {
        const r = await db.query<{ p: boolean }>(
          "select has_table_privilege($1, $2, 'select') as p",
          [rol, tabla],
        );
        assert.isFalse(r.rows[0]?.p, `${rol} lee ${tabla}`);
      }
    }
  });

  const huella = "a".repeat(64);
  const operacion = (cuenta: string, op: string, h = huella) =>
    db.query(
      `insert into control.operacion_del_equipo (id, cuenta_id, op_id, tipo, huella, resultado)
       values (gen_random_uuid(), $1, $2, 'pedir', $3, '{}'::jsonb)`,
      [cuenta, op, h],
    );

  it("RF-NEG-12: el mismo número de operación de la misma persona deja uno solo (23505)", async () => {
    await enTransaccion(db, async () => {
      const cuenta = await cuentaDePrueba(db);
      const op = crypto.randomUUID();
      await operacion(cuenta, op);
      assert.isNull(await codigoDeError(db, "select 1"));
      const codigo = await codigoDeError(
        db,
        `insert into control.operacion_del_equipo (id, cuenta_id, op_id, tipo, huella, resultado)
         values (gen_random_uuid(), $1, $2, 'pedir', $3, '{}'::jsonb)`,
        [cuenta, op, huella],
      );
      assert.equal(codigo, "23505");
    });
  });

  it("RF-NEG-12: la huella de una operación es un resumen, no un dato (23514)", async () => {
    await enTransaccion(db, async () => {
      const cuenta = await cuentaDePrueba(db);
      const codigo = await codigoDeError(
        db,
        `insert into control.operacion_del_equipo (id, cuenta_id, op_id, tipo, huella, resultado)
         values (gen_random_uuid(), $1, gen_random_uuid(), 'pedir', 'diego@ejemplo.pe', '{}'::jsonb)`,
        [cuenta],
      );
      assert.equal(codigo, "23514");
    });
  });

  it("RF-NEG-12: pasados los años de retención, una operación deja de decir de quién (CV002)", async () => {
    await enTransaccion(db, async () => {
      const cuenta = await cuentaDePrueba(db);
      const op = crypto.randomUUID();
      await operacion(cuenta, op);
      const vaciar = "update control.operacion_del_equipo set cuenta_id = null where op_id = $1";
      assert.equal(await codigoDeError(db, vaciar, [op]), "CV002");
      await db.exec(
        `alter table control.operacion_del_equipo disable trigger solo_vacia_la_cuenta;
         alter table control.operacion_del_equipo disable trigger sello`,
      );
      await db.query(
        "update control.operacion_del_equipo set creado_en = now() - interval '3 years' where op_id = $1",
        [op],
      );
      await db.exec(
        `alter table control.operacion_del_equipo enable always trigger solo_vacia_la_cuenta;
         alter table control.operacion_del_equipo enable always trigger sello`,
      );
      await db.query(vaciar, [op]);
      const { rows } = await db.query<{ version: number; sin_quien: boolean }>(
        "select version, creado_por is null and actualizado_por is null as sin_quien from control.operacion_del_equipo where op_id = $1",
        [op],
      );
      assert.deepStrictEqual(rows, [{ version: 2, sin_quien: true }], "BD-09: la sella la base");
      assert.equal(
        await codigoDeError(
          db,
          "update control.operacion_del_equipo set tipo = 'decidir' where op_id = $1",
          [op],
        ),
        "CV002",
      );
    });
  });

  it("RF-NEG-12: una operación hecha no se edita ni se borra", async () => {
    await enTransaccion(db, async () => {
      const cuenta = await cuentaDePrueba(db);
      await operacion(cuenta, crypto.randomUUID());
      assert.isNotNull(
        await codigoDeError(
          db,
          "update control.operacion_del_equipo set tipo = 'decidir' where cuenta_id = $1",
          [cuenta],
        ),
      );
      assert.isNotNull(
        await codigoDeError(db, "delete from control.operacion_del_equipo where cuenta_id = $1", [
          cuenta,
        ]),
      );
    });
  });
});

describe("RF-NEG-12: las cuatro reglas del pedido son datos, no código", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await baseMigrada();
  });
  afterAll(async () => {
    await db.close();
  });

  it("RF-NEG-12: cada regla se lee de la tabla, con su valor de fábrica", async () => {
    const regla = async (clave: string) =>
      (await db.query<{ v: number }>("select identidad.regla_de($1) as v", [clave])).rows[0]?.v;
    assert.equal(await regla("identidad.dias_de_vencimiento_del_pedido"), 7);
    assert.equal(await regla("identidad.pedidos_por_dia_y_sistema"), 10);
    assert.equal(await regla("identidad.horas_de_espera_tras_rechazo"), 24);
    assert.equal(await regla("identidad.anos_de_retencion_del_equipo"), 2);
  });

  it("RF-NEG-12: una regla que falta da CV041, nunca un número escondido", async () => {
    await enTransaccion(db, async () => {
      assert.equal(
        await codigoDeError(db, "select identidad.regla_de('identidad.una_regla_que_no_existe')"),
        "CV041",
      );
      // Quitar una de las cuatro (como si nadie la hubiera sembrado) también da CV041.
      await db.exec(
        "update identidad.regla set estado = 'eliminado' where clave = 'identidad.pedidos_por_dia_y_sistema'",
      );
      assert.equal(
        await codigoDeError(db, "select identidad.regla_de('identidad.pedidos_por_dia_y_sistema')"),
        "CV041",
      );
    });
  });
});
