// El catálogo de distritos y la regla que arma «Distrito, Provincia» (R20 T4,
// RF-TAL-32 y RF-TAL-02), probados con una lista chica de un país de mentira
// (XA): el núcleo no conoce países. La lista de verdad la siembra el paquete del
// país (R20 T19). Mientras un país no tiene lista, el local se abre como hoy.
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

const uno = async <T>(sql: string, params: unknown[] = []) =>
  (await db.query<T>(sql, params)).rows[0] as T;

/** La lista chica de XA: dos Miraflores en provincias distintas y uno retirado. */
async function listaChica(): Promise<void> {
  await db.exec(`
    insert into nucleo.division_territorial
      (pais_codigo, codigo, nombre, nombre_a_la_vista, otros_nombres, fuente, fecha_de_la_fuente, estado)
    values
      ('XA', 'XA-0115', 'La Victoria', 'La Victoria, Lima', '{Gamarra}', 'Lista de prueba', '2026-01-01', 'activo'),
      ('XA', 'XA-0122', 'Miraflores', 'Miraflores, Lima', '{}', 'Lista de prueba', '2026-01-01', 'activo'),
      ('XA', 'XA-0410', 'Miraflores', 'Miraflores, Arequipa', '{}', 'Lista de prueba', '2026-01-01', 'activo'),
      ('XA', 'XA-9999', 'Viejo', 'Viejo, Lima', '{}', 'Lista de prueba', '2026-01-01', 'inactivo');
  `);
}

/** Un negocio de XA (o del país que se pida) con su empresa, sin local. */
async function empresaDe(pais = "XA"): Promise<{ tenant: string; empresa: string }> {
  const tenant = crypto.randomUUID();
  const empresa = crypto.randomUUID();
  await db.query("insert into nucleo.tenant (id, nombre) values ($1, 'N')", [tenant]);
  await db.query(
    "insert into nucleo.empresa (tenant_id, id, identificador_tributario, pais_codigo) values ($1, $2, $3, $4)",
    [tenant, empresa, `ruc-${crypto.randomUUID()}`, pais],
  );
  return { tenant, empresa };
}

const LOCAL = `insert into nucleo.establecimiento
  (tenant_id, id, empresa_id, nombre, direccion, distrito, division_territorial, zona_horaria)
  values ($1, $2, $3, 'L ' || pg_catalog.gen_random_uuid(), 'Calle 1', $4, $5, 'UTC')`;

/** Abre un local y devuelve su id. */
async function local(
  e: { tenant: string; empresa: string },
  distrito: string | null,
  codigo: string | null,
): Promise<string> {
  const id = crypto.randomUUID();
  await db.query(LOCAL, [e.tenant, id, e.empresa, distrito, codigo]);
  return id;
}

const distritoDe = async (id: string) =>
  (
    await uno<{ distrito: string | null }>(
      "select distrito from nucleo.establecimiento where id = $1",
      [id],
    )
  ).distrito;

describe("RF-TAL-32: el distrito del local sale de la lista del país", () => {
  it("RF-TAL-32: con un código de la lista, el local guarda «Distrito, Provincia», aunque escriba otro nombre", async () => {
    await enTransaccion(db, async () => {
      await listaChica();
      const e = await empresaDe();
      const id = await local(e, "lo que escribió", "XA-0115");
      assert.strictEqual(await distritoDe(id), "La Victoria, Lima");
      assert.strictEqual(await distritoDe(await local(e, null, "XA-0115")), "La Victoria, Lima");
    });
  });

  it("RF-TAL-32: dos distritos con el mismo nombre quedan con su provincia", async () => {
    await enTransaccion(db, async () => {
      await listaChica();
      const e = await empresaDe();
      assert.strictEqual(await distritoDe(await local(e, null, "XA-0122")), "Miraflores, Lima");
      assert.strictEqual(await distritoDe(await local(e, null, "XA-0410")), "Miraflores, Arequipa");
    });
  });

  it("RF-TAL-32: un código que no existe en la lista se rechaza", async () => {
    await enTransaccion(db, async () => {
      await listaChica();
      const e = await empresaDe();
      assert.strictEqual(
        await codigoDeError(db, LOCAL, [e.tenant, crypto.randomUUID(), e.empresa, "X", "XA-0000"]),
        "CV192",
      );
    });
  });

  it("RF-TAL-32: un código retirado de la lista se rechaza al elegirlo", async () => {
    await enTransaccion(db, async () => {
      await listaChica();
      const e = await empresaDe();
      assert.strictEqual(
        await codigoDeError(db, LOCAL, [e.tenant, crypto.randomUUID(), e.empresa, "X", "XA-9999"]),
        "CV192",
      );
    });
  });

  it("RF-TAL-32: cambiar el código vuelve a armar el distrito; cambiar otra cosa no lo toca", async () => {
    await enTransaccion(db, async () => {
      await listaChica();
      const e = await empresaDe();
      const id = await local(e, null, "XA-0122");
      await db.query(
        "update nucleo.establecimiento set division_territorial = 'XA-0410' where id = $1",
        [id],
      );
      assert.strictEqual(await distritoDe(id), "Miraflores, Arequipa");
      // Si la lista retira su código después, el local sigue y se puede cambiar su nombre.
      await db.query(
        "update nucleo.division_territorial set estado = 'inactivo' where pais_codigo = 'XA' and codigo = 'XA-0410'",
      );
      await db.query("update nucleo.establecimiento set nombre = 'Otro' where id = $1", [id]);
      assert.strictEqual(await distritoDe(id), "Miraflores, Arequipa");
      assert.strictEqual(
        await codigoDeError(
          db,
          "update nucleo.establecimiento set division_territorial = 'XA-0000' where id = $1",
          [id],
        ),
        "CV192",
      );
    });
  });

  it("RF-TAL-32: cambiar solo el distrito de un local con código no lo aparta de la lista", async () => {
    await enTransaccion(db, async () => {
      await listaChica();
      const e = await empresaDe();
      const id = await local(e, null, "XA-0115");
      await db.query("update nucleo.establecimiento set distrito = 'Gamarra' where id = $1", [id]);
      assert.strictEqual(await distritoDe(id), "La Victoria, Lima");
      await db.query(
        "update nucleo.establecimiento set division_territorial = 'XA-0115', distrito = 'Gamarra' where id = $1",
        [id],
      );
      assert.strictEqual(await distritoDe(id), "La Victoria, Lima");
      // Con su código ya retirado de la lista, el local lo conserva y el distrito sigue siendo el suyo.
      await db.query(
        "update nucleo.division_territorial set estado = 'inactivo' where pais_codigo = 'XA' and codigo = 'XA-0115'",
      );
      await db.query("update nucleo.establecimiento set distrito = 'Gamarra' where id = $1", [id]);
      assert.strictEqual(await distritoDe(id), "La Victoria, Lima");
    });
  });

  it("RF-TAL-32: si quien escribe el local no ve su empresa, el disparador lo detiene en vez de tomarlo por un país sin lista", async () => {
    await enTransaccion(db, async () => {
      await listaChica();
      const e = await empresaDe();
      // Una empresa que quien escribe no ve (aquí, una que no existe): sin «strict», el país saldría
      // vacío, el código inventado pasaría sin revisar y el error sería otro, más tarde.
      assert.strictEqual(
        await codigoDeError(db, LOCAL, [
          e.tenant,
          crypto.randomUUID(),
          crypto.randomUUID(),
          "X",
          "XA-0000",
        ]),
        "P0002",
      );
    });
  });

  it("RF-TAL-02: un país sin lista abre el local como hoy, con el distrito escrito y su código", async () => {
    await enTransaccion(db, async () => {
      await listaChica();
      const e = await empresaDe("XB");
      const id = await local(e, "San Juan de Lurigancho", "XB-01");
      assert.strictEqual(await distritoDe(id), "San Juan de Lurigancho");
      assert.strictEqual(await distritoDe(await local(e, "Breña", null)), "Breña");
    });
  });

  it("RF-TAL-02: con lista, el distrito escrito sin código se acepta mientras Talento esté cerrado (T20 lo cierra)", async () => {
    await enTransaccion(db, async () => {
      await listaChica();
      const e = await empresaDe();
      assert.strictEqual(await distritoDe(await local(e, "Gamarra", null)), "Gamarra");
    });
  });

  it("RF-TAL-02: al registrar el negocio por la puerta, el distrito sale de la lista", async () => {
    const cuenta = await cuentaDePrueba(db);
    await enTransaccion(db, async () => {
      await listaChica();
      await comoRol(db, "coddvisor_app");
      await db.query("select portero.abrir_persona($1, $2)", [LLAVE, cuenta]);
      await db.query(
        "select identidad.abrir_negocio($1, 'N', 'ruc-' || gen_random_uuid(), 'XA', 'Local', 'Calle 42', 'escrito', 'XA-0410', 'UTC')",
        [crypto.randomUUID()],
      );
      const { distrito } = await uno<{ distrito: string }>(
        "select distrito from nucleo.establecimiento",
      );
      assert.strictEqual(distrito, "Miraflores, Arequipa");
    });
  });
});

describe("RF-TAL-32: el catálogo de distritos", () => {
  it("RF-TAL-32: dos distritos activos de un país no se muestran igual", async () => {
    await enTransaccion(db, async () => {
      await listaChica();
      assert.strictEqual(
        await codigoDeError(
          db,
          `insert into nucleo.division_territorial
             (pais_codigo, codigo, nombre, nombre_a_la_vista, fuente, fecha_de_la_fuente)
           values ('XA', 'XA-0500', 'Miraflores', 'Miraflores, Lima', 'Lista de prueba', '2026-01-01')`,
        ),
        "23505",
      );
    });
  });

  it("RF-TAL-32: no se borra, y la aplicación solo la lee", async () => {
    await enTransaccion(db, async () => {
      await listaChica();
      assert.isNotNull(
        await codigoDeError(
          db,
          "delete from nucleo.division_territorial where pais_codigo = 'XA' and codigo = 'XA-0115'",
        ),
      );
      await comoRol(db, "coddvisor_app");
      const { n } = await uno<{ n: number }>(
        "select count(*)::int as n from nucleo.division_territorial where pais_codigo = 'XA'",
      );
      assert.strictEqual(n, 4);
      assert.strictEqual(
        await codigoDeError(
          db,
          "update nucleo.division_territorial set nombre = 'X' where pais_codigo = 'XA'",
        ),
        "42501",
      );
    });
  });
});
