// Olvidar las cuentas de la entrada vieja
// (20261212010000_olvidar_las_cuentas_de_la_entrada_vieja.sql; propuesta en
// arquitectura/propuestas/borrar-las-cuentas-de-la-entrada-vieja.md).
//
// Las cuentas y los negocios se arman por las puertas de verdad, como los armó
// el servicio, sobre la base migrada hasta antes de esta migración. Después se
// aplica la migración como lo hace el migrador (en una transacción) y se busca
// cada dato de la persona en todas las tablas registradas: no tiene que quedar
// en ninguna.
//
// Aquí no hay Supabase: para lo de Supabase Auth la prueba arma un esquema auth
// con las tablas que la migración toca y las claves con que Supabase borra en
// cascada. Que Supabase no deje borrar a quien migra se imita con un disparador
// que niega con el mismo código de error de Postgres.

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { describe, test } from 'node:test';

import { crearBase, revisarBase } from '../verificador/base.mjs';
import { configuracion } from '../verificador/configuracion.mjs';
import { leerMigraciones } from '../verificador/migraciones.mjs';
import { firmar, instalarLlaveDePrueba, ROL_DE_ENTRADA, uuid7 } from './apoyo.mjs';

const MIGRACION = '20261212010000_olvidar_las_cuentas_de_la_entrada_vieja.sql';
const todas = await leerMigraciones();
const indice = todas.findIndex((m) => m.nombre === MIGRACION);
const antes = todas.slice(0, indice);
const desde = todas.slice(indice);

const LIBRO_SOLO_SE_ANEXA = 'CV002';
const OLVIDADO_NO_CAMBIA = 'CV004';
const TEXTO_NO_NACE_VACIO = 'CV005';
const REGLA_DE_LA_TABLA = '23514';

const u = (valor) => Buffer.from(valor.replaceAll('-', ''), 'hex');
const t = (texto) => Buffer.from(texto, 'utf8');
const n = (numero) => { const b = Buffer.alloc(4); b.writeInt32BE(numero); return b; };
const opcional = (texto) => (texto === null ? Buffer.alloc(0) : t(texto));
const huellaDe = (texto) => createHash('sha256').update(texto, 'utf8').digest();

/** Aplica esta migración (y las que vengan) como el migrador: cada una en su transacción. Devuelve los avisos. */
async function migrarDesdeAqui(db) {
  const avisos = [];
  for (const m of desde) {
    await db.exec('begin');
    try {
      await db.exec(m.contenido, { onNotice: (aviso) => avisos.push(aviso.message) });
      await db.exec('commit');
    } catch (error) {
      await db.exec('rollback');
      throw error;
    }
  }
  return avisos;
}

async function baseDeAntes() {
  assert.ok(indice > 0, `falta la migración ${MIGRACION}`);
  const db = await crearBase(antes);
  await instalarLlaveDePrueba(db);
  return db;
}

/** Una cuenta, como la registra el servicio al volver de Google. */
async function registrarCuenta(db, nombre) {
  const c = { id: uuid7(), proveedor: uuid7(), nombre, correo: `${nombre.toLowerCase().replaceAll(' ', '.')}.${uuid7().slice(-6)}@ejemplo.test` };
  await db.query('select identidad.registrar_cuenta($1, $2, $3, $4, $5, $6, $7)',
    [c.id, c.proveedor, c.correo, c.nombre, ...firmar('identidad_registrar_cuenta', [u(c.id), u(c.proveedor), t(c.correo), t(c.nombre)])]);
  return c;
}

/** Abre un negocio con las cuatro preguntas, y lo que escribió en «¿A qué se dedica?», en una transacción. */
async function abrirNegocio(db, cuenta, { nombre, ruc, regimen, localidad, rubro = 'otro', detalle = null }) {
  const ids = {
    tenant: uuid7(), membresia: uuid7(), asignacion: uuid7(), membresiaAutomatica: uuid7(), asignacionAutomatica: uuid7(),
    empresa: uuid7(), establecimiento: uuid7(), rubroElegido: uuid7(), detalle: uuid7(),
  };
  const celda = 'principal';
  await db.exec('begin');
  await db.query('select identidad.abrir_negocio($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)', [
    ids.tenant, nombre, cuenta.id, ids.membresia, ids.asignacion, ids.membresiaAutomatica, ids.asignacionAutomatica, celda,
    ids.empresa, 'PE', ruc, regimen, ids.establecimiento, localidad, ids.rubroElegido, rubro,
    ...firmar('identidad_abrir_negocio', [
      u(ids.tenant), t(nombre), u(cuenta.id), u(ids.membresia), u(ids.asignacion), u(ids.membresiaAutomatica), u(ids.asignacionAutomatica), t(celda),
      u(ids.empresa), t('PE'), opcional(ruc), opcional(regimen), u(ids.establecimiento), opcional(localidad), u(ids.rubroElegido), t(rubro)]),
  ]);
  if (detalle !== null) {
    await db.query('select identidad.detallar_rubro($1, $2, $3, $4, $5, $6, $7, $8)', [
      ids.tenant, ids.membresia, ids.detalle, ids.rubroElegido, detalle,
      ...firmar('identidad_detallar_rubro', [u(ids.tenant), u(ids.membresia), u(ids.detalle), u(ids.rubroElegido), t(detalle)])]);
  }
  await db.exec('commit');
  return ids;
}

async function cerrarSesion(db, cuenta) {
  const sesion = uuid7();
  await db.query('select identidad.cerrar_sesion($1, $2, $3, $4, $5)',
    [cuenta.proveedor, sesion, ...firmar('identidad_cerrar_sesion', [u(cuenta.proveedor), u(sesion)])]);
  return sesion;
}

async function permitirAlta(db, correo) {
  const permiso = uuid7();
  await db.query('select identidad.permitir_alta($1, $2, $3, $4, $5, $6)',
    [permiso, correo, 600, ...firmar('identidad_permitir_alta', [u(permiso), t(correo), n(600)])]);
}

async function gastarCupo(db, cupo, clave) {
  await db.query('select identidad.usar_cupos($1::text[], $2::text[], $3, $4, $5, $6)',
    [[cupo], [clave], 1, ...firmar('identidad_usar_cupos', [n(1), t(cupo), t(clave)])]);
}

/** Lo de antes del corte: huellas cuya ventana o permiso ya venció. Como quien migra: nadie más escribe así. */
async function anotarHuellasVencidas(db, correo) {
  await db.query(`insert into control.alta_permitida (id, correo_huella, vence_en) values ($1, $2, now() - interval '1 day')`,
    [uuid7(), huellaDe(correo)]);
  await db.query(`insert into control.cupo_usado (cupo_codigo, ventana_segundos, clave_huella, ventana_empieza_en, usados)
                  values ('intentos_fallidos_por_correo', 300, $1, now() - interval '1 hour', 3),
                         ('intentos_fallidos_por_ip', 86400, $2, now() - interval '2 days', 1)`,
  [huellaDe(correo), huellaDe('203.0.113.7')]);
}

/** Cuántas filas de todas las tablas registradas (y de auth, si existe) dicen `texto` en alguna columna. */
async function dondeAparece(db, texto) {
  const { rows: tablas } = await db.query(`
    select format('%I.%I', esquema, tabla) as tabla from nucleo.tabla_registrada
    union all
    select format('%I.%I', n.nspname, c.relname) from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'auth' and c.relkind = 'r'`);
  const lugares = [];
  for (const { tabla } of tablas) {
    const { rows: [r] } = await db.query(`select count(*)::int as filas from ${tabla} x where x::text ilike '%' || $1 || '%'`, [texto]);
    if (r.filas > 0) lugares.push(tabla);
  }
  return lugares;
}

const contar = async (db, sql, parametros = []) => (await db.query(sql, parametros)).rows[0].cantidad;

describe('olvidar las cuentas de la entrada vieja', () => {
  test('no queda ningún dato de la persona, y lo que cuelga de su cuenta queda eliminado', async () => {
    const db = await baseDeAntes();
    try {
      const rosa = await registrarCuenta(db, 'Rosa Quispe Mamani');
      const sinNegocio = await registrarCuenta(db, 'Julio Ccama Huanca');
      const negocio = await abrirNegocio(db, rosa, {
        nombre: 'Bodega Rosita Quispe', ruc: '10457788991', regimen: 'nuevo_rus', localidad: 'Cerro Colorado', detalle: 'Quesos de Rosa Quispe',
      });
      await abrirNegocio(db, rosa, { nombre: 'Taller Segundo Quispe', ruc: null, regimen: null, localidad: null, rubro: 'bodega' });
      const sesion = await cerrarSesion(db, rosa);
      await cerrarSesion(db, sinNegocio);
      await anotarHuellasVencidas(db, rosa.correo);

      // Antes: cada dato está en su lugar (la prueba busca bien).
      for (const dato of [rosa.correo, rosa.nombre, 'Bodega Rosita', '10457788991', 'Cerro Colorado', 'Quesos de Rosa']) {
        assert.notDeepEqual(await dondeAparece(db, dato), [], `antes de migrar, ${dato} está en la base`);
      }

      assert.deepEqual(await migrarDesdeAqui(db), []);

      for (const dato of [rosa.correo, rosa.nombre, sinNegocio.correo, sinNegocio.nombre, 'Bodega Rosita', 'Taller Segundo', '10457788991', 'Cerro Colorado', 'Quesos de Rosa', rosa.proveedor, sinNegocio.proveedor]) {
        assert.deepEqual(await dondeAparece(db, dato), [], `${dato} no queda en ninguna tabla`);
      }
      assert.equal(await contar(db, 'select count(*)::int as cantidad from control.alta_permitida where correo_huella = $1', [huellaDe(rosa.correo)]), 0,
        'la huella de su correo tampoco');
      assert.equal(await contar(db, 'select count(*)::int as cantidad from control.cupo_usado where clave_huella = $1', [huellaDe(rosa.correo)]), 0);

      // Las cuentas: vacías, cerradas y eliminadas. Lo que no dice quién era queda.
      const { rows: cuentas } = await db.query(
        'select correo, nombre, proveedor_cuenta_id, situacion, estado from control.cuenta order by id');
      assert.deepEqual(cuentas, [rosa, sinNegocio].map(() => ({ correo: null, nombre: null, proveedor_cuenta_id: null, situacion: 'cerrada', estado: 'eliminado' })));

      // Todo lo que cuelga de ellas, eliminado; las filas siguen.
      for (const [tabla, filas] of [
        ['nucleo.tenant', 2], ['nucleo.empresa', 2], ['nucleo.establecimiento', 2], ['identidad.membresia', 4], ['identidad.asignacion', 4],
        ['control.negocio', 2], ['control.acceso', 2], ['control.sesion_cerrada', 2],
      ]) {
        const { rows } = await db.query(`select estado, count(*)::int as filas from ${tabla} group by estado`);
        assert.deepEqual(rows, [{ estado: 'eliminado', filas }], tabla);
      }
      assert.equal(await contar(db, "select count(*)::int as cantidad from identidad.membresia where situacion <> 'de_baja'"), 0);
      assert.equal(await contar(db, "select count(*)::int as cantidad from control.acceso where situacion <> 'de_baja'"), 0);
      for (const tabla of ['nucleo.tenant', 'nucleo.empresa', 'nucleo.establecimiento', 'identidad.asignacion', 'control.negocio']) {
        assert.equal(await contar(db, `select count(*)::int as cantidad from ${tabla} where archivado_en is null`), 0, `${tabla} queda archivada`);
      }
      const { rows: [empresa] } = await db.query('select nombre, identificador_tributario, regimen_codigo, pais_codigo from nucleo.empresa where tenant_id = $1', [negocio.tenant]);
      assert.deepEqual(empresa, { nombre: null, identificador_tributario: null, regimen_codigo: null, pais_codigo: 'PE' });
      assert.equal(await contar(db, 'select count(*)::int as cantidad from control.sesion_cerrada where sesion_id = $1', [sesion]), 1,
        'la sesión cerrada queda: su identificador ya no lleva a nadie');

      // Los libros: la elección del rubro queda como estaba; del detalle, solo se vació el texto.
      const { rows: detalles } = await db.query('select id, texto, estado from configuracion.detalle_del_rubro');
      assert.deepEqual(detalles, [{ id: negocio.detalle, texto: null, estado: 'activo' }]);
      assert.equal(await contar(db, "select count(*)::int as cantidad from configuracion.rubro_elegido where estado = 'activo'"), 2);

      // Y la base sigue cumpliendo sus reglas.
      const faltas = (await revisarBase(db)).filter((r) => r.violaciones.length > 0);
      assert.deepEqual(faltas, []);
    } finally {
      await db.close();
    }
  });

  test('borra las huellas vencidas, también las del correo de quien nunca tuvo cuenta', async () => {
    const db = await baseDeAntes();
    try {
      await anotarHuellasVencidas(db, 'alguien@ejemplo.test');
      await migrarDesdeAqui(db);
      assert.equal(await contar(db, 'select count(*)::int as cantidad from control.alta_permitida'), 0);
      assert.equal(await contar(db, 'select count(*)::int as cantidad from control.cupo_usado'), 0);
    } finally {
      await db.close();
    }
  });

  // Corrección del 12-dic-2026 (migraciones.correcciones.json): antes la migración
  // se detenía con una huella de cupo que todavía corría, y así falló en la base real.
  test('una huella de cupo que todavía corre no la detiene: olvida las cuentas, borra las vencidas y deja esa', async () => {
    const db = await baseDeAntes();
    try {
      const rosa = await registrarCuenta(db, 'Rosa Quispe Mamani');
      await anotarHuellasVencidas(db, 'alguien@ejemplo.test');
      await gastarCupo(db, 'intentos_fallidos_por_ip', '198.51.100.4');
      const corren = `select count(*)::int as cantidad from control.cupo_usado
                       where ventana_empieza_en + make_interval(secs => ventana_segundos) > now()`;
      const antes = await contar(db, corren);
      assert.ok(antes > 0, 'hay huellas que todavía corren');
      await migrarDesdeAqui(db);
      assert.deepEqual(await dondeAparece(db, rosa.correo), [], 'las cuentas quedaron olvidadas');
      assert.equal(await contar(db, "select count(*)::int as cantidad from control.cuenta where estado <> 'eliminado'"), 0);
      assert.equal(await contar(db, corren), antes, 'una huella no se borra antes de vencer (BD-18)');
      assert.equal(await contar(db, 'select count(*)::int as cantidad from control.cupo_usado'), antes, 'las vencidas sí se borraron');
      assert.deepEqual((await revisarBase(db)).filter((r) => r.violaciones.length > 0), [], 'la base sigue cumpliendo sus reglas');
    } finally {
      await db.close();
    }
  });

  test('los resúmenes de la base no guardan el nombre del local ni el identificador de Supabase', async () => {
    const db = await baseDeAntes();
    try {
      const rosa = await registrarCuenta(db, 'Rosa Quispe Mamani');
      await abrirNegocio(db, rosa, { nombre: 'Bodega Rosita Quispe', ruc: '10457788991', regimen: 'nuevo_rus', localidad: 'Cerro Colorado' });
      // Lo que hace sola la base (autovacuum) cuando una tabla cambió lo bastante.
      await db.exec('analyze');
      await migrarDesdeAqui(db);
      await db.exec('analyze');
      for (const dato of ['Bodega Rosita', rosa.proveedor, 'nuevo_rus']) {
        // En las tablas que se vacían: el régimen también está en su catálogo, que no es de nadie.
        const { rows } = await db.query(`select format('%s.%s.%s', schemaname, tablename, attname) as columna from pg_stats s
          where format('%s.%s', schemaname, tablename) in ('nucleo.tenant', 'nucleo.empresa', 'nucleo.establecimiento', 'control.negocio', 'control.cuenta')
            and s::text ilike '%' || $1 || '%'`, [dato]);
        assert.deepEqual(rows, [], `${dato} no queda en los resúmenes de la base`);
      }
    } finally {
      await db.close();
    }
  });

  test('el libro del detalle vuelve a quedar con su candado', async () => {
    const db = await baseDeAntes();
    try {
      const cuenta = await registrarCuenta(db, 'Ana Torres');
      const negocio = await abrirNegocio(db, cuenta, { nombre: 'Lavandería Ana', ruc: null, regimen: null, localidad: null, detalle: 'Lavado de ropa de Ana' });
      await migrarDesdeAqui(db);
      for (const sql of [
        "update configuracion.detalle_del_rubro set texto = 'Otra cosa'",
        'delete from configuracion.detalle_del_rubro',
      ]) {
        await assert.rejects(db.query(sql), (error) => error.code === LIBRO_SOLO_SE_ANEXA, sql);
      }
      const { rows: disparadores } = await db.query(
        `select tgname, tgenabled from pg_trigger where tgrelid = 'configuracion.detalle_del_rubro'::regclass and tgname like 'inmutable%' order by 1`);
      assert.deepEqual(disparadores, [{ tgname: 'inmutable', tgenabled: 'O' }, { tgname: 'inmutable_al_vaciar', tgenabled: 'O' }]);
      assert.equal(await contar(db, 'select count(*)::int as cantidad from configuracion.detalle_del_rubro where tenant_id = $1 and texto is null', [negocio.tenant]), 1);
    } finally {
      await db.close();
    }
  });

  test('una fila vaciada que no está eliminada no se acepta', async () => {
    const db = await baseDeAntes();
    try {
      await migrarDesdeAqui(db);
      const nueva = await registrarCuenta(db, 'Carla Ríos');
      await assert.rejects(db.query('update control.cuenta set correo = null where id = $1', [nueva.id]),
        (error) => error.code === REGLA_DE_LA_TABLA);
    } finally {
      await db.close();
    }
  });

  test('lo olvidado no cambia: no vuelve a activo ni recibe datos, ni por la aplicación ni por quien migra', async () => {
    const db = await baseDeAntes();
    try {
      const rosa = await registrarCuenta(db, 'Rosa Quispe Mamani');
      const negocio = await abrirNegocio(db, rosa, { nombre: 'Bodega Rosita Quispe', ruc: '10457788991', regimen: 'nuevo_rus', localidad: 'Cerro Colorado' });
      await migrarDesdeAqui(db);

      for (const [sql, parametros] of [
        ["update nucleo.empresa set nombre = 'Bodega Rosita Quispe', identificador_tributario = '10457788991', archivado_en = null, estado = 'activo' where id = $1", [negocio.empresa]],
        ["update nucleo.empresa set nombre = 'Otra' where id = $1", [negocio.empresa]],
        ["update nucleo.establecimiento set localidad = 'Cerro Colorado' where id = $1", [negocio.establecimiento]],
        ["update nucleo.tenant set estado = 'activo', archivado_en = null, nombre = 'Bodega' where id = $1", [negocio.tenant]],
        ["update control.negocio set nombre = 'Bodega' where tenant_id = $1", [negocio.tenant]],
        ["update control.cuenta set situacion = 'activa' where id = $1", [rosa.id]],
        ["update control.cuenta set correo = $2, nombre = 'Rosa', estado = 'activo' where id = $1", [rosa.id, rosa.correo]],
      ]) {
        await assert.rejects(db.query(sql, parametros), (error) => error.code === OLVIDADO_NO_CAMBIA, sql);
      }

      // Tampoco la aplicación, con un negocio abierto por la caja de la membresía olvidada.
      const caja = uuid7();
      await db.exec('begin');
      try {
        await db.exec(`set local role ${ROL_DE_ENTRADA}`);
        await db.query('select portero.abrir_caja_con_vendedor($1, $2, $3, $4, $5, $6)',
          [negocio.tenant, caja, negocio.membresia, ...firmar('abrir_caja_vendedor', [u(negocio.tenant), u(caja), u(negocio.membresia)])]);
        await assert.rejects(db.query("update nucleo.empresa set nombre = 'Bodega Rosita Quispe', estado = 'activo', archivado_en = null"),
          (error) => error.code === OLVIDADO_NO_CAMBIA);
      } finally {
        await db.exec('rollback');
      }

      const { rows: [empresa] } = await db.query('select nombre, estado from nucleo.empresa where id = $1', [negocio.empresa]);
      assert.deepEqual(empresa, { nombre: null, estado: 'eliminado' });
    } finally {
      await db.close();
    }
  });

  test('en el libro del detalle, nada anexa un texto vacío', async () => {
    const db = await baseDeAntes();
    try {
      const ana = await registrarCuenta(db, 'Ana Torres');
      const negocio = await abrirNegocio(db, ana, { nombre: 'Lavandería Ana', ruc: null, regimen: null, localidad: null });
      await migrarDesdeAqui(db);
      await assert.rejects(db.query('insert into configuracion.detalle_del_rubro (tenant_id, id, rubro_elegido_id, texto) values ($1, $2, $3, null)',
        [negocio.tenant, uuid7(), negocio.rubroElegido]), (error) => error.code === TEXTO_NO_NACE_VACIO);
    } finally {
      await db.close();
    }
  });

  test('las columnas que una migración de olvido puede vaciar son todas personales', async () => {
    const db = await crearBase();
    try {
      for (const columna of configuracion.olvidar.columnasQueSeVacian) {
        const [esquema, tabla, nombre] = columna.split('.');
        const { rows: [r] } = await db.query(
          `select col_description(format('%I.%I', $1::text, $2::text)::regclass, a.attnum) as comentario
             from pg_attribute a where a.attrelid = format('%I.%I', $1::text, $2::text)::regclass and a.attname = $3`, [esquema, tabla, nombre]);
        assert.match(r?.comentario ?? '', /^\[personal\]/, columna);
      }
    } finally {
      await db.close();
    }
  });

  test('un libro que queda sin su candado lo ve BD-10 en la base migrada', async () => {
    const db = await crearBase();
    try {
      await db.exec('alter table configuracion.detalle_del_rubro disable trigger inmutable');
      const faltas = (await revisarBase(db)).filter((r) => r.violaciones.length > 0).map((r) => r.id);
      assert.deepEqual(faltas, ['BD-10']);
    } finally {
      await db.close();
    }
  });

  describe('Supabase Auth', () => {
    /** Las tablas de Supabase Auth que toca la migración, con las claves con que Supabase borra en cascada. */
    async function armarAuth(db, { niega = false } = {}) {
      await db.exec(`
        create schema auth;
        create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
        create table auth.identities (id uuid primary key, user_id uuid not null references auth.users (id) on delete cascade, identity_data jsonb);
        create table auth.mfa_factors (id uuid primary key, user_id uuid not null references auth.users (id) on delete cascade, secret text);
        create table auth.sessions (id uuid primary key, user_id uuid not null references auth.users (id) on delete cascade);
        create table auth.refresh_tokens (id bigserial primary key, token text, user_id varchar(255), session_id uuid references auth.sessions (id) on delete cascade);
        create table auth.one_time_tokens (id uuid primary key, user_id uuid not null references auth.users (id) on delete cascade, relates_to text);
        create table auth.flow_state (id uuid primary key, user_id uuid, provider_access_token text);
        create table auth.audit_log_entries (id uuid primary key, payload json, ip_address varchar(64));`);
      if (niega) {
        await db.exec(`
          create function auth.negar() returns trigger language plpgsql as $$
          begin
            raise exception 'permission denied for table users' using errcode = '42501';
          end
          $$;
          create trigger negar before delete on auth.users for each statement execute function auth.negar();`);
      }
    }

    async function cuentaEnAuth(db, c) {
      const sesion = uuid7();
      await db.query('insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)', [c.proveedor, c.correo, { full_name: c.nombre }]);
      await db.query('insert into auth.identities (id, user_id, identity_data) values ($1, $2, $3)', [uuid7(), c.proveedor, { email: c.correo }]);
      await db.query("insert into auth.mfa_factors (id, user_id, secret) values ($1, $2, 'SECRETODELAPP')", [uuid7(), c.proveedor]);
      await db.query('insert into auth.sessions (id, user_id) values ($1, $2)', [sesion, c.proveedor]);
      await db.query("insert into auth.refresh_tokens (token, user_id, session_id) values ('con-sesion', $1, $2), ('sin-sesion', $1, null)", [c.proveedor, sesion]);
      await db.query("insert into auth.one_time_tokens (id, user_id, relates_to) values ($1, $2, $3)", [uuid7(), c.proveedor, c.correo]);
      await db.query("insert into auth.flow_state (id, user_id, provider_access_token) values ($1, $2, 'pase-de-google')", [uuid7(), c.proveedor]);
      await db.query("insert into auth.audit_log_entries (id, payload, ip_address) values ($1, $2, '203.0.113.9')",
        [uuid7(), { action: 'login', actor_id: c.proveedor, actor_username: c.correo }]);
    }

    const tablasDeAuth = ['users', 'identities', 'mfa_factors', 'sessions', 'refresh_tokens', 'one_time_tokens', 'flow_state', 'audit_log_entries'];
    const filasEnAuth = async (db) => Object.fromEntries(await Promise.all(tablasDeAuth.map(async (tabla) =>
      [tabla, await contar(db, `select count(*)::int as cantidad from auth.${tabla}`)])));

    test('borra las cuentas con todo lo que cuelga de ellas y su registro', async () => {
      const db = await baseDeAntes();
      try {
        const rosa = await registrarCuenta(db, 'Rosa Quispe Mamani');
        await armarAuth(db);
        await cuentaEnAuth(db, rosa);
        // Una cuenta de Supabase que nunca llegó a ser cuenta de Coddvisor también se va.
        await cuentaEnAuth(db, { proveedor: uuid7(), correo: 'quedo.a.medias@ejemplo.test', nombre: 'A Medias' });

        assert.deepEqual(await migrarDesdeAqui(db), []);

        assert.deepEqual(await filasEnAuth(db), Object.fromEntries(tablasDeAuth.map((tabla) => [tabla, 0])));
        for (const dato of [rosa.correo, 'quedo.a.medias', 'SECRETODELAPP', 'pase-de-google', '203.0.113.9']) {
          assert.deepEqual(await dondeAparece(db, dato), [], dato);
        }
      } finally {
        await db.close();
      }
    });

    test('si Supabase no deja borrar a quien migra, lo demás se olvida igual y lo dice', async () => {
      const db = await baseDeAntes();
      try {
        const rosa = await registrarCuenta(db, 'Rosa Quispe Mamani');
        await armarAuth(db, { niega: true });
        await cuentaEnAuth(db, rosa);

        const avisos = await migrarDesdeAqui(db);

        assert.equal(avisos.length, 1);
        assert.match(avisos[0], /no se borraron/);
        assert.match(avisos[0], /borrar-las-cuentas-de-la-entrada-vieja\.md/);
        // El aviso no lleva datos: el registro de la corrida es público.
        assert.doesNotMatch(avisos[0], /@|Rosa|[0-9a-f]{8}-[0-9a-f]{4}/);
        // Lo de Supabase se deshizo entero, también lo que borró antes de fallar.
        assert.equal((await filasEnAuth(db)).audit_log_entries, 1);
        assert.equal((await filasEnAuth(db)).users, 1);
        // Lo de Coddvisor quedó olvidado.
        assert.deepEqual(await dondeAparece(db, rosa.nombre), ['auth.users']);
        assert.equal(await contar(db, "select count(*)::int as cantidad from control.cuenta where estado <> 'eliminado'"), 0);
        // El identificador de Supabase queda mientras su cuenta sigue ahí: la
        // misma cuenta de Supabase no se registra como una cuenta nueva.
        assert.ok((await dondeAparece(db, rosa.proveedor)).includes('control.cuenta'));
        const otroId = uuid7();
        const { rows: [otra] } = await db.query('select identidad.registrar_cuenta($1, $2, $3, $4, $5, $6, $7)::text as id', [
          otroId, rosa.proveedor, rosa.correo, rosa.nombre,
          ...firmar('identidad_registrar_cuenta', [u(otroId), u(rosa.proveedor), t(rosa.correo), t(rosa.nombre)])]);
        assert.equal(await contar(db, "select count(*)::int as cantidad from control.cuenta where situacion <> 'cerrada'"), 0, `no nace otra cuenta (${otra?.id})`);
        // Cuando el administrador la borra en el panel, lo que queda se puede vaciar más.
        await db.query('update control.cuenta set proveedor_cuenta_id = null where id = $1', [rosa.id]);
      } finally {
        await db.close();
      }
    });
  });

  describe('se detiene antes de tocar nada', () => {
    async function intentar(db) {
      try {
        await migrarDesdeAqui(db);
      } catch (error) {
        return error.message;
      }
      return null;
    }

    test('si hay datos de la comunidad atados a una cuenta', async () => {
      const db = await baseDeAntes();
      try {
        const rosa = await registrarCuenta(db, 'Rosa Quispe Mamani');
        await db.query('insert into comunidad.participante (cuenta_id, marcador_id, marcador_de_correo_id, numero_de_olvidos) values ($1, gen_random_uuid(), gen_random_uuid(), 0)', [rosa.id]);
        assert.match(await intentar(db), /datos de la comunidad atados a una cuenta/);
        assert.equal(await contar(db, 'select count(*)::int as cantidad from control.cuenta where correo = $1', [rosa.correo]), 1, 'no tocó nada');
      } finally {
        await db.close();
      }
    });

    test('si hay un permiso de alta vigente: alguien todavía podría abrir una cuenta', async () => {
      const db = await baseDeAntes();
      try {
        const rosa = await registrarCuenta(db, 'Rosa Quispe Mamani');
        await permitirAlta(db, 'vigente@ejemplo.test');
        assert.match(await intentar(db), /un permiso de alta vigente/);
        assert.equal(await contar(db, 'select count(*)::int as cantidad from control.cuenta where correo = $1', [rosa.correo]), 1, 'no tocó nada');
      } finally {
        await db.close();
      }
    });

    test('si hay entradas anotadas', async () => {
      const db = await baseDeAntes();
      try {
        const rosa = await registrarCuenta(db, 'Rosa Quispe Mamani');
        const negocio = await abrirNegocio(db, rosa, { nombre: 'Bodega Rosita', ruc: null, regimen: null, localidad: null });
        await db.query("insert into identidad.entrada (tenant_id, id, membresia_id, entro_en, forma, direccion_internet) values ($1, $2, $3, now(), 'google', '203.0.113.7')",
          [negocio.tenant, uuid7(), negocio.membresia]);
        assert.match(await intentar(db), /entradas anotadas con su dirección de internet/);
        assert.equal(await contar(db, "select count(*)::int as cantidad from nucleo.tenant where nombre = 'Bodega Rosita'"), 1, 'no tocó nada');
      } finally {
        await db.close();
      }
    });

    test('si quien migra no ve las filas de todos los negocios', async () => {
      const db = await baseDeAntes();
      try {
        const rosa = await registrarCuenta(db, 'Rosa Quispe Mamani');
        await abrirNegocio(db, rosa, { nombre: 'Bodega Rosita', ruc: null, regimen: null, localidad: null });
        await db.exec(`
          create role migra_sin_ver nologin nobypassrls;
          grant usage on schema control to migra_sin_ver;
          grant select on control.negocio to migra_sin_ver;`);
        await db.exec('begin');
        await db.exec('set local role migra_sin_ver');
        await assert.rejects(db.exec(desde[0].contenido), /no ve las filas de todos los negocios/);
        await db.exec('rollback');
      } finally {
        await db.close();
      }
    });
  });
});
