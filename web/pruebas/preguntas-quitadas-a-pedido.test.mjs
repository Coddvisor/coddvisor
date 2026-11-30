// Preguntas quitadas a pedido de quien las hizo (migración 20261129050000): se guardan bloqueadas,
// sin publicarse, y a los años del parámetro legal se vacían su texto, su firma y su respuesta. Lo
// promete el aviso de privacidad («Cuánto tiempo los guardamos»). Sobre la base de prueba (PGlite)
// con todas las migraciones, con los mismos papeles que en Supabase.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { baseNueva, como, conColaborador, ID_SOPORTE } from './apoyo.mjs';
import { AVISO_VERSION } from '../servidor/privacidad.js';

const ID_ANA = '33333333-3333-4333-8333-333333333333';
const idDe = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const claveDe = (n) => 'enlace-propio-de-prueba-'.padEnd(40, 'k') + n;
const TEXTO = '¿Qué pasa con mi ayudante si me inscribo en el REMYPE? Se llama Juana y es mi sobrina.';
const BLOQUEADA = /quitó a pedido/;

const anon = (db, sql, params = []) => como(db, 'anon', `SELECT ${sql} AS r`, params).then((x) => x.rows[0].r);
const equipo = (db, sql, params = [], usuario = ID_SOPORTE) =>
  como(db, 'authenticated', `SELECT ${sql} AS r`, params, { usuario }).then((x) => x.rows[0].r);
const fila = async (db, n) => (await db.query('SELECT * FROM sitio.preguntas WHERE id = $1', [idDe(n)])).rows[0];
const quitar = (db, n, usuario) => equipo(db, 'public.sitio_quitar_pregunta_a_pedido($1)', [idDe(n)], usuario);
const panel = (db) => equipo(db, 'public.sitio_preguntas_equipo()');

// soporte@ (administrador, responde preguntas) y Ana (integrante, no las responde).
async function baseConEquipo() {
  const db = await baseNueva();
  await conColaborador(db);
  await db.query(`INSERT INTO auth.users (id, email, email_confirmed_at) VALUES ($1, 'ana@coddvisor.com', now())`, [ID_ANA]);
  await db.exec(`INSERT INTO sitio.colaboradores (correo, nombre, rol) VALUES ('ana@coddvisor.com', 'Ana', 'integrante')`);
  return db;
}

// Una pregunta como la guarda el sitio, con firma y correo de aviso; si se pide, respondida.
async function pregunta(db, n, { estado = 'publicada', correo = null } = {}) {
  await anon(db, 'public.sitio_registrar_pregunta($1)', [{
    id: idDe(n), clave: claveDe(n), ruta: '/blog/remype/', texto: TEXTO, firma_nombre: 'Rosa', firma_rol: 'duena',
    rubro: 'bodega', region: 'arequipa', tamano: '2-5', aviso_version: AVISO_VERSION, correo }]);
  if (estado !== 'nueva') await equipo(db, 'public.sitio_responder_pregunta($1, $2)', [idDe(n), 'Rosa, Juana conserva el régimen general.']);
}

// Lleva hacia atrás el día en que se quitó, como si hubiera pasado el tiempo. Solo lo puede hacer la
// prueba, apagando los disparadores: en la base, el día de una quitada no cambia.
async function quitadaHace(db, n, intervalo) {
  await db.exec(`SET session_replication_role = replica`);
  try {
    await db.query(`UPDATE sitio.preguntas SET archivada_en = archivada_en - $2::interval WHERE id = $1`, [idDe(n), intervalo]);
  } finally {
    await db.exec(`SET session_replication_role = DEFAULT`);
  }
}

test('quitada a pedido deja de verse en la guía, en la lista de la comunidad, en el panel y en su enlace', async () => {
  const db = await baseConEquipo();
  await pregunta(db, 1);
  await pregunta(db, 2);
  await pregunta(db, 3, { estado: 'nueva', correo: 'rosa@ejemplo.com' });
  await equipo(db, 'public.sitio_archivar_pregunta($1, $2)', [idDe(2), 'spam']);

  const r1 = await quitar(db, 1);
  const r3 = await quitar(db, 3);
  assert.equal(r1.ok, true);
  const q1 = await fila(db, 1);
  assert.deepEqual([q1.estado, q1.motivo_archivo, q1.archivada_por], ['archivada', 'a_pedido', 'soporte@coddvisor.com']);
  assert.equal(new Date(r1.se_olvida_desde).getUTCFullYear(), q1.archivada_en.getUTCFullYear() + 2, 'a los dos años');
  assert.equal((await fila(db, 3)).correo_aviso, null, 'el correo de aviso se borra al quitarla');
  assert.ok(r3.se_olvida_desde);

  assert.deepEqual(await anon(db, 'public.sitio_preguntas_publicadas($1)', ['/blog/remype/']), [], 'en la guía');
  const comunidad = await anon(db, 'public.sitio_preguntas_para_la_comunidad($1, $2)', [null, null]);
  assert.ok(!comunidad.preguntas.some((q) => q.id === idDe(1)), 'en la lista que copia la comunidad');

  const p = await panel(db);
  const ids = [...p.nuevas, ...p.publicadas, ...p.archivadas].map((q) => q.id);
  assert.deepEqual(ids, [idDe(2)], 'el panel muestra la archivada por spam y no las quitadas a pedido');

  const [mia] = await anon(db, 'public.sitio_mis_preguntas($1)', [[claveDe(1)]]);
  assert.deepEqual([mia.estado, mia.texto, mia.respuesta, mia.pidio_aviso], ['quitada', null, null, false], 'su enlace dice que se quitó, sin el texto');
  const [archivada] = await anon(db, 'public.sitio_mis_preguntas($1)', [[claveDe(2)]]);
  assert.deepEqual([archivada.estado, archivada.texto], ['archivada', TEXTO], 'la archivada por otro motivo, como antes');
});

test('bloqueada: nadie la devuelve, la responde, la corrige ni le cambia el motivo, ni en el panel ni a mano', async () => {
  const db = await baseConEquipo();
  await pregunta(db, 1);
  await quitar(db, 1);
  const antes = await fila(db, 1);
  await assert.rejects(equipo(db, 'public.sitio_archivar_pregunta($1, $2)', [idDe(1), null]), BLOQUEADA, 'Devolver');
  await assert.rejects(equipo(db, 'public.sitio_responder_pregunta($1, $2)', [idDe(1), 'Otra respuesta.']), /archivada/);
  await assert.rejects(equipo(db, 'public.sitio_corregir_pregunta($1, $2)', [idDe(1), '¿Qué pasa con mi ayudante en el REMYPE?']), BLOQUEADA);
  assert.deepEqual(await equipo(db, 'public.sitio_archivar_pregunta($1, $2)', [idDe(1), 'otro']), { ok: true }, 'archivar otra vez no la toca');
  // Ni quien tiene la llave de dueño, en el editor de Supabase.
  for (const cambio of [`estado = 'publicada'`, `motivo_archivo = 'spam'`, `texto = 'Otra pregunta de prueba larga'`,
    `firma_nombre = NULL`, `respuesta = NULL`, `archivada_en = now() - interval '3 years'`, `tambien = tambien + 1`,
    `olvidada_en = now(), texto = NULL, firma_nombre = NULL, firma_rol = NULL, rubro = NULL, region = NULL, tamano = NULL, respuesta = NULL`]) {
    await assert.rejects(db.query(`UPDATE sitio.preguntas SET ${cambio} WHERE id = $1`, [idDe(1)]), BLOQUEADA, cambio);
  }
  assert.equal(await anon(db, 'public.sitio_a_mi_tambien($1)', [idDe(1)]), null, '«A mí también me pasa» no la toca');
  const despues = await fila(db, 1);
  delete antes.cambiada_en;
  delete despues.cambiada_en;
  assert.deepEqual(despues, antes);
});

test('a los dos años de quitarla, abrir el panel vacía su texto, su firma y su respuesta; antes, no', async () => {
  const db = await baseConEquipo();
  for (const n of [1, 2, 3]) await pregunta(db, n);
  for (const n of [1, 2]) await quitar(db, n);
  await quitadaHace(db, 1, '2 years 1 day');
  await quitadaHace(db, 2, '2 years -1 day');
  const antes = await fila(db, 1);

  await panel(db);
  const olvidada = await fila(db, 1);
  assert.ok(olvidada.olvidada_en);
  assert.deepEqual([olvidada.texto, olvidada.firma_nombre, olvidada.firma_rol, olvidada.rubro, olvidada.region, olvidada.tamano, olvidada.respuesta],
    [null, null, null, null, null, null, null]);
  for (const columna of ['id', 'ruta', 'recibida_en', 'estado', 'motivo_archivo', 'archivada_en', 'archivada_por', 'huella_clave', 'aviso_version']) {
    assert.deepEqual(olvidada[columna], antes[columna], `${columna} queda`);
  }
  assert.equal((await fila(db, 2)).texto, TEXTO, 'un día antes de los dos años, todavía no');
  assert.equal((await fila(db, 3)).texto, TEXTO, 'la que no se quitó, nunca');
  const juana = (await db.query(`SELECT count(*)::int AS n FROM sitio.preguntas WHERE texto LIKE '%Juana%' OR respuesta LIKE '%Juana%'`)).rows[0].n;
  assert.equal(juana, 2, 'quedan la del día antes y la que no se quitó');

  const [mia] = await anon(db, 'public.sitio_mis_preguntas($1)', [[claveDe(1)]]);
  assert.deepEqual([mia.estado, mia.texto], ['quitada', null], 'su enlace sigue diciendo que se quitó');
  assert.equal((await db.query('SELECT sitio.olvidar_preguntas_quitadas() AS n')).rows[0].n, 0, 'otra vez no hace nada');
  await assert.rejects(db.query(`UPDATE sitio.preguntas SET texto = $2 WHERE id = $1`, [idDe(1), TEXTO]), /quitó a pedido|check/i, 'olvidada no vuelve');
});

test('los años se leen con la fecha en que se quitó, no con la de hoy', async () => {
  // Si la ley cambiara el plazo, se agrega una fila con su fecha: lo quitado antes sigue con el suyo.
  const db = await baseConEquipo();
  for (const n of [1, 2]) { await pregunta(db, n); await quitar(db, n); }
  const hoy = (await db.query(`SELECT (now() AT TIME ZONE sitio.zona())::date AS d`)).rows[0].d;
  const desde = new Date(Date.UTC(hoy.getUTCFullYear() - 4, 0, 1)).toISOString().slice(0, 10);
  await db.query(`INSERT INTO sitio.parametros_legales (clave, vigente_desde, valor, norma) VALUES ('preguntas_quitadas_anios_bloqueo', $1, '10', 'Prueba')`, [desde]);
  await quitadaHace(db, 1, '6 years');  // antes de la fila nueva: rige 2
  await quitadaHace(db, 2, '3 years');  // después: rige 10
  await panel(db);
  assert.ok((await fila(db, 1)).olvidada_en, 'se quitó cuando regían 2 años');
  assert.equal((await fila(db, 2)).olvidada_en, null, 'se quitó cuando regían 10');
});

test('quitar se puede repetir, sirve también desde archivada o por responder, y pide responder preguntas', async () => {
  const db = await baseConEquipo();
  await pregunta(db, 1);
  await pregunta(db, 2, { estado: 'nueva' });
  await equipo(db, 'public.sitio_archivar_pregunta($1, $2)', [idDe(1), 'datos_personales']);
  await assert.rejects(quitar(db, 1, ID_ANA), /no permite/);
  await assert.rejects(anon(db, 'public.sitio_quitar_pregunta_a_pedido($1)', [idDe(1)]), /permission denied/);
  await assert.rejects(quitar(db, 99), /no existe/);

  const primera = await quitar(db, 1);
  const segunda = await quitar(db, 1);
  assert.deepEqual(segunda, primera, 'la segunda vez dice lo mismo');
  assert.equal((await fila(db, 1)).motivo_archivo, 'a_pedido');
  const cambios = (await db.query(`SELECT accion FROM sitio.preguntas_cambios WHERE pregunta_id = $1 ORDER BY id`, [idDe(1)])).rows;
  assert.deepEqual(cambios.map((c) => c.accion), ['responder', 'archivar', 'archivar'], 'archivar por datos personales y quitar, una vez cada uno');
  assert.equal((await quitar(db, 2)).ok, true, 'por responder');
  // «Archivar por…» no ofrece quitar a pedido: tiene su propia función, que no se deshace.
  await pregunta(db, 3);
  await assert.rejects(equipo(db, 'public.sitio_archivar_pregunta($1, $2)', [idDe(3), 'a_pedido']), /Elija por qué/);
});

test('las reglas de la tabla impiden los estados que no pueden existir', async () => {
  const db = await baseConEquipo();
  await pregunta(db, 1);
  const viola = /violates check constraint/;
  // Sin texto sin estar olvidada, u olvidada sin haberse quitado a pedido.
  await assert.rejects(db.query(`UPDATE sitio.preguntas SET texto = NULL WHERE id = $1`, [idDe(1)]), viola);
  await assert.rejects(db.query(`UPDATE sitio.preguntas SET olvidada_en = now() WHERE id = $1`, [idDe(1)]), viola);
  await db.query(`UPDATE sitio.preguntas SET correo_aviso = 'rosa@ejemplo.com', aviso_hasta = now() + interval '1 day' WHERE id = $1`, [idDe(1)]);
  await assert.rejects(db.query(`UPDATE sitio.preguntas SET estado = 'archivada', archivada_en = now(), archivada_por = 'x', motivo_archivo = 'a_pedido' WHERE id = $1`, [idDe(1)]), viola, 'quitada con correo');
});
