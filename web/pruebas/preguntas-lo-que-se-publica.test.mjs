// Lo que se publica de una pregunta de las guías: la base entrega lo mismo que muestra la página.
//
// La página arma la firma con servidor/firma.js (firmaTexto); la base, con sitio.pregunta_publica
// y la tabla sitio.tamanos (migración 20261129003000). Estas pruebas exigen que digan lo mismo: si
// una cambia sin la otra, fallan. Leen como anon, igual que el sitio, sobre la base de prueba
// (PGlite) con todas las migraciones. El panel del equipo, en cambio, recibe lo mismo que antes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { baseNueva, como, conColaborador, ID_SOPORTE } from './apoyo.mjs';
import { codigoValido, firmaTexto, tamanos } from '../servidor/firma.js';
import { AVISO_VERSION } from '../servidor/privacidad.js';

const MIGRACION = '20261129003000_sitio_preguntas_lo_que_se_publica.sql';
const RUTA = '/herramientas/cts/';
const CAMPOS = ['firma_nombre', 'firma_rol', 'rubro', 'region', 'tamano'];
const LLAVES_PUBLICAS = ['id', 'texto', 'sin_firma', 'firma_nombre', 'firma_rol', 'rubro', 'region', 'tamano',
  'respuesta', 'respondida_en', 'publicada_en', 'tambien'];
const FIRMA_COMPLETA = { firma_nombre: 'Rosa', firma_rol: 'duena', rubro: 'bodega', region: 'arequipa' };
// Un código que firma.js no tiene: el formulario no lo ofrece, pero la base solo revisa su forma.
const DESCONOCIDO = 'no-existe';
const TAMANOS = [null, ...tamanos.map((t) => t.codigo), DESCONOCIDO];

const anon = (db, sql, params = []) => como(db, 'anon', `SELECT ${sql} AS r`, params).then((x) => x.rows[0].r);
const equipo = (db, sql, params = []) =>
  como(db, 'authenticated', `SELECT ${sql} AS r`, params, { usuario: ID_SOPORTE }).then((x) => x.rows[0].r);

const idDe = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const claveDe = (n) => 'enlace-propio-de-prueba-'.padEnd(40, 'k') + n;
const guardadas = async (db) =>
  new Map((await db.query('SELECT id, sin_firma, firma_nombre, firma_rol, rubro, region, tamano FROM sitio.preguntas')).rows
    .map((g) => [g.id, g]));
// Cada firma de `descripciones`, con y sin firma, con cada tamaño.
const combinaciones = (descripciones) => [false, true].flatMap((sin_firma) => descripciones.flatMap((d) =>
  TAMANOS.map((tamano) => ({ ...d, sin_firma, tamano }))));

// Una base con el equipo y sin los topes del día: algunas pruebas guardan decenas de preguntas en
// la misma guía. `opciones` va a baseNueva (por ejemplo, la base de antes de la migración).
async function baseConEquipo(opciones) {
  const db = await baseNueva(opciones);
  await conColaborador(db);
  await db.exec(`UPDATE sitio.ajustes SET valor = '1000' WHERE clave IN ('preguntas_por_dia', 'preguntas_por_dia_pagina');
                 UPDATE sitio.ajustes SET valor = '200' WHERE clave = 'preguntas_por_guia'`);
  return db;
}

// Guarda la pregunta como lo hace el sitio. Si `responder`, el equipo la responde y queda publicada.
async function preguntar(db, n, firma, { responder = true, correo = null } = {}) {
  await anon(db, 'public.sitio_registrar_pregunta($1)', [{
    id: idDe(n), clave: claveDe(n), ruta: RUTA, texto: `Pregunta de prueba número ${n}, sobre la CTS de mi ayudante.`,
    aviso_version: AVISO_VERSION, correo, ...firma }]);
  if (responder) await equipo(db, 'public.sitio_responder_pregunta($1, $2)', [idDe(n), 'Respuesta de prueba.']);
}

// Publica cada combinación y devuelve, por cada una, lo que entregó la base y lo que se guardó.
async function publicarTodas(descripciones) {
  const db = await baseConEquipo();
  const casos = combinaciones(descripciones);
  for (const [n, firma] of casos.entries()) await preguntar(db, n + 1, firma);
  const publicas = await anon(db, 'public.sitio_preguntas_publicadas($1)', [RUTA]);
  assert.equal(publicas.length, casos.length, 'la base entregó todas las publicadas');
  const g = await guardadas(db);
  return publicas.map((p) => ({ p, guardada: g.get(p.id), caso: JSON.stringify(g.get(p.id)) }));
}

// ---------- Lo que entrega la base a cualquiera ----------

test('sin firma, la base no publica nada de quien preguntó: ni el rubro, ni la región, ni el tamaño', async () => {
  const db = await baseConEquipo();
  await preguntar(db, 1, { ...FIRMA_COMPLETA, sin_firma: true, tamano: '2-5' });
  const [p] = await anon(db, 'public.sitio_preguntas_publicadas($1)', [RUTA]);
  assert.equal(p.sin_firma, true);
  for (const campo of CAMPOS) assert.equal(p[campo], null, campo);
  assert.equal(p.respuesta, 'Respuesta de prueba.', 'la pregunta y su respuesta sí se publican');
  // Lo guardado no cambia: sin firma, el nombre y el rol nunca se guardan; el resto, sí.
  const g = (await db.query('SELECT firma_nombre, firma_rol, rubro, region, tamano FROM sitio.preguntas')).rows[0];
  assert.deepEqual({ ...g }, { firma_nombre: null, firma_rol: null, rubro: 'bodega', region: 'arequipa', tamano: '2-5' });
});

test('un tamaño que la página no muestra no sale de la base, aunque la pregunta lleve firma', async () => {
  const db = await baseConEquipo();
  const codigos = [...tamanos.map((t) => t.codigo), DESCONOCIDO];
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

test('con los códigos del formulario, la base publica un dato de la firma solo si la página lo muestra', async () => {
  const filas = await publicarTodas([{}, { firma_nombre: 'Rosa' }, { firma_rol: 'duena' }, { rubro: 'bodega' },
    { region: 'arequipa' }, FIRMA_COMPLETA]);
  for (const { p, guardada, caso } of filas) {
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

// La base no conoce las listas de roles, rubros y regiones (viven en servidor/firma.js). Un código
// que no está en ellas sale tal como se guardó, y con él puede salir un tamaño de los que se
// publican. Lo que la base asegura igual: la página se ve lo mismo, nunca sale un tamaño que no se
// publica y nunca nada de una pregunta sin firma.
test('con un código que la página no conoce, nunca sale un tamaño que no se publica ni nada de una pregunta sin firma', async () => {
  const filas = await publicarTodas([{ firma_rol: DESCONOCIDO }, { rubro: DESCONOCIDO }, { region: DESCONOCIDO },
    { firma_nombre: 'Rosa', rubro: DESCONOCIDO }]);
  const conocidos = (g) => codigoValido('roles', g.firma_rol) && codigoValido('rubros', g.rubro) && codigoValido('regiones', g.region);
  assert.ok(filas.filter(({ guardada }) => !guardada.sin_firma).every(({ guardada }) => !conocidos(guardada)),
    'cada pregunta con firma lleva un código que la página no conoce');
  for (const { p, guardada, caso } of filas) {
    assert.deepEqual(firmaTexto(p), firmaTexto(guardada), caso);
    assert.ok(p.tamano === null || tamanos.some((t) => t.codigo === p.tamano && t.muestra), `tamaño en ${caso}`);
    if (guardada.sin_firma) for (const campo of CAMPOS) assert.equal(p[campo], null, `${campo} en ${caso}`);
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

// Se pregunta por cada permiso, no por si una consulta falla: anon y authenticated ni siquiera
// entran al esquema sitio, y ese primer «no» escondería un permiso de más sobre la tabla o la función.
test('nadie de fuera tiene permisos sobre la tabla de tamaños ni sobre las funciones de la firma', async () => {
  const db = await baseNueva();
  const tiene = async (sql, params) => (await db.query(`SELECT ${sql} AS r`, params)).rows[0].r;
  for (const papel of ['public', 'anon', 'authenticated']) {
    assert.equal(await tiene('has_schema_privilege($1::name, $2::text, $3::text)', [papel, 'sitio', 'USAGE']), false, `${papel} usa el esquema sitio`);
    for (const permiso of ['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE']) {
      assert.equal(await tiene('has_table_privilege($1::name, $2::text, $3::text)', [papel, 'sitio.tamanos', permiso]), false,
        `${papel} ${permiso} sobre sitio.tamanos`);
    }
    for (const funcion of ['sitio.pregunta_publica(sitio.preguntas)', 'sitio.firma_guardada(sitio.preguntas)']) {
      assert.equal(await tiene('has_function_privilege($1::name, $2::text, $3::text)', [papel, funcion, 'EXECUTE']), false,
        `${papel} ejecuta ${funcion}`);
    }
  }
  const ejecuta = (papel, funcion) => tiene('has_function_privilege($1::name, $2::text, $3::text)', [papel, funcion, 'EXECUTE']);
  // El panel: solo una sesión iniciada (y adentro pide responder_preguntas). La lista pública, cualquiera, como antes.
  assert.equal(await ejecuta('public', 'public.sitio_preguntas_equipo()'), false);
  assert.equal(await ejecuta('anon', 'public.sitio_preguntas_equipo()'), false);
  assert.equal(await ejecuta('authenticated', 'public.sitio_preguntas_equipo()'), true);
  assert.equal(await ejecuta('anon', 'public.sitio_preguntas_publicadas(text)'), true);
});

// ---------- Lo que recibe el equipo ----------

test('el equipo sigue recibiendo la firma guardada, también la de una pregunta sin firma y el tamaño que no se publica', async () => {
  const db = await baseConEquipo();
  await preguntar(db, 1, { ...FIRMA_COMPLETA, sin_firma: true, tamano: '6-15' });
  await preguntar(db, 2, { ...FIRMA_COMPLETA, tamano: '16+' });
  await preguntar(db, 3, { ...FIRMA_COMPLETA, sin_firma: true, tamano: '2-5' }, { responder: false });
  const panel = await equipo(db, 'public.sitio_preguntas_equipo()');
  const vistas = [...panel.nuevas, ...panel.publicadas];
  for (const [id, guardada] of await guardadas(db)) {
    const v = vistas.find((x) => x.id === id);
    for (const campo of CAMPOS) assert.equal(v[campo], guardada[campo], `${campo} de la pregunta ${id}`);
  }
});

// La base de justo antes de la migración contra la de justo después, con las mismas preguntas y las
// mismas horas: lo que recibe el panel tiene que salir idéntico, lista por lista y llave por llave.
test('el panel del equipo recibe exactamente lo mismo que antes de la migración', async () => {
  const cargar = async (db) => {
    const casos = combinaciones([{}, FIRMA_COMPLETA, { firma_rol: DESCONOCIDO }]);
    for (const [i, firma] of casos.entries()) {
      const n = i + 1;
      await preguntar(db, n, firma, { responder: n % 3 !== 0, correo: n % 4 === 0 ? 'rosa@ejemplo.com' : null });
      if (n % 3 === 1) await equipo(db, `public.sitio_archivar_pregunta($1, 'otro')`, [idDe(n)]);
    }
    // Las mismas horas en las dos bases, para que el orden y las fechas no dependan del reloj.
    await db.exec(`UPDATE sitio.preguntas SET
        recibida_en   = timestamptz '2026-11-01 08:00:00+00' + right(id::text, 4)::int * interval '1 minute',
        respondida_en = CASE WHEN respondida_en IS NOT NULL THEN timestamptz '2026-11-02 08:00:00+00' + right(id::text, 4)::int * interval '1 minute' END,
        publicada_en  = CASE WHEN publicada_en  IS NOT NULL THEN timestamptz '2026-11-03 08:00:00+00' + right(id::text, 4)::int * interval '1 minute' END,
        archivada_en  = CASE WHEN archivada_en  IS NOT NULL THEN timestamptz '2026-11-04 08:00:00+00' + right(id::text, 4)::int * interval '1 minute' END,
        aviso_hasta   = CASE WHEN aviso_hasta   IS NOT NULL THEN timestamptz '2099-01-01 00:00:00+00' END`);
    return equipo(db, 'public.sitio_preguntas_equipo()');
  };
  const antes = await cargar(await baseConEquipo({ antesDe: MIGRACION }));
  const despues = await cargar(await baseConEquipo({ hasta: MIGRACION }));
  assert.ok(antes.nuevas.length && antes.publicadas.length && antes.archivadas.length, 'las tres listas tienen preguntas');
  assert.ok(antes.nuevas.some((q) => q.pidio_aviso), 'hay quien pidió aviso');
  assert.deepEqual(despues, antes);
});
