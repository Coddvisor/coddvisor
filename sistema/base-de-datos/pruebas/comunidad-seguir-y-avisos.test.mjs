// La comunidad, etapa 3 (arquitectura/propuestas/comunidad-etapa-3.md): seguir,
// «Lo que sigo», los avisos, lo visto de lo sin firma y lo que el correo del día
// guarda en la base. Las puertas se usan y se atacan como lo haría la
// aplicación, con su rol de entrada y la firma del servicio.
//
// Cada puerta corre en su propia transacción, como en el servicio: las de la
// llave y las del correo del día lo exigen (CV324). Lo que hacen las pruebas
// queda guardado: cada prueba crea sus propias personas. Lo que una prueba
// cambia de todos (cerrar el país, un ajuste) se deshace o se vuelve a poner.
//
// Lo que depende de dos conexiones a la vez (dos toques de «Seguir», dos copias
// que arman o toman los correos, anotar tarde) se prueba en el ensayo:
// base-de-datos/ensayo/dos-conexiones.ensayo.mjs.

import assert from 'node:assert/strict';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { after, before, describe, test } from 'node:test';

import { crearBase } from '../verificador/base.mjs';
import { firmar, instalarLlaveDePrueba, ROL_DE_ENTRADA, uuid7 } from './apoyo.mjs';

const PERMISO_DENEGADO = '42501';
const VIOLA_CHEQUEO = '23514';
const VIOLA_UNICO = '23505';
const LIBRO_SOLO_SE_ANEXA = 'CV002';
const CUENTA_INACTIVA = 'CV301';
const SIN_PERFIL = 'CV310';
const LLAVE_INVALIDA = 'CV315';
const DEMASIADOS_PEDIDOS = 'CV320';
const COMUNIDAD_CERRADA = 'CV322';
const TRANSACCION_COMPARTIDA = 'CV324';
const DESTINO_INVALIDO = 'CV334';
const DEMASIADO_SEGUIDO = 'CV335';
const OPCION_INVALIDA = 'CV336';
const RESPUESTA_INVALIDA = 'CV337';
const CONFIGURACION_INVALIDA = 'CV338';
const CORREO_TERMINADO = 'CV339';
const CONSENTIMIENTO_FUERA_DE_ORDEN = 'CV340';

const u = (valor) => Buffer.from(valor.replaceAll('-', ''), 'hex');
const t = (texto) => (texto == null ? Buffer.alloc(0) : Buffer.from(texto, 'utf8'));
const n4 = (numero) => { const b = Buffer.alloc(4); b.writeInt32BE(numero); return b; };
const n8 = (numero) => { const b = Buffer.alloc(8); b.writeBigInt64BE(BigInt(numero)); return b; };
const siNo = (v) => t(v ? 'si' : 'no');
const huellaDe = (llave) => createHash('sha256').update(llave).digest();

let db;
const comoLaAplicacion = () => db.exec(`set role ${ROL_DE_ENTRADA}`);
async function comoQuienMigra(accion) {
  await db.exec('reset role');
  try {
    return await accion();
  } finally {
    await comoLaAplicacion();
  }
}
const migrar = (sql, parametros = []) => comoQuienMigra(() => db.query(sql, parametros));
const leer = async (sql, parametros = []) => (await migrar(sql, parametros)).rows;

async function codigo(accion) {
  try {
    await accion();
    return null;
  } catch (error) {
    return error.code ?? error.message;
  }
}

// Una transacción que se deshace, y dentro de ella una falla atajada.
async function enUnaTransaccionQueSeDeshace(accion) {
  await db.exec('begin');
  try {
    return await accion();
  } finally {
    await db.exec('rollback');
    await comoLaAplicacion();
  }
}
async function codigoDentro(accion) {
  await db.exec('savepoint intento');
  try {
    await accion();
    await db.exec('release savepoint intento');
    return null;
  } catch (error) {
    await db.exec('rollback to savepoint intento');
    return error.code ?? error.message;
  }
}

// ---------------------------------------------------------------------------
// Las personas y lo que ya existía de la etapa 2
// ---------------------------------------------------------------------------
async function registrarCuenta(nombre) {
  const c = { id: uuid7(), proveedor: uuid7(), correo: `${nombre.toLowerCase()}.${uuid7()}@ejemplo.test`, nombre };
  await db.query('select identidad.registrar_cuenta($1, $2, $3, $4, $5, $6, $7)',
    [c.id, c.proveedor, c.correo, c.nombre, ...firmar('identidad_registrar_cuenta', [u(c.id), u(c.proveedor), t(c.correo), t(c.nombre)])]);
  return { id: c.id, correo: c.correo };
}

async function crearPerfil(cuenta, nombre, { pais = 'PE', id = uuid7() } = {}) {
  await db.query('select comunidad.crear_perfil($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)',
    [id, cuenta, nombre, 'duena', 'bodega', 'arequipa', '2-5', pais,
      ...firmar('comunidad_crear_perfil', [u(id), u(cuenta), t(nombre), t('duena'), t('bodega'), t('arequipa'), t('2-5'), t(pais)])]);
  return id;
}

async function persona(nombre) {
  const cuenta = await registrarCuenta(nombre);
  return { cuenta: cuenta.id, correo: cuenta.correo, perfil: await crearPerfil(cuenta.id, nombre) };
}

const PREGUNTA = '¿Cómo cuadro la caja cuando un cliente me paga con Yape?';
const RESPUESTA = 'Yo anoto cada pago de Yape en el cuaderno y lo cruzo al cerrar.';

async function publicar(p, { espacio = 'caja', texto = PREGUNTA } = {}) {
  const id = uuid7();
  await db.query('select comunidad.publicar($1, $2, $3, $4, $5, $6, $7, $8, $9)',
    [id, p.cuenta, 'pregunta', espacio, null, texto, ...firmar('comunidad_publicar', [u(id), u(p.cuenta), t('pregunta'), t(espacio), t(null), t(texto)])]);
  return id;
}

async function responder(p, padre, texto = RESPUESTA) {
  const id = uuid7();
  await db.query('select comunidad.responder($1, $2, $3, $4, $5, $6, $7)',
    [id, p.cuenta, padre, texto, ...firmar('comunidad_responder', [u(id), u(p.cuenta), u(padre), t(texto)])]);
  return id;
}

const elegir = (p, pregunta, respuesta) => db.query('select comunidad.elegir($1, $2, $3, $4, $5, $6)',
  [p.cuenta, pregunta, respuesta, ...firmar('comunidad_elegir', [u(p.cuenta), u(pregunta), respuesta ? u(respuesta) : Buffer.alloc(0)])]);

const retirar = (p, aporte) => db.query('select comunidad.retirar($1, $2, $3, $4, $5)',
  [p.cuenta, aporte, ...firmar('comunidad_retirar', [u(p.cuenta), u(aporte)])]);

const olvidar = (p) => db.query('select comunidad.olvidar_perfil($1, $2, $3, $4, $5)',
  [p.perfil, p.cuenta, ...firmar('comunidad_olvidar_perfil', [u(p.perfil), u(p.cuenta)])]);

const archivar = (p) => db.query('select comunidad.archivar_perfil($1, $2, $3, $4, $5)',
  [p.perfil, p.cuenta, ...firmar('comunidad_archivar_perfil', [u(p.perfil), u(p.cuenta)])]);

const SIN_FIRMA = 'Me llegó una multa de SUNAT y no sé si la puedo fraccionar.';
async function publicarSinFirma(p, { espacio = 'sunat', texto = SIN_FIRMA } = {}) {
  const id = randomUUID();
  const llave = randomBytes(32);
  const h = huellaDe(llave);
  await db.query('select comunidad.publicar_sin_firma($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)',
    [id, p.cuenta, 'pregunta', espacio, h, null, null, null, texto,
      ...firmar('comunidad_publicar_sin_firma', [u(id), u(p.cuenta), t('pregunta'), t(espacio), h, t(null), t(null), t(null), t(texto)])]);
  return { id, llave };
}
async function responderComoQuienPregunto(p, llave, padre) {
  const id = randomUUID();
  const texto = 'Gracias, ya lo pedí en el banco y me dieron el formulario.';
  await db.query('select comunidad.responder_como_quien_pregunto($1, $2, $3, $4, $5, $6, $7, $8)',
    [id, p.cuenta, llave, padre, texto, ...firmar('comunidad_responder_quien_pregunto', [u(id), u(p.cuenta), llave, u(padre), t(texto)])]);
  return id;
}
const sacarLaTanda = async () => (await db.query('select comunidad.sacar_la_tanda($1, $2, $3) as hizo', firmar('comunidad_sacar_la_tanda', []))).rows[0].hizo;
async function sacarTodo() {
  while (await sacarLaTanda() === 1);
}
const llegaLaTanda = (...ids) => migrar(`update comunidad.sin_firma set tanda_en = date_trunc('minute', now()) - interval '30 minutes'
                                         where id = any($1::uuid[]) and publicado_en is null and anulado_en is null`, [ids]);
async function publicadoSinFirma(p, opciones) {
  const sf = await publicarSinFirma(p, opciones);
  await llegaLaTanda(sf.id);
  await sacarTodo();
  const [{ aporte_id: aporte }] = await leer('select aporte_id from comunidad.sin_firma where id = $1', [sf.id]);
  return { ...sf, aporte };
}

// ---------------------------------------------------------------------------
// Las puertas de esta etapa, como las llama el servicio
// ---------------------------------------------------------------------------
async function seguir(p, tipo, { aporte = null, espacio = null, fila = null, activo = true } = {}) {
  const { rows: [r] } = await db.query('select comunidad.seguir($1, $2, $3, $4, $5, $6, $7, $8, $9) as id',
    [p.cuenta, tipo, aporte, espacio, fila, activo,
      ...firmar('comunidad_seguir', [u(p.cuenta), t(tipo), aporte ? u(aporte) : Buffer.alloc(0), t(espacio), fila ? u(fila) : Buffer.alloc(0), siNo(activo)])]);
  return r.id;
}
const seguirPregunta = (p, aporte, activo = true) => seguir(p, 'pregunta', { aporte, activo });

const yaLoVi = (p, raiz, hasta) => db.query('select comunidad.ya_lo_vi($1, $2, $3, $4, $5, $6)',
  [p.cuenta, raiz, hasta, ...firmar('comunidad_ya_lo_vi', [u(p.cuenta), raiz ? u(raiz) : Buffer.alloc(0), hasta == null ? Buffer.alloc(0) : n4(hasta)])]);

async function misSeguimientos(p, desde = 0) {
  const { rows } = await db.query('select * from comunidad.mis_seguimientos($1, $2, $3, $4, $5)',
    [p.cuenta, desde, ...firmar('comunidad_mis_seguimientos', [u(p.cuenta), n4(desde)])]);
  return rows;
}

async function loQueSigo(p, { antesEn = null, antesRaiz = null } = {}) {
  const micro = antesEn ? n8(Math.round(Date.parse(antesEn) * 1000)) : Buffer.alloc(0);
  const { rows } = await db.query('select * from comunidad.lo_que_sigo($1, $2, $3, $4, $5, $6)',
    [p.cuenta, antesEn, antesRaiz, ...firmar('comunidad_lo_que_sigo', [u(p.cuenta), micro, antesRaiz ? u(antesRaiz) : Buffer.alloc(0)])]);
  return rows;
}

async function misAvisos(p) {
  const { rows } = await db.query('select * from comunidad.mis_avisos($1, $2, $3, $4)',
    [p.cuenta, ...firmar('comunidad_mis_avisos', [u(p.cuenta)])]);
  return rows;
}
const avisoDe = async (p, raiz) => (await misAvisos(p)).find((a) => a.tipo_codigo === 'pregunta' && a.raiz_id === raiz) ?? null;

async function novedadesSinFirma(p, llaves) {
  const marcas = llaves.map((_, i) => `$${i + 5}::bytea`);
  const [vence, numero, firma] = firmar('comunidad_novedades_sin_firma', [u(p.cuenta), ...llaves]);
  const { rows } = await db.query(`select * from comunidad.novedades_sin_firma($1, array[${marcas.join(', ') || ''}]::bytea[], $2, $3, $4)`,
    [p.cuenta, vence, numero, firma, ...llaves]);
  return rows;
}
const yaViLoSinFirma = (p, llave, hasta) => db.query('select comunidad.ya_vi_lo_sin_firma($1, $2, $3, $4, $5, $6)',
  [p.cuenta, llave, hasta, ...firmar('comunidad_ya_vi_sin_firma', [u(p.cuenta), llave, n4(hasta)])]);

const TEXTO_DEL_CORREO = 'comunidad.correo.pedir_lo_suyo.1';
const AVISO = 'es-PE/2026-12-01';
async function ponerCorreo(p, finalidad, dado, { texto = TEXTO_DEL_CORREO, aviso = AVISO } = {}) {
  const { rows: [r] } = await db.query('select comunidad.poner_correo($1, $2, $3, $4, $5, $6, $7, $8) as dado',
    [p.cuenta, finalidad, dado, texto, aviso, ...firmar('comunidad_poner_correo', [u(p.cuenta), t(finalidad), siNo(dado), t(texto), t(aviso)])]);
  return r.dado;
}
async function miCorreo(p) {
  const { rows } = await db.query('select * from comunidad.mi_correo($1, $2, $3, $4)', [p.cuenta, ...firmar('comunidad_mi_correo', [u(p.cuenta)])]);
  return Object.fromEntries(rows.map((r) => [r.finalidad_codigo, r.esta_dado]));
}
const TEXTO_DE_LA_BAJA = 'comunidad.correo.baja.1';
async function apagarPorEnlace(correo) {
  const { rows: [r] } = await db.query('select comunidad.apagar_correo_por_enlace($1, $2, $3, $4, $5, $6) as apago',
    [correo, TEXTO_DE_LA_BAJA, AVISO, ...firmar('comunidad_apagar_por_enlace', [u(correo), t(TEXTO_DE_LA_BAJA), t(AVISO)])]);
  return r.apago;
}

async function armar(primera = true) {
  const { rows: [r] } = await db.query('select comunidad.armar_el_resumen($1, $2, $3, $4, $5) as revisadas',
    ['PE', primera, ...firmar('comunidad_armar_el_resumen', [t('PE'), siNo(primera)])]);
  return r.revisadas;
}
async function armarTodo() {
  let primera = true;
  while (await armar(primera) > 0) primera = false;
}

const SERVICIO = { proveedor: 'resend', tope: 90, zona: 'UTC', horas: 20 };
async function tomar({ proveedor, tope, zona, horas } = SERVICIO) {
  const { rows } = await db.query('select * from comunidad.tomar_correos($1, $2, $3, $4, $5, $6, $7)',
    [proveedor, tope, zona, horas, ...firmar('comunidad_tomar_correos', [t(proveedor), n4(tope), t(zona), n4(horas)])]);
  return rows;
}
async function anotar(correo, toma, resultado, { error = null, mensaje = null, sinCupoHasta = null } = {}) {
  const { rows: [r] } = await db.query('select comunidad.anotar_correo($1, $2, $3, $4, $5, $6, $7, $8, $9) as cambio',
    [correo, toma, resultado, error, mensaje, sinCupoHasta,
      ...firmar('comunidad_anotar_correo', [u(correo), u(toma), t(resultado), t(error), t(mensaje), sinCupoHasta == null ? Buffer.alloc(0) : n8(sinCupoHasta)])]);
  return r.cambio;
}
async function casos({ proveedor, tope, zona } = SERVICIO) {
  const { rows } = await db.query('select * from comunidad.casos_del_correo($1, $2, $3, $4, $5, $6)',
    [proveedor, tope, zona, ...firmar('comunidad_casos_del_correo', [t(proveedor), n4(tope), t(zona)])]);
  return rows.map((r) => r.caso_codigo).sort();
}
async function anotarAviso({ proveedor, zona } = SERVICIO) {
  const { rows: [r] } = await db.query('select comunidad.anotar_aviso($1, $2, $3, $4, $5) as toca',
    [proveedor, zona, ...firmar('comunidad_anotar_aviso', [t(proveedor), t(zona)])]);
  return r.toca;
}

// Lo que solo ve quien migra.
const filaDe = async (p, tipo, condicion, valores) => (await leer(
  `select s.* from comunidad.seguimiento s join comunidad.participante pa on pa.marcador_id = s.marcador_id
   where pa.cuenta_id = $1 and s.tipo_codigo = $2 ${condicion}`, [p.cuenta, tipo, ...valores]))[0];
const filaDePregunta = (p, raiz) => filaDe(p, 'pregunta', 'and s.raiz_id = $3', [raiz]);
const participanteDe = async (p) => (await leer('select * from comunidad.participante where cuenta_id = $1', [p.cuenta]))[0];
const correosDe = async (p) => leer(`select d.* from comunidad.correo_del_dia d join comunidad.participante pa
                                     on pa.marcador_de_correo_id = d.marcador_de_correo_id where pa.cuenta_id = $1 order by d.fecha_del_resumen`, [p.cuenta]);
const numeroDe = async (aporte) => (await leer('select numero_en_el_hilo from comunidad.aporte where id = $1', [aporte]))[0].numero_en_el_hilo;
const ultimoDe = async (raiz) => (await leer('select ultimo_numero from comunidad.hilo where raiz_id = $1 and es_principal', [raiz]))[0].ultimo_numero;

// Qué filas que la aplicación puede leer cambian con una acción (xmin, xmax y ctid).
async function anotacionesLegibles() {
  return comoQuienMigra(async () => {
    const { rows: tablas } = await db.query(`select esquema, tabla from nucleo.tabla_registrada where clase <> 'control' order by 1, 2`);
    const anotaciones = new Map();
    for (const { esquema, tabla } of tablas) {
      const { rows } = await db.query(`select ctid::text as fila, xmin::text as xmin, xmax::text as xmax from ${esquema}.${tabla}`);
      for (const r of rows) anotaciones.set(`${esquema}.${tabla} ${r.fila}`, `${r.xmin}/${r.xmax}`);
    }
    return anotaciones;
  });
}
async function tablasLegiblesQueToca(accion) {
  const antes = await anotacionesLegibles();
  await accion();
  const despues = await anotacionesLegibles();
  const tocadas = new Set();
  for (const [clave, valor] of despues) if (antes.get(clave) !== valor) tocadas.add(clave.split(' ')[0]);
  for (const clave of antes.keys()) if (!despues.has(clave)) tocadas.add(clave.split(' ')[0]);
  return [...tocadas].sort();
}

// Las filas de las tablas de esta etapa, para ver que publicar y responder no las tocan.
const TABLAS_DE_LA_ETAPA = ['seguimiento', 'visto_sin_firma', 'consentimiento_de_correo', 'correo_del_dia', 'corrida_del_correo', 'envio_de_correo'];
async function filasDeLaEtapa() {
  const filas = {};
  for (const tabla of TABLAS_DE_LA_ETAPA) {
    filas[tabla] = (await leer(`select ctid::text || '/' || xmin::text || '/' || xmax::text as f from comunidad.${tabla} order by 1`)).map((r) => r.f);
  }
  return filas;
}

const abrirOCerrar = (escribir) => migrar(`insert into comunidad.apertura (pais_codigo, vigente_desde_en, permite_leer, permite_escribir)
                                            values ('PE', clock_timestamp(), true, $1)`, [escribir]);

before(async () => {
  db = await crearBase();
  await instalarLlaveDePrueba(db);
  for (let intento = 0; ; intento += 1) {
    const [{ paso }] = (await db.query(`select now() > coalesce(max(vigente_desde_en), '-infinity'::timestamptz) as paso from comunidad.apertura where pais_codigo = 'PE'`)).rows;
    if (paso) break;
    if (intento >= 1000) throw new Error('La hora de la base no pasó la última apertura del Perú.');
    await new Promise((listo) => { setTimeout(listo, 1); });
  }
  await db.query(`insert into comunidad.apertura (pais_codigo, vigente_desde_en, permite_leer, permite_escribir) values ('PE', now(), true, true)`);
  await comoLaAplicacion();
});
after(async () => { await db.close(); });

// ---------------------------------------------------------------------------
describe('lo que trae la migración', () => {
  test('el Perú tiene su zona horaria y los ajustes de la etapa, y cada respuesta que ya existía tiene su número en el orden en que salió', async () => {
    assert.deepEqual(await leer(`select zona_horaria from nucleo.pais where codigo = 'PE'`), [{ zona_horaria: 'America/Lima' }]);
    const ajustes = await leer(`select clave, comunidad.ajuste_vigente('PE', clave) as valor from (values ('correo_hora_del_resumen'),
                                 ('horas_para_esperar_ayuda'), ('correo_vencidos_para_avisar')) as x (clave) order by 1`);
    assert.deepEqual(ajustes, [
      { clave: 'correo_hora_del_resumen', valor: 20 },
      { clave: 'correo_vencidos_para_avisar', valor: 10 },
      { clave: 'horas_para_esperar_ayuda', valor: 12 },
    ]);
    // Lo de ejemplo que trajeron las migraciones de la etapa 2.
    const malos = await leer(`
      select a.id from comunidad.aporte a
      where a.nivel > 0 and a.numero_en_el_hilo <> (
        select count(*) from comunidad.aporte b
        where b.raiz_id = a.raiz_id and b.nivel > 0 and (b.publicado_en, b.creado_en, b.id) <= (a.publicado_en, a.creado_en, a.id))`);
    assert.deepEqual(malos, []);
    const hilos = await leer(`select count(*)::int as cuantos from comunidad.hilo h
                              where h.ultimo_numero <> coalesce((select max(a.numero_en_el_hilo) from comunidad.aporte a where a.raiz_id = h.raiz_id), 0)`);
    assert.deepEqual(hilos, [{ cuantos: 0 }]);
  });
});

// ---------------------------------------------------------------------------
describe('todo queda apagado con el país cerrado para escribir', () => {
  test('seguir y pedir el correo fallan (CV322); dejar de seguir y apagar el correo no fallan nunca', async () => {
    const [rosa, eva] = [await persona('Rosa'), await persona('Eva')];
    const raiz = await publicar(eva);
    const fila = await seguirPregunta(rosa, raiz);
    await ponerCorreo(rosa, 'lo_suyo', true);
    await abrirOCerrar(false);
    try {
      assert.equal(await codigo(() => seguirPregunta(rosa, raiz)), COMUNIDAD_CERRADA, 'tampoco lo que ya sigue');
      assert.equal(await codigo(() => seguir(rosa, 'espacio', { espacio: 'sunat' })), COMUNIDAD_CERRADA);
      assert.equal(await codigo(() => seguir(rosa, 'persona', { aporte: raiz })), COMUNIDAD_CERRADA);
      assert.equal(await codigo(() => ponerCorreo(rosa, 'espera_ayuda', true)), COMUNIDAD_CERRADA);
      // Apagar, siempre.
      assert.equal(await seguirPregunta(rosa, raiz, false), fila);
      assert.equal(await ponerCorreo(rosa, 'lo_suyo', false), false);
      assert.equal((await filaDePregunta(rosa, raiz)).esta_activo, false);
      assert.deepEqual(await miCorreo(rosa), { lo_suyo: false });
    } finally {
      await abrirOCerrar(true);
    }
  });

  test('dejar de seguir y apagar el correo no piden un perfil ni la cuenta activa', async () => {
    const [rosa, eva] = [await persona('Rosa'), await persona('Eva')];
    const raiz = await publicar(eva);
    await seguirPregunta(rosa, raiz);
    await ponerCorreo(rosa, 'lo_suyo', true);
    await archivar(rosa);
    assert.equal(await codigo(() => seguirPregunta(rosa, raiz, false)), null);
    assert.equal(await codigo(() => ponerCorreo(rosa, 'lo_suyo', false)), null);
    assert.equal(await codigo(() => seguir(rosa, 'espacio', { espacio: 'sunat' })), SIN_PERFIL);
    assert.equal(await codigo(() => ponerCorreo(rosa, 'lo_suyo', true)), SIN_PERFIL);
  });
});

// ---------------------------------------------------------------------------
describe('el número de cada respuesta en su hilo', () => {
  test('cada respuesta nace con el siguiente número, también lo que saca la tanda, y el hilo guarda el último', async () => {
    const [rosa, eva] = [await persona('Rosa'), await persona('Eva')];
    const sf = await publicadoSinFirma(rosa);
    const r1 = await responder(eva, sf.aporte);
    const r2 = await responder(eva, r1, 'Y si no le alcanza, pida la ampliación del plazo.');
    // Lo que responde quien preguntó espera su tanda y sale con su número.
    const espera = await responderComoQuienPregunto(rosa, sf.llave, r1);
    const r3 = await responder(eva, sf.aporte, 'También puede ir a la oficina de SUNAT con su RUC.');
    await llegaLaTanda(espera);
    await sacarTodo();
    const [{ aporte_id: deLaTanda }] = await leer('select aporte_id from comunidad.sin_firma where id = $1', [espera]);
    assert.deepEqual([await numeroDe(r1), await numeroDe(r2), await numeroDe(r3), await numeroDe(deLaTanda)], [1, 2, 3, 4]);
    assert.equal(await ultimoDe(sf.aporte), 4);
    // La publicación no lleva número, y dos respuestas del hilo nunca el mismo.
    assert.equal(await numeroDe(sf.aporte), null);
    assert.equal(await codigo(() => migrar('update comunidad.aporte set numero_en_el_hilo = 1 where id = $1', [r3])), VIOLA_UNICO);
    assert.equal(await codigo(() => migrar('update comunidad.aporte set numero_en_el_hilo = 1 where id = $1', [sf.aporte])), VIOLA_CHEQUEO);
  });

  test('volver a insertar una respuesta que ya está no sube el número ni toca las filas del hilo', async () => {
    const [rosa, eva] = [await persona('Rosa'), await persona('Eva')];
    const raiz = await publicar(rosa);
    const r = await responder(eva, raiz);
    const columnas = `id, tipo_codigo, nivel, raiz_id, padre_id, nivel_del_padre, pais_codigo, autoria_codigo,
                      autoria_de_la_raiz_codigo, perfil_id, texto, configuracion_de_busqueda, origen_codigo, publicado_en`;
    const antes = await leer('select ctid::text || xmin::text as f from comunidad.hilo where raiz_id = $1', [raiz]);
    await migrar(`insert into comunidad.aporte (${columnas}) select ${columnas} from comunidad.aporte where id = $1 on conflict (id) do nothing`, [r]);
    assert.equal(await ultimoDe(raiz), 1);
    assert.deepEqual(await leer('select ctid::text || xmin::text as f from comunidad.hilo where raiz_id = $1', [raiz]), antes);
  });

  test('lo que sale de circulación deja un hueco: su número no se vuelve a usar', async () => {
    const [rosa, eva] = [await persona('Rosa'), await persona('Eva')];
    const raiz = await publicar(rosa);
    const r1 = await responder(eva, raiz);
    await retirar(eva, r1);
    const r2 = await responder(eva, raiz, 'Otra respuesta, después de retirar la primera.');
    assert.equal(await numeroDe(r2), 2);
  });
});

// ---------------------------------------------------------------------------
describe('seguir', () => {
  test('una pregunta: un doble toque deja una sola fila, dejar de seguir la apaga y se puede volver a seguir', async () => {
    const [rosa, eva] = [await persona('Rosa'), await persona('Eva')];
    const raiz = await publicar(eva);
    const r1 = await responder(eva, raiz);
    const primera = await seguirPregunta(rosa, r1);
    assert.equal(await seguirPregunta(rosa, raiz), primera);
    assert.equal(primera[14], '4', 'su id es al azar');
    const fila = await filaDePregunta(rosa, raiz);
    // Lo que la página le muestra al seguir ya lo vio.
    assert.deepEqual([fila.esta_activo, fila.es_automatico, fila.visto_hasta_numero], [true, false, 1]);
    assert.equal(await seguirPregunta(rosa, raiz, false), primera);
    assert.equal(await seguirPregunta(rosa, raiz, false), primera);
    assert.equal((await filaDePregunta(rosa, raiz)).esta_activo, false);
    assert.equal(await seguirPregunta(rosa, raiz), primera);
    assert.equal((await leer(`select count(*)::int as c from comunidad.seguimiento s join comunidad.participante pa on pa.marcador_id = s.marcador_id
                               where pa.cuenta_id = $1`, [rosa.cuenta]))[0].c, 1);
  });

  test('no se sigue lo que no existe, lo que salió de circulación ni lo de otro país', async () => {
    const [rosa, eva] = [await persona('Rosa'), await persona('Eva')];
    const raiz = await publicar(eva);
    assert.equal(await codigo(() => seguirPregunta(rosa, uuid7())), DESTINO_INVALIDO);
    await retirar(eva, raiz);
    assert.equal(await codigo(() => seguirPregunta(rosa, raiz)), DESTINO_INVALIDO);
    assert.equal(await codigo(() => seguir(rosa, 'tema', { aporte: raiz })), DESTINO_INVALIDO);
    assert.equal(await codigo(() => seguir(rosa, 'espacio', { espacio: 'no-existe' })), 'CV311');
  });

  test('lo propio se sigue solo, sin fila; dejarlo deja una fila apagada, y responder otra vez no lo vuelve a seguir', async () => {
    const [rosa, eva] = [await persona('Rosa'), await persona('Eva')];
    const raiz = await publicar(eva);
    await responder(rosa, raiz);
    assert.equal(await filaDePregunta(rosa, raiz), undefined);
    assert.equal(await seguirPregunta(rosa, raiz), null, 'ya la sigue por ser suya: no hace nada');
    const propia = (await misSeguimientos(rosa)).find((s) => s.raiz_id === raiz);
    assert.deepEqual([propia.seguimiento_id, propia.es_automatico], [null, true]);
    const fila = await seguirPregunta(rosa, raiz, false);
    assert.ok(fila);
    assert.deepEqual([(await filaDePregunta(rosa, raiz)).esta_activo, (await filaDePregunta(rosa, raiz)).es_automatico], [false, true]);
    await responder(rosa, raiz, 'Otra respuesta mía, después de dejar de seguirla.');
    assert.equal((await filaDePregunta(rosa, raiz)).esta_activo, false);
    assert.equal((await misSeguimientos(rosa)).find((s) => s.raiz_id === raiz), undefined);
    // La puede seguir a mano, y entonces cuenta en el tope.
    assert.equal(await seguirPregunta(rosa, raiz), fila);
    assert.deepEqual([(await filaDePregunta(rosa, raiz)).esta_activo, (await filaDePregunta(rosa, raiz)).es_automatico], [true, false]);
  });

  test('a una persona, desde algo que firmó: nunca a una misma, ni desde lo sin firma, ni a quien dejó la comunidad', async () => {
    const [rosa, eva, luz] = [await persona('Rosa'), await persona('Eva'), await persona('Luz')];
    const deEva = await publicar(eva);
    const respuestaDeEva = await responder(eva, await publicar(luz));
    const fila = await seguir(rosa, 'persona', { aporte: respuestaDeEva });
    assert.equal(await seguir(rosa, 'persona', { aporte: deEva }), fila, 'es el mismo perfil');
    assert.equal((await filaDe(rosa, 'persona', 'and s.perfil_id = $3', [eva.perfil])).esta_activo, true);
    // La lista da el id de la fila y un aporte suyo, nunca el id del perfil.
    const enLaLista = (await misSeguimientos(rosa)).find((s) => s.tipo_codigo === 'persona');
    assert.equal(enLaLista.seguimiento_id, fila);
    assert.ok([deEva, respuestaDeEva].includes(enLaLista.aporte_id));
    assert.ok(!Object.values(enLaLista).includes(eva.perfil));
    // A una misma no.
    assert.equal(await codigo(() => seguir(eva, 'persona', { aporte: deEva })), DESTINO_INVALIDO);
    // Lo sin firma no tiene a quién seguir.
    const sf = await publicadoSinFirma(luz);
    assert.equal(await codigo(() => seguir(rosa, 'persona', { aporte: sf.aporte })), DESTINO_INVALIDO);
    // Dejar de seguirla, con el id de la fila.
    assert.equal(await seguir(rosa, 'persona', { fila, activo: false }), fila);
    assert.equal((await filaDe(rosa, 'persona', 'and s.perfil_id = $3', [eva.perfil])).esta_activo, false);
    // Quien dejó la comunidad se muestra como «Alguien que dejó la comunidad»: no se la sigue.
    await archivar(eva);
    assert.equal(await codigo(() => seguir(rosa, 'persona', { aporte: deEva })), DESTINO_INVALIDO);
  });

  test('una fila automática deja de contar cuando la pregunta sale de lo propio: lo propio no pierde su tope', async () => {
    const [rosa, eva] = [await persona('Rosa'), await persona('Eva')];
    const raiz = await publicar(eva);
    await seguir(rosa, 'espacio', { espacio: 'caja' });
    // Una fila automática y encendida de algo que ya no está entre sus 500 aportes más recientes.
    const { marcador_id: m } = await participanteDe(rosa);
    await migrar(`insert into comunidad.seguimiento (id, marcador_id, tipo_codigo, raiz_id, esta_activo, es_automatico, visto_hasta_numero)
                  values (gen_random_uuid(), $1, 'pregunta', $2, true, true, 0)`, [m, raiz]);
    assert.equal((await misSeguimientos(rosa)).find((x) => x.raiz_id === raiz), undefined);
    await responder(eva, raiz);
    assert.equal(await avisoDe(rosa, raiz), null);
  });

  test('un espacio de su país, y el tope de lo que se sigue a mano', async () => {
    const [rosa, eva] = [await persona('Rosa'), await persona('Eva')];
    const fila = await seguir(rosa, 'espacio', { espacio: 'sunat' });
    assert.equal(await seguir(rosa, 'espacio', { espacio: 'sunat' }), fila);
    assert.equal(await seguir(rosa, 'espacio', { espacio: 'sunat', activo: false }), fila);
    assert.equal((await filaDe(rosa, 'espacio', 'and s.espacio_codigo = $3', ['sunat'])).esta_activo, false);
    // 500 preguntas a mano, puestas por quien migra: la 501 no entra. Lo propio no cuenta.
    const { marcador_id: marcador } = await participanteDe(rosa);
    await migrar(`insert into comunidad.seguimiento (id, marcador_id, tipo_codigo, raiz_id, esta_activo, es_automatico, visto_hasta_numero)
                  select gen_random_uuid(), $1, 'pregunta', gen_random_uuid(), true, false, 0 from generate_series(1, 500)`, [marcador]);
    const raiz = await publicar(eva);
    assert.equal(await codigo(() => seguirPregunta(rosa, raiz)), DEMASIADO_SEGUIDO);
    await responder(rosa, raiz);
    assert.equal(await seguirPregunta(rosa, raiz), null, 'lo propio ya se sigue sin contar en el tope');
  });

  test('la base impide dos filas con el mismo destino, lo automático fuera de las preguntas y un destino que no es el de su tipo', async () => {
    const rosa = await persona('Rosa');
    await seguir(rosa, 'espacio', { espacio: 'caja' });
    const { marcador_id: m } = await participanteDe(rosa);
    const insertar = (columnas, valores) => codigo(() => migrar(
      `insert into comunidad.seguimiento (id, marcador_id, ${columnas}) values (gen_random_uuid(), $1, ${valores})`, [m]));
    assert.equal(await insertar('tipo_codigo, pais_codigo, espacio_codigo, esta_activo, es_automatico', `'espacio', 'PE', 'caja', true, false`), VIOLA_UNICO);
    assert.equal(await insertar('tipo_codigo, pais_codigo, espacio_codigo, esta_activo, es_automatico', `'espacio', 'PE', 'sunat', true, true`), VIOLA_CHEQUEO);
    assert.equal(await insertar('tipo_codigo, raiz_id, perfil_id, esta_activo, es_automatico', `'pregunta', gen_random_uuid(), gen_random_uuid(), true, false`), VIOLA_CHEQUEO);
    assert.equal(await codigo(() => migrar(`insert into comunidad.seguimiento (id, marcador_id, tipo_codigo, perfil_id, esta_activo, es_automatico)
                                            values ('00000000-0000-7000-8000-000000000001', $1, 'persona', gen_random_uuid(), true, false)`, [m])), VIOLA_CHEQUEO);
  });
});

// ---------------------------------------------------------------------------
describe('«Ya lo vi» y los avisos', () => {
  test('cuenta las respuestas de otros desde la última que vio; lo visto no retrocede ni pasa del último número', async () => {
    const [rosa, eva] = [await persona('Rosa'), await persona('Eva')];
    const raiz = await publicar(eva);
    await seguirPregunta(rosa, raiz);
    await responder(eva, raiz);
    await responder(eva, raiz, 'Y anote también los depósitos del banco.');
    assert.equal((await avisoDe(rosa, raiz)).respuestas_nuevas, 2);
    await yaLoVi(rosa, raiz, 1);
    assert.equal((await avisoDe(rosa, raiz)).respuestas_nuevas, 1);
    // Una página vieja no revive avisos ya vistos, y nada pasa del último número.
    await yaLoVi(rosa, raiz, 99);
    assert.equal((await filaDePregunta(rosa, raiz)).visto_hasta_numero, 2);
    await yaLoVi(rosa, raiz, 1);
    assert.equal((await filaDePregunta(rosa, raiz)).visto_hasta_numero, 2);
    assert.equal(await avisoDe(rosa, raiz), null);
  });

  test('lo que solo leyó no deja ninguna fila; lo suyo, sí, y su propia respuesta no le avisa', async () => {
    const [rosa, eva] = [await persona('Rosa'), await persona('Eva')];
    const ajena = await publicar(eva);
    await yaLoVi(rosa, ajena, 0);
    assert.equal(await filaDePregunta(rosa, ajena), undefined);
    const suya = await publicar(rosa);
    await responder(rosa, suya, 'Me respondo para sumar un dato que me faltó.');
    assert.equal(await avisoDe(rosa, suya), null, 'lo propio no es novedad');
    await responder(eva, suya);
    assert.equal((await avisoDe(rosa, suya)).respuestas_nuevas, 1);
    await yaLoVi(rosa, suya, 2);
    const fila = await filaDePregunta(rosa, suya);
    assert.deepEqual([fila.es_automatico, fila.visto_hasta_numero], [true, 2]);
    assert.equal(await avisoDe(rosa, suya), null);
  });

  test('donde respondió, es nuevo lo que llegó después de su respuesta; y si eligen la suya, se lo dice', async () => {
    const [rosa, eva, luz] = [await persona('Rosa'), await persona('Eva'), await persona('Luz')];
    const raiz = await publicar(eva);
    await responder(luz, raiz);
    const deRosa = await responder(rosa, raiz, 'Yo uso una libreta aparte para los pagos con Yape.');
    assert.equal(await avisoDe(rosa, raiz), null, 'lo de antes de su respuesta no es nuevo');
    await responder(luz, raiz, 'Otra idea: pida el voucher en cada pago.');
    assert.equal((await avisoDe(rosa, raiz)).respuestas_nuevas, 1);
    await elegir(eva, raiz, deRosa);
    const aviso = await avisoDe(rosa, raiz);
    assert.deepEqual([aviso.es_eleccion_nueva, aviso.es_la_suya], [true, true]);
    // Quien eligió no recibe aviso de su propia elección.
    assert.equal((await avisoDe(eva, raiz))?.es_eleccion_nueva ?? false, false);
  });

  test('lo que salió de circulación no tiene novedades', async () => {
    const [rosa, eva] = [await persona('Rosa'), await persona('Eva')];
    const raiz = await publicar(eva);
    await seguirPregunta(rosa, raiz);
    const r = await responder(eva, raiz);
    assert.equal((await avisoDe(rosa, raiz)).respuestas_nuevas, 1);
    await retirar(eva, r);
    assert.equal(await avisoDe(rosa, raiz), null);
  });

  test('lo que espera ayuda va aparte, sin la autora y sin número; y responde igual a la autora de algo sin firma que a otra persona', async () => {
    const [autora, otra, eva] = [await persona('Rosa'), await persona('Luz'), await persona('Eva')];
    await seguir(autora, 'espacio', { espacio: 'planilla' });
    await seguir(otra, 'espacio', { espacio: 'planilla' });
    const sf = await publicadoSinFirma(autora, { espacio: 'planilla' });
    const firmada = await publicar(eva, { espacio: 'planilla', texto: '¿Cómo saco mi clave SOL si perdí la anterior?' });
    // Llevan 13 horas sin respuesta, y ninguna de las dos había visto sus avisos desde antes.
    await migrar(`update comunidad.hilo set publicado_en = now() - interval '13 hours' where raiz_id = any($1::uuid[])`, [[sf.aporte, firmada]]);
    await migrar(`update comunidad.seguimiento s set visto_en = now() - interval '2 days'
                  from comunidad.participante pa where pa.marcador_id = s.marcador_id and pa.cuenta_id = any($1::uuid[])`, [[autora.cuenta, otra.cuenta]]);
    const esperan = async (p) => (await misAvisos(p)).filter((a) => a.tipo_codigo === 'espera_ayuda').map((a) => a.raiz_id).sort();
    assert.deepEqual(await esperan(autora), [sf.aporte, firmada].sort());
    assert.deepEqual(await esperan(autora), await esperan(otra));
    // Ver los avisos de sus espacios los saca.
    await yaLoVi(otra, null, null);
    assert.deepEqual(await esperan(otra), []);
    // La pregunta de Eva no le espera ayuda a Eva.
    await seguir(eva, 'espacio', { espacio: 'planilla' });
    await migrar(`update comunidad.seguimiento s set visto_en = now() - interval '2 days'
                  from comunidad.participante pa where pa.marcador_id = s.marcador_id and pa.cuenta_id = $1`, [eva.cuenta]);
    assert.ok(!(await esperan(eva)).includes(firmada));
  });

  test('«Lo que sigo» junta sus espacios, las personas que sigue y sus preguntas con respuestas nuevas, por cursor', async () => {
    const [rosa, eva, luz] = [await persona('Rosa'), await persona('Eva'), await persona('Luz')];
    await seguir(rosa, 'espacio', { espacio: 'finanzas' });
    const enElEspacio = await publicar(luz, { espacio: 'finanzas', texto: '¿Cómo negocio una deuda con mi proveedor?' });
    const deEva = await publicar(eva, { espacio: 'caja' });
    await seguir(rosa, 'persona', { aporte: deEva });
    const seguida = await publicar(luz, { espacio: 'marketing', texto: '¿Cómo vendo más en diciembre?' });
    await seguirPregunta(rosa, seguida);
    await responder(luz, seguida, 'Yo armo combos para regalo.');
    const pagina = await loQueSigo(rosa);
    const motivos = Object.fromEntries(pagina.map((x) => [x.raiz_id, x.motivo_codigo]));
    assert.equal(motivos[enElEspacio], 'espacio');
    assert.equal(motivos[deEva], 'persona');
    assert.equal(motivos[seguida], 'pregunta');
    assert.equal(pagina.find((x) => x.raiz_id === deEva).aporte_id, deEva);
    // La segunda página empieza después del último de la primera.
    const ultimo = pagina.at(-1);
    const siguiente = await loQueSigo(rosa, { antesEn: ultimo.ocurrido_en.toISOString(), antesRaiz: ultimo.raiz_id });
    assert.ok(siguiente.every((x) => x.ocurrido_en <= ultimo.ocurrido_en));
    // Lo de una persona que dejó la comunidad ya no sale.
    await archivar(eva);
    assert.equal((await loQueSigo(rosa)).find((x) => x.raiz_id === deEva && x.motivo_codigo === 'persona'), undefined);
  });

  test('lo propio cuenta solo las preguntas de sus 500 aportes firmados más recientes', async () => {
    const rosa = await persona('Rosa');
    // 501 publicaciones suyas, puestas por quien migra: la más vieja queda fuera.
    await migrar(`insert into comunidad.aporte (id, tipo_codigo, nivel, raiz_id, pais_codigo, espacio_codigo, espacio_tipo_codigo,
                    autoria_codigo, perfil_id, texto, configuracion_de_busqueda, origen_codigo, publicado_en)
                  select x.id, 'pregunta', 0, x.id, 'PE', 'caja', 'tema', 'perfil', $1, 'Una pregunta de prueba', 'pg_catalog.spanish',
                         'comunidad', now() - make_interval(mins => x.i)
                  from (select gen_random_uuid() as id, i from generate_series(1, 501) as i) x`, [rosa.perfil]);
    const propias = await leer('select raiz_id from comunidad.preguntas_propias($1)', [rosa.cuenta]);
    assert.equal(propias.length, 500);
    const [{ id: vieja }] = await leer(`select id from comunidad.aporte where perfil_id = $1 order by publicado_en limit 1`, [rosa.perfil]);
    assert.ok(!propias.some((p) => p.raiz_id === vieja));
  });
});

// ---------------------------------------------------------------------------
describe('no delatar', () => {
  test('ninguna puerta nueva deja su transacción en una fila que lee la aplicación', async () => {
    const [rosa, eva] = [await persona('Rosa'), await persona('Eva')];
    const raiz = await publicar(eva);
    await responder(eva, raiz);
    const sf = await publicadoSinFirma(rosa);
    await responder(eva, sf.aporte);
    for (const [nombre, accion] of [
      ['seguir una pregunta', () => seguirPregunta(rosa, raiz)],
      ['seguir un espacio', () => seguir(rosa, 'espacio', { espacio: 'sunat' })],
      ['seguir a una persona', () => seguir(rosa, 'persona', { aporte: raiz })],
      ['ya lo vi', () => yaLoVi(rosa, raiz, 1)],
      ['ya vi mis espacios', () => yaLoVi(rosa, null, null)],
      ['mis seguimientos', () => misSeguimientos(rosa)],
      ['lo que sigo', () => loQueSigo(rosa)],
      ['mis avisos', () => misAvisos(rosa)],
      ['novedades sin firma', () => novedadesSinFirma(rosa, [sf.llave])],
      ['ya vi lo sin firma', () => yaViLoSinFirma(rosa, sf.llave, 1)],
      ['pedir el correo', () => ponerCorreo(rosa, 'lo_suyo', true)],
      ['mi correo', () => miCorreo(rosa)],
      ['dejar de seguir', () => seguirPregunta(rosa, raiz, false)],
      ['apagar el correo', () => ponerCorreo(rosa, 'lo_suyo', false)],
      ['tomar correos', () => tomar()],
      ['casos del correo', () => casos()],
      ['anotar el aviso', () => anotarAviso()],
    ]) {
      assert.deepEqual(await tablasLegiblesQueToca(accion), [], nombre);
    }
  });

  test('publicar y responder, con firma o sin ella, no tocan ninguna tabla de esta etapa', async () => {
    const [rosa, eva] = [await persona('Rosa'), await persona('Eva')];
    const raiz = await publicar(eva);
    await seguirPregunta(rosa, raiz);
    await ponerCorreo(rosa, 'lo_suyo', true);
    const antes = await filasDeLaEtapa();
    const otra = await publicar(rosa);
    await responder(rosa, raiz);
    await responder(eva, otra);
    const sf = await publicadoSinFirma(rosa);
    await responder(eva, sf.aporte);
    await responderComoQuienPregunto(rosa, sf.llave, sf.aporte);
    assert.deepEqual(await filasDeLaEtapa(), antes);
  });

  test('las puertas con llave y las de la cuenta nunca van en la misma transacción', async () => {
    const rosa = await persona('Rosa');
    const sf = await publicadoSinFirma(rosa);
    await enUnaTransaccionQueSeDeshace(async () => {
      await misAvisos(rosa);
      assert.equal(await codigoDentro(() => novedadesSinFirma(rosa, [sf.llave])), TRANSACCION_COMPARTIDA);
      assert.equal(await codigoDentro(() => yaViLoSinFirma(rosa, sf.llave, 0)), TRANSACCION_COMPARTIDA);
    });
    await enUnaTransaccionQueSeDeshace(async () => {
      await novedadesSinFirma(rosa, [sf.llave]);
      assert.equal(await codigoDentro(() => misAvisos(rosa)), TRANSACCION_COMPARTIDA);
      assert.equal(await codigoDentro(() => seguir(rosa, 'espacio', { espacio: 'caja' })), TRANSACCION_COMPARTIDA);
    });
  });

  test('las novedades de lo sin firma, solo con su llave: no cuentan lo que respondió como «Quien preguntó», y lo bloqueado no da avisos', async () => {
    const [rosa, eva, luz] = [await persona('Rosa'), await persona('Eva'), await persona('Luz')];
    const sf = await publicadoSinFirma(rosa);
    const r1 = await responder(eva, sf.aporte);
    const propia = await responderComoQuienPregunto(rosa, sf.llave, r1);
    await llegaLaTanda(propia);
    await sacarTodo();
    await responder(eva, sf.aporte, 'Otra cosa: pida la constancia del fraccionamiento.');
    assert.deepEqual((await novedadesSinFirma(rosa, [sf.llave])).map((x) => [x.aporte_id, x.respuestas_nuevas, x.ultimo_numero]),
      [[sf.aporte, 2, 3]]);
    await yaViLoSinFirma(rosa, sf.llave, 3);
    await yaViLoSinFirma(rosa, sf.llave, 1);
    assert.equal((await novedadesSinFirma(rosa, [sf.llave]))[0].respuestas_nuevas, 0);
    assert.deepEqual(await leer('select visto_hasta_numero from comunidad.visto_sin_firma where sin_firma_id = $1', [sf.id]), [{ visto_hasta_numero: 3 }]);
    // Con la llave de otra cuenta, nada.
    assert.deepEqual(await novedadesSinFirma(luz, [sf.llave]), []);
    assert.equal(await codigo(() => yaViLoSinFirma(luz, sf.llave, 3)), LLAVE_INVALIDA);
    // El tope de llaves.
    assert.equal(await codigo(() => novedadesSinFirma(rosa, Array.from({ length: 51 }, () => randomBytes(32)))), DEMASIADOS_PEDIDOS);
    // Olvidada, lo de antes no le da avisos aunque su navegador guarde la llave.
    await responder(eva, sf.aporte, 'Una más, después de que pidió que la olviden.');
    await olvidar(rosa);
    assert.deepEqual(await novedadesSinFirma(rosa, [sf.llave]), []);
    assert.equal(await codigo(() => yaViLoSinFirma(rosa, sf.llave, 4)), LLAVE_INVALIDA);
  });

  test('olvidar cambia el número de las marcas y el del correo en la misma fila, y lo de antes ya no lleva a ella', async () => {
    const [rosa, eva] = [await persona('Rosa'), await persona('Eva')];
    const raiz = await publicar(eva);
    await seguirPregunta(rosa, raiz);
    await ponerCorreo(rosa, 'lo_suyo', true);
    const antes = await participanteDe(rosa);
    // Olvidar después de cada cosa nueva que hace la persona no falla.
    assert.equal(await codigo(() => olvidar(rosa)), null);
    const despues = await participanteDe(rosa);
    assert.notEqual(despues.marcador_id, antes.marcador_id);
    assert.notEqual(despues.marcador_de_correo_id, antes.marcador_de_correo_id);
    assert.equal(despues.marcador_de_correo_id[14], '4');
    assert.equal(despues.version, antes.version + 1, 'una sola actualización');
    // Lo que seguía y su prueba quedan con los números viejos: ya no son de nadie.
    assert.deepEqual(await misSeguimientos(rosa), []);
    assert.deepEqual(await miCorreo(rosa), {});
    assert.equal((await leer('select count(*)::int as c from comunidad.consentimiento_de_correo where marcador_de_correo_id = $1', [antes.marcador_de_correo_id]))[0].c, 1);
  });
});

// ---------------------------------------------------------------------------
describe('pedir y apagar el correo', () => {
  test('cada cambio es una prueba nueva, que solo se anexa; la primera respuesta se anota siempre, también «Ahora no»', async () => {
    const rosa = await persona('Rosa');
    assert.deepEqual(await miCorreo(rosa), {});
    assert.equal(await ponerCorreo(rosa, 'lo_suyo', false), false);
    assert.equal(await ponerCorreo(rosa, 'lo_suyo', false), false);
    assert.equal(await ponerCorreo(rosa, 'lo_suyo', true), true);
    assert.equal(await ponerCorreo(rosa, 'lo_suyo', true), true);
    assert.deepEqual(await miCorreo(rosa), { lo_suyo: true });
    const { marcador_de_correo_id: m } = await participanteDe(rosa);
    const pruebas = await leer(`select esta_dado, texto_clave, aviso_version, canal_codigo, substr(id::text, 15, 1) as version
                                from comunidad.consentimiento_de_correo where marcador_de_correo_id = $1 order by ocurrido_en`, [m]);
    assert.deepEqual(pruebas.map((x) => x.esta_dado), [false, true]);
    assert.ok(pruebas.every((x) => x.texto_clave === TEXTO_DEL_CORREO && x.aviso_version === AVISO && x.canal_codigo === 'comunidad' && x.version === '4'));
    assert.equal(await codigo(() => migrar('update comunidad.consentimiento_de_correo set esta_dado = false where marcador_de_correo_id = $1', [m])), LIBRO_SOLO_SE_ANEXA);
    assert.equal(await codigo(() => migrar('delete from comunidad.consentimiento_de_correo where marcador_de_correo_id = $1', [m])), LIBRO_SOLO_SE_ANEXA);
    // Una prueba que nace antes que la anterior de la misma persona no entra.
    assert.equal(await codigo(() => migrar(`insert into comunidad.consentimiento_de_correo (id, marcador_de_correo_id, finalidad_codigo, esta_dado,
                                              texto_clave, aviso_version, canal_codigo, ocurrido_en)
                                            values (gen_random_uuid(), $1, 'espera_ayuda', true, 'comunidad.correo.x.1', $2, 'comunidad', now() - interval '1 day')`,
    [m, AVISO])), CONSENTIMIENTO_FUERA_DE_ORDEN);
  });

  test('la opción, el texto y el aviso tienen su forma', async () => {
    const rosa = await persona('Rosa');
    assert.equal(await codigo(() => ponerCorreo(rosa, 'todo', true)), OPCION_INVALIDA);
    assert.equal(await codigo(() => ponerCorreo(rosa, 'lo_suyo', true, { texto: 'Le avisamos por correo' })), OPCION_INVALIDA);
    assert.equal(await codigo(() => ponerCorreo(rosa, 'lo_suyo', true, { aviso: '2026-12-01' })), OPCION_INVALIDA);
  });

  test('lo que llega por el enlace del correo es siempre un «no», y nombra su correo', async () => {
    const rosa = await persona('Rosa');
    await ponerCorreo(rosa, 'lo_suyo', true);
    const { marcador_de_correo_id: m } = await participanteDe(rosa);
    const insertar = (dado, correo) => codigo(() => migrar(`insert into comunidad.consentimiento_de_correo (id, marcador_de_correo_id, finalidad_codigo,
                                                              esta_dado, texto_clave, aviso_version, canal_codigo, correo_del_dia_id, ocurrido_en)
                                                            values (gen_random_uuid(), $1, 'lo_suyo', $2, 'comunidad.correo.baja.1', $3, 'enlace_del_correo', $4, clock_timestamp() + interval '1 second')`,
    [m, dado, AVISO, correo]));
    assert.equal(await insertar(false, null), VIOLA_CHEQUEO);
  });
});

// ---------------------------------------------------------------------------
// El correo del día, de punta a punta, sin servicio de correo: la base arma,
// entrega y anota; mandar lo hará la pieza del servicio en su solicitud.
describe('el correo del día', () => {
  // El corte del correo de hoy a la medianoche de Lima, y una respuesta de
  // antes del corte: quien migra le pone la hora con los disparadores apagados.
  const corteAMedianoche = () => migrar(`insert into comunidad.ajuste (pais_codigo, clave, vigente_desde_en, valor)
                                         values ('PE', 'correo_hora_del_resumen', clock_timestamp(), 0)`);
  const nacioAntesDelCorte = (aporte) => comoQuienMigra(async () => {
    await db.exec('begin');
    await db.exec('set local session_replication_role = replica');
    await db.query(`update comunidad.aporte set creado_en = (date_trunc('day', now() at time zone 'America/Lima') at time zone 'America/Lima') - interval '1 minute'
                    where id = $1`, [aporte]);
    await db.exec('commit');
  });
  // Cada prueba arma su propio día: la corrida de hoy se vuelve a empezar.
  const otraCorrida = () => migrar(`delete from comunidad.corrida_del_correo where pais_codigo = 'PE'`);
  // Lo que ya está por mandar de pruebas anteriores no se mezcla con lo de esta.
  const nadaPorMandar = () => comoQuienMigra(async () => {
    await db.exec('begin');
    await db.exec('set local session_replication_role = replica');
    await db.query(`update comunidad.correo_del_dia set estado_codigo = 'no_sale', toma_id = null, tomado_hasta_en = null
                    where estado_codigo in ('por_mandar', 'tomado')`);
    await db.exec('commit');
  });

  // Una persona que pidió el correo, con una respuesta nueva de otra en su pregunta.
  async function conNovedades({ antesDelCorte = true } = {}) {
    const [rosa, eva] = [await persona('Rosa'), await persona('Eva')];
    const raiz = await publicar(rosa);
    await ponerCorreo(rosa, 'lo_suyo', true);
    const r = await responder(eva, raiz);
    if (antesDelCorte) await nacioAntesDelCorte(r);
    return { rosa, eva, raiz };
  }

  before(async () => { await corteAMedianoche(); });

  test('se arma uno por persona y por día, con lo nuevo hasta el corte; lo que nació después entra al del día siguiente', async () => {
    await otraCorrida();
    await nadaPorMandar();
    const { rosa } = await conNovedades();
    const tarde = await conNovedades({ antesDelCorte: false });
    const sinPedirlo = await persona('Luz');
    await responder(tarde.eva, await publicar(sinPedirlo));
    await armarTodo();
    const [correo] = await correosDe(rosa);
    assert.deepEqual([correo.estado_codigo, correo.incluye_lo_suyo, correo.incluye_espera_ayuda, correo.intentos], ['por_mandar', true, false, 0]);
    assert.equal(correo.id[14], '4');
    assert.deepEqual(await correosDe(tarde.rosa), [], 'la respuesta llegó después del corte');
    assert.deepEqual(await correosDe(sinPedirlo), []);
    // Otra vez el mismo día no arma nada: la corrida terminó, y el índice no deja otro.
    assert.equal(await armar(), 0);
    assert.equal((await correosDe(rosa)).length, 1);
  });

  test('lo que ya vio en la comunidad no le llega, y lo sin firma nunca arma un correo', async () => {
    await otraCorrida();
    const { rosa, raiz } = await conNovedades();
    await yaLoVi(rosa, raiz, 1);
    const autora = await persona('Luz');
    await ponerCorreo(autora, 'lo_suyo', true);
    const sf = await publicadoSinFirma(autora);
    await nacioAntesDelCorte(await responder(rosa, sf.aporte));
    await armarTodo();
    assert.deepEqual(await correosDe(rosa), []);
    assert.deepEqual(await correosDe(autora), []);
  });

  test('tomar entrega la dirección de la cuenta, una sola toma a la vez y nunca más que el tope; anotar pide la ficha vigente', async () => {
    await otraCorrida();
    await nadaPorMandar();
    const a = await conNovedades();
    const b = await conNovedades();
    await armarTodo();
    // Tope de 1 en el día del servicio de correo.
    const tomados = await tomar({ ...SERVICIO, tope: 1 });
    assert.equal(tomados.length, 1);
    const [tomado] = tomados;
    assert.ok([a.rosa.correo, b.rosa.correo].includes(tomado.direccion));
    // Otra copia no recibe nada mientras esa toma no venza.
    assert.deepEqual(await tomar(), []);
    assert.equal(await anotar(tomado.correo_id, randomUUID(), 'mandado', { mensaje: 'm-1' }), false, 'una ficha vieja no cambia nada');
    assert.equal(await anotar(tomado.correo_id, tomado.toma_id, 'mandado', { mensaje: 'm-1' }), true);
    assert.equal(await anotar(tomado.correo_id, tomado.toma_id, 'mandado', { mensaje: 'm-1' }), false);
    // El tope ya se llenó hoy.
    assert.deepEqual(await tomar({ ...SERVICIO, tope: 1 }), []);
    const [otro] = await tomar();
    assert.notEqual(otro.correo_id, tomado.correo_id);
    // Un estado final no cambia nunca más.
    assert.equal(await codigo(() => migrar(`update comunidad.correo_del_dia set estado_codigo = 'por_mandar', mandado_en = null where id = $1`, [tomado.correo_id])), CORREO_TERMINADO);
    await anotar(otro.correo_id, otro.toma_id, 'rechazado', { error: 'no_lo_acepta' });
    assert.equal((await leer('select estado_codigo from comunidad.correo_del_dia where id = $1', [otro.correo_id]))[0].estado_codigo, 'rechazado');
  });

  test('un error se reintenta más tarde; la espera y el cupo agotado no cuentan como intento, y el cupo pausa las tomas', async () => {
    await otraCorrida();
    await nadaPorMandar();
    const { rosa } = await conNovedades();
    await armarTodo();
    const [c] = await tomar();
    await anotar(c.correo_id, c.toma_id, 'reintento', { error: 'no_responde' });
    let [fila] = await correosDe(rosa);
    assert.deepEqual([fila.estado_codigo, fila.intentos, fila.ultimo_error_codigo, fila.proveedor_codigo], ['por_mandar', 1, 'no_responde', 'resend']);
    assert.ok(fila.proximo_intento_en > new Date());
    assert.ok(fila.vence_en > new Date(Date.now() + 19 * 3600 * 1000));
    assert.deepEqual(await tomar(), [], 'todavía no toca reintentar');
    await migrar('update comunidad.correo_del_dia set proximo_intento_en = null where id = $1', [c.correo_id]);
    const [d] = await tomar();
    await anotar(d.correo_id, d.toma_id, 'espera', { error: 'demasiados_pedidos' });
    const [e] = await tomar();
    await anotar(e.correo_id, e.toma_id, 'sin_cupo', { error: 'sin_cupo_del_dia', sinCupoHasta: Math.floor(Date.now() / 1000) + 3600 });
    [fila] = await correosDe(rosa);
    assert.deepEqual([fila.estado_codigo, fila.intentos], ['por_mandar', 1]);
    assert.deepEqual(await tomar(), [], 'sin cupo, no se toma nada');
    assert.deepEqual(await casos(), ['sin_cupo']);
    // Una copia con una ficha vieja no pausa nada.
    await migrar(`update comunidad.envio_de_correo set sin_cupo_hasta_en = now() - interval '1 minute' where proveedor_codigo = 'resend'`);
    assert.equal(await anotar(e.correo_id, randomUUID(), 'sin_cupo', { error: 'sin_cupo_del_mes', sinCupoHasta: Math.floor(Date.now() / 1000) + 86400 }), false);
    assert.deepEqual(await casos(), []);
    await migrar(`update comunidad.envio_de_correo set sin_cupo_hasta_en = now() + interval '1 hour' where proveedor_codigo = 'resend'`);
    // Lo que anota el servicio sale de una lista cerrada.
    assert.equal(await codigo(() => anotar(e.correo_id, e.toma_id, 'mandado', { error: 'Address not found: rosa@x' })), RESPUESTA_INVALIDA);
    assert.equal(await codigo(() => anotar(e.correo_id, e.toma_id, 'reintento')), RESPUESTA_INVALIDA);
    assert.equal(await codigo(() => migrar(`update comunidad.correo_del_dia set ultimo_error_codigo = 'Address not found' where id = $1`, [e.correo_id])), VIOLA_CHEQUEO);
    await migrar(`update comunidad.envio_de_correo set sin_cupo_hasta_en = now() - interval '1 minute' where proveedor_codigo = 'resend'`);
  });

  test('no sale si apagó el correo, dejó la comunidad o la olvidaron; el enlace de baja solo apaga, y sirve sin entrar', async () => {
    await otraCorrida();
    await nadaPorMandar();
    const apaga = await conNovedades();
    const deja = await conNovedades();
    const olvidada = await conNovedades();
    const conEnlace = await conNovedades();
    await armarTodo();
    await ponerCorreo(apaga.rosa, 'lo_suyo', false);
    await archivar(deja.rosa);
    await olvidar(olvidada.rosa);
    const [correoConEnlace] = await correosDe(conEnlace.rosa);
    assert.equal(await apagarPorEnlace(correoConEnlace.id), true);
    assert.equal(await apagarPorEnlace(correoConEnlace.id), true, 'se puede repetir');
    assert.deepEqual(await miCorreo(conEnlace.rosa), { lo_suyo: false });
    assert.equal((await correosDe(conEnlace.rosa))[0].estado_codigo, 'no_sale');
    assert.deepEqual(await tomar(), []);
    for (const p of [apaga.rosa, deja.rosa]) assert.equal((await correosDe(p))[0].estado_codigo, 'no_sale');
    // El enlace de un correo viejo de quien pidió que la olviden ya no lleva a nadie.
    const [{ id: viejo }] = await leer(`select d.id from comunidad.correo_del_dia d where not exists (
                                         select 1 from comunidad.participante pa where pa.marcador_de_correo_id = d.marcador_de_correo_id) limit 1`);
    assert.equal(await apagarPorEnlace(viejo), false);
    assert.equal(await apagarPorEnlace(randomUUID()), false);
  });

  test('armar el correo de un día vence el del día anterior que no salió, y entrega primero a quien hace más tiempo que no recibe uno', async () => {
    await otraCorrida();
    await nadaPorMandar();
    const { rosa } = await conNovedades();
    const nueva = await conNovedades();
    await armarTodo();
    // El de Rosa pasa a ser de ayer, y su anterior salió hace poco; el de la otra, nunca recibió uno.
    await comoQuienMigra(async () => {
      await db.exec('begin');
      await db.exec('set local session_replication_role = replica');
      await db.query(`update comunidad.correo_del_dia d set fecha_del_resumen = fecha_del_resumen - 1
                      from comunidad.participante pa where pa.marcador_de_correo_id = d.marcador_de_correo_id and pa.cuenta_id = $1`, [rosa.cuenta]);
      await db.exec('commit');
    });
    await otraCorrida();
    await armarTodo();
    const deRosa = await correosDe(rosa);
    assert.deepEqual(deRosa.map((x) => x.estado_codigo), ['vencido', 'por_mandar']);
    await migrar(`update comunidad.correo_del_dia d set anterior_mandado_en = now() - interval '1 day'
                  from comunidad.participante pa where pa.marcador_de_correo_id = d.marcador_de_correo_id and pa.cuenta_id = $1
                    and d.estado_codigo = 'por_mandar'`, [rosa.cuenta]);
    // Un tope que no se llenó hoy: lo de las pruebas de antes no cuenta aquí.
    const [primero, segundo] = await tomar();
    assert.deepEqual([primero.direccion, segundo.direccion], [nueva.rosa.correo, rosa.correo]);
  });

  test('el aviso a la fundadora sale como mucho una vez por día del servicio de correo, y la configuración del servicio se revisa', async () => {
    assert.equal(await anotarAviso({ proveedor: 'prueba_aviso', zona: 'UTC' }), true);
    assert.equal(await anotarAviso({ proveedor: 'prueba_aviso', zona: 'UTC' }), false);
    assert.equal(await codigo(() => tomar({ ...SERVICIO, zona: 'Marte/Olympus' })), CONFIGURACION_INVALIDA);
    assert.equal(await codigo(() => tomar({ ...SERVICIO, tope: 0 })), CONFIGURACION_INVALIDA);
    assert.equal(await codigo(() => tomar({ ...SERVICIO, horas: 0 })), CONFIGURACION_INVALIDA);
    assert.equal(await codigo(() => tomar({ ...SERVICIO, proveedor: 'Resend' })), CONFIGURACION_INVALIDA);
  });

  test('las puertas del correo van solas en su transacción', async () => {
    await enUnaTransaccionQueSeDeshace(async () => {
      await db.query('select 1');
      await migrar(`insert into comunidad.ajuste (pais_codigo, clave, vigente_desde_en, valor) values ('PE', 'prueba_sola', now(), 1)`);
      for (const accion of [() => armar(), () => tomar(), () => casos(), () => anotarAviso(), () => apagarPorEnlace(randomUUID())]) {
        assert.equal(await codigoDentro(accion), TRANSACCION_COMPARTIDA);
      }
    });
  });
});

// ---------------------------------------------------------------------------
describe('quién puede qué', () => {
  test('la aplicación no lee ninguna tabla de esta etapa, ni pide la dirección de una cuenta', async () => {
    for (const tabla of TABLAS_DE_LA_ETAPA) {
      assert.equal(await codigo(() => db.query(`select * from comunidad.${tabla} limit 1`)), PERMISO_DENEGADO, tabla);
    }
    const rosa = await persona('Rosa');
    for (const sql of [
      `select identidad.correo_para_la_comunidad('${rosa.cuenta}')`,
      `select * from comunidad.preguntas_propias('${rosa.cuenta}')`,
      `select comunidad.correo_pedido(gen_random_uuid(), 'lo_suyo')`,
    ]) {
      assert.equal(await codigo(() => db.query(sql)), PERMISO_DENEGADO, sql);
    }
  });

  test('cada puerta pide la firma del servicio con su propósito', async () => {
    const rosa = await persona('Rosa');
    const [vence, numero] = firmar('comunidad_seguir', []);
    assert.equal(await codigo(() => db.query('select comunidad.seguir($1, $2, $3, $4, $5, $6, $7, $8, $9)',
      [rosa.cuenta, 'espacio', null, 'caja', null, true, vence, numero, randomBytes(32)])), 'CV104');
    // La firma de otra puerta no sirve.
    assert.equal(await codigo(() => db.query('select comunidad.mis_avisos($1, $2, $3, $4)',
      [rosa.cuenta, ...firmar('comunidad_mi_correo', [u(rosa.cuenta)])])), 'CV104');
  });

  test('seguir pide la cuenta activa', async () => {
    const rosa = await persona('Rosa');
    await migrar(`update control.cuenta set situacion = 'suspendida' where id = $1`, [rosa.cuenta]);
    assert.equal(await codigo(() => seguir(rosa, 'espacio', { espacio: 'caja' })), CUENTA_INACTIVA);
    assert.equal(await codigo(() => ponerCorreo(rosa, 'lo_suyo', true)), CUENTA_INACTIVA);
    assert.equal(await codigo(() => ponerCorreo(rosa, 'lo_suyo', false)), null);
  });
});
