// La copia de cada noche de la base de Talento (R9, T44; plan de R9, O y
// decisión 10). Lo que la distingue de las otras dos: se saca cada noche, no
// lleva los datos del padrón ni los de su carga, trae el esquema de pgmq (que la
// herramienta de Supabase deja fuera por creerlo suyo) y no trae lo que el
// guion del reloj vuelve a poner. El ensayo del flujo prueba el resto contra
// una base de verdad.

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { BASES, RELOJES } from '../configuracion.mjs';
import { basesDelReloj, consultaDeLaEstructura, esquemasDeLasMigraciones, estructuraDe, filasDeLaCopia, tablasQueNoDebeTraer, textosDeLasMigraciones } from '../copia.mjs';
import { argumentosDeLosDatos, consultaDeLaBase, leerLaBase } from '../copiar.mjs';

const RAIZ = fileURLToPath(new URL('../../../../', import.meta.url));
const migracionesDeTalento = () => textosDeLasMigraciones(RAIZ, BASES.talento.migraciones);

describe('RNF-PRI-04: la copia de Talento no lleva el padrón', () => {
  test('ni los bloques ni la carga: con solo los bloques fuera, la carga diría «vigente» con los bloques vacíos', () => {
    assert.deepEqual([...BASES.talento.sinDatos].sort(), ['control.padron_bloque', 'control.padron_carga']);
  });

  test('las dos tablas existen con ese nombre en las migraciones: si cambian de nombre, la prueba lo dice', () => {
    const textos = migracionesDeTalento().join('\n');
    for (const tabla of BASES.talento.sinDatos) {
      assert.match(textos, new RegExp(`create table ${tabla.replace('.', '\\.')} \\(`), tabla);
    }
  });

  test('la herramienta de Supabase recibe cada tabla que no se copia', () => {
    const args = argumentosDeLosDatos('talento');
    for (const tabla of [...BASES.talento.sinDatos, ...BASES.talento.datosDelGuion]) {
      const i = args.indexOf(tabla);
      assert.ok(i > 0 && args[i - 1] === '--exclude', tabla);
    }
    // Las otras dos bases no dejan nada fuera.
    assert.deepEqual(argumentosDeLosDatos('sistema'), ['--data-only', '--use-copy']);
  });

  test('si la copia trae una tabla que no debía, se nombra y no se guarda', () => {
    const filas = filasDeLaCopia('COPY "control"."padron_carga" ("id") FROM stdin;\n1\n\\.\nCOPY "empleo"."aviso" ("id") FROM stdin;\n\\.\n');
    assert.deepEqual(tablasQueNoDebeTraer(filas, BASES.talento.sinDatos), ['control.padron_carga']);
    assert.deepEqual(tablasQueNoDebeTraer(filas, []), []);
  });

  test('lo que el guion del reloj vuelve a poner no se copia: al restaurar, el reloj no despierta a nadie', () => {
    assert.deepEqual([...BASES.talento.datosDelGuion].sort(), ['cron.job', 'cron.job_run_details', 'net._http_response', 'net.http_request_queue']);
  });
});

describe('lo que trae la copia de Talento', () => {
  test('sus esquemas son los de sus migraciones, sin los que se borraron después ni el de las extensiones', () => {
    assert.deepEqual(
      esquemasDeLasMigraciones(['create schema a;', 'create schema trabajos;', 'drop schema if exists trabajos cascade;', 'create schema if not exists extensions;']),
      ['a', 'extensions'],
    );
    // Un esquema borrado que vuelve a nacer, vuelve a contar.
    assert.deepEqual(esquemasDeLasMigraciones(['create schema b;', 'DROP SCHEMA b;', 'create schema b;']), ['b']);
  });

  test('pgmq va aparte, antes del esquema: la herramienta de Supabase lo deja fuera por creerlo de la plataforma', () => {
    assert.deepEqual(BASES.talento.esquemasDeProveedor, ['pgmq']);
    assert.ok(BASES.talento.esquemas.includes('pgmq'), 'su forma se compara al restaurar');
    for (const base of ['sitio', 'sistema']) assert.deepEqual(BASES[base].esquemasDeProveedor, [], base);
  });

  test('la marca de Talento es suya: ni la del sistema ni la del sitio', () => {
    assert.equal(BASES.talento.proyecto, 'coddvisor-talento-comunidad');
    assert.equal(BASES.talento.marca, 'empleo.aviso');
    assert.equal(BASES.talento.secreto, 'CODDVISOR_COPIA_TALENTO_CONEXION');
  });
});

describe('la conexión de una base no se confunde con la de otra', () => {
  test('pregunta por las marcas de las otras bases que caen en esquemas que esta no tiene', () => {
    const sql = consultaDeLaBase('sistema');
    assert.match(sql, /'ajena', 'empleo\.aviso'/);
    assert.match(sql, /'ajena', 'sitio\.pedidos_contacto'/);
    // Talento también tiene control.migracion_aplicada (la marca del sistema):
    // no se le pregunta, porque el esquema control es suyo.
    assert.doesNotMatch(consultaDeLaBase('talento'), /'ajena', 'control\.migracion_aplicada'/);
    assert.match(consultaDeLaBase('talento'), /'ajena', 'sitio\.pedidos_contacto'/);
  });

  test('si la conexión del sistema llega a la base de Talento, se detiene y dice qué secreto revisar', () => {
    const filas = [['version', '17.12'], ['ve_todo', 'true'], ['marca', 'true'], ['ajena', 'empleo.aviso']];
    assert.throws(() => leerLaBase(filas, 'sistema'), /empleo\.aviso.*coddvisor-talento-comunidad.*CODDVISOR_COPIA_SISTEMA_CONEXION/s);
  });

  test('sin marcas ajenas sigue: la consulta solo nombra las que existen', () => {
    const filas = [['version', '17.12'], ['zona_horaria', 'UTC'], ['ve_todo', 'true'], ['marca', 'true'], ['tabla', 'nucleo.tenant']];
    assert.deepEqual(leerLaBase(filas, 'sistema'), { version: '17.12', zonaHoraria: 'UTC', tablas: ['nucleo.tenant'], sinColumnas: [] });
  });
});

describe('cuándo se copia cada base', () => {
  test('el reloj de cada base es uno de los relojes del flujo', () => {
    assert.equal(BASES.talento.reloj, 'diario');
    assert.equal(BASES.sitio.reloj, 'semanal');
    assert.equal(BASES.sistema.reloj, 'semanal');
    for (const { reloj } of Object.values(BASES)) assert.ok(Object.hasOwn(RELOJES, reloj), reloj);
  });

  test('el reloj de cada día copia solo Talento; el de cada semana, las otras dos; a mano, las tres', () => {
    const nombres = (reloj) => basesDelReloj(reloj).map((b) => b.base);
    assert.deepEqual(nombres(RELOJES.diario), ['talento']);
    assert.deepEqual(nombres(RELOJES.semanal), ['sitio', 'sistema']);
    assert.deepEqual(nombres(''), ['sitio', 'sistema', 'talento']);
    assert.deepEqual(basesDelReloj(RELOJES.diario), [{ base: 'talento', secreto: 'CODDVISOR_COPIA_TALENTO_CONEXION' }]);
  });

  test('un reloj que no se conoce no copia a ciegas: se detiene', () => {
    assert.throws(() => basesDelReloj('0 0 * * *'), /no es ninguno/);
  });
});

describe('la forma que se compara al restaurar', () => {
  // El ensayo de Talento lo encontró: el «when» de control.postulacion_vista.inmutable
  // vuelve de la copia con otros paréntesis, «((a OR b) OR c)» como «(a OR b OR c)»,
  // que es la misma regla. Igual que las restricciones.
  test('los disparadores se comparan sin sus paréntesis, como las restricciones', () => {
    const sql = consultaDeLaEstructura(['control']);
    assert.match(sql, /regexp_replace\(pg_catalog\.pg_get_triggerdef\(t\.oid\), '\[\(\)\]', '', 'g'\)/);
    assert.match(sql, /regexp_replace\(pg_catalog\.pg_get_constraintdef\(r\.oid\), '\[\(\)\]', '', 'g'\)/);
  });

  // El ensayo de Talento lo encontró el 23-dic-2026: con los nombres cortados a
  // 63 letras, dos reglas de control.correccion_del_identificador eran una, y la
  // que se comparaba cambiaba de una base a la otra.
  test('dos objetos de nombre largo se comparan por separado: ninguno tapa al otro', async () => {
    const db = new PGlite();
    try {
      await db.exec(`create schema copiada;
        create table copiada.una_tabla_con_un_nombre_bastante_largo (
          id integer constraint una_tabla_con_un_nombre_bastante_largo_primera check (id > 0)
            constraint una_tabla_con_un_nombre_bastante_largo_segunda check (id < 9));
        create function copiada.una_funcion(nombre_de_un_argumento_bastante_largo integer, otro integer) returns integer language sql as 'select 1';
        create function copiada.una_funcion(nombre_de_un_argumento_bastante_largo integer, otro text) returns integer language sql as 'select 2';`);
      const { rows } = await db.query(consultaDeLaEstructura(['copiada']), [], { rowMode: 'array' });
      const nombres = Object.keys(estructuraDe(rows));
      assert.equal(nombres.length, rows.length, 'dos objetos quedaron con el mismo nombre');
      assert.equal(nombres.filter((n) => n.startsWith('restriccion ')).length, 2);
      assert.equal(nombres.filter((n) => n.startsWith('cuerpo ')).length, 2);
    } finally {
      await db.close();
    }
  });
});
