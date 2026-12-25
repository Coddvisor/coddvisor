// R47 de Talento, T3 a T6 (RF-TAL-55, RF-TAL-01): lo común a las dos bases para
// entrar con un código. Cada sesión dice cómo nació, el panel del equipo exige
// Google, una cuenta tiene un solo Google, y una sola función dice si un correo
// puede crear su cuenta. Corre con PGlite.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { aplicarMigraciones, migracionesDe } from "../publico.ts";
import {
  baseMigrada,
  baseVacia,
  codigoDeError,
  comoRol,
  crearMigrador,
  cuentaDePrueba,
  enTransaccion,
  MIGRADOR,
} from "./apoyo.ts";
import { equipo, LLAVE, resumen, sembrarTalento } from "./talento.ts";

const COMO_ENTRO = "20270119130000_como_entro_la_sesion.sql";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
});
afterAll(async () => {
  await db.close();
});

/** Una sesión de Talento de esa cuenta, que nació así. */
async function sesionQueEntroCon(cuenta: string, entroCon: string | null): Promise<string> {
  const id = crypto.randomUUID();
  await db.query(
    "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, entro_con) values ($1, $2, $3, now() + interval '1 hour', $4)",
    [id, cuenta, resumen(id), entroCon],
  );
  return id;
}

/** La base pública con las migraciones de antes de una, para probar qué hace esa con lo que ya había. */
async function baseAntesDe(nombre: string) {
  const todas = await migracionesDe("talento-comunidad");
  assert.isTrue(
    todas.some((m) => m.nombre === nombre),
    `falta ${nombre}`,
  );
  const vieja = await baseVacia();
  await crearMigrador(vieja);
  await aplicarMigraciones(
    (sql) => vieja.exec(sql),
    todas.filter((m) => m.nombre < nombre),
    MIGRADOR,
  );
  return {
    vieja,
    seguir: () =>
      aplicarMigraciones(
        (sql) => vieja.exec(sql),
        todas.filter((m) => m.nombre >= nombre),
        MIGRADOR,
      ),
  };
}

describe("RF-TAL-55: cada sesión dice cómo nació", () => {
  it("RF-TAL-55: una sesión de antes dice google, y migrar no toca su fila", async () => {
    const { vieja, seguir } = await baseAntesDe(COMO_ENTRO);
    try {
      const cuenta = await cuentaDePrueba(vieja);
      const id = crypto.randomUUID();
      await vieja.query(
        "insert into control.sesion (id, cuenta_id, token_resumido, vence_en) values ($1, $2, $3, now() + interval '7 days')",
        [id, cuenta, resumen(id)],
      );
      const fila = async (columnas: string) =>
        (
          await vieja.query<Record<string, unknown>>(
            `select ${columnas} from control.sesion where id = $1`,
            [id],
          )
        ).rows[0];
      const antes = await fila("ctid::text, xmin::text, version");
      await seguir();
      assert.deepEqual(await fila("ctid::text, xmin::text, version"), antes);
      assert.deepEqual(await fila("entro_con"), { entro_con: "google" });
    } finally {
      await vieja.close();
    }
  }, 180_000);

  it("RF-TAL-55: una sesión nueva que no lo dice queda sin decirlo, y solo valen google, codigo y contrasena", async () => {
    const cuenta = await cuentaDePrueba(db);
    const id = crypto.randomUUID();
    await db.query(
      "insert into control.sesion (id, cuenta_id, token_resumido, vence_en) values ($1, $2, $3, now() + interval '1 hour')",
      [id, cuenta, resumen(id)],
    );
    const r = await db.query("select entro_con from control.sesion where id = $1", [id]);
    assert.deepEqual(r.rows, [{ entro_con: null }]);
    for (const c of ["google", "codigo", "contrasena"]) await sesionQueEntroCon(cuenta, c);
    await enTransaccion(db, async () => {
      assert.equal(
        await codigoDeError(
          db,
          "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, entro_con) values (gen_random_uuid(), $1, $2, now() + interval '1 hour', 'otra')",
          [cuenta, resumen("otra")],
        ),
        "23514",
      );
    });
  });

  it("RF-TAL-55: Better Auth no puede cambiarlo, y la base tampoco deja que otro lo cambie", async () => {
    const id = await sesionQueEntroCon(await cuentaDePrueba(db), "codigo");
    const CAMBIAR = "update control.sesion set entro_con = 'google' where id = $1";
    await enTransaccion(db, async () => {
      await db.exec("set local role coddvisor_autenticacion");
      assert.equal(await codigoDeError(db, CAMBIAR, [id]), "42501");
    });
    await enTransaccion(db, async () => {
      assert.equal(await codigoDeError(db, CAMBIAR, [id]), "CV143");
    });
  });
});

describe("RF-TAL-55, RF-TAL-06: el panel del equipo pide una sesión de Google", () => {
  /** Si el portero abre el panel a esa persona del equipo, con esa sesión y como la aplicación. */
  const abre = (cuenta: string, sesion: string) =>
    enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      const r = await db.query<{ ok: boolean }>("select portero.abrir_equipo($1, $2, $3) as ok", [
        LLAVE,
        cuenta,
        sesion,
      ]);
      const quien = await db.query<{ c: string | null }>("select nucleo.equipo_actual() as c");
      return { ok: r.rows[0]?.ok, quien: quien.rows[0]?.c };
    });
  /** Otra sesión de la misma persona del equipo, que nació así y ya dio su segundo paso. */
  async function otraSesion(cuenta: string, entroCon: string | null) {
    const sesion = await sesionQueEntroCon(cuenta, entroCon);
    await db.query(
      "insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en) values (gen_random_uuid(), $1, $2, now() + interval '1 hour')",
      [cuenta, sesion],
    );
    return sesion;
  }

  it("RF-TAL-55: con Google y el segundo paso, abre como siempre", async () => {
    const t = await equipo(db);
    assert.deepEqual(await abre(t.cuenta, t.sesion), { ok: true, quien: t.cuenta });
  });

  it("RF-TAL-55: con un código no abre, ni dando el segundo paso", async () => {
    const t = await equipo(db);
    assert.deepEqual(await abre(t.cuenta, await otraSesion(t.cuenta, "codigo")), {
      ok: false,
      quien: null,
    });
    assert.deepEqual(await abre(t.cuenta, await otraSesion(t.cuenta, "contrasena")), {
      ok: false,
      quien: null,
    });
  });

  it("RF-TAL-55, RF-TAL-06: sin el código de la app, las partes que abre una entrada reciente son solo de la de Google", async () => {
    const t = await equipo(db, "revisor", false);
    assert.deepEqual(await abre(t.cuenta, t.sesion), { ok: true, quien: t.cuenta });
    for (const entroCon of ["codigo", "contrasena", null]) {
      const sesion = await sesionQueEntroCon(t.cuenta, entroCon);
      assert.deepEqual(await abre(t.cuenta, sesion), { ok: false, quien: null }, String(entroCon));
    }
  });

  it("RF-TAL-55: una sesión que no dice cómo nació tampoco", async () => {
    const t = await equipo(db);
    assert.deepEqual(await abre(t.cuenta, await otraSesion(t.cuenta, null)), {
      ok: false,
      quien: null,
    });
  });
});

describe("RF-TAL-01, RF-TAL-55: una cuenta tiene un solo Google", () => {
  /** Suma ese Google como Better Auth, y confirma. */
  async function sumar(cuenta: string, google: string): Promise<boolean | undefined> {
    await db.exec("begin; set local role coddvisor_autenticacion;");
    const r = await db.query<{ ok: boolean }>(
      "select identidad.sumar_google($1, $2, 'openid,email,profile') as ok",
      [cuenta, google],
    );
    await db.exec("commit");
    return r.rows[0]?.ok;
  }
  const losDe = async (cuenta: string) =>
    (
      await db.query<{ id: string }>(
        "select id_en_proveedor as id from control.proveedor_cuenta where cuenta_id = $1 and proveedor = 'google' and estado = 'activo'",
        [cuenta],
      )
    ).rows.map((f) => f.id);
  const nuevo = () => `sub-${crypto.randomUUID()}`;

  it("RF-TAL-55: el primero se suma, y repetirlo no suma otro", async () => {
    const cuenta = await cuentaDePrueba(db);
    const google = nuevo();
    assert.isTrue(await sumar(cuenta, google));
    assert.isTrue(await sumar(cuenta, google));
    assert.deepEqual(await losDe(cuenta), [google]);
  });

  it("RF-TAL-01: un segundo Google no entra, ni por la puerta ni escribiéndolo directo", async () => {
    const cuenta = await cuentaDePrueba(db);
    const primero = nuevo();
    assert.isTrue(await sumar(cuenta, primero));
    assert.isFalse(await sumar(cuenta, nuevo()));
    await enTransaccion(db, async () => {
      await db.exec("set local role coddvisor_autenticacion");
      assert.equal(
        await codigoDeError(
          db,
          "insert into control.proveedor_cuenta (id, cuenta_id, proveedor, id_en_proveedor) values (gen_random_uuid(), $1, 'google', $2)",
          [cuenta, nuevo()],
        ),
        "23505",
      );
    });
    assert.deepEqual(await losDe(cuenta), [primero]);
  });

  it("RF-TAL-01: el Google de otra cuenta no se suma, ni a una suspendida, olvidada o que no existe", async () => {
    const google = nuevo();
    assert.isTrue(await sumar(await cuentaDePrueba(db), google));
    const otra = await cuentaDePrueba(db);
    assert.isFalse(await sumar(otra, google));
    assert.deepEqual(await losDe(otra), []);
    await db.query("update control.cuenta set situacion = 'suspendida' where id = $1", [otra]);
    assert.isFalse(await sumar(otra, nuevo()));
    const olvidada = await cuentaDePrueba(db);
    await db.query("update control.cuenta set estado = 'eliminado' where id = $1", [olvidada]);
    assert.isFalse(await sumar(olvidada, nuevo()));
    assert.isFalse(await sumar(crypto.randomUUID(), nuevo()));
  });

  it("RF-TAL-01: la aplicación no suma un Google", async () => {
    await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      assert.equal(
        await codigoDeError(db, "select identidad.sumar_google($1, 'x', null)", [
          crypto.randomUUID(),
        ]),
        "42501",
      );
    });
  });
});

describe("RF-TAL-01: si un correo puede crear su cuenta", () => {
  const alta = (correo: string, desde: string, hasta: string | null, estado = "activo") =>
    db.query(
      `insert into control.alta_permitida (id, correo, vigente_desde, vigente_hasta, estado)
        values (nucleo.uuid_nuevo(), $1, now() + $2::interval, now() + $3::interval, $4)`,
      [correo, desde, hasta, estado],
    );
  const correoNuevo = () => `persona-${crypto.randomUUID()}@example.com`;

  it("RF-TAL-01: dice lo mismo que el disparador, con alta vigente, vencida, por empezar, retirada y sin ella", async () => {
    const casos: { correo: string; puede: boolean }[] = [];
    const caso = async (puede: boolean, ...a: [string, string | null, string?] | []) => {
      const correo = correoNuevo();
      if (a.length > 0) await alta(correo, a[0] as string, a[1] as string | null, a[2]);
      casos.push({ correo, puede });
    };
    await caso(true, "-1 minute", null);
    await caso(true, "-1 minute", "1 hour");
    await caso(false, "-2 hours", "-1 hour");
    await caso(false, "1 hour", null);
    await caso(false, "-1 minute", null, "eliminado");
    await caso(false);
    for (const { correo, puede } of casos) {
      const r = await db.query<{ si: boolean }>("select identidad.puede_nacer($1) as si", [correo]);
      assert.equal(r.rows[0]?.si, puede, correo);
      await enTransaccion(db, async () => {
        assert.equal(
          await codigoDeError(
            db,
            "insert into control.cuenta (id, nombre, correo, tiene_correo_verificado) values (gen_random_uuid(), 'P', $1, true)",
            [correo],
          ),
          puede ? null : "CV039",
        );
      });
    }
  });

  it("RF-TAL-01, RF-TAL-55: ni la aplicación ni Better Auth pueden preguntar quién está invitado", async () => {
    for (const rol of ["coddvisor_app", "coddvisor_autenticacion", "coddvisor_trabajos"]) {
      await enTransaccion(db, async () => {
        await db.exec(`set local role ${rol}`);
        assert.equal(
          await codigoDeError(db, "select identidad.puede_nacer('rosa@example.com')"),
          "42501",
          rol,
        );
      });
    }
  });
});
