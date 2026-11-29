// Las cuentas que ya tenían su app de códigos antes del segundo paso para lo
// grave (20261128234000_segundo_paso_para_lo_grave.sql): la misma migración las
// anota, leyendo los factores confirmados de Supabase Auth. Si no, una cuenta
// con app abriría su negocio con un solo paso hasta volver a entrar por el
// servicio (revisión del 28-nov-2026).
//
// Aquí no hay Supabase: la prueba arma un esquema auth con la tabla de los
// factores, con lo que la migración lee de ella (user_id y status, un enum como
// en Supabase), y aplica la migración encima. Lo que solo pasa en Supabase (que
// quien migra no sea superusuario) se imita con una tabla que niega la lectura
// con el mismo código de error de Postgres.

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { crearBase } from '../verificador/base.mjs';
import { leerMigraciones } from '../verificador/migraciones.mjs';
import { uuid7 } from './apoyo.mjs';

const MIGRACION = '20261128234000_segundo_paso_para_lo_grave.sql';
const todas = await leerMigraciones();
const indice = todas.findIndex((m) => m.nombre === MIGRACION);
const antes = todas.slice(0, indice);
const desde = todas.slice(indice);

/** Aplica la migración (y las que vengan después), juntando los avisos que da la base. */
async function migrarDesdeAqui(db) {
  const avisos = [];
  for (const m of desde) await db.exec(m.contenido, { onNotice: (aviso) => avisos.push(aviso.message) });
  return avisos;
}

async function cuentaNueva(db, nombre) {
  const c = { id: uuid7(), proveedor: uuid7(), correo: `${nombre.toLowerCase().replaceAll(' ', '.')}.${uuid7()}@ejemplo.test` };
  await db.query(
    `insert into control.cuenta (id, proveedor_cuenta_id, correo, nombre, estado) values ($1, $2, $3, $4, 'activa')`,
    [c.id, c.proveedor, c.correo, nombre]);
  return c;
}

const anotadas = async (db) => (await db.query(
  'select id::text as id from control.cuenta where segundo_paso_anotado_en is not null order by 1')).rows.map((r) => r.id);

describe('al migrar, las cuentas que ya tenían su app quedan anotadas', () => {
  test('anota solo las cuentas con un factor confirmado en Supabase Auth', async () => {
    assert.ok(indice > 0, `falta la migración ${MIGRACION}`);
    const db = await crearBase(antes);
    try {
      await db.exec(`
        create schema auth;
        create type auth.factor_status as enum ('unverified', 'verified');
        create type auth.factor_type as enum ('totp', 'webauthn', 'phone', 'recovery_code');
        create table auth.mfa_factors (id uuid primary key, user_id uuid not null, status auth.factor_status not null, factor_type auth.factor_type not null);`);
      const conApp = await cuentaNueva(db, 'Con App');
      const sinConfirmar = await cuentaNueva(db, 'Sin Confirmar');
      const sinApp = await cuentaNueva(db, 'Sin App');
      const conDos = await cuentaNueva(db, 'Con Dos');
      const soloTelefono = await cuentaNueva(db, 'Solo Telefono');
      const factores = [
        [conApp.proveedor, 'verified', 'totp'],
        [sinConfirmar.proveedor, 'unverified', 'totp'],
        [conDos.proveedor, 'unverified', 'totp'],
        [conDos.proveedor, 'verified', 'totp'],
        // Un teléfono confirmado no es la app de códigos: el servicio no lo cuenta, y la migración tampoco.
        [soloTelefono.proveedor, 'verified', 'phone'],
        // Una cuenta de Supabase que Coddvisor no tiene: no anota nada.
        [uuid7(), 'verified', 'totp'],
      ];
      for (const [cuenta, estado, tipo] of factores) {
        await db.query('insert into auth.mfa_factors (id, user_id, status, factor_type) values ($1, $2, $3, $4)', [uuid7(), cuenta, estado, tipo]);
      }

      assert.deepEqual(await migrarDesdeAqui(db), []);

      assert.deepEqual(await anotadas(db), [conApp.id, conDos.id].sort());
      const { rows } = await db.query('select id::text as id from control.cuenta where segundo_paso_anotado_en is null order by 1');
      assert.deepEqual(rows.map((r) => r.id), [sinConfirmar.id, sinApp.id, soloTelefono.id].sort());
    } finally {
      await db.close();
    }
  });

  test('si quien migra no puede leer los factores, la migración sigue, sin anotar y con un aviso sin datos', async () => {
    const db = await crearBase(antes);
    try {
      // Como en Supabase cuando a postgres no le dan la tabla: la lectura falla
      // con insufficient_privilege (42501). Detrás hay un factor de verdad, para
      // que la base no se salte la lectura por saber de antemano que no hay nada.
      await db.exec(`
        create schema auth;
        create table auth.factor_guardado (user_id uuid not null, status text not null, factor_type text not null default 'totp');
        create function auth.negar() returns boolean language plpgsql as $$
        begin
          raise exception 'permission denied for table mfa_factors' using errcode = '42501';
        end
        $$;
        create view auth.mfa_factors as select user_id, status, factor_type from auth.factor_guardado where auth.negar();`);
      const conApp = await cuentaNueva(db, 'Con App');
      await db.query(`insert into auth.factor_guardado (user_id, status) values ($1, 'verified')`, [conApp.proveedor]);

      const avisos = await migrarDesdeAqui(db);

      assert.deepEqual(await anotadas(db), []);
      assert.equal(avisos.length, 1, JSON.stringify(avisos));
      for (const dato of [conApp.id, conApp.proveedor, conApp.correo, '@']) assert.ok(!avisos[0].includes(dato), dato);
      // Lo demás de la migración sí quedó: el dueño ya no pide los dos pasos.
      const { rows: [dueno] } = await db.query(`select requiere_dos_pasos from identidad.rol where codigo = 'dueno'`);
      assert.equal(dueno.requiere_dos_pasos, false);
    } finally {
      await db.close();
    }
  });

  test('fuera de Supabase (sin auth.mfa_factors) no anota nada ni avisa', async () => {
    const db = await crearBase(antes);
    try {
      await cuentaNueva(db, 'Con App en Otra Parte');
      assert.deepEqual(await migrarDesdeAqui(db), []);
      assert.deepEqual(await anotadas(db), []);
    } finally {
      await db.close();
    }
  });
});
