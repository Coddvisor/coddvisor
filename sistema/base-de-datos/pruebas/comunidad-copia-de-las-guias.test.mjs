// La comunidad, etapa 2: cuándo corre la copia de las guías y qué trae entero
// (migración 20261129130000). Las puertas se usan como el servicio: con el rol
// de entrada y su firma. El paso del tiempo se simula moviendo hacia atrás, como
// quien migra, la hora en que se tomó la copia.
//
// Lo que esta base en memoria no ve: dos copias del servicio que la toman a la
// vez. Se prueba con dos conexiones en base-de-datos/ensayo/.

import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, describe, test } from 'node:test';

import { crearBase } from '../verificador/base.mjs';
import { firmar, instalarLlaveDePrueba, ROL_DE_ENTRADA } from './apoyo.mjs';

const PERMISO_DENEGADO = '42501';
const FIRMA_INVALIDA = 'CV104';
const TRANSACCION_COMPARTIDA = 'CV324';
const CARGA_INVALIDA = 'CV332';

const MINUTO_MS = 60_000;
const MARGEN_MS = 10 * MINUTO_MS;

const u = (valor) => Buffer.from(valor.replaceAll('-', ''), 'hex');
const t = (texto) => (texto == null ? Buffer.alloc(0) : Buffer.from(texto, 'utf8'));
const entero = (n) => { const b = Buffer.alloc(4); b.writeInt32BE(n); return b; };
const largo = (n) => { if (n == null) return Buffer.alloc(0); const b = Buffer.alloc(8); b.writeBigInt64BE(BigInt(n)); return b; };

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
const leer = async (sql, parametros = []) => comoQuienMigra(async () => (await db.query(sql, parametros)).rows);

async function codigo(accion) {
  try {
    await accion();
    return null;
  } catch (error) {
    return error.code ?? error.message;
  }
}

// ---------------------------------------------------------------------------
// Las puertas, como las llama el servicio
// ---------------------------------------------------------------------------
async function tomar(pais = 'PE', { firma } = {}) {
  const { rows } = await db.query('select tomada_ms::text, liviano_hasta_ms::text from comunidad.tomar_la_copia_de_guias($1, $2, $3, $4)',
    [pais, ...(firma ?? firmar('comunidad_tomar_la_copia_de_guias', [t(pais)]))]);
  return rows.map((r) => ({ tomadaMs: Number(r.tomada_ms), livianoHastaMs: r.liviano_hasta_ms === null ? null : Number(r.liviano_hasta_ms) }));
}

async function terminar(tomadaMs, vistaMs, fallidaMs = null, pais = 'PE') {
  const { rows: [r] } = await db.query('select comunidad.terminar_la_copia_de_guias($1, $2, $3, $4, $5, $6, $7) as hizo',
    [pais, tomadaMs, vistaMs, fallidaMs,
      ...firmar('comunidad_terminar_la_copia_de_guias', [t(pais), largo(tomadaMs), largo(vistaMs), largo(fallidaMs)])]);
  return r.hizo;
}

async function tambien(pregunta, numero, { cambiadaMs = AYER, pais = 'PE' } = {}) {
  const { rows: [r] } = await db.query('select comunidad.tambien_de_guia($1, $2, $3, $4, $5, $6, $7) as hizo',
    [pregunta, pais, cambiadaMs, numero, ...firmar('comunidad_tambien_de_guia', [u(pregunta), t(pais), largo(cambiadaMs), entero(numero)])]);
  return r.hizo;
}

const fila = async (pais = 'PE') => (await leer(
  `select comunidad.ms_de_instante(tomada_en)::text as tomada, comunidad.ms_de_instante(terminada_en)::text as terminada,
          comunidad.ms_de_instante(liviano_hasta_en)::text as corte
   from comunidad.copia_de_las_guias where pais_codigo = $1`, [pais])).map((r) => ({
  tomada: r.tomada === null ? null : Number(r.tomada),
  terminada: r.terminada === null ? null : Number(r.terminada),
  corte: r.corte === null ? null : Number(r.corte),
}))[0];

// Como si la copia se hubiera tomado hace tantos minutos (y terminado, si terminó).
const atrasar = (minutos, pais = 'PE') => comoQuienMigra(() => db.query(
  `update comunidad.copia_de_las_guias
      set tomada_en = tomada_en - make_interval(mins => $2),
          terminada_en = terminada_en - make_interval(mins => $2),
          liviano_hasta_en = liviano_hasta_en - make_interval(mins => $2)
    where pais_codigo = $1`, [pais, minutos]));

// Una pregunta copiada de una guía, como la copia hoy el servicio.
const AYER = Date.now() - 86_400_000;
async function copiada(tambienDelSitio = 3, datos = {}) {
  const p = {
    id: randomUUID(), pais: 'PE', ruta: '/blog/remype/', nombre: 'Rosa', rol: 'duena', rubro: 'bodega', region: 'arequipa', tamano: '2-5',
    texto: 'Mi bodega se inscribió en el REMYPE en marzo. ¿Qué pasa con mi ayudante que entró en enero?',
    respuesta: 'Su ayudante conserva el régimen general, porque ya trabajaba con usted antes de la inscripción.',
    publicadaMs: AYER, cambiadaMs: AYER, tambien: tambienDelSitio, ...datos,
  };
  const campos = [u(p.id), t(p.pais), t(p.ruta), t(p.texto), t(p.nombre), t(p.rol), t(p.rubro), t(p.region), t(p.tamano),
    t(p.respuesta), largo(p.publicadaMs), largo(p.cambiadaMs), entero(p.tambien)];
  const { rows: [r] } = await db.query(
    'select comunidad.recibir_de_guia($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16) as id',
    [p.id, p.pais, p.ruta, p.texto, p.nombre, p.rol, p.rubro, p.region, p.tamano, p.respuesta, p.publicadaMs, p.cambiadaMs, p.tambien,
      ...firmar('comunidad_recibir_de_guia', campos)]);
  return { pregunta: p.id, aporte: r.id };
}
const tambienEnLaComunidad = async (aporte) => (await db.query('select tambien_en_la_guia from comunidad.aporte where id = $1', [aporte])).rows[0].tambien_en_la_guia;
const quitar = (pregunta, pais = 'PE') => db.query('select comunidad.quitar_de_guia($1, $2, $3, $4, $5)',
  [pregunta, pais, ...firmar('comunidad_quitar_de_guia', [u(pregunta), t(pais)])]);

before(async () => {
  db = await crearBase();
  await instalarLlaveDePrueba(db);
  await comoLaAplicacion();
});
after(async () => { await db.close(); });

// ---------------------------------------------------------------------------
describe('tomar la copia', () => {
  test('la primera vez le toca, y todo viaja entero', async () => {
    const [tomada, ...mas] = await tomar();
    assert.equal(mas.length, 0);
    assert.equal(tomada.livianoHastaMs, null);
    assert.ok(Math.abs(tomada.tomadaMs - Date.now()) < MINUTO_MS);
    assert.deepEqual(await fila(), { tomada: tomada.tomadaMs, terminada: null, corte: null });
  });

  test('a la que pregunta antes de que pase la hora del ajuste no le toca, aunque la otra no haya terminado', async () => {
    const antes = await fila();
    assert.deepEqual(await tomar(), []);
    // La holgura del ajuste es de 2 minutos: a los 57 todavía no le toca.
    await atrasar(57);
    assert.deepEqual(await tomar(), []);
    assert.equal((await fila()).tomada, antes.tomada - 57 * MINUTO_MS);
  });

  test('pasada la hora, menos la holgura, le toca otra vez, aunque la anterior nunca haya terminado', async () => {
    // A los 58 minutos: la vuelta del reloj que llega un poco antes no espera otra vuelta entera.
    await atrasar(1);
    const [tomada] = await tomar();
    assert.ok(tomada !== undefined);
    assert.equal(tomada.livianoHastaMs, null);
    assert.equal((await fila()).tomada, tomada.tomadaMs);
  });

  test('con otra firma, o de un país sin guías, no la toma nadie', async () => {
    await atrasar(61);
    const antes = await fila();
    assert.equal(await codigo(() => tomar('PE', { firma: firmar('comunidad_tomar_la_copia_de_guias', [t('CO')]) })), FIRMA_INVALIDA);
    assert.equal(await codigo(() => tomar('CO')), 'CV330');
    assert.deepEqual(await fila(), antes);
  });
});

// ---------------------------------------------------------------------------
describe('terminar la copia', () => {
  test('con la seña de quien la tomó: el corte es la marca más nueva, menos lo que tardó y el margen', async () => {
    await atrasar(61);
    const [{ tomadaMs }] = await tomar();
    // Tardó cinco minutos: la marca más nueva que vio es de hace un minuto.
    await atrasar(5);
    const vista = Date.now() - MINUTO_MS;
    assert.equal(await terminar(tomadaMs - 5 * MINUTO_MS, vista), true);
    const { corte, terminada } = await fila();
    assert.ok(Math.abs(terminada - Date.now()) < MINUTO_MS);
    const esperado = vista - 5 * MINUTO_MS - MARGEN_MS;
    // Lo que tardó se mide con el reloj de la base: puede ser un poco más, nunca menos.
    assert.ok(corte <= esperado && corte > esperado - MINUTO_MS, `${corte} cerca y antes de ${esperado}`);
  });

  test('la siguiente que la toma recibe ese corte', async () => {
    const { corte } = await fila();
    await atrasar(61);
    const [tomada] = await tomar();
    assert.equal(tomada.livianoHastaMs, corte - 61 * MINUTO_MS);
  });

  test('con una seña que no es la última, no hace nada: el corte lo pone la que la tomó después', async () => {
    const antes = await fila();
    assert.equal(await terminar(antes.tomada - 1, Date.now()), false);
    assert.equal(await terminar(antes.tomada - 61 * MINUTO_MS, Date.now()), false);
    assert.deepEqual(await fila(), antes);
  });

  test('lo que falló queda antes del corte: viaja entero otra vez', async () => {
    const { tomada } = await fila();
    const fallida = Date.now() - 3 * 60 * MINUTO_MS;
    assert.equal(await terminar(tomada, Date.now(), fallida), true);
    assert.equal((await fila()).corte, fallida - 1);
  });

  test('una lista vacía no mueve el corte; una marca del futuro no lo deja después de ahora', async () => {
    await atrasar(61);
    let [{ tomadaMs }] = await tomar();
    const antes = (await fila()).corte;
    assert.equal(await terminar(tomadaMs, null), true);
    assert.equal((await fila()).corte, antes);
    await atrasar(61);
    [{ tomadaMs }] = await tomar();
    assert.equal(await terminar(tomadaMs, Date.now() + 365 * 24 * 60 * MINUTO_MS), true);
    // Nunca después de la toma menos el margen: lo que cambió mientras se leía viaja entero.
    assert.ok((await fila()).corte <= tomadaMs - MARGEN_MS);
  });

  test('sin seña, o con otra firma, no hace nada', async () => {
    const antes = await fila();
    assert.equal(await codigo(() => terminar(null, Date.now())), CARGA_INVALIDA);
    const firma = firmar('comunidad_terminar_la_copia_de_guias', [t('PE'), largo(antes.tomada), largo(1), largo(null)]);
    assert.equal(await codigo(() => db.query('select comunidad.terminar_la_copia_de_guias($1, $2, $3, $4, $5, $6, $7)',
      ['PE', antes.tomada, 2, null, ...firma])), FIRMA_INVALIDA);
    assert.deepEqual(await fila(), antes);
  });
});

// ---------------------------------------------------------------------------
describe('el «A mí también me pasa» de lo liviano', () => {
  test('solo sube, como en el sitio', async () => {
    const { pregunta, aporte } = await copiada(3);
    assert.equal(await tambien(pregunta, 7), true);
    assert.equal(await tambienEnLaComunidad(aporte), 7);
    assert.equal(await tambien(pregunta, 5), true);
    assert.equal(await tambienEnLaComunidad(aporte), 7);
  });

  test('de una pregunta que nunca se copió devuelve false, para que viaje entera', async () => {
    assert.equal(await tambien(randomUUID(), 4), false);
  });

  test('de una copiada más vieja que la marca de lo liviano devuelve false: el corte estaba mal y tiene que viajar entera', async () => {
    const { pregunta, aporte } = await copiada(2);
    assert.equal(await tambien(pregunta, 8, { cambiadaMs: AYER + 1 }), false);
    assert.equal(await tambienEnLaComunidad(aporte), 2);
    assert.equal(await tambien(pregunta, 8, { cambiadaMs: AYER }), true);
    assert.equal(await tambienEnLaComunidad(aporte), 8);
  });

  test('de una que el sitio quitó devuelve true, sin tocarla: lo quitado no vuelve, y no hay que traerla entera', async () => {
    const { pregunta, aporte } = await copiada(2);
    await quitar(pregunta);
    assert.equal(await tambien(pregunta, 9), true);
    assert.equal(await tambienEnLaComunidad(aporte), 2);
  });

  test('un número negativo o con otra firma no hace nada', async () => {
    const { pregunta, aporte } = await copiada(1);
    assert.equal(await codigo(() => tambien(pregunta, -1)), CARGA_INVALIDA);
    assert.equal(await codigo(() => db.query('select comunidad.tambien_de_guia($1, $2, $3, $4, $5, $6, $7)',
      [pregunta, 'PE', AYER, 99, ...firmar('comunidad_tambien_de_guia', [u(pregunta), t('PE'), largo(AYER), entero(98)])])), FIRMA_INVALIDA);
    assert.equal(await tambienEnLaComunidad(aporte), 1);
  });
});

// ---------------------------------------------------------------------------
describe('una regla nueva de la comunidad', () => {
  test('no rechaza lo que el sitio no cambió: solo revisa el texto de una versión nueva', async () => {
    const larga = 'Su ayudante conserva el régimen general, porque ya trabajaba con usted antes de la inscripción. '.repeat(3);
    const { pregunta, aporte } = await copiada(1, { respuesta: larga });
    // La comunidad acorta el largo de una respuesta; la que ya estaba copiada pasa de ese largo.
    await comoQuienMigra(() => db.query(`insert into comunidad.ajuste (pais_codigo, clave, vigente_desde_en, valor) values ('PE', 'largo_maximo_respuesta', now(), 100)`));
    try {
      // La misma marca, otra vuelta entera: sube el número y no se revisa el texto.
      assert.equal(await codigo(() => copiada(4, { id: pregunta, respuesta: larga })), null);
      assert.equal(await tambienEnLaComunidad(aporte), 4);
      // Una versión nueva sí se revisa.
      assert.equal(await codigo(() => copiada(4, { id: pregunta, respuesta: `${larga}Corregida.`, cambiadaMs: AYER + 1000 })), 'CV312');
    } finally {
      await comoQuienMigra(() => db.query(`insert into comunidad.ajuste (pais_codigo, clave, vigente_desde_en, valor) values ('PE', 'largo_maximo_respuesta', now(), 3000)`));
    }
  });
});

describe('lo que nunca puede pasar', () => {
  test('la aplicación no lee ni escribe la fila de la copia', async () => {
    assert.equal(await codigo(() => db.query('select * from comunidad.copia_de_las_guias')), PERMISO_DENEGADO);
    assert.equal(await codigo(() => db.query(`update comunidad.copia_de_las_guias set liviano_hasta_en = null`)), PERMISO_DENEGADO);
  });

  test('una copia terminada sin tomarse, o un corte después de terminar, no caben en la tabla', async () => {
    assert.equal(await codigo(() => leer(`insert into comunidad.copia_de_las_guias (pais_codigo, terminada_en) values ('CO', now())`)), '23514');
    assert.equal(await codigo(() => leer(`update comunidad.copia_de_las_guias set liviano_hasta_en = terminada_en + interval '1 second'`)), '23514');
    assert.equal(await codigo(() => leer(`insert into comunidad.copia_de_las_guias (pais_codigo, liviano_hasta_en) values ('CO', now())`)), '23514');
  });

  test('las puertas de la copia no van en la misma transacción que una que va sola', async () => {
    await db.exec('begin');
    try {
      await db.query(`select set_config('coddvisor.va_sola', 'si', true)`);
      assert.equal(await codigo(() => tomar()), TRANSACCION_COMPARTIDA);
    } finally {
      await db.exec('rollback');
    }
  });
});

// ---------------------------------------------------------------------------
describe('la holgura', () => {
  test('una holgura que no es menor que cada cuánto copia no vale: cuenta como ninguna', async () => {
    const otra = await crearBase();
    await instalarLlaveDePrueba(otra);
    const anterior = db;
    db = otra;
    try {
      await comoQuienMigra(() => db.query(`insert into comunidad.ajuste (pais_codigo, clave, vigente_desde_en, valor) values ('PE', 'copia_de_guias_holgura_minutos', now(), 60)`));
      await comoLaAplicacion();
      assert.equal((await tomar()).length, 1);
      await atrasar(59);
      assert.deepEqual(await tomar(), [], 'con la holgura recortada, le habría tocado al minuto');
      await atrasar(1);
      assert.equal((await tomar()).length, 1);
    } finally {
      db = anterior;
      await otra.close();
    }
  });
});

describe('la primera copia, sin corte anterior', () => {
  test('sin una marca vista, termina sin poner corte, aunque algo haya fallado: la vez siguiente todo viaja entero', async () => {
    // Una base nueva: su primera copia.
    const otra = await crearBase();
    await instalarLlaveDePrueba(otra);
    const anterior = db;
    db = otra;
    try {
      await comoLaAplicacion();
      const [{ tomadaMs }] = await tomar();
      assert.equal(await terminar(tomadaMs, null, Date.now() - 60 * MINUTO_MS), true);
      assert.equal((await fila()).corte, null);
    } finally {
      db = anterior;
      await otra.close();
    }
  });
});

describe('sin el ajuste', () => {
  test('con el margen en cero y sin corte anterior, la copia termina sin poner uno', async () => {
    await comoQuienMigra(() => db.query(`update comunidad.copia_de_las_guias set liviano_hasta_en = null`));
    await comoQuienMigra(() => db.query(`insert into comunidad.ajuste (pais_codigo, clave, vigente_desde_en, valor) values ('PE', 'copia_de_guias_margen_minutos', now(), 0)`));
    await atrasar(61);
    const [{ tomadaMs }] = await tomar();
    assert.equal(await terminar(tomadaMs, Date.now() - MINUTO_MS, Date.now() - 30 * MINUTO_MS), true);
    assert.equal((await fila()).corte, null);
  });

  test('con el margen en cero, la copia termina pero el corte no se mueve', async () => {
    await comoQuienMigra(() => db.query(`insert into comunidad.ajuste (pais_codigo, clave, vigente_desde_en, valor) values ('PE', 'copia_de_guias_margen_minutos', now(), 0)`));
    await atrasar(61);
    const [{ tomadaMs }] = await tomar();
    // Un corte puesto, para ver que no se mueve (la prueba anterior lo dejó vacío).
    await comoQuienMigra(() => db.query(`update comunidad.copia_de_las_guias set terminada_en = tomada_en, liviano_hasta_en = tomada_en - interval '2 hours'`));
    const antes = (await fila()).corte;
    assert.notEqual(antes, null);
    assert.equal(await terminar(tomadaMs, Date.now() - MINUTO_MS), true);
    assert.equal((await fila()).corte, antes);
  });

  test('si el ajuste de cada cuánto queda en cero, la copia no se toma', async () => {
    await comoQuienMigra(() => db.query(`insert into comunidad.ajuste (pais_codigo, clave, vigente_desde_en, valor) values ('PE', 'copia_de_guias_cada_minutos', now(), 0)`));
    await atrasar(24 * 60);
    assert.deepEqual(await tomar(), []);
  });
});
