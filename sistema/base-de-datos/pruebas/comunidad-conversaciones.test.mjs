// La comunidad, etapa 2 (arquitectura/propuestas/comunidad-etapa-2.md): publicar,
// responder, «Me sirvió», la respuesta elegida, lo sin firma y su tanda, y el
// olvido de la cuenta entera. Las puertas se usan y se atacan como lo haría la
// aplicación, con su rol de entrada y la firma del servicio.
//
// Cada puerta corre en su propia transacción, como en el servicio: lo sin
// firma, «Me sirvió» y la tanda lo exigen (CV324). Por eso lo que hacen las
// pruebas queda guardado: cada prueba crea sus propias personas y no cuenta lo
// de las demás. Lo que una prueba cambia de todos (abrir o cerrar un país, un
// ajuste nuevo) va en una transacción que se deshace.
//
// Lo que esta base en memoria no ve: PGlite tiene una sola conexión. Lo que
// depende de dos escrituras a la vez (dos marcas, dos tandas, retirar mientras
// alguien responde, olvidar mientras alguien marca) se prueba en un Postgres de
// verdad con dos conexiones: base-de-datos/ensayo/dos-conexiones.ensayo.mjs.

import assert from 'node:assert/strict';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { after, before, describe, test } from 'node:test';

import { crearBase } from '../verificador/base.mjs';
import { actuarComo, firmar, instalarLlaveDePrueba, ROL_DE_ENTRADA, uuid7 } from './apoyo.mjs';

const PERMISO_DENEGADO = '42501';
const VIOLA_CHEQUEO = '23514';
const VIOLA_CLAVE_FORANEA = '23503';
const LIBRO_SOLO_SE_ANEXA = 'CV002';
const YA_HAY_NEGOCIO_ABIERTO = 'CV014';
const FIRMA_INVALIDA = 'CV104';
const CUENTA_INACTIVA = 'CV301';
const PERFIL_AJENO = 'CV302';
const AJUSTE_FALTANTE = 'CV306';
const SIN_PERFIL = 'CV310';
const ESPACIO_INVALIDO = 'CV311';
const TEXTO_INVALIDO = 'CV312';
const FUERA_DE_CIRCULACION = 'CV313';
const PADRE_INVALIDO = 'CV314';
const LLAVE_INVALIDA = 'CV315';
const NO_ES_QUIEN_PREGUNTO = 'CV316';
const RESPUESTA_NO_ELEGIBLE = 'CV317';
const MARCA_PROPIA = 'CV318';
const IDENTIFICADOR_USADO = 'CV319';
const DEMASIADOS_PEDIDOS = 'CV320';
const CASO_INVALIDO = 'CV321';
const COMUNIDAD_CERRADA = 'CV322';
const APORTE_AJENO = 'CV323';
const TRANSACCION_COMPARTIDA = 'CV324';
const OLVIDO_RECIENTE = 'CV325';
const CASO_NO_CAMBIA = 'CV326';
const TEXTO_CON_ENLACE = 'CV327';
const CATALOGO_NO_CAMBIA = 'CV328';

// Cómo se firma cada campo: un UUID son sus 16 bytes; un texto, su UTF-8, y
// vacío si no viene; los bytes, tal cual.
const u = (valor) => Buffer.from(valor.replaceAll('-', ''), 'hex');
const t = (texto) => (texto == null ? Buffer.alloc(0) : Buffer.from(texto, 'utf8'));
const huellaDe = (llave) => createHash('sha256').update(llave).digest();
const versionDe = (id) => id[14];

let db;
// La sesión actúa como la aplicación; quien migra entra solo para preparar o mirar.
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

// El código de error de una acción, o null si no falla. Cada acción es su
// propia transacción: si falla, no deja nada.
async function codigo(accion) {
  try {
    await accion();
    return null;
  } catch (error) {
    return error.code ?? error.message;
  }
}

// Lo que cambia de todos (un país cerrado, un ajuste nuevo) va aquí y se deshace.
async function enUnaTransaccionQueSeDeshace(accion) {
  await db.exec('begin');
  try {
    return await accion();
  } finally {
    await db.exec('rollback');
    await comoLaAplicacion();
  }
}
// Dentro de esa transacción, una falla se ataja con un punto de guardado.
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
// Las personas: cuentas registradas por la puerta de identidad, con su perfil
// ---------------------------------------------------------------------------
async function registrarCuenta(nombre) {
  const c = { id: uuid7(), proveedor: uuid7(), correo: `${nombre.toLowerCase()}.${uuid7()}@ejemplo.test`, nombre };
  await db.query('select identidad.registrar_cuenta($1, $2, $3, $4, $5, $6, $7)',
    [c.id, c.proveedor, c.correo, c.nombre, ...firmar('identidad_registrar_cuenta', [u(c.id), u(c.proveedor), t(c.correo), t(c.nombre)])]);
  return c.id;
}

async function crearPerfil(cuenta, nombre, { rol = 'duena', rubro = 'bodega', region = 'arequipa', tamano = '2-5', pais = 'PE', id = uuid7() } = {}) {
  await db.query('select comunidad.crear_perfil($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)',
    [id, cuenta, nombre, rol, rubro, region, tamano, pais,
      ...firmar('comunidad_crear_perfil', [u(id), u(cuenta), t(nombre), t(rol), t(rubro), t(region), t(tamano), t(pais)])]);
  return id;
}

// Una persona nueva para cada prueba, con su cuenta y su perfil.
async function persona(nombre, datos) {
  const cuenta = await registrarCuenta(nombre);
  return { cuenta, perfil: await crearPerfil(cuenta, nombre, datos) };
}

// ---------------------------------------------------------------------------
// Las puertas, como las llama el servicio
// ---------------------------------------------------------------------------
const PREGUNTA = '¿Cómo cuadro la caja cuando un cliente me paga con Yape?';
const RESPUESTA = 'Yo anoto cada pago de Yape en el cuaderno y lo cruzo al cerrar.';
const SIN_FIRMA = 'Me llegó una multa de SUNAT y no sé si la puedo fraccionar.';

async function publicar(p, { id = uuid7(), tipo = 'pregunta', espacio = 'caja', segundo = null, texto = PREGUNTA, firma } = {}) {
  const f = firma ?? firmar('comunidad_publicar', [u(id), u(p.cuenta), t(tipo), t(espacio), t(segundo), t(texto)]);
  await db.query('select comunidad.publicar($1, $2, $3, $4, $5, $6, $7, $8, $9)', [id, p.cuenta, tipo, espacio, segundo, texto, ...f]);
  return id;
}

async function responder(p, padre, { id = uuid7(), texto = RESPUESTA } = {}) {
  await db.query('select comunidad.responder($1, $2, $3, $4, $5, $6, $7)',
    [id, p.cuenta, padre, texto, ...firmar('comunidad_responder', [u(id), u(p.cuenta), u(padre), t(texto)])]);
  return id;
}

async function marcar(p, aporte, marcada = true) {
  const { rows: [r] } = await db.query('select comunidad.marcar($1, $2, $3, $4, $5, $6) as marcada',
    [p.cuenta, aporte, marcada, ...firmar('comunidad_marcar', [u(p.cuenta), u(aporte), t(marcada ? 'si' : 'no')])]);
  return r.marcada;
}

const elegir = (p, pregunta, respuesta) => db.query('select comunidad.elegir($1, $2, $3, $4, $5, $6)',
  [p.cuenta, pregunta, respuesta, ...firmar('comunidad_elegir', [u(p.cuenta), u(pregunta), respuesta ? u(respuesta) : Buffer.alloc(0)])]);

const retirar = (p, aporte) => db.query('select comunidad.retirar($1, $2, $3, $4, $5)',
  [p.cuenta, aporte, ...firmar('comunidad_retirar', [u(p.cuenta), u(aporte)])]);

async function publicarSinFirma(p, { id = randomUUID(), llave = randomBytes(32), tipo = 'pregunta', espacio = 'sunat', caso = {}, texto = SIN_FIRMA, huella } = {}) {
  const h = huella ?? huellaDe(llave);
  await db.query('select comunidad.publicar_sin_firma($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)',
    [id, p.cuenta, tipo, espacio, h, caso.rubro ?? null, caso.region ?? null, caso.tamano ?? null, texto,
      ...firmar('comunidad_publicar_sin_firma', [u(id), u(p.cuenta), t(tipo), t(espacio), h, t(caso.rubro), t(caso.region), t(caso.tamano), t(texto)])]);
  return { id, llave };
}

async function responderComoQuienPregunto(p, llave, padre, { id = randomUUID(), texto = 'Gracias, ya lo pedí en el banco y me dieron el formulario.' } = {}) {
  await db.query('select comunidad.responder_como_quien_pregunto($1, $2, $3, $4, $5, $6, $7, $8)',
    [id, p.cuenta, llave, padre, texto, ...firmar('comunidad_responder_quien_pregunto', [u(id), u(p.cuenta), llave, u(padre), t(texto)])]);
  return id;
}

const elegirSinFirma = (p, llave, respuesta) => db.query('select comunidad.elegir_sin_firma($1, $2, $3, $4, $5, $6)',
  [p.cuenta, llave, respuesta, ...firmar('comunidad_elegir_sin_firma', [u(p.cuenta), llave, respuesta ? u(respuesta) : Buffer.alloc(0)])]);

const retirarSinFirma = (llave, aporte) => db.query('select comunidad.retirar_sin_firma($1, $2, $3, $4, $5)',
  [llave, aporte, ...firmar('comunidad_retirar_sin_firma', [llave, u(aporte)])]);

// Las llaves van como bytea una por una, para que la base arme el arreglo.
async function misSinFirma(p, llaves) {
  const marcas = llaves.map((_, i) => `$${i + 5}::bytea`);
  const [vence, numero, firma] = firmar('comunidad_mis_sin_firma', [u(p.cuenta), ...llaves]);
  const { rows } = await db.query(
    `select * from comunidad.mis_sin_firma($1, array[${marcas.join(', ')}]::bytea[], $2, $3, $4)`,
    [p.cuenta, vence, numero, firma, ...llaves]);
  return rows;
}
const miSinFirma = async (p, llave) => (await misSinFirma(p, [llave]))[0];

const sacarLaTanda = async () => (await db.query('select comunidad.sacar_la_tanda($1, $2, $3) as hizo', firmar('comunidad_sacar_la_tanda', []))).rows[0].hizo;

// Lo que hace el servicio: llamar a la tanda hasta que no quede nada.
async function sacarTodo() {
  let hechas = 0;
  while (await sacarLaTanda() === 1) hechas += 1;
  return hechas;
}

async function casoDe(aportes) {
  const { rows } = await db.query('select * from comunidad.caso_de($1::uuid[], $2, $3, $4)',
    [aportes, ...firmar('comunidad_caso_de', aportes.map(u))]);
  return rows;
}
const casoVisible = async (aporte) => (await casoDe([aporte])).map((c) => [c.rubro_codigo, c.rubro_amplio_codigo, c.region_codigo, c.tamano_codigo])[0] ?? null;

const olvidar = (perfil, cuenta) => db.query('select comunidad.olvidar_perfil($1, $2, $3, $4, $5)',
  [perfil, cuenta, ...firmar('comunidad_olvidar_perfil', [u(perfil), u(cuenta)])]);

// La tanda llega: quien migra pone en el pasado la hora de lo que espera (solo
// lo de esta prueba) y de los retiros que pidió.
const llegaLaTanda = (...ids) => migrar(`update comunidad.sin_firma set tanda_en = date_trunc('minute', now()) - interval '30 minutes'
                                         where id = any($1::uuid[]) and publicado_en is null and anulado_en is null`, [ids]);
const llegaLaEleccion = (...ids) => migrar(`update comunidad.sin_firma set eleccion_en = now() - interval '1 minute'
                                            where id = any($1::uuid[]) and eleccion_en is not null`, [ids]);
const llegaElRetiro = (...ids) => migrar(`update comunidad.sin_firma set retiro_en = now() - interval '1 minute'
                                          where id = any($1::uuid[]) and retiro_en is not null and retirado_en is null`, [ids]);
// Publica algo sin firma y lo saca en su tanda: devuelve su id público.
async function publicadoSinFirma(p, opciones) {
  const sf = await publicarSinFirma(p, opciones);
  await llegaLaTanda(sf.id);
  await sacarTodo();
  return { ...sf, aporte: (await miSinFirma(p, sf.llave)).aporte_id };
}

// Lo que se lee, como lo lee la aplicación.
const aporte = async (id) => (await db.query('select * from comunidad.aporte where id = $1', [id])).rows[0];
const filasDelHilo = async (raiz) => (await db.query(
  'select espacio_codigo, es_principal, respuestas, personas, puntaje, esta_en_circulacion, esta_sin_responder from comunidad.hilo where raiz_id = $1 order by es_principal desc',
  [raiz])).rows;
const principal = async (raiz) => (await filasDelHilo(raiz))[0];
const personasDe = async (id) => (await db.query('select personas from comunidad.conteo_de_aporte where id = $1', [id])).rows[0]?.personas ?? 0;
const elegidaDe = async (pregunta) => (await db.query('select respuesta_id from comunidad.respuesta_elegida where id = $1', [pregunta])).rows[0]?.respuesta_id ?? null;
const reservada = async (id) => (await leer('select * from comunidad.sin_firma where id = $1', [id]))[0];

// Qué tablas que la aplicación puede leer cambian con una acción: Postgres anota
// en cada fila quién la escribió (xmin) y quién la trabó por última vez (xmax).
// Se compara la anotación de cada fila antes y después, así se ve también lo que
// escribe un bloque con su propio número y lo que trabaron varios a la vez.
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
async function tablasQueToca(accion) {
  const antes = await anotacionesLegibles();
  await accion();
  const despues = await anotacionesLegibles();
  const tocadas = new Set();
  for (const [clave, valor] of despues) if (antes.get(clave) !== valor) tocadas.add(clave.split(' ')[0]);
  for (const clave of antes.keys()) if (!despues.has(clave)) tocadas.add(clave.split(' ')[0]);
  return [...tocadas].sort();
}

const vecinas = [];
let aperturasDeLaMigracion;
before(async () => {
  db = await crearBase();
  await instalarLlaveDePrueba(db);
  aperturasDeLaMigracion = {
    filas: (await db.query('select pais_codigo, permite_leer, permite_escribir from comunidad.apertura order by pais_codigo, vigente_desde_en')).rows,
    peru: (await db.query(`select comunidad.permite_leer('PE') as leer, comunidad.permite_escribir('PE') as escribir`)).rows[0],
  };
  // La comunidad del Perú, abierta para leer y escribir mientras corren las pruebas.
  // Desde now(): más nueva que la fila de cualquier migración que abra el Perú,
  // porque rige la más reciente. La base en memoria mide la hora en milésimas:
  // se espera a que pase la última, para no caer en la misma y chocar por la clave.
  for (let intento = 0; ; intento += 1) {
    const [{ paso }] = (await db.query(`select now() > coalesce(max(vigente_desde_en), '-infinity'::timestamptz) as paso from comunidad.apertura where pais_codigo = 'PE'`)).rows;
    if (paso) break;
    if (intento >= 1000) throw new Error('La hora de la base no pasó la última apertura del Perú.');
    await new Promise((listo) => { setTimeout(listo, 1); });
  }
  await db.query(`insert into comunidad.apertura (pais_codigo, vigente_desde_en, permite_leer, permite_escribir) values ('PE', now(), true, true)`);
  await comoLaAplicacion();
  // Doce bodegas de Arequipa de 2 a 5 y diez boticas de Lima de 1: comercio en
  // Arequipa y en Lima alcanza el mínimo de 10.
  for (let i = 0; i < 12; i += 1) vecinas.push(await persona('Vecina', { rubro: 'bodega', region: 'arequipa', tamano: '2-5' }));
  for (let i = 0; i < 10; i += 1) vecinas.push(await persona('Vecina', { rubro: 'botica', region: 'lima', tamano: '1' }));
});
after(async () => { await db.close(); });

// ---------------------------------------------------------------------------
describe('lo que la base hace imposible', () => {
  // Un hilo armado a mano por quien migra, para atacar las reglas de la tabla.
  async function hiloAMano() {
    const p = await persona('Rosa');
    const raiz = uuid7();
    const respuesta = uuid7();
    await migrar(`insert into comunidad.aporte (id, tipo_codigo, nivel, raiz_id, pais_codigo, espacio_codigo, espacio_tipo_codigo,
                    autoria_codigo, perfil_id, texto, configuracion_de_busqueda, origen_codigo, publicado_en)
                  values ($1, 'pregunta', 0, $1, 'PE', 'caja', 'tema', 'perfil', $2, 'Una pregunta de prueba', 'pg_catalog.spanish', 'comunidad', now())`, [raiz, p.perfil]);
    await migrar(`insert into comunidad.aporte (id, tipo_codigo, nivel, raiz_id, padre_id, nivel_del_padre, pais_codigo,
                    autoria_codigo, autoria_de_la_raiz_codigo, perfil_id, texto, configuracion_de_busqueda, origen_codigo, publicado_en)
                  values ($1, 'respuesta', 1, $2, $2, 0, 'PE', 'perfil', 'perfil', $3, 'Una respuesta de prueba', 'pg_catalog.spanish', 'comunidad', now())`, [respuesta, raiz, p.perfil]);
    return { raiz, respuesta, perfil: p.perfil };
  }
  const intentar = (sql, parametros) => codigo(() => migrar(sql, parametros));
  const respuestaAMano = (valores, parametros) => intentar(
    `insert into comunidad.aporte (id, tipo_codigo, nivel, raiz_id, padre_id, nivel_del_padre, pais_codigo, autoria_codigo,
       autoria_de_la_raiz_codigo, perfil_id, texto, configuracion_de_busqueda, origen_codigo, publicado_en) values (${valores})`, parametros);

  test('una respuesta cuelga de un padre de su mismo hilo, un nivel arriba, y nunca pasa del segundo nivel', async () => {
    const a = await hiloAMano();
    const b = await hiloAMano();
    assert.equal(await respuestaAMano(`$1, 'respuesta', 2, $2, $3, 1, 'PE', 'perfil', 'perfil', $4, 'Respuesta cruzada', 'pg_catalog.spanish', 'comunidad', now()`,
      [uuid7(), a.raiz, b.respuesta, a.perfil]), VIOLA_CLAVE_FORANEA);
    assert.equal(await respuestaAMano(`$1, 'respuesta', 2, $2, $2, 1, 'PE', 'perfil', 'perfil', $3, 'Nivel equivocado', 'pg_catalog.spanish', 'comunidad', now()`,
      [uuid7(), a.raiz, a.perfil]), VIOLA_CLAVE_FORANEA);
    assert.equal(await respuestaAMano(`$1, 'respuesta', 3, $2, $3, 2, 'PE', 'perfil', 'perfil', $4, 'Demasiado hondo', 'pg_catalog.spanish', 'comunidad', now()`,
      [uuid7(), a.raiz, a.respuesta, a.perfil]), VIOLA_CHEQUEO);
  });

  test('«Quien preguntó» responde solo en un hilo que se publicó sin firma, y la respuesta sabe de quién es su hilo', async () => {
    const a = await hiloAMano();
    // La autoría de la raíz que se copia tiene que ser la de verdad.
    assert.equal(await respuestaAMano(`$1, 'respuesta', 1, $2, $2, 0, 'PE', 'quien_pregunto', 'sin_firma', null, 'Quien preguntó', 'pg_catalog.spanish', 'comunidad', now()`,
      [uuid7(), a.raiz]), VIOLA_CLAVE_FORANEA);
    assert.equal(await respuestaAMano(`$1, 'respuesta', 1, $2, $2, 0, 'PE', 'quien_pregunto', 'perfil', null, 'Quien preguntó', 'pg_catalog.spanish', 'comunidad', now()`,
      [uuid7(), a.raiz]), VIOLA_CHEQUEO);
    assert.equal(await respuestaAMano(`$1, 'respuesta', 1, $2, $2, 0, 'PE', 'perfil', null, $3, 'Sin la autoría de su hilo', 'pg_catalog.spanish', 'comunidad', now()`,
      [uuid7(), a.raiz, a.perfil]), VIOLA_CHEQUEO);
    assert.equal(await intentar(`insert into comunidad.aporte (id, tipo_codigo, nivel, raiz_id, pais_codigo, espacio_codigo, espacio_tipo_codigo,
        autoria_codigo, texto, configuracion_de_busqueda, origen_codigo, publicado_en)
      values ($1, 'pregunta', 0, $1, 'PE', 'caja', 'tema', 'quien_pregunto', 'No puede publicar', 'pg_catalog.spanish', 'comunidad', now())`, [uuid7()]), VIOLA_CHEQUEO);
  });

  test('el espacio va solo en la publicación, y lo sin firma solo en un tema y sin segundo espacio', async () => {
    const sinFirma = (espacio, tipo, segundo = null, tipoSegundo = null) => intentar(
      `insert into comunidad.aporte (id, tipo_codigo, nivel, raiz_id, pais_codigo, espacio_codigo, espacio_tipo_codigo,
         segundo_espacio_codigo, segundo_espacio_tipo_codigo, autoria_codigo, texto, configuracion_de_busqueda, origen_codigo, publicado_en)
       values ($1, 'pregunta', 0, $1, 'PE', $2, $3, $4, $5, 'sin_firma', 'Una pregunta sin firma', 'pg_catalog.spanish', 'comunidad', now())`,
      [randomUUID(), espacio, tipo, segundo, tipoSegundo]);
    assert.equal(await sinFirma('arequipa', 'region'), VIOLA_CHEQUEO);
    assert.equal(await sinFirma('bodega', 'rubro'), VIOLA_CHEQUEO);
    assert.equal(await sinFirma('sunat', 'tema', 'bodega', 'rubro'), VIOLA_CHEQUEO);
    assert.equal(await sinFirma('arequipa', 'tema'), VIOLA_CLAVE_FORANEA);
    assert.equal(await sinFirma('sunat', 'tema'), null);
  });

  test('lo retirado no guarda su texto en lo que lee la aplicación, y lo que circula sí', async () => {
    const a = await hiloAMano();
    assert.equal(await intentar(`update comunidad.aporte set retirado_en = now() where id = $1`, [a.respuesta]), VIOLA_CHEQUEO);
    assert.equal(await intentar(`update comunidad.aporte set texto = null where id = $1`, [a.respuesta]), VIOLA_CHEQUEO);
  });

  test('la respuesta elegida es del primer nivel de esa misma pregunta', async () => {
    const a = await hiloAMano();
    const b = await hiloAMano();
    const elegirAMano = (pregunta, respuesta, nivel = 1) => intentar(
      `insert into comunidad.respuesta_elegida (id, tipo_codigo, respuesta_id, nivel_de_la_respuesta, elegida_en) values ($1, 'pregunta', $2, $3, now())`,
      [pregunta, respuesta, nivel]);
    assert.equal(await elegirAMano(a.raiz, b.respuesta), VIOLA_CLAVE_FORANEA);
    assert.equal(await elegirAMano(a.raiz, a.raiz, 0), VIOLA_CHEQUEO);
    assert.equal(await elegirAMano(a.respuesta, a.respuesta), VIOLA_CLAVE_FORANEA);
    assert.equal(await elegirAMano(a.raiz, a.respuesta), null);
  });

  test('lo reservado: al azar, espera, sale o no sale, y su texto vive ahí solo mientras espera', async () => {
    const p = await persona('Rosa');
    const insertar = (id) => intentar(`insert into comunidad.sin_firma (id, cuenta_id, olvidos_de_la_cuenta, huella_de_la_llave, tipo_codigo, pais_codigo, espacio_codigo, texto, tanda_en)
                                       values ($1, $2, 0, $3, 'pregunta', 'PE', 'sunat', 'Algo que espera', now())`, [id, p.cuenta, huellaDe(randomBytes(32))]);
    // Un id con la hora (versión 7) diría cuándo se escribió.
    assert.equal(await insertar(uuid7()), VIOLA_CHEQUEO);
    const id = randomUUID();
    assert.equal(await insertar(id), null);
    assert.equal(await intentar(`update comunidad.sin_firma set anulado_en = now() where id = $1`, [id]), VIOLA_CHEQUEO);
    assert.equal(await intentar(`update comunidad.sin_firma set publicado_en = tanda_en, texto = null where id = $1`, [id]), VIOLA_CHEQUEO);
    assert.equal(await intentar(`update comunidad.sin_firma set publicado_en = tanda_en + interval '1 minute', aporte_id = $2, texto = null where id = $1`, [id, randomUUID()]), VIOLA_CHEQUEO);
    assert.equal(await intentar(`update comunidad.sin_firma set retiro_en = now() where id = $1`, [id]), VIOLA_CHEQUEO);
    assert.equal(await intentar(`update comunidad.sin_firma set cuenta_id = null where id = $1`, [id]), VIOLA_CHEQUEO);
  });

  test('el caso de lo sin firma no cambia después de salir, ni el escalón con que se muestra', async () => {
    const p = await persona('Rosa');
    const sf = await publicadoSinFirma(p, { caso: { rubro: 'bodega', region: 'arequipa' } });
    assert.equal(await intentar(`update comunidad.sin_firma set caso_escalon_codigo = 'rubro_region_tamano' where id = $1`, [sf.id]), CASO_NO_CAMBIA);
    assert.equal(await intentar(`update comunidad.sin_firma set caso_tamano_codigo = '2-5' where id = $1`, [sf.id]), CASO_NO_CAMBIA);
  });

  test('la apertura y lo retirado solo se anexan, y no se escribe sin poder leer', async () => {
    const p = await persona('Rosa');
    const raiz = await publicar(p);
    await retirar(p, raiz);
    assert.equal(await intentar(`update comunidad.apertura set permite_escribir = false`), LIBRO_SOLO_SE_ANEXA);
    assert.equal(await intentar(`delete from comunidad.apertura`), LIBRO_SOLO_SE_ANEXA);
    assert.equal(await intentar(`update comunidad.texto_retirado set texto = 'Otro texto' where aporte_id = $1`, [raiz]), LIBRO_SOLO_SE_ANEXA);
    assert.equal(await intentar(`delete from comunidad.texto_retirado where aporte_id = $1`, [raiz]), LIBRO_SOLO_SE_ANEXA);
    assert.equal(await intentar(`insert into comunidad.apertura (pais_codigo, vigente_desde_en, permite_leer, permite_escribir) values ('PE', now(), false, true)`), VIOLA_CHEQUEO);
  });
});

// ---------------------------------------------------------------------------
describe('quién puede qué', () => {
  test('la aplicación lee lo publicado y sus listas, pero no lo escribe', async () => {
    for (const tabla of ['aporte', 'hilo', 'conteo_de_aporte', 'respuesta_elegida', 'apertura', 'busqueda_por_pais']) {
      await db.query(`select * from comunidad.${tabla} limit 1`);
    }
    assert.equal(await codigo(() => db.query(`update comunidad.aporte set texto = 'otro texto'`)), PERMISO_DENEGADO);
    assert.equal(await codigo(() => db.query(`update comunidad.hilo set personas = 1000`)), PERMISO_DENEGADO);
  });

  test('la aplicación no lee lo reservado: ni quién escribió sin firma, ni quién marcó, ni lo retirado', async () => {
    for (const tabla of ['sin_firma', 'marca', 'marca_en_hilo', 'participante', 'texto_retirado']) {
      assert.equal(await codigo(() => db.query(`select * from comunidad.${tabla} limit 1`)), PERMISO_DENEGADO, tabla);
    }
  });

  test('la aplicación no ejecuta las piezas internas ni la reconstrucción', async () => {
    const p = await persona('Rosa');
    const raiz = await publicar(p);
    for (const sql of [
      `select comunidad.sacar_de_circulacion('${raiz}')`,
      `select comunidad.trabar_participante('${p.cuenta}')`,
      `select comunidad.hora_de_salida('PE')`,
      `select comunidad.reconstruir_hilos()`,
    ]) {
      assert.equal(await codigo(() => db.query(sql)), PERMISO_DENEGADO, sql);
    }
    // La búsqueda y la apertura sí: las usa para armar las páginas.
    await db.query(`select comunidad.para_buscar(comunidad.busqueda_de('PE'), 'caja'), comunidad.permite_leer('PE')`);
  });
});

// ---------------------------------------------------------------------------
describe('publicar', () => {
  test('publica con el perfil vivo de la cuenta, en su tema y en el de su rubro, y entra a las listas', async () => {
    const p = await persona('Rosa');
    const id = await publicar(p, { segundo: 'bodega' });
    const a = await aporte(id);
    assert.deepEqual([a.nivel, a.raiz_id, a.autoria_codigo, a.perfil_id, a.pais_codigo, a.origen_codigo], [0, id, 'perfil', p.perfil, 'PE', 'comunidad']);
    assert.equal(a.version, 1);
    assert.equal(a.creado_por, null);
    const filas = await filasDelHilo(id);
    assert.deepEqual(filas.map((f) => [f.espacio_codigo, f.es_principal, f.respuestas, f.personas, f.esta_en_circulacion, f.esta_sin_responder]),
      [['caja', true, 0, 0, true, true], ['bodega', false, 0, 0, true, true]]);
  });

  test('se puede repetir con lo mismo; con otros datos, no', async () => {
    const p = await persona('Rosa');
    const luz = await persona('Luz');
    const id = await publicar(p);
    await publicar(p, { id });
    assert.equal((await db.query('select count(*)::int as n from comunidad.hilo where raiz_id = $1', [id])).rows[0].n, 1);
    assert.equal(await codigo(() => publicar(p, { id, texto: 'Otra pregunta distinta, con el mismo id' })), IDENTIFICADOR_USADO);
    assert.equal(await codigo(() => publicar(p, { id, espacio: 'sunat' })), IDENTIFICADOR_USADO);
    assert.equal(await codigo(() => publicar(p, { id, tipo: 'corto' })), IDENTIFICADOR_USADO);
    assert.equal(await codigo(() => publicar(luz, { id })), IDENTIFICADOR_USADO);
  });

  test('el texto tiene el largo de los ajustes sin contar los espacios, y no trae direcciones web', async () => {
    const p = await persona('Rosa');
    assert.equal(await codigo(() => publicar(p, { texto: 'Muy corto' })), TEXTO_INVALIDO);
    assert.equal(await codigo(() => publicar(p, { texto: '\n\n\n\n\n\n\n\n\n\n\n\t\t\t\t ok' })), TEXTO_INVALIDO);
    // Doce letras de ancho cero no se ven: no cuentan para el largo.
    assert.equal(await codigo(() => publicar(p, { texto: `${'\u200b'.repeat(12)}ok` })), TEXTO_INVALIDO);
    assert.equal(await codigo(() => publicar(p, { texto: 'x'.repeat(1001) })), TEXTO_INVALIDO);
    assert.equal(await codigo(() => publicar(p, { tipo: 'corto', texto: 'x'.repeat(501) })), TEXTO_INVALIDO);
    await publicar(p, { tipo: 'corto', texto: 'x'.repeat(500) });
    // Una dirección tiene su propio código: la pantalla dice qué cambiar.
    for (const texto of ['Miren mi tienda en https://ejemplo.test/oferta', 'Miren mi tienda en WWW.ejemplo.test', 'Escríbanme a wa.me/51987654321',
      'Precios en bit.ly/precios-bodega', 'Mi catálogo: mitienda.pe', 'Entren a HTTP:mitienda.pe', 'Escríbanme por t.me/mibodega',
      'Síganme en x.com/mibodega', 'Entren a https//mitienda.com']) {
      assert.equal(await codigo(() => publicar(p, { texto })), TEXTO_CON_ENLACE, texto);
    }
    // Lo que se escribe a diario no se confunde con una dirección, tampoco sin espacio después del punto.
    for (const texto of ['Importo de EE.UU. y pago S/. 1.50 por kilo, p.ej. arroz.', 'Mi bodega vende 1.5 kg de azúcar a S/ 4.50.',
      'Tengo una bodega.Quiero saber cómo cobrar con tarjeta.', 'Fui a la SUNAT.Me dijeron que vuelva mañana.']) {
      await publicar(p, { texto });
    }
    assert.equal(await codigo(() => publicar(p, { tipo: 'respuesta' })), TEXTO_INVALIDO);
  });

  test('el espacio es uno vivo de su país, y el segundo solo de un rubro junto a un tema', async () => {
    const p = await persona('Rosa');
    assert.equal(await codigo(() => publicar(p, { espacio: 'no-existe' })), ESPACIO_INVALIDO);
    assert.equal(await codigo(() => publicar(p, { espacio: 'caja', segundo: 'arequipa' })), ESPACIO_INVALIDO);
    assert.equal(await codigo(() => publicar(p, { espacio: 'arequipa', segundo: 'bodega' })), ESPACIO_INVALIDO);
    await publicar(p, { espacio: 'oportunidades', tipo: 'corto', texto: 'Busco proveedor de abarrotes en Arequipa.' });
  });

  test('pide una cuenta activa con perfil vivo y la firma del servicio', async () => {
    const sinPerfil = { cuenta: await registrarCuenta('Nadie') };
    assert.equal(await codigo(() => publicar(sinPerfil)), SIN_PERFIL);
    assert.equal(await codigo(() => publicar({ cuenta: uuid7() })), CUENTA_INACTIVA);
    const p = await persona('Rosa');
    assert.equal(await codigo(() => publicar(p, { firma: firmar('comunidad_publicar', [u(uuid7())]) })), FIRMA_INVALIDA);
  });

  test('con la comunidad cerrada para escribir, nadie escribe', () => enUnaTransaccionQueSeDeshace(async () => {
    await comoLaAplicacion();
    const p = await persona('Rosa');
    const otra = await persona('Luz');
    const raiz = await publicar(otra);
    await db.exec('reset role');
    // now() es el comienzo de esta transacción: rige dentro de ella y es más nueva que la de las pruebas.
    await db.query(`insert into comunidad.apertura (pais_codigo, vigente_desde_en, permite_leer, permite_escribir) values ('PE', now(), true, false)`);
    await comoLaAplicacion();
    assert.equal(await codigoDentro(() => publicar(p)), COMUNIDAD_CERRADA);
    assert.equal(await codigoDentro(() => responder(p, raiz)), COMUNIDAD_CERRADA);
    assert.equal(await codigoDentro(() => elegir(otra, raiz, null)), COMUNIDAD_CERRADA);
    // Retirar es un derecho: no depende de que esté abierta.
    assert.equal(await codigoDentro(() => retirar(otra, raiz)), null);
  }));

  test('sin el ajuste de los días del puntaje, no publica: un ajuste que falta rechaza la acción', () => enUnaTransaccionQueSeDeshace(async () => {
    await comoLaAplicacion();
    const p = await persona('Rosa');
    await db.exec('reset role');
    await db.query(`insert into comunidad.ajuste (pais_codigo, clave, vigente_desde_en, valor) values ('PE', 'dias_por_decena_de_puntaje', now() - interval '1 second', 0)`);
    await comoLaAplicacion();
    assert.equal(await codigoDentro(() => publicar(p)), AJUSTE_FALTANTE);
  }));

  test('dentro de un negocio abierto, la comunidad no trabaja', () => enUnaTransaccionQueSeDeshace(async () => {
    await comoLaAplicacion();
    const p = await persona('Rosa');
    await db.exec('reset role');
    const negocio = uuid7();
    await db.query(`insert into nucleo.tenant (id, nombre) values ($1, 'Bodega Rosita')`, [negocio]);
    await actuarComo(db, { tenant: negocio });
    assert.equal(await codigoDentro(() => publicar(p)), YA_HAY_NEGOCIO_ABIERTO);
    assert.equal(await codigoDentro(() => casoDe([uuid7()])), YA_HAY_NEGOCIO_ABIERTO);
  }));
});

// ---------------------------------------------------------------------------
describe('responder', () => {
  test('responde en dos niveles, y el hilo cuenta las respuestas de otros', async () => {
    const [rosa, luz, ana] = [await persona('Rosa'), await persona('Luz'), await persona('Ana')];
    const raiz = await publicar(rosa);
    const r1 = await responder(luz, raiz);
    const r2 = await responder(ana, r1);
    assert.deepEqual([(await aporte(r1)).nivel, (await aporte(r2)).nivel], [1, 2]);
    assert.deepEqual([(await aporte(r1)).autoria_de_la_raiz_codigo, (await aporte(r2)).autoria_de_la_raiz_codigo], ['perfil', 'perfil']);
    assert.equal(await codigo(() => responder(rosa, r2)), PADRE_INVALIDO);
    const p = await principal(raiz);
    assert.equal(p.respuestas, 1);
    assert.equal(p.esta_sin_responder, false);
  });

  test('lo que responde quien preguntó no cuenta como respuesta', async () => {
    const rosa = await persona('Rosa');
    const raiz = await publicar(rosa);
    await responder(rosa, raiz);
    assert.equal((await principal(raiz)).esta_sin_responder, true);
  });

  test('no se responde a algo que no existe ni a lo retirado', async () => {
    const [rosa, luz, ana] = [await persona('Rosa'), await persona('Luz'), await persona('Ana')];
    assert.equal(await codigo(() => responder(luz, uuid7())), PADRE_INVALIDO);
    const raiz = await publicar(rosa);
    const r1 = await responder(luz, raiz);
    await retirar(luz, r1);
    assert.equal(await codigo(() => responder(ana, r1)), FUERA_DE_CIRCULACION);
    await retirar(rosa, raiz);
    assert.equal(await codigo(() => responder(ana, raiz)), FUERA_DE_CIRCULACION);
  });

  test('se puede repetir con el mismo id y lo mismo', async () => {
    const [rosa, luz] = [await persona('Rosa'), await persona('Luz')];
    const raiz = await publicar(rosa);
    const r1 = await responder(luz, raiz);
    await responder(luz, raiz, { id: r1 });
    assert.equal((await principal(raiz)).respuestas, 1);
    assert.equal(await codigo(() => responder(luz, raiz, { id: r1, texto: 'Otra respuesta con el mismo id de antes' })), IDENTIFICADOR_USADO);
  });
});

// ---------------------------------------------------------------------------
describe('«Me sirvió»', () => {
  test('cuenta personas: quien marca dos respuestas del mismo hilo suma una persona al hilo', async () => {
    const [rosa, luz, ana, eva, sol] = [await persona('Rosa'), await persona('Luz'), await persona('Ana'), await persona('Eva'), await persona('Sol')];
    const raiz = await publicar(rosa);
    const r1 = await responder(luz, raiz);
    const r2 = await responder(eva, raiz);
    const antes = (await principal(raiz)).puntaje;
    await marcar(ana, r1);
    await marcar(ana, r2);
    assert.deepEqual([await personasDe(r1), await personasDe(r2)], [1, 1]);
    assert.equal((await principal(raiz)).personas, 1);
    assert.ok(BigInt((await principal(raiz)).puntaje) > BigInt(antes));
    await marcar(sol, r1);
    assert.equal((await principal(raiz)).personas, 2);
  });

  test('recibe el estado que se quiere: marcar lo marcado no hace nada, y desmarcar resta', async () => {
    const [rosa, luz] = [await persona('Rosa'), await persona('Luz')];
    const raiz = await publicar(rosa);
    assert.equal(await marcar(luz, raiz), true);
    assert.equal(await marcar(luz, raiz), true);
    assert.equal(await personasDe(raiz), 1);
    assert.equal(await marcar(luz, raiz, false), false);
    assert.equal(await marcar(luz, raiz, false), false);
    assert.equal(await personasDe(raiz), 0);
    assert.equal((await principal(raiz)).personas, 0);
  });

  test('lo propio firmado no se marca; lo retirado no se marca, pero se puede desmarcar', async () => {
    const [rosa, luz, ana] = [await persona('Rosa'), await persona('Luz'), await persona('Ana')];
    const raiz = await publicar(rosa);
    assert.equal(await codigo(() => marcar(rosa, raiz)), MARCA_PROPIA);
    assert.equal(await codigo(() => marcar(luz, uuid7())), FUERA_DE_CIRCULACION);
    await marcar(luz, raiz);
    await retirar(rosa, raiz);
    assert.equal(await codigo(() => marcar(ana, raiz)), FUERA_DE_CIRCULACION);
    await marcar(luz, raiz, false);
    assert.equal(await personasDe(raiz), 0);
  });

  test('la marca se guarda con el número al azar de la persona, nunca con su cuenta', async () => {
    const [rosa, luz] = [await persona('Rosa'), await persona('Luz')];
    const raiz = await publicar(rosa);
    await marcar(luz, raiz);
    const [marca] = await leer('select * from comunidad.marca where aporte_id = $1', [raiz]);
    const [participante] = await leer('select marcador_id from comunidad.participante where cuenta_id = $1', [luz.cuenta]);
    assert.equal(marca.marcador_id, participante.marcador_id);
    assert.ok(!Object.values(marca).includes(luz.cuenta));
  });

  test('marcar no deja rastro en el perfil de quien marca ni en los catálogos', async () => {
    const [rosa, luz] = [await persona('Rosa'), await persona('Luz')];
    const raiz = await publicar(rosa);
    // Solo lo que se ve de todos modos: el total, el hilo y su raíz, trabada para leer.
    assert.deepEqual(await tablasQueToca(() => marcar(luz, raiz)), ['comunidad.aporte', 'comunidad.conteo_de_aporte', 'comunidad.hilo']);
  });

  test('lo firmado no corre después de lo que va solo, en la misma transacción ni en la misma sentencia', async () => {
    const [rosa, luz] = [await persona('Rosa'), await persona('Luz')];
    const raiz = await publicar(rosa);
    const sf = await publicadoSinFirma(rosa);
    const r1 = await responder(luz, sf.aporte);
    for (const [nombre, primero] of [
      ['marcar', () => marcar(luz, raiz)],
      ['elegir sin firma', () => elegirSinFirma(rosa, sf.llave, r1)],
      ['la tanda', () => sacarLaTanda()],
    ]) {
      await enUnaTransaccionQueSeDeshace(async () => {
        await comoLaAplicacion();
        await primero();
        assert.equal(await codigoDentro(() => responder(rosa, raiz)), TRANSACCION_COMPARTIDA, nombre);
        assert.equal(await codigoDentro(() => publicar(luz)), TRANSACCION_COMPARTIDA, nombre);
        assert.equal(await codigoDentro(() => olvidar(luz.perfil, luz.cuenta)), TRANSACCION_COMPARTIDA, nombre);
      });
    }
    // Las dos puertas en una sola sentencia: la segunda encuentra la marca.
    const id = uuid7();
    const fp = firmar('comunidad_publicar', [u(id), u(luz.cuenta), t('pregunta'), t('caja'), t(null), t(PREGUNTA)]);
    const fm = firmar('comunidad_marcar', [u(luz.cuenta), u(raiz), t('si')]);
    assert.equal(await codigo(() => db.query(
      'select comunidad.marcar($1, $2, true, $3, $4, $5), comunidad.publicar($6, $1, $7, $8, null, $9, $10, $11, $12)',
      [luz.cuenta, raiz, ...fm, id, 'pregunta', 'caja', PREGUNTA, ...fp])), TRANSACCION_COMPARTIDA);
  });

  test('marcar va sola en su transacción: unida a algo firmado, diría quién marcó', () => enUnaTransaccionQueSeDeshace(async () => {
    await comoLaAplicacion();
    const [rosa, luz] = [await persona('Rosa'), await persona('Luz')];
    const raiz = await publicar(rosa);
    await responder(luz, raiz);
    assert.equal(await codigoDentro(() => marcar(luz, raiz)), TRANSACCION_COMPARTIDA);
  }));
});

// ---------------------------------------------------------------------------
describe('la respuesta elegida', () => {
  test('quien preguntó elige, cambia y quita la respuesta de otro, del primer nivel', async () => {
    const [rosa, luz, ana, eva] = [await persona('Rosa'), await persona('Luz'), await persona('Ana'), await persona('Eva')];
    const raiz = await publicar(rosa);
    const r1 = await responder(luz, raiz);
    const r2 = await responder(ana, raiz);
    const r3 = await responder(eva, r1);
    await elegir(rosa, raiz, r1);
    assert.equal(await elegidaDe(raiz), r1);
    await elegir(rosa, raiz, r2);
    assert.equal(await elegidaDe(raiz), r2);
    assert.equal(await codigo(() => elegir(rosa, raiz, r3)), RESPUESTA_NO_ELEGIBLE);
    assert.equal(await codigo(() => elegir(rosa, raiz, uuid7())), RESPUESTA_NO_ELEGIBLE);
    await elegir(rosa, raiz, null);
    assert.equal(await elegidaDe(raiz), null);
  });

  test('solo quien preguntó, solo en una pregunta, y nunca su propia respuesta', async () => {
    const [rosa, luz] = [await persona('Rosa'), await persona('Luz')];
    const raiz = await publicar(rosa);
    const propia = await responder(rosa, raiz);
    const r1 = await responder(luz, raiz);
    assert.equal(await codigo(() => elegir(luz, raiz, r1)), NO_ES_QUIEN_PREGUNTO);
    assert.equal(await codigo(() => elegir(rosa, uuid7(), r1)), NO_ES_QUIEN_PREGUNTO);
    assert.equal(await codigo(() => elegir(rosa, raiz, propia)), RESPUESTA_NO_ELEGIBLE);
    const corto = await publicar(rosa, { tipo: 'corto', texto: 'Hoy vendí más que la semana pasada.' });
    const r2 = await responder(luz, corto);
    assert.equal(await codigo(() => elegir(rosa, corto, r2)), NO_ES_QUIEN_PREGUNTO);
  });

  test('retirar la respuesta elegida quita la elección en la misma transacción', async () => {
    const [rosa, luz] = [await persona('Rosa'), await persona('Luz')];
    const raiz = await publicar(rosa);
    const r1 = await responder(luz, raiz);
    await elegir(rosa, raiz, r1);
    await retirar(luz, r1);
    assert.equal(await elegidaDe(raiz), null);
    assert.equal(await codigo(() => elegir(rosa, raiz, r1)), RESPUESTA_NO_ELEGIBLE);
  });
});

// ---------------------------------------------------------------------------
describe('retirar', () => {
  test('saca de circulación: sale de las listas y de la búsqueda, y su texto pasa a donde la aplicación no lo lee', async () => {
    const [rosa, luz, ana] = [await persona('Rosa'), await persona('Luz'), await persona('Ana')];
    const raiz = await publicar(rosa, { segundo: 'bodega' });
    const r1 = await responder(luz, raiz);
    const r2 = await responder(ana, r1);
    await retirar(luz, r1);
    const retirada = await aporte(r1);
    assert.ok(retirada.retirado_en);
    assert.equal(retirada.texto, null);
    assert.equal((await principal(raiz)).respuestas, 0);
    // Las respuestas de los demás siguen.
    assert.equal((await aporte(r2)).retirado_en, null);
    await retirar(rosa, raiz);
    const publicacion = await aporte(raiz);
    assert.deepEqual([publicacion.texto, publicacion.busqueda], [null, null]);
    assert.deepEqual((await filasDelHilo(raiz)).map((f) => f.esta_en_circulacion), [false, false]);
    const guardados = await leer('select aporte_id, texto from comunidad.texto_retirado where aporte_id = any($1::uuid[]) order by retirado_en', [[r1, raiz]]);
    assert.deepEqual(guardados.map((g) => g.texto), [RESPUESTA, PREGUNTA]);
    // Se puede repetir.
    await retirar(rosa, raiz);
  });

  test('solo el autor, y aunque haya dejado la comunidad', async () => {
    const [rosa, luz] = [await persona('Rosa'), await persona('Luz')];
    const raiz = await publicar(luz);
    assert.equal(await codigo(() => retirar(rosa, raiz)), APORTE_AJENO);
    assert.equal(await codigo(() => retirar(rosa, uuid7())), APORTE_AJENO);
    await db.query('select comunidad.archivar_perfil($1, $2, $3, $4, $5)', [luz.perfil, luz.cuenta, ...firmar('comunidad_archivar_perfil', [u(luz.perfil), u(luz.cuenta)])]);
    await retirar(luz, raiz);
    assert.ok((await aporte(raiz)).retirado_en);
  });
});

// ---------------------------------------------------------------------------
describe('publicar sin firma', () => {
  test('espera su tanda en lo reservado: nadie lo ve todavía, y la autora lo ve al instante', async () => {
    const p = await persona('Rosa');
    const texto = 'Una pregunta sin firma que todavía espera su tanda.';
    const { id, llave } = await publicarSinFirma(p, { texto });
    assert.equal((await db.query('select count(*)::int as n from comunidad.aporte where texto = $1', [texto])).rows[0].n, 0);
    const mia = await miSinFirma(p, llave);
    assert.deepEqual([mia.sin_firma_id, mia.estado_codigo, mia.texto, mia.espacio_codigo, mia.aporte_id], [id, 'espera', texto, 'sunat', null]);
  });

  test('sale entre 30 minutos y 3 horas después, en una tanda a hora fija', async () => {
    const p = await persona('Rosa');
    const { id } = await publicarSinFirma(p);
    const [fila] = await leer(`select extract(epoch from tanda_en - now())::int as segundos, extract(epoch from tanda_en)::bigint as epoca from comunidad.sin_firma where id = $1`, [id]);
    assert.ok(fila.segundos >= 30 * 60 && fila.segundos <= 3 * 60 * 60, `sale en ${fila.segundos} segundos`);
    assert.equal(Number(fila.epoca) % (30 * 60), 0);
  });

  test('en su tanda sale con un id al azar y con la hora fija de la tanda, una cosa por llamada', async () => {
    const [rosa, luz] = [await persona('Rosa'), await persona('Luz')];
    const a = await publicarSinFirma(rosa);
    const b = await publicarSinFirma(luz);
    assert.equal(await sacarLaTanda(), 0);
    await llegaLaTanda(a.id, b.id);
    assert.equal(await sacarLaTanda(), 1);
    assert.equal(await sacarLaTanda(), 1);
    assert.equal(await sacarLaTanda(), 0);
    const mia = await miSinFirma(rosa, a.llave);
    assert.deepEqual([mia.estado_codigo, mia.texto], ['salio', null]);
    const publica = await aporte(mia.aporte_id);
    assert.deepEqual([publica.autoria_codigo, publica.perfil_id, publica.texto], ['sin_firma', null, SIN_FIRMA]);
    // Al azar (versión 4): no sale de la fila reservada ni dice cuándo se escribió.
    assert.equal(versionDe(mia.aporte_id), '4');
    assert.notEqual(mia.aporte_id, a.id);
    const r = await reservada(a.id);
    assert.equal(publica.publicado_en.getTime(), r.tanda_en.getTime());
    assert.equal(r.tanda_en.getTime() % (30 * 60 * 1000), 0);
    assert.equal((await principal(publica.id)).esta_sin_responder, true);
  });

  test('solo en un tema, con un caso que exista, con una llave nueva y con un id al azar', async () => {
    const [rosa, luz] = [await persona('Rosa'), await persona('Luz')];
    assert.equal(await codigo(() => publicarSinFirma(rosa, { espacio: 'arequipa' })), ESPACIO_INVALIDO);
    assert.equal(await codigo(() => publicarSinFirma(rosa, { espacio: 'oportunidades' })), ESPACIO_INVALIDO);
    assert.equal(await codigo(() => publicarSinFirma(rosa, { caso: { rubro: 'no-existe' } })), CASO_INVALIDO);
    assert.equal(await codigo(() => publicarSinFirma(rosa, { caso: { region: 'capital' } })), CASO_INVALIDO);
    const { llave } = await publicarSinFirma(rosa);
    assert.equal(await codigo(() => publicarSinFirma(luz, { llave })), LLAVE_INVALIDA);
    assert.equal(await codigo(() => publicarSinFirma(rosa, { huella: randomBytes(16) })), LLAVE_INVALIDA);
    assert.equal(await codigo(() => publicarSinFirma(rosa, { id: uuid7() })), VIOLA_CHEQUEO);
  });

  test('se puede repetir con el mismo id y lo mismo; con otros datos, no', async () => {
    const [rosa, luz] = [await persona('Rosa'), await persona('Luz')];
    const { id, llave } = await publicarSinFirma(rosa);
    await publicarSinFirma(rosa, { id, llave });
    assert.equal(await codigo(() => publicarSinFirma(luz, { id, llave })), IDENTIFICADOR_USADO);
    assert.equal(await codigo(() => publicarSinFirma(rosa, { id, llave, espacio: 'caja' })), IDENTIFICADOR_USADO);
    assert.equal(await codigo(() => publicarSinFirma(rosa, { id, llave, texto: 'Otro texto distinto, con el mismo id.' })), IDENTIFICADOR_USADO);
  });

  test('publicar sin firma no deja rastro en nada que la aplicación lea', async () => {
    const rosa = await persona('Rosa');
    assert.deepEqual(await tablasQueToca(() => publicarSinFirma(rosa, { caso: { rubro: 'bodega', region: 'arequipa' } })), []);
  });

  test('lo sin firma, elegir con la llave, retirar con la llave y la tanda van solos en su transacción', () => enUnaTransaccionQueSeDeshace(async () => {
    await comoLaAplicacion();
    const rosa = await persona('Rosa');
    assert.equal(await codigoDentro(() => publicarSinFirma(rosa)), TRANSACCION_COMPARTIDA);
    assert.equal(await codigoDentro(() => elegirSinFirma(rosa, randomBytes(32), null)), TRANSACCION_COMPARTIDA);
    assert.equal(await codigoDentro(() => retirarSinFirma(randomBytes(32), randomUUID())), TRANSACCION_COMPARTIDA);
    assert.equal(await codigoDentro(() => responderComoQuienPregunto(rosa, randomBytes(32), uuid7())), TRANSACCION_COMPARTIDA);
    assert.equal(await codigoDentro(() => sacarLaTanda()), TRANSACCION_COMPARTIDA);
  }));

  test('«Quien preguntó» responde con su llave y desde la misma cuenta, y su respuesta espera su tanda', async () => {
    const [rosa, luz] = [await persona('Rosa'), await persona('Luz')];
    const sf = await publicadoSinFirma(rosa);
    const r1 = await responder(luz, sf.aporte);
    const propia = await responderComoQuienPregunto(rosa, sf.llave, r1);
    // Con el enlace en otra cuenta, no.
    assert.equal(await codigo(() => responderComoQuienPregunto(luz, sf.llave, r1)), LLAVE_INVALIDA);
    assert.equal(await codigo(() => responderComoQuienPregunto(rosa, randomBytes(32), r1)), LLAVE_INVALIDA);
    assert.deepEqual((await misSinFirma(rosa, [sf.llave])).map((m) => [m.tipo_codigo, m.estado_codigo]), [['pregunta', 'salio'], ['respuesta', 'espera']]);
    await llegaLaTanda(propia);
    assert.equal(await sacarTodo(), 1);
    const [, respuesta] = await misSinFirma(rosa, [sf.llave]);
    const a = await aporte(respuesta.aporte_id);
    assert.deepEqual([a.autoria_codigo, a.autoria_de_la_raiz_codigo, a.nivel, a.padre_id, a.perfil_id], ['quien_pregunto', 'sin_firma', 2, r1, null]);
    assert.equal(respuesta.sin_firma_id, propia);
    // Lo que responde quien preguntó no cuenta: la de Luz sí.
    assert.equal((await principal(sf.aporte)).respuestas, 1);
  });

  test('responder como «Quien preguntó» y ver lo suyo no dejan rastro en nada que la aplicación lea', async () => {
    const [rosa, luz] = [await persona('Rosa'), await persona('Luz')];
    const sf = await publicadoSinFirma(rosa);
    const r1 = await responder(luz, sf.aporte);
    assert.deepEqual(await tablasQueToca(() => responderComoQuienPregunto(rosa, sf.llave, r1)), []);
    assert.deepEqual(await tablasQueToca(() => misSinFirma(rosa, [sf.llave])), []);
  });

  test('la respuesta de «Quien preguntó» no sale si su padre salió de circulación', async () => {
    const [rosa, luz] = [await persona('Rosa'), await persona('Luz')];
    const sf = await publicadoSinFirma(rosa);
    const r1 = await responder(luz, sf.aporte);
    const propia = await responderComoQuienPregunto(rosa, sf.llave, r1);
    await retirar(luz, r1);
    await llegaLaTanda(propia);
    await sacarTodo();
    const [, respuesta] = await misSinFirma(rosa, [sf.llave]);
    assert.deepEqual([respuesta.estado_codigo, respuesta.texto], ['no_sale', null]);
  });

  test('quien preguntó sin firma elige con su llave, y nadie más con ese enlace', async () => {
    const [rosa, luz] = [await persona('Rosa'), await persona('Luz')];
    const sf = await publicadoSinFirma(rosa);
    const r1 = await responder(luz, sf.aporte);
    // No deja rastro: la elección espera la tanda, y ella la ve desde ya.
    assert.deepEqual(await tablasQueToca(() => elegirSinFirma(rosa, sf.llave, r1)), []);
    assert.equal(await elegidaDe(sf.aporte), null);
    const [pedida] = await misSinFirma(rosa, [sf.llave]);
    assert.deepEqual([pedida.eleccion_pedida, pedida.eleccion_respuesta_id], [true, r1]);
    await llegaLaEleccion(sf.id);
    await sacarTodo();
    assert.equal(await elegidaDe(sf.aporte), r1);
    assert.equal((await misSinFirma(rosa, [sf.llave]))[0].eleccion_pedida, false);
    assert.equal(await codigo(() => elegirSinFirma(luz, sf.llave, r1)), LLAVE_INVALIDA);
    // Su propia respuesta firmada en su hilo sin firma cuenta como de otros, pero no la puede elegir.
    const propia = await responder(rosa, sf.aporte);
    assert.equal(await codigo(() => elegirSinFirma(rosa, sf.llave, propia)), RESPUESTA_NO_ELEGIBLE);
    // Algo corto no tiene respuesta elegida.
    const corto = await publicadoSinFirma(rosa, { tipo: 'corto', texto: 'Algo corto sin firma, para contar.' });
    assert.equal(await codigo(() => elegirSinFirma(rosa, corto.llave, r1)), NO_ES_QUIEN_PREGUNTO);
  });

  test('la elección pedida no se pone si la respuesta salió de circulación o si la autora pidió que la olviden', async () => {
    const [rosa, luz, ana] = [await persona('Rosa'), await persona('Luz'), await persona('Ana')];
    const sf = await publicadoSinFirma(rosa);
    const r1 = await responder(luz, sf.aporte);
    const r2 = await responder(ana, sf.aporte);
    await elegirSinFirma(rosa, sf.llave, r1);
    await retirar(luz, r1);
    await llegaLaEleccion(sf.id);
    await sacarTodo();
    assert.equal(await elegidaDe(sf.aporte), null);
    assert.equal((await reservada(sf.id)).eleccion_en, null);
    await elegirSinFirma(rosa, sf.llave, r2);
    await olvidar(rosa.perfil, rosa.cuenta);
    await llegaLaEleccion(sf.id);
    await sacarTodo();
    assert.equal(await elegidaDe(sf.aporte), null);
  });

  test('sin el ajuste de las tandas, retirar y elegir sin firma no fallan: salen la próxima vez que corra la tanda', async () => {
    const [rosa, luz] = [await persona('Rosa'), await persona('Luz')];
    const sf = await publicadoSinFirma(rosa);
    const r1 = await responder(luz, sf.aporte);
    const ajuste = (valor) => migrar(`insert into comunidad.ajuste (pais_codigo, clave, vigente_desde_en, valor) values ('PE', 'sin_firma_tanda_minutos', clock_timestamp(), $1)`, [valor]);
    await ajuste(0);
    try {
      await elegirSinFirma(rosa, sf.llave, r1);
      await retirarSinFirma(sf.llave, sf.aporte);
      const r = await reservada(sf.id);
      assert.ok(r.retiro_en.getTime() <= Date.now() && r.eleccion_en.getTime() <= Date.now());
    } finally {
      await ajuste(30);
    }
    await sacarTodo();
    assert.ok((await aporte(sf.aporte)).retirado_en);
  });

  test('la autora marca «Me sirvió» en lo suyo sin firma, y cuenta: si no, el total la delataría', async () => {
    const rosa = await persona('Rosa');
    const sf = await publicadoSinFirma(rosa);
    await marcar(rosa, sf.aporte);
    assert.equal(await personasDe(sf.aporte), 1);
  });

  test('la autora retira con su llave sola: lo que espera nunca sale; lo que salió, ella lo ve retirado al instante y los demás en la tanda', async () => {
    const [rosa, luz] = [await persona('Rosa'), await persona('Luz')];
    const espera = await publicarSinFirma(rosa);
    await retirarSinFirma(espera.llave, espera.id);
    await llegaLaTanda(espera.id);
    await sacarTodo();
    assert.equal((await miSinFirma(rosa, espera.llave)).estado_codigo, 'no_sale');

    const salio = await publicadoSinFirma(rosa);
    const r1 = await responder(luz, salio.aporte);
    const pendiente = await responderComoQuienPregunto(rosa, salio.llave, r1);
    // Con la dirección de la página: el id público.
    await retirarSinFirma(salio.llave, salio.aporte);
    assert.equal((await miSinFirma(rosa, salio.llave)).estado_codigo, 'retirado');
    assert.equal((await aporte(salio.aporte)).retirado_en, null);
    await llegaElRetiro(salio.id);
    await llegaLaTanda(pendiente);
    await sacarTodo();
    const retirada = await aporte(salio.aporte);
    assert.ok(retirada.retirado_en);
    assert.equal(retirada.texto, null);
    assert.equal((await principal(salio.aporte)).esta_en_circulacion, false);
    // Lo que esperaba de su hilo ya no sale.
    assert.equal((await reservada(pendiente)).anulado_en !== null, true);
    // Se puede repetir, y sin la llave no se retira nada.
    await retirarSinFirma(salio.llave, salio.aporte);
    assert.equal(await codigo(() => retirarSinFirma(randomBytes(32), salio.aporte)), LLAVE_INVALIDA);
    assert.equal(await codigo(() => retirarSinFirma(salio.llave, espera.id)), LLAVE_INVALIDA);
  });

  test('retirar lo que ya salió no deja rastro en lo que la aplicación lee hasta su tanda', async () => {
    const rosa = await persona('Rosa');
    const sf = await publicadoSinFirma(rosa);
    assert.deepEqual(await tablasQueToca(() => retirarSinFirma(sf.llave, sf.aporte)), []);
  });

  test('sin la llave no hay nada que preguntar: mis_sin_firma no dice nada de otra cuenta', async () => {
    const [rosa, luz] = [await persona('Rosa'), await persona('Luz')];
    const { llave } = await publicarSinFirma(rosa);
    assert.deepEqual(await misSinFirma(luz, [llave]), []);
    assert.deepEqual(await misSinFirma(rosa, [randomBytes(32)]), []);
    assert.equal(await codigo(() => misSinFirma(rosa, Array.from({ length: 51 }, () => randomBytes(32)))), DEMASIADOS_PEDIDOS);
  });

  test('lo que esperaba de quien pidió que la olviden se anula la primera vez que corre la tanda, aunque esté cerrado', async () => {
    await sacarTodo();
    const eva = await persona('Eva');
    const sf = await publicarSinFirma(eva);
    await olvidar(eva.perfil, eva.cuenta);
    const abrirOCerrar = (escribir) => migrar(`insert into comunidad.apertura (pais_codigo, vigente_desde_en, permite_leer, permite_escribir)
                                                values ('PE', clock_timestamp(), true, $1)`, [escribir]);
    await abrirOCerrar(false);
    try {
      // Sin que llegue su tanda: la anulación no espera.
      assert.ok(await sacarTodo() >= 1);
    } finally {
      await abrirOCerrar(true);
    }
    const r = await reservada(sf.id);
    assert.deepEqual([r.publicado_en, r.texto, r.anulado_en !== null], [null, null, true]);
  });

  test('lo que ya llegó sale al azar, no en el orden de su tanda', async () => {
    await sacarTodo();
    const [rosa, luz] = [await persona('Rosa'), await persona('Luz')];
    // La de la tanda más vieja tiene el id más alto: si saliera por su tanda, saldría primero.
    const vieja = await publicarSinFirma(rosa, { id: 'f0000000-0000-4000-8000-000000000001' });
    const nueva = await publicarSinFirma(luz, { id: '10000000-0000-4000-8000-000000000001' });
    await migrar(`update comunidad.sin_firma set tanda_en = now() - interval '3 hours' where id = $1`, [vieja.id]);
    await migrar(`update comunidad.sin_firma set tanda_en = now() - interval '1 hour' where id = $1`, [nueva.id]);
    assert.equal(await sacarLaTanda(), 1);
    assert.ok((await reservada(nueva.id)).publicado_en);
    assert.equal((await reservada(vieja.id)).publicado_en, null);
    await sacarTodo();
  });

  test('con la comunidad cerrada para escribir, lo que espera no sale y espera a que vuelva a abrir', async () => {
    const rosa = await persona('Rosa');
    const sf = await publicarSinFirma(rosa);
    await llegaLaTanda(sf.id);
    // La apertura solo se anexa: cerrar es una fila, y volver a abrir, otra.
    const abrirOCerrar = (escribir) => migrar(`insert into comunidad.apertura (pais_codigo, vigente_desde_en, permite_leer, permite_escribir)
                                                values ('PE', clock_timestamp(), true, $1)`, [escribir]);
    await abrirOCerrar(false);
    try {
      assert.equal(await sacarLaTanda(), 0);
      assert.equal((await miSinFirma(rosa, sf.llave)).estado_codigo, 'espera');
    } finally {
      await abrirOCerrar(true);
    }
    assert.equal(await sacarTodo(), 1);
    assert.equal((await miSinFirma(rosa, sf.llave)).estado_codigo, 'salio');
  });
});

// ---------------------------------------------------------------------------
describe('el caso de lo sin firma', () => {
  test('se muestra con un escalón fijo: dos casos distintos de la misma región y rubro amplio se ven igual', async () => {
    const rosa = await persona('Rosa');
    // Una sola tienda de ropa en Arequipa: con «el escalón más fino que alcance»,
    // mostrar «comercio en Arequipa» diría que no es una bodega. Fijo, no dice nada.
    const ropa = await publicadoSinFirma(rosa, { caso: { rubro: 'ropa', region: 'arequipa', tamano: '2-5' } });
    const bodega = await publicadoSinFirma(rosa, { caso: { rubro: 'bodega', region: 'arequipa', tamano: '2-5' } });
    assert.deepEqual(await casoVisible(ropa.aporte), [null, 'comercio', 'arequipa', null]);
    assert.deepEqual(await casoVisible(bodega.aporte), [null, 'comercio', 'arequipa', null]);
  });

  test('si a la autora le falta una parte, el escalón siguiente que no la pide; sin rubro, nada', async () => {
    const rosa = await persona('Rosa');
    const soloRubro = await publicadoSinFirma(rosa, { caso: { rubro: 'bodega' } });
    const soloRegion = await publicadoSinFirma(rosa, { caso: { region: 'arequipa' } });
    const sinCaso = await publicadoSinFirma(rosa);
    assert.deepEqual(await casoVisible(soloRubro.aporte), [null, 'comercio', null, null]);
    assert.equal(await casoVisible(soloRegion.aporte), null);
    assert.equal(await casoVisible(sinCaso.aporte), null);
    // Y lo firmado no tiene caso.
    assert.deepEqual(await casoDe([await publicar(rosa)]), []);
  });

  test('si al salir no alcanzaba, no se muestra nunca; si alcanzaba, se esconde cuando ya no alcanza', async () => {
    const rosa = await persona('Rosa');
    // Comercio en Cusco no tiene a nadie: no se muestra.
    const cusco = await publicadoSinFirma(rosa, { caso: { rubro: 'ropa', region: 'cusco' } });
    const lima = await publicadoSinFirma(rosa, { caso: { rubro: 'botica', region: 'lima' } });
    assert.equal(await casoVisible(cusco.aporte), null);
    assert.deepEqual(await casoVisible(lima.aporte), [null, 'comercio', 'lima', null]);
    // Diez perfiles pasan a Cusco y salen de Lima: lo de Cusco sigue sin mostrarse
    // (si no, quien cree perfiles falsos vería cuál es), y lo de Lima se esconde.
    await migrar(`update comunidad.perfil_reservado set region_codigo = 'cusco' where cuenta_id = any($1::uuid[])`, [vecinas.slice(12, 22).map((v) => v.cuenta)]);
    await migrar('select comunidad.reconstruir_conteo()');
    try {
      assert.equal(await casoVisible(cusco.aporte), null);
      assert.equal(await casoVisible(lima.aporte), null);
    } finally {
      await migrar(`update comunidad.perfil_reservado set region_codigo = 'lima' where cuenta_id = any($1::uuid[])`, [vecinas.slice(12, 22).map((v) => v.cuenta)]);
      await migrar('select comunidad.reconstruir_conteo()');
    }
  });

  test('lo retirado ya no muestra su caso', async () => {
    const rosa = await persona('Rosa');
    const sf = await publicadoSinFirma(rosa, { caso: { rubro: 'bodega', region: 'arequipa' } });
    assert.deepEqual(await casoVisible(sf.aporte), [null, 'comercio', 'arequipa', null]);
    await retirarSinFirma(sf.llave, sf.aporte);
    // Hasta su tanda, nada cambia a la vista: ni el caso.
    assert.deepEqual(await casoVisible(sf.aporte), [null, 'comercio', 'arequipa', null]);
    await llegaElRetiro(sf.id);
    await sacarTodo();
    assert.equal(await casoVisible(sf.aporte), null);
  });

  test('el caso se puede vaciar entero, si lo pide la ley, pero nunca afinar; ni el catálogo lo afina', async () => {
    const rosa = await persona('Rosa');
    const sf = await publicadoSinFirma(rosa, { caso: { rubro: 'bodega', region: 'arequipa' } });
    const intentar = (sql, parametros) => codigo(() => migrar(sql, parametros));
    assert.equal(await intentar(`update comunidad.sin_firma set caso_rubro_codigo = 'ropa' where id = $1`, [sf.id]), CASO_NO_CAMBIA);
    assert.equal(await intentar(`update comunidad.sin_firma set caso_rubro_codigo = null, caso_region_codigo = null, caso_escalon_codigo = null where id = $1`, [sf.id]), null);
    assert.equal(await casoVisible(sf.aporte), null);
    assert.equal(await intentar(`update comunidad.escalon set incluye_rubro = true, incluye_rubro_amplio = false where pais_codigo = 'PE' and incluye_rubro_amplio`), CATALOGO_NO_CAMBIA);
    assert.equal(await intentar(`update comunidad.rubro set rubro_amplio_codigo = 'servicios' where codigo = 'bodega'`), CATALOGO_NO_CAMBIA);
    // Archivar sí: se archiva y se crea otro.
    await enUnaTransaccionQueSeDeshace(async () => {
      await db.exec('reset role');
      await db.query(`update comunidad.escalon set archivado_en = now(), estado = 'inactivo' where pais_codigo = 'PE' and incluye_rubro_amplio`);
    });
  });

  test('pide como mucho el tope de publicaciones', async () => {
    assert.equal(await codigo(() => casoDe(Array.from({ length: 101 }, () => uuid7()))), DEMASIADOS_PEDIDOS);
  });
});

// ---------------------------------------------------------------------------
// Decisión g: lo que pasa con un perfil no deja rastro en lo que lee la
// aplicación. Cada puerta corre en su transacción, como la llama el servicio, y
// se mira cada fila que la aplicación puede leer: quién la escribió (xmin), quién
// la trabó (xmax) y dónde está (ctid). Antes, la fila del perfil y las de sus
// conteos cambiaban juntas, y la aplicación unía cada perfil con su descripción.
describe('lo que ve la aplicación de un perfil (decisión g)', () => {
  const perfilPropio = async (cuenta) => (await db.query('select * from comunidad.perfil_de_la_cuenta($1, $2, $3, $4)',
    [cuenta, ...firmar('comunidad_perfil_de_la_cuenta', [u(cuenta)])])).rows[0];
  const cambiarPerfil = async (p, cambios) => {
    const actual = await perfilPropio(p.cuenta);
    const d = { nombre: actual.nombre_visible, rol: actual.rol_codigo, rubro: actual.rubro_codigo, region: actual.region_codigo,
      tamano: actual.tamano_codigo, pais: actual.pais_codigo, ...cambios };
    const v = Buffer.alloc(4);
    v.writeInt32BE(actual.version);
    await db.query('select comunidad.cambiar_perfil($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)',
      [p.perfil, p.cuenta, actual.version, d.nombre, d.rol, d.rubro, d.region, d.tamano, d.pais,
        ...firmar('comunidad_cambiar_perfil', [u(p.perfil), u(p.cuenta), v, t(d.nombre), t(d.rol), t(d.rubro), t(d.region), t(d.tamano), t(d.pais)])]);
  };
  const archivarPerfil = (p) => db.query('select comunidad.archivar_perfil($1, $2, $3, $4, $5)',
    [p.perfil, p.cuenta, ...firmar('comunidad_archivar_perfil', [u(p.perfil), u(p.cuenta)])]);

  test('crear un perfil toca solo su fila común; cambiarlo, dejar la comunidad u olvidarlo no toca ninguna fila que la aplicación lee, tampoco lo que publicó', async () => {
    const cuenta = await registrarCuenta('Lucia');
    const id = uuid7();
    assert.deepEqual(await tablasQueToca(() => crearPerfil(cuenta, 'Lucia', { id })), ['comunidad.perfil']);
    const lucia = { cuenta, perfil: id };
    // Lo que publicó y lo que respondió llevan su perfil: tampoco se tocan.
    const suya = await publicar(lucia, { texto: '¿Cómo llevo la caja chica de mi bodega?' });
    await responder(lucia, await publicar(vecinas[0], { texto: '¿Cada cuánto cuentan el inventario?' }), { texto: 'Yo lo cuento cada quincena.' });
    await responder(vecinas[1], suya, { texto: 'Con un sobre por semana.' });
    assert.equal((await perfilPropio(cuenta)).version, 1);
    for (const [nombre, accion] of [
      ['cambiar el nombre', () => cambiarPerfil(lucia, { nombre: 'Lucía' })],
      ['cambiar el negocio', () => cambiarPerfil(lucia, { rubro: 'minimarket', tamano: '6-15' })],
      ['dejar la comunidad', () => archivarPerfil(lucia)],
      ['olvidar', () => olvidar(lucia.perfil, lucia.cuenta)],
    ]) {
      assert.deepEqual(await tablasQueToca(accion), [], nombre);
    }
    // Lo propio, por su puerta: después de dejar la comunidad, ya no hay perfil vivo.
    assert.equal(await perfilPropio(cuenta), undefined);
  });
});

describe('olvidar a la cuenta entera (Ley 29733)', () => {
  test('olvida todos sus perfiles, suelta el número de sus marcas y bloquea lo sin firma, sin que nada falle', async () => {
    const [rosa, eva] = [await persona('Rosa'), await persona('Eva')];
    const raiz = await publicar(rosa);
    await marcar(eva, raiz);
    const espera = await publicarSinFirma(eva);
    const salio = await publicadoSinFirma(eva, { texto: 'Otra pregunta sin firma que ya salió.' });
    const [{ marcador_id: antes }] = await leer('select marcador_id from comunidad.participante where cuenta_id = $1', [eva.cuenta]);

    await olvidar(eva.perfil, eva.cuenta);
    await olvidar(eva.perfil, eva.cuenta);

    const [participante] = await leer('select * from comunidad.participante where cuenta_id = $1', [eva.cuenta]);
    assert.equal(participante.numero_de_olvidos, 1);
    assert.ok(participante.fecha_del_ultimo_olvido);
    assert.notEqual(participante.marcador_id, antes);
    assert.equal(await personasDe(raiz), 1);
    // Lo que esperaba no sale, y su texto se vacía en la tanda.
    await llegaLaTanda(espera.id);
    await sacarTodo();
    const r = await reservada(espera.id);
    assert.deepEqual([r.texto, r.anulado_en !== null], [null, true]);
    // Nadie usa el lazo: ni ella con su llave para ver lo suyo...
    assert.deepEqual(await misSinFirma(eva, [espera.llave, salio.llave]), []);
    // ...pero retirar su texto sigue siendo su derecho, con la dirección de la página.
    await retirarSinFirma(salio.llave, salio.aporte);
    await llegaElRetiro(salio.id);
    await sacarTodo();
    assert.ok((await aporte(salio.aporte)).retirado_en);
  });

  test('olvida también los perfiles que había archivado, aunque se nombre uno ya olvidado', async () => {
    const marta = await persona('Marta');
    await db.query('select comunidad.archivar_perfil($1, $2, $3, $4, $5)', [marta.perfil, marta.cuenta, ...firmar('comunidad_archivar_perfil', [u(marta.perfil), u(marta.cuenta)])]);
    const nuevo = await crearPerfil(marta.cuenta, 'Marta');
    await olvidar(nuevo, marta.cuenta);
    const filas = (await migrar('select olvidado_en, nombre_visible from comunidad.perfil_reservado where id = any($1::uuid[])', [[marta.perfil, nuevo]])).rows;
    assert.ok(filas.every((f) => f.olvidado_en && f.nombre_visible === null));

    // Con el id de un perfil ya olvidado, olvida el perfil vivo de la cuenta firmada.
    const vuelve = await persona('Vuelve');
    await olvidar(vuelve.perfil, vuelve.cuenta);
    await migrar(`update comunidad.participante set fecha_del_ultimo_olvido = fecha_del_ultimo_olvido - 31 where cuenta_id = $1`, [vuelve.cuenta]);
    const otroPerfil = await crearPerfil(vuelve.cuenta, 'Vuelve');
    await olvidar(vuelve.perfil, vuelve.cuenta);
    assert.ok((await migrar('select olvidado_en from comunidad.perfil_reservado where id = $1', [otroPerfil])).rows[0].olvidado_en);
  });

  test('se niega solo a quien nombra el perfil vivo de otra cuenta', async () => {
    const [rosa, luz] = [await persona('Rosa'), await persona('Luz')];
    assert.equal(await codigo(() => olvidar(rosa.perfil, luz.cuenta)), PERFIL_AJENO);
    assert.equal(await codigo(() => olvidar(uuid7(), luz.cuenta)), PERFIL_AJENO);
  });

  test('quien vuelve espera los días del ajuste, y después lo nuevo sale sin unirse con lo viejo', async () => {
    const p = await persona('Vuelve');
    await olvidar(p.perfil, p.cuenta);
    assert.equal(await codigo(() => crearPerfil(p.cuenta, 'Vuelve')), OLVIDO_RECIENTE);
    await migrar(`update comunidad.participante set fecha_del_ultimo_olvido = fecha_del_ultimo_olvido - 31 where cuenta_id = $1`, [p.cuenta]);
    await crearPerfil(p.cuenta, 'Vuelve');
    const nueva = await publicarSinFirma(p);
    await llegaLaTanda(nueva.id);
    assert.equal(await sacarTodo(), 1);
    assert.equal((await miSinFirma(p, nueva.llave)).estado_codigo, 'salio');
  });

  test('la espera para volver es la del país que más pide, no la del perfil nuevo', () => enUnaTransaccionQueSeDeshace(async () => {
    await db.exec('reset role');
    await db.query(`insert into nucleo.pais (codigo, nombre) values ('CO', 'Colombia')`);
    await db.query(`insert into comunidad.ajuste (pais_codigo, clave, vigente_desde_en, valor) values ('CO', 'dias_para_volver_despues_de_olvidar', now() - interval '1 day', 0)`);
    const { rows: [{ dias }] } = await db.query('select comunidad.espera_para_volver() as dias');
    assert.equal(dias, 30);
    await comoLaAplicacion();
    const p = await persona('Vuelve');
    await olvidar(p.perfil, p.cuenta);
    assert.equal(await codigoDentro(() => crearPerfil(p.cuenta, 'Vuelve', { pais: 'CO', region: null })), OLVIDO_RECIENTE);
  }));

  test('quien preguntó es la cuenta: si dejó la comunidad y volvió, sigue eligiendo; si pidió que la olviden, ya no', async () => {
    const [rosa, luz] = [await persona('Rosa'), await persona('Luz')];
    const raiz = await publicar(rosa);
    const r1 = await responder(luz, raiz);
    await db.query('select comunidad.archivar_perfil($1, $2, $3, $4, $5)', [rosa.perfil, rosa.cuenta, ...firmar('comunidad_archivar_perfil', [u(rosa.perfil), u(rosa.cuenta)])]);
    await crearPerfil(rosa.cuenta, 'Rosa');
    await elegir(rosa, raiz, r1);
    assert.equal(await elegidaDe(raiz), r1);
    await olvidar(rosa.perfil, rosa.cuenta);
    await migrar(`update comunidad.participante set fecha_del_ultimo_olvido = fecha_del_ultimo_olvido - 30 where cuenta_id = $1`, [rosa.cuenta]);
    await crearPerfil(rosa.cuenta, 'Rosa');
    assert.equal(await codigo(() => elegir(rosa, raiz, null)), NO_ES_QUIEN_PREGUNTO);
  });

  test('olvidar no toca lo reservado: nadie puede contar cuánto tenía', async () => {
    const p = await persona('Rosa');
    const ids = [];
    for (let i = 0; i < 3; i += 1) ids.push((await publicarSinFirma(p)).id);
    await olvidar(p.perfil, p.cuenta);
    const tocadas = await leer('select count(*)::int as n from comunidad.sin_firma where id = any($1::uuid[]) and version > 1', [ids]);
    assert.equal(tocadas[0].n, 0);
  });
});

// ---------------------------------------------------------------------------
describe('las proyecciones se pueden rehacer', () => {
  test('reconstruir da lo mismo que las puertas, y pone las filas de las listas que falten', async () => {
    const [rosa, luz, ana, eva, sol, mar] = [await persona('Rosa'), await persona('Luz'), await persona('Ana'), await persona('Eva'), await persona('Sol'), await persona('Mar')];
    const raiz = await publicar(rosa, { segundo: 'bodega' });
    const r1 = await responder(luz, raiz);
    const r2 = await responder(mar, raiz);
    await responder(rosa, raiz);
    await marcar(luz, raiz);
    await marcar(ana, r1);
    await marcar(ana, r2);
    await marcar(eva, r1);
    await marcar(eva, r1, false);
    await retirar(mar, r2);
    await publicadoSinFirma(sol);
    // Todo lo que pusieron las puertas, de esta prueba y de las demás. Lo que otras
    // pruebas escribieron a mano en la tabla no tiene listas: rehacer se las pone.
    const hilos = (await leer('select id from comunidad.hilo')).map((h) => h.id);
    const foto = async () => ({
      hilos: await leer('select id, respuestas, personas, puntaje, esta_en_circulacion, ultima_respuesta_en from comunidad.hilo where id = any($1::uuid[]) order by id', [hilos]),
      conteos: await leer('select id, personas from comunidad.conteo_de_aporte order by id'),
      marcas: await leer('select marcador_id, raiz_id, marcas from comunidad.marca_en_hilo order by 1, 2'),
    });
    const antes = await foto();
    await migrar(`update comunidad.hilo set personas = 99, respuestas = 99, puntaje = 0`);
    await migrar(`update comunidad.conteo_de_aporte set personas = 99`);
    await migrar(`update comunidad.marca_en_hilo set marcas = 99`);
    await migrar(`delete from comunidad.hilo where raiz_id = $1 and not es_principal`, [raiz]);
    await migrar('select comunidad.reconstruir_hilos()');
    assert.deepEqual(await foto(), antes);
  });
});

// ---------------------------------------------------------------------------
describe('la búsqueda en español', () => {
  const buscar = async (texto) => (await db.query(
    `select a.texto from comunidad.aporte a
     join comunidad.hilo h on h.raiz_id = a.id and h.es_principal
     where a.busqueda @@ comunidad.para_buscar(comunidad.busqueda_de('PE'), $1) and h.esta_en_circulacion
     order by ts_rank(a.busqueda, comunidad.para_buscar(comunidad.busqueda_de('PE'), $1)) desc, a.id
     limit 20`, [texto])).rows.map((r) => r.texto);

  test('sin tildes, por la raíz y con la eñe, solo en publicaciones en circulación', async () => {
    const [rosa, luz] = [await persona('Rosa'), await persona('Luz')];
    const credito = await publicar(rosa, { texto: '¿Dónde saco un Crédito para mi bodega en Tacna sin tanto papeleo?' });
    await publicar(rosa, { texto: 'Las ventas del último año bajaron en mi panadería y no sé por qué.' });
    await responder(luz, credito, { texto: 'El crédito de la caja municipal de Tacna me sirvió mucho.' });
    assert.deepEqual(await buscar('credito tacna'), ['¿Dónde saco un Crédito para mi bodega en Tacna sin tanto papeleo?']);
    assert.deepEqual(await buscar('venta panaderia'), ['Las ventas del último año bajaron en mi panadería y no sé por qué.']);
    assert.deepEqual(await buscar('año panaderia'), ['Las ventas del último año bajaron en mi panadería y no sé por qué.']);
    assert.deepEqual(await buscar('ano panaderia'), []);
    await retirar(rosa, credito);
    assert.deepEqual(await buscar('credito tacna'), []);
    // Retirado, ya no está ni en lo que busca la base.
    assert.equal((await aporte(credito)).busqueda, null);
  });
});

// ---------------------------------------------------------------------------
describe('los números con que nace', () => {
  test('los ajustes de la etapa 2, y la búsqueda del Perú en español', async () => {
    const ajustes = Object.fromEntries((await leer(
      `select clave, valor from comunidad.ajuste where pais_codigo = 'PE' and vigente_desde_en = '2026-11-28 00:00:00-05'`)).map((a) => [a.clave, a.valor]));
    assert.deepEqual(ajustes, {
      sin_firma_espera_minutos: 30, sin_firma_tramo_minutos: 120, sin_firma_tanda_minutos: 30, sin_firma_orden_del_caso: 3,
      dias_por_decena_de_puntaje: 3, largo_maximo_pregunta: 1000, largo_maximo_corto: 500, largo_maximo_respuesta: 3000,
      largo_minimo: 10, dias_para_volver_despues_de_olvidar: 30,
    });
    const [{ configuracion }] = await leer(`select configuracion::text from comunidad.busqueda_por_pais where pais_codigo = 'PE'`);
    assert.equal(configuracion, 'spanish');
  });

  test('las migraciones abren el Perú solo para leer, y ningún otro país', async () => {
    // Abrir para escribir es otra fila, en otra migración que aprueba un administrador (etapa 4).
    assert.deepEqual(aperturasDeLaMigracion.filas, [{ pais_codigo: 'PE', permite_leer: true, permite_escribir: false }]);
    assert.deepEqual(aperturasDeLaMigracion.peru, { leer: true, escribir: false });
    const [{ leer: lee, escribir }] = await leer(`select comunidad.permite_leer('XX') as leer, comunidad.permite_escribir('XX') as escribir`);
    assert.deepEqual([lee, escribir], [false, false]);
  });
});
