// Lo que encontró la revisión de base de 20261228090000_contabilidad_basica.sql
// (RF-CON-01, RNF-DIS-02): cada prueba fallaba antes de su corrección. Las
// cuentas y reglas son del país de prueba XA.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol } from "./apoyo.ts";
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

describe("RF-CON-01: lo que encontró la revisión de base", () => {
  // La clase libro deja anotar al rol de los libros (02, «Las siete clases»):
  // lo que no puede es asentar una cuenta que no rige en el país del negocio.
  it("H1 (RF-CON-01): el rol de los libros no asienta una cuenta inventada", async () => {
    const codigo = await enNegocio(db, a, async () => {
      await comoRol(db, "coddvisor_libros");
      const id = crypto.randomUUID();
      return codigoDeError(
        db,
        `with s as (
           insert into contabilidad.asiento (tenant_id, id, tipo_de_hecho, hecho_id, fecha, moneda_codigo, moneda_decimales)
           values ($1, $2, 'pago', gen_random_uuid(), date '2026-12-12', 'XAA', 2) returning id)
         insert into contabilidad.linea_de_asiento (tenant_id, id, asiento_id, cuenta_codigo, debe, haber)
         select $1, gen_random_uuid(), s.id, x.c, x.d::nucleo.importe, x.h::nucleo.importe
           from s, (values ('INVENTADA', '999.00', '0'), ('OTRA_INVENTADA', '0', '999.00')) x(c, d, h)`,
        [a.negocio, id],
      );
    });
    assert.equal(codigo, "CV152", "una cuenta que no rige no entra al libro");
  });

  it("H2 (RF-CON-01, vigencias): una cuenta dada de baja con fecha no recibe asientos después", async () => {
    const codigo = await enNegocio(db, a, () =>
      codigoDeError(db, contabilizar(crypto.randomUUID(), "2028-02-01")),
    );
    assert.equal(codigo, "CV152", "la clave apunta a una cuenta que ya no rige");
  });

  it("H2b (RF-CON-01, vigencias): una clave no puede empezar a apuntar a una cuenta ya dada de baja", async () => {
    await db.exec("begin");
    try {
      await db.exec(`insert into contabilidad.cuenta_por_clave (pais_codigo, clave, vigente_desde, cuenta_codigo)
                     values ('XA', 'concepto.compra', '2029-01-01', 'VIEJA')`);
      const codigo = await codigoDeError(db, "set constraints all immediate");
      assert.equal(codigo, "23503");
    } finally {
      await db.exec("rollback");
    }
  });

  it("H3 (RNF-DIS-02): repetir un hecho con otro importe no devuelve en silencio el asiento viejo", async () => {
    const hecho = crypto.randomUUID();
    await enNegocio(db, a, () => db.query(contabilizar(hecho, "2026-12-12", "6.00")));
    const codigo = await enNegocio(db, a, () =>
      codigoDeError(db, contabilizar(hecho, "2026-12-12", "7.00")),
    );
    assert.equal(codigo, "CV154", "el mismo hecho con otro importe es un error, no una repetición");
  });

  it("H4 (errores propios): una moneda que no existe da un error propio de contabilidad, no un 23502", async () => {
    const codigo = await enNegocio(db, a, () =>
      codigoDeError(db, contabilizar(crypto.randomUUID(), "2026-12-12", "6.00", "ZZZ")),
    );
    assert.equal(codigo, "CV155");
  });

  it("H5 (RF-CON-01): un reverso no lleva una fecha anterior a la de su asiento", async () => {
    const original = await enNegocio(
      db,
      a,
      async () =>
        (await db.query<{ id: string }>(contabilizar(crypto.randomUUID(), "2026-12-12"))).rows[0]
          ?.id,
    );
    const codigo = await enNegocio(db, a, () =>
      codigoDeError(db, "select tesoreria.revisor_revertir($1, $2, '2020-01-01')", [
        original,
        crypto.randomUUID(),
      ]),
    );
    assert.equal(codigo, "CV156", "el reverso queda antes que el asiento que revierte");
  });
});
