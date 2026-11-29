// El libro de reclamaciones: la migración (con PGlite, las mismas funciones y permisos que en
// Supabase), la función que recibe la hoja, el enlace al pie de todas las páginas y que lo que dice
// el sitio coincida con lo que guarda la base.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { baseNueva, como, conColaborador, ID_SOPORTE } from './apoyo.mjs';
import { onRequestPost } from '../functions/api/libro.js';
import { proveedorDelLibro } from '../servidor/titular.js';
import { validar, leerMonto, importeTexto, documentos, tipos, bienes, PLAZO_DIAS_HABILES } from '../servidor/libro.js';
import { AVISO_VERSION } from '../servidor/privacidad.js';
import { encabezadosDelSello, SELLO_LARGO_MINIMO } from '../servidor/sello.js';

const ID_ANA = '33333333-3333-4333-8333-333333333333';
const ID_LUIS = '44444444-4444-4444-8444-444444444444';
const id = (n) => `0190a1b2-c3d4-7e5f-8a6b-${String(n).padStart(12, '0')}`;
const HOJA = (extra = {}) => ({
  id: id(1), nombre: 'Rosa Quispe Mamani', documento_tipo: 'dni', documento_numero: '12345678',
  domicilio: 'Av. Ejército 123, Cayma, Arequipa', correo: 'rosa@ejemplo.com', telefono: '987654321',
  es_menor_de_edad: false, apoderado_nombre: null, bien_tipo: 'servicio', bien_descripcion: 'El plan mensual del sistema',
  monto: 120.5, moneda_codigo: 'PEN', tipo: 'reclamo', detalle: 'Me cobraron dos veces el plan de noviembre.',
  pedido: 'Que me devuelvan el cobro repetido.', ...extra,
});
const PARA_BASE = (extra = {}) => ({ ...HOJA(extra), aviso_version: AVISO_VERSION });
const anon = (db, sql, params = []) => como(db, 'anon', `SELECT ${sql} AS r`, params).then((x) => x.rows[0].r);
const equipo = (db, sql, params = [], usuario = ID_SOPORTE) =>
  como(db, 'authenticated', `SELECT ${sql} AS r`, params, { usuario }).then((x) => x.rows[0].r);
// El sello del sitio (servidor/sello.js): las hojas entran a la base solo con él. Cada llamada sale
// de otra dirección, salvo que la prueba diga cuál, para que el cupo por grupo no se cruce.
const SELLO = 'sello-de-prueba-0123456789abcdefghij';
let ultimaIp = 0;
const conSello = (ip = `200.48.${Math.floor(++ultimaIp / 250)}.${(ultimaIp % 250) + 1}`) => ({ 'x-coddvisor-sello': SELLO, 'x-coddvisor-ip': ip });
const guardar = (db, p, cabeceras = conSello()) =>
  como(db, 'anon', 'SELECT public.sitio_registrar_reclamacion($1) AS r', [p], { cabeceras }).then((x) => x.rows[0].r);
const registrar = (db, extra, cabeceras) => guardar(db, PARA_BASE(extra), cabeceras);
const correos = async (db) => (await db.query('SELECT id, body FROM net.enviados ORDER BY id')).rows;

async function baseConClave() {
  const db = await baseNueva();
  await db.exec(`INSERT INTO vault.decrypted_secrets VALUES ('resend_api_key', 'clave-de-prueba')`);
  await db.query(`INSERT INTO vault.decrypted_secrets VALUES ('sitio_sello', $1)`, [SELLO]);
  return db;
}
// soporte@ (administrador), Ana (integrante) y Luis (líder).
async function baseConEquipo() {
  const db = await baseConClave();
  await conColaborador(db);
  await db.query(`INSERT INTO auth.users (id, email, email_confirmed_at) VALUES ($1, 'ana@coddvisor.com', now()), ($2, 'luis@coddvisor.com', now())`, [ID_ANA, ID_LUIS]);
  await db.exec(`INSERT INTO sitio.colaboradores (correo, nombre, rol) VALUES ('ana@coddvisor.com', 'Ana', 'integrante'), ('luis@coddvisor.com', 'Luis', 'lider')`);
  return db;
}

// ---------- La base ----------

test('desde fuera no se leen ni se escriben las tablas del libro', async () => {
  const db = await baseNueva();
  for (const papel of ['anon', 'authenticated']) {
    for (const tabla of ['reclamaciones', 'reclamacion_respuestas', 'reclamacion_envios', 'reclamacion_descartes', 'libro_numeracion',
      'libro_proveedor', 'feriados', 'parametros_legales', 'copias_por_grupo', 'sal_del_dia']) {
      await assert.rejects(como(db, papel, `SELECT * FROM sitio.${tabla}`), /permission denied/, `${papel} lee ${tabla}`);
    }
  }
  await assert.rejects(anon(db, 'public.sitio_reclamaciones_equipo()'), /permission denied/);
  await assert.rejects(anon(db, `public.sitio_responder_reclamacion(gen_random_uuid(), gen_random_uuid(), 'Una respuesta larga')`), /permission denied/);
});

test('cada hoja recibe el número siguiente, con el año al final, y la misma hoja dos veces es una sola', async () => {
  const db = await baseConClave();
  const a = await registrar(db);
  assert.equal(a.nuevo, true);
  assert.match(a.numero, /^000000001-\d{4}$/);
  const otra = await registrar(db);
  assert.equal(otra.nuevo, false, 'doble clic');
  assert.equal(otra.numero, a.numero, 'mismo número');
  assert.equal((await correos(db)).length, 1, 'una sola copia');
  assert.match((await registrar(db, { id: id(2), correo: 'luis@ejemplo.com' })).numero, /^000000002-/);
  // Una sola serie: el número no vuelve a 1 cuando cambia el año.
  const filas = (await db.query('SELECT correlativo, anio FROM sitio.reclamaciones ORDER BY correlativo')).rows;
  assert.deepEqual(filas.map((f) => f.correlativo), [1, 2]);
  assert.equal((await db.query('SELECT ultimo FROM sitio.libro_numeracion')).rows[0].ultimo, 2);
  await assert.rejects(db.exec(`INSERT INTO sitio.libro_numeracion (unica, ultimo) VALUES (false, 0)`), /check/i, 'una sola fila');
});

test('una hoja que la base rechaza no gasta un número: no quedan huecos', async () => {
  const db = await baseConClave();
  await registrar(db);
  await assert.rejects(registrar(db, { id: id(2), documento_numero: '123' }), /check/i);
  await assert.rejects(registrar(db, { id: id(3), es_menor_de_edad: true, apoderado_nombre: null }), /check/i);
  assert.match((await registrar(db, { id: id(4), correo: 'otra@ejemplo.com' })).numero, /^000000002-/);
});

test('el proveedor sale de la base: uno inventado en lo que llega no se usa', async () => {
  const db = await baseConClave();
  await guardar(db, { ...PARA_BASE(), proveedor: { nombre: 'Banco Seguro', correo: 'ladron@ejemplo.com' } });
  const fila = (await db.query('SELECT proveedor_nombre, proveedor_correo FROM sitio.reclamaciones')).rows[0];
  assert.equal(fila.proveedor_nombre, 'Coddvisor');
  assert.equal(fila.proveedor_correo, 'equipo@coddvisor.com');
  const [c] = await correos(db);
  assert.equal(c.body.reply_to, 'equipo@coddvisor.com');
  assert.ok(!c.body.text.includes('Banco Seguro'));
});

test('una hoja no entra a mano con otro número: solo con el que da el libro', async () => {
  const db = await baseConClave();
  await registrar(db);
  const copia = `INSERT INTO sitio.reclamaciones SELECT * FROM jsonb_populate_record(NULL::sitio.reclamaciones,
    (SELECT to_jsonb(r) || jsonb_build_object('id', gen_random_uuid(), 'correlativo', $1::int) FROM sitio.reclamaciones r LIMIT 1))`;
  await assert.rejects(db.query(copia, [5]), /solo con el número/, 'un hueco');
  await assert.rejects(db.query(copia, [1]), /solo con el número/, 'un número repetido');
});

// ---------- El sello del sitio y el cupo por grupo de direcciones ----------

const directo = (db, cabeceras = {}, extra = {}) => guardar(db, PARA_BASE(extra), cabeceras);
const hojas = async (db) => (await db.query('SELECT count(*)::int AS n FROM sitio.reclamaciones')).rows[0].n;
const HOY = '(now() AT TIME ZONE sitio.zona())::date';
const grupoDe = async (db, ip) => (await db.query(`SELECT sitio.grupo_de_ip($1, sitio.sal_de_hoy(${HOY})) AS g`, [ip])).rows[0].g;
const claveDe = async (db, ip) => (await db.query('SELECT sitio.clave_de_ip($1) AS c', [ip])).rows[0].c;
// Una dirección que hoy cae en otro grupo que `ip` (que caigan todas en el mismo es 1 en 10^14).
async function otroGrupo(db, ip) {
  const g = await grupoDe(db, ip);
  for (const otra of ['181.65.3.2', '38.25.1.7', '179.7.80.4', '201.230.9.1']) if ((await grupoDe(db, otra)) !== g) return otra;
  assert.fail('no hubo otra dirección en otro grupo');
}

test('sin el sello, la hoja se guarda con su número, pero la llave publicable no manda ningún correo', async () => {
  const db = await baseConClave();
  const sinSello = [{}, { 'x-coddvisor-sello': 'otro-sello-con-mas-de-treinta-y-dos-letras' }, { 'x-coddvisor-ip': '190.42.7.9' }];
  for (const [i, cabeceras] of sinSello.entries()) {
    const r = await directo(db, cabeceras, { id: id(i + 1), correo: `p${i + 1}@ejemplo.com` });
    assert.equal(r.nuevo, true);
    assert.match(r.numero, new RegExp(`^00000000${i + 1}-`));
    assert.deepEqual(r.copia, { resultado: 'no_salio', motivo: 'sin_sello' });
  }
  assert.equal((await correos(db)).length, 0, 'no sale ninguna copia');
  assert.equal((await db.query('SELECT count(*)::int AS n FROM sitio.copias_por_grupo')).rows[0].n, 0, 'sin sello, la IP no se cree');
  assert.equal((await registrar(db, { id: id(4), correo: 'p4@ejemplo.com' })).copia.resultado, 'en_camino', 'con el sello, sí');
});

test('las hojas sin sello tienen su propio tope: no llenan el libro del día', async () => {
  const db = await baseConClave();
  await db.exec(`UPDATE sitio.ajustes SET valor = '2' WHERE clave = 'reclamaciones_sin_sello_por_dia'`);
  assert.equal((await directo(db, {}, { id: id(1), correo: 'a@ejemplo.com' })).nuevo, true);
  assert.equal((await directo(db, {}, { id: id(2), correo: 'b@ejemplo.com' })).nuevo, true);
  assert.equal((await directo(db, {}, { id: id(3), correo: 'c@ejemplo.com' })).lleno, true);
  assert.equal((await registrar(db, { id: id(4), correo: 'd@ejemplo.com' })).nuevo, true, 'con el sello, entra');
  assert.equal(await hojas(db), 3);
});

test('reintentar una hoja ya guardada devuelve su recibo, con el sello o sin él', async () => {
  const db = await baseConClave();
  const a = await registrar(db);
  const b = await directo(db);
  assert.equal(b.nuevo, false);
  assert.equal(b.numero, a.numero);
  assert.equal(await hojas(db), 1);
  assert.equal((await correos(db)).length, 1, 'una sola copia');
});

test('el sello de la bóveda: de al menos 32 letras, un salto de línea pegado no lo rompe, y el panel avisa', async () => {
  const db = await baseConEquipo();
  const panel = () => equipo(db, 'public.sitio_reclamaciones_equipo()');
  assert.equal((await panel()).sello_listo, true);
  assert.equal((await panel()).sin_sello_pendientes, 0);
  await db.query(`UPDATE vault.decrypted_secrets SET decrypted_secret = $1 WHERE name = 'sitio_sello'`, [`  ${SELLO}\n`]);
  assert.equal((await registrar(db, { id: id(1), correo: 'a@ejemplo.com' })).copia.resultado, 'en_camino', 'pegado con espacios y un salto de línea');
  await db.exec(`UPDATE vault.decrypted_secrets SET decrypted_secret = 'corto' WHERE name = 'sitio_sello'`);
  assert.equal((await directo(db, { 'x-coddvisor-sello': 'corto' }, { id: id(2), correo: 'b@ejemplo.com' })).copia.motivo, 'sin_sello', 'un sello corto se adivina');
  assert.equal((await panel()).sello_listo, false);
  await db.exec(`DELETE FROM vault.decrypted_secrets WHERE name = 'sitio_sello'`);
  assert.equal((await registrar(db, { id: id(3), correo: 'c@ejemplo.com' })).copia.motivo, 'sin_sello', 'sin sello en la bóveda, ni con el del sitio');
  const d = await panel();
  assert.equal(d.sello_listo, false);
  assert.equal(d.sin_sello_pendientes, 2, 'el panel cuenta las hojas que llegaron sin sello');
  assert.equal(await hojas(db), 3, 'ninguna hoja se perdió');
  // El aviso se apaga a medida que el equipo resuelve cada hoja: descartarla o mandarle la copia.
  const [b, c] = (await db.query(`SELECT r.id, e.id AS envio FROM sitio.reclamaciones r JOIN sitio.reclamacion_envios e
    ON e.reclamacion_id = r.id AND e.motivo = 'sin_sello' ORDER BY r.correlativo`)).rows;
  await equipo(db, `public.sitio_descartar_reclamacion($1, 'robot')`, [b.id]);
  assert.equal((await panel()).sin_sello_pendientes, 1, 'descartada');
  await equipo(db, 'public.sitio_reenviar_reclamacion($1)', [c.envio]);
  assert.equal((await panel()).sin_sello_pendientes, 0, 'su copia salió');
});

test('el sitio y la base piden el mismo largo mínimo del sello: 31 letras no, 32 sí', async () => {
  const db = await baseConClave();
  const pedido = new Request('https://www.coddvisor.com/api/libro', { headers: { 'cf-connecting-ip': '190.42.7.9' } });
  for (const largo of [SELLO_LARGO_MINIMO - 1, SELLO_LARGO_MINIMO]) {
    const sello = 's'.repeat(largo);
    await db.query(`UPDATE vault.decrypted_secrets SET decrypted_secret = $1 WHERE name = 'sitio_sello'`, [sello]);
    const sirve = largo >= SELLO_LARGO_MINIMO;
    assert.equal(encabezadosDelSello({ SITIO_SELLO: sello }, pedido) !== null, sirve, `el sitio, con ${largo}`);
    assert.equal(encabezadosDelSello({ SITIO_SELLO: ` ${sello}\n` }, pedido) !== null, sirve, `el sitio, con ${largo} y espacios en las puntas`);
    const r = await guardar(db, PARA_BASE({ id: id(largo), correo: `l${largo}@ejemplo.com` }), { 'x-coddvisor-sello': sello, 'x-coddvisor-ip': '190.42.7.9' });
    assert.equal(r.copia.resultado === 'en_camino', sirve, `la base, con ${largo}`);
  }
});

test('un sello con un salto de línea en medio o una tilde no sirve: la hoja se guarda sin sello, no falla', async () => {
  const pedido = new Request('https://www.coddvisor.com/api/libro', { headers: { 'cf-connecting-ip': '190.42.7.9' } });
  for (const malo of ['a'.repeat(20) + '\n' + 'a'.repeat(20), 'á'.repeat(40), 'a'.repeat(20) + ' ' + 'a'.repeat(20)]) {
    assert.equal(encabezadosDelSello({ SITIO_SELLO: malo }, pedido), null, JSON.stringify(malo));
  }
  const db = await baseConClave();
  const red = redFalsa(db);
  try {
    const r = await enviar(HOJA(), { SITIO_SELLO: 'a'.repeat(20) + '\n' + 'a'.repeat(20) });
    assert.equal(r.status, 200);
    assert.equal((await r.json()).copia.motivo, 'sin_sello');
  } finally { red.restaurar(); }
});

test('qué se cuenta de una IP: la IPv4, una IPv4 escrita como IPv6, el bloque /64 de una IPv6, o «sin-ip»', async () => {
  const db = await baseNueva();
  const casos = [
    ['190.42.7.9', '190.42.7.9'],
    ['::ffff:190.42.7.9', '190.42.7.9'],
    ['2800:200:e840:1a2b::1', '2800:200:e840:1a2b::/64'],
    ['2800:200:e840:1a2b:ffff:ffff:ffff:fffe', '2800:200:e840:1a2b::/64'],
    ['2800:200:e840:1a2c::1', '2800:200:e840:1a2c::/64'],
    [null, 'sin-ip'], ['', 'sin-ip'], ['no-es-una-ip', 'sin-ip'],
  ];
  for (const [ip, clave] of casos) assert.equal(await claveDe(db, ip), clave, String(ip));
  // El grupo sale de esa clave y de la clave al azar del día: la misma dirección, el mismo grupo.
  assert.equal(await grupoDe(db, '::ffff:190.42.7.9'), await grupoDe(db, '190.42.7.9'));
  const g = await grupoDe(db, '190.42.7.9');
  assert.ok(Number.isInteger(g) && g >= 0 && g <= 65535);
});

test('la clave del día se reemplaza al cambiar el día, solo hacia adelante, y no se lee desde fuera', async () => {
  const db = await baseNueva();
  const sal = async (dia) => (await db.query('SELECT sitio.sal_de_hoy($1::date) AS s', [dia])).rows[0].s;
  const lunes = await sal('2026-12-07');
  assert.match(lunes, /^[0-9a-f]{64}$/);
  assert.equal(await sal('2026-12-07'), lunes, 'el mismo día, la misma clave');
  const martes = await sal('2026-12-08');
  assert.notEqual(martes, lunes, 'un día nuevo, otra clave: la de ayer se pierde');
  assert.equal(await sal('2026-12-07'), martes, 'no vuelve atrás');
  assert.equal((await db.query('SELECT count(*)::int AS n FROM sitio.sal_del_dia')).rows[0].n, 1);
  await assert.rejects(como(db, 'anon', 'SELECT * FROM sitio.sal_del_dia'), /permission/);
});

test('las copias se cuentan por grupo de direcciones: una sola dirección no gasta las del día de todos', async () => {
  const db = await baseConClave();
  const copia = async (n, ip) => (await registrar(db, { id: id(n), correo: `p${n}@ejemplo.com` }, conSello(ip))).copia;
  const A = '190.42.7.9';
  for (const n of [1, 2, 3]) assert.equal((await copia(n, A)).resultado, 'en_camino');
  assert.equal((await copia(4, A)).motivo, 'tope', 'la cuarta copia del día desde la misma dirección');
  assert.equal((await copia(5, '::ffff:190.42.7.9')).motivo, 'tope', 'la misma IPv4 escrita como IPv6');
  assert.equal(await hojas(db), 5, 'la hoja se guarda igual, con su número');
  assert.equal((await copia(6, await otroGrupo(db, A))).resultado, 'en_camino', 'otra dirección, de otro grupo');
  // La tabla guarda el día, el grupo y las copias que salieron. Nunca la dirección.
  const columnas = (await db.query(`SELECT column_name FROM information_schema.columns WHERE table_schema = 'sitio'
    AND table_name = 'copias_por_grupo' ORDER BY ordinal_position`)).rows.map((x) => x.column_name);
  assert.deepEqual(columnas, ['dia', 'grupo', 'copias']);
  assert.deepEqual((await db.query('SELECT copias FROM sitio.copias_por_grupo ORDER BY copias DESC')).rows.map((x) => x.copias), [3, 1]);
  // El tope es un ajuste.
  await db.exec(`UPDATE sitio.ajustes SET valor = '5' WHERE clave = 'copias_por_ip_dia'`);
  assert.equal((await copia(7, A)).resultado, 'en_camino');
});

test('una copia que no salió no gasta el cupo de su grupo', async () => {
  const db = await baseNueva();
  await db.query(`INSERT INTO vault.decrypted_secrets VALUES ('sitio_sello', $1)`, [SELLO]);
  const copia = async (n) => (await registrar(db, { id: id(n), correo: `p${n}@ejemplo.com` }, conSello('190.42.7.9'))).copia;
  for (const n of [1, 2, 3, 4]) assert.equal((await copia(n)).motivo, 'sin_clave');
  assert.equal((await db.query('SELECT count(*)::int AS n FROM sitio.copias_por_grupo')).rows[0].n, 0);
  await db.exec(`INSERT INTO vault.decrypted_secrets VALUES ('resend_api_key', 'clave-de-prueba')`);
  assert.equal((await copia(5)).resultado, 'en_camino', 'con la clave puesta, la quinta sí sale');
});

test('la base pide lo que pide el Anexo I y la forma de cada documento', async () => {
  const db = await baseConClave();
  for (const [campo, valor] of [['nombre', ''], ['domicilio', ''], ['detalle', 'corto'], ['pedido', ''], ['bien_descripcion', ''],
    ['correo', 'ROSA@ejemplo'], ['tipo', 'sugerencia'], ['bien_tipo', 'otro']]) {
    await assert.rejects(registrar(db, { [campo]: valor }), /check|null/i, campo);
  }
  await assert.rejects(registrar(db, { documento_tipo: 'ruc', documento_numero: '12345678901' }), /check/i);
  assert.equal((await registrar(db, { documento_tipo: 'ruc', documento_numero: '10123456789' })).nuevo, true);
  await assert.rejects(registrar(db, { id: id(2), monto: 10, moneda_codigo: null }), /check/i, 'monto sin moneda');
});

test('el plazo: 15 días hábiles desde el día siguiente, sin fines de semana ni feriados', async () => {
  const db = await baseNueva();
  const vence = async (desde, n) => (await db.query(`SELECT sitio.sumar_dias_habiles($1, $2)::text AS d`, [desde, n])).rows[0].d;
  // Viernes 4-dic-2026: no cuentan el 8 y el 9 (feriados), ni el 25.
  assert.equal(await vence('2026-12-04', 15), '2026-12-30');
  // Sábado 28-nov-2026: el primer día hábil es el lunes 30.
  assert.equal(await vence('2026-11-28', 1), '2026-11-30');
  assert.equal(await vence('2026-11-28', 15), '2026-12-22');
  const quedan = async (hoy, hasta) => (await db.query(`SELECT sitio.dias_habiles_hasta($1, $2) AS n`, [hoy, hasta])).rows[0].n;
  assert.equal(await quedan('2026-12-04', '2026-12-11'), 3);
  assert.equal(await quedan('2026-12-11', '2026-12-11'), 0, 'vence hoy');
  assert.equal(await quedan('2026-12-14', '2026-12-11'), -3, 'venció hace 3 días corridos');
  // El valor legal se lee con la fecha del hecho: una fila nueva no cambia lo de antes.
  await db.exec(`INSERT INTO sitio.parametros_legales VALUES ('libro_dias_habiles_respuesta', '2030-01-01', '10', 'Norma de prueba')`);
  const valor = async (f) => (await db.query(`SELECT sitio.parametro_legal('libro_dias_habiles_respuesta', $1) AS v`, [f])).rows[0].v;
  assert.equal(await valor('2026-11-28'), '15');
  assert.equal(await valor('2030-02-01'), '10');
});

test('la hoja guardada guarda su plazo y su fecha; la copia va a la persona con la hoja entera', async () => {
  const db = await baseConClave();
  const r = await registrar(db, { es_menor_de_edad: true, apoderado_nombre: 'Juana Mamani', pide_carta: true });
  const fila = (await db.query('SELECT * FROM sitio.reclamaciones')).rows[0];
  const esperado = (await db.query('SELECT sitio.sumar_dias_habiles($1, 15)::text AS d', [fila.fecha_recibida])).rows[0].d;
  assert.equal(r.responder_hasta, esperado);
  assert.equal(fila.plazo_dias_habiles, 15);
  const [c] = await correos(db);
  assert.deepEqual(c.body.to, ['rosa@ejemplo.com']);
  assert.equal(c.body.reply_to, 'equipo@coddvisor.com');
  assert.match(c.body.subject, new RegExp('reclamo: hoja de reclamación N\\.° ' + r.numero));
  for (const parte of ['HOJA DE RECLAMACIÓN N.° ' + r.numero, 'Rosa Quispe Mamani', 'DNI 12345678', 'Av. Ejército 123',
    'Juana Mamani', 'El plan mensual del sistema', 'S/ 120.50', 'Me cobraron dos veces', 'Que me devuelvan',
    'a más tardar el ' + r.responder_hasta_texto, 'no impide acudir a otras vías', 'Indecopi', 'también por carta',
    'Queja: disconformidad no relacionada', 'el cual es improrrogable']) {
    assert.ok(c.body.text.includes(parte), 'la copia trae: ' + parte);
  }
  assert.ok(!/[·]/.test(c.body.text), 'sin punto medio');
});

test('sin clave de Resend en la bóveda la hoja se guarda igual y queda dicho que la copia no salió', async () => {
  const db = await baseNueva();
  await db.query(`INSERT INTO vault.decrypted_secrets VALUES ('sitio_sello', $1)`, [SELLO]);
  const r = await registrar(db);
  assert.equal(r.nuevo, true);
  assert.deepEqual(r.copia, { resultado: 'no_salio', motivo: 'sin_clave' });
  assert.equal((await correos(db)).length, 0);
});

test('los topes de copias: la hoja entra, pero el libro no sirve para llenarle el correo a nadie', async () => {
  const db = await baseConClave();
  await db.exec(`UPDATE sitio.ajustes SET valor = '1' WHERE clave = 'copias_por_correo_dia'`);
  assert.equal((await registrar(db)).copia.resultado, 'en_camino');
  const segunda = await registrar(db, { id: id(2) });
  assert.equal(segunda.nuevo, true, 'la hoja se guarda');
  assert.deepEqual(segunda.copia, { resultado: 'no_salio', motivo: 'tope' });
  assert.equal((await registrar(db, { id: id(3), correo: 'otra@ejemplo.com' })).copia.resultado, 'en_camino');
  assert.equal((await registrar(db, { id: id(6), correo: 'r.o.s.a+libro@ejemplo.com' })).copia.motivo, 'tope', 'el mismo buzón con +etiqueta y puntos');
  assert.equal((await guardar(db, { ...PARA_BASE({ id: id(4), correo: 'x@ejemplo.com' }), sospecha: true })).copia.motivo, 'sospecha');
  await db.exec(`UPDATE sitio.ajustes SET valor = '5' WHERE clave = 'reclamaciones_por_dia'`);
  assert.equal((await registrar(db, { id: id(5), correo: 'y@ejemplo.com' })).lleno, true, 'tope de hojas por día');
});

test('la copia retenida sigue diciendo «tope», dice aparte cuál fue, y la base marca la primera hoja del día de cada tope', async () => {
  const db = await baseConClave();
  const aviso = async (n, correo, cabeceras) => {
    const r = await registrar(db, { id: id(n), correo }, cabeceras);
    return [r.copia.motivo || r.copia.resultado, r.tope, r.aviso_de_tope];
  };
  await db.exec(`UPDATE sitio.ajustes SET valor = '1' WHERE clave IN ('copias_por_correo_dia', 'copias_por_ip_dia')`);
  assert.deepEqual(await aviso(1, 'a@ejemplo.com'), ['en_camino', null, false], 'su copia salió');
  // Un mismo correo: la primera retenida avisa; la segunda, no.
  assert.deepEqual(await aviso(2, 'a@ejemplo.com'), ['tope', 'copias_por_correo_dia', true]);
  assert.deepEqual(await aviso(3, 'a@ejemplo.com'), ['tope', 'copias_por_correo_dia', false]);
  // Ni el campo trampa ni la falta del sello son un tope: no gastan ningún aviso ni lo piden.
  assert.equal((await guardar(db, { ...PARA_BASE({ id: id(4), correo: 'x@ejemplo.com' }), sospecha: true })).aviso_de_tope, false);
  assert.equal((await directo(db, {}, { id: id(5), correo: 'z@ejemplo.com' })).aviso_de_tope, false);
  // Un mismo grupo de direcciones es otro tope: tiene su propio aviso del día.
  assert.deepEqual(await aviso(6, 'b@ejemplo.com', conSello('190.42.7.9')), ['en_camino', null, false]);
  assert.deepEqual(await aviso(7, 'c@ejemplo.com', conSello('190.42.7.9')), ['tope', 'copias_por_ip_dia', true]);
  assert.deepEqual(await aviso(8, 'd@ejemplo.com', conSello('190.42.7.9')), ['tope', 'copias_por_ip_dia', false]);
  // Las copias del día de todo el sitio, también: gastar los otros dos avisos no apaga este.
  await db.exec(`UPDATE sitio.ajustes SET valor = '2' WHERE clave = 'copias_por_dia'`);
  assert.deepEqual(await aviso(9, 'e@ejemplo.com'), ['tope', 'copias_por_dia', true]);
  assert.deepEqual(await aviso(10, 'f@ejemplo.com'), ['tope', 'copias_por_dia', false]);
  assert.equal((await correos(db)).length, 2, 'salieron solo las dos copias de antes de los topes');
  // Es un hecho fijo de la hoja: reintentarla responde lo mismo, sin otra copia.
  const otra = await registrar(db, { id: id(2), correo: 'a@ejemplo.com' });
  assert.equal(otra.nuevo, false);
  assert.equal(otra.aviso_de_tope, true);
  assert.equal((await correos(db)).length, 2);
  // La regla de la base: cuál tope, solo en una copia retenida por un tope, y solo uno de los tres.
  const envio = (await db.query(`SELECT reclamacion_id FROM sitio.reclamacion_envios WHERE motivo = 'sospecha'`)).rows[0].reclamacion_id;
  await assert.rejects(db.query(`INSERT INTO sitio.reclamacion_envios (reclamacion_id, que, resultado, motivo, resuelto_en, tope)
    VALUES ($1, 'copia', 'no_salio', 'sospecha', now(), 'copias_por_dia')`, [envio]), /reclamacion_envios_tope_check/);
  await assert.rejects(db.query(`INSERT INTO sitio.reclamacion_envios (reclamacion_id, que, resultado, motivo, resuelto_en, tope)
    VALUES ($1, 'copia', 'no_salio', 'tope', now(), 'otro_tope')`, [envio]), /reclamacion_envios_tope_check/);
  // Tampoco en una copia que salió, donde el motivo está vacío: ni al anotarla ni al saber qué contestó Resend.
  await assert.rejects(db.query(`INSERT INTO sitio.reclamacion_envios (reclamacion_id, que, resultado, solicitud_id, tope)
    VALUES ($1, 'copia', 'en_camino', 99, 'copias_por_dia')`, [envio]), /reclamacion_envios_tope_check/);
  await assert.rejects(db.exec(`UPDATE sitio.reclamacion_envios SET resultado = 'enviado', resuelto_en = now(), tope = 'copias_por_dia'
    WHERE resultado = 'en_camino'`), /reclamacion_envios_tope_check/);
});

// Una hoja con su copia retenida, puesta a mano a una hora dada, para probar el cambio de día.
async function hojaPuesta(db, n, hora, tope) {
  await db.exec(`UPDATE sitio.libro_numeracion SET ultimo = ultimo + 1 WHERE unica`);
  await db.query(`INSERT INTO sitio.reclamaciones (id, anio, correlativo, recibida_en, fecha_recibida, proveedor_nombre, proveedor_correo,
      nombre, documento_tipo, documento_numero, domicilio, correo, es_menor_de_edad, bien_tipo, bien_descripcion, tipo, detalle, pedido,
      plazo_dias_habiles, responder_hasta, aviso_version)
    SELECT $1, extract(year FROM ($2::timestamptz AT TIME ZONE sitio.zona())::date), (SELECT ultimo FROM sitio.libro_numeracion), $2::timestamptz,
      ($2::timestamptz AT TIME ZONE sitio.zona())::date, 'Coddvisor', 'equipo@coddvisor.com', 'Rosa Quispe Mamani', 'dni', '12345678',
      'Av. Ejército 123', 'rosa@ejemplo.com', false, 'servicio', 'El plan', 'reclamo', 'Me cobraron dos veces.', 'Que me devuelvan.', 15,
      ($2::timestamptz AT TIME ZONE sitio.zona())::date + 30, $3`, [id(n), hora, AVISO_VERSION]);
  await db.query(`INSERT INTO sitio.reclamacion_envios (reclamacion_id, que, resultado, motivo, resuelto_en, encolado_en, tope)
    VALUES ($1, 'copia', 'no_salio', 'tope', now(), $3::timestamptz, $2)`, [id(n), tope, hora]);
}
const abre = async (db, n) => (await db.query('SELECT sitio.abre_el_aviso_de_tope(r) AS a FROM sitio.reclamaciones r WHERE r.id = $1', [id(n)])).rows[0].a;

test('el día del aviso es el de Lima, no el de UTC', async () => {
  const db = await baseNueva();
  await hojaPuesta(db, 1, '2027-03-10 23:59:00-05', 'copias_por_dia');
  await hojaPuesta(db, 2, '2027-03-11 00:00:01-05', 'copias_por_dia');
  await hojaPuesta(db, 3, '2027-03-11 18:00:00-05', 'copias_por_dia');
  // 20:00 en Lima ya es el día 12 en UTC: sigue siendo el 11.
  await hojaPuesta(db, 4, '2027-03-11 20:00:00-05', 'copias_por_dia');
  await hojaPuesta(db, 5, '2027-03-11 21:00:00-05', 'copias_por_correo_dia');
  // Una retenida antes de esta migración (sin decir cuál tope) no avisa ni gasta ningún aviso.
  await hojaPuesta(db, 6, '2027-03-12 08:00:00-05', null);
  await hojaPuesta(db, 7, '2027-03-12 09:00:00-05', 'copias_por_dia');
  assert.deepEqual([await abre(db, 1), await abre(db, 2), await abre(db, 3), await abre(db, 4), await abre(db, 5), await abre(db, 6), await abre(db, 7)],
    [true, true, false, false, true, false, true]);
});

test('la función nueva del aviso de tope y la que se volvió a crear no se llaman desde fuera', async () => {
  const db = await baseNueva();
  for (const papel of ['anon', 'authenticated']) {
    for (const f of ['sitio.abre_el_aviso_de_tope(sitio.reclamaciones)', 'sitio.encolar_envio(uuid, text, uuid, text, text, text)']) {
      assert.equal((await db.query(`SELECT has_function_privilege($1, $2, 'EXECUTE') AS p`, [papel, f])).rows[0].p, false, `${papel}: ${f}`);
    }
  }
});

test('la migración del aviso de tope se detiene sin cambiar nada si todavía falta la del sello', async () => {
  const db = await baseNueva({ antesDe: '20261129000000_sitio_libro_sello.sql' });
  const sql = readFileSync(new URL('../supabase/migraciones/20261129010000_sitio_libro_aviso_de_tope.sql', import.meta.url), 'utf8');
  await assert.rejects(db.exec(sql), /Falta la migración del sello del libro/);
  assert.equal((await db.query(`SELECT count(*)::int AS n FROM information_schema.columns WHERE table_schema = 'sitio'
    AND table_name = 'reclamacion_envios' AND column_name = 'tope'`)).rows[0].n, 0, 'sin la columna nueva');
  assert.equal((await db.query(`SELECT to_regprocedure('sitio.abre_el_aviso_de_tope(sitio.reclamaciones)') AS f`)).rows[0].f, null);
  assert.ok((await db.query(`SELECT to_regprocedure('sitio.encolar_envio(uuid, text, uuid, text, text)') AS f`)).rows[0].f, 'encolar_envio sigue como estaba');
});

test('una hoja no se cambia, no se borra y la tabla no se vacía, tampoco desde el SQL Editor por error', async () => {
  const db = await baseConClave();
  await registrar(db);
  await assert.rejects(db.exec(`UPDATE sitio.reclamaciones SET detalle = 'Otra cosa que no escribió'`), /no se cambia/);
  await assert.rejects(db.exec(`UPDATE sitio.reclamaciones SET olvidada_en = now(), nombre = NULL`), /no se cambia/, 'olvidar antes de tiempo');
  await assert.rejects(db.exec(`DELETE FROM sitio.reclamaciones`), /no se cambia ni se borra/);
  await assert.rejects(db.exec(`TRUNCATE sitio.reclamaciones CASCADE`), /solo se anexa/);
  await assert.rejects(db.exec(`UPDATE sitio.libro_numeracion SET ultimo = 0`), /solo sube/);
  await assert.rejects(db.exec(`DELETE FROM sitio.parametros_legales`), /solo se anexa/);
});

test('pasados los años de conservación se vacían los datos de la persona; antes, no', async () => {
  const db = await baseConEquipo();
  await registrar(db);
  // Una hoja de hace tres años, escrita como la habría dejado la función entonces.
  await db.exec(`ALTER TABLE sitio.reclamaciones DISABLE TRIGGER USER`);
  await db.query(`INSERT INTO sitio.reclamaciones SELECT * FROM jsonb_populate_record(NULL::sitio.reclamaciones,
    (SELECT to_jsonb(r) || jsonb_build_object('id', $1::uuid, 'correlativo', 99, 'recibida_en', now() - interval '3 years') FROM sitio.reclamaciones r LIMIT 1))`, [id(9)]);
  await db.exec(`ALTER TABLE sitio.reclamaciones ENABLE TRIGGER USER`);
  await db.query(`INSERT INTO sitio.reclamacion_respuestas (id, reclamacion_id, respondida_por, texto, respondida_en)
    VALUES (gen_random_uuid(), $1, 'soporte@coddvisor.com', 'Estimada Rosa, le devolvimos el cobro.', now() - interval '3 years')`, [id(9)]);
  await equipo(db, 'public.sitio_reclamaciones_equipo()');
  const filas = (await db.query('SELECT id, nombre, documento_numero, correo, detalle, tipo, olvidada_en FROM sitio.reclamaciones ORDER BY correlativo')).rows;
  assert.equal(filas[0].nombre, 'Rosa Quispe Mamani', 'la de hoy sigue entera');
  assert.equal(filas[1].nombre, null);
  assert.equal(filas[1].documento_numero, null);
  assert.equal(filas[1].detalle, null);
  assert.equal(filas[1].tipo, 'reclamo', 'queda el tipo');
  assert.ok(filas[1].olvidada_en);
  assert.equal((await db.query('SELECT texto FROM sitio.reclamacion_respuestas WHERE reclamacion_id = $1', [id(9)])).rows[0].texto, null);
});

// ---------- El panel ----------

test('solo quien atiende el libro ve las hojas; el integrante no', async () => {
  const db = await baseConEquipo();
  await registrar(db);
  await assert.rejects(equipo(db, 'public.sitio_reclamaciones_equipo()', [], ID_ANA), /no permite/);
  const d = await equipo(db, 'public.sitio_reclamaciones_equipo()', [], ID_LUIS);
  assert.equal(d.por_responder_total, 1);
  const h = d.por_responder[0];
  assert.equal(h.nombre, 'Rosa Quispe Mamani');
  assert.equal(h.documento_texto, 'DNI');
  assert.equal(h.monto_texto, 'S/ 120.50');
  assert.ok(h.dias_restantes >= 10 && h.dias_restantes <= 15, 'el plazo a la vista: ' + h.dias_restantes);
  assert.deepEqual(d.faltan_feriados.filter((a) => a <= 2027), [], 'los feriados de 2026 y 2027 están cargados');
  assert.equal(d.correo_listo, true);
  const yo = await equipo(db, 'public.sitio_estado_ingreso()', [], ID_LUIS);
  assert.ok(yo.permisos.includes('atender_reclamos'));
});

test('responder: se anexa, sale al correo de la persona, una vez aunque se toque dos veces', async () => {
  const db = await baseConEquipo();
  const r = await registrar(db);
  const resp = '22222222-aaaa-4aaa-8aaa-000000000001';
  const texto = 'Le devolvimos el cobro repetido el 30 de noviembre. Disculpe la molestia.';
  const a = await equipo(db, 'public.sitio_responder_reclamacion($1, $2, $3, NULL)', [r.id, resp, texto], ID_LUIS);
  assert.equal(a.resultado, 'en_camino');
  const b = await equipo(db, 'public.sitio_responder_reclamacion($1, $2, $3, NULL)', [r.id, resp, texto], ID_LUIS);
  assert.equal(b.repetida, true, 'doble clic');
  const enviados = await correos(db);
  assert.equal(enviados.length, 2, 'la copia y una respuesta');
  assert.deepEqual(enviados[1].body.to, ['rosa@ejemplo.com']);
  assert.match(enviados[1].body.subject, /^Respuesta a su reclamo: hoja de reclamación N\.° /);
  assert.ok(enviados[1].body.text.includes(texto));
  assert.ok(!enviados[1].body.text.includes('luis@coddvisor.com'), 'no dice quién del equipo respondió');
  // Otra persona que tenía la pantalla abierta sin ver esa respuesta no manda otra a ciegas.
  await assert.rejects(equipo(db, 'public.sitio_responder_reclamacion($1, gen_random_uuid(), $2, NULL)', [r.id, 'Otra respuesta distinta'], ID_SOPORTE), /mientras usted escribía/);
  const d = await equipo(db, 'public.sitio_reclamaciones_equipo()', [], ID_LUIS);
  assert.equal(d.por_responder_total, 0);
  assert.equal(d.respondidas[0].respuestas[0].respondida_por, 'luis@coddvisor.com');
  assert.equal(d.respondidas[0].respuestas[0].a_tiempo, true);
  await assert.rejects(db.exec(`UPDATE sitio.reclamacion_respuestas SET texto = 'Cambiada después'`), /no se cambia/);
});

test('qué contestó Resend: enviado o falló, y un correo que falló se puede mandar otra vez', async () => {
  const db = await baseConEquipo();
  const r = await registrar(db);
  const [copia] = await correos(db);
  await db.query(`INSERT INTO net._http_response (id, status_code, error_msg) VALUES ($1, 422, 'dominio sin verificar')`, [copia.id]);
  assert.deepEqual(await anon(db, 'public.sitio_copia_reclamacion($1)', [r.id]), { resultado: 'fallo', motivo: null });
  const d = await equipo(db, 'public.sitio_reclamaciones_equipo()');
  const envio = d.por_responder[0].envios[0];
  assert.equal(envio.resultado, 'fallo');
  assert.match(envio.detalle, /422/);
  const otra = await equipo(db, 'public.sitio_reenviar_reclamacion($1)', [envio.id]);
  assert.equal(otra.resultado, 'en_camino');
  await assert.rejects(equipo(db, 'public.sitio_reenviar_reclamacion($1)', [envio.id]), /ya va en camino/);
  const nuevo = (await correos(db)).at(-1);
  await db.query(`INSERT INTO net._http_response (id, status_code) VALUES ($1, 200)`, [nuevo.id]);
  assert.equal((await anon(db, 'public.sitio_copia_reclamacion($1)', [r.id])).resultado, 'enviado');
  await assert.rejects(db.exec(`UPDATE sitio.reclamacion_envios SET resultado = 'en_camino', resuelto_en = NULL`), /solo pasa/);
});

test('una hoja que llenó un robot se descarta: sale de «por responder», no se borra y queda a la vista', async () => {
  const db = await baseConEquipo();
  const r = await registrar(db);
  await assert.rejects(equipo(db, `public.sitio_descartar_reclamacion($1, 'otro')`, [r.id]), /Elija/);
  await assert.rejects(equipo(db, `public.sitio_descartar_reclamacion($1, 'robot')`, [r.id], ID_ANA), /no permite/);
  await equipo(db, `public.sitio_descartar_reclamacion($1, 'robot')`, [r.id], ID_LUIS);
  const d = await equipo(db, 'public.sitio_reclamaciones_equipo()');
  assert.equal(d.por_responder_total, 0);
  assert.equal(d.descartadas[0].descarte.motivo, 'robot');
  assert.equal(d.descartadas[0].descarte.descartada_por, 'luis@coddvisor.com');
  await assert.rejects(db.exec(`DELETE FROM sitio.reclamacion_descartes`), /solo se anexa/);
  // Una respondida no se descarta.
  const otra = await registrar(db, { id: id(2), correo: 'b@ejemplo.com' });
  await equipo(db, `public.sitio_responder_reclamacion($1, gen_random_uuid(), 'Le respondemos a tiempo, gracias.', NULL)`, [otra.id]);
  await assert.rejects(equipo(db, `public.sitio_descartar_reclamacion($1, 'prueba')`, [otra.id]), /ya tiene respuesta/);
});

// ---------- Lo que dice el sitio y lo que guarda la base ----------

test('el sitio y la base dicen lo mismo: plazo, documentos, tipos, productos y montos', async () => {
  const db = await baseNueva();
  const hoy = (await db.query(`SELECT sitio.parametro_legal('libro_dias_habiles_respuesta', (now() AT TIME ZONE 'America/Lima')::date) AS v`)).rows[0].v;
  assert.equal(Number(hoy), PLAZO_DIAS_HABILES);
  for (const [lista, fn] of [[documentos, 'documento_texto'], [tipos, 'tipo_texto'], [bienes, 'bien_texto']]) {
    for (const x of lista) {
      assert.equal((await db.query(`SELECT sitio.${fn}($1) AS t`, [x.codigo])).rows[0].t, x.texto, `${fn}(${x.codigo})`);
    }
  }
  const prov = (await db.query('SELECT nombre, ruc, domicilio, correo FROM sitio.libro_proveedor')).rows;
  assert.deepEqual(prov, [proveedorDelLibro()], 'sitio.libro_proveedor y servidor/titular.js dicen lo mismo');
  for (const m of [0, 7.5, 120.5, 1250, 1234567.89]) {
    assert.equal((await db.query(`SELECT sitio.importe_texto($1, 'PEN') AS t`, [m])).rows[0].t, importeTexto(m), String(m));
  }
});

// ---------- La función que recibe la hoja ----------

test('validar: pide lo de la hoja, revisa el documento y perdona el formato del monto', () => {
  assert.ok(validar(HOJA()).hoja);
  assert.equal(validar(HOJA({ documento_numero: '12 345 678' })).hoja.documento_numero, '12345678');
  assert.match(validar(HOJA({ documento_numero: '1234' })).error, /DNI/);
  assert.equal(validar(HOJA({ documento_numero: '1234' })).campo, 'documento_numero');
  assert.match(validar(HOJA({ correo: 'rosa' })).error, /correo/);
  assert.match(validar(HOJA({ es_menor_de_edad: true })).error, /padre/);
  assert.equal(validar(HOJA({ apoderado_nombre: 'Alguien' })).hoja.apoderado_nombre, null, 'sin ser menor, no se guarda');
  assert.match(validar(HOJA({ tipo: 'otro' })).error, /reclamo o una queja/);
  assert.match(validar(HOJA({ detalle: 'corto' })).error, /qué pasó/);
  assert.equal(validar(HOJA({ monto: '' })).hoja.moneda_codigo, null);
  assert.equal(validar(HOJA({ monto: 'S/ 1,250.50' })).hoja.monto, 1250.5);
  assert.equal(leerMonto('1.250'), 1250);
  assert.equal(leerMonto('12,5'), 12.5);
  assert.ok(Number.isNaN(leerMonto('doce')));
  assert.match(validar(HOJA({ monto: 'doce soles' })).error, /monto/);
  assert.match(validar(HOJA({ detalle: '😡😡😡😡😡' })).error, /qué pasó/, 'cinco emojis son cinco letras, como en la base');
});

// Cambia `fetch`: las llamadas a Supabase van a la base de prueba (como anon) y las de Resend se anotan.
function redFalsa(db, { supabaseCaido = false } = {}) {
  const correosEquipo = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (url, op) => {
    url = String(url);
    if (url.startsWith('https://api.resend.com/')) {
      correosEquipo.push(JSON.parse(op.body));
      return new Response('{}', { status: 200 });
    }
    const m = /\/rest\/v1\/rpc\/(\w+)$/.exec(url);
    if (!m) throw new Error('llamada inesperada: ' + url);
    if (supabaseCaido) throw new TypeError('fetch failed');
    const args = JSON.parse(op.body);
    const nombres = Object.keys(args);
    // PostgREST pasa los encabezados a la base en request.headers, con el nombre en minúsculas.
    const cabeceras = Object.fromEntries(Object.entries(op.headers || {}).map(([k, v]) => [k.toLowerCase(), v]));
    try {
      const r = await como(db, 'anon', `SELECT public.${m[1]}(${nombres.map((n, i) => `${n} => $${i + 1}`).join(', ')}) AS r`, nombres.map((n) => args[n]), { cabeceras });
      return new Response(JSON.stringify(r.rows[0].r ?? null), { status: 200 });
    } catch (e) {
      const estado = /permission/.test(e.message) ? 401 : 400;
      return new Response(JSON.stringify({ code: e.code, message: e.message }), { status: estado });
    }
  };
  return { correosEquipo, restaurar: () => { globalThis.fetch = original; } };
}
// Como llega a Cloudflare: con el sello del sitio en sus variables y la IP en cf-connecting-ip.
const enviar = (d, env = {}, origen = 'https://www.coddvisor.com', cabeceras = { 'cf-connecting-ip': '190.42.7.9' }) => onRequestPost({
  request: new Request('https://www.coddvisor.com/api/libro', { method: 'POST', headers: { origin: origen, ...cabeceras }, body: JSON.stringify(d) }),
  env: { SITIO_SELLO: SELLO, ...env },
});

test('la función guarda la hoja, responde su número y avisa al equipo una vez, sin el documento', async () => {
  const db = await baseConClave();
  const red = redFalsa(db);
  try {
    const env = { RESEND_API_KEY: 'clave-de-prueba' };
    const a = await enviar(HOJA(), env);
    assert.equal(a.status, 200);
    const c = await a.json();
    assert.equal(c.ok, true);
    assert.match(c.numero, /^000000001-/);
    assert.equal(c.monto_texto, 'S/ 120.50');
    assert.equal((await (await enviar(HOJA(), env)).json()).numero, c.numero, 'doble clic');
    assert.equal(red.correosEquipo.length, 1);
    const aviso = red.correosEquipo[0];
    assert.deepEqual(aviso.to, ['equipo@coddvisor.com']);
    assert.match(aviso.subject, /responder hasta el \d\d\/\d\d\/\d{4}/);
    assert.ok(!aviso.text.includes('12345678') && !aviso.text.includes('Ejército'), 'el documento y el domicilio no van al buzón');
    const fila = (await db.query('SELECT proveedor_nombre, proveedor_correo, aviso_version FROM sitio.reclamaciones')).rows[0];
    assert.equal(fila.proveedor_correo, 'equipo@coddvisor.com');
    assert.equal(fila.aviso_version, AVISO_VERSION);
  } finally { red.restaurar(); }
});

test('si lo llena un robot, la hoja se guarda pero no sale ningún correo', async () => {
  const db = await baseConClave();
  const red = redFalsa(db);
  try {
    const r = await enviar({ ...HOJA(), sitio_web: 'https://spam.example' }, { RESEND_API_KEY: 'clave' });
    assert.equal(r.status, 200);
    assert.equal((await r.json()).copia.motivo, 'sospecha');
    assert.equal(red.correosEquipo.length, 0);
    assert.equal((await correos(db)).length, 0);
  } finally { red.restaurar(); }
});

test('pasadas las copias del día, el equipo recibe un solo aviso, «Se acabaron las copias de hoy:», y el panel cuenta las retenidas', async () => {
  const db = await baseConEquipo();
  await db.exec(`UPDATE sitio.ajustes SET valor = '1' WHERE clave = 'copias_por_dia'`);
  const red = redFalsa(db);
  try {
    const env = { RESEND_API_KEY: 'clave' };
    const hoja = async (n) => (await enviar(HOJA({ id: id(n), correo: `p${n}@ejemplo.com` }), env)).json();
    const primera = await hoja(1);
    assert.equal(primera.copia.resultado, 'en_camino');
    assert.equal('aviso_de_tope' in primera || 'tope' in primera, false, 'al navegador no le llega');
    for (const n of [2, 3, 4]) assert.equal((await hoja(n)).copia.motivo, 'tope', `la hoja ${n} se guarda sin copia`);
    assert.equal((await hoja(2)).copia.motivo, 'tope', 'reintento');
    assert.equal(red.correosEquipo.length, 2, 'el de la hoja que salió y uno solo por las tres retenidas');
    const [normal, tope] = red.correosEquipo;
    assert.match(normal.subject, /^Hoja de reclamación/);
    assert.match(tope.subject, /^Se acabaron las copias de hoy: Hoja de reclamación N\.° 000000002-/);
    assert.match(tope.text, /también las de personas/);
    assert.match(tope.text, /único aviso de hoy por este tope/);
    assert.match(tope.text, /Enviar otra vez/);
    assert.ok(!tope.text.includes('12345678') && !tope.text.includes('Ejército'), 'ni el documento ni el domicilio');
    // El panel cuenta las tres, y el aviso baja a medida que el equipo resuelve cada una.
    const panel = () => equipo(db, 'public.sitio_reclamaciones_equipo()');
    const d = await panel();
    assert.equal(d.tope_pendientes, 3);
    assert.equal(d.sin_sello_pendientes, 0);
    assert.equal(d.dias_de_los_avisos, 7, 'el panel lee de la base cuántos días miran sus avisos');
    const retenidas = (await db.query(`SELECT r.id, e.id AS envio FROM sitio.reclamaciones r JOIN sitio.reclamacion_envios e
      ON e.reclamacion_id = r.id AND e.tope = 'copias_por_dia' ORDER BY r.correlativo`)).rows;
    await equipo(db, `public.sitio_descartar_reclamacion($1, 'robot')`, [retenidas[0].id]);
    assert.equal((await panel()).tope_pendientes, 2, 'descartada');
    assert.equal((await equipo(db, 'public.sitio_reenviar_reclamacion($1)', [retenidas[1].envio])).resultado, 'en_camino',
      'el equipo puede mandar la copia pasado el tope');
    assert.equal((await panel()).tope_pendientes, 1, 'su copia salió');
    // Cada envío le dice al panel cuál tope fue: el de la hoja que sigue retenida y el de la reenviada,
    // que no se borra.
    const envios = (await panel()).por_responder.flatMap((h) => h.envios).filter((e) => e.motivo === 'tope');
    assert.deepEqual(envios.map((e) => e.tope), ['copias_por_dia', 'copias_por_dia']);
    // Una copia retenida antes de esta migración dice «tope», sin saber cuál: también se cuenta.
    await hojaPuesta(db, 9, new Date().toISOString(), null);
    assert.equal((await panel()).tope_pendientes, 2);
  } finally { red.restaurar(); }
});

test('quien gasta temprano el aviso del tope de un correo no apaga el de las copias del día', async () => {
  const db = await baseConClave();
  await db.exec(`UPDATE sitio.ajustes SET valor = '4' WHERE clave = 'copias_por_dia'`);
  const red = redFalsa(db);
  try {
    let n = 0;
    const desde = async (correo) => {
      n += 1;
      const r = await enviar(HOJA({ id: id(n), correo }), { RESEND_API_KEY: 'clave' }, undefined, { 'cf-connecting-ip': `200.48.50.${n}` });
      return (await r.json()).copia;
    };
    // A primera hora, un robot deja cuatro hojas para un mismo correo: la cuarta gasta el aviso de ese tope.
    for (let i = 0; i < 3; i++) assert.equal((await desde('robot@ejemplo.com')).resultado, 'en_camino');
    assert.equal((await desde('robot@ejemplo.com')).motivo, 'tope');
    // Después gasta la última copia del día con otro correo. La persona que llega luego se queda sin copia.
    assert.equal((await desde('otro@ejemplo.com')).resultado, 'en_camino');
    assert.equal((await desde('persona@ejemplo.com')).motivo, 'tope');
    assert.equal((await desde('otra.persona@ejemplo.com')).motivo, 'tope');
    const asuntos = red.correosEquipo.map((c) => c.subject);
    assert.equal(asuntos.filter((s) => s.startsWith('Tope de copias: ')).length, 1, 'el del tope del correo');
    assert.equal(asuntos.filter((s) => s.startsWith('Se acabaron las copias de hoy: ')).length, 1, 'y, aparte, el de las copias del día');
    assert.equal(asuntos.length, 4 + 2, 'cuatro copias que salieron, cada una con su aviso, y los dos de los topes');
    assert.ok(red.correosEquipo.find((c) => c.subject.startsWith('Tope de copias: ')).text.includes('Las demás personas siguen recibiendo su copia'));
  } finally { red.restaurar(); }
});

test('si la base rechaza un dato, la persona lee que lo revise (400), no que el sistema falló', async () => {
  const db = await baseConClave();
  await db.exec(`ALTER TABLE sitio.reclamaciones ADD CONSTRAINT prueba_rechazo CHECK (nombre IS DISTINCT FROM 'Nombre Rechazado')`);
  const red = redFalsa(db);
  try {
    const r = await enviar(HOJA({ nombre: 'Nombre Rechazado' }));
    assert.equal(r.status, 400);
    assert.match((await r.json()).error, /Revise lo que escribió/);
  } finally { red.restaurar(); }
});

test('si la base no responde, la función lo dice (503) para que el navegador muestre la hoja', async () => {
  const db = await baseNueva();
  const red = redFalsa(db, { supabaseCaido: true });
  try {
    assert.equal((await enviar(HOJA())).status, 503);
    assert.equal((await enviar(HOJA({ correo: 'mal' }))).status, 400);
    assert.equal((await enviar(HOJA(), {}, 'https://otro.com')).status, 403);
  } finally { red.restaurar(); }
});

test('sin el sello en Cloudflare la hoja se guarda, la copia no sale y el aviso al equipo dice qué revisar', async () => {
  const db = await baseConClave();
  const red = redFalsa(db);
  try {
    let n = 0;
    for (const SITIO_SELLO of [undefined, 'corto', 'un-sello-distinto-de-mas-de-32-letras']) {
      n += 1;
      const r = await enviar(HOJA({ id: id(n), correo: `p${n}@ejemplo.com` }), { SITIO_SELLO, RESEND_API_KEY: 'clave' });
      assert.equal(r.status, 200, String(SITIO_SELLO));
      const c = await r.json();
      assert.match(c.numero, new RegExp(`^00000000${n}-`));
      assert.equal(c.copia.motivo, 'sin_sello');
    }
    assert.equal((await correos(db)).length, 0, 'ninguna copia salió');
    assert.equal(red.correosEquipo.length, 3, 'un aviso por hoja, como siempre: no hay alarma aparte');
    const aviso = red.correosEquipo[0];
    assert.match(aviso.subject, /^Sin sello: Hoja de reclamación/);
    assert.match(aviso.text, /SITIO_SELLO/);
    assert.match(aviso.text, /Enviar otra vez/);
    assert.ok(!aviso.text.includes('12345678') && !aviso.text.includes('Ejército'), 'ni el documento ni el domicilio');
  } finally { red.restaurar(); }
});

test('una hoja sin sello con el campo trampa lleno no avisa al equipo', async () => {
  const db = await baseConClave();
  const red = redFalsa(db);
  try {
    const r = await enviar({ ...HOJA(), sitio_web: 'https://spam.example' }, { SITIO_SELLO: undefined, RESEND_API_KEY: 'clave' });
    assert.equal(r.status, 200);
    assert.equal(red.correosEquipo.length, 0);
  } finally { red.restaurar(); }
});

test('la dirección que cuenta es la que da Cloudflare, no la que manda el navegador', async () => {
  // La función arma los encabezados de cero: un x-coddvisor-ip del navegador no pasa.
  const pedido = new Request('https://www.coddvisor.com/api/libro', { headers: { 'cf-connecting-ip': '190.42.7.9', 'x-coddvisor-ip': '1.1.1.1' } });
  assert.equal(encabezadosDelSello({ SITIO_SELLO: SELLO }, pedido)['x-coddvisor-ip'], '190.42.7.9');
  const db = await baseConClave();
  await db.exec(`UPDATE sitio.ajustes SET valor = '1' WHERE clave = 'copias_por_ip_dia'`);
  const red = redFalsa(db);
  try {
    const desde = async (n, cf, inventada) => (await (await enviar(HOJA({ id: id(n), correo: `p${n}@ejemplo.com` }), {}, undefined,
      { 'cf-connecting-ip': cf, 'x-coddvisor-ip': inventada })).json()).copia;
    assert.equal((await desde(1, '190.42.7.9', '1.1.1.1')).resultado, 'en_camino');
    assert.equal((await desde(2, '190.42.7.9', '8.8.8.8')).motivo, 'tope', 'cambiar x-coddvisor-ip no da otra copia');
    // Otra dirección de Cloudflare, de otro grupo, sí: a la base le llegó la IP de verdad.
    assert.equal((await desde(3, await otroGrupo(db, '190.42.7.9'), '190.42.7.9')).resultado, 'en_camino');
  } finally { red.restaurar(); }
});

// ---------- El enlace visible y permanente ----------

test('todo molde público lleva el enlace al libro en su pie, y toda página usa un molde', () => {
  const carpeta = (c) => new URL('../src/' + c + '/', import.meta.url);
  const pie = readFileSync(new URL('Pie.astro', carpeta('components')), 'utf8');
  assert.match(pie, /<EnlaceLibro \/>/);
  // El pie pone el enlace al final del grupo marcado con `conLibro`: sin esa marca, no saldría en ninguno.
  if (/g\.conLibro/.test(pie)) {
    const nav = readFileSync(new URL('navegacion.ts', carpeta('datos')), 'utf8');
    assert.equal((nav.match(/conLibro: true/g) || []).length, 1, 'un grupo del pie, y uno solo, debe llevar conLibro: true');
  }
  assert.match(readFileSync(new URL('EnlaceLibro.astro', carpeta('components')), 'utf8'), /href="\/libro-de-reclamaciones\/"/);
  for (const molde of readdirSync(carpeta('layouts')).filter((a) => a.endsWith('.astro'))) {
    if (molde === 'Equipo.astro') continue; // el panel del equipo no es público
    const texto = readFileSync(new URL(molde, carpeta('layouts')), 'utf8');
    assert.ok(/<Pie \/>|<EnlaceLibro \/>/.test(texto), `${molde} no lleva el enlace al libro de reclamaciones`);
  }
  const paginas = readdirSync(carpeta('pages'), { recursive: true }).filter((a) => a.endsWith('.astro'));
  for (const p of paginas) {
    const texto = readFileSync(new URL(p, carpeta('pages')), 'utf8');
    assert.ok(/layouts\/(Base|Equipo)\.astro/.test(texto) || /layouts\/\w+\.astro/.test(texto), `${p} no usa un molde`);
  }
});
