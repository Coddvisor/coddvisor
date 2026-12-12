// RF-CON-01 y RNF-INT-01: lo que cuidan los libros de la contabilidad básica,
// aunque una puerta se equivoque (plan de Gastos y compras, D3). Aquí los
// asientos se guardan sin pasar por contabilidad.contabilizar, como el dueño de
// la base: la tabla misma tiene que impedir lo que no puede pasar.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, enTransaccion } from "./apoyo.ts";
import { enNegocio, type Negocio, negocioNuevo, sembrarTalento } from "./talento.ts";

let db: PGlite;
let a: Negocio;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  a = await negocioNuevo(db);
  // Una línea solo asienta una cuenta que rige en el país del negocio.
  await db.exec(`
    insert into contabilidad.cuenta (pais_codigo, codigo, vigente_desde, nombre, naturaleza, constancia) values
      ('XA', 'GASTO', '2000-01-01', 'Gastos', 'deudora', 'prueba'),
      ('XA', 'CAJA', '2000-01-01', 'Caja', 'deudora', 'prueba');`);
});
afterAll(async () => {
  await db.close();
});

interface Linea {
  readonly cuenta: string;
  readonly debe?: string;
  readonly haber?: string;
}

const CUADRA: readonly Linea[] = [
  { cuenta: "GASTO", debe: "6.00" },
  { cuenta: "CAJA", haber: "6.00" },
];

/** Guarda un asiento y sus líneas sin pasar por la puerta. Devuelve el id del asiento. */
async function asientoSuelto(
  lineas: readonly Linea[],
  {
    hecho = crypto.randomUUID(),
    tipo = "pago",
    revierte,
  }: { hecho?: string; tipo?: string; revierte?: string } = {},
): Promise<string> {
  const id = crypto.randomUUID();
  await db.query(
    `insert into contabilidad.asiento
       (tenant_id, id, tipo_de_hecho, hecho_id, fecha, moneda_codigo, moneda_decimales, revierte_a_id)
     values ($1, $2, $3, $4, date '2026-12-12', 'XAA', 2, $5)`,
    [a.negocio, id, tipo, hecho, revierte ?? null],
  );
  for (const l of lineas) {
    await db.query(
      `insert into contabilidad.linea_de_asiento (tenant_id, id, asiento_id, cuenta_codigo, debe, haber)
       values ($1, gen_random_uuid(), $2, $3, $4, $5)`,
      [a.negocio, id, l.cuenta, l.debe ?? "0", l.haber ?? "0"],
    );
  }
  return id;
}

/**
 * Corre ahora las revisiones diferidas, como al confirmar, y devuelve su código
 * o null. Después las deja diferidas otra vez, como al empezar otra transacción.
 */
async function alConfirmar(): Promise<string | null> {
  const codigo = await codigoDeError(db, "set constraints all immediate");
  await db.exec("set constraints all deferred");
  return codigo;
}

describe("RF-CON-01: el libro contable", () => {
  it("RF-CON-01: un asiento descuadrado no se confirma", () =>
    enTransaccion(db, async () => {
      await asientoSuelto(CUADRA);
      assert.isNull(await alConfirmar(), "uno que cuadra se confirma");
      await asientoSuelto([
        { cuenta: "GASTO", debe: "6.00" },
        { cuenta: "CAJA", haber: "5.99" },
      ]);
      assert.equal(await alConfirmar(), "CV150");
    }));

  it("RF-CON-01: una línea no se edita ni se borra", () =>
    enTransaccion(db, async () => {
      const id = await asientoSuelto(CUADRA);
      assert.equal(
        await codigoDeError(
          db,
          "update contabilidad.linea_de_asiento set debe = 7 where asiento_id = $1",
          [id],
        ),
        "CV002",
      );
      assert.equal(
        await codigoDeError(db, "delete from contabilidad.linea_de_asiento where asiento_id = $1", [
          id,
        ]),
        "CV002",
      );
      assert.equal(
        await codigoDeError(db, "update contabilidad.asiento set fecha = fecha + 1 where id = $1", [
          id,
        ]),
        "CV002",
      );
    }));

  it("RF-CON-01, RNF-INT-01: un hecho, un asiento", () =>
    enTransaccion(db, async () => {
      const hecho = crypto.randomUUID();
      await asientoSuelto(CUADRA, { hecho });
      await db.exec("savepoint otro");
      try {
        await asientoSuelto(CUADRA, { hecho });
        assert.fail("se guardó un segundo asiento del mismo hecho");
      } catch (e) {
        await db.exec("rollback to savepoint otro");
        assert.equal((e as { code?: string }).code, "23505");
      }
    }));

  it("RF-CON-01: un asiento se revierte una sola vez", () =>
    enTransaccion(db, async () => {
      const primero = await asientoSuelto(CUADRA);
      const inverso: readonly Linea[] = [
        { cuenta: "CAJA", debe: "6.00" },
        { cuenta: "GASTO", haber: "6.00" },
      ];
      await asientoSuelto(inverso, { tipo: "anulacion_de_pago", revierte: primero });
      await db.exec("savepoint otro");
      try {
        await asientoSuelto(inverso, { tipo: "anulacion_de_pago", revierte: primero });
        assert.fail("se guardó un segundo reverso");
      } catch (e) {
        await db.exec("rollback to savepoint otro");
        assert.equal((e as { code?: string }).code, "23505");
      }
    }));

  it("RF-CON-01: la aplicación no ejecuta contabilizar ni revertir, ni escribe los libros", async () => {
    const puertas = await db.query<{ nombre: string; app: boolean }>(
      `select p.proname as nombre, has_function_privilege('coddvisor_app', p.oid, 'execute') as app
         from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'contabilidad' and p.proname in ('contabilizar', 'revertir')
        order by 1`,
    );
    assert.deepEqual(
      puertas.rows.map((p) => p.nombre),
      ["contabilizar", "revertir"],
      "las dos puertas existen",
    );
    for (const p of puertas.rows) assert.isFalse(p.app, `la aplicación ejecuta ${p.nombre}`);
    await enNegocio(db, a, async () => {
      for (const tabla of ["asiento", "linea_de_asiento"])
        assert.equal(
          await codigoDeError(db, `insert into contabilidad.${tabla} default values`),
          "42501",
          tabla,
        );
    });
  });
});
