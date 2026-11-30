// Las preguntas de las guías para la comunidad: todas las publicadas, de a páginas, con lo mismo
// que muestra la página (migraciones 20261129020000 y 20261129030000), y solo las de quien leyó un
// aviso de privacidad que lo decía (20261129040000). Leen como anon, igual que la copia de la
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
const pagina = (db, despues = null, desde = null) => anon(db, 'public.sitio_preguntas_para_la_comunidad($1, $2)', [despues, desde]);

const idDe = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const claveDe = (n) => 'enlace-propio-de-prueba-'.padEnd(40, 'k') + n;

// Una pregunta guardada como lo hace el sitio y, si se pide, respondida o archivada por el equipo.
async function pregunta(db, n, { ruta = '/blog/remype/', sinFirma = false, estado = 'publicada', correo = null, aviso = AVISO_VERSION } = {}) {
  const firma = sinFirma ? { sin_firma: true, rubro: 'bodega', region: 'arequipa', tamano: '2-5' }
    : { firma_nombre: 'Rosa', firma_rol: 'duena', rubro: 'bodega', region: 'arequipa', tamano: '2-5' };
  await anon(db, 'public.sitio_registrar_pregunta($1)', [{
    id: idDe(n), clave: claveDe(n), ruta, texto: `¿Qué pasa con mi ayudante número ${n} si me inscribo en el REMYPE?`,
    aviso_version: aviso, correo, ...firma }]);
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
async function todas(db, desde = null) {
  const vistas = [];
  let despues = null;
  for (let i = 0; i < 100; i += 1) {
    const p = await pagina(db, despues, desde);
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
  await db.exec(`UPDATE sitio.ajustes SET valor = '100' WHERE clave = 'preguntas_por_pagina_de_la_comunidad'`);
  for (let n = 1; n <= 205; n += 1) await pregunta(db, n, { ruta: n % 2 ? '/blog/remype/' : '/herramientas/cts/' });
  await pregunta(db, 206, { estado: 'nueva' });
  await pregunta(db, 207, { estado: 'archivada' });
  const { vistas, paginas } = await todas(db);
  assert.equal(paginas, 3);
  assert.deepEqual(vistas.map((q) => q.id), Array.from({ length: 205 }, (_, i) => idDe(i + 1)), 'ni la que espera respuesta ni la archivada');
  assert.equal(vistas[1].ruta, '/herramientas/cts/');
});

test('el tamaño de la página se topa entre 100 y 2000, diga lo que diga el ajuste', async () => {
  const db = await baseConPreguntas();
  for (let n = 1; n <= 101; n += 1) await pregunta(db, n);
  for (const valor of ['0', '-5', '1', 'abc', '3.0', '2147483647', '99999999999']) {
    await db.query(`UPDATE sitio.ajustes SET valor = $1 WHERE clave = 'preguntas_por_pagina_de_la_comunidad'`, [valor]);
    const p = await pagina(db);
    assert.ok([100, 101].includes(p.preguntas.length), `con «${valor}» trae ${p.preguntas.length}`);
  }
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

test('la marca sube con cada cambio de lo que se publica, la pone la base y nunca baja', async () => {
  const db = await baseConPreguntas();
  await pregunta(db, 1);
  const marca = async () => (await pagina(db)).preguntas[0].cambiada_en;
  const marcas = [await marca()];
  await equipo(db, 'public.sitio_corregir_pregunta($1, $2)', [idDe(1), 'Una pregunta corregida, sin el dato que traía.']);
  marcas.push(await marca());
  await equipo(db, 'public.sitio_responder_pregunta($1, $2)', [idDe(1), 'Otra respuesta del equipo, corregida.']);
  marcas.push(await marca());
  await anon(db, 'public.sitio_a_mi_tambien($1)', [idDe(1)]);
  assert.equal(await marca(), marcas.at(-1), '«A mí también me pasa» no la mueve');
  await db.exec(`UPDATE sitio.tamanos SET es_visible = false WHERE codigo = '2-5'`);
  marcas.push(await marca());
  assert.equal((await pagina(db)).preguntas[0].tamano, null, 'el tamaño que ya no se publica');
  // Un cambio hecho por fuera del panel también la mueve: la pone la base.
  await db.query(`UPDATE sitio.preguntas SET respuesta = 'Corregida por una migración.' WHERE id = $1`, [idDe(1)]);
  marcas.push(await marca());
  for (let i = 1; i < marcas.length; i += 1) assert.ok(marcas[i] > marcas[i - 1], `el cambio ${i} subió la marca`);
  // Archivar y devolver también la suben, aunque mientras está archivada no sale.
  await equipo(db, 'public.sitio_archivar_pregunta($1, $2)', [idDe(1), 'datos_personales']);
  assert.deepEqual((await pagina(db)).preguntas, []);
  await equipo(db, 'public.sitio_archivar_pregunta($1, $2)', [idDe(1), null]);
  assert.ok(await marca() > marcas.at(-1));
  // Nadie la baja a mano, ni sola ni junto con otro cambio (migración 20261129030000).
  const antesDeBajarla = await marca();
  await db.query(`UPDATE sitio.preguntas SET cambiada_en = '2020-01-01' WHERE id = $1`, [idDe(1)]);
  assert.ok(await marca() >= antesDeBajarla, "sola no la baja");
  await db.query(`UPDATE sitio.preguntas SET cambiada_en = '2020-01-01', texto = 'Otro texto de la pregunta, más largo.' WHERE id = $1`, [idDe(1)]);
  assert.ok(new Date(await marca()) > new Date('2026-01-01'));
});

test('con «cambiadas desde», trae entero solo lo que cambió; de lo demás, el id, la marca y «A mí también me pasa»', async () => {
  const db = await baseConPreguntas();
  for (let n = 1; n <= 3; n += 1) await pregunta(db, n);
  const [{ cambiada_en: desde }] = (await db.query(`SELECT max(cambiada_en)::text AS cambiada_en FROM sitio.preguntas`)).rows;
  await equipo(db, 'public.sitio_corregir_pregunta($1, $2)', [idDe(2), 'La pregunta dos, corregida por el equipo.']);
  const { preguntas } = await pagina(db, null, desde);
  assert.deepEqual(preguntas.map((q) => 'texto' in q), [false, true, false]);
  assert.deepEqual(Object.keys(preguntas[0]).sort(), ['cambiada_en', 'id', 'tambien']);
  assert.deepEqual(Object.keys(preguntas[2]).sort(), ['cambiada_en', 'id', 'tambien']);
  assert.equal(preguntas[1].texto, 'La pregunta dos, corregida por el equipo.');
});

test('lo que viaja liviano trae su «A mí también me pasa» de ahora, aunque la marca no se mueva', async () => {
  // «A mí también me pasa» no mueve la marca: si lo liviano no lo trajera, la comunidad lo dejaría
  // congelado en lo que tenía la primera copia (migración 20261129030000).
  const db = await baseConPreguntas();
  await pregunta(db, 1);
  const [{ cambiada_en: desde }] = (await db.query(`SELECT max(cambiada_en)::text AS cambiada_en FROM sitio.preguntas`)).rows;
  for (let i = 0; i < 3; i += 1) await anon(db, 'public.sitio_a_mi_tambien($1)', [idDe(1)]);
  const { preguntas: [liviana] } = await pagina(db, null, desde);
  assert.deepEqual(Object.keys(liviana).sort(), ['cambiada_en', 'id', 'tambien']);
  assert.equal(liviana.tambien, 3);
  const { preguntas: [entera] } = await pagina(db, null, null);
  assert.equal(entera.tambien, 3);
  assert.equal(entera.cambiada_en, liviana.cambiada_en);
});

test('solo viajan las preguntas de quien leyó un aviso que dice que se publican en la comunidad', async () => {
  // Hasta la versión 2026-11-29.2, el aviso decía «debajo de la guía» y nada de la comunidad
  // (migración 20261129040000). Esas preguntas se quedan en su guía. Una versión con otra forma no viaja.
  const db = await baseConPreguntas();
  const versiones = ['2026-11-26', '2026-11-28.3', '2026-11-29', '2026-11-29.2', 'otra cosa', '2026-11-29.x', '2026-11-29.',
    AVISO_VERSION, '2026-11-29.10', '2026-12-01'];
  for (const [i, aviso] of versiones.entries()) await pregunta(db, i + 1, { aviso });
  const viajan = [8, 9, 10].map(idDe);
  assert.deepEqual((await todas(db)).vistas.map((q) => q.id), viajan, 'enteras');
  const [{ cambiada_en: desde }] = (await db.query(`SELECT max(cambiada_en)::text AS cambiada_en FROM sitio.preguntas`)).rows;
  assert.deepEqual((await pagina(db, null, desde)).preguntas.map((q) => q.id), viajan, 'livianas');
  // En su guía siguen todas, como se le dijo a cada persona.
  assert.equal((await anon(db, 'public.sitio_preguntas_publicadas($1)', ['/blog/remype/'])).length, versiones.length);
});

test('el aviso que rige hoy dice que las preguntas se publican también en la comunidad', async () => {
  // Si la versión de servidor/privacidad.js no pasa la regla de la base, las preguntas nuevas no
  // llegarían a la comunidad; si la página dejara de decirlo, viajarían sin que se lo dijera.
  const db = await baseNueva();
  const { rows: [r] } = await db.query('SELECT sitio.aviso_dice_la_comunidad($1) AS dice', [AVISO_VERSION]);
  assert.equal(r.dice, true, `la versión ${AVISO_VERSION}`);
  const aviso = readFileSync(new URL('../src/pages/privacidad.astro', import.meta.url), 'utf8');
  assert.match(aviso, /comunidad\.coddvisor\.com/);
  assert.match(aviso, /id="comunidad"/);
});

test('la lee anon, como el sitio; el tamaño de la página tiene su rango', async () => {
  const db = await baseConPreguntas();
  const firma = 'public.sitio_preguntas_para_la_comunidad(uuid, timestamptz)';
  const { rows: [r] } = await db.query(`SELECT has_function_privilege('anon', $1, 'execute') AS anon,
                                               has_function_privilege('authenticated', $1, 'execute') AS autenticado`, [firma]);
  assert.deepEqual(r, { anon: true, autenticado: false });
  const { rows: [a] } = await db.query(`SELECT minimo, maximo FROM sitio.ajustes WHERE clave = 'preguntas_por_pagina_de_la_comunidad'`);
  assert.deepEqual(a, { minimo: 100, maximo: 2000 });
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
    comentarios: await q(`SELECT 'pg_class' AS clase, c.oid::regclass::text AS o, d.objsubid, d.description FROM pg_description d
                           JOIN pg_class c ON c.oid = d.objoid AND d.classoid = 'pg_class'::regclass
                          WHERE c.relnamespace IN ('sitio'::regnamespace, 'public'::regnamespace)
                          UNION ALL
                         SELECT 'pg_proc', p.oid::regprocedure::text, d.objsubid, d.description FROM pg_description d
                           JOIN pg_proc p ON p.oid = d.objoid AND d.classoid = 'pg_proc'::regclass
                          WHERE p.pronamespace IN ('sitio'::regnamespace, 'public'::regnamespace) ORDER BY 1, 2, 3`),
    indices: await q(`SELECT schemaname, tablename, indexname, indexdef FROM pg_indexes WHERE schemaname IN ('sitio', 'public') ORDER BY 1, 2, 3`),
    politicas: await q(`SELECT schemaname, tablename, policyname, cmd, roles::text, qual, with_check FROM pg_policies ORDER BY 1, 2, 3`),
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
  // El orden real de la base: todo lo demás, también las de la comunidad, y al final las dos del libro.
  const comoEnLaBase = [...porNombre.filter((a) => a !== SELLO && a !== AVISO), SELLO, AVISO];
  assert.notDeepEqual(comoEnLaBase, porNombre);
  const [a, b] = [await baseEnOrden(porNombre), await baseEnOrden(comoEnLaBase)];
  assert.deepEqual(await foto(b), await foto(a));
});
