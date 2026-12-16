// Acceso entre sistemas, T10 (RF-NEG-12): la puerta identidad.responder_pedido.
// La persona del equipo a quien se le pidió un acceso, y cuyo pedido ya aceptó
// el destino, lo acepta o lo rechaza. Aceptar pide el segundo paso: si ya usa su
// app de códigos, da el código en la sesión; si no la tiene, la anota al aceptar.
// Sin la aceptación de la persona no entra. Corre con PGlite, como coddvisor_app.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { pedidoDePrueba } from "./acceso.ts";
import { baseMigrada, codigoDeError, comoRol, cuentaDePrueba } from "./apoyo.ts";
import { equipo, LLAVE, negocioNuevo, sembrarTalento } from "./talento.ts";

describe("RF-NEG-12: la persona responde a un pedido de acceso", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await baseMigrada();
    await sembrarTalento(db);
    // Roles del sistema «sistema»: uno que se ofrece por pedido, que es el que tiene la persona en el origen.
    await db.exec(`
      insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, sistema, es_ofrecible_por_pedido) values
        ('cifras_de_sistema', 'identidad.roles_del_equipo.solo_cifras', 21, timestamptz '2026-12-01 00:00:00+00', 'sistema', true);
      insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde) values
        ('cifras_de_sistema', 'cifras', timestamptz '2026-12-01 00:00:00+00');`);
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

  /**
   * Una persona con su acceso en «sistema» y un pedido hacia Talento que el destino ya aceptó con el rol
   * `rol` (espera a la persona). Con `conApp`, ya usa su app de códigos y dio su código en su sesión.
   */
  async function escena(
    opciones: { conApp?: boolean; conCodigo?: boolean; rol?: string; situacion?: string } = {},
  ) {
    const persona = await equipo(
      db,
      "cifras_de_sistema",
      opciones.conCodigo ?? opciones.conApp ?? true,
      "sistema",
    );
    if (opciones.conApp ?? true) {
      await db.query(
        "insert into control.segundo_paso (id, cuenta_id, secreto_cifrado, situacion, ultimo_paso) values (gen_random_uuid(), $1, 'secreto-cifrado-de-prueba', 'activo', 1)",
        [persona.cuenta],
      );
    }
    const pidio = await cuentaDePrueba(db);
    const pedido = await pedidoDePrueba(db, {
      cuenta: persona.cuenta,
      pidio,
      origen: "sistema",
      destino: "talento",
      situacion: opciones.situacion ?? "pendiente_persona",
      rol: opciones.rol ?? "revisor",
    });
    return { persona, pedido };
  }

  /** Abre a la persona como la aplicación (sin negocio). */
  async function abrirPersona(cuenta: string) {
    await comoRol(db, "coddvisor_app");
    const r = await db.query<{ ok: boolean }>("select portero.abrir_persona($1, $2) as ok", [
      LLAVE,
      cuenta,
    ]);
    assert.isTrue(r.rows[0]?.ok, "el portero no abrió a la persona");
  }

  const responder = (
    op: string,
    pedido: string,
    acepta: boolean,
    sesion: string | null,
    secreto: string | null = null,
  ) =>
    codigoDeError(db, "select identidad.responder_pedido($1, $2, $3, $4, $5)", [
      op,
      pedido,
      acepta,
      sesion,
      secreto,
    ]);
  const responderYLeer = async (
    op: string,
    pedido: string,
    acepta: boolean,
    sesion: string | null,
    secreto: string | null = null,
  ) =>
    (
      await db.query<{ s: string }>("select identidad.responder_pedido($1, $2, $3, $4, $5) as s", [
        op,
        pedido,
        acepta,
        sesion,
        secreto,
      ])
    ).rows[0]?.s;
  const del = async (id: string) =>
    (
      await db.query<{ situacion: string; acceso_id: string | null; rechazado_en: string | null }>(
        "select situacion, acceso_id, rechazado_en::text from control.pedido_de_acceso where id = $1",
        [id],
      )
    ).rows[0];
  const accesos = async (cuenta: string, sistema: string) =>
    (
      await db.query<{ rol_del_equipo: string; origen: string; pedido_id: string | null }>(
        "select rol_del_equipo, origen, pedido_id from control.equipo_coddvisor where cuenta_id = $1 and sistema = $2",
        [cuenta, sistema],
      )
    ).rows;

  it("RF-NEG-12: sin la aceptación de la persona no entra: el pedido que aceptó el destino todavía no da acceso", async () => {
    await conTransaccion(async () => {
      const { persona, pedido } = await escena();
      assert.deepEqual(await accesos(persona.cuenta, "talento"), []);
      await abrirPersona(persona.cuenta);
      const r = await db.query<{ ok: boolean }>(
        "select portero.abrir_equipo_de($1, $2, $3, 'talento') as ok",
        [LLAVE, persona.cuenta, persona.sesion],
      );
      assert.isFalse(r.rows[0]?.ok, "entró sin aceptar");
      await db.exec("reset role");
      assert.equal((await del(pedido.id))?.situacion, "pendiente_persona");
    });
  });

  it("RF-NEG-12: con su app, la persona da el código en su sesión y acepta: entra con el rol elegido por el destino, no con el del origen", async () => {
    await conTransaccion(async () => {
      const { persona, pedido } = await escena({ rol: "solo_cifras" });
      await abrirPersona(persona.cuenta);
      assert.equal(
        await responderYLeer(crypto.randomUUID(), pedido.id, true, persona.sesion),
        "aceptado",
      );
      await db.exec("reset role");
      const p = await del(pedido.id);
      assert.equal(p?.situacion, "aceptado");
      assert.isNotNull(p?.acceso_id);
      assert.deepEqual(await accesos(persona.cuenta, "talento"), [
        { rol_del_equipo: "solo_cifras", origen: "pedido", pedido_id: pedido.id },
      ]);
      // Y ya entra a Talento con ese acceso.
      await comoRol(db, "coddvisor_app");
      const r = await db.query<{ ok: boolean }>(
        "select portero.abrir_equipo_de($1, $2, $3, 'talento') as ok",
        [LLAVE, persona.cuenta, persona.sesion],
      );
      assert.isTrue(r.rows[0]?.ok, "no entró con su acceso por pedido");
    });
  });

  it("RF-NEG-12: aceptar queda anotado: quién, a quién, dónde y cuándo", async () => {
    await conTransaccion(async () => {
      const { persona, pedido } = await escena();
      await abrirPersona(persona.cuenta);
      await responderYLeer(crypto.randomUUID(), pedido.id, true, persona.sesion);
      await db.exec("reset role");
      const nota = (
        await db.query<{ tipo: string; actor_id: string; cuenta_id: string; sistema: string }>(
          "select tipo, actor_id, cuenta_id, sistema from control.anotacion_del_equipo where pedido_id = $1",
          [pedido.id],
        )
      ).rows;
      assert.deepEqual(nota, [
        {
          tipo: "respuesta_persona",
          actor_id: persona.cuenta,
          cuenta_id: persona.cuenta,
          sistema: "talento",
        },
      ]);
    });
  });

  it("RF-NEG-12: con app, sin el código de su sesión no se acepta (CV088) y el pedido sigue esperando", async () => {
    await conTransaccion(async () => {
      const { persona, pedido } = await escena({ conApp: true, conCodigo: false });
      // Con su app, pero sin haber dado el código en esta sesión.
      await abrirPersona(persona.cuenta);
      assert.equal(await responder(crypto.randomUUID(), pedido.id, true, persona.sesion), "CV088");
      assert.equal(await responder(crypto.randomUUID(), pedido.id, true, null), "CV088");
      await db.exec("reset role");
      assert.equal((await del(pedido.id))?.situacion, "pendiente_persona");
      assert.deepEqual(await accesos(persona.cuenta, "talento"), []);
    });
  });

  it("RF-NEG-12: sin app, la persona la anota al aceptar (queda pendiente de confirmar); sin el secreto no se acepta (CV111)", async () => {
    await conTransaccion(async () => {
      const { persona, pedido } = await escena({ conApp: false });
      await abrirPersona(persona.cuenta);
      assert.equal(
        await responder(crypto.randomUUID(), pedido.id, true, persona.sesion, null),
        "CV111",
      );
      assert.equal(
        await responderYLeer(
          crypto.randomUUID(),
          pedido.id,
          true,
          persona.sesion,
          "secreto-cifrado-nuevo",
        ),
        "aceptado",
      );
      await db.exec("reset role");
      const app = (
        await db.query<{ situacion: string }>(
          "select situacion from control.segundo_paso where cuenta_id = $1 and estado = 'activo'",
          [persona.cuenta],
        )
      ).rows;
      assert.deepEqual(app, [{ situacion: "pendiente" }]);
    });
  });

  it("RF-NEG-12: rechazar no pide el segundo paso: el pedido queda rechazado por la persona, con su fecha y anotado, y no entra", async () => {
    await conTransaccion(async () => {
      const { persona, pedido } = await escena({ conApp: false });
      await abrirPersona(persona.cuenta);
      assert.equal(
        await responderYLeer(crypto.randomUUID(), pedido.id, false, null),
        "rechazado_persona",
      );
      await db.exec("reset role");
      const p = await del(pedido.id);
      assert.equal(p?.situacion, "rechazado_persona");
      assert.isNotNull(p?.rechazado_en);
      assert.isNull(p?.acceso_id);
      assert.deepEqual(await accesos(persona.cuenta, "talento"), []);
      const n = (
        await db.query<{ n: number }>(
          "select count(*)::int as n from control.anotacion_del_equipo where pedido_id = $1 and tipo = 'respuesta_persona'",
          [pedido.id],
        )
      ).rows[0]?.n;
      assert.equal(n, 1);
    });
  });

  it("RF-NEG-12: una app de códigos anotada y sin confirmar no se reemplaza al aceptar (CV112): antes se confirma con su código", async () => {
    await conTransaccion(async () => {
      const { persona, pedido } = await escena({ conApp: false });
      await db.query(
        "insert into control.segundo_paso (id, cuenta_id, secreto_cifrado, situacion) values (gen_random_uuid(), $1, 'secreto-original', 'pendiente')",
        [persona.cuenta],
      );
      await abrirPersona(persona.cuenta);
      assert.equal(
        await responder(
          crypto.randomUUID(),
          pedido.id,
          true,
          persona.sesion,
          "secreto-del-atacante",
        ),
        "CV112",
      );
      await db.exec("reset role");
      const app = (
        await db.query<{ secreto_cifrado: string; situacion: string }>(
          "select secreto_cifrado, situacion from control.segundo_paso where cuenta_id = $1 and estado = 'activo'",
          [persona.cuenta],
        )
      ).rows;
      assert.deepEqual(app, [{ secreto_cifrado: "secreto-original", situacion: "pendiente" }]);
      assert.equal((await del(pedido.id))?.situacion, "pendiente_persona");
    });
  });

  it("RF-NEG-12: sin app, un secreto en blanco, con tabuladores o saltos de línea no se acepta (CV111)", async () => {
    for (const secreto of ["", "   ", "\t", "\n", " \t\n "]) {
      await conTransaccion(async () => {
        const { persona, pedido } = await escena({ conApp: false });
        await abrirPersona(persona.cuenta);
        assert.equal(
          await responder(crypto.randomUUID(), pedido.id, true, persona.sesion, secreto),
          "CV111",
          JSON.stringify(secreto),
        );
      });
    }
  });

  it("RF-NEG-12: con la app bloqueada por códigos equivocados no se acepta (CV056), ni con un código dado antes", async () => {
    await conTransaccion(async () => {
      const { persona, pedido } = await escena({ conApp: true });
      await db.query(
        "update control.segundo_paso set bloqueado_hasta = now() + interval '10 minutes' where cuenta_id = $1",
        [persona.cuenta],
      );
      await abrirPersona(persona.cuenta);
      assert.equal(await responder(crypto.randomUUID(), pedido.id, true, persona.sesion), "CV056");
    });
  });

  it("RF-NEG-12: la cuenta que dejó de estar activa no acepta (CV100); rechazar sí se puede", async () => {
    await conTransaccion(async () => {
      const { persona, pedido } = await escena();
      await abrirPersona(persona.cuenta);
      await db.exec("reset role");
      await db.query("update control.cuenta set situacion = 'suspendida' where id = $1", [
        persona.cuenta,
      ]);
      await comoRol(db, "coddvisor_app");
      assert.equal(await responder(crypto.randomUUID(), pedido.id, true, persona.sesion), "CV100");
      assert.equal(
        await responderYLeer(crypto.randomUUID(), pedido.id, false, null),
        "rechazado_persona",
      );
    });
  });

  it("RF-NEG-12: lo que pasó durante la espera de un candado se mide con la hora del reloj: acceso de origen terminado (CV101) y pedido vencido (CV109)", async () => {
    await conTransaccion(async () => {
      const { persona, pedido } = await escena();
      // Pasa un rato desde que empezó la transacción, y el acceso de origen terminó hace un instante.
      await db.exec("select pg_sleep(0.05)");
      await db.query(
        "update control.equipo_coddvisor set vigente_hasta = clock_timestamp() - interval '10 milliseconds' where cuenta_id = $1 and sistema = 'sistema'",
        [persona.cuenta],
      );
      await abrirPersona(persona.cuenta);
      assert.equal(await responder(crypto.randomUUID(), pedido.id, true, persona.sesion), "CV101");
    });
    await conTransaccion(async () => {
      const { persona, pedido } = await escena();
      await db.exec("select pg_sleep(0.05)");
      await db.exec("alter table control.pedido_de_acceso disable trigger ciclo");
      await db.query(
        "update control.pedido_de_acceso set vence_en = clock_timestamp() - interval '10 milliseconds' where id = $1",
        [pedido.id],
      );
      await db.exec("alter table control.pedido_de_acceso enable always trigger ciclo");
      await abrirPersona(persona.cuenta);
      assert.equal(await responder(crypto.randomUUID(), pedido.id, true, persona.sesion), "CV109");
    });
  });

  it("RF-NEG-12: solo responde la persona del pedido (CV107), y solo mientras espera su respuesta (CV108) y no ha vencido (CV109)", async () => {
    await conTransaccion(async () => {
      const { pedido } = await escena();
      const otra = await equipo(db, "cifras_de_sistema", true, "sistema");
      await abrirPersona(otra.cuenta);
      assert.equal(
        await responder(crypto.randomUUID(), pedido.id, true, otra.sesion),
        "CV107",
        "de otra persona",
      );
      assert.equal(
        await responder(crypto.randomUUID(), crypto.randomUUID(), true, otra.sesion),
        "CV107",
        "inexistente",
      );
    });
    await conTransaccion(async () => {
      const { persona, pedido } = await escena({ situacion: "pendiente_destino" });
      await abrirPersona(persona.cuenta);
      assert.equal(
        await responder(crypto.randomUUID(), pedido.id, false, null),
        "CV108",
        "aún no lo decide el destino",
      );
    });
    await conTransaccion(async () => {
      const { persona, pedido } = await escena();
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
      await abrirPersona(persona.cuenta);
      assert.equal(await responder(crypto.randomUUID(), pedido.id, true, persona.sesion), "CV109");
    });
  });

  it("RF-NEG-12: al aceptar se mira de nuevo: que ya no tenga su acceso en el origen (CV101) o que ya haya entrado al destino (CV103); rechazar sí se puede", async () => {
    await conTransaccion(async () => {
      const { persona, pedido } = await escena();
      // Ya no tiene su acceso en el origen: se le desactivó.
      await db.query(
        "update control.equipo_coddvisor set estado = 'inactivo' where cuenta_id = $1 and sistema = 'sistema'",
        [persona.cuenta],
      );
      await abrirPersona(persona.cuenta);
      assert.equal(await responder(crypto.randomUUID(), pedido.id, true, persona.sesion), "CV101");
      assert.equal(
        await responderYLeer(crypto.randomUUID(), pedido.id, false, null),
        "rechazado_persona",
      );
    });
    await conTransaccion(async () => {
      const { persona, pedido } = await escena();
      await db.query(
        "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (gen_random_uuid(), $1, 'revisor', now() - interval '1 hour', 'talento', 'piso')",
        [persona.cuenta],
      );
      await abrirPersona(persona.cuenta);
      assert.equal(await responder(crypto.randomUUID(), pedido.id, true, persona.sesion), "CV103");
    });
  });

  it("RF-NEG-12: el rol dado se valida otra vez al aceptar: uno que dejó de regir sin cerrar el pedido da CV110", async () => {
    await conTransaccion(async () => {
      const { persona, pedido } = await escena({ rol: "revisor" });
      // El catálogo cambia sin pasar por el disparador que cierra los pedidos.
      await db.exec("alter table control.rol_del_equipo disable trigger espera_decisiones");
      await db.exec(
        "update control.rol_del_equipo set es_ofrecible_por_pedido = false where codigo = 'revisor'",
      );
      await db.exec("alter table control.rol_del_equipo enable always trigger espera_decisiones");
      await abrirPersona(persona.cuenta);
      assert.equal(await responder(crypto.randomUUID(), pedido.id, true, persona.sesion), "CV110");
      await db.exec("reset role");
      assert.deepEqual(await accesos(persona.cuenta, "talento"), []);
    });
  });

  it("RF-NEG-12: repetir la respuesta con el mismo número de operación da lo mismo y deja un solo acceso; con otros datos, CV051", async () => {
    await conTransaccion(async () => {
      const { persona, pedido } = await escena();
      await abrirPersona(persona.cuenta);
      const op = crypto.randomUUID();
      assert.equal(await responderYLeer(op, pedido.id, true, persona.sesion), "aceptado");
      assert.equal(await responderYLeer(op, pedido.id, true, persona.sesion), "aceptado");
      assert.equal(await responder(op, pedido.id, false, null), "CV051");
      await db.exec("reset role");
      assert.equal((await accesos(persona.cuenta, "talento")).length, 1);
    });
  });

  it("RF-NEG-12: un contexto de negocio o sin cuenta no responde (CV052)", async () => {
    const g = await negocioNuevo(db);
    await conTransaccion(async () => {
      const { pedido } = await escena();
      await comoRol(db, "coddvisor_app");
      assert.equal(
        await responder(crypto.randomUUID(), pedido.id, true, null),
        "CV052",
        "sin cuenta abierta",
      );
    });
    await conTransaccion(async () => {
      const { pedido } = await escena();
      await comoRol(db, "coddvisor_app");
      await db.query("select portero.abrir_negocio($1, $2, $3)", [LLAVE, g.cuenta, g.negocio]);
      assert.equal(
        await responder(crypto.randomUUID(), pedido.id, false, null),
        "CV052",
        "con un negocio abierto",
      );
    });
  });

  it("RF-NEG-12: responder toma el candado compartido del rol dado antes que la fila del pedido, el mismo orden del catálogo (sin interbloqueo)", async () => {
    await conTransaccion(async () => {
      const { persona, pedido } = await escena({ rol: "solo_cifras" });
      await abrirPersona(persona.cuenta);
      await responderYLeer(crypto.randomUUID(), pedido.id, true, persona.sesion);
      await db.exec("reset role");
      const n = (
        await db.query<{ n: number }>(
          `select count(*)::int as n from pg_locks
            where locktype = 'advisory' and mode = 'ShareLock' and granted
              and ((classid::bigint << 32) | objid::bigint) = pg_catalog.hashtextextended('identidad.equipo.rol|solo_cifras', 0)`,
        )
      ).rows[0]?.n;
      assert.equal(n, 1, "responder no toma el candado compartido del rol dado");
    });
  });

  it("RF-NEG-12: es una puerta con su dueño (BD-14): la aplicación la ejecuta; el rol de libros y el público, no", async () => {
    const r = (
      await db.query<{ dueno: string; app: boolean; libros: boolean; publico: boolean }>(
        `select pg_get_userbyid(proowner) as dueno,
                has_function_privilege('coddvisor_app', oid, 'execute') as app,
                has_function_privilege('coddvisor_libros', oid, 'execute') as libros,
                has_function_privilege('public', oid, 'execute') as publico
           from pg_proc where oid = 'identidad.responder_pedido(uuid, uuid, boolean, uuid, text)'::regprocedure`,
      )
    ).rows[0];
    assert.equal(r?.dueno, "coddvisor_puertas_identidad");
    assert.isTrue(r?.app);
    assert.isFalse(r?.libros);
    assert.isFalse(r?.publico);
  });
});
