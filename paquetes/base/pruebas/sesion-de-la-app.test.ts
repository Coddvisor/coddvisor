// La sesión de la app del teléfono en la base (RF-TAL-28; R16 de Talento, T7,
// decisión D). control.sesion dice si es de la web o de la app: lo dice al nacer
// y no cambia. La de la app dura los días de identidad.dias_de_sesion_de_la_app,
// renovados con el uso, y la base corta la que pida más. La de la web y la del
// sistema siguen como estaban. La base del ERP tiene la columna y no la regla:
// ahí una sesión de la app no nace. Olvidar a una persona cierra siempre las de
// la app, también las de quien es o fue integrante de un negocio (T8).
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
import {
  enPersona,
  integrante,
  negocioNuevo,
  personaConPerfil,
  resumen,
  sembrarTalento,
} from "./talento.ts";

const LA_COMUN = "20270119085600_la_sesion_dice_su_medio.sql";
const LA_PUBLICA = "20270119085800_la_sesion_de_la_app.sql";
const REGLA = "identidad.dias_de_sesion_de_la_app";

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
  "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, medio) values ($1, $2, $3, now() + $4::interval, $5)";

/** Una sesión de Talento que queda guardada, como la crea Better Auth. Devuelve su id. */
async function sesion(
  medio: "web" | "app",
  vence = "30 days",
  en: PGlite = db,
  cuenta?: string,
): Promise<string> {
  const id = crypto.randomUUID();
  await en.query(NUEVA, [id, cuenta ?? (await cuentaDePrueba(en)), resumen(id), vence, medio]);
  return id;
}

/** Cuántos días le quedan a una sesión, contados desde el momento de esta transacción. */
async function dias(id: string, en: PGlite = db): Promise<number> {
  const r = await en.query<{ dias: number }>(
    "select (extract(epoch from vence_en - now()) / 86400)::float8 as dias from control.sesion where id = $1",
    [id],
  );
  return r.rows[0]?.dias as number;
}

const renovar = (id: string, vence: string, en: PGlite = db) =>
  en.query("update control.sesion set vence_en = now() + $2::interval where id = $1", [id, vence]);

const reglaDeHoy = async () =>
  (
    await db.query<{ valor: number }>(
      "select valor from identidad.regla where clave = $1 and estado = 'activo'",
      [REGLA],
    )
  ).rows[0]?.valor;

describe("RF-TAL-28: la sesión dice si es de la web o de la app", () => {
  it("RF-TAL-28: una sesión no cambia de medio, ni de la web a la app ni al revés", async () => {
    const web = await sesion("web");
    const app = await sesion("app");
    await enTransaccion(db, async () => {
      for (const [id, otro] of [
        [web, "app"],
        [app, "web"],
      ])
        assert.equal(
          await codigoDeError(db, "update control.sesion set medio = $2 where id = $1", [id, otro]),
          "CV143",
          `a ${otro}`,
        );
    });
  });

  it("RF-TAL-28: Better Auth dice el medio al crear la sesión y no tiene permiso de cambiarlo", async () => {
    const cuenta = await cuentaDePrueba(db);
    await enTransaccion(db, async () => {
      await db.exec("set local role coddvisor_autenticacion");
      const id = crypto.randomUUID();
      assert.isNull(
        await codigoDeError(db, NUEVA, [id, cuenta, resumen(id), "90 days", "app"]),
        "no pudo crear la de la app",
      );
      assert.equal(
        await codigoDeError(db, "update control.sesion set medio = 'web' where id = $1", [id]),
        "42501",
      );
      // Lo que sí hace: renovarla y cerrarla.
      assert.isNull(
        await codigoDeError(
          db,
          "update control.sesion set vence_en = now() + interval '90 days' where id = $1",
          [id],
        ),
      );
      assert.isNull(
        await codigoDeError(db, "update control.sesion set estado = 'eliminado' where id = $1", [
          id,
        ]),
      );
    });
  });

  it("RF-TAL-28: una sesión de la app cerrada no vuelve a servir: no sale de eliminado, tampoco por Better Auth", async () => {
    const id = await sesion("app");
    await db.query("update control.sesion set estado = 'eliminado' where id = $1", [id]);
    await enTransaccion(db, async () => {
      await db.exec("set local role coddvisor_autenticacion");
      // El adaptador da por viva a toda la que no está eliminada: inactivo también la revive.
      for (const cambio of [
        "estado = 'activo', vence_en = now() + interval '90 days'",
        "estado = 'activo'",
        "estado = 'inactivo'",
      ])
        assert.equal(
          await codigoDeError(db, `update control.sesion set ${cambio} where id = $1`, [id]),
          "CV143",
          cambio,
        );
    });
  });

  it("RF-TAL-28: una sesión de la app está abierta o cerrada: no se desactiva ni nace inactiva; la de la web, como siempre", async () => {
    const DESACTIVAR = "update control.sesion set estado = 'inactivo' where id = $1";
    const [app, web] = [await sesion("app"), await sesion("web")];
    const cuenta = await cuentaDePrueba(db);
    await enTransaccion(db, async () => {
      await db.exec("set local role coddvisor_autenticacion");
      assert.equal(await codigoDeError(db, DESACTIVAR, [app]), "23514");
      assert.isNull(await codigoDeError(db, DESACTIVAR, [web]));
      const otra = crypto.randomUUID();
      assert.equal(
        await codigoDeError(
          db,
          "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, medio, estado) values ($1, $2, $3, now() + interval '1 day', 'app', 'inactivo')",
          [otra, cuenta, resumen(otra)],
        ),
        "23514",
      );
    });
  });

  it("RF-TAL-28: una cuenta que ya no está activa no abre una sesión de la app (CV058); la de la web nace como siempre", async () => {
    const cuenta = await cuentaDePrueba(db);
    for (const estado of ["inactivo", "eliminado"]) {
      await db.query("update control.cuenta set estado = $2 where id = $1", [cuenta, estado]);
      await enTransaccion(db, async () => {
        await db.exec("set local role coddvisor_autenticacion");
        const [app, web] = [crypto.randomUUID(), crypto.randomUUID()];
        assert.equal(
          await codigoDeError(db, NUEVA, [app, cuenta, resumen(app), "1 day", "app"]),
          "CV058",
          estado,
        );
        assert.isNull(
          await codigoDeError(db, NUEVA, [web, cuenta, resumen(web), "1 day", "web"]),
          estado,
        );
      });
    }
  });

  it("RF-TAL-28: la que no dice su medio es de la web, y no hay otro medio ni uno vacío", async () => {
    const cuenta = await cuentaDePrueba(db);
    const id = crypto.randomUUID();
    await db.query(
      "insert into control.sesion (id, cuenta_id, token_resumido, vence_en) values ($1, $2, $3, now() + interval '1 hour')",
      [id, cuenta, resumen(id)],
    );
    const r = await db.query("select medio from control.sesion where id = $1", [id]);
    assert.deepEqual(r.rows, [{ medio: "web" }]);
    await enTransaccion(db, async () => {
      for (const [medio, codigo] of [
        ["telefono", "23514"],
        ["", "23514"],
        [null, "23502"],
      ]) {
        const otra = crypto.randomUUID();
        assert.equal(
          await codigoDeError(db, NUEVA, [otra, cuenta, resumen(otra), "1 hour", medio]),
          codigo,
          String(medio),
        );
      }
    });
  });

  it("RF-TAL-28: la sesión que ya existía queda como de la web, sin cambiar en nada más", async () => {
    const todas = await migracionesDe("talento-comunidad");
    assert.include(
      todas.map((m) => m.nombre),
      LA_COMUN,
    );
    const vieja = await baseVacia();
    try {
      await crearMigrador(vieja);
      await aplicarMigraciones(
        (sql) => vieja.exec(sql),
        todas.filter((m) => m.nombre < LA_COMUN),
        MIGRADOR,
      );
      const cuenta = await cuentaDePrueba(vieja);
      const id = crypto.randomUUID();
      await vieja.query(
        "insert into control.sesion (id, cuenta_id, token_resumido, vence_en) values ($1, $2, $3, now() + interval '7 days')",
        [id, cuenta, resumen(id)],
      );
      const fila = async () =>
        (
          await vieja.query<{ fila: Record<string, unknown> }>(
            "select to_jsonb(s) as fila from control.sesion s where id = $1",
            [id],
          )
        ).rows[0]?.fila;
      const antes = await fila();
      await aplicarMigraciones(
        (sql) => vieja.exec(sql),
        todas.filter((m) => m.nombre >= LA_COMUN),
        MIGRADOR,
      );
      const despues = (await fila()) ?? {};
      // Lo que ya estaba dice lo mismo, también sus sellos y su versión.
      assert.deepEqual({ ...despues, ...antes }, despues);
      assert.equal(despues.medio, "web");
    } finally {
      await vieja.close();
    }
  }, 180_000);

  it("RF-TAL-28: la de la web y la del sistema hacen lo mismo antes y después de estas dos migraciones", async () => {
    const todas = await migracionesDe("talento-comunidad");
    const base = await baseVacia();
    try {
      await crearMigrador(base);
      const aplicar = (cuales: (nombre: string) => boolean) =>
        aplicarMigraciones(
          (sql) => base.exec(sql),
          todas.filter((m) => cuales(m.nombre)),
          MIGRADOR,
        );
      await aplicar((nombre) => nombre < LA_COMUN);
      await sembrarTalento(base);
      await sembrarElSistema(base);
      const suelta = await cuentaDePrueba(base);
      const olvidada = await cuentaDePrueba(base);
      await base.query("update control.cuenta set estado = 'eliminado' where id = $1", [olvidada]);
      const g = await negocioNuevo(base);
      await darElSistema(base, g.negocio);

      // Cada alta y cada cambio, con lo que respondió la base y cómo quedó la fila.
      const matriz = async () => {
        const salida: string[] = [];
        for (const [quien, sistema, cuenta] of [
          ["suelta", "talento", suelta],
          ["olvidada", "talento", olvidada],
          ["duena", "sistema", g.cuenta],
          ["suelta", "sistema", suelta],
        ] as const)
          for (const fecha of [null, "infinity", "-infinity", "1970-01-01", "2099-01-01"])
            await enTransaccion(base, async () => {
              await base.exec("set local role coddvisor_autenticacion");
              const id = crypto.randomUUID();
              const anotar = async (paso: string, codigo: string | null) => {
                const r = await base.query<{ fila: string }>(
                  `select estado || ' ' || case when isfinite(vence_en)
                     then round(extract(epoch from vence_en - now()) / 3600)::text else vence_en::text end as fila
                     from control.sesion where id = $1`,
                  [id],
                );
                // En 2099 las horas que faltan cambian de una vuelta a otra.
                const fila = r.rows[0]?.fila.replace(/\d{6,}$/, "lejos");
                salida.push(`${quien} ${sistema} ${fecha} ${paso}: ${codigo} ${fila}`);
              };
              await anotar(
                "nace",
                await codigoDeError(
                  base,
                  "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, sistema_codigo) values ($1, $2, $3, $4::timestamptz, $5)",
                  [id, cuenta, resumen(id), fecha, sistema],
                ),
              );
              for (const cambio of [
                "vence_en = now() + interval '10 minutes'",
                "vence_en = now() + interval '400 days'",
                "vence_en = 'infinity'",
                "vence_en = null",
                "agente = 'x'",
                "estado = 'inactivo'",
                "estado = 'activo'",
                "estado = 'eliminado'",
                "estado = 'inactivo'",
                "estado = 'activo'",
              ])
                await anotar(
                  cambio,
                  await codigoDeError(base, `update control.sesion set ${cambio} where id = $1`, [
                    id,
                  ]),
                );
            });
        return salida;
      };
      const antes = await matriz();
      assert.lengthOf(antes, 4 * 5 * 11);
      await aplicar((nombre) => nombre >= LA_COMUN && nombre <= LA_PUBLICA);
      assert.deepEqual(await matriz(), antes);
    } finally {
      await base.close();
    }
  }, 180_000);
});

describe("RF-TAL-28: la sesión de la app dura los días de la regla, renovados con el uso", () => {
  it("RF-TAL-28: la regla dice 90 días", async () => {
    assert.equal(await reglaDeHoy(), 90);
  });

  it("RF-TAL-28: la base corta una sesión de la app de más de 90 días, al nacer y al renovarla", async () => {
    const id = await sesion("app", "400 days");
    assert.closeTo(await dias(id), 90, 0.01, "al nacer");
    await renovar(id, "10 days");
    assert.closeTo(await dias(id), 10, 0.01, "una más corta queda como vino");
    await renovar(id, "91 days");
    assert.closeTo(await dias(id), 90, 0.01, "al renovarla");
    await db.query("update control.sesion set vence_en = 'infinity' where id = $1", [id]);
    assert.closeTo(await dias(id), 90, 0.01, "sin fin");
  });

  it("RF-TAL-28: la de 90 días justos y la más corta quedan como se pidieron", async () => {
    assert.closeTo(await dias(await sesion("app", "90 days")), 90, 0.01);
    assert.closeTo(await dias(await sesion("app", "7 days")), 7, 0.01);
  });

  it("RF-TAL-28: una sin vencimiento se rechaza, como la de la web: no recibe los 90 días", async () => {
    const cuenta = await cuentaDePrueba(db);
    for (const medio of ["app", "web"] as const) {
      const id = await sesion(medio, "1 day");
      await enTransaccion(db, async () => {
        const otra = crypto.randomUUID();
        assert.equal(
          await codigoDeError(db, NUEVA, [otra, cuenta, resumen(otra), null, medio]),
          "23502",
          `${medio}, al nacer`,
        );
        assert.equal(
          await codigoDeError(db, "update control.sesion set vence_en = null where id = $1", [id]),
          "23502",
          `${medio}, al cambiarla`,
        );
      });
    }
  });

  it("RF-TAL-28: una vencida no se vuelve a alargar (CV143): se entra otra vez; cerrarla sí se puede", async () => {
    const id = await sesion("app");
    await db.query("update control.sesion set vence_en = now() - interval '1 day' where id = $1", [
      id,
    ]);
    await enTransaccion(db, async () => {
      await db.exec("set local role coddvisor_autenticacion");
      for (const hasta of ["90 days", "-1 hour"])
        assert.equal(
          await codigoDeError(
            db,
            "update control.sesion set vence_en = now() + $2::interval where id = $1",
            [id, hasta],
          ),
          "CV143",
          hasta,
        );
      assert.isNull(
        await codigoDeError(db, "update control.sesion set estado = 'eliminado' where id = $1", [
          id,
        ]),
      );
    });
  });

  it("RF-TAL-28: la que vence mientras el cambio espera tampoco se alarga: cuenta la hora de verdad, no la del comienzo de la transacción", async () => {
    const cuenta = await cuentaDePrueba(db);
    await enTransaccion(db, async () => {
      const id = await sesion("app", "50 milliseconds", db, cuenta);
      await db.query("select pg_sleep(0.1)");
      assert.equal(
        await codigoDeError(
          db,
          "update control.sesion set vence_en = now() + interval '90 days' where id = $1",
          [id],
        ),
        "CV143",
      );
    });
  });

  it("RF-TAL-28: ninguna fecha, zona horaria ni alta repetida la deja pasar de 90 días", async () => {
    const cuenta = await cuentaDePrueba(db);
    for (const zona of ["UTC", "America/New_York", "America/Lima", "Pacific/Apia"])
      await enTransaccion(db, async () => {
        await db.exec(`set local timezone = '${zona}'`);
        for (const fecha of ["infinity", "294276-12-31"]) {
          const id = crypto.randomUUID();
          const ALTA =
            "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, medio) values ($1, $2, $3, $4::timestamptz, 'app')";
          for (const alta of [
            ALTA,
            `${ALTA} on conflict (id) do update set vence_en = 'infinity'`,
          ]) {
            await db.query(alta, [id, cuenta, resumen(id), fecha]);
            // Una hora de más: el cambio de hora de la zona cae dentro de los 90 días.
            assert.isAtMost(await dias(id), 90 + 1 / 24 + 0.001, `${zona} ${fecha}`);
          }
        }
      });
  });

  it("RF-TAL-28: usarla la lleva otra vez a 90 días, sin un tope desde que nació", async () => {
    const id = await sesion("app", "90 days");
    await enTransaccion(db, async () => {
      // Como si hubiera nacido hace 200 días y le quedara uno.
      await db.exec("alter table control.sesion disable trigger user");
      await db.query(
        "update control.sesion set creado_en = now() - interval '200 days', vence_en = now() + interval '1 day' where id = $1",
        [id],
      );
      await db.exec("alter table control.sesion enable trigger user");
      await renovar(id, "90 days");
      assert.closeTo(await dias(id), 90, 0.01);
    });
  });

  it("RF-TAL-28: la de la web no la corta la regla de la app", async () => {
    const id = await sesion("web", "400 days");
    assert.closeTo(await dias(id), 400, 0.01, "al nacer");
    await renovar(id, "500 days");
    assert.closeTo(await dias(id), 500, 0.01, "al renovarla");
  });

  it("RF-TAL-28: el número sale de la regla: si baja, corta la que nace y la que se renueva", async () => {
    const id = await sesion("app", "90 days");
    await enTransaccion(db, async () => {
      await db.query("update identidad.regla set valor = 30 where clave = $1", [REGLA]);
      assert.closeTo(await dias(await sesion("app", "90 days")), 30, 0.01, "la que nace");
      // Cambiarle otra cosa no es renovarla: la fecha queda como estaba.
      await db.query("update control.sesion set agente = 'otro' where id = $1", [id]);
      assert.closeTo(await dias(id), 90, 0.01, "la que no se renueva");
      await renovar(id, "80 days");
      assert.closeTo(await dias(id), 30, 0.01, "la que se renueva");
    });
  });

  it("RF-TAL-28: sin la regla, ninguna sesión de la app nace ni se renueva (CV041), y se puede acortar y cerrar", async () => {
    const id = await sesion("app");
    const cuenta = await cuentaDePrueba(db);
    await enTransaccion(db, async () => {
      await db.query("update identidad.regla set estado = 'inactivo' where clave = $1", [REGLA]);
      const otra = crypto.randomUUID();
      assert.equal(
        await codigoDeError(db, NUEVA, [otra, cuenta, resumen(otra), "1 hour", "app"]),
        "CV041",
      );
      assert.equal(
        await codigoDeError(
          db,
          "update control.sesion set vence_en = now() + interval '40 days' where id = $1",
          [id],
        ),
        "CV041",
      );
      // Suspender o dar de baja a una integrante acorta sus sesiones en la misma
      // transacción: si acortar fallara, no se la podría sacar del negocio.
      assert.isNull(
        await codigoDeError(
          db,
          "update control.sesion set vence_en = now() + interval '5 minutes' where id = $1",
          [id],
        ),
      );
      assert.closeTo((await dias(id)) * 24 * 60, 5, 0.5);
      assert.isNull(
        await codigoDeError(db, "update control.sesion set estado = 'eliminado' where id = $1", [
          id,
        ]),
      );
      // La de la web no la mira.
      assert.isNull(
        await codigoDeError(db, NUEVA, [otra, cuenta, resumen(otra), "400 days", "web"]),
      );
    });
  });
});

describe("RF-TAL-28: la del sistema sigue con sus propios tiempos", () => {
  it("RF-TAL-28: una de la app en un sistema que pide el acceso no nace sin él, y nace con el tiempo de su rol", async () => {
    const g = await negocioNuevo(db);
    const DEL_SISTEMA =
      "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, sistema_codigo, medio) values ($1, $2, $3, now() + interval '400 days', 'sistema', $4)";
    const intento = crypto.randomUUID();
    await enTransaccion(db, async () => {
      assert.equal(
        await codigoDeError(db, DEL_SISTEMA, [intento, g.cuenta, resumen(intento), "app"]),
        "CV142",
      );
    });
    await darElSistema(db, g.negocio);
    const [web, app] = [crypto.randomUUID(), crypto.randomUUID()];
    await db.query(DEL_SISTEMA, [web, g.cuenta, resumen(web), "web"]);
    await db.query(DEL_SISTEMA, [app, g.cuenta, resumen(app), "app"]);
    assert.isBelow(await dias(web), 90, "control de la prueba: manda el tiempo del rol");
    assert.closeTo(await dias(app), await dias(web), 0.01);
  });

  it("RF-TAL-28: una de la app sin fecha no nace tampoco en el sistema, ni en la base pública ni en la del ERP; la de la web recibe la de su rol, como siempre", async () => {
    const SIN_FECHA =
      "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, sistema_codigo, medio) values ($1, $2, $3, null, 'sistema', $4)";
    const g = await negocioNuevo(db);
    await darElSistema(db, g.negocio);
    const erp = await baseMigrada("gestion");
    try {
      const cuenta = await cuentaDePrueba(erp);
      const negocio = crypto.randomUUID();
      await erp.transaction(async (tx) => {
        const membresia = crypto.randomUUID();
        await tx.query("insert into nucleo.tenant (id, nombre) values ($1, 'Negocio')", [negocio]);
        await tx.query(
          "insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion) values ($1, $2, $3, true, 'activa')",
          [negocio, membresia, cuenta],
        );
        await tx.query(
          "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo) values ($1, gen_random_uuid(), $2, 'dueno')",
          [negocio, membresia],
        );
      });
      await darElSistema(erp, negocio);
      for (const [donde, en, duena] of [
        ["la pública", db, g.cuenta],
        ["la del ERP", erp, cuenta],
      ] as const)
        await enTransaccion(en, async () => {
          await en.exec("set local role coddvisor_autenticacion");
          const [app, web] = [crypto.randomUUID(), crypto.randomUUID()];
          assert.equal(
            await codigoDeError(en, SIN_FECHA, [app, duena, resumen(app), "app"]),
            "23502",
            donde,
          );
          assert.isNull(
            await codigoDeError(en, SIN_FECHA, [web, duena, resumen(web), "web"]),
            donde,
          );
        });
    } finally {
      await erp.close();
    }
  }, 120_000);
});

describe("RF-TAL-28: olvidar a una persona cierra sus sesiones de la app", () => {
  const olvidar = (cuenta: string) =>
    enPersona(db, cuenta, () => db.query("select empleo.olvidar_persona(gen_random_uuid())"));

  const estadoDe = async (id: string) =>
    (await db.query<{ estado: string }>("select estado from control.sesion where id = $1", [id]))
      .rows[0]?.estado;

  const suCuenta = async (id: string) =>
    (
      await db.query<{ nombre: string; correo: string; estado: string }>(
        "select nombre, correo, estado from control.cuenta where id = $1",
        [id],
      )
    ).rows[0];

  for (const situacion of ["activa", "suspendida", "de_baja"]) {
    it(`RF-TAL-28: olvidar a una integrante cierra sus sesiones de la app (${situacion}), y deja las de la web y su cuenta`, async () => {
      const cuenta = await integrante(db, await negocioNuevo(db), "dueno");
      await db.query("update identidad.membresia set situacion = $2 where cuenta_id = $1", [
        cuenta,
        situacion,
      ]);
      const telefono = await sesion("app", "90 days", db, cuenta);
      const otroTelefono = await sesion("app", "10 days", db, cuenta);
      const web = await sesion("web", "7 days", db, cuenta);
      const deOtra = await sesion("app");
      const antes = await suCuenta(cuenta);

      await olvidar(cuenta);

      assert.equal(await estadoDe(telefono), "eliminado", "su teléfono");
      assert.equal(await estadoDe(otroTelefono), "eliminado", "su otro teléfono");
      assert.equal(await estadoDe(web), "activo", "la de la web");
      assert.equal(await estadoDe(deOtra), "activo", "la de otra persona");
      assert.deepEqual(await suCuenta(cuenta), antes, "su cuenta sigue: el negocio la nombra");
    });
  }

  it("RF-TAL-28: a quien no es integrante se le cierran todas, las de la app y las de la web", async () => {
    const cuenta = await personaConPerfil(db);
    const app = await sesion("app", "90 days", db, cuenta);
    const web = await sesion("web", "7 days", db, cuenta);
    await olvidar(cuenta);
    assert.equal(await estadoDe(app), "eliminado");
    assert.equal(await estadoDe(web), "eliminado");
  });

  it("RF-TAL-28: si la integrante vuelve a entrar con la app y pide olvidar otra vez, también se cierra", async () => {
    const cuenta = await integrante(db, await negocioNuevo(db), "dueno");
    await olvidar(cuenta);
    const nueva = await sesion("app", "90 days", db, cuenta);
    await olvidar(cuenta);
    assert.equal(await estadoDe(nueva), "eliminado");
  });

  it("RF-TAL-28: olvidar no lee la regla de los días: si falta, las sesiones de la app igual se cierran", async () => {
    const cuenta = await integrante(db, await negocioNuevo(db), "dueno");
    const app = await sesion("app", "90 days", db, cuenta);
    await db.query("update identidad.regla set estado = 'inactivo' where clave = $1", [REGLA]);
    try {
      await olvidar(cuenta);
    } finally {
      await db.query("update identidad.regla set estado = 'activo' where clave = $1", [REGLA]);
    }
    assert.equal(await estadoDe(app), "eliminado");
  });
});

describe("RF-TAL-28: la base del ERP", () => {
  it("RF-TAL-28: tiene la misma columna; la sesión de la web nace como siempre y la de la app no, porque ahí no está su regla", async () => {
    const erp = await baseMigrada("gestion");
    try {
      const cuenta = await cuentaDePrueba(erp);
      const web = await sesion("web", "400 days", erp, cuenta);
      assert.closeTo(await dias(web, erp), 400, 0.01);
      const app = crypto.randomUUID();
      await enTransaccion(erp, async () => {
        assert.equal(
          await codigoDeError(erp, NUEVA, [app, cuenta, resumen(app), "1 hour", "app"]),
          "CV041",
        );
        assert.equal(
          await codigoDeError(erp, "update control.sesion set medio = 'app' where id = $1", [web]),
          "CV143",
        );
      });
    } finally {
      await erp.close();
    }
  }, 120_000);
});
