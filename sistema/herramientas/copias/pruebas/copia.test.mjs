// Lo que decide la copia de respaldo (copia.mjs): qué trae, qué le falta, qué se
// destruye, qué se puede escribir en el registro público y con qué llaves se
// cifra. Sin base ni GitHub: el ensayo del flujo prueba lo demás.

import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { carpetaDelSitio } from '../../sitio.mjs';
import { BASES, ESQUEMAS_DE_LA_PLATAFORMA, LIMITES } from '../configuracion.mjs';
import {
  archivoDeLaCopia,
  consultaDeConteo,
  cualesSeDestruyen,
  esquemasDeLasMigraciones,
  estadoDeLasCopias,
  etiquetaDeLaCopia,
  filasDeLaCopia,
  leerDestinatarios,
  notasDeLaCopia,
  separarLosDuenos,
  estructurasQueNoCoinciden,
  tablaSql,
  tablasQueFaltan,
  tablasQueNoCoinciden,
  textoPublico,
  textosDeLasMigraciones,
  totalDeFilas,
  variablesDeLaPregunta,
} from '../copia.mjs';
import { consultaDeLaBase, leerLaBase } from '../copiar.mjs';

const SISTEMA = fileURLToPath(new URL('../../../', import.meta.url));

// Una llave pública de age con la forma correcta (no abre nada).
const BECH32 = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
const llave = (semilla) => `age1${Array.from({ length: 58 }, (_, i) => BECH32[(i * 7 + semilla) % 32]).join('')}`;

const COPIA = [
  'SET session_replication_role = replica;',
  'COPY "auth"."users" ("instance_id", "id", "email") FROM stdin;',
  '00000000-0000-0000-0000-000000000000\t1\tuna@persona.pe',
  '00000000-0000-0000-0000-000000000000\t2\totra@persona.pe',
  '\\.',
  '',
  'COPY "control"."migracion_aplicada" ("archivo", "huella") FROM stdin;',
  // Una fila cuyo texto es una barra y un punto: en COPY se escribe «\\.», no
  // es el final del bloque.
  '\\\\.\tabc',
  '\\.',
  'COPY "nucleo"."vacía" ("id") FROM stdin;',
  '\\.',
  'COPY "nucleo"."con ""comillas""" ("id") FROM stdin;',
  '1',
  '\\.',
  'RESET ALL;',
].join('\n');

describe('las filas que trae una copia', () => {
  test('cuenta una fila por línea de cada bloque, también las tablas vacías', () => {
    const filas = filasDeLaCopia(COPIA);
    assert.deepEqual([...filas], [
      ['auth.users', 2],
      ['control.migracion_aplicada', 1],
      ['nucleo.vacía', 0],
      ['nucleo.con "comillas"', 1],
    ]);
    assert.equal(totalDeFilas(filas), 4);
  });

  test('una copia cortada a mitad de una tabla no sirve', () => {
    const cortada = COPIA.slice(0, COPIA.indexOf('\\.\nRESET'));
    assert.throws(() => filasDeLaCopia(cortada), /cortada/);
  });

  test('una tabla que aparece dos veces no se suma: la copia está mal', () => {
    assert.throws(() => filasDeLaCopia(`${COPIA}\nCOPY "auth"."users" ("id") FROM stdin;\n\\.\n`), /dos veces/);
  });

  test('pide todas las tablas de la base, salvo las que Supabase deja fuera a propósito', () => {
    const filas = filasDeLaCopia(COPIA);
    assert.deepEqual(tablasQueFaltan(['auth.users', 'sitio.pedidos_contacto', 'auth.schema_migrations', 'sitio.pedidos_contacto'], filas, ['auth.schema_migrations']), ['sitio.pedidos_contacto']);
    assert.deepEqual(tablasQueFaltan(['auth.users'], filas), []);
  });

  test('compara la copia con lo restaurado y devuelve solo nombres, nunca cuántas filas', () => {
    const filas = new Map([['a.uno', 3], ['a.dos', 0], ['a.tres', 5]]);
    assert.deepEqual(tablasQueNoCoinciden(filas, new Map([['a.uno', 3], ['a.dos', 0], ['a.tres', 5]])), []);
    // Una fila de menos, una tabla que no se restauró y una que sobra.
    assert.deepEqual(tablasQueNoCoinciden(filas, new Map([['a.uno', 2], ['a.dos', 0], ['a.cuatro', 1]])), ['a.cuatro', 'a.tres', 'a.uno']);
  });

  test('cuenta las filas con los nombres entre comillas, también los que traen comillas', () => {
    assert.equal(tablaSql('nucleo.con "comillas"'), '"nucleo"."con ""comillas"""');
    assert.equal(tablaSql('auth.una.tabla'), '"auth"."una.tabla"');
    const sql = consultaDeConteo(['auth.users', "a.de o'brien"]);
    assert.match(sql, /select 'auth\.users', count\(\*\) from "auth"\."users"/);
    assert.match(sql, /select 'a\.de o''brien', count\(\*\) from "a"\."de o'brien"/);
    assert.match(sql, /union all/);
    assert.doesNotMatch(consultaDeConteo([]), /from/);
  });
});

describe('los esquemas que tiene que traer cada base', () => {
  test('salen de las migraciones de cada base: un esquema nuevo no queda fuera sin que se note', () => {
    // Las del sitio, de su copia (Coddvisor/web): es un acuerdo con el sitio.
    const raices = { 'Coddvisor/coddvisor': join(SISTEMA, '..'), 'Coddvisor/web': carpetaDelSitio() };
    for (const [base, { repositorio, migraciones, esquemas }] of Object.entries(BASES)) {
      assert.ok(Object.hasOwn(raices, repositorio), `${base}: no se sabe dónde está ${repositorio}`);
      // En el orden en que se aplican: un esquema que una posterior borra ya no cuenta.
      const textos = textosDeLasMigraciones(raices[repositorio], migraciones);
      assert.ok(textos.length > 0, `no hay migraciones de ${base}`);
      const propios = esquemasDeLasMigraciones(textos).filter((e) => !ESQUEMAS_DE_LA_PLATAFORMA.includes(e));
      assert.deepEqual([...esquemas].sort(), propios, `los esquemas de ${base} en configuracion.mjs no son los de sus migraciones`);
    }
  });

  // Las carpetas las reparte paquetes/base/bases.ts (paso 7 de las bases): si la
  // base pública suma una, la copia de Talento también tiene que leerla.
  test('las de Talento son las tres carpetas que llegan a la base pública, y ninguna del ERP', async () => {
    const { BASES: DESTINOS } = await import('../../../../paquetes/base/bases.ts');
    assert.deepEqual(BASES.talento.migraciones, DESTINOS['talento-comunidad'].carpetas.map((c) => `paquetes/base/${c}`));
  });

  test('junta las carpetas por la fecha del nombre, no por la carpeta', () => {
    const raiz = mkdtempSync(join(tmpdir(), 'coddvisor-copias-'));
    try {
      for (const [ruta, texto] of [['a/20270101000000_nace.sql', 'create schema uno;'], ['b/20270102000000_se_va.sql', 'drop schema uno;'], ['a/20270103000000_vuelve.sql', 'create schema dos;']]) {
        mkdirSync(join(raiz, ruta, '..'), { recursive: true });
        writeFileSync(join(raiz, ruta), texto);
      }
      writeFileSync(join(raiz, 'a/LEEME.md'), 'create schema no_cuenta;');
      assert.deepEqual(textosDeLasMigraciones(raiz, ['a', 'b']), ['create schema uno;', 'drop schema uno;', 'create schema dos;']);
    } finally {
      rmSync(raiz, { recursive: true, force: true });
    }
  });

  test('lee «create schema» con o sin «if not exists», en mayúsculas o minúsculas', () => {
    assert.deepEqual(esquemasDeLasMigraciones(['create schema nucleo;', 'CREATE SCHEMA IF NOT EXISTS sitio;', 'create schema nucleo;']), ['nucleo', 'sitio']);
  });

  test('cada base tiene su marca en uno de sus esquemas, y todas son distintas', () => {
    const marcas = Object.values(BASES).map((b) => b.marca);
    assert.equal(new Set(marcas).size, marcas.length);
    for (const { marca, esquemas } of Object.values(BASES)) assert.ok(esquemas.includes(marca.split('.')[0]), marca);
  });
});

describe('mirar la base antes de copiarla', () => {
  test('la consulta pregunta la versión, si quien copia ve todo, la marca y las tablas de los esquemas y de las cuentas', () => {
    const sql = consultaDeLaBase('sistema');
    assert.match(sql, /rolsuper or rolbypassrls/);
    assert.match(sql, /to_regclass\('control\.migracion_aplicada'\)/);
    assert.match(sql, /'nucleo'/);
    assert.match(sql, /'auth'/);
    assert.match(sql, /relkind = 'r'/);
    // Las tablas sin columnas se nombran aparte: pg_dump no escribe su bloque.
    assert.match(sql, /'sin_columnas'/);
  });

  test('se detiene si la conexión es de la otra base', () => {
    assert.throws(() => leerLaBase([['version', '17.12'], ['ve_todo', 'true'], ['marca', 'false']], 'sitio'), /no es de coddvisor-web.*CODDVISOR_COPIA_SITIO_CONEXION/s);
  });

  test('se detiene si quien copia no se salta la seguridad por fila: la copia saldría sin las filas de los negocios', () => {
    assert.throws(() => leerLaBase([['version', '17.12'], ['ve_todo', 'false'], ['marca', 'true']], 'sistema'), /seguridad por fila/);
  });

  test('devuelve la versión y las tablas', () => {
    assert.deepEqual(
      leerLaBase([['version', '17.12'], ['zona_horaria', 'UTC'], ['ve_todo', 'true'], ['marca', 'true'], ['tabla', 'nucleo.tenant'], ['sin_columnas', 'portero.marca'], ['tabla', 'auth.users']], 'sistema'),
      { version: '17.12', zonaHoraria: 'UTC', tablas: ['nucleo.tenant', 'auth.users'], sinColumnas: ['portero.marca'] },
    );
  });
});

describe('las llaves con que se cifra', () => {
  test('lee una llave por línea y salta las vacías, los comentarios y las repetidas', () => {
    assert.deepEqual(leerDestinatarios(`# la de la fundadora\n${llave(1)}\n\n  ${llave(2)}  \r\n${llave(1)}\n`), [llave(1), llave(2)]);
  });

  test('sin ninguna llave no se cifra, y no se copia', () => {
    assert.throws(() => leerDestinatarios(''), /ninguna llave/);
    assert.throws(() => leerDestinatarios(undefined), /ninguna llave/);
    assert.throws(() => leerDestinatarios('# solo un comentario'), /ninguna llave/);
  });

  test('una línea que no es una llave dice cuál es, sin repetirla', () => {
    const mala = 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIEjemplo';
    assert.throws(() => leerDestinatarios(`${llave(1)}\n${mala}`), (e) => /línea 2/.test(e.message) && !e.message.includes(mala));
    assert.throws(() => leerDestinatarios(`${llave(1)}x`), /línea 1/);
  });

  test('si alguien pegó una llave privada, se detiene, no la repite y dice que hay que cambiarla', () => {
    const privada = 'AGE-SECRET-KEY-1QQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQ';
    assert.throws(() => leerDestinatarios(`${llave(1)}\n${privada}`), (e) => /PRIVADA/.test(e.message) && /ya no es secreta/.test(e.message) && !e.message.includes(privada));
  });
});

describe('cómo se llama cada copia y cuáles se destruyen', () => {
  test('la etiqueta lleva la base y la hora UTC hasta el minuto', () => {
    const e = etiquetaDeLaCopia('sistema', new Date('2026-11-29T09:17:42Z'));
    assert.equal(e, 'sistema-20261129-0917');
    assert.equal(archivoDeLaCopia(e), 'coddvisor-sistema-20261129-0917.tar.gz.age');
  });

  const dia = (n) => new Date(Date.UTC(2026, 10, 29) - n * 86400000).toISOString();
  // A la medianoche: la de 56 días justos todavía se queda.
  const ahora = new Date('2026-11-29T00:00:00Z');
  const limites = { diasQueSeGuarda: 56, copiasQueNuncaSeDestruyen: 4 };

  const de = (base, d) => ({ etiqueta: etiquetaDeLaCopia(base, new Date(dia(d))), creada: dia(d) });

  test('destruye las de más de 56 días y deja las demás, también la de 56 justos', () => {
    const copias = [0, 7, 14, 21, 28, 35, 42, 49, 56, 63, 70].map((d) => de('sistema', d));
    assert.deepEqual(cualesSeDestruyen(copias, 'sistema', ahora, limites), [de('sistema', 63).etiqueta, de('sistema', 70).etiqueta]);
  });

  test('nunca destruye las cuatro más nuevas, aunque sean viejas: si el flujo dejó de correr, la vieja es mejor que ninguna', () => {
    const copias = [100, 107, 114, 121, 128].map((d) => de('sistema', d));
    assert.deepEqual(cualesSeDestruyen(copias, 'sistema', ahora, limites), [de('sistema', 128).etiqueta]);
  });

  test('solo mira las de su base con la forma exacta, y no destruye lo que no puede fechar', () => {
    const copias = [
      de('sitio', 200),
      de('sistema', 0), de('sistema', 1), de('sistema', 2), de('sistema', 3),
      { etiqueta: 'sistema-20260101-0000', creada: 'ayer' },
      // Hechas a mano o de otra cosa: viejas, pero no son de este programa.
      { etiqueta: 'sistema-v1', creada: dia(300) },
      { etiqueta: 'sistema-manual-prueba', creada: dia(300) },
      { etiqueta: 'sistemas-20260101-0000', creada: dia(300) },
      { etiqueta: 'sistema-20260101-0000-copia', creada: dia(300) },
    ];
    assert.deepEqual(cualesSeDestruyen(copias, 'sistema', ahora, limites), []);
    assert.deepEqual(cualesSeDestruyen(copias, 'sitio', ahora, { ...limites, copiasQueNuncaSeDestruyen: 1 }), []);
  });

  test('los límites de verdad son razonables, y unos límites rotos no destruyen nada', () => {
    assert.ok(LIMITES.diasQueSeGuarda >= 7, 'una copia semanal tiene que durar al menos una semana');
    assert.ok(LIMITES.copiasQueNuncaSeDestruyen >= 2);
    assert.throws(() => cualesSeDestruyen([], 'sistema', ahora, { diasQueSeGuarda: 0, copiasQueNuncaSeDestruyen: 4 }), /al menos/);
    assert.throws(() => cualesSeDestruyen([], 'sistema', ahora, { diasQueSeGuarda: 56, copiasQueNuncaSeDestruyen: 0 }), /al menos/);
  });
});

describe('lo que se puede escribir en el registro público', () => {
  test('tapa lo que va entre comillas, los correos, las direcciones con contraseña y las llaves largas', () => {
    const error = [
      'psql:datos.sql:42: ERROR:  invalid input syntax for type uuid: "maria@tienda.pe"',
      "DETAIL:  Key (correo)=('juan.perez@gmail.com') already exists.",
      'could not connect to postgresql://postgres.abc:MiClave123@aws-0-sa-east-1.pooler.supabase.com:5432/postgres',
      'token ghp_0123456789abcdefghijABCDEFGHIJ0123456789 rechazado',
      'correo suelto: ana@coddvisor.com',
    ].join('\n');
    const publico = textoPublico(error, 10);
    for (const secreto of ['maria@tienda.pe', 'juan.perez', 'MiClave123', 'postgres.abc', 'ghp_0123456789', 'ana@coddvisor.com']) {
      assert.ok(!publico.includes(secreto), `se ve ${secreto}`);
    }
    assert.match(publico, /ERROR:  invalid input syntax for type uuid: «…»/);
    assert.match(publico, /«dirección»@aws-0-sa-east-1/);
  });

  test('quita las líneas de detalle de Postgres y tapa lo que va entre paréntesis o acentos graves', () => {
    const error = [
      'ERROR:  23505',
      'DETAIL:  Key (dni)=(45871236) already exists.',
      '2026-11-29 UTC [62] postgres@postgres CONTEXT:  COPY u, line 1: "2\tjuan.perez@gmail.com"',
      'STATEMENT:  insert into sitio.pedidos values (7)',
      'ERROR:  new row violates check constraint',
      'Failing row contains (7, Juan Pérez, 987654321, null).',
      'clave duplicada: Key (correo)=(una@persona.pe)',
      'valor `Juan Pérez` no válido',
    ].join('\n');
    const publico = textoPublico(error, 20);
    for (const secreto of ['45871236', 'juan.perez', 'Juan Pérez', '987654321', 'una@persona.pe', 'sitio.pedidos values']) {
      assert.ok(!publico.includes(secreto), `se ve ${secreto}`);
    }
    assert.match(publico, /ERROR:  23505/);
    assert.match(publico, /Key \(correo\)=\(«…»\)/);
  });

  test('muestra solo las últimas líneas, y corta las muy largas', () => {
    const publico = textoPublico(`${'x'.repeat(30)} ${'y '.repeat(200)}\nuno\ndos\ntres\n\n`, 2);
    assert.equal(publico, 'dos\ntres');
    assert.ok(textoPublico('a '.repeat(300), 1).length <= 201);
    assert.equal(textoPublico(undefined, 3), '');
  });
});

describe('las notas de cada copia y si las copias están encendidas', () => {
  test('las notas llevan las dos huellas y cuántas filas, sin ningún dato de nadie', () => {
    const notas = notasDeLaCopia({
      base: 'sitio', proyecto: 'coddvisor-web', creada: '2026-11-29T09:17:00.000Z', archivo: 'coddvisor-sitio-20261129-0917.tar.gz.age',
      bytes: 2 * 1024 * 1024, huellaCifrada: 'a'.repeat(64), huellaDelContenido: 'b'.repeat(64), destinatarios: 2,
      tablas: 30, filas: 1234, versionDeLaBase: '17.12', herramienta: 'copias de Coddvisor abc, 2.108.0',
    });
    assert.match(notas, /a{64}/);
    assert.match(notas, /b{64}/);
    assert.match(notas, /30 tablas y 1234 filas/);
    assert.match(notas, /2\.00 MB/);
    assert.match(notas, /2 llaves/);
  });

  test('apagadas sin nada, encendidas con todo, y a medias con una parte (y dice qué falta)', () => {
    assert.deepEqual(estadoDeLasCopias({ A: '', B: undefined }), { estado: 'apagadas', faltan: ['A', 'B'] });
    assert.deepEqual(estadoDeLasCopias({ A: 'x', B: 'y' }), { estado: 'encendidas', faltan: [] });
    assert.deepEqual(estadoDeLasCopias({ B: '  ', A: 'x', C: '' }), { estado: 'a medias', faltan: ['B', 'C'] });
  });

  test('si falta la conexión, dice el nombre del secreto que la llena en el entorno «copias», no el de la variable', () => {
    const entorno = { CODDVISOR_COPIA_CONEXION: '', CODDVISOR_COPIA_TOKEN: 'cargado' };
    const valores = variablesDeLaPregunta(['CODDVISOR_COPIA_CONEXION=CODDVISOR_COPIA_TALENTO_CONEXION', 'CODDVISOR_COPIA_TOKEN'], entorno);
    assert.deepEqual(valores, { CODDVISOR_COPIA_TALENTO_CONEXION: '', CODDVISOR_COPIA_TOKEN: 'cargado' });
    assert.deepEqual(estadoDeLasCopias(valores), { estado: 'a medias', faltan: ['CODDVISOR_COPIA_TALENTO_CONEXION'] });
    // Cada base muestra su propio secreto.
    for (const { secreto } of Object.values(BASES)) {
      const { faltan } = estadoDeLasCopias(variablesDeLaPregunta([`CODDVISOR_COPIA_CONEXION=${secreto}`, 'CODDVISOR_COPIA_TOKEN'], entorno));
      assert.deepEqual(faltan, [secreto]);
    }
  });

  test('una etiqueta vacía no esconde la variable: se muestra su propio nombre', () => {
    assert.deepEqual(variablesDeLaPregunta(['A=', 'B'], { A: 'x' }), { A: 'x', B: undefined });
  });
});

describe('los dueños se apartan para el final de la restauración', () => {
  test('aparta los cambios de dueño a los roles de Coddvisor, de toda clase de objeto, y deja los de postgres', () => {
    const texto = [
      'CREATE SCHEMA IF NOT EXISTS "portero";',
      'ALTER SCHEMA "portero" OWNER TO "postgres";',
      'ALTER FUNCTION "portero"."abrir"("p" "uuid", "q" bigint) OWNER TO "coddvisor_portero";',
      'ALTER TABLE "control"."cuenta" OWNER TO "postgres";',
      'ALTER SEQUENCE "nucleo"."serie" OWNER TO coddvisor_libros;',
      'ALTER MATERIALIZED VIEW "nucleo"."vista" OWNER TO "coddvisor_libros";',
      'ALTER TYPE "nucleo"."estado" OWNER TO "con ""comillas""";',
      'GRANT ALL ON FUNCTION "portero"."abrir"("p" "uuid", "q" bigint) TO "coddvisor_app";',
    ].join('\n');
    const { resto, duenos, roles } = separarLosDuenos(texto);
    assert.deepEqual(roles, ['coddvisor_libros', 'coddvisor_portero', 'con "comillas"']);
    assert.equal(duenos.trim().split('\n').length, 4);
    assert.ok(!resto.includes('OWNER TO "coddvisor'));
    assert.match(resto, /ALTER SCHEMA "portero" OWNER TO "postgres";/);
    assert.match(resto, /ALTER TABLE "control"\."cuenta" OWNER TO "postgres";/);
    assert.match(resto, /^GRANT ALL ON FUNCTION/m);
  });

  test('no toca lo que está dentro del cuerpo de una función, con $$ o con $_$', () => {
    const texto = [
      'CREATE FUNCTION "a"."f"() RETURNS void LANGUAGE "plpgsql" AS $_$',
      'begin',
      'ALTER FUNCTION "a"."g"() OWNER TO "coddvisor_portero";',
      'end',
      '$_$;',
      'CREATE FUNCTION "a"."h"() RETURNS integer LANGUAGE "sql" AS $$select 1$$;',
      'ALTER FUNCTION "a"."h"() OWNER TO "coddvisor_identidad";',
    ].join('\n');
    const { resto, duenos, roles } = separarLosDuenos(texto);
    assert.deepEqual(roles, ['coddvisor_identidad']);
    assert.match(resto, /begin\nALTER FUNCTION "a"\."g"\(\) OWNER TO "coddvisor_portero";\nend/);
    assert.equal(duenos, 'ALTER FUNCTION "a"."h"() OWNER TO "coddvisor_identidad";\n');
  });

  test('la forma compara dueños y permisos, y devuelve solo los nombres que cambiaron', () => {
    const original = { 'funcion portero.abrir()': 'coddvisor_portero coddvisor_app=X/coddvisor_portero definidor=true', 'esquema portero': 'postgres postgres=UC/postgres' };
    assert.deepEqual(estructurasQueNoCoinciden(original, { ...original }), []);
    assert.deepEqual(estructurasQueNoCoinciden(original, { 'esquema portero': 'postgres postgres=UC/postgres', 'funcion portero.abrir()': 'coddvisor_portero  definidor=true', 'tipo nucleo.otro': 'postgres ' }), ['funcion portero.abrir()', 'tipo nucleo.otro']);
  });
});
