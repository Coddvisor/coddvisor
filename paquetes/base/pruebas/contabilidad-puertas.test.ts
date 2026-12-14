// RF-CON-01 y RNF-DIS-02: las puertas de la contabilidad básica (plan de Gastos
// y compras, D3). Solo las ejecuta el rol de puertas de tesorería: aquí se las
// llama por una puerta de prueba de tesorería, como lo hará registrar_pago. Las
// cuentas y las reglas son de un país de prueba: el programa no conoce ninguna.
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
      ('XA', 'OTRO_GASTO', '2000-01-01', 'Otros gastos', 'deudora', 'prueba'),
      ('XA', 'CAJA', '2000-01-01', 'Caja', 'deudora', 'prueba');
    insert into contabilidad.cuenta_por_clave (pais_codigo, clave, vigente_desde, cuenta_codigo) values
      ('XA', 'concepto.gasto', '2000-01-01', 'GASTO'),
      ('XA', 'destino.caja', '2000-01-01', 'CAJA');
    insert into contabilidad.regla_de_asiento (pais_codigo, tipo_de_hecho, vigente_desde, orden, lado, parte) values
      ('XA', 'pago', '2000-01-01', 1, 'debe', 'concepto'),
      ('XA', 'pago', '2000-01-01', 2, 'haber', 'destino');

    create function tesoreria.contabilizar_de_prueba(p_tipo text, p_hecho uuid, p_fecha date, p_importe text)
      returns uuid language sql security definer set search_path = pg_catalog, pg_temp as $$
        select contabilidad.contabilizar(p_tipo, p_hecho, p_fecha, 'XAA', p_importe::nucleo.importe,
          '{"concepto": "gasto", "destino": "caja"}'::jsonb, null)
      $$;
    create function tesoreria.revertir_de_prueba(p_asiento uuid, p_hecho uuid, p_fecha date)
      returns uuid language sql security definer set search_path = pg_catalog, pg_temp as $$
        select contabilidad.revertir(p_asiento, 'anulacion_de_pago', p_hecho, p_fecha)
      $$;
    select nucleo.preparar_puerta('tesoreria.contabilizar_de_prueba(text, uuid, date, text)');
    select nucleo.preparar_puerta('tesoreria.revertir_de_prueba(uuid, uuid, date)');
    grant execute on function tesoreria.contabilizar_de_prueba(text, uuid, date, text),
      tesoreria.revertir_de_prueba(uuid, uuid, date) to coddvisor_app;
  `);
});
afterAll(async () => {
  await db.close();
});

const contabilizar = async (hecho: string, fecha = "2026-12-12", tipo = "pago") =>
  (
    await db.query<{ id: string }>(
      "select tesoreria.contabilizar_de_prueba($1, $2, $3, '6.00') as id",
      [tipo, hecho, fecha],
    )
  ).rows[0]?.id as string;

/** Las líneas de un asiento, como «cuenta debe haber», en su orden. */
const lineas = async (asiento: string) =>
  (
    await db.query<{ l: string }>(
      `select cuenta_codigo || ' ' || debe::text || ' ' || haber::text as l
         from contabilidad.linea_de_asiento where asiento_id = $1 order by debe desc, cuenta_codigo`,
      [asiento],
    )
  ).rows.map((f) => f.l);

describe("RF-CON-01: contabilizar y revertir", () => {
  it("RF-CON-01: S/ 6.00 en efectivo deja dos líneas que cuadran; repetirlo deja el mismo asiento", async () => {
    const hecho = crypto.randomUUID();
    const primero = await enNegocio(db, a, () => contabilizar(hecho));
    assert.deepEqual(await lineas(primero), ["GASTO 6.00 0", "CAJA 0 6.00"]);
    const otraVez = await enNegocio(db, a, () => contabilizar(hecho));
    assert.equal(otraVez, primero, "RNF-DIS-02: el mismo hecho, el mismo asiento");
    assert.lengthOf(await lineas(primero), 2);
  });

  it("RF-CON-01: el inverso queda enlazado, con las líneas al revés, y una sola vez", async () => {
    const primero = await enNegocio(db, a, () => contabilizar(crypto.randomUUID()));
    const anulacion = crypto.randomUUID();
    const revertir = () =>
      db.query<{ id: string }>("select tesoreria.revertir_de_prueba($1, $2, '2026-12-13') as id", [
        primero,
        anulacion,
      ]);
    const inverso = (await enNegocio(db, a, revertir)).rows[0]?.id as string;
    assert.deepEqual(await lineas(inverso), ["CAJA 6.00 0", "GASTO 0 6.00"]);
    const r = await db.query<{ revierte_a_id: string; fecha: string }>(
      "select revierte_a_id, fecha::text from contabilidad.asiento where id = $1",
      [inverso],
    );
    assert.deepEqual(r.rows[0], { revierte_a_id: primero, fecha: "2026-12-13" });
    const otraVez = (await enNegocio(db, a, revertir)).rows[0]?.id;
    assert.equal(otraVez, inverso, "RNF-DIS-02: revertir dos veces deja un reverso");
  });

  it("RF-CON-01: una regla nueva con fecha no cambia lo anterior", async () => {
    const antes = await enNegocio(db, a, () => contabilizar(crypto.randomUUID(), "2026-12-12"));
    await db.exec(`insert into contabilidad.cuenta_por_clave (pais_codigo, clave, vigente_desde, cuenta_codigo)
                   values ('XA', 'concepto.gasto', '2027-01-01', 'OTRO_GASTO')`);
    const despues = await enNegocio(db, a, () => contabilizar(crypto.randomUUID(), "2027-01-02"));
    assert.deepEqual(await lineas(antes), ["GASTO 6.00 0", "CAJA 0 6.00"]);
    assert.deepEqual(await lineas(despues), ["OTRO_GASTO 6.00 0", "CAJA 0 6.00"]);
    // Un hecho con fecha de antes del cambio sigue con la cuenta de entonces.
    const atrasado = await enNegocio(db, a, () => contabilizar(crypto.randomUUID(), "2026-12-31"));
    assert.deepEqual(await lineas(atrasado), ["GASTO 6.00 0", "CAJA 0 6.00"]);
  });

  it("RF-CON-01: sin regla del país no queda nada", async () => {
    const hecho = crypto.randomUUID();
    const codigo = await enNegocio(db, a, () =>
      codigoDeError(
        db,
        "select tesoreria.contabilizar_de_prueba('venta', $1, '2026-12-12', '6.00')",
        [hecho],
      ),
    );
    assert.equal(codigo, "CV151");
    const quedo = await db.query("select 1 from contabilidad.asiento where hecho_id = $1", [hecho]);
    assert.lengthOf(quedo.rows, 0);
  });
});
