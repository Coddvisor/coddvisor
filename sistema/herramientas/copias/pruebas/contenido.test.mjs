// Lo restaurado se compara fila por fila con la copia, no solo por cuántas filas
// hay. Un disparador que cambia una fecha al restaurar deja la misma cantidad de
// filas: así, veinte sellos habrían cambiado fechas y versiones sin que nadie lo
// notara (22-dic-2026).

import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { ARCHIVOS } from '../configuracion.mjs';
import { contenidoDeLaCopia, huellaDeLasFilas } from '../copia.mjs';
import { consultaDeLaBase, leerLaBase } from '../copiar.mjs';
import { ajustesDeLectura, exigirQueCoincida, restaurarYComparar } from '../restaurar.mjs';

const CUENTAS = [
  'ana@example.com\t2026-01-01 00:00:00+00\t3',
  'luis@example.com\t2026-02-01 00:00:00+00\t1',
];
const DATOS = [
  'SET session_replication_role = replica;',
  'COPY "control"."cuenta" ("correo", "creado_en", "version") FROM stdin;',
  ...CUENTAS,
  '\\.',
  'COPY "control"."nota" ("texto") FROM stdin;',
  '',
  '\\.',
  'COPY "control"."vacia" ("id") FROM stdin;',
  '\\.',
  'RESET ALL;',
].join('\n');

describe('la huella de las filas de una tabla', () => {
  test('el orden no importa: Postgres no lo promete', () => {
    assert.equal(huellaDeLasFilas([...CUENTAS].reverse()), huellaDeLasFilas(CUENTAS));
  });

  test('una fecha, una fila repetida o una fila vacía sí la cambian', () => {
    const original = huellaDeLasFilas(CUENTAS);
    assert.notEqual(huellaDeLasFilas([CUENTAS[0].replace('2026-01-01', '2026-12-22'), CUENTAS[1]]), original);
    assert.notEqual(huellaDeLasFilas([...CUENTAS, CUENTAS[0]]), original);
    assert.notEqual(huellaDeLasFilas(['']), huellaDeLasFilas([]));
  });

  test('de cada tabla de la copia, su huella y las columnas que trae', () => {
    const contenido = contenidoDeLaCopia(DATOS);
    assert.deepEqual([...contenido.keys()], ['control.cuenta', 'control.nota', 'control.vacia']);
    assert.deepEqual(contenido.get('control.cuenta'), { deDonde: '"control"."cuenta" ("correo", "creado_en", "version")', huella: huellaDeLasFilas(CUENTAS) });
    assert.equal(contenido.get('control.nota').huella, huellaDeLasFilas(['']));
  });
});

// Un sello de verdad en un Postgres en memoria: lo que hacía el programa anterior.
test('un sello que corre al restaurar deja las mismas filas y otra huella', async () => {
  const db = new PGlite();
  try {
    await db.exec(`set timezone = 'UTC';
      create schema control;
      create table control.cuenta (correo text, creado_en timestamptz, version integer);
      create function control.sella() returns trigger language plpgsql as $$ begin new.version := 1; return new; end $$;
      create trigger sello before insert on control.cuenta for each row execute function control.sella();`);
    const cargar = async () => {
      await db.exec(`truncate control.cuenta; set session_replication_role = replica;
        insert into control.cuenta values ${CUENTAS.map((f) => `('${f.split('\t').join("', '")}')`).join(', ')}; reset session_replication_role;`);
      const { blob } = await db.query(`copy "control"."cuenta" ("correo", "creado_en", "version") to '/dev/blob'`);
      return (await blob.text()).split('\n').slice(0, -1);
    };
    const { huella } = contenidoDeLaCopia(DATOS).get('control.cuenta');
    assert.equal(huellaDeLasFilas(await cargar()), huella);
    await db.exec('alter table control.cuenta enable always trigger sello');
    const conSello = await cargar();
    assert.equal(conSello.length, CUENTAS.length, 'contar filas no lo ve');
    assert.notEqual(huellaDeLasFilas(conSello), huella);
  } finally {
    await db.close();
  }
});

// La herramienta de Supabase corre pg_dump con --quote-all-identifier, y así un
// valor que es el nombre de un objeto (la configuración de búsqueda de
// comunidad.aporte) sale entre comillas: "spanish". Leído sin ese ajuste sale
// spanish, y la copia del sistema no se habría guardado nunca (22-dic-2026).
test('un valor que nombra un objeto se lee entre comillas, como lo escribe la copia', async () => {
  const db = new PGlite();
  try {
    await db.exec("create schema comunidad; create table comunidad.busqueda (configuracion regconfig); insert into comunidad.busqueda values ('spanish');");
    await db.exec(ajustesDeLectura('UTC'));
    const { blob } = await db.query(`copy "comunidad"."busqueda" ("configuracion") to '/dev/blob'`);
    assert.equal(await blob.text(), '"spanish"\n');
  } finally {
    await db.close();
  }
});

// restaurar.mjs habla con psql: aquí, uno de mentira que responde lo que tendría
// la base restaurada.
describe('restaurarYComparar', () => {
  let carpeta;
  beforeEach(() => { carpeta = mkdtempSync(join(tmpdir(), 'coddvisor-contenido-')); });
  afterEach(() => rmSync(carpeta, { recursive: true, force: true }));

  function comparar(cuentas, conteo = {}) {
    const restaurada = { cuenta: `${cuentas.join('\n')}\n`, nota: '\n', vacia: '' };
    const psql = join(carpeta, 'psql');
    writeFileSync(psql, `#!${process.execPath}
const { appendFileSync } = require('node:fs');
const sql = process.argv.slice(2).filter((x, i, a) => a[i - 1] === '--command').join('\\n');
appendFileSync(${JSON.stringify(join(carpeta, 'anotado.txt'))}, sql + '\\n');
const tablas = ${JSON.stringify(restaurada)};
const m = /COPY "control"\\."(\\w+)" \\(.*\\) TO STDOUT/.exec(sql);
if (m) process.stdout.write(tablas[m[1]]);
else if (sql.includes('count(*) from "control"')) process.stdout.write('control.cuenta\\t2\\ncontrol.nota\\t1\\ncontrol.vacia\\t0\\n');
`);
    chmodSync(psql, 0o700);
    writeFileSync(join(carpeta, ARCHIVOS.roles), '');
    writeFileSync(join(carpeta, ARCHIVOS.esquema), '');
    writeFileSync(join(carpeta, ARCHIVOS.datos), DATOS);
    writeFileSync(join(carpeta, ARCHIVOS.conteo), JSON.stringify({ tablas: { 'control.cuenta': 2, 'control.nota': 1, 'control.vacia': 0 }, esquemasDeLaEstructura: ['control'], estructura: {}, ...conteo }));
    const direccion = 'postgresql://postgres:x@localhost:1/postgres?sslmode=disable';
    return restaurarYComparar({ carpeta, administrador: direccion, destino: direccion, esUnaBaseDePrueba: false, heredado: { PATH: carpeta } });
  }
  const anotado = () => readFileSync(join(carpeta, 'anotado.txt'), 'utf8');

  test('con las mismas filas, en otro orden, está entera', () => {
    const resultado = comparar([...CUENTAS].reverse());
    assert.deepEqual(resultado.malas, []);
    exigirQueCoincida(resultado);
  });

  test('un solo sello cambiado se nota, se nombra la tabla y no se dice ninguna fila', () => {
    const resultado = comparar([CUENTAS[0].replace(/3$/, '1'), CUENTAS[1]]);
    assert.deepEqual(resultado.malas, ['control.cuenta']);
    assert.throws(() => exigirQueCoincida(resultado), (e) => /1 tabla sin las mismas filas: control\.cuenta/.test(e.message) && !e.message.includes('example.com'));
  });

  test('lee las fechas en la zona horaria de la base copiada, que es como están escritas en la copia', () => {
    comparar(CUENTAS, { zonaHoraria: 'America/Lima' });
    assert.match(anotado(), /set timezone = 'America\/Lima'/i);
  });

  test('lee con los mismos ajustes con que se escribió la copia', () => {
    comparar(CUENTAS);
    assert.ok(anotado().includes(ajustesDeLectura('UTC')));
  });

  test('una copia de antes no dice su zona: es la de Supabase, UTC', () => {
    comparar(CUENTAS);
    assert.match(anotado(), /set timezone = 'UTC'/i);
  });
});

test('la copia anota la zona horaria de la base', () => {
  assert.match(consultaDeLaBase('talento'), /select 'zona_horaria', current_setting\('TimeZone'\)/);
  const filas = [['version', '17.12'], ['zona_horaria', 'UTC'], ['ve_todo', 'true'], ['marca', 'true']];
  assert.equal(leerLaBase(filas, 'talento').zonaHoraria, 'UTC');
});
