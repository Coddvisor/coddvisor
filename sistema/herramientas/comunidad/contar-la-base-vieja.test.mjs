// Prueba «Contar la base vieja» (contar-la-base-vieja.mjs y su flujo,
// .github/workflows/contar-la-base-vieja.yml) contra un Postgres en memoria
// con las migraciones de verdad. Es la tarea T1 de
// arquitectura/funciones/2026-12-25-la-comunidad-se-muda.
//
// Lo que protege: el flujo corre solo a mano y solo lee; lo que deja escrito
// son números y nombres de tablas, nunca una fila; y si algo que una persona
// escribe en la comunidad no da cero, sale en rojo y dice en una frase qué
// número falló.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, describe, test } from 'node:test';

import { crearBase } from '../../base-de-datos/verificador/base.mjs';
import { VARIABLES } from '../migrador/configuracion.mjs';
import {
  CONSULTAS,
  ESPERA_POR_CONSULTA,
  LO_QUE_NO_ESCRIBE_UNA_PERSONA,
  TABLAS_DEL_PROVEEDOR,
  contar,
  correr,
  enSoloLectura,
  informe,
  revisar,
} from './contar-la-base-vieja.mjs';

const rutaDelGuion = fileURLToPath(new URL('./contar-la-base-vieja.mjs', import.meta.url));
const flujo = readFileSync(new URL('../../../.github/workflows/contar-la-base-vieja.yml', import.meta.url), 'utf8');
const guion = readFileSync(rutaDelGuion, 'utf8');

const ESQUEMAS = 'comunidad, control, identidad, nucleo, configuracion';

let db;
const comoTextos = (filas) => filas.map((f) => f.map((v) => (v === null ? '' : String(v))));
// Como el guion de verdad: cada consulta, dentro de su transacción de solo
// lectura. Si la base rechaza la consulta, psql corta la conexión; aquí hay
// una sola y se deshace a mano.
const leer = async (sql) => {
  try {
    return comoTextos((await db.exec(enSoloLectura(sql), { rowMode: 'array' })).flatMap((r) => r.rows));
  } catch (error) {
    await db.exec('rollback');
    throw error;
  }
};
// Una lectura sin esa protección, para ver que el guion la rechaza.
const leerSinProteger = async (sql) => comoTextos((await db.query(sql, [], { rowMode: 'array' })).rows);

// Para poner una fila de prueba sin pasar por las puertas ni sus disparadores.
// Los sellos (quién y cuándo) los pone un disparador: aquí van a mano.
const SELLOS = { columnas: 'creado_en, actualizado_en, version, estado', valores: "now(), now(), 1, 'activo'" };
async function sinDisparadores(sql) {
  try {
    await db.exec(`begin; set local session_replication_role = replica; ${sql}; commit;`);
  } catch (error) {
    await db.exec('rollback');
    throw error;
  }
}

// Corre `hacer` como un rol que ve todas las filas pero no puede leer `tabla`.
async function sinPoderLeer(tabla, hacer) {
  await db.exec(`
    create role cuenta_con_un_hueco nologin bypassrls;
    grant usage on schema ${ESQUEMAS} to cuenta_con_un_hueco;
    grant select on all tables in schema ${ESQUEMAS} to cuenta_con_un_hueco;
    revoke select on ${tabla} from cuenta_con_un_hueco;
    set role cuenta_con_un_hueco;
  `);
  try {
    return await hacer();
  } finally {
    await db.exec(`
      reset role;
      revoke select on all tables in schema ${ESQUEMAS} from cuenta_con_un_hueco;
      revoke usage on schema ${ESQUEMAS} from cuenta_con_un_hueco;
      drop role cuenta_con_un_hueco;
    `);
  }
}

before(async () => { db = await crearBase(); });
after(() => db.close());

describe('RNF-SEG-05: el flujo que cuenta la base vieja solo lee y solo entrega números', () => {
  describe('el flujo', () => {
    test('corre solo a mano, desde main, en el entorno de la base vieja y en su fila', () => {
      const on = flujo.slice(flujo.indexOf('\non:'), flujo.indexOf('\npermissions:'));
      assert.match(on, /^on:\n {2}workflow_dispatch:\s*$/m);
      assert.doesNotMatch(on, /push|pull_request|schedule|workflow_run|inputs/);
      assert.match(flujo, /^ {4}if: github\.ref == 'refs\/heads\/main'$/m);
      assert.match(flujo, /^ {4}environment: base-real$/m);
      assert.match(flujo, /^concurrency:\n {2}group: base-real\n {2}cancel-in-progress: false\n {2}queue: max$/m);
    });

    test('solo puede leer el repositorio, y no guarda ningún archivo que alguien pueda bajar', () => {
      assert.match(flujo, /^permissions:\n {2}contents: read\n\n/m);
      assert.equal(flujo.match(/^ *permissions:/gm).length, 1);
      const pasos = flujo.slice(flujo.indexOf('\n    steps:\n'));
      assert.doesNotMatch(pasos, /upload-artifact|actions\/cache|gh release|git push|curl|wget/);
    });

    test('recibe una sola llave, la de la conexión, y corre el guion de contar', () => {
      const secretos = [...flujo.matchAll(/secrets\.([A-Z_]+)/g)].map((m) => m[1]);
      assert.deepEqual(secretos, [VARIABLES.conexion]);
      assert.match(flujo, /^ {10}node herramientas\/comunidad\/contar-la-base-vieja\.mjs$/m);
    });

    test('cada acción de fuera va con su huella exacta', () => {
      const usos = [...flujo.matchAll(/uses: (\S+)/g)].map((m) => m[1]);
      assert.ok(usos.length > 0);
      for (const uso of usos) assert.match(uso, /@[0-9a-f]{40}$/, uso);
    });
  });

  describe('solo lee', () => {
    test('cada consulta viaja dentro de una transacción de solo lectura, con su plazo', () => {
      assert.equal(
        enSoloLectura('select 1'),
        `begin transaction read only; set local statement_timeout = '${ESPERA_POR_CONSULTA}'; set local row_security = off; select 1; commit;`,
      );
    });

    test('dos órdenes en una consulta no pasan: la segunda saldría de la transacción', () => {
      assert.throws(() => enSoloLectura('select 1; commit; delete from comunidad.aporte'), /sin punto y coma/);
    });

    test('si la lectura no es de solo lectura, el guion se niega a contar', async () => {
      await assert.rejects(contar({ leer: leerSinProteger }), /no es de solo lectura/);
    });

    test('con ese mismo envoltorio la base rechaza escribir, crear y borrar', async () => {
      // El envoltorio de verdad, con una orden que escribe en el lugar de la lectura.
      const envuelta = (sql) => enSoloLectura('select 1').replace('select 1', sql);
      const escribir = (sql) => db.exec(envuelta(sql)).finally(() => db.exec('rollback'));
      await assert.rejects(escribir(`insert into comunidad.perfil (id, ${SELLOS.columnas}) values (gen_random_uuid(), ${SELLOS.valores})`), /read-only transaction/);
      await assert.rejects(escribir('delete from comunidad.aporte'), /read-only transaction/);
      await assert.rejects(escribir('create table comunidad.no_deberia (id int)'), /read-only transaction/);
      await assert.rejects(escribir('drop table comunidad.aporte'), /read-only transaction/);
      assert.deepEqual(await leerSinProteger('select count(*) from comunidad.aporte'), [['188']]);
    });

    test('si la base le escondería filas a quien cuenta, falla: nunca da un cero falso', async () => {
      // Ocho tablas esconden sus filas también a su dueño. Un rol que no puede
      // saltarse esa regla vería cero negocios aunque hubiera cien.
      await db.exec(`
        create role cuenta_a_medias nologin nosuperuser nobypassrls;
        grant usage on schema ${ESQUEMAS} to cuenta_a_medias;
        grant select on all tables in schema ${ESQUEMAS} to cuenta_a_medias;
        set role cuenta_a_medias;
      `);
      try {
        await assert.rejects(contar({ leer }), /row-level security/);
      } finally {
        await db.exec(`
          reset role;
          revoke select on all tables in schema ${ESQUEMAS} from cuenta_a_medias;
          revoke usage on schema ${ESQUEMAS} from cuenta_a_medias;
          drop role cuenta_a_medias;
        `);
      }
    });

    test('cada consulta es una lectura: empieza con select y no trae ninguna palabra que escriba', () => {
      const todas = [
        CONSULTAS.soloLectura,
        CONSULTAS.tablas,
        CONSULTAS.filas([{ tabla: 'comunidad.aporte', conEstado: true }, { tabla: 'auth.users', conEstado: false }]),
        CONSULTAS.aportesPorOrigen,
        CONSULTAS.instantes,
        CONSULTAS.delSitio,
      ];
      assert.equal(todas.length, Object.keys(CONSULTAS).length, 'una consulta nueva entra a esta revisión');
      for (const sql of todas) {
        assert.match(sql.trim(), /^select\b/i, sql);
        assert.doesNotMatch(sql, /\b(insert|update|delete|truncate|drop|alter|create|grant|revoke|copy|call|do|set|reset|vacuum|lock|comment|refresh|perform|into|nextval|setval|set_config)\b/i, sql);
        assert.doesNotMatch(sql, /;/, 'una sola consulta por vez');
      }
    });

    test('el guion solo usa la lectura del ejecutor, nunca la orden que escribe', () => {
      assert.doesNotMatch(guion, /\baplicar\b/);
      assert.match(guion, /base\.leer\(enSoloLectura\(sql\)\)/);
    });

    test('un nombre de tabla raro no llega a la consulta', () => {
      const con = (tabla) => () => CONSULTAS.filas([{ tabla, conEstado: false }]);
      assert.throws(con('comunidad.aporte; drop table x'), /no es un nombre de tabla/);
      assert.throws(con('Comunidad.Aporte'), /no es un nombre de tabla/);
      assert.throws(con('comunidad."a b"'), /no es un nombre de tabla/);
      assert.throws(con(undefined), /no es un nombre de tabla/);
    });
  });

  describe('lo que cuenta', () => {
    test('en una base recién armada no hay nada de una persona, hay un solo instante y ninguna marca', async () => {
      const cuenta = await contar({ leer });
      assert.deepEqual(revisar(cuenta), []);
      assert.deepEqual(cuenta.sinLeer, []);
      assert.equal(cuenta.instantes, 1);
      assert.match(cuenta.instante, /^\d{16}$/);
      assert.equal(cuenta.copiadasDeLasGuias, 0);
      assert.equal(cuenta.marcasDeQuitado, 0);
      assert.deepEqual(cuenta.aportesPorOrigen, { contenido_inicial: 188 });
      assert.deepEqual(cuenta.filas['comunidad.aporte'], { total: 188, sinEliminar: 188 });
      assert.deepEqual(cuenta.filas['comunidad.participante'], { total: 0, sinEliminar: 0 });
      assert.deepEqual(cuenta.filas['control.cuenta'], { total: 0, sinEliminar: 0 });
      assert.deepEqual(cuenta.filas['nucleo.tenant'], { total: 0, sinEliminar: 0 });
    });

    test('el instante es el de la base, entero y en microsegundos', async () => {
      const cuenta = await contar({ leer });
      const [[deLaBase]] = await leerSinProteger("select to_char(min(publicado_en) at time zone 'UTC', 'YYYY-MM-DD\"T\"HH24:MI:SS.US\"Z\"') from comunidad.aporte");
      const micros = BigInt(cuenta.instante);
      const fecha = new Date(Number(micros / 1000n)).toISOString().replace(/\.\d{3}Z$/, '');
      assert.equal(`${fecha}.${String(micros % 1000000n).padStart(6, '0')}Z`, deLaBase);
    });

    test('la lista de lo que no escribe una persona es solo de la comunidad y no está vieja', async () => {
      const cuenta = await contar({ leer });
      for (const tabla of LO_QUE_NO_ESCRIBE_UNA_PERSONA) {
        assert.match(tabla, /^comunidad\./);
        assert.ok(tabla in cuenta.filas, `${tabla} ya no existe`);
      }
      assert.equal(new Set(LO_QUE_NO_ESCRIBE_UNA_PERSONA).size, LO_QUE_NO_ESCRIBE_UNA_PERSONA.length);
    });

    test('lo que la especificación pide en cero no está en esa lista', () => {
      // Perfiles con cuenta, participantes, lo publicado sin firma, «Me sirvió»,
      // seguimientos, consentimientos y textos retirados.
      const deUnaPersona = [
        'comunidad.perfil', 'comunidad.perfil_reservado', 'comunidad.participante', 'comunidad.sin_firma',
        'comunidad.visto_sin_firma', 'comunidad.marca', 'comunidad.marca_en_hilo', 'comunidad.conteo_de_aporte',
        'comunidad.respuesta_elegida', 'comunidad.seguimiento', 'comunidad.consentimiento_de_correo', 'comunidad.texto_retirado',
      ];
      for (const tabla of deUnaPersona) assert.ok(!LO_QUE_NO_ESCRIBE_UNA_PERSONA.includes(tabla), tabla);
    });

    test('cuenta todas las tablas, también una que nadie anotó, y esa cuenta como de una persona', async () => {
      await db.exec('create table comunidad.tabla_que_nadie_anoto (id int); insert into comunidad.tabla_que_nadie_anoto values (1), (2)');
      try {
        const cuenta = await contar({ leer });
        assert.deepEqual(cuenta.filas['comunidad.tabla_que_nadie_anoto'], { total: 2, sinEliminar: 2 });
        assert.deepEqual(revisar(cuenta), [
          'comunidad.tabla_que_nadie_anoto tiene 2 filas y tenía que tener 0: es de las que escribe una persona.',
        ]);
      } finally {
        await db.exec('drop table comunidad.tabla_que_nadie_anoto');
      }
    });

    test('si una persona escribió algo en la comunidad, es una falta que dice qué número falló', async () => {
      await sinDisparadores(`insert into comunidad.perfil (id, ${SELLOS.columnas}) values (gen_random_uuid(), ${SELLOS.valores})`);
      try {
        const cuenta = await contar({ leer });
        assert.deepEqual(revisar(cuenta), ['comunidad.perfil tiene 1 fila y tenía que tener 0: es de las que escribe una persona.']);
      } finally {
        await sinDisparadores('delete from comunidad.perfil');
      }
    });

    test('en la comunidad una fila eliminada también cuenta: tenía que dar cero', async () => {
      await sinDisparadores("insert into comunidad.perfil (id, creado_en, actualizado_en, version, estado) values (gen_random_uuid(), now(), now(), 1, 'eliminado')");
      try {
        const cuenta = await contar({ leer });
        assert.deepEqual(cuenta.filas['comunidad.perfil'], { total: 1, sinEliminar: 0 });
        assert.equal(revisar(cuenta).length, 1);
      } finally {
        await sinDisparadores('delete from comunidad.perfil');
      }
    });

    test('las cuentas del sistema anterior se informan y no frenan: dice cuántas filas hay y cuántas siguen sin olvidar', async () => {
      // Como quedaron las cuentas que olvidó la migración del 12-dic: la fila
      // sigue, vacía y en estado «eliminado».
      await db.exec("create table control.de_ensayo (id int, estado text); insert into control.de_ensayo values (1, 'eliminado'), (2, 'eliminado'), (3, 'activo')");
      try {
        const cuenta = await contar({ leer });
        assert.deepEqual(cuenta.filas['control.de_ensayo'], { total: 3, sinEliminar: 1 });
        assert.deepEqual(revisar(cuenta), []);
        assert.match(informe(cuenta, []), /^\| `control\.de_ensayo` \| 3 \| 1 \|$/m);
      } finally {
        await db.exec('drop table control.de_ensayo');
      }
    });

    test('las cuentas del proveedor se cuentan, no frenan, y se avisa si guardan algo', async () => {
      await db.exec(`
        create schema auth;
        create table auth.users (id uuid, email text);
        create table auth.audit_log_entries (id uuid, payload text, ip_address text);
        insert into auth.audit_log_entries values (gen_random_uuid(), 'alguien@example.com', '203.0.113.7');
      `);
      try {
        const cuenta = await contar({ leer });
        assert.deepEqual(cuenta.filas['auth.users'], { total: 0, sinEliminar: 0 });
        assert.deepEqual(cuenta.filas['auth.audit_log_entries'], { total: 1, sinEliminar: 1 });
        assert.deepEqual(revisar(cuenta), []);
        const texto = informe(cuenta, []);
        assert.match(texto, /^Para mirar: el proveedor de cuentas todavía guarda filas en `auth\.audit_log_entries`\.$/m);
        assert.doesNotMatch(texto, /Esta base no tiene las tablas del proveedor/);
        assert.doesNotMatch(texto, /alguien|example\.com|203\.0/);
      } finally {
        await db.exec('drop schema auth cascade');
      }
    });

    test('las tablas del proveedor que se miran son las que vació la migración que olvidó las cuentas', () => {
      const olvido = readFileSync(new URL('../../base-de-datos/migraciones/20261212010000_olvidar_las_cuentas_de_la_entrada_vieja.sql', import.meta.url), 'utf8');
      const borradas = [...olvido.matchAll(/delete from (auth\.[a-z_]+);/g)].map((m) => m[1]);
      assert.deepEqual([...TABLAS_DEL_PROVEEDOR].sort(), [...new Set(borradas)].sort());
    });

    test('una tabla de la comunidad que no se pudo leer es una falta: sin su número no se sabe si da cero', async () => {
      const cuenta = await sinPoderLeer('comunidad.perfil_reservado', () => contar({ leer }));
      assert.deepEqual(cuenta.sinLeer, ['comunidad.perfil_reservado']);
      assert.ok(!('comunidad.perfil_reservado' in cuenta.filas));
      assert.deepEqual(revisar(cuenta), ['comunidad.perfil_reservado no se pudo leer con esta conexión: sin ese número no se sabe si da 0.']);
    });

    test('una tabla de las cuentas que no se pudo leer no frena, y el resumen lo avisa', async () => {
      const cuenta = await sinPoderLeer('control.cuenta', () => contar({ leer }));
      assert.deepEqual(cuenta.sinLeer, ['control.cuenta']);
      assert.deepEqual(revisar(cuenta), []);
      assert.match(informe(cuenta, []), /^Para mirar: esta conexión no pudo leer `control\.cuenta`\.$/m);
    });

    test('una conversación escrita por una persona es una falta, aunque su tabla tenga filas del equipo', () => {
      const cuenta = { ...deFabrica(), aportesPorOrigen: { contenido_inicial: 188, comunidad: 3 } };
      assert.deepEqual(revisar(cuenta), ['Hay 3 conversaciones o respuestas escritas por una persona (origen «comunidad») y tenía que haber 0.']);
    });

    test('dos instantes de carga son una falta: las preguntas de ejemplo no nacieron juntas', async () => {
      await sinDisparadores("update comunidad.aporte set publicado_en = publicado_en + interval '1 second' where id = (select min(id::text)::uuid from comunidad.aporte)");
      try {
        const cuenta = await contar({ leer });
        assert.equal(cuenta.instantes, 2);
        assert.equal(cuenta.instante, null);
        assert.deepEqual(revisar(cuenta), ['Las preguntas de ejemplo tienen 2 instantes de carga distintos y se esperaba 1.']);
        assert.doesNotMatch(informe(cuenta, []), /en microsegundos/);
      } finally {
        await sinDisparadores("update comunidad.aporte set publicado_en = publicado_en - interval '1 second' where id = (select min(id::text)::uuid from comunidad.aporte)");
      }
    });

    test('ninguna pregunta de ejemplo también es una falta: cero instantes no es uno', () => {
      const cuenta = { ...deFabrica(), aportesPorOrigen: {}, instantes: 0, instante: null };
      assert.deepEqual(revisar(cuenta), ['Las preguntas de ejemplo tienen 0 instantes de carga distintos y se esperaba 1.']);
    });

    test('una marca de «quitado» no es una falta: se informa cuántas hay, no cuáles', async () => {
      await sinDisparadores(`insert into comunidad.copia_de_guia (pais_codigo, pregunta_del_sitio_id, quitada_en, ${SELLOS.columnas}) values ('PE', 'a51e0000-0000-4000-8000-00000000c0de', now(), ${SELLOS.valores})`);
      try {
        const cuenta = await contar({ leer });
        assert.equal(cuenta.copiadasDeLasGuias, 1);
        assert.equal(cuenta.marcasDeQuitado, 1);
        assert.deepEqual(revisar(cuenta), []);
        assert.match(informe(cuenta, []), /Preguntas copiadas: 1\. Marcas de «quitado»: 1\./);
        assert.doesNotMatch(informe(cuenta, []), /a51e0000/);
      } finally {
        await sinDisparadores('delete from comunidad.copia_de_guia');
      }
    });
  });

  describe('lo que deja escrito', () => {
    test('solo números y nombres de tablas: ningún texto de ninguna fila', async () => {
      const cuenta = await contar({ leer });
      const texto = informe(cuenta, revisar(cuenta));
      const [[deUnaFila]] = await leerSinProteger('select texto from comunidad.aporte where length(texto) > 30 limit 1');
      assert.ok(!texto.includes(deUnaFila.slice(0, 20)), 'el informe no lleva el texto de una conversación');
      // Cada renglón con datos es «nombre | número | número», o «origen | número».
      const renglones = texto.split('\n').filter((r) => r.startsWith('| ') && !r.startsWith('| ---') && !/^\| (Tabla \| Filas \| Sin eliminar|Origen \| Filas) \|$/.test(r));
      assert.ok(renglones.length > 60);
      for (const renglon of renglones) assert.match(renglon, /^\| `[a-z_]+(\.[a-z_0-9]+)?` \| \d+ \|( \d+ \|)?$/, renglon);
      // Y fuera de las tablas, solo las frases fijas.
      const frases = texto.split('\n').filter((r) => r !== '' && !r.startsWith('|') && !r.startsWith('#'));
      assert.deepEqual(frases, [
        'Sin faltas. Lo que una persona escribe en la comunidad da 0 y las preguntas de ejemplo nacieron en un solo instante.',
        'Las cuentas del sistema anterior se informan y no frenan la mudanza. «Sin eliminar» dice cuántas filas siguen sin olvidar.',
        'Esta base no tiene las tablas del proveedor de cuentas.',
        `Instantes de carga distintos: 1. El instante, en microsegundos: ${cuenta.instante}.`,
        'Preguntas copiadas: 0. Marcas de «quitado»: 0.',
      ]);
    });

    test('un origen que no tiene forma de código no se escribe: la cuenta se detiene', async () => {
      const conOrigenRaro = async (sql) => (sql === CONSULTAS.aportesPorOrigen ? [['Un texto de una fila', '1']] : leer(sql));
      await assert.rejects(contar({ leer: conOrigenRaro }), /no tiene forma de código/);
    });

    test('algo que no es un número no se escribe: la cuenta se detiene', async () => {
      const conTexto = async (sql) => (sql === CONSULTAS.delSitio ? [['un texto', '0']] : leer(sql));
      await assert.rejects(contar({ leer: conTexto }), /no es un número/);
      const sinFilas = async (sql) => (sql === CONSULTAS.instantes ? [] : leer(sql));
      await assert.rejects(contar({ leer: sinFilas }), /no es un número en los instantes de carga/);
    });

    test('sin faltas lo dice arriba; con faltas dice cuántas y que la mudanza se detiene', () => {
      assert.match(informe(deFabrica(), []), /^## La cuenta de la base vieja\n\nSin faltas\./);
      const conDos = { ...deFabrica(), instantes: 2, instante: null };
      assert.match(
        informe(conDos, revisar(conDos)),
        /^## La cuenta de la base vieja\n\n1 falta\. La mudanza se detiene y decide un administrador\.\n\n- Las preguntas de ejemplo tienen 2 instantes/,
      );
    });

    test('el texto no usa el punto medio como separador', () => {
      assert.doesNotMatch(informe(deFabrica(), []), /·/);
      assert.doesNotMatch(flujo, /·/);
    });
  });

  describe('cómo termina la corrida', () => {
    let carpeta;
    before(() => { carpeta = mkdtempSync(path.join(tmpdir(), 'contar-la-base-vieja-')); });
    after(() => rmSync(carpeta, { recursive: true, force: true }));

    // Una corrida con todo de mentira menos la cuenta: devuelve su código de
    // salida, lo que dijo y lo que dejó en el resumen de GitHub.
    async function corrida(nombre, lector) {
      const resumen = path.join(carpeta, `${nombre}.md`);
      const dicho = [];
      const errores = [];
      const codigo = await correr({
        entorno: { GITHUB_STEP_SUMMARY: resumen },
        leer: lector,
        decir: (t) => dicho.push(t),
        decirError: (t) => errores.push(t),
      });
      let escrito = '';
      try { escrito = readFileSync(resumen, 'utf8'); } catch { /* no dejó resumen */ }
      return { codigo, dicho: dicho.join('\n'), errores: errores.join('\n'), escrito };
    }

    test('sin faltas termina en verde y deja el resumen', async () => {
      const r = await corrida('verde', leer);
      assert.equal(r.codigo, 0);
      assert.equal(r.errores, '');
      assert.match(r.escrito, /^## La cuenta de la base vieja\n\nSin faltas\./);
      assert.equal(r.escrito, `${r.dicho}\n`);
    });

    test('con una falta termina en rojo, la dice en una frase y deja el resumen con los números', async () => {
      await sinDisparadores(`insert into comunidad.perfil (id, ${SELLOS.columnas}) values (gen_random_uuid(), ${SELLOS.valores})`);
      try {
        const r = await corrida('rojo', leer);
        assert.equal(r.codigo, 1);
        assert.match(r.errores, /✘ comunidad\.perfil tiene 1 fila y tenía que tener 0: es de las que escribe una persona\./);
        assert.match(r.escrito, /^1 falta\. La mudanza se detiene y decide un administrador\.$/m);
        assert.match(r.escrito, /^\| `comunidad\.perfil` \| 1 \| 1 \|$/m);
      } finally {
        await sinDisparadores('delete from comunidad.perfil');
      }
    });

    test('si no pudo contar termina en rojo y lo dice también en el resumen', async () => {
      const r = await corrida('sin-contar', leerSinProteger);
      assert.equal(r.codigo, 1);
      assert.match(r.errores, /No se pudo contar la base vieja: La conexión no es de solo lectura/);
      assert.match(r.escrito, /No se pudo contar la base vieja: La conexión no es de solo lectura/);
      assert.doesNotMatch(r.escrito, /Sin faltas/);
    });

    test('el guion, corrido de verdad sin la conexión, sale con código 1 y dice qué falta', () => {
      const r = spawnSync(process.execPath, [rutaDelGuion], { env: { PATH: process.env.PATH ?? '' }, encoding: 'utf8' });
      assert.equal(r.status, 1);
      assert.match(r.stderr, new RegExp(`Falta la variable ${VARIABLES.conexion}`));
      assert.equal(r.stdout, '');
    });
  });
});

// Una cuenta como la de una base recién armada, para las pruebas que no
// necesitan la base.
function deFabrica() {
  return {
    filas: {
      'comunidad.aporte': { total: 188, sinEliminar: 188 },
      'comunidad.hilo': { total: 132, sinEliminar: 132 },
      'comunidad.perfil': { total: 0, sinEliminar: 0 },
      'control.cuenta': { total: 0, sinEliminar: 0 },
    },
    sinLeer: [],
    aportesPorOrigen: { contenido_inicial: 188 },
    instantes: 1,
    instante: '1795988323726630',
    copiadasDeLasGuias: 0,
    marcasDeQuitado: 0,
  };
}
