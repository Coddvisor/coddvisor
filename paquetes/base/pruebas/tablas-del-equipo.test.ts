// R44, T2 (RF-TAL-52, RNF-PRI-06): las cuatro tablas de la lista del equipo de
// Coddvisor. La invitación guarda el correo y el nombre solo mientras espera; el
// historial solo se anexa y pierde a las personas pasados los años de retención;
// y la aplicación no toca ninguna: solo las puertas.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, cuentaDePrueba, enTransaccion } from "./apoyo.ts";

const TABLAS = [
  "control.invitacion_al_equipo",
  "control.nombre_del_equipo",
  "control.cambio_del_equipo",
  "control.envio_de_correo",
] as const;
const HUELLA = "a".repeat(64);

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
});
afterAll(async () => {
  await db.close();
});

/** Una invitación pendiente. Devuelve su id. */
async function invitacion(
  quien: string | null,
  correo = `${crypto.randomUUID()}@example.com`,
  rol = "revisor",
) {
  const id = crypto.randomUUID();
  await db.query(
    `insert into control.invitacion_al_equipo (id, sistema, correo, nombre, rol_del_equipo, huella_del_enlace, vence_en, invitada_por)
       values ($1, 'talento', $2, 'Lucía', $5, $3, now() + interval '7 days', $4)`,
    [id, correo, HUELLA, quien, rol],
  );
  return id;
}

/** Un cambio anotado. */
const anotar = (datos: {
  origen?: string;
  tipo?: string;
  actor: string | null;
  aQuien: string | null;
}) =>
  codigoDeError(
    db,
    "insert into control.cambio_del_equipo (id, sistema, origen, tipo, actor_id, cuenta_id) values (gen_random_uuid(), 'talento', $1, $2, $3, $4)",
    [datos.origen ?? "panel", datos.tipo ?? "rol_cambiado", datos.actor, datos.aQuien],
  );

describe("R44: la aplicación no lee ni escribe ninguna", () => {
  it("RF-TAL-52: ni coddvisor_app ni los trabajos tienen permiso sobre las cuatro tablas", async () => {
    for (const rol of ["coddvisor_app", "coddvisor_trabajos", "coddvisor_autenticacion"])
      for (const tabla of TABLAS)
        await enTransaccion(db, async () => {
          await db.exec(`set local role ${rol}`);
          assert.equal(await codigoDeError(db, `select * from ${tabla}`), "42501", tabla);
          assert.equal(await codigoDeError(db, `delete from ${tabla}`), "42501", tabla);
        });
  });

  it("BD-18: nada se borra, ni con el rol que migra", async () => {
    await enTransaccion(db, async () => {
      await invitacion(await cuentaDePrueba(db));
      assert.isNotNull(await codigoDeError(db, "delete from control.invitacion_al_equipo"));
      assert.isNotNull(await codigoDeError(db, "truncate control.cambio_del_equipo"));
    });
  });
});

describe("R44: el correo y el nombre solo viven mientras espera", () => {
  const cerrar = (id: string, situacion: string, vaciando: boolean) =>
    codigoDeError(
      db,
      `update control.invitacion_al_equipo set situacion = $2, cerrada_en = now()
         ${situacion === "aceptada" ? ", aceptada_por = invitada_por" : ""}
         ${vaciando ? ", correo = null, nombre = null" : ""} where id = $1`,
      [id, situacion],
    );

  it("RNF-PRI-06: al vencer, cancelar o aceptar se vacían, y sin vaciarlos no se cierra", async () => {
    for (const situacion of ["vencida", "cancelada", "aceptada"])
      await enTransaccion(db, async () => {
        const id = await invitacion(await cuentaDePrueba(db));
        assert.equal(await cerrar(id, situacion, false), "23514", situacion);
        assert.isNull(await cerrar(id, situacion, true), situacion);
      });
  });

  it("RNF-PRI-06: una pendiente no se queda sin correo ni sin nombre", async () => {
    await enTransaccion(db, async () => {
      const id = await invitacion(await cuentaDePrueba(db));
      for (const columna of ["correo", "nombre"])
        assert.equal(
          await codigoDeError(
            db,
            `update control.invitacion_al_equipo set ${columna} = null where id = $1`,
            [id],
          ),
          "CV002",
          columna,
        );
    });
  });

  it("RF-TAL-52: una cerrada no vuelve a abrirse ni pasa a otra situación", async () => {
    await enTransaccion(db, async () => {
      const id = await invitacion(await cuentaDePrueba(db));
      assert.isNull(await cerrar(id, "cancelada", true));
      assert.equal(await cerrar(id, "aceptada", true), "CV002");
      assert.equal(
        await codigoDeError(
          db,
          "update control.invitacion_al_equipo set situacion = 'pendiente', cerrada_en = null, correo = 'x@example.com', nombre = 'X' where id = $1",
          [id],
        ),
        "CV002",
      );
    });
  });

  it("RF-TAL-52: mientras espera cambian su enlace, su envío y su plazo, no a quién ni con qué rol", async () => {
    await enTransaccion(db, async () => {
      const id = await invitacion(await cuentaDePrueba(db));
      assert.isNull(
        await codigoDeError(
          db,
          "update control.invitacion_al_equipo set huella_del_enlace = $2, numero_de_envio = 2, vence_en = now() + interval '7 days' where id = $1",
          [id, "b".repeat(64)],
        ),
      );
      for (const cambio of ["correo = 'otra@example.com'", "rol_del_equipo = 'administrador'"])
        assert.equal(
          await codigoDeError(
            db,
            `update control.invitacion_al_equipo set ${cambio} where id = $1`,
            [id],
          ),
          "CV002",
          cambio,
        );
    });
  });

  it("RF-TAL-52: un correo tiene una sola invitación pendiente en cada sistema", async () => {
    await enTransaccion(db, async () => {
      const quien = await cuentaDePrueba(db);
      const id = await invitacion(quien, "lucia@example.com");
      const otra = () =>
        codigoDeError(
          db,
          `insert into control.invitacion_al_equipo (id, sistema, correo, nombre, rol_del_equipo, huella_del_enlace, vence_en, invitada_por)
             values (gen_random_uuid(), 'talento', 'lucia@example.com', 'Lucía', 'revisor', $1, now() + interval '7 days', $2)`,
          ["c".repeat(64), quien],
        );
      assert.equal(await otra(), "23505");
      assert.isNull(await cerrar(id, "cancelada", true));
      assert.isNull(await otra());
    });
  });
});

describe("R44: lo que una invitación dice siempre", () => {
  const cambiar = (id: string, que: string) =>
    codigoDeError(db, `update control.invitacion_al_equipo set ${que} where id = $1`, [id]);
  const ACEPTAR = "situacion = 'aceptada', correo = null, nombre = null";

  it("RF-TAL-52: nace con quien invita y con un rol de su sistema", async () => {
    const falla = async (nacer: () => Promise<unknown>) => {
      await db.exec("begin");
      try {
        await nacer();
        return null;
      } catch (e) {
        return (e as { code?: string }).code ?? "";
      } finally {
        await db.exec("rollback");
      }
    };
    assert.equal(await falla(() => invitacion(null)), "23502");
    assert.equal(
      await falla(async () => {
        await db.exec(`insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, sistema)
          values ('de_ensayo', 'identidad.roles_del_equipo.revisor', 9, now(), 'sistema')`);
        await invitacion(await cuentaDePrueba(db), undefined, "de_ensayo");
      }),
      "23514",
    );
  });

  it("RF-TAL-52: aceptada dice quién la aceptó, y vencida ya no se acepta", async () => {
    await enTransaccion(db, async () => {
      const id = await invitacion(await cuentaDePrueba(db));
      assert.equal(await cambiar(id, ACEPTAR), "23514");
      assert.isNull(await cambiar(id, "vence_en = now()"));
      assert.equal(await cambiar(id, `${ACEPTAR}, aceptada_por = invitada_por`), "23514");
    });
  });

  it("RF-TAL-52: un enlace nuevo sube el número de envío, y el número no sube solo", async () => {
    await enTransaccion(db, async () => {
      const id = await invitacion(await cuentaDePrueba(db));
      assert.equal(await cambiar(id, "huella_del_enlace = repeat('b', 64)"), "CV002");
      assert.equal(await cambiar(id, "numero_de_envio = 2"), "CV002");
    });
  });

  it("RNF-PRI-06: cuándo se cerró lo pone la base: nadie adelanta el plazo de retención", async () => {
    await enTransaccion(db, async () => {
      const id = await invitacion(await cuentaDePrueba(db));
      assert.isNull(
        await cambiar(
          id,
          "situacion = 'cancelada', cerrada_en = now() - interval '3 years', correo = null, nombre = null",
        ),
      );
      assert.equal(await cambiar(id, "invitada_por = null"), "CV002");
    });
  });
});

describe("R44: el nombre que se muestra vive aparte del historial", () => {
  it("RF-TAL-52: una persona tiene un solo nombre a la vez, y el anterior solo se cierra o se vacía", async () => {
    await enTransaccion(db, async () => {
      const cuenta = await cuentaDePrueba(db);
      const poner = (nombre: string, desde = "0") =>
        codigoDeError(
          db,
          "insert into control.nombre_del_equipo (id, cuenta_id, nombre, vigente_desde) values (gen_random_uuid(), $1, $2, now() + $3::interval)",
          [cuenta, nombre, desde],
        );
      assert.isNull(await poner("Lucia"));
      assert.equal(await poner("Lucía"), "23P01");
      const cambiar = (que: string) =>
        codigoDeError(db, `update control.nombre_del_equipo set ${que} where cuenta_id = $1`, [
          cuenta,
        ]);
      assert.equal(await cambiar("nombre = 'Otra'"), "CV002");
      assert.isNull(await cambiar("vigente_hasta = now() + interval '1 second'"));
      assert.equal(await cambiar("vigente_hasta = null"), "CV002");
      assert.isNull(await cambiar("nombre = null"));
      assert.equal(await poner("Lucía"), "23P01", "ni por un momento tiene dos");
      assert.isNull(await poner("Lucía", "1 second"));
    });
  });
});

describe("R44: el historial solo se anexa", () => {
  it("BD-10: es un libro: nada nace desactivado ni eliminado", async () => {
    await enTransaccion(db, async () => {
      const lucia = await cuentaDePrueba(db);
      for (const estado of ["inactivo", "eliminado"])
        assert.equal(
          await codigoDeError(
            db,
            "insert into control.cambio_del_equipo (id, sistema, origen, tipo, cuenta_id, estado) values (gen_random_uuid(), 'talento', 'flujo', 'acceso_dado', $1, $2)",
            [lucia, estado],
          ),
          "23514",
          estado,
        );
    });
  });

  it("RF-TAL-52: lo del panel dice quién lo hizo; lo del flujo revisado, que no lo hizo una cuenta", async () => {
    await enTransaccion(db, async () => {
      const marta = await cuentaDePrueba(db);
      const lucia = await cuentaDePrueba(db);
      assert.isNull(await anotar({ actor: marta, aQuien: lucia }));
      assert.equal(await anotar({ actor: null, aQuien: lucia }), "23502");
      assert.isNull(await anotar({ origen: "flujo", actor: null, aQuien: lucia }));
      assert.equal(await anotar({ origen: "flujo", actor: marta, aQuien: lucia }), "23514");
    });
  });

  it("RF-TAL-52: lo anotado lleva la hora en que pasó, no la del comienzo de la transacción", async () => {
    await enTransaccion(db, async () => {
      const lucia = await cuentaDePrueba(db);
      await db.exec("select pg_sleep(0.02)");
      assert.isNull(await anotar({ origen: "flujo", actor: null, aQuien: lucia }));
      const { rows } = await db.query<{ despues: boolean }>(
        "select creado_en >= now() + interval '20 milliseconds' as despues from control.cambio_del_equipo where cuenta_id = $1",
        [lucia],
      );
      assert.isTrue(rows[0]?.despues);
    });
  });

  it("RF-TAL-52: admite un cambio que no es de una persona, y los tipos no se cierran a los de hoy", async () => {
    await enTransaccion(db, async () => {
      const marta = await cuentaDePrueba(db);
      assert.isNull(await anotar({ actor: marta, aQuien: null, tipo: "invitacion_enviada" }));
      assert.isNull(await anotar({ actor: marta, aQuien: null, tipo: "un_tipo_de_otra_ronda" }));
      assert.equal(await anotar({ actor: marta, aQuien: null, tipo: "Con Espacios" }), "23514");
    });
  });

  it("RF-TAL-25: lo anotado no cambia, y las personas se vacían solo pasados los años de retención", async () => {
    await enTransaccion(db, async () => {
      const marta = await cuentaDePrueba(db);
      const lucia = await cuentaDePrueba(db);
      assert.isNull(await anotar({ actor: marta, aQuien: lucia }));
      const vaciar =
        "update control.cambio_del_equipo set actor_id = null, cuenta_id = null where cuenta_id = $1";
      assert.equal(await codigoDeError(db, vaciar, [lucia]), "CV002", "antes de su plazo");
      assert.equal(
        await codigoDeError(
          db,
          "update control.cambio_del_equipo set tipo = 'otro' where cuenta_id = $1",
          [lucia],
        ),
        "CV002",
      );
      // Una anotación de hace tres años: se escribe sin el sello ni el freno, que ponen la hora de ahora.
      await db.exec("set local session_replication_role = 'origin'");
      await db.exec("alter table control.cambio_del_equipo disable trigger user");
      await db.query(
        "update control.cambio_del_equipo set creado_en = now() - interval '3 years' where cuenta_id = $1",
        [lucia],
      );
      await db.exec("alter table control.cambio_del_equipo enable always trigger sello");
      await db.exec(
        "alter table control.cambio_del_equipo enable always trigger solo_vacia_la_persona",
      );
      assert.equal(
        await codigoDeError(
          db,
          "update control.cambio_del_equipo set actor_id = null, tipo = 'otro' where cuenta_id = $1",
          [lucia],
        ),
        "CV002",
        "vaciar no deja cambiar nada más",
      );
      assert.isNull(await codigoDeError(db, vaciar, [lucia]));
    });
  });
});

describe("R44: la bandeja de correos", () => {
  it("RF-TAL-52: un correo que ya salió no vuelve a la cola, y uno pendiente no cambia de invitación", async () => {
    await enTransaccion(db, async () => {
      const una = await invitacion(await cuentaDePrueba(db));
      const otra = await invitacion(await cuentaDePrueba(db));
      await db.query(
        "insert into control.envio_de_correo (id, motivo, invitacion_id, numero_de_envio) values (gen_random_uuid(), 'invitacion_al_equipo', $1, 1)",
        [una],
      );
      const cambiar = (que: string) =>
        codigoDeError(db, `update control.envio_de_correo set ${que} where invitacion_id = $1`, [
          una,
        ]);
      assert.equal(await cambiar(`invitacion_id = '${otra}'`), "CV002");
      assert.isNull(
        await cambiar("intentos = 1, proximo_intento_en = now() + interval '1 minute'"),
      );
      assert.isNull(await cambiar("situacion = 'enviado', enviado_en = now()"));
      assert.equal(await cambiar("situacion = 'pendiente', enviado_en = null"), "CV002");
    });
  });

  it("RF-TAL-52: cada envío de una invitación se anota una sola vez, sin el correo ni el enlace", async () => {
    await enTransaccion(db, async () => {
      const id = await invitacion(await cuentaDePrueba(db));
      const anotarEnvio = (n: number) =>
        codigoDeError(
          db,
          "insert into control.envio_de_correo (id, motivo, invitacion_id, numero_de_envio) values (gen_random_uuid(), 'invitacion_al_equipo', $1, $2)",
          [id, n],
        );
      assert.isNull(await anotarEnvio(1));
      assert.equal(await anotarEnvio(1), "23505");
      assert.equal(await anotarEnvio(2), "23514", "todavía no se envió otra vez");
      await db.query(
        "update control.invitacion_al_equipo set numero_de_envio = 2, huella_del_enlace = repeat('b', 64) where id = $1",
        [id],
      );
      assert.isNull(await anotarEnvio(2));
      const { rows } = await db.query<{ c: string }>(
        "select column_name as c from information_schema.columns where table_schema = 'control' and table_name = 'envio_de_correo'",
      );
      assert.isEmpty(rows.filter((f) => /^(correo|para|enlace|nombre|asunto|texto)/.test(f.c)));
    });
  });
});
