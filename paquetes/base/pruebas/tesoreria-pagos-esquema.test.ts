// RF-CAJ-08, RNF-PRI-01 y RNF-INT-03: lo que cuidan las tablas de los pagos,
// aunque una puerta se equivoque (plan de Gastos y compras, D2 y D7). Aquí los
// pagos se guardan sin pasar por registrar_pago, como el dueño de la base.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, enTransaccion } from "./apoyo.ts";
import { enNegocio, type Negocio, negocioNuevo, sembrarTalento } from "./talento.ts";
import { medioSuelto } from "./tesoreria.ts";

let db: PGlite;
let a: Negocio;
let b: Negocio;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  a = await negocioNuevo(db);
  b = await negocioNuevo(db);
});
afterAll(async () => {
  await db.close();
});

/** Un pago de un negocio, sin pasar por la puerta, con su categoría y su medio. Devuelve su id. */
async function pagoSuelto(g: Negocio, importe = "35.50"): Promise<string> {
  const medio = await medioSuelto(db, g.negocio, {
    nombre: `Efectivo ${crypto.randomUUID()}`,
    orden: 900 + Math.floor(Math.random() * 1000),
    destino: "caja",
  });
  const categoria = crypto.randomUUID();
  await db.query(
    `insert into tesoreria.categoria_de_pago (tenant_id, id, tipo, nombre) values ($1, $2, 'gasto', $3)`,
    [g.negocio, categoria, `Pasajes ${categoria}`],
  );
  const id = crypto.randomUUID();
  await db.query(
    `insert into tesoreria.pago
       (tenant_id, id, tipo, establecimiento_id, fecha, importe, moneda_codigo, moneda_decimales,
        categoria_id, medio_id, medio_nombre, medio_destino)
     values ($1, $2, 'gasto', $3, date '2026-12-12', $4, 'XAA', 2, $5, $6, 'Efectivo', 'caja')`,
    [g.negocio, id, g.local, importe, categoria, medio],
  );
  return id;
}

const anular = (g: Negocio, pago: string) =>
  codigoDeError(
    db,
    `insert into tesoreria.anulacion_de_pago (tenant_id, id, pago_id, fecha) values ($1, gen_random_uuid(), $2, date '2026-12-13')`,
    [g.negocio, pago],
  );

describe("RF-CAJ-08: lo que cuidan las tablas de los pagos", () => {
  // Pruebas primero (Gastos y compras, T11): fallan porque las tablas de los
  // pagos todavía no existen. Marcadas «fails» para que main siga en verde; la
  // migración de T12 las hace pasar, y entonces vitest avisa y se les quita.
  it.fails("RF-CAJ-08: un pago no se edita ni se borra", () =>
    enTransaccion(db, async () => {
      const id = await pagoSuelto(a);
      assert.equal(
        await codigoDeError(db, "update tesoreria.pago set importe = 1 where id = $1", [id]),
        "CV002",
      );
      assert.equal(
        await codigoDeError(db, "delete from tesoreria.pago where id = $1", [id]),
        "CV002",
      );
    }));

  it.fails("RF-CAJ-08: una anulación por pago", () =>
    enTransaccion(db, async () => {
      const id = await pagoSuelto(a);
      assert.isNull(await anular(a, id));
      assert.equal(await anular(a, id), "23505");
    }));

  it.fails("RNF-INT-03: S/ 35.555 se rechaza", () =>
    enTransaccion(db, async () => {
      await db.exec("savepoint antes");
      try {
        await pagoSuelto(a, "35.555");
        assert.fail("se guardó un importe con más decimales que la moneda");
      } catch (e) {
        await db.exec("rollback to savepoint antes");
        assert.equal((e as { code?: string }).code, "23514");
      }
    }));

  it.fails("RNF-PRI-01: ningún libro de tesorería ni de contabilidad tiene una columna [personal]", async () => {
    const libros = await db.query<{ tabla: string; personales: number }>(
      `select t.esquema || '.' || t.tabla as tabla,
              (select count(*) from pg_attribute a
                where a.attrelid = (t.esquema || '.' || t.tabla)::regclass and a.attnum > 0 and not a.attisdropped
                  and col_description(a.attrelid, a.attnum) ~ '^\\[(personal|sensible)\\]')::int as personales
         from nucleo.tabla_registrada t
        where t.clase = 'libro' and t.esquema in ('tesoreria', 'contabilidad') order by 1`,
    );
    const nombres = libros.rows.map((l) => l.tabla);
    assert.includeMembers(nombres, ["tesoreria.pago", "tesoreria.anulacion_de_pago"]);
    assert.deepEqual(
      libros.rows.filter((l) => l.personales > 0).map((l) => l.tabla),
      [],
    );
  });

  it.fails("RF-NEG-05: otro negocio no ve los pagos", async () => {
    const deB = await enTransaccion(db, async () => {
      const id = await pagoSuelto(b);
      const deA = await enNegocio(db, a, () =>
        db.query("select 1 from tesoreria.pago where id = $1", [id]),
      );
      return deA.rows.length;
    });
    assert.equal(deB, 0);
  });
});
