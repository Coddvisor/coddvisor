// Los disparadores que están siempre encendidos y la restauración. La copia se
// carga «sin disparadores», pero uno «enable always» corre igual. Con una sola
// cuenta, la de Talento no se restauraba (22-dic-2026), y el ensayo no lo veía
// porque copiaba una base sin nadie. En un Postgres en memoria (PGlite), con los
// tres daños que hacían: rechazar la fila, crear otra y cambiar una fecha sin avisar.

import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { chmodSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { ARCHIVOS } from '../configuracion.mjs';
import { consultaDeLaEstructura, estructuraDe, estructurasQueNoCoinciden, separarLosSiempre } from '../copia.mjs';
import { restaurar } from '../restaurar.mjs';

// Como lo escribe pg_dump: cada disparador y, enseguida, si está siempre encendido.
const ESQUEMA = [
  'CREATE SCHEMA IF NOT EXISTS "copiada";',
  'CREATE TABLE IF NOT EXISTS "copiada"."alta" ("correo" "text", "vence" timestamp with time zone);',
  'CREATE TABLE IF NOT EXISTS "copiada"."cuenta" ("correo" "text", "creado_en" timestamp with time zone);',
  'CREATE TABLE IF NOT EXISTS "copiada"."direccion" ("correo" "text", "codigo" integer);',
  'CREATE OR REPLACE FUNCTION "copiada"."pide_alta"() RETURNS "trigger" LANGUAGE "plpgsql" AS $$',
  'begin',
  '  if not exists (select 1 from copiada.alta a where a.correo = new.correo and a.vence > now()) then',
  "    raise exception 'sin alta' using errcode = 'CV039';",
  '  end if;',
  '  return new;',
  'end',
  '$$;',
  'CREATE OR REPLACE FUNCTION "copiada"."sella"() RETURNS "trigger" LANGUAGE "plpgsql" AS $$',
  'begin new.creado_en := now(); return new; end',
  '$$;',
  'CREATE OR REPLACE FUNCTION "copiada"."pone_direccion"() RETURNS "trigger" LANGUAGE "plpgsql" AS $$',
  'begin insert into copiada.direccion values (new.correo, 1); return null; end',
  '$$;',
  'CREATE OR REPLACE TRIGGER "alta_vigente" BEFORE INSERT ON "copiada"."cuenta" FOR EACH ROW EXECUTE FUNCTION "copiada"."pide_alta"();',
  'ALTER TABLE "copiada"."cuenta" ENABLE ALWAYS TRIGGER "alta_vigente";',
  'CREATE OR REPLACE TRIGGER "direccion" AFTER INSERT ON "copiada"."cuenta" FOR EACH ROW EXECUTE FUNCTION "copiada"."pone_direccion"();',
  'ALTER TABLE "copiada"."cuenta" ENABLE ALWAYS TRIGGER "direccion";',
  'CREATE OR REPLACE TRIGGER "sello" BEFORE INSERT ON "copiada"."cuenta" FOR EACH ROW EXECUTE FUNCTION "copiada"."sella"();',
  'ALTER TABLE "copiada"."cuenta" ENABLE ALWAYS TRIGGER "sello";',
  'CREATE OR REPLACE TRIGGER "sin_siempre" BEFORE INSERT ON "copiada"."alta" FOR EACH ROW EXECUTE FUNCTION "copiada"."sella"();',
].join('\n');

// Una cuenta que entró hace tiempo y cuya alta ya venció.
const DATOS = `SET session_replication_role = replica;
insert into copiada.alta values ('ana@example.com', '2026-01-02T00:00:00Z');
insert into copiada.cuenta values ('ana@example.com', '2026-01-01T00:00:00Z');
insert into copiada.direccion values ('ana@example.com', 7);
RESET ALL;`;

const sinLaLinea = (disparador) => ESQUEMA.split('\n').filter((l) => !l.endsWith(`ENABLE ALWAYS TRIGGER "${disparador}";`)).join('\n');

describe('lo que hace un disparador siempre encendido al restaurar', () => {
  let db;
  beforeEach(() => { db = new PGlite(); });
  afterEach(() => db.close());

  const enUnaTransaccion = async (...partes) => {
    await db.exec('begin');
    try {
      for (const parte of partes) await db.exec(parte);
      await db.exec('commit');
    } catch (error) {
      await db.exec('rollback');
      throw error;
    }
  };
  const encendidos = async () =>
    (await db.query(`select tgname, tgenabled::text as modo from pg_trigger t where not tgisinternal order by 1`)).rows.map((r) => `${r.tgname} ${r.modo}`);
  const forma = async () => estructuraDe((await db.query(consultaDeLaEstructura(['copiada']), [], { rowMode: 'array' })).rows);

  test('con el esquema tal como viene, la cuenta no entra', async () => {
    await assert.rejects(enUnaTransaccion(ESQUEMA, DATOS), { code: 'CV039' });
  });

  test('y sin ese disparador, los otros agregan una fila y cambian la fecha sin avisar', async () => {
    await enUnaTransaccion(sinLaLinea('alta_vigente'), DATOS);
    assert.equal((await db.query('select * from copiada.direccion')).rows.length, 2);
    assert.notEqual((await db.query('select creado_en from copiada.cuenta')).rows[0].creado_en.toISOString(), '2026-01-01T00:00:00.000Z');
  });

  test('encendidos después de los datos, entra todo igual y cada uno queda como estaba', async () => {
    const { resto, siempre } = separarLosSiempre(ESQUEMA);
    await enUnaTransaccion(resto, DATOS, siempre);
    assert.deepEqual((await db.query('select * from copiada.direccion')).rows, [{ correo: 'ana@example.com', codigo: 7 }]);
    assert.equal((await db.query('select creado_en from copiada.cuenta')).rows[0].creado_en.toISOString(), '2026-01-01T00:00:00.000Z');
    assert.deepEqual(await encendidos(), ['alta_vigente A', 'direccion A', 'sello A', 'sin_siempre O']);
    // Y protegen de verdad: ni en modo réplica entra una cuenta sin alta.
    await assert.rejects(db.exec("set session_replication_role = replica; insert into copiada.cuenta values ('otra@example.com')"), { code: 'CV039' });
  });

  // Ninguna base tiene uno hoy. Los datos entran justamente en modo réplica: ahí corre.
  test('uno que solo corre en modo réplica tampoco cambia lo que se restaura', async () => {
    const { resto, siempre } = separarLosSiempre(ESQUEMA.replace('ENABLE ALWAYS TRIGGER "sello"', 'ENABLE REPLICA TRIGGER "sello"'));
    await enUnaTransaccion(resto, DATOS, siempre);
    assert.equal((await db.query('select creado_en from copiada.cuenta')).rows[0].creado_en.toISOString(), '2026-01-01T00:00:00.000Z');
    assert.deepEqual(await encendidos(), ['alta_vigente A', 'direccion A', 'sello R', 'sin_siempre O']);
  });

  test('si algo falla antes de encenderlos, no queda ninguna tabla sin su protección: no queda nada', async () => {
    const { resto, siempre } = separarLosSiempre(ESQUEMA);
    await assert.rejects(enUnaTransaccion(resto, DATOS, 'select 1 / 0', siempre));
    assert.equal((await db.query("select to_regnamespace('copiada') as esquema")).rows[0].esquema, null);
  });

  test('si uno quedara sin encender, la forma no coincide y lo nombra', async () => {
    await db.exec(ESQUEMA);
    const original = await forma();
    await db.exec('alter table copiada.cuenta enable trigger sello');
    assert.deepEqual(estructurasQueNoCoinciden(original, await forma()), ['disparador copiada.cuenta.sello']);
  });
});

describe('separarLosSiempre', () => {
  test('no toca el cuerpo de una función, ni lo que no enciende siempre un disparador', () => {
    const texto = [
      'ALTER TABLE ONLY "a"."con ""comillas""" ENABLE ALWAYS TRIGGER "t ""uno""";',
      'ALTER TABLE "a"."b" ENABLE REPLICA TRIGGER "solo_en_replica";',
      'ALTER TABLE "a"."b" ENABLE ROW LEVEL SECURITY;',
      'ALTER TABLE "a"."b" DISABLE TRIGGER "apagado";',
      'CREATE FUNCTION "a"."f"() RETURNS void LANGUAGE "plpgsql" AS $_$',
      'ALTER TABLE "a"."b" ENABLE ALWAYS TRIGGER "c";',
      '$_$;',
    ];
    const { resto, siempre } = separarLosSiempre(texto.join('\n'));
    assert.equal(siempre, `${texto[0]}\n${texto[1]}\n`);
    assert.equal(resto, texto.slice(2).join('\n'));
  });
});

// restaurar.mjs habla con psql: aquí, uno de mentira que anota lo que recibe.
describe('el orden de la restauración', () => {
  let carpeta;
  beforeEach(() => { carpeta = mkdtempSync(join(tmpdir(), 'coddvisor-restaurar-')); });
  afterEach(() => rmSync(carpeta, { recursive: true, force: true }));

  test('esquema, datos, disparadores siempre encendidos y dueños, en una sola transacción', () => {
    const anotado = join(carpeta, 'anotado.txt');
    const psql = join(carpeta, 'psql');
    writeFileSync(psql, `#!${process.execPath}
const { appendFileSync, readFileSync } = require('node:fs');
const a = process.argv.slice(2);
appendFileSync(${JSON.stringify(anotado)}, JSON.stringify({
  usuario: process.env.PGUSER,
  unaSola: a.includes('--single-transaction') && a.includes('ON_ERROR_STOP=1'),
  sql: a.flatMap((x, i) => a[i - 1] === '--file' ? [readFileSync(x, 'utf8')] : a[i - 1] === '--command' ? [x] : []).join('\\n'),
}) + '\\n');
`);
    chmodSync(psql, 0o700);
    writeFileSync(join(carpeta, ARCHIVOS.roles), '-- roles\n');
    writeFileSync(join(carpeta, ARCHIVOS.datos), DATOS);
    writeFileSync(join(carpeta, ARCHIVOS.esquemasDeProveedor), 'ALTER TABLE "pgmq"."q" ENABLE ALWAYS TRIGGER "de_la_cola";\n');
    writeFileSync(join(carpeta, ARCHIVOS.esquema), `${ESQUEMA}\nALTER FUNCTION "copiada"."sella"() OWNER TO "coddvisor_portero";\n`);
    const antes = readdirSync(carpeta).sort();
    const direccion = 'postgresql://postgres:x@localhost:1/postgres?sslmode=disable';
    restaurar({ carpeta, administrador: direccion, destino: direccion, esUnaBaseDePrueba: false, heredado: { PATH: carpeta } });

    const llamadas = readFileSync(anotado, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    assert.equal(llamadas.length, 1);
    assert.equal(llamadas[0].unaSola, true, 'si algo falla, se deshace todo');
    const { sql } = llamadas[0];
    const lugar = (texto) => { const i = sql.indexOf(texto); assert.ok(i >= 0, texto); return i; };
    const finDeLosDatos = lugar('RESET ALL;');
    assert.ok(lugar('CREATE OR REPLACE TRIGGER "sello"') < finDeLosDatos);
    for (const nombre of ['alta_vigente', 'direccion', 'sello', 'de_la_cola']) {
      const i = lugar(`ENABLE ALWAYS TRIGGER "${nombre}"`);
      assert.ok(i > finDeLosDatos, `${nombre} se enciende antes de los datos`);
      // Solo el dueño de la tabla puede encenderlo, y hasta aquí lo es postgres.
      assert.ok(i < lugar('OWNER TO "coddvisor_portero"'), nombre);
    }
    assert.deepEqual(readdirSync(carpeta).filter((a) => a !== 'anotado.txt').sort(), antes, 'no deja archivos sueltos');
  });
});
