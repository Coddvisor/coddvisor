// Lo que se publica de una pregunta de las guías: la base entrega lo mismo que muestra la página.
//
// La página arma la firma con servidor/firma.js (firmaTexto); la base, con sitio.pregunta_publica
// y la tabla sitio.tamanos. Estas pruebas exigen que digan lo mismo: si una cambia sin la otra,
// fallan. Leen como anon, igual que el sitio, sobre la base de prueba (PGlite) con todas las
// migraciones. El equipo, en cambio, sigue viendo la firma tal como se guardó.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { baseNueva, como, conColaborador, ID_SOPORTE } from './apoyo.mjs';
import { firmaTexto, tamanos } from '../servidor/firma.js';
import { AVISO_VERSION } from '../servidor/privacidad.js';

const RUTA = '/herramientas/cts/';
const CAMPOS = ['firma_nombre', 'firma_rol', 'rubro', 'region', 'tamano'];
const LLAVES_PUBLICAS = ['id', 'texto', 'sin_firma', 'firma_nombre', 'firma_rol', 'rubro', 'region', 'tamano',
  'respuesta', 'respondida_en', 'publicada_en', 'tambien'];
const FIRMA_COMPLETA = { firma_nombre: 'Rosa', firma_rol: 'duena', rubro: 'bodega', region: 'arequipa' };

const anon = (db, sql, params = []) => como(db, 'anon', `SELECT ${sql} AS r`, params).then((x) => x.rows[0].r);
const equipo = (db, sql, params = []) =>
  como(db, 'authenticated', `SELECT ${sql} AS r`, params, { usuario: ID_SOPORTE }).then((x) => x.rows[0].r);

const idDe = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const claveDe = (n) => 'enlace-propio-de-prueba-'.padEnd(40, 'k') + n;
const guardadas = async (db) =>
  new Map((await db.query('SELECT id, sin_firma, firma_nombre, firma_rol, rubro, region, tamano FROM sitio.preguntas')).rows
    .map((g) => [g.id, g]));

// Una base con el equipo y sin los topes del día: algunas pruebas guardan decenas de preguntas en
// la misma guía.
async function baseConEquipo() {
  const db = await baseNueva();
  await conColaborador(db);
  await db.exec(`UPDATE sitio.ajustes SET valor = '1000' WHERE clave IN ('preguntas_por_dia', 'preguntas_por_dia_pagina');
                 UPDATE sitio.ajustes SET valor = '100' WHERE clave = 'preguntas_por_guia'`);
  return db;
}

// Guarda la pregunta como lo hace el sitio. Si `responder`, el equipo la responde y queda publicada.
async function preguntar(db, n, firma, { responder = true } = {}) {
  await anon(db, 'public.sitio_registrar_pregunta($1)', [{
    id: idDe(n), clave: claveDe(n), ruta: RUTA, texto: `Pregunta de prueba número ${n}, sobre la CTS de mi ayudante.`,
    aviso_version: AVISO_VERSION, ...firma }]);
  if (responder) await equipo(db, 'public.sitio_responder_pregunta($1, $2)', [idDe(n), 'Respuesta de prueba.']);
}

// ---------- Lo que entrega la base a cualquiera ----------

test('sin firma, la base no publica nada de quien preguntó: ni el rubro, ni la región, ni el tamaño', async () => {
  const db = await baseConEquipo();
  await preguntar(db, 1, { ...FIRMA_COMPLETA, sin_firma: true, tamano: '2-5' });
  const [p] = await anon(db, 'public.sitio_preguntas_publicadas($1)', [RUTA]);
  assert.equal(p.sin_firma, true);
  for (const campo of CAMPOS) assert.equal(p[campo], null, campo);
  assert.equal(p.respuesta, 'Respuesta de prueba.', 'la pregunta y su respuesta sí se publican');
  // Lo que se guardó no cambia: el equipo lo usa para responder mejor.
  const g = (await db.query('SELECT rubro, region, tamano FROM sitio.preguntas')).rows[0];
  assert.deepEqual({ ...g }, { rubro: 'bodega', region: 'arequipa', tamano: '2-5' });
});

test('un tamaño que la página no muestra no sale de la base, aunque la pregunta lleve firma', async () => {
  const db = await baseConEquipo();
  const codigos = [...tamanos.map((t) => t.codigo), 'no-existe'];
  for (const [n, tamano] of codigos.entries()) await preguntar(db, n + 1, { ...FIRMA_COMPLETA, tamano });
  const publicas = await anon(db, 'public.sitio_preguntas_publicadas($1)', [RUTA]);
  for (const [n, tamano] of codigos.entries()) {
    const p = publicas.find((x) => x.id === idDe(n + 1));
    const seMuestra = tamanos.some((t) => t.codigo === tamano && t.muestra);
    assert.equal(p.tamano, seMuestra ? tamano : null, `tamaño ${tamano}`);
    assert.equal(p.rubro, 'bodega', 'el resto de la firma sí se publica');
    assert.equal(p.region, 'arequipa');
  }
  assert.ok(tamanos.some((t) => !t.muestra), 'firma.js todavía esconde algún tamaño: la prueba lo cubre');
});

test('la base publica un dato de la firma solo si la página lo muestra, en toda combinación', async () => {
  const db = await baseConEquipo();
  const descripciones = [{}, { firma_nombre: 'Rosa' }, { firma_rol: 'duena' }, { rubro: 'bodega' }, { region: 'arequipa' }, FIRMA_COMPLETA];
  const casos = [false, true].flatMap((sin_firma) => descripciones.flatMap((d) =>
    [null, ...tamanos.map((t) => t.codigo), 'no-existe'].map((tamano) => ({ ...d, sin_firma, tamano }))));
  for (const [n, firma] of casos.entries()) await preguntar(db, n + 1, firma);

  const publicas = await anon(db, 'public.sitio_preguntas_publicadas($1)', [RUTA]);
  const g = await guardadas(db);
  assert.equal(publicas.length, casos.length);
  for (const p of publicas) {
    const guardada = g.get(p.id);
    const caso = JSON.stringify(guardada);
    assert.deepEqual(Object.keys(p).sort(), [...LLAVES_PUBLICAS].sort(), 'nunca el correo, el enlace ni quién respondió');
    // La página se ve igual con lo que entrega la base que con lo que se guardó...
    assert.deepEqual(firmaTexto(p), firmaTexto(guardada), caso);
    // ...y la base no entrega nada que la página no muestre: un dato sale solo si quitarlo cambia la firma.
    for (const campo of CAMPOS) {
      const seMuestra = JSON.stringify(firmaTexto(guardada)) !== JSON.stringify(firmaTexto({ ...guardada, [campo]: null }));
      assert.equal(p[campo], seMuestra ? guardada[campo] : null, `${campo} en ${caso}`);
    }
  }
});

test('la tabla de tamaños de la base dice lo mismo que servidor/firma.js', async () => {
  const db = await baseNueva();
  const porCodigo = (a, b) => (a[0] < b[0] ? -1 : 1);
  const base = (await db.query('SELECT codigo, es_visible FROM sitio.tamanos')).rows.map((t) => [t.codigo, t.es_visible]);
  assert.deepEqual(base.sort(porCodigo), tamanos.map((t) => [t.codigo, t.muestra]).sort(porCodigo),
    'si cambia qué tamaño se publica, cambie servidor/firma.js y sitio.tamanos en la misma solicitud');
});

test('el enlace propio de quien preguntó tampoco trae la firma', async () => {
  const db = await baseConEquipo();
  await preguntar(db, 1, { ...FIRMA_COMPLETA, sin_firma: true, tamano: '16+' });
  const [mia] = await anon(db, 'public.sitio_mis_preguntas($1)', [[claveDe(1)]]);
  assert.equal(mia.respuesta, 'Respuesta de prueba.');
  for (const campo of CAMPOS) assert.ok(!(campo in mia), campo);
});

test('desde fuera no se leen la tabla de tamaños ni la firma guardada', async () => {
  const db = await baseNueva();
  for (const papel of ['anon', 'authenticated']) {
    await assert.rejects(como(db, papel, 'SELECT * FROM sitio.tamanos'), /permission denied/, `${papel} lee sitio.tamanos`);
    await assert.rejects(como(db, papel, 'SELECT sitio.firma_guardada(NULL::sitio.preguntas)'), /permission denied/,
      `${papel} llama a sitio.firma_guardada`);
  }
});

// ---------- Lo que ve el equipo ----------

test('el equipo sigue viendo la firma guardada, también la de una pregunta sin firma y el tamaño que no se publica', async () => {
  const db = await baseConEquipo();
  await preguntar(db, 1, { ...FIRMA_COMPLETA, sin_firma: true, tamano: '6-15' });
  await preguntar(db, 2, { ...FIRMA_COMPLETA, tamano: '16+' });
  await preguntar(db, 3, { ...FIRMA_COMPLETA, sin_firma: true, tamano: '2-5' }, { responder: false });
  await preguntar(db, 4, { ...FIRMA_COMPLETA, tamano: '16+' });
  await equipo(db, `public.sitio_archivar_pregunta($1, 'repetida')`, [idDe(4)]);

  const panel = await equipo(db, 'public.sitio_preguntas_equipo()');
  const vistas = [...panel.nuevas, ...panel.publicadas, ...panel.archivadas];
  assert.equal(vistas.length, 4);
  for (const [id, guardada] of await guardadas(db)) {
    const v = vistas.find((x) => x.id === id);
    for (const campo of CAMPOS) assert.equal(v[campo], guardada[campo], `${campo} de la pregunta ${id}`);
  }
  // Lo de cada lista sigue llegando como antes.
  assert.equal(panel.nuevas[0].pidio_aviso, false);
  assert.ok(panel.publicadas.every((x) => x.respondida_por === 'soporte@coddvisor.com'));
  assert.equal(panel.archivadas[0].motivo, 'repetida');
});
