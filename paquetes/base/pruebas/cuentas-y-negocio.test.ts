// Las cuentas, el negocio y el portero (ola 5, rebanada R1): lo que la base
// impide por sí sola, sin confiar en el servidor.
import { createHash } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, cuentaDePrueba, enTransaccion } from "./apoyo.ts";

const LLAVE = `llave-de-prueba-${crypto.randomUUID()}`;
const resumen = (texto: string) => createHash("sha256").update(texto).digest("hex");

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await db.query("select portero.poner_llave($1)", [resumen(LLAVE)]);
});
afterAll(async () => {
  await db.close();
});

/** Una cuenta nueva, como la deja Better Auth al entrar. */
const cuentaNueva = (): Promise<string> => cuentaDePrueba(db);

const uno = async <T>(sql: string, params: unknown[] = []) =>
  (await db.query<T>(sql, params)).rows[0] as T;

describe("RNF-INT-02: una cuenta, una sesión o una verificación no se borran", () => {
  it("RNF-INT-02: una cuenta, una sesión o una verificación no se borran: delete falla y eliminar cambia su estado", async () => {
    await enTransaccion(db, async () => {
      const cuenta = await cuentaNueva();
      await db.query(
        "insert into control.sesion (id, cuenta_id, token_resumido, vence_en) values ($1, $2, $3, now() + interval '1 day')",
        [crypto.randomUUID(), cuenta, resumen("token")],
      );
      await db.query(
        "insert into control.verificacion (id, identificador, valor, vence_en) values ($1, 'estado-resumido', 'valor', now() + interval '10 minutes')",
        [crypto.randomUUID()],
      );
      await db.query(
        "insert into control.proveedor_cuenta (id, cuenta_id, proveedor, id_en_proveedor) values ($1, $2, 'google', $3)",
        [crypto.randomUUID(), cuenta, `sub-${cuenta}`],
      );
      await db.query(
        "insert into control.alta_permitida (id, correo, vigente_desde) values ($1, 'alta@example.com', now())",
        [crypto.randomUUID()],
      );
      for (const tabla of [
        "cuenta",
        "proveedor_cuenta",
        "sesion",
        "verificacion",
        "alta_permitida",
      ]) {
        // Ni el dueño de la base borra ni vacía.
        assert.strictEqual(await codigoDeError(db, `delete from control.${tabla}`), "CV033", tabla);
        assert.strictEqual(
          await codigoDeError(db, `truncate control.${tabla} cascade`),
          "CV033",
          tabla,
        );
      }
      // Eliminar es cambiar el estado.
      for (const tabla of ["sesion", "verificacion", "cuenta"]) {
        await db.query(`update control.${tabla} set estado = 'eliminado'`);
        const fila = await uno<{ estado: string }>(`select distinct estado from control.${tabla}`);
        assert.strictEqual(fila.estado, "eliminado", tabla);
      }
      // El rol con que corre Better Auth no tiene delete.
      await db.exec("set local role coddvisor_autenticacion");
      for (const tabla of ["cuenta", "proveedor_cuenta", "sesion", "verificacion"]) {
        assert.strictEqual(await codigoDeError(db, `delete from control.${tabla}`), "42501", tabla);
      }
    });
  });

  it("RNF-INT-02: el negocio, su empresa y su local tampoco se borran", async () => {
    await enTransaccion(db, async () => {
      const [tenant, empresa] = [crypto.randomUUID(), crypto.randomUUID()];
      await db.query("insert into nucleo.tenant (id, nombre) values ($1, 'N')", [tenant]);
      await db.query(
        "insert into nucleo.empresa (tenant_id, id, identificador_tributario, pais_codigo) values ($1, $2, '1', 'XA')",
        [tenant, empresa],
      );
      await db.query(
        "insert into nucleo.establecimiento (tenant_id, id, empresa_id, nombre, direccion, division_territorial, zona_horaria) values ($1, $2, $3, 'L', 'D', 'XA-01', 'UTC')",
        [tenant, crypto.randomUUID(), empresa],
      );
      for (const tabla of ["nucleo.tenant", "nucleo.empresa", "nucleo.establecimiento"]) {
        assert.strictEqual(await codigoDeError(db, `delete from ${tabla}`), "CV033", tabla);
      }
    });
  });
});

describe("RF-NEG-04: varios dueños y un solo principal", () => {
  /** Un negocio a mano, como superusuario: lo que el portero haría por la puerta. */
  async function negocioSinDuenos(): Promise<string> {
    const tenant = crypto.randomUUID();
    await db.query("insert into nucleo.tenant (id, nombre) values ($1, 'Negocio de prueba')", [
      tenant,
    ]);
    return tenant;
  }
  /** Una membresía con su asignación del rol dueno en todo el negocio: el dueño principal es las dos. */
  async function membresia(tenant: string, cuenta: string, principal: boolean): Promise<void> {
    const id = crypto.randomUUID();
    await db.query(
      "insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal) values ($1, $2, $3, $4)",
      [tenant, id, cuenta, principal],
    );
    await db.query(
      "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo) values ($1, $2, $3, 'dueno')",
      [tenant, crypto.randomUUID(), id],
    );
  }

  it("RF-NEG-04: la base impide un negocio con cero o con dos dueños principales", async () => {
    // Cero: un negocio sin dueño principal no llega al final de su transacción.
    await enTransaccion(db, async () => {
      await negocioSinDuenos();
      assert.strictEqual(await codigoDeError(db, "set constraints all immediate"), "CV034");
    });
    // Dos: el segundo principal no entra.
    await enTransaccion(db, async () => {
      const tenant = await negocioSinDuenos();
      await membresia(tenant, await cuentaNueva(), true);
      assert.strictEqual(
        await codigoDeError(
          db,
          "insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal) values ($1, $2, $3, true)",
          [tenant, crypto.randomUUID(), await cuentaNueva()],
        ),
        "23505",
      );
    });
    // Uno, con otros dueños que no son el principal: pasa.
    await enTransaccion(db, async () => {
      const tenant = await negocioSinDuenos();
      await membresia(tenant, await cuentaNueva(), true);
      await membresia(tenant, await cuentaNueva(), false);
      assert.strictEqual(await codigoDeError(db, "set constraints all immediate"), null);
      await db.exec("set constraints all deferred");
      // Quitarle el principal sin ceder: vuelve a cero.
      await db.query("update identidad.membresia set es_principal = false where tenant_id = $1", [
        tenant,
      ]);
      assert.strictEqual(await codigoDeError(db, "set constraints all immediate"), "CV034");
    });
    // Suspender o dar de baja al principal también lo deja en cero.
    await enTransaccion(db, async () => {
      const tenant = await negocioSinDuenos();
      await membresia(tenant, await cuentaNueva(), true);
      assert.strictEqual(await codigoDeError(db, "set constraints all immediate"), null);
      await db.exec("set constraints all deferred");
      await db.query(
        "update identidad.membresia set situacion = 'suspendida' where tenant_id = $1",
        [tenant],
      );
      assert.strictEqual(await codigoDeError(db, "set constraints all immediate"), "CV034");
    });
  });
});

describe("RF-TAL-02: abrir el negocio", () => {
  const datos = {
    nombre: "Bodega de Prueba",
    identificador: "20123456789",
    pais: "XA",
    local: "Local principal",
    direccion: "Calle de Prueba 123",
    distrito: "Distrito de Prueba" as string | null,
    division: "XA-01" as string | null,
    zona: "UTC",
  };
  // Cada apertura, su propio identificador: un RUC, un negocio (R10, T18).
  const abrir = (op: string, d = { ...datos, identificador: `ruc-${crypto.randomUUID()}` }) =>
    db.query<{ negocio: string }>(
      "select identidad.abrir_negocio($1, $2, $3, $4, $5, $6, $7, $8, $9) as negocio",
      [op, d.nombre, d.identificador, d.pais, d.local, d.direccion, d.distrito, d.division, d.zona],
    );
  /** Corre fn como la aplicación, con la persona abierta por el portero, y confirma. */
  async function comoPersona<T>(cuenta: string, fn: () => Promise<T>): Promise<T> {
    await db.exec("begin");
    try {
      await comoRol(db, "coddvisor_app");
      const r = await uno<{ ok: boolean }>("select portero.abrir_persona($1, $2) as ok", [
        LLAVE,
        cuenta,
      ]);
      assert.strictEqual(r.ok, true);
      const resultado = await fn();
      await db.exec("commit");
      return resultado;
    } catch (e) {
      await db.exec("rollback");
      throw e;
    }
  }
  const contar = async (sql: string, params: unknown[]) =>
    Number((await uno<{ n: string }>(`select count(*) as n ${sql}`, params)).n);

  it("RF-TAL-02: abrir mi negocio crea la empresa, el local y el dueño principal; el mismo op_id no abre dos", async () => {
    const cuenta = await cuentaNueva();
    const op = crypto.randomUUID();
    const primero = await comoPersona(cuenta, async () => (await abrir(op)).rows[0]?.negocio);
    assert.ok(primero);
    // Lo que nació, y nada más (mirado como dueño de la base).
    assert.strictEqual(await contar("from nucleo.tenant where id = $1", [primero]), 1);
    assert.strictEqual(await contar("from nucleo.empresa where tenant_id = $1", [primero]), 1);
    assert.strictEqual(
      await contar("from nucleo.establecimiento where tenant_id = $1", [primero]),
      1,
    );
    assert.strictEqual(
      await contar(
        "from identidad.membresia where tenant_id = $1 and cuenta_id = $2 and es_principal and situacion = 'activa'",
        [primero, cuenta],
      ),
      1,
    );
    assert.strictEqual(
      await contar(
        "from identidad.asignacion a join identidad.membresia m on m.tenant_id = a.tenant_id and m.id = a.membresia_id where a.tenant_id = $1 and a.rol_codigo = 'dueno' and a.establecimiento_id is null",
        [primero],
      ),
      1,
    );
    // Los sellos dicen quién lo abrió.
    const tenant = await uno<{ creado_por: string }>(
      "select creado_por from nucleo.tenant where id = $1",
      [primero],
    );
    assert.strictEqual(tenant.creado_por, cuenta);

    // El mismo op_id: el mismo negocio, y ninguno más.
    const segundo = await comoPersona(cuenta, async () => (await abrir(op)).rows[0]?.negocio);
    assert.strictEqual(segundo, primero);
    assert.strictEqual(await contar("from identidad.membresia where cuenta_id = $1", [cuenta]), 1);
    // Otro op_id sí abre otro negocio.
    const otro = await comoPersona(
      cuenta,
      async () => (await abrir(crypto.randomUUID())).rows[0]?.negocio,
    );
    assert.notStrictEqual(otro, primero);
  });

  it("RF-TAL-02: si falla un paso del alta, no queda ni la empresa, ni el local, ni la membresía", async () => {
    const cuenta = await cuentaNueva();
    // Un país mal escrito hace fallar la empresa, después de crear el negocio.
    let fallo: unknown;
    try {
      await comoPersona(cuenta, () => abrir(crypto.randomUUID(), { ...datos, pais: "no" }));
    } catch (e) {
      fallo = e;
    }
    assert.ok(fallo);
    assert.strictEqual(await contar("from identidad.membresia where cuenta_id = $1", [cuenta]), 0);
    assert.strictEqual(await contar("from nucleo.tenant where creado_por = $1", [cuenta]), 0);
    assert.strictEqual(await contar("from nucleo.empresa where creado_por = $1", [cuenta]), 0);
  });

  it("RF-TAL-02: el local se abre con el nombre de su distrito; el código queda para después", async () => {
    const cuenta = await cuentaNueva();
    const negocio = await comoPersona(
      cuenta,
      async () =>
        (
          await abrir(crypto.randomUUID(), {
            ...datos,
            distrito: "San Juan de Lurigancho",
            division: null,
          })
        ).rows[0]?.negocio,
    );
    const local = await uno<{ distrito: string; division_territorial: string | null }>(
      "select distrito, division_territorial from nucleo.establecimiento where tenant_id = $1",
      [negocio],
    );
    assert.deepStrictEqual(local, {
      distrito: "San Juan de Lurigancho",
      division_territorial: null,
    });
  });

  it("RF-TAL-02: un local sin distrito ni código no se abre", async () => {
    const cuenta = await cuentaNueva();
    for (const distrito of [null, "  "]) {
      let fallo: unknown;
      try {
        await comoPersona(cuenta, () =>
          abrir(crypto.randomUUID(), {
            ...datos,
            identificador: `ruc-${crypto.randomUUID()}`,
            distrito,
            division: null,
          }),
        );
      } catch (e) {
        fallo = e;
      }
      assert.strictEqual((fallo as { code?: string } | undefined)?.code, "23514", String(distrito));
    }
  });

  it("RF-TAL-02 (BD-14): la puerta vieja, la del código, ya no existe", async () => {
    await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      assert.strictEqual(
        await codigoDeError(
          db,
          "select identidad.abrir_negocio($1, 'x', 'ruc-' || gen_random_uuid(), 'XA', 'x', 'x', 'XA-01', 'UTC')",
          [crypto.randomUUID()],
        ),
        "42883",
      );
    });
  });

  it("RF-TAL-02: sin la persona abierta por el portero, nadie abre un negocio", async () => {
    await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      assert.strictEqual(
        await codigoDeError(
          db,
          "select identidad.abrir_negocio($1, 'x', 'ruc-' || gen_random_uuid(), 'XA', 'x', 'x', 'Distrito', 'XA-01', 'UTC')",
          [crypto.randomUUID()],
        ),
        "CV036",
      );
    });
  });
});

describe("HAB-05 (BD-04): el negocio activo lo abre solo el portero", () => {
  it("con la llave equivocada el portero no abre nada", async () => {
    const cuenta = await cuentaNueva();
    await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      assert.strictEqual(
        await codigoDeError(db, "select portero.abrir_persona($1, $2)", ["otra-llave", cuenta]),
        "CV035",
      );
    });
  });

  it("un contexto escrito a mano con set_config no abre ningún negocio", async () => {
    const cuenta = await cuentaNueva();
    await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      const r = await uno<{ ok: boolean }>("select portero.abrir_persona($1, $2) as ok", [
        LLAVE,
        cuenta,
      ]);
      assert.strictEqual(r.ok, true);
      const abierto = await uno<{ cuenta: string | null; c: string }>(
        "select nucleo.cuenta_actual() as cuenta, current_setting('coddvisor.contexto') as c",
      );
      assert.strictEqual(abierto.cuenta, cuenta);
      // Copiar el contexto cambiando el negocio, o escribirlo de cero, no sirve.
      const [, , ...resto] = abierto.c.split("|");
      const falso = [crypto.randomUUID(), cuenta, ...resto].join("|");
      await db.query("select set_config('coddvisor.contexto', $1, true)", [falso]);
      const forzado = await uno<{ t: string | null; c: string | null }>(
        "select nucleo.tenant_actual() as t, nucleo.cuenta_actual() as c",
      );
      assert.deepStrictEqual(forzado, { t: null, c: null });
    });
  });

  it("un contexto copiado de otra transacción no sirve", async () => {
    const cuenta = await cuentaNueva();
    let copia = "";
    await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      await db.query("select portero.abrir_persona($1, $2)", [LLAVE, cuenta]);
      copia = (await uno<{ c: string }>("select current_setting('coddvisor.contexto') as c")).c;
    });
    await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      await db.query("select set_config('coddvisor.contexto', $1, true)", [copia]);
      const r = await uno<{ c: string | null }>("select nucleo.cuenta_actual() as c");
      assert.strictEqual(r.c, null);
    });
  });

  it("el portero no abre un negocio a quien no es su integrante", async () => {
    const duena = await cuentaNueva();
    const ajena = await cuentaNueva();
    await db.exec("begin");
    await comoRol(db, "coddvisor_app");
    await db.query("select portero.abrir_persona($1, $2)", [LLAVE, duena]);
    const negocio = (
      await uno<{ n: string }>(
        "select identidad.abrir_negocio($1, 'N', 'ruc-' || gen_random_uuid(), 'XA', 'L', 'D', 'Distrito', 'XA-01', 'UTC') as n",
        [crypto.randomUUID()],
      )
    ).n;
    await db.exec("commit");
    await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      const r = await uno<{ ok: boolean; t: string | null }>(
        "select portero.abrir_negocio($1, $2, $3) as ok, nucleo.tenant_actual() as t",
        [LLAVE, ajena, negocio],
      );
      assert.deepStrictEqual(r, { ok: false, t: null });
      assert.strictEqual(
        Number((await uno<{ n: string }>("select count(*) as n from nucleo.empresa")).n),
        0,
      );
    });
    await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      const r = await uno<{ ok: boolean }>("select portero.abrir_negocio($1, $2, $3) as ok", [
        LLAVE,
        duena,
        negocio,
      ]);
      assert.strictEqual(r.ok, true);
      const t = await uno<{ t: string }>("select nucleo.tenant_actual() as t");
      assert.strictEqual(t.t, negocio);
      assert.strictEqual(
        Number((await uno<{ n: string }>("select count(*) as n from nucleo.empresa")).n),
        1,
      );
    });
  });
});
