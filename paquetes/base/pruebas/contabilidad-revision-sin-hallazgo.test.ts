// Lo que la revisión de base de 20261228090000_contabilidad_basica.sql intentó
// romper y no pudo (RF-CON-01, RNF-DIS-02): quedan como pruebas para que siga
// así. Las cuentas y reglas son del país de prueba XA.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError } from "./apoyo.ts";
import { enNegocio, type Negocio, negocioNuevo, sembrarTalento } from "./talento.ts";

let db: PGlite;
let a: Negocio;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  a = await negocioNuevo(db);
  await db.exec(`
    insert into contabilidad.cuenta (pais_codigo, codigo, vigente_desde, nombre, naturaleza, constancia) values
      ('XA', 'GASTO', '2000-01-01', 'Gastos', 'deudora', 'prueba'),
      ('XA', 'CAJA', '2000-01-01', 'Caja', 'deudora', 'prueba'),
      ('XA', 'VIEJA', '2000-01-01', 'Cuenta que se retira', 'deudora', 'prueba');
    -- La cuenta GASTO deja de regir desde 2028: una fila inactiva con su fecha.
    insert into contabilidad.cuenta (pais_codigo, codigo, vigente_desde, nombre, naturaleza, constancia, estado) values
      ('XA', 'GASTO', '2028-01-01', 'Gastos', 'deudora', 'prueba', 'inactivo'),
      ('XA', 'VIEJA', '2028-01-01', 'Cuenta que se retira', 'deudora', 'prueba', 'inactivo');
    insert into contabilidad.cuenta_por_clave (pais_codigo, clave, vigente_desde, cuenta_codigo) values
      ('XA', 'concepto.gasto', '2000-01-01', 'GASTO'),
      ('XA', 'destino.caja', '2000-01-01', 'CAJA');
    insert into contabilidad.regla_de_asiento (pais_codigo, tipo_de_hecho, vigente_desde, orden, lado, parte) values
      ('XA', 'pago', '2000-01-01', 1, 'debe', 'concepto'),
      ('XA', 'pago', '2000-01-01', 2, 'haber', 'destino');

    create function tesoreria.revisor_contabilizar(p_hecho uuid, p_fecha date, p_moneda text, p_importe text)
      returns uuid language sql security definer set search_path = pg_catalog, pg_temp as $$
        select contabilidad.contabilizar('pago', p_hecho, p_fecha, p_moneda, p_importe::nucleo.importe,
          '{"concepto": "gasto", "destino": "caja"}'::jsonb, null)
      $$;
    create function tesoreria.revisor_revertir(p_asiento uuid, p_hecho uuid, p_fecha date)
      returns uuid language sql security definer set search_path = pg_catalog, pg_temp as $$
        select contabilidad.revertir(p_asiento, 'anulacion_de_pago', p_hecho, p_fecha)
      $$;
    select nucleo.preparar_puerta('tesoreria.revisor_contabilizar(uuid, date, text, text)');
    select nucleo.preparar_puerta('tesoreria.revisor_revertir(uuid, uuid, date)');
    grant execute on function tesoreria.revisor_contabilizar(uuid, date, text, text),
      tesoreria.revisor_revertir(uuid, uuid, date) to coddvisor_app;
  `);
});
afterAll(async () => {
  await db.close();
});

const contabilizar = (hecho: string, fecha: string, importe = "6.00", moneda = "XAA") =>
  "select tesoreria.revisor_contabilizar('" +
  hecho +
  "', '" +
  fecha +
  "', '" +
  moneda +
  "', '" +
  importe +
  "') as id";

describe("Revisión de la contabilidad básica: lo que está bien", () => {
  it("un importe con más decimales que la moneda no deja nada (23514)", async () => {
    const hecho = crypto.randomUUID();
    const codigo = await enNegocio(db, a, () =>
      codigoDeError(db, contabilizar(hecho, "2026-12-12", "6.005")),
    );
    assert.equal(codigo, "23514");
  });

  it("otro negocio no ve los asientos de A ni puede revertirlos", async () => {
    const b = await negocioNuevo(db);
    const deA = await enNegocio(
      db,
      a,
      async () =>
        (await db.query<{ id: string }>(contabilizar(crypto.randomUUID(), "2026-12-12"))).rows[0]
          ?.id,
    );
    const visto = await enNegocio(
      db,
      b,
      async () =>
        (await db.query("select 1 from contabilidad.linea_de_asiento where asiento_id = $1", [deA]))
          .rows.length,
    );
    assert.equal(visto, 0);
    const codigo = await enNegocio(db, b, () =>
      codigoDeError(db, "select tesoreria.revisor_revertir($1, $2, '2026-12-13')", [
        deA,
        crypto.randomUUID(),
      ]),
    );
    assert.equal(codigo, "CV153");
  });

  it("la aplicación no ejecuta las puertas de contabilidad", async () => {
    const codigo = await enNegocio(db, a, () =>
      codigoDeError(
        db,
        "select contabilidad.contabilizar('pago', gen_random_uuid(), current_date, 'XAA', '6.00', '{}'::jsonb, null)",
      ),
    );
    assert.equal(codigo, "42501");
  });

  it("una regla parcial (solo el debe) no se confirma (CV150)", async () => {
    await db.exec(`insert into contabilidad.regla_de_asiento (pais_codigo, tipo_de_hecho, vigente_desde, orden, lado, parte)
                   values ('XA', 'pago', '2027-06-01', 1, 'debe', 'concepto')`);
    let codigo: string | null = null;
    try {
      await enNegocio(db, a, () => db.query(contabilizar(crypto.randomUUID(), "2027-06-02")));
    } catch (e) {
      codigo = (e as { code?: string }).code ?? null;
    }
    assert.equal(codigo, "CV150");
  });
});
