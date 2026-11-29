// La decisión g de la etapa 2 de la comunidad: lo privado del perfil y los
// conteos de su descripción, en lo reservado (migración
// 20261128232000_comunidad_perfil_reservado.sql). Lo que las demás pruebas no
// miran: los candados de lo reservado, los conteos sembrados de antemano (para
// que ninguna puerta inserte una fila y los contadores de Postgres no digan si
// una combinación existía), la puerta del perfil propio y que la migración se
// niegue a correr sobre una base que ya tenga perfiles.

import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';

import { crearBase } from '../verificador/base.mjs';
import { leerMigraciones } from '../verificador/migraciones.mjs';
import { codigoDeError, comoQuienMigra, enTransaccion, firmar, instalarLlaveDePrueba, ROL_DE_ENTRADA, uuid7 } from './apoyo.mjs';

const ESTA_MIGRACION = '20261128232000_comunidad_perfil_reservado.sql';
const IDENTIDAD_QUE_CAMBIA = 'CV001';
const FIRMA_INCOMPLETA = 'CV101';
const FIRMA_INVALIDA = 'CV104';
const CODIGO_DESCONOCIDO = 'CV329';

const u = (valor) => Buffer.from(valor.replaceAll('-', ''), 'hex');
const t = (texto) => (texto == null ? Buffer.alloc(0) : Buffer.from(texto, 'utf8'));

let db;
const falla = (accion) => codigoDeError(db, accion);
const como = (accion) => enTransaccion(db, async () => { await db.exec(`set local role ${ROL_DE_ENTRADA}`); return accion(); });
const migrar = (sql, parametros = []) => comoQuienMigra(db, () => db.query(sql, parametros));

async function registrarCuenta(nombre) {
  const c = { id: uuid7(), proveedor: uuid7(), correo: `${nombre}.${uuid7()}@ejemplo.test`, nombre };
  await db.query('select identidad.registrar_cuenta($1, $2, $3, $4, $5, $6, $7)',
    [c.id, c.proveedor, c.correo, c.nombre, ...firmar('identidad_registrar_cuenta', [u(c.id), u(c.proveedor), t(c.correo), t(c.nombre)])]);
  return c.id;
}

async function crearPerfil(cuenta, { id = uuid7(), nombre = 'Rosa', rol = 'duena', rubro = 'bodega', region = 'arequipa', tamano = '2-5', pais = 'PE' } = {}) {
  await db.query('select comunidad.crear_perfil($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)',
    [id, cuenta, nombre, rol, rubro, region, tamano, pais,
      ...firmar('comunidad_crear_perfil', [u(id), u(cuenta), t(nombre), t(rol), t(rubro), t(region), t(tamano), t(pais)])]);
  return id;
}

const perfilPropio = async (cuenta, firma = firmar('comunidad_perfil_de_la_cuenta', [u(cuenta)])) =>
  (await db.query('select * from comunidad.perfil_de_la_cuenta($1, $2, $3, $4)', [cuenta, ...firma])).rows;

before(async () => {
  db = await crearBase();
  await instalarLlaveDePrueba(db);
});
after(async () => { await db?.close(); });

describe('los candados de lo reservado', () => {
  test('la identidad de una fila de lo reservado no cambia: nadie pasa lo de una persona al perfil de otra', () => como(async () => {
    const [rosa, luz] = [await crearPerfil(await registrarCuenta('Rosa')), await crearPerfil(await registrarCuenta('Luz'))];
    assert.equal(await comoQuienMigra(db, () => falla(() => db.query('update comunidad.perfil_reservado set id = $1 where id = $2', [uuid7(), rosa]))), IDENTIDAD_QUE_CAMBIA);
    assert.equal(await comoQuienMigra(db, () => falla(() => db.query(
      `update comunidad.perfil_reservado set id = case when id = $1 then $2::uuid else $1::uuid end where id in ($1, $2)`, [rosa, luz]))), IDENTIDAD_QUE_CAMBIA);
    assert.equal(await comoQuienMigra(db, () => falla(() => db.query('update comunidad.conteo_reservado set id = gen_random_uuid() where perfiles > 0'))), IDENTIDAD_QUE_CAMBIA);
  }));

  test('los códigos del perfil los comprueba la tabla, también si alguien escribe sin pasar por la puerta', () => como(async () => {
    const rosa = await crearPerfil(await registrarCuenta('Rosa'));
    assert.equal(await comoQuienMigra(db, () => falla(() => db.query(`update comunidad.perfil_reservado set rubro_codigo = 'panaderia' where id = $1`, [rosa]))), CODIGO_DESCONOCIDO);
    assert.equal(await comoQuienMigra(db, () => falla(() => db.query(`update comunidad.perfil_reservado set region_codigo = 'capital' where id = $1`, [rosa]))), CODIGO_DESCONOCIDO);
    assert.equal(await comoQuienMigra(db, () => falla(() => db.query(`update comunidad.perfil_reservado set pais_codigo = 'ZZ' where id = $1`, [rosa]))), CODIGO_DESCONOCIDO);
  }));
});

describe('los conteos, sembrados de antemano', () => {
  test('cada combinación del Perú existe desde la migración: crear un perfil no inserta ninguna fila de conteo, solo suma', () => como(async () => {
    const cuantas = async () => (await migrar('select count(*)::int as n, coalesce(sum(perfiles), 0)::int as perfiles from comunidad.conteo_reservado')).rows[0];
    const antes = await cuantas();
    // Cada parte de la descripción es opcional: también se siembra la combinación sin ella.
    assert.ok(antes.n > 1000, `sembradas: ${String(antes.n)}`);
    await crearPerfil(await registrarCuenta('Rosa'));
    await crearPerfil(await registrarCuenta('Ana'), { rubro: null, region: null, tamano: null });
    const despues = await cuantas();
    assert.equal(despues.n, antes.n);
    assert.ok(despues.perfiles > antes.perfiles);
    // Sembrar otra vez no agrega nada.
    assert.equal((await migrar(`select comunidad.sembrar_conteos('PE') as n`)).rows[0].n, 0);
  }));
});

describe('el perfil propio', () => {
  test('sale de su puerta firmada con la cuenta; sin la firma de esa cuenta, nada', () => como(async () => {
    const cuenta = await registrarCuenta('Rosa');
    const id = await crearPerfil(cuenta);
    const [propio] = await perfilPropio(cuenta);
    assert.deepEqual({ ...propio, descripcion_cambiada_en: undefined }, {
      perfil_id: id, nombre_visible: 'Rosa', rol_codigo: 'duena', rubro_codigo: 'bodega', region_codigo: 'arequipa',
      tamano_codigo: '2-5', pais_codigo: 'PE', version: 1, descripcion_cambiada_en: undefined,
    });
    assert.equal(await falla(() => perfilPropio(cuenta, [0, 0, Buffer.alloc(0)])), FIRMA_INCOMPLETA);
    assert.equal(await falla(() => perfilPropio(cuenta, firmar('comunidad_perfil_de_la_cuenta', [u(uuid7())]))), FIRMA_INVALIDA);
    assert.deepEqual(await perfilPropio(await registrarCuenta('Sin perfil')), []);
  }));
});

describe('la migración, sobre una base que ya tiene perfiles', () => {
  test('se niega a correr: copiar dejaría en la fila común las horas y el xmin de cada cambio', async () => {
    const todas = await leerMigraciones();
    const anteriores = todas.filter((m) => m.nombre < ESTA_MIGRACION);
    const esta = todas.find((m) => m.nombre === ESTA_MIGRACION);
    assert.ok(esta);
    const vieja = await crearBase(anteriores);
    try {
      // Un conteo de antes, como lo dejaría una puerta de la etapa 1.
      const { rows: [escalon] } = await vieja.query(`select codigo from comunidad.escalon where pais_codigo = 'PE' order by orden limit 1`);
      await vieja.query(`insert into comunidad.conteo_descripcion (id, pais_codigo, escalon_codigo, perfiles, esta_abierta) values (gen_random_uuid(), 'PE', $1, 1, false)`, [escalon.codigo]);
      await assert.rejects(vieja.exec(esta.contenido), /Ya hay perfiles o conteos de la comunidad/);
    } finally {
      await vieja.close();
    }
  });
});
