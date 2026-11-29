// Las preguntas de las guías para la comunidad: todas las publicadas, de a páginas, con lo mismo
// que muestra la página (migración 20261129020000). Leen como anon, igual que la copia de la
// comunidad, sobre la base de prueba (PGlite) con todas las migraciones.
//
// Y el orden: en la base del sitio, la del sello y la del aviso de tope del libro todavía no están
// aplicadas. Esta migración se puede aplicar antes que ellas; la última prueba la aplica en ese
// orden y exige que la base quede igual que con los archivos por nombre.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { readFileSync, readdirSync } from 'node:fs';
import { baseNueva, como, conColaborador, ID_SOPORTE } from './apoyo.mjs';
import { AVISO_VERSION } from '../servidor/privacidad.js';

const MIGRACION = '20261129020000_sitio_preguntas_para_la_comunidad.sql';
const LLAVES = ['id', 'texto', 'sin_firma', 'firma_nombre', 'firma_rol', 'rubro', 'region', 'tamano',
  'respuesta', 'respondida_en', 'publicada_en', 'tambien', 'ruta', 'cambiada_en'].sort();

const anon = (db, sql, params = []) => como(db, 'anon', `SELECT ${sql} AS r`, params).then((x) => x.rows[0].r);
const equipo = (db, sql, params = []) =>
  como(db, 'authenticated', `SELECT ${sql} AS r`, params, { usuario: ID_SOPORTE }).then((x) => x.rows[0].r);
const pagina = (db, despues = null) => anon(db, 'public.sitio_preguntas_para_la_comunidad($1)', [despues]);

const idDe = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const claveDe = (n) => 'enlace-propio-de-prueba-'.padEnd(40, 'k') + n;

// Una pregunta guardada como lo hace el sitio y, si se pide, respondida o archivada por el equipo.
async function pregunta(db, n, { ruta = '/blog/remype/', sinFirma = false, estado = 'publicada', correo = null } = {}) {
  const firma = sinFirma ? { sin_firma: true, rubro: 'bodega', region: 'arequipa', tamano: '2-5' }
    : { firma_nombre: 'Rosa', firma_rol: 'duena', rubro: 'bodega', region: 'arequipa', tamano: '2-5' };
  await anon(db, 'public.sitio_registrar_pregunta($1)', [{
    id: idDe(n), clave: claveDe(n), ruta, texto: `¿Qué pasa con mi ayudante número ${n} si me inscribo en el REMYPE?`,
    aviso_version: AVISO_VERSION, correo, ...firma }]);
  if (estado !== 'nueva') await equipo(db, 'public.sitio_responder_pregunta($1, $2)', [idDe(n), `Respuesta del equipo a la pregunta ${n}.`]);
  if (estado === 'archivada') await equipo(db, 'public.sitio_archivar_pregunta($1, $2)', [idDe(n), 'datos_personales']);
}

async function baseConPreguntas() {
  const db = await baseNueva();
  await conColaborador(db);
  await db.exec(`UPDATE sitio.ajustes SET valor = '1000' WHERE clave IN ('preguntas_por_dia', 'preguntas_por_dia_pagina')`);
  return db;
}

// Recorre todas las páginas, como la copia.
async function todas(db) {
  const vistas = [];
  let despues = null;
  for (let i = 0; i < 100; i += 1) {
    const p = await pagina(db, despues);
    vistas.push(...p.preguntas);
    if (p.siguiente === null) return { vistas, paginas: i + 1 };
    despues = p.siguiente;
  }
  throw new Error('La lista no terminó.');
}

test('sin preguntas publicadas, una página vacía y sin siguiente', async () => {
  const db = await baseConPreguntas();
  assert.deepEqual(await pagina(db), { preguntas: [], siguiente: null });
});

test('recorre todas las publicadas de todas las guías, cada una una vez, de a páginas del tamaño del ajuste', async () => {
  const db = await baseConPreguntas();
  await db.exec(`UPDATE sitio.ajustes SET valor = '2' WHERE clave = 'preguntas_por_pagina_de_la_comunidad'`);
  for (let n = 1; n <= 5; n += 1) await pregunta(db, n, { ruta: n % 2 ? '/blog/remype/' : '/herramientas/cts/' });
  await pregunta(db, 6, { estado: 'nueva' });
  await pregunta(db, 7, { estado: 'archivada' });
  const { vistas, paginas } = await todas(db);
  assert.equal(paginas, 3);
  assert.deepEqual(vistas.map((q) => q.id), [1, 2, 3, 4, 5].map(idDe), 'ni la que espera respuesta ni la archivada');
  assert.deepEqual(vistas.map((q) => q.ruta), ['/blog/remype/', '/herramientas/cts/', '/blog/remype/', '/herramientas/cts/', '/blog/remype/']);
});

test('más de las 20 por guía que muestra la página', async () => {
  const db = await baseConPreguntas();
  for (let n = 1; n <= 25; n += 1) await pregunta(db, n);
  assert.equal((await anon(db, 'public.sitio_preguntas_publicadas($1)', ['/blog/remype/'])).length, 20);
  assert.equal((await todas(db)).vistas.length, 25);
});

test('cada pregunta trae lo mismo que la página y su ruta: nunca el correo ni quién respondió', async () => {
  const db = await baseConPreguntas();
  await pregunta(db, 1, { correo: 'rosa@ejemplo.com' });
  await pregunta(db, 2, { sinFirma: true });
  const [con, sin] = (await pagina(db)).preguntas;
  const [enLaPagina] = (await anon(db, 'public.sitio_preguntas_publicadas($1)', ['/blog/remype/'])).filter((q) => q.id === idDe(1));
  assert.deepEqual(Object.keys(con).sort(), LLAVES);
  const { ruta, cambiada_en: cambiada, ...loDeLaPagina } = con;
  assert.ok(cambiada >= con.publicada_en);
  assert.equal(ruta, '/blog/remype/');
  assert.deepEqual(loDeLaPagina, enLaPagina);
  assert.deepEqual([sin.firma_nombre, sin.firma_rol, sin.rubro, sin.region, sin.tamano], [null, null, null, null, null]);
  assert.ok(!JSON.stringify(con).includes('rosa@ejemplo.com'));
  assert.ok(!JSON.stringify(con).includes('soporte@coddvisor.com'));
});

test('«cambiada_en» sube con cada cambio del equipo: corregir la pregunta o editar la respuesta', async () => {
  const db = await baseConPreguntas();
  await pregunta(db, 1);
  const marca = async () => (await pagina(db)).preguntas[0].cambiada_en;
  const primera = await marca();
  await db.query(`INSERT INTO sitio.preguntas_cambios (pregunta_id, en, quien, accion) VALUES ($1, now() + interval '1 minute', 'soporte@coddvisor.com', 'corregir_pregunta')`, [idDe(1)]);
  const despues = await marca();
  assert.ok(despues > primera, 'una corrección mueve la marca');
});

test('la lee anon, como el sitio; el tamaño de la página no se cambia desde Configuración', async () => {
  const db = await baseConPreguntas();
  const { rows: [r] } = await db.query(`SELECT has_function_privilege('anon', 'public.sitio_preguntas_para_la_comunidad(uuid)', 'execute') AS anon,
                                               has_function_privilege('authenticated', 'public.sitio_preguntas_para_la_comunidad(uuid)', 'execute') AS autenticado`);
  assert.deepEqual(r, { anon: true, autenticado: false });
  const { rows: [a] } = await db.query(`SELECT minimo, maximo FROM sitio.ajustes WHERE clave = 'preguntas_por_pagina_de_la_comunidad'`);
  assert.deepEqual(a, { minimo: null, maximo: null });
});

// ---------------------------------------------------------------------------------------------
// El orden con las del libro de reclamaciones
// ---------------------------------------------------------------------------------------------
const CARPETA = new URL('../supabase/migraciones/', import.meta.url);
const SELLO = '20261129000000_sitio_libro_sello.sql';
const AVISO = '20261129010000_sitio_libro_aviso_de_tope.sql';

// Cómo quedó la base: cada función con su definición y sus permisos, cada tabla con sus columnas,
// sus reglas, sus permisos y sus disparadores, y los ajustes.
async function foto(db) {
  const q = async (sql) => (await db.query(sql)).rows;
  return {
    funciones: await q(`SELECT p.oid::regprocedure::text AS f, pg_get_functiondef(p.oid) AS d, p.proacl::text AS acl
                          FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
                         WHERE n.nspname IN ('sitio', 'public') ORDER BY 1`),
    columnas: await q(`SELECT table_schema, table_name, column_name, data_type, is_nullable, column_default
                         FROM information_schema.columns WHERE table_schema IN ('sitio', 'public') ORDER BY 1, 2, 3`),
    reglas: await q(`SELECT conrelid::regclass::text AS t, conname, pg_get_constraintdef(oid) AS d FROM pg_constraint
                      WHERE connamespace IN ('sitio'::regnamespace, 'public'::regnamespace) ORDER BY 1, 2`),
    tablas: await q(`SELECT c.oid::regclass::text AS t, c.relacl::text AS acl FROM pg_class c
                      WHERE c.relnamespace IN ('sitio'::regnamespace, 'public'::regnamespace) AND c.relkind IN ('r', 'v') ORDER BY 1`),
    disparadores: await q(`SELECT tgrelid::regclass::text AS t, tgname, pg_get_triggerdef(oid) AS d FROM pg_trigger
                            WHERE NOT tgisinternal ORDER BY 1, 2`),
    ajustes: await q(`SELECT clave, valor, minimo, maximo FROM sitio.ajustes ORDER BY clave`),
  };
}

// La base con las migraciones en el orden dado, como baseNueva.
async function baseEnOrden(archivos) {
  const db = new PGlite({ extensions: { pgcrypto } });
  const minimo = readFileSync(new URL('./apoyo.mjs', import.meta.url), 'utf8').match(/const SUPABASE_MINIMO = `([\s\S]*?)`;/)[1];
  await db.exec(minimo);
  for (const archivo of archivos) {
    await db.exec(readFileSync(new URL(archivo, CARPETA), 'utf8').replace(/^(CREATE|DROP) EXTENSION[^\n]*pg_net[^\n]*$/gm, ''));
  }
  return db;
}

test('aplicada antes que la del sello y la del aviso de tope, la base queda igual que por nombre', async () => {
  const porNombre = readdirSync(CARPETA).filter((a) => a.endsWith('.sql')).sort();
  assert.ok(porNombre.includes(SELLO) && porNombre.includes(AVISO) && porNombre.includes(MIGRACION));
  // El orden real de la base: todo lo aplicado, después esta, y al final las dos del libro.
  const comoEnLaBase = [...porNombre.filter((a) => a !== SELLO && a !== AVISO && a <= MIGRACION && a !== MIGRACION),
    MIGRACION, SELLO, AVISO, ...porNombre.filter((a) => a > MIGRACION)];
  assert.notDeepEqual(comoEnLaBase, porNombre);
  const [a, b] = [await baseEnOrden(porNombre), await baseEnOrden(comoEnLaBase)];
  assert.deepEqual(await foto(b), await foto(a));
});
