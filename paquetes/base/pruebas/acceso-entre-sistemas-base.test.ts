// Acceso entre sistemas, T2 y T3 (RF-NEG-12, RF-TAL-06, RF-TAL-25): la base
// que sostiene el pedido de acceso del equipo de Coddvisor entre sistemas. Un
// catálogo de sistemas, el sistema y si se ofrece por pedido en cada rol, la
// parte «accesos» de quien administra, el origen de cada fila del equipo (piso
// o pedido) y un solo rol vigente por persona y por sistema. El piso (la
// fundadora y un administrador del repositorio) no lo cambia ninguna persona
// con una cuenta abierta. Corre con PGlite.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { pedidoDePrueba } from "./acceso.ts";
import {
  baseMigrada,
  codigoDeError,
  comoSuperusuario,
  cuentaDePrueba,
  enTransaccion,
} from "./apoyo.ts";
import { enEquipo, equipo, sembrarTalento } from "./talento.ts";

describe("RF-NEG-12: el sistema de cada rol y de cada persona del equipo", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await baseMigrada();
    await sembrarTalento(db);
  });
  afterAll(async () => {
    await db.close();
  });

  it("RF-NEG-12: hay un catálogo de sistemas con Talento y el sistema, y la aplicación no lo lee", async () => {
    const r = await db.query<{ codigo: string }>(
      "select codigo from control.sistema_del_equipo order by codigo",
    );
    assert.deepEqual(
      r.rows.map((f) => f.codigo),
      ["sistema", "talento"],
    );
    for (const rol of ["coddvisor_app", "coddvisor_libros"]) {
      const p = await db.query<{ p: boolean }>(
        "select has_table_privilege($1, 'control.sistema_del_equipo', 'select') as p",
        [rol],
      );
      assert.isFalse(p.rows[0]?.p, `${rol} lee el catálogo de sistemas`);
    }
  });

  it("RF-NEG-12 y RF-TAL-25: solo cifras y revisor se ofrecen por pedido; administrador no", async () => {
    const r = await db.query<{ codigo: string; sistema: string; es_ofrecible_por_pedido: boolean }>(
      "select codigo, sistema, es_ofrecible_por_pedido from control.rol_del_equipo order by codigo",
    );
    assert.deepEqual(r.rows, [
      { codigo: "administrador", sistema: "talento", es_ofrecible_por_pedido: false },
      { codigo: "revisor", sistema: "talento", es_ofrecible_por_pedido: true },
      { codigo: "solo_cifras", sistema: "talento", es_ofrecible_por_pedido: true },
    ]);
  });

  it("RF-NEG-12 y RF-TAL-25: la parte «accesos» la tiene solo quien administra", async () => {
    const r = await db.query<{ rol_codigo: string }>(
      "select rol_codigo from control.parte_del_rol_del_equipo where parte = 'accesos' and estado = 'activo' order by rol_codigo",
    );
    assert.deepEqual(
      r.rows.map((f) => f.rol_codigo),
      ["administrador"],
    );
  });

  it("RF-NEG-12: las filas del equipo de hoy valen: son del piso y de Talento", async () => {
    const t = await equipo(db, "revisor");
    const r = await db.query<{ sistema: string; origen: string; pedido_id: string | null }>(
      "select sistema, origen, pedido_id from control.equipo_coddvisor where cuenta_id = $1",
      [t.cuenta],
    );
    assert.deepEqual(r.rows, [{ sistema: "talento", origen: "piso", pedido_id: null }]);
  });

  it("RF-NEG-12: el origen de una fila del equipo es piso o pedido, y nada más (23514)", async () => {
    await enTransaccion(db, async () => {
      const cuenta = await cuentaDePrueba(db);
      const codigo = await codigoDeError(
        db,
        "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, origen, sistema) values (gen_random_uuid(), $1, 'solo_cifras', now() - interval '1 hour', 'otro', 'talento')",
        [cuenta],
      );
      assert.equal(codigo, "23514");
    });
  });

  /** Un rol de ensayo del otro sistema, con su parte, dentro de la transacción en curso. */
  async function rolDeEnsayo(): Promise<void> {
    await db.exec(`
      insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, sistema)
        values ('de_ensayo', 'identidad.roles_del_equipo.revisor', 9, timestamptz '2026-12-01 00:00:00+00', 'sistema');
      insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde)
        values ('de_ensayo', 'cifras', timestamptz '2026-12-01 00:00:00+00');`);
  }

  it("RF-TAL-25: una persona puede tener un rol en cada sistema a la vez, pero no dos en el mismo (23P01)", async () => {
    await enTransaccion(db, async () => {
      await rolDeEnsayo();
      const cuenta = await cuentaDePrueba(db);
      await db.query(
        "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (gen_random_uuid(), $1, 'solo_cifras', now() - interval '1 hour', 'talento', 'piso')",
        [cuenta],
      );
      // Un rol en el otro sistema, a la vez: vale.
      assert.isNull(
        await codigoDeError(
          db,
          "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (gen_random_uuid(), $1, 'de_ensayo', now() - interval '1 hour', 'sistema', 'piso')",
          [cuenta],
        ),
      );
      // Otro rol en el mismo sistema, a la vez: no.
      assert.equal(
        await codigoDeError(
          db,
          "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (gen_random_uuid(), $1, 'administrador', now() - interval '1 hour', 'talento', 'piso')",
          [cuenta],
        ),
        "23P01",
      );
    });
  });

  it("RF-NEG-12: un rol de un sistema no se da en otro sistema (23514)", async () => {
    await enTransaccion(db, async () => {
      await rolDeEnsayo();
      const cuenta = await cuentaDePrueba(db);
      const codigo = await codigoDeError(
        db,
        "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (gen_random_uuid(), $1, 'de_ensayo', now() - interval '1 hour', 'talento', 'piso')",
        [cuenta],
      );
      assert.equal(codigo, "23514");
    });
  });
});

/** Corre una sentencia que debe fallar y devuelve su código y su mensaje, o null si no falló. */
async function errorDe(
  db: PGlite,
  sql: string,
  params?: unknown[],
): Promise<{ code: string | undefined; message: string } | null> {
  await db.exec("savepoint intento_con_mensaje");
  try {
    await db.query(sql, params);
    await db.exec("release savepoint intento_con_mensaje");
    return null;
  } catch (e) {
    await db.exec("rollback to savepoint intento_con_mensaje");
    const err = e as { code?: string; message?: string };
    return { code: err.code, message: err.message ?? "" };
  }
}

describe("RF-TAL-06: el piso del equipo no lo cambia nadie con una cuenta abierta", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await baseMigrada();
    await sembrarTalento(db);
  });
  afterAll(async () => {
    await db.close();
  });

  it("RF-TAL-06: con una cuenta abierta no se cambia ni se quita una fila del piso, y no se da de alta otra", async () => {
    const t = await equipo(db, "revisor");
    const otra = await cuentaDePrueba(db);
    const resultados = await enEquipo(db, t, async () => {
      await comoSuperusuario(db);
      return {
        cambia: await codigoDeError(
          db,
          "update control.equipo_coddvisor set vigente_hasta = now() + interval '1 day' where cuenta_id = $1",
          [t.cuenta],
        ),
        quita: await codigoDeError(
          db,
          "delete from control.equipo_coddvisor where cuenta_id = $1",
          [t.cuenta],
        ),
        alta: await codigoDeError(
          db,
          "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, origen, sistema) values (gen_random_uuid(), $1, 'solo_cifras', now() - interval '1 hour', 'piso', 'talento')",
          [otra],
        ),
      };
    });
    // El código exacto: 42501 solo lo da proteger_el_piso. Un delete sin el disparador daría CV033 (sin_borrar).
    assert.equal(resultados.cambia, "42501", "una cuenta abierta cambió una fila del piso");
    assert.equal(resultados.quita, "42501", "una cuenta abierta quitó una fila del piso");
    assert.equal(resultados.alta, "42501", "una cuenta abierta dio de alta una fila del piso");
  });

  it("RF-TAL-06: sin una cuenta abierta, quien migra sí cambia el piso", async () => {
    const t = await equipo(db, "revisor");
    await db.query(
      "update control.equipo_coddvisor set vigente_hasta = now() + interval '1 day' where cuenta_id = $1",
      [t.cuenta],
    );
    const r = await db.query<{ n: number }>(
      "select count(*)::int as n from control.equipo_coddvisor where cuenta_id = $1 and vigente_hasta is not null",
      [t.cuenta],
    );
    assert.equal(r.rows[0]?.n, 1);
  });

  it("RF-TAL-06: el origen de una fila no cambia nunca, ni siquiera sin una cuenta abierta", async () => {
    const t = await equipo(db, "revisor");
    await enTransaccion(db, async () => {
      // El disparador salta antes que la regla del pedido: lo dice su propio mensaje.
      const e = await errorDe(
        db,
        "update control.equipo_coddvisor set origen = 'pedido' where cuenta_id = $1",
        [t.cuenta],
      );
      assert.equal(e?.code, "23514");
      assert.match(e?.message ?? "", /no cambia/);
    });
  });
});

describe("RF-NEG-12: sin cadenas y sin contradicciones en el catálogo del equipo", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await baseMigrada();
    await sembrarTalento(db);
  });
  afterAll(async () => {
    await db.close();
  });

  /** Un acceso que da un pedido: primero el pedido, que la fila del equipo nombra. */
  const pedido = async (cuenta: string, rol: string) => {
    const p = await pedidoDePrueba(db, { cuenta, rol, situacion: "pendiente_persona" });
    return db.query(
      "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen, pedido_id) values (gen_random_uuid(), $1, $2, now() - interval '1 hour', 'talento', 'pedido', $3)",
      [cuenta, rol, p.id],
    );
  };

  it("RF-NEG-12 y RF-TAL-25: sin cadenas, un pedido da un rol que se ofrece por pedido y no administrador (23514)", async () => {
    await enTransaccion(db, async () => {
      const cuenta = await cuentaDePrueba(db);
      const p = await pedidoDePrueba(db, { cuenta, situacion: "pendiente_persona" });
      assert.equal(
        await codigoDeError(
          db,
          "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen, pedido_id) values (gen_random_uuid(), $1, 'administrador', now() - interval '1 hour', 'talento', 'pedido', $2)",
          [cuenta, p.id],
        ),
        "23514",
      );
      await pedido(await cuentaDePrueba(db), "revisor");
    });
  });

  it("RF-NEG-12: un pedido da un solo acceso: el mismo pedido no entra en dos filas", async () => {
    await enTransaccion(db, async () => {
      const cuenta = await cuentaDePrueba(db);
      const id = (await pedidoDePrueba(db, { cuenta, situacion: "pendiente_persona" })).id;
      const insertar = () =>
        codigoDeError(
          db,
          "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen, pedido_id) values (gen_random_uuid(), $1, 'revisor', now() - interval '1 hour', 'talento', 'pedido', $2)",
          [cuenta, id],
        );
      assert.isNull(await insertar());
      // Ya hay un acceso abierto de la persona en el sistema, y el pedido ya lo dio.
      assert.include(["23505", "23P01"], await insertar());
    });
  });

  it("RF-NEG-12: sin cadenas en el catálogo: quien lleva «accesos» no se ofrece por pedido, ni al revés (23514)", async () => {
    await enTransaccion(db, async () => {
      assert.equal(
        await codigoDeError(
          db,
          "update control.rol_del_equipo set es_ofrecible_por_pedido = true where codigo = 'administrador'",
        ),
        "23514",
      );
      assert.equal(
        await codigoDeError(
          db,
          "insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde) values ('revisor', 'accesos', timestamptz '2026-12-02 00:00:00+00')",
        ),
        "23514",
      );
    });
  });

  it("RF-NEG-12: un rol que alguien tiene no cambia de sistema (23514)", async () => {
    await equipo(db, "solo_cifras");
    await enTransaccion(db, async () => {
      assert.equal(
        await codigoDeError(
          db,
          "update control.rol_del_equipo set sistema = 'sistema' where codigo = 'solo_cifras'",
        ),
        "23514",
      );
    });
  });

  it("RF-NEG-12: «sistema» y «origen» no tienen valor por omisión: cada alta los dice", async () => {
    const r = await db.query<{ tabla: string; columna: string; por_omision: string | null }>(
      `select table_name as tabla, column_name as columna, column_default as por_omision
         from information_schema.columns
        where table_schema = 'control' and column_name in ('sistema', 'origen') and column_default is not null`,
    );
    assert.deepEqual(r.rows, []);
  });

  it("RF-NEG-12: las puertas leen del equipo solo las columnas que usan (BD-14): identidad el sistema, el origen y el pedido; empleo ninguna de ellas", async () => {
    const lee = async (rol: string, columna: string) =>
      (
        await db.query<{ p: boolean }>(
          "select has_column_privilege($1, 'control.equipo_coddvisor', $2, 'select') as p",
          [rol, columna],
        )
      ).rows[0]?.p;
    assert.isTrue(
      await lee("coddvisor_puertas_identidad", "cuenta_id"),
      "identidad ya no lee cuenta_id",
    );
    assert.isTrue(await lee("coddvisor_puertas_empleo", "cuenta_id"), "empleo ya no lee cuenta_id");
    // Las puertas de identidad (T7 y T8) leen el sistema, el origen y el pedido de cada acceso.
    for (const columna of ["sistema", "origen", "pedido_id"]) {
      assert.isTrue(
        await lee("coddvisor_puertas_identidad", columna),
        `identidad no lee ${columna}`,
      );
      assert.isFalse(await lee("coddvisor_puertas_empleo", columna), `empleo lee ${columna}`);
    }
  });

  it("RF-NEG-12: el comentario de la tabla del equipo no dice que solo leen la cola de Talento", async () => {
    const r = await db.query<{ c: string }>(
      "select obj_description('control.equipo_coddvisor'::regclass) as c",
    );
    assert.notMatch(r.rows[0]?.c ?? "", /leen la cola de Talento/);
  });

  // T7: el portero abre a la persona en un sistema y equipo_puede mira ese sistema. Con el portero
  // de Talento, quien solo tiene acceso en otro sistema no abre. T13 cerró el resto: revisar_equipo
  // exige Talento (cola-solo-con-talento.test.ts).
  it("RF-TAL-06: un rol de otro sistema con la parte «cola» no abre la cola de Talento", async () => {
    await db.exec(`
      insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, sistema)
        values ('de_ensayo_cola', 'identidad.roles_del_equipo.revisor', 9, timestamptz '2026-12-01 00:00:00+00', 'sistema');
      insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde)
        values ('de_ensayo_cola', 'cola', timestamptz '2026-12-01 00:00:00+00');`);
    const t = await equipo(db, "de_ensayo_cola", true, "sistema");
    const codigo = await enEquipo(db, t, () =>
      codigoDeError(db, "select * from empleo.cola_del_equipo(10)"),
    );
    assert.equal(codigo, "CV052");
  });
});
