// La comunidad, etapa 2 (arquitectura/propuestas/comunidad-etapa-2.md): publicar,
// responder, «Me sirvió», la respuesta elegida, lo sin firma y su tanda, y el
// olvido de la cuenta entera. Las puertas se usan y se atacan como lo haría la
// aplicación, con su rol de entrada y la firma del servicio. Cada prueba
// deshace lo suyo; las cuentas y sus perfiles se crean una vez.
//
// Lo que esta base en memoria no ve: PGlite tiene una sola conexión. Lo que
// depende de dos escrituras a la vez (dos marcas, dos tandas, retirar mientras
// alguien responde, olvidar mientras alguien marca) se prueba en un Postgres de
// verdad con dos conexiones: base-de-datos/ensayo/dos-conexiones.ensayo.mjs.

import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { after, before, describe, test } from 'node:test';

import { crearBase } from '../verificador/base.mjs';
import { actuarComo, codigoDeError, comoQuienMigra, enTransaccion, firmar, instalarLlaveDePrueba, ROL_DE_ENTRADA, uuid7 } from './apoyo.mjs';

const PERMISO_DENEGADO = '42501';
const VIOLA_CHEQUEO = '23514';
const VIOLA_CLAVE_FORANEA = '23503';
const LIBRO_SOLO_SE_ANEXA = 'CV002';
const YA_HAY_NEGOCIO_ABIERTO = 'CV014';
const FIRMA_INVALIDA = 'CV104';
const CUENTA_INACTIVA = 'CV301';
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

// Cómo se firma cada campo: un UUID son sus 16 bytes; un texto, su UTF-8, y
// vacío si no viene; los bytes, tal cual.
const u = (valor) => Buffer.from(valor.replaceAll('-', ''), 'hex');
const t = (texto) => (texto == null ? Buffer.alloc(0) : Buffer.from(texto, 'utf8'));
const huellaDe = (llave) => createHash('sha256').update(llave).digest();

let db;
const falla = (accion) => codigoDeError(db, accion);
const entrar = () => db.exec(`set local role ${ROL_DE_ENTRADA}`);
// Como la aplicación, dentro de una transacción que se deshace.
const como = (accion) => enTransaccion(db, async () => { await entrar(); return accion(); });
// Lo que hace quien migra (abrir o cerrar un país, mover el reloj de una tanda).
const migrar = (sql, parametros = []) => comoQuienMigra(db, () => db.query(sql, parametros));
const leerComoQuienMigra = async (sql, parametros = []) => (await migrar(sql, parametros)).rows;

// ---------------------------------------------------------------------------
// Las personas: cuentas registradas por la puerta de identidad, con su perfil
// ---------------------------------------------------------------------------
const cuentas = [];
async function registrarCuenta(nombre) {
  const c = { id: uuid7(), proveedor: uuid7(), correo: `${nombre}.${uuid7()}@ejemplo.test`, nombre };
  await db.query('select identidad.registrar_cuenta($1, $2, $3, $4, $5, $6, $7)',
    [c.id, c.proveedor, c.correo, c.nombre, ...firmar('identidad_registrar_cuenta', [u(c.id), u(c.proveedor), t(c.correo), t(c.nombre)])]);
  return c.id;
}

async function crearPerfil(cuenta, nombre, { rol = 'duena', rubro = 'bodega', region = 'arequipa', tamano = '2-5', pais = 'PE' } = {}) {
  const id = uuid7();
  await db.query('select comunidad.crear_perfil($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)',
    [id, cuenta, nombre, rol, rubro, region, tamano, pais,
      ...firmar('comunidad_crear_perfil', [u(id), u(cuenta), t(nombre), t(rol), t(rubro), t(region), t(tamano), t(pais)])]);
  return id;
}

const perfiles = {};
const ROSA = () => cuentas[0];
const LUZ = () => cuentas[1];
const ANA = () => cuentas[2];
const SIN_PERFIL_TODAVIA = () => cuentas[3];

// ---------------------------------------------------------------------------
// Las puertas, como las llama el servicio
// ---------------------------------------------------------------------------
const PREGUNTA = '¿Cómo cuadro la caja cuando un cliente me paga con Yape?';
const RESPUESTA = 'Yo anoto cada pago de Yape en el cuaderno y lo cruzo al cerrar.';

async function publicar(cuenta, { id = uuid7(), tipo = 'pregunta', espacio = 'caja', segundo = null, texto = PREGUNTA, firma } = {}) {
  const f = firma ?? firmar('comunidad_publicar', [u(id), u(cuenta), t(tipo), t(espacio), t(segundo), t(texto)]);
  await db.query('select comunidad.publicar($1, $2, $3, $4, $5, $6, $7, $8, $9)', [id, cuenta, tipo, espacio, segundo, texto, ...f]);
  return id;
}

async function responder(cuenta, padre, { id = uuid7(), texto = RESPUESTA } = {}) {
  await db.query('select comunidad.responder($1, $2, $3, $4, $5, $6, $7)',
    [id, cuenta, padre, texto, ...firmar('comunidad_responder', [u(id), u(cuenta), u(padre), t(texto)])]);
  return id;
}

async function marcar(cuenta, aporte, marcada = true) {
  const { rows: [r] } = await db.query('select comunidad.marcar($1, $2, $3, $4, $5, $6) as marcada',
    [cuenta, aporte, marcada, ...firmar('comunidad_marcar', [u(cuenta), u(aporte), t(marcada ? 'si' : 'no')])]);
  return r.marcada;
}

const elegir = (cuenta, pregunta, respuesta) => db.query('select comunidad.elegir($1, $2, $3, $4, $5, $6)',
  [cuenta, pregunta, respuesta, ...firmar('comunidad_elegir', [u(cuenta), u(pregunta), respuesta ? u(respuesta) : Buffer.alloc(0)])]);

const retirar = (cuenta, aporte) => db.query('select comunidad.retirar($1, $2, $3, $4, $5)',
  [cuenta, aporte, ...firmar('comunidad_retirar', [u(cuenta), u(aporte)])]);

const PREGUNTA_SIN_FIRMA = 'Me llegó una multa de SUNAT y no sé si la puedo fraccionar.';

async function publicarSinFirma(cuenta, { id = uuid7(), llave = randomBytes(32), tipo = 'pregunta', espacio = 'sunat', caso = {}, texto = PREGUNTA_SIN_FIRMA, huella } = {}) {
  const h = huella ?? huellaDe(llave);
  await db.query('select comunidad.publicar_sin_firma($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)',
    [id, cuenta, tipo, espacio, h, caso.rubro ?? null, caso.region ?? null, caso.tamano ?? null, texto,
      ...firmar('comunidad_publicar_sin_firma', [u(id), u(cuenta), t(tipo), t(espacio), h, t(caso.rubro), t(caso.region), t(caso.tamano), t(texto)])]);
  return { id, llave };
}

async function responderComoQuienPregunto(cuenta, llave, padre, { id = uuid7(), texto = 'Gracias, ya lo pedí en el banco y me dieron el formulario.' } = {}) {
  await db.query('select comunidad.responder_como_quien_pregunto($1, $2, $3, $4, $5, $6, $7, $8)',
    [id, cuenta, llave, padre, texto, ...firmar('comunidad_responder_quien_pregunto', [u(id), u(cuenta), llave, u(padre), t(texto)])]);
  return id;
}

const elegirSinFirma = (cuenta, llave, respuesta) => db.query('select comunidad.elegir_sin_firma($1, $2, $3, $4, $5, $6)',
  [cuenta, llave, respuesta, ...firmar('comunidad_elegir_sin_firma', [u(cuenta), llave, respuesta ? u(respuesta) : Buffer.alloc(0)])]);

const retirarSinFirma = (llave, sinFirma) => db.query('select comunidad.retirar_sin_firma($1, $2, $3, $4, $5)',
  [llave, sinFirma, ...firmar('comunidad_retirar_sin_firma', [llave, u(sinFirma)])]);

// Las llaves van como bytea una por una, para que la base arme el arreglo.
async function misSinFirma(cuenta, llaves) {
  const marcas = llaves.map((_, i) => `$${i + 5}::bytea`);
  const [vence, numero, firma] = firmar('comunidad_mis_sin_firma', [u(cuenta), ...llaves]);
  const { rows } = await db.query(
    `select * from comunidad.mis_sin_firma($1, array[${marcas.join(', ')}]::bytea[], $2, $3, $4)`,
    [cuenta, vence, numero, firma, ...llaves]);
  return rows;
}

async function sacarLaTanda() {
  const { rows: [r] } = await db.query('select comunidad.sacar_la_tanda($1, $2, $3) as salieron', firmar('comunidad_sacar_la_tanda', []));
  return r.salieron;
}

async function casoDe(aportes) {
  const { rows } = await db.query('select * from comunidad.caso_de($1::uuid[], $2, $3, $4)',
    [aportes, ...firmar('comunidad_caso_de', aportes.map(u))]);
  return rows;
}

const olvidar = (perfil, cuenta) => db.query('select comunidad.olvidar_perfil($1, $2, $3, $4, $5)',
  [perfil, cuenta, ...firmar('comunidad_olvidar_perfil', [u(perfil), u(cuenta)])]);

// La tanda llega: quien migra pone en el pasado la hora de lo que espera.
const llegaLaTanda = () => migrar(`update comunidad.sin_firma set tanda_en = date_trunc('minute', now()) - interval '30 minutes'
                                   where publicado_en is null and anulado_en is null`);

// Algo que se guarda en su propia transacción, como la aplicación, para que la
// prueba que sigue mida solo lo suyo. Se usa poco: lo guardado queda para las
// pruebas siguientes.
async function guardado(accion) {
  await db.exec(`set role ${ROL_DE_ENTRADA}`);
  try {
    return await accion();
  } finally {
    await db.exec('reset role');
  }
}

// Lo que se lee, como lo lee la aplicación.
const aporte = async (id) => (await db.query('select * from comunidad.aporte where id = $1', [id])).rows[0];
const filasDelHilo = async (raiz) => (await db.query(
  'select espacio_codigo, es_principal, respuestas, personas, puntaje, esta_en_circulacion, esta_sin_responder from comunidad.hilo where raiz_id = $1 order by es_principal desc',
  [raiz])).rows;
const principal = async (raiz) => (await filasDelHilo(raiz))[0];
const personasDe = async (id) => (await db.query('select personas from comunidad.conteo_de_aporte where id = $1', [id])).rows[0]?.personas ?? 0;
const elegidaDe = async (pregunta) => (await db.query('select respuesta_id from comunidad.respuesta_elegida where id = $1', [pregunta])).rows[0]?.respuesta_id ?? null;

// Las tablas que la aplicación puede leer y que quedaron anotadas con esta
// transacción: Postgres anota en cada fila quién la escribió (xmin) y quién la
// trabó por última vez (xmax). Se busca como quien migra, sin filtros.
async function tablasAnotadasConEstaTransaccion() {
  return comoQuienMigra(db, async () => {
    const { rows: [{ xid }] } = await db.query('select (txid_current() % 4294967296)::text as xid');
    const { rows: tablas } = await db.query(`select esquema, tabla from nucleo.tabla_registrada where clase <> 'control' order by 1, 2`);
    const anotadas = [];
    for (const { esquema, tabla } of tablas) {
      const { rows: [r] } = await db.query(`select count(*)::int as n from ${esquema}.${tabla} where xmin::text = $1 or xmax::text = $1`, [xid]);
      if (r.n > 0) anotadas.push(`${esquema}.${tabla}`);
    }
    return anotadas;
  });
}

before(async () => {
  db = await crearBase();
  await instalarLlaveDePrueba(db);
  // La comunidad del Perú, abierta para leer y escribir mientras corren las pruebas.
  await db.query(`insert into comunidad.apertura (pais_codigo, vigente_desde_en, permite_leer, permite_escribir) values ('PE', now() - interval '1 day', true, true)`);
  await db.exec(`set role ${ROL_DE_ENTRADA}`);
  for (let i = 0; i < 16; i += 1) cuentas.push(await registrarCuenta(`persona${i}`));
  perfiles.rosa = await crearPerfil(cuentas[0], 'Rosa');
  perfiles.luz = await crearPerfil(cuentas[1], 'Luz', { rubro: 'comida', region: 'lima', tamano: '1' });
  perfiles.ana = await crearPerfil(cuentas[2], 'Ana', { rubro: 'ropa', region: 'cusco' });
  for (let i = 4; i < 16; i += 1) await crearPerfil(cuentas[i], `Persona`, { rubro: 'bodega', region: 'arequipa', tamano: '2-5' });
  await db.exec('reset role');
});
after(async () => { await db.close(); });

// ---------------------------------------------------------------------------
describe('lo que la base hace imposible', () => {
  // Un hilo armado a mano por quien migra, para atacar las reglas de la tabla.
  async function hiloAMano() {
    const raiz = uuid7();
    const respuesta = uuid7();
    await migrar(`insert into comunidad.aporte (id, tipo_codigo, nivel, raiz_id, pais_codigo, espacio_codigo, espacio_tipo_codigo,
                    autoria_codigo, perfil_id, texto, origen_codigo, publicado_en)
                  values ($1, 'pregunta', 0, $1, 'PE', 'caja', 'tema', 'perfil', $2, 'Una pregunta de prueba', 'comunidad', now())`, [raiz, perfiles.rosa]);
    await migrar(`insert into comunidad.aporte (id, tipo_codigo, nivel, raiz_id, padre_id, nivel_del_padre, pais_codigo,
                    autoria_codigo, perfil_id, texto, origen_codigo, publicado_en)
                  values ($1, 'respuesta', 1, $2, $2, 0, 'PE', 'perfil', $3, 'Una respuesta de prueba', 'comunidad', now())`, [respuesta, raiz, perfiles.luz]);
    return { raiz, respuesta };
  }
  const intentar = (sql, parametros) => comoQuienMigra(db, () => falla(() => db.query(sql, parametros)));
  const insertarAporte = (columnas, valores) => `insert into comunidad.aporte (${columnas}) values (${valores})`;

  test('una respuesta cuelga de un padre de su mismo hilo, un nivel arriba, y nunca pasa del segundo nivel', () => enTransaccion(db, async () => {
    const a = await hiloAMano();
    const b = await hiloAMano();
    const columnas = 'id, tipo_codigo, nivel, raiz_id, padre_id, nivel_del_padre, pais_codigo, autoria_codigo, perfil_id, texto, origen_codigo, publicado_en';
    // El padre es de otro hilo.
    assert.equal(await intentar(insertarAporte(columnas, `$1, 'respuesta', 2, $2, $3, 1, 'PE', 'perfil', $4, 'Respuesta cruzada', 'comunidad', now()`),
      [uuid7(), a.raiz, b.respuesta, perfiles.ana]), VIOLA_CLAVE_FORANEA);
    // El nivel del padre no es uno menos.
    assert.equal(await intentar(insertarAporte(columnas, `$1, 'respuesta', 2, $2, $2, 1, 'PE', 'perfil', $3, 'Nivel equivocado', 'comunidad', now()`),
      [uuid7(), a.raiz, perfiles.ana]), VIOLA_CLAVE_FORANEA);
    // Un tercer nivel.
    assert.equal(await intentar(insertarAporte(columnas, `$1, 'respuesta', 3, $2, $3, 2, 'PE', 'perfil', $4, 'Demasiado hondo', 'comunidad', now()`),
      [uuid7(), a.raiz, a.respuesta, perfiles.ana]), VIOLA_CHEQUEO);
  }));

  test('el espacio va solo en la publicación, y lo sin firma solo en un tema y sin segundo espacio', () => enTransaccion(db, async () => {
    const a = await hiloAMano();
    const columnas = 'id, tipo_codigo, nivel, raiz_id, padre_id, nivel_del_padre, pais_codigo, espacio_codigo, espacio_tipo_codigo, autoria_codigo, perfil_id, texto, origen_codigo, publicado_en';
    assert.equal(await intentar(insertarAporte(columnas, `$1, 'respuesta', 1, $2, $2, 0, 'PE', 'caja', 'tema', 'perfil', $3, 'Con espacio', 'comunidad', now()`),
      [uuid7(), a.raiz, perfiles.ana]), VIOLA_CHEQUEO);
    const sinFirma = (espacio, tipo, segundo = null, tipoSegundo = null) => intentar(
      `insert into comunidad.aporte (id, tipo_codigo, nivel, raiz_id, pais_codigo, espacio_codigo, espacio_tipo_codigo,
         segundo_espacio_codigo, segundo_espacio_tipo_codigo, autoria_codigo, texto, origen_codigo, publicado_en)
       values ($1, 'pregunta', 0, $1, 'PE', $2, $3, $4, $5, 'sin_firma', 'Una pregunta sin firma', 'comunidad', now())`,
      [uuid7(), espacio, tipo, segundo, tipoSegundo]);
    assert.equal(await sinFirma('arequipa', 'region'), VIOLA_CHEQUEO);
    assert.equal(await sinFirma('bodega', 'rubro'), VIOLA_CHEQUEO);
    assert.equal(await sinFirma('sunat', 'tema', 'bodega', 'rubro'), VIOLA_CHEQUEO);
    // El tipo que se copia tiene que ser el del espacio.
    assert.equal(await sinFirma('arequipa', 'tema'), VIOLA_CLAVE_FORANEA);
    assert.equal(await sinFirma('sunat', 'tema'), null);
  }));

  test('«Quien preguntó» solo responde, y la respuesta elegida es del primer nivel de esa misma pregunta', () => enTransaccion(db, async () => {
    const a = await hiloAMano();
    const b = await hiloAMano();
    assert.equal(await intentar(`insert into comunidad.aporte (id, tipo_codigo, nivel, raiz_id, pais_codigo, espacio_codigo, espacio_tipo_codigo,
        autoria_codigo, texto, origen_codigo, publicado_en)
      values ($1, 'pregunta', 0, $1, 'PE', 'caja', 'tema', 'quien_pregunto', 'No puede publicar', 'comunidad', now())`, [uuid7()]), VIOLA_CHEQUEO);
    const elegirAMano = (pregunta, respuesta, nivel = 1) => intentar(
      `insert into comunidad.respuesta_elegida (id, tipo_codigo, respuesta_id, nivel_de_la_respuesta, elegida_en) values ($1, 'pregunta', $2, $3, now())`,
      [pregunta, respuesta, nivel]);
    assert.equal(await elegirAMano(a.raiz, b.respuesta), VIOLA_CLAVE_FORANEA);
    assert.equal(await elegirAMano(a.raiz, a.raiz, 0), VIOLA_CHEQUEO);
    assert.equal(await elegirAMano(a.respuesta, a.respuesta), VIOLA_CLAVE_FORANEA);
    assert.equal(await elegirAMano(a.raiz, a.respuesta), null);
  }));

  test('lo reservado: espera, sale o no sale, y su texto vive ahí solo mientras espera', () => enTransaccion(db, async () => {
    const id = uuid7();
    await migrar(`insert into comunidad.sin_firma (id, cuenta_id, olvidos_de_la_cuenta, huella_de_la_llave, tipo_codigo, pais_codigo, espacio_codigo, texto, tanda_en)
                  values ($1, $2, 0, $3, 'pregunta', 'PE', 'sunat', 'Algo que espera', now())`, [id, ROSA(), huellaDe(randomBytes(32))]);
    assert.equal(await intentar(`update comunidad.sin_firma set anulado_en = now() where id = $1`, [id]), VIOLA_CHEQUEO);
    assert.equal(await intentar(`update comunidad.sin_firma set publicado_en = tanda_en, texto = null where id = $1`, [id]), VIOLA_CHEQUEO);
    assert.equal(await intentar(`update comunidad.sin_firma set publicado_en = tanda_en + interval '1 minute', aporte_id = $2, texto = null where id = $1`, [id, uuid7()]), VIOLA_CHEQUEO);
    assert.equal(await intentar(`update comunidad.sin_firma set cuenta_id = null where id = $1`, [id]), VIOLA_CHEQUEO);
  }));

  test('la apertura solo se anexa, y no se escribe sin poder leer', () => enTransaccion(db, async () => {
    assert.equal(await intentar(`update comunidad.apertura set permite_escribir = false`), LIBRO_SOLO_SE_ANEXA);
    assert.equal(await intentar(`delete from comunidad.apertura`), LIBRO_SOLO_SE_ANEXA);
    assert.equal(await intentar(`insert into comunidad.apertura (pais_codigo, vigente_desde_en, permite_leer, permite_escribir) values ('PE', now(), false, true)`), VIOLA_CHEQUEO);
  }));
});

// ---------------------------------------------------------------------------
describe('quién puede qué', () => {
  test('la aplicación lee lo publicado y sus listas, pero no lo escribe', () => como(async () => {
    await db.query('select id from comunidad.aporte limit 1');
    await db.query('select id from comunidad.hilo limit 1');
    await db.query('select id from comunidad.conteo_de_aporte limit 1');
    await db.query('select id from comunidad.respuesta_elegida limit 1');
    assert.equal(await falla(() => db.query(`update comunidad.aporte set texto = 'otro texto'`)), PERMISO_DENEGADO);
    assert.equal(await falla(() => db.query(`update comunidad.hilo set personas = 1000`)), PERMISO_DENEGADO);
  }));

  test('la aplicación no lee lo reservado: ni quién escribió sin firma, ni quién marcó, ni el número de cada persona', () => como(async () => {
    for (const tabla of ['sin_firma', 'marca', 'marca_en_hilo', 'participante']) {
      assert.equal(await falla(() => db.query(`select * from comunidad.${tabla} limit 1`)), PERMISO_DENEGADO, tabla);
    }
  }));

  test('la aplicación no ejecuta las piezas internas ni la reconstrucción', () => como(async () => {
    const raiz = await publicar(ROSA());
    for (const sql of [
      `select comunidad.sacar_de_circulacion('${raiz}')`,
      `select comunidad.trabar_participante('${ROSA()}')`,
      `select comunidad.hora_de_salida('PE')`,
      `select comunidad.reconstruir_hilos()`,
    ]) {
      assert.equal(await falla(() => db.query(sql)), PERMISO_DENEGADO, sql);
    }
    // La búsqueda y la apertura sí: las usa para armar las páginas.
    await db.query(`select comunidad.para_buscar('caja'), comunidad.permite_leer('PE')`);
  }));
});

// ---------------------------------------------------------------------------
describe('publicar', () => {
  test('publica con el perfil vivo de la cuenta, en su tema y en el de su rubro, y entra a las listas', () => como(async () => {
    const id = await publicar(ROSA(), { segundo: 'bodega' });
    const a = await aporte(id);
    assert.deepEqual([a.nivel, a.raiz_id, a.autoria_codigo, a.perfil_id, a.pais_codigo, a.origen_codigo], [0, id, 'perfil', perfiles.rosa, 'PE', 'comunidad']);
    assert.equal(a.version, 1);
    assert.equal(a.creado_por, null);
    const filas = await filasDelHilo(id);
    assert.deepEqual(filas.map((f) => [f.espacio_codigo, f.es_principal, f.respuestas, f.personas, f.esta_en_circulacion, f.esta_sin_responder]),
      [['caja', true, 0, 0, true, true], ['bodega', false, 0, 0, true, true]]);
  }));

  test('se puede repetir: el mismo id con lo mismo devuelve lo que ya está', () => como(async () => {
    const id = await publicar(ROSA());
    await publicar(ROSA(), { id });
    assert.equal((await db.query('select count(*)::int as n from comunidad.hilo where raiz_id = $1', [id])).rows[0].n, 1);
    assert.equal(await falla(() => publicar(ROSA(), { id, texto: 'Otra pregunta distinta, con el mismo id' })), IDENTIFICADOR_USADO);
    assert.equal(await falla(() => publicar(LUZ(), { id })), IDENTIFICADOR_USADO);
  }));

  test('el texto tiene el largo de los ajustes y no trae direcciones web', () => como(async () => {
    assert.equal(await falla(() => publicar(ROSA(), { texto: 'Muy corto' })), TEXTO_INVALIDO);
    assert.equal(await falla(() => publicar(ROSA(), { texto: '          ¿ok?      ' })), TEXTO_INVALIDO);
    assert.equal(await falla(() => publicar(ROSA(), { texto: 'x'.repeat(1001) })), TEXTO_INVALIDO);
    assert.equal(await falla(() => publicar(ROSA(), { tipo: 'corto', texto: 'x'.repeat(501) })), TEXTO_INVALIDO);
    await publicar(ROSA(), { tipo: 'corto', texto: 'x'.repeat(500) });
    assert.equal(await falla(() => publicar(ROSA(), { texto: 'Miren mi tienda en https://ejemplo.test/oferta' })), TEXTO_INVALIDO);
    assert.equal(await falla(() => publicar(ROSA(), { texto: 'Miren mi tienda en WWW.ejemplo.test' })), TEXTO_INVALIDO);
    assert.equal(await falla(() => publicar(ROSA(), { tipo: 'respuesta' })), TEXTO_INVALIDO);
  }));

  test('el espacio es uno vivo de su país, y el segundo solo de un rubro junto a un tema', () => como(async () => {
    assert.equal(await falla(() => publicar(ROSA(), { espacio: 'no-existe' })), ESPACIO_INVALIDO);
    assert.equal(await falla(() => publicar(ROSA(), { espacio: 'caja', segundo: 'arequipa' })), ESPACIO_INVALIDO);
    assert.equal(await falla(() => publicar(ROSA(), { espacio: 'arequipa', segundo: 'bodega' })), ESPACIO_INVALIDO);
    await publicar(ROSA(), { espacio: 'oportunidades', tipo: 'corto', texto: 'Busco proveedor de abarrotes en Arequipa.' });
  }));

  test('pide una cuenta activa con perfil vivo, la comunidad abierta y ningún negocio abierto', () => enTransaccion(db, async () => {
    await entrar();
    assert.equal(await falla(() => publicar(SIN_PERFIL_TODAVIA())), SIN_PERFIL);
    assert.equal(await falla(() => publicar(uuid7())), CUENTA_INACTIVA);
    assert.equal(await falla(() => publicar(ROSA(), { firma: firmar('comunidad_publicar', [u(uuid7())]) })), FIRMA_INVALIDA);
    await migrar(`insert into comunidad.apertura (pais_codigo, vigente_desde_en, permite_leer, permite_escribir) values ('PE', now() - interval '1 second', true, false)`);
    await entrar();
    assert.equal(await falla(() => publicar(ROSA())), COMUNIDAD_CERRADA);
  }));

  test('sin el ajuste de los días del puntaje, no publica: un ajuste que falta rechaza la acción', () => enTransaccion(db, async () => {
    // Una fila nueva del ajuste, con cero, rige desde ahora: el puntaje no se puede calcular.
    await migrar(`insert into comunidad.ajuste (pais_codigo, clave, vigente_desde_en, valor) values ('PE', 'dias_por_decena_de_puntaje', now() - interval '1 second', 0)`);
    await entrar();
    assert.equal(await falla(() => publicar(ROSA())), AJUSTE_FALTANTE);
  }));

  test('dentro de un negocio abierto, la comunidad no trabaja', () => enTransaccion(db, async () => {
    const negocio = uuid7();
    await db.query(`insert into nucleo.tenant (id, nombre) values ($1, 'Bodega Rosita')`, [negocio]);
    await actuarComo(db, { tenant: negocio });
    assert.equal(await falla(() => publicar(ROSA())), YA_HAY_NEGOCIO_ABIERTO);
  }));
});

// ---------------------------------------------------------------------------
describe('responder', () => {
  test('responde en dos niveles, y el hilo cuenta las respuestas de otros', () => como(async () => {
    const raiz = await publicar(ROSA());
    const r1 = await responder(LUZ(), raiz);
    const r2 = await responder(ANA(), r1);
    assert.deepEqual([(await aporte(r1)).nivel, (await aporte(r2)).nivel], [1, 2]);
    assert.equal(await falla(() => responder(ROSA(), r2)), PADRE_INVALIDO);
    const p = await principal(raiz);
    assert.equal(p.respuestas, 1);
    assert.equal(p.esta_sin_responder, false);
  }));

  test('lo que responde quien preguntó no cuenta como respuesta', () => como(async () => {
    const raiz = await publicar(ROSA());
    await responder(ROSA(), raiz);
    assert.equal((await principal(raiz)).esta_sin_responder, true);
  }));

  test('no se responde a algo que no existe ni a lo retirado', () => como(async () => {
    assert.equal(await falla(() => responder(LUZ(), uuid7())), PADRE_INVALIDO);
    const raiz = await publicar(ROSA());
    const r1 = await responder(LUZ(), raiz);
    await retirar(LUZ(), r1);
    assert.equal(await falla(() => responder(ANA(), r1)), FUERA_DE_CIRCULACION);
    await retirar(ROSA(), raiz);
    assert.equal(await falla(() => responder(ANA(), raiz)), FUERA_DE_CIRCULACION);
  }));

  test('se puede repetir con el mismo id', () => como(async () => {
    const raiz = await publicar(ROSA());
    const r1 = await responder(LUZ(), raiz);
    await responder(LUZ(), raiz, { id: r1 });
    assert.equal((await principal(raiz)).respuestas, 1);
    assert.equal(await falla(() => responder(LUZ(), raiz, { id: r1, texto: 'Otra respuesta con el mismo id de antes' })), IDENTIFICADOR_USADO);
  }));
});

// ---------------------------------------------------------------------------
describe('«Me sirvió»', () => {
  test('cuenta personas: quien marca dos respuestas del mismo hilo suma una persona al hilo', () => como(async () => {
    const raiz = await publicar(ROSA());
    const r1 = await responder(LUZ(), raiz);
    const r2 = await responder(cuentas[4], raiz);
    const antes = (await principal(raiz)).puntaje;
    await marcar(ANA(), r1);
    await marcar(ANA(), r2);
    assert.deepEqual([await personasDe(r1), await personasDe(r2)], [1, 1]);
    assert.equal((await principal(raiz)).personas, 1);
    assert.ok(BigInt((await principal(raiz)).puntaje) > BigInt(antes));
    await marcar(cuentas[5], r1);
    assert.equal((await principal(raiz)).personas, 2);
  }));

  test('recibe el estado que se quiere: marcar lo marcado no hace nada, y desmarcar resta', () => como(async () => {
    const raiz = await publicar(ROSA());
    assert.equal(await marcar(LUZ(), raiz), true);
    assert.equal(await marcar(LUZ(), raiz), true);
    assert.equal(await personasDe(raiz), 1);
    assert.equal(await marcar(LUZ(), raiz, false), false);
    assert.equal(await marcar(LUZ(), raiz, false), false);
    assert.equal(await personasDe(raiz), 0);
    assert.equal((await principal(raiz)).personas, 0);
  }));

  test('lo propio firmado no se marca; lo retirado no se marca, pero se puede desmarcar', () => como(async () => {
    const raiz = await publicar(ROSA());
    assert.equal(await falla(() => marcar(ROSA(), raiz)), MARCA_PROPIA);
    await marcar(LUZ(), raiz);
    await retirar(ROSA(), raiz);
    assert.equal(await falla(() => marcar(ANA(), raiz)), FUERA_DE_CIRCULACION);
    await marcar(LUZ(), raiz, false);
    assert.equal(await personasDe(raiz), 0);
  }));

  test('la marca se guarda con el número al azar de la persona, nunca con su cuenta', () => como(async () => {
    const raiz = await publicar(ROSA());
    await marcar(LUZ(), raiz);
    const [marca] = await leerComoQuienMigra('select * from comunidad.marca where aporte_id = $1', [raiz]);
    const [participante] = await leerComoQuienMigra('select marcador_id from comunidad.participante where cuenta_id = $1', [LUZ()]);
    assert.equal(marca.marcador_id, participante.marcador_id);
    assert.ok(!Object.values(marca).includes(LUZ()));
  }));

  test('marcar no deja rastro en el perfil de quien marca ni en los catálogos', async () => {
    const raiz = await guardado(() => publicar(ROSA()));
    await como(async () => {
      await marcar(LUZ(), raiz);
      // Solo lo que se ve de todos modos: el total, el hilo y su raíz, trabada para leer.
      assert.deepEqual(await tablasAnotadasConEstaTransaccion(), ['comunidad.aporte', 'comunidad.conteo_de_aporte', 'comunidad.hilo']);
    });
  });
});

// ---------------------------------------------------------------------------
describe('la respuesta elegida', () => {
  test('quien preguntó elige, cambia y quita la respuesta de otro, del primer nivel', () => como(async () => {
    const raiz = await publicar(ROSA());
    const r1 = await responder(LUZ(), raiz);
    const r2 = await responder(ANA(), raiz);
    const r3 = await responder(cuentas[4], r1);
    await elegir(ROSA(), raiz, r1);
    assert.equal(await elegidaDe(raiz), r1);
    await elegir(ROSA(), raiz, r2);
    assert.equal(await elegidaDe(raiz), r2);
    assert.equal(await falla(() => elegir(ROSA(), raiz, r3)), RESPUESTA_NO_ELEGIBLE);
    await elegir(ROSA(), raiz, null);
    assert.equal(await elegidaDe(raiz), null);
  }));

  test('solo quien preguntó, solo en una pregunta, y nunca su propia respuesta', () => como(async () => {
    const raiz = await publicar(ROSA());
    const propia = await responder(ROSA(), raiz);
    const r1 = await responder(LUZ(), raiz);
    assert.equal(await falla(() => elegir(LUZ(), raiz, r1)), NO_ES_QUIEN_PREGUNTO);
    assert.equal(await falla(() => elegir(ROSA(), raiz, propia)), RESPUESTA_NO_ELEGIBLE);
    const corto = await publicar(ROSA(), { tipo: 'corto', texto: 'Hoy vendí más que la semana pasada.' });
    const r2 = await responder(LUZ(), corto);
    assert.equal(await falla(() => elegir(ROSA(), corto, r2)), NO_ES_QUIEN_PREGUNTO);
  }));

  test('retirar la respuesta elegida quita la elección en la misma transacción', () => como(async () => {
    const raiz = await publicar(ROSA());
    const r1 = await responder(LUZ(), raiz);
    await elegir(ROSA(), raiz, r1);
    await retirar(LUZ(), r1);
    assert.equal(await elegidaDe(raiz), null);
    assert.equal(await falla(() => elegir(ROSA(), raiz, r1)), RESPUESTA_NO_ELEGIBLE);
  }));
});

// ---------------------------------------------------------------------------
describe('retirar', () => {
  test('saca de circulación: la publicación sale de las listas y la respuesta deja de contar', () => como(async () => {
    const raiz = await publicar(ROSA(), { segundo: 'bodega' });
    const r1 = await responder(LUZ(), raiz);
    const r2 = await responder(ANA(), r1);
    await retirar(LUZ(), r1);
    assert.ok((await aporte(r1)).retirado_en);
    assert.equal((await principal(raiz)).respuestas, 0);
    // Las respuestas de los demás siguen.
    assert.equal((await aporte(r2)).retirado_en, null);
    await retirar(ROSA(), raiz);
    assert.deepEqual((await filasDelHilo(raiz)).map((f) => f.esta_en_circulacion), [false, false]);
    // Se puede repetir.
    await retirar(ROSA(), raiz);
  }));

  test('solo el autor, y aunque haya dejado la comunidad o la comunidad esté cerrada', () => enTransaccion(db, async () => {
    await entrar();
    const raiz = await publicar(LUZ());
    assert.equal(await falla(() => retirar(ROSA(), raiz)), APORTE_AJENO);
    assert.equal(await falla(() => retirar(ROSA(), uuid7())), APORTE_AJENO);
    await db.query('select comunidad.archivar_perfil($1, $2, $3, $4, $5)', [perfiles.luz, LUZ(), ...firmar('comunidad_archivar_perfil', [u(perfiles.luz), u(LUZ())])]);
    await migrar(`insert into comunidad.apertura (pais_codigo, vigente_desde_en, permite_leer, permite_escribir) values ('PE', now() - interval '1 second', true, false)`);
    await entrar();
    await retirar(LUZ(), raiz);
    assert.ok((await aporte(raiz)).retirado_en);
  }));
});

// ---------------------------------------------------------------------------
describe('publicar sin firma', () => {
  test('espera su tanda en lo reservado: nadie lo ve todavía, y la autora lo ve al instante', () => como(async () => {
    const { id, llave } = await publicarSinFirma(ROSA());
    assert.equal((await db.query(`select count(*)::int as n from comunidad.aporte where texto = $1`, [PREGUNTA_SIN_FIRMA])).rows[0].n, 0);
    const [mia] = await misSinFirma(ROSA(), [llave]);
    assert.deepEqual([mia.sin_firma_id, mia.estado_codigo, mia.texto, mia.espacio_codigo], [id, 'espera', PREGUNTA_SIN_FIRMA, 'sunat']);
    assert.equal(mia.aporte_id, null);
  }));

  test('sale entre 30 minutos y 3 horas después, en una tanda a hora fija', () => como(async () => {
    const { id } = await publicarSinFirma(ROSA());
    const [fila] = await leerComoQuienMigra(`select tanda_en, extract(epoch from tanda_en - now())::int as segundos, extract(epoch from tanda_en)::bigint as epoca from comunidad.sin_firma where id = $1`, [id]);
    assert.ok(fila.segundos >= 30 * 60 && fila.segundos <= 3 * 60 * 60, `sale en ${fila.segundos} segundos`);
    assert.equal(Number(fila.epoca) % (30 * 60), 0);
  }));

  test('en su tanda sale con un id que no dice cuándo se escribió, y con la hora de la tanda', () => como(async () => {
    const { id, llave } = await publicarSinFirma(ROSA());
    assert.equal(await sacarLaTanda(), 0);
    await llegaLaTanda();
    assert.equal(await sacarLaTanda(), 1);
    const [mia] = await misSinFirma(ROSA(), [llave]);
    assert.equal(mia.estado_codigo, 'salio');
    assert.equal(mia.texto, null);
    const a = await aporte(mia.aporte_id);
    assert.equal(a.autoria_codigo, 'sin_firma');
    assert.equal(a.perfil_id, null);
    assert.equal(a.texto, PREGUNTA_SIN_FIRMA);
    // Versión 8: sacado del id de su fila reservada, no de la hora.
    assert.equal(mia.aporte_id[14], '8');
    assert.notEqual(mia.aporte_id, id);
    const [reservada] = await leerComoQuienMigra('select tanda_en, texto from comunidad.sin_firma where id = $1', [id]);
    assert.equal(a.publicado_en.getTime(), reservada.tanda_en.getTime());
    assert.equal(reservada.texto, null);
    assert.equal((await principal(a.id)).esta_sin_responder, true);
    // Una segunda llamada no saca nada más.
    assert.equal(await sacarLaTanda(), 0);
  }));

  test('solo en un tema, con un caso que exista, y con una llave nueva', () => como(async () => {
    assert.equal(await falla(() => publicarSinFirma(ROSA(), { espacio: 'arequipa' })), ESPACIO_INVALIDO);
    assert.equal(await falla(() => publicarSinFirma(ROSA(), { espacio: 'oportunidades' })), ESPACIO_INVALIDO);
    assert.equal(await falla(() => publicarSinFirma(ROSA(), { caso: { rubro: 'no-existe' } })), CASO_INVALIDO);
    assert.equal(await falla(() => publicarSinFirma(ROSA(), { caso: { region: 'capital' } })), CASO_INVALIDO);
    const { llave } = await publicarSinFirma(ROSA());
    assert.equal(await falla(() => publicarSinFirma(LUZ(), { llave })), LLAVE_INVALIDA);
    assert.equal(await falla(() => publicarSinFirma(ROSA(), { huella: randomBytes(16) })), LLAVE_INVALIDA);
  }));

  test('se puede repetir con el mismo id, y no deja rastro en nada que la aplicación lea', () => como(async () => {
    const { id, llave } = await publicarSinFirma(ROSA(), { caso: { rubro: 'bodega', region: 'arequipa' } });
    await publicarSinFirma(ROSA(), { id, llave });
    assert.equal(await falla(() => publicarSinFirma(LUZ(), { id, llave })), IDENTIFICADOR_USADO);
    assert.deepEqual(await tablasAnotadasConEstaTransaccion(), []);
  }));

  test('«Quien preguntó» responde con su llave y desde la misma cuenta, y su respuesta espera su tanda', () => como(async () => {
    const { llave } = await publicarSinFirma(ROSA());
    await llegaLaTanda();
    await sacarLaTanda();
    const [pub] = await misSinFirma(ROSA(), [llave]);
    const r1 = await responder(LUZ(), pub.aporte_id);
    const propia = await responderComoQuienPregunto(ROSA(), llave, r1);
    // Con el enlace en otra cuenta, no.
    assert.equal(await falla(() => responderComoQuienPregunto(LUZ(), llave, r1)), LLAVE_INVALIDA);
    assert.equal(await falla(() => responderComoQuienPregunto(ROSA(), randomBytes(32), r1)), LLAVE_INVALIDA);
    const mias = await misSinFirma(ROSA(), [llave]);
    assert.deepEqual(mias.map((m) => [m.tipo_codigo, m.estado_codigo]), [['pregunta', 'salio'], ['respuesta', 'espera']]);
    await llegaLaTanda();
    assert.equal(await sacarLaTanda(), 1);
    const [, respuesta] = await misSinFirma(ROSA(), [llave]);
    const a = await aporte(respuesta.aporte_id);
    assert.deepEqual([a.autoria_codigo, a.nivel, a.padre_id, a.perfil_id], ['quien_pregunto', 2, r1, null]);
    assert.equal(respuesta.sin_firma_id, propia);
    // Lo que responde quien preguntó no cuenta: la de Luz sí.
    assert.equal((await principal(pub.aporte_id)).respuestas, 1);
  }));

  test('responder como «Quien preguntó» y ver lo suyo no dejan rastro en nada que la aplicación lea', async () => {
    const { llave, raiz, respuesta } = await guardado(async () => {
      const sin = await publicarSinFirma(ROSA());
      await llegaLaTanda();
      await sacarLaTanda();
      const [pub] = await misSinFirma(ROSA(), [sin.llave]);
      return { llave: sin.llave, raiz: pub.aporte_id, respuesta: await responder(LUZ(), pub.aporte_id) };
    });
    await como(async () => {
      await responderComoQuienPregunto(ROSA(), llave, respuesta);
      await misSinFirma(ROSA(), [llave]);
      assert.deepEqual(await tablasAnotadasConEstaTransaccion(), []);
    });
    assert.ok(raiz);
  });

  test('la respuesta de «Quien preguntó» no sale si su hilo o su padre salieron de circulación', () => como(async () => {
    const { llave } = await publicarSinFirma(ROSA());
    await llegaLaTanda();
    await sacarLaTanda();
    const [pub] = await misSinFirma(ROSA(), [llave]);
    const r1 = await responder(LUZ(), pub.aporte_id);
    await responderComoQuienPregunto(ROSA(), llave, r1);
    await retirar(LUZ(), r1);
    await llegaLaTanda();
    assert.equal(await sacarLaTanda(), 0);
    const [, respuesta] = await misSinFirma(ROSA(), [llave]);
    assert.equal(respuesta.estado_codigo, 'no_sale');
    assert.equal(respuesta.texto, null);
  }));

  test('quien preguntó sin firma elige con su llave, y nadie más con ese enlace', () => como(async () => {
    const { llave } = await publicarSinFirma(ROSA());
    await llegaLaTanda();
    await sacarLaTanda();
    const [pub] = await misSinFirma(ROSA(), [llave]);
    const r1 = await responder(LUZ(), pub.aporte_id);
    await elegirSinFirma(ROSA(), llave, r1);
    assert.equal(await elegidaDe(pub.aporte_id), r1);
    assert.equal(await falla(() => elegirSinFirma(LUZ(), llave, r1)), LLAVE_INVALIDA);
    // Su propia respuesta firmada en su hilo sin firma cuenta como de otros, pero no la puede elegir.
    const propia = await responder(ROSA(), pub.aporte_id);
    assert.equal(await falla(() => elegirSinFirma(ROSA(), llave, propia)), RESPUESTA_NO_ELEGIBLE);
    // Algo corto no tiene respuesta elegida.
    const corto = await publicarSinFirma(ROSA(), { tipo: 'corto', texto: 'Algo corto sin firma, para contar.' });
    await llegaLaTanda();
    await sacarLaTanda();
    assert.equal(await falla(() => elegirSinFirma(ROSA(), corto.llave, r1)), NO_ES_QUIEN_PREGUNTO);
  }));

  test('la autora marca «Me sirvió» en lo suyo sin firma, y cuenta: si no, el total la delataría', () => como(async () => {
    const { llave } = await publicarSinFirma(ROSA());
    await llegaLaTanda();
    await sacarLaTanda();
    const [pub] = await misSinFirma(ROSA(), [llave]);
    await marcar(ROSA(), pub.aporte_id);
    assert.equal(await personasDe(pub.aporte_id), 1);
  }));

  test('la autora retira con su llave sola: si espera, nunca sale; si salió, se retira', () => como(async () => {
    const espera = await publicarSinFirma(ROSA());
    await retirarSinFirma(espera.llave, espera.id);
    await llegaLaTanda();
    assert.equal(await sacarLaTanda(), 0);
    assert.equal((await misSinFirma(ROSA(), [espera.llave]))[0].estado_codigo, 'no_sale');

    const salio = await publicarSinFirma(ROSA());
    await llegaLaTanda();
    await sacarLaTanda();
    const [pub] = await misSinFirma(ROSA(), [salio.llave]);
    await retirarSinFirma(salio.llave, salio.id);
    assert.ok((await aporte(pub.aporte_id)).retirado_en);
    assert.equal((await principal(pub.aporte_id)).esta_en_circulacion, false);
    // Se puede repetir, y sin la llave no se retira nada.
    await retirarSinFirma(salio.llave, salio.id);
    assert.equal(await falla(() => retirarSinFirma(randomBytes(32), salio.id)), LLAVE_INVALIDA);
    assert.equal(await falla(() => retirarSinFirma(salio.llave, espera.id)), LLAVE_INVALIDA);
  }));

  test('sin la llave no hay nada que preguntar: mis_sin_firma no dice nada de otra cuenta', () => como(async () => {
    const { llave } = await publicarSinFirma(ROSA());
    assert.deepEqual(await misSinFirma(LUZ(), [llave]), []);
    assert.deepEqual(await misSinFirma(ROSA(), [randomBytes(32)]), []);
    assert.equal(await falla(() => misSinFirma(ROSA(), Array.from({ length: 51 }, () => randomBytes(32)))), DEMASIADOS_PEDIDOS);
  }));
});

// ---------------------------------------------------------------------------
describe('el caso de lo sin firma', () => {
  test('se muestra achicado, y nunca más fino que al salir', () => como(async () => {
    // Trece bodegas de Arequipa de 2 a 5 (Rosa y doce más): ese caso se ve entero.
    // Ropa en Cusco de 1 no tiene a nadie: se ve solo el rubro amplio.
    const entero = await publicarSinFirma(ROSA(), { caso: { rubro: 'bodega', region: 'arequipa', tamano: '2-5' } });
    const fino = await publicarSinFirma(ROSA(), { caso: { rubro: 'ropa', region: 'cusco', tamano: '1' } });
    await llegaLaTanda();
    await sacarLaTanda();
    const [{ aporte_id: a }] = await misSinFirma(ROSA(), [entero.llave]);
    const [{ aporte_id: b }] = await misSinFirma(ROSA(), [fino.llave]);
    const caso = async (id) => (await casoDe([id])).map((c) => [c.rubro_codigo, c.rubro_amplio_codigo, c.region_codigo, c.tamano_codigo])[0];
    assert.deepEqual(await caso(a), ['bodega', null, 'arequipa', '2-5']);
    assert.deepEqual(await caso(b), [null, 'comercio', null, null]);
    // Diez perfiles pasan a ropa en Cusco de 1: el caso fino no se afina, porque
    // alguien que cree perfiles falsos hasta juntar diez vería cuál es. Y el
    // entero se achica, porque ya no alcanza.
    for (let i = 4; i < 14; i += 1) {
      await migrar(`update comunidad.perfil set rubro_codigo = 'ropa', region_codigo = 'cusco', tamano_codigo = '1' where cuenta_id = $1`, [cuentas[i]]);
    }
    await migrar('select comunidad.reconstruir_conteo()');
    assert.deepEqual(await caso(b), [null, 'comercio', null, null]);
    assert.deepEqual(await caso(a), [null, 'comercio', null, null]);
    // Sin caso, no devuelve fila; y lo firmado tampoco.
    const sinCaso = await publicarSinFirma(ROSA());
    await llegaLaTanda();
    await sacarLaTanda();
    const [{ aporte_id: c }] = await misSinFirma(ROSA(), [sinCaso.llave]);
    assert.deepEqual(await casoDe([c, await publicar(ROSA())]), []);
  }));

  test('pide como mucho el tope de publicaciones', () => como(async () => {
    assert.equal(await falla(() => casoDe(Array.from({ length: 101 }, () => uuid7()))), DEMASIADOS_PEDIDOS);
  }));
});

// ---------------------------------------------------------------------------
describe('olvidar a la cuenta entera (Ley 29733)', () => {
  test('olvida todos sus perfiles, suelta el número de sus marcas y bloquea lo sin firma, sin que nada falle', () => enTransaccion(db, async () => {
    await entrar();
    const cuenta = cuentas[13];
    const [{ id: perfil }] = (await db.query('select id from comunidad.perfil where cuenta_id = $1', [cuenta])).rows;
    const raiz = await publicar(ROSA());
    await marcar(cuenta, raiz);
    const espera = await publicarSinFirma(cuenta);
    const salio = await publicarSinFirma(cuenta, { texto: 'Otra pregunta sin firma que ya salió.' });
    await migrar(`update comunidad.sin_firma set tanda_en = date_trunc('minute', now()) - interval '30 minutes' where id = $1`, [salio.id]);
    await sacarLaTanda();
    const [{ marcador_id: antes }] = await leerComoQuienMigra('select marcador_id from comunidad.participante where cuenta_id = $1', [cuenta]);

    await olvidar(perfil, cuenta);
    await olvidar(perfil, cuenta);

    const [participante] = await leerComoQuienMigra('select * from comunidad.participante where cuenta_id = $1', [cuenta]);
    assert.equal(participante.numero_de_olvidos, 1);
    assert.notEqual(participante.marcador_id, antes);
    assert.equal(await personasDe(raiz), 1);
    // Lo que esperaba no sale, y su texto se vacía en la tanda.
    await llegaLaTanda();
    await sacarLaTanda();
    const [reservada] = await leerComoQuienMigra('select texto, anulado_en from comunidad.sin_firma where id = $1', [espera.id]);
    assert.equal(reservada.texto, null);
    assert.ok(reservada.anulado_en);
    // Nadie usa el lazo: ni ella con su llave para ver lo suyo...
    assert.deepEqual(await misSinFirma(cuenta, [espera.llave, salio.llave]), []);
    // ...pero retirar su texto sigue siendo su derecho.
    const [pub] = await leerComoQuienMigra('select aporte_id from comunidad.sin_firma where id = $1', [salio.id]);
    await retirarSinFirma(salio.llave, salio.id);
    assert.ok((await aporte(pub.aporte_id)).retirado_en);
  }));

  test('olvida también los perfiles que había archivado', () => enTransaccion(db, async () => {
    await entrar();
    const cuenta = cuentas[14];
    const [{ id: viejo }] = (await db.query('select id from comunidad.perfil where cuenta_id = $1', [cuenta])).rows;
    await db.query('select comunidad.archivar_perfil($1, $2, $3, $4, $5)', [viejo, cuenta, ...firmar('comunidad_archivar_perfil', [u(viejo), u(cuenta)])]);
    const nuevo = await crearPerfil(cuenta, 'Marta');
    await olvidar(nuevo, cuenta);
    const filas = (await db.query('select olvidado_en, nombre_visible from comunidad.perfil where id = any($1::uuid[])', [[viejo, nuevo]])).rows;
    assert.ok(filas.every((f) => f.olvidado_en && f.nombre_visible === null));
  }));

  test('si vuelve, lo nuevo sale y sus marcas nuevas no se unen con las viejas', () => enTransaccion(db, async () => {
    await entrar();
    const cuenta = cuentas[12];
    const [{ id: perfil }] = (await db.query('select id from comunidad.perfil where cuenta_id = $1', [cuenta])).rows;
    await olvidar(perfil, cuenta);
    await crearPerfil(cuenta, 'Vuelve');
    const nueva = await publicarSinFirma(cuenta);
    await llegaLaTanda();
    assert.equal(await sacarLaTanda(), 1);
    assert.equal((await misSinFirma(cuenta, [nueva.llave]))[0].estado_codigo, 'salio');
  }));

  test('olvidar no deja rastro de cuántas cosas sin firma tenía la persona', () => enTransaccion(db, async () => {
    await entrar();
    const cuenta = cuentas[11];
    const [{ id: perfil }] = (await db.query('select id from comunidad.perfil where cuenta_id = $1', [cuenta])).rows;
    for (let i = 0; i < 3; i += 1) await publicarSinFirma(cuenta);
    await olvidar(perfil, cuenta);
    // Olvidar no toca ninguna fila reservada: solo la de participante.
    const tocadas = await leerComoQuienMigra(`select count(*)::int as n from comunidad.sin_firma where cuenta_id = $1 and version > 1`, [cuenta]);
    assert.equal(tocadas[0].n, 0);
  }));
});

// ---------------------------------------------------------------------------
describe('las proyecciones se pueden rehacer', () => {
  test('reconstruir da lo mismo que las puertas', () => como(async () => {
    const raiz = await publicar(ROSA(), { segundo: 'bodega' });
    const r1 = await responder(LUZ(), raiz);
    const r2 = await responder(cuentas[6], raiz);
    await responder(ROSA(), raiz);
    await marcar(LUZ(), raiz);
    await marcar(ANA(), r1);
    await marcar(ANA(), r2);
    await marcar(cuentas[4], r1);
    await marcar(cuentas[4], r1, false);
    await retirar(cuentas[6], r2);
    const sin = await publicarSinFirma(cuentas[5]);
    await llegaLaTanda();
    await sacarLaTanda();
    const foto = async () => ({
      hilos: await leerComoQuienMigra('select id, respuestas, personas, puntaje, esta_en_circulacion, ultima_respuesta_en from comunidad.hilo order by id'),
      conteos: await leerComoQuienMigra('select id, personas from comunidad.conteo_de_aporte order by id'),
      marcas: await leerComoQuienMigra('select marcador_id, raiz_id, marcas from comunidad.marca_en_hilo order by 1, 2'),
    });
    const antes = await foto();
    await migrar(`update comunidad.hilo set personas = 99, respuestas = 99, puntaje = 0`);
    await migrar(`update comunidad.conteo_de_aporte set personas = 99`);
    await migrar(`update comunidad.marca_en_hilo set marcas = 99`);
    await migrar('select comunidad.reconstruir_hilos()');
    assert.deepEqual(await foto(), antes);
    assert.ok(sin.id);
  }));
});

// ---------------------------------------------------------------------------
describe('la búsqueda en español', () => {
  const buscar = async (texto) => (await db.query(
    `select a.texto from comunidad.aporte a
     join comunidad.hilo h on h.raiz_id = a.id and h.es_principal
     where a.busqueda @@ comunidad.para_buscar($1) and h.esta_en_circulacion
     order by ts_rank(a.busqueda, comunidad.para_buscar($1)) desc, a.id
     limit 20`, [texto])).rows.map((r) => r.texto);

  test('sin tildes, por la raíz y con la eñe, solo en publicaciones en circulación', () => como(async () => {
    const credito = await publicar(ROSA(), { texto: '¿Dónde saco un Crédito para mi bodega sin tanto papeleo?' });
    await publicar(ROSA(), { texto: 'Las ventas del año bajaron y no sé por qué.' });
    await responder(LUZ(), credito, { texto: 'El crédito de la caja municipal me sirvió mucho.' });
    assert.deepEqual(await buscar('credito'), ['¿Dónde saco un Crédito para mi bodega sin tanto papeleo?']);
    assert.deepEqual(await buscar('venta'), ['Las ventas del año bajaron y no sé por qué.']);
    assert.deepEqual(await buscar('año'), ['Las ventas del año bajaron y no sé por qué.']);
    assert.deepEqual(await buscar('ano'), []);
    await retirar(ROSA(), credito);
    assert.deepEqual(await buscar('credito'), []);
  }));
});

// ---------------------------------------------------------------------------
describe('los números con que nace', () => {
  test('los ajustes de la etapa 2, y la comunidad nace cerrada en todo país sin apertura', async () => {
    const ajustes = Object.fromEntries((await leerComoQuienMigra(
      `select clave, valor from comunidad.ajuste where pais_codigo = 'PE' and vigente_desde_en = '2026-11-28 00:00:00-05'`)).map((a) => [a.clave, a.valor]));
    assert.deepEqual(ajustes, {
      sin_firma_espera_minutos: 30, sin_firma_tramo_minutos: 120, sin_firma_tanda_minutos: 30, dias_por_decena_de_puntaje: 3,
      largo_maximo_pregunta: 1000, largo_maximo_corto: 500, largo_maximo_respuesta: 3000, largo_minimo: 10,
    });
    const [{ leer, escribir }] = await leerComoQuienMigra(`select comunidad.permite_leer('XX') as leer, comunidad.permite_escribir('XX') as escribir`);
    assert.deepEqual([leer, escribir], [false, false]);
  });

  test('la migración no abre la comunidad: solo las pruebas cargan la apertura', async () => {
    const filas = await leerComoQuienMigra(`select count(*)::int as n from comunidad.apertura where vigente_desde_en > now() - interval '2 days' and pais_codigo = 'PE'`);
    assert.equal(filas[0].n, 1);
  });
});
