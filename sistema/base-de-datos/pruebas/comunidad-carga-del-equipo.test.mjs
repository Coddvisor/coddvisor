// La comunidad, etapa 2: lo que carga el equipo (comunidad-etapa-2.md, sección
// 10, y comunidad-contenido-inicial.md, «Cómo se publicaría»). Las preguntas de
// ejemplo, por comunidad.cargar_del_equipo, y la copia de las preguntas de las
// guías, por comunidad.recibir_de_guia y comunidad.quitar_de_guia.
//
// La carga se hace como en la migración que la usa: quien migra toma el rol de
// la comunidad (en las pruebas, quien migra es el superusuario, y sin tomar ese
// rol lo podría todo). Las puertas de la copia se usan como el servicio: con el
// rol de entrada y su firma, cada una en su transacción.
//
// Lo que esta base en memoria no ve: dos copias a la vez de la misma pregunta,
// o una copia y un quitar. Se prueba con dos conexiones en base-de-datos/ensayo/.

import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, describe, test } from 'node:test';

import { crearBase } from '../verificador/base.mjs';
import { firmar, instalarLlaveDePrueba, ROL_DE_ENTRADA } from './apoyo.mjs';

const PERMISO_DENEGADO = '42501';
const VIOLA_CHEQUEO = '23514';
const VIOLA_CLAVE_FORANEA = '23503';
const LIBRO_SOLO_SE_ANEXA = 'CV002';
const FIRMA_INVALIDA = 'CV104';
const ESPACIO_INVALIDO = 'CV311';
const TEXTO_INVALIDO = 'CV312';
const RESPUESTA_NO_ELEGIBLE = 'CV317';
const TRANSACCION_COMPARTIDA = 'CV324';
const TEXTO_CON_ENLACE = 'CV327';
const GUIA_DESCONOCIDA = 'CV330';
const FUENTES_INVALIDAS = 'CV331';
const CARGA_INVALIDA = 'CV332';
const CARGA_DESATADA = 'CV333';

const u = (valor) => Buffer.from(valor.replaceAll('-', ''), 'hex');
const t = (texto) => (texto == null ? Buffer.alloc(0) : Buffer.from(texto, 'utf8'));
const entero = (n) => { const b = Buffer.alloc(4); b.writeInt32BE(n); return b; };
const largo = (n) => { const b = Buffer.alloc(8); b.writeBigInt64BE(BigInt(n)); return b; };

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

// Algo hecho por el rol de la comunidad, en una transacción que se confirma,
// como en la migración que carga.
function comoLaComunidad(accion) {
  return comoQuienMigra(async () => {
    await db.exec('begin');
    try {
      await db.exec('set local role coddvisor_comunidad');
      const r = await accion();
      await db.exec('commit');
      return r;
    } catch (error) {
      await db.exec('rollback');
      throw error;
    }
  });
}

// ---------------------------------------------------------------------------
// La carga, como en la migración que la usa
// ---------------------------------------------------------------------------
const EJEMPLO = {
  pais: 'PE',
  codigo: 'prueba-planilla-01',
  espacio: 'planilla',
  segundo: 'bodega',
  pregunta: 'Tengo una bodega con dos ayudantes que ganan el mínimo. ¿Les toca gratificación en diciembre?',
  respuesta: 'Depende de si su negocio está inscrito en el REMYPE, no de cuántas personas tiene. Revísela con su contador.',
  guias: ['gratificacion', 'sueldo-minimo', 'remype'],
  fechas: ['2026-11-19', '2026-11-22', '2026-11-19'],
};

const cargar = (datos = {}) => {
  const d = { ...EJEMPLO, ...datos };
  return comoLaComunidad(async () => (await db.query(
    'select comunidad.cargar_del_equipo($1, $2, $3, $4, $5, $6, $7::text[], $8::date[]) as id',
    [d.pais, d.codigo, d.espacio, d.segundo, d.pregunta, d.respuesta, d.guias, d.fechas])).rows[0].id);
};

// ---------------------------------------------------------------------------
// La copia de las guías, como la llama el servicio
// ---------------------------------------------------------------------------
const AYER = Date.now() - 86_400_000;
const DEL_SITIO = {
  pais: 'PE',
  ruta: '/blog/remype/',
  texto: 'Mi bodega se inscribió en el REMYPE en marzo. ¿Qué pasa con mi ayudante que entró en enero?',
  nombre: 'Rosa',
  rol: 'duena',
  rubro: 'bodega',
  region: 'arequipa',
  tamano: '2-5',
  respuesta: 'Su ayudante conserva el régimen general, porque ya trabajaba con usted antes de la inscripción.',
  publicadaMs: AYER,
  cambiadaMs: AYER,
  tambien: 3,
};

function camposDeRecibir(p) {
  return [u(p.id), t(p.pais), t(p.ruta), t(p.texto), t(p.nombre), t(p.rol), t(p.rubro), t(p.region), t(p.tamano),
    t(p.respuesta), largo(p.publicadaMs), largo(p.cambiadaMs), entero(p.tambien)];
}

const SQL_DE_RECIBIR = 'select comunidad.recibir_de_guia($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16) as id';
const argumentosDeRecibir = (p, firma) => [p.id, p.pais, p.ruta, p.texto, p.nombre, p.rol, p.rubro, p.region, p.tamano, p.respuesta,
  p.publicadaMs, p.cambiadaMs, p.tambien, ...(firma ?? firmar('comunidad_recibir_de_guia', camposDeRecibir(p)))];

async function recibir(datos = {}, { firma } = {}) {
  const p = { id: randomUUID(), ...DEL_SITIO, ...datos };
  const { rows: [r] } = await db.query(SQL_DE_RECIBIR, argumentosDeRecibir(p, firma));
  return { ...p, aporte: r.id };
}

const SQL_DE_APARTAR = 'select comunidad.apartar_de_guia($1, $2, $3, $4, $5, $6) as hizo';
const apartar = async (pregunta, cambiadaMs, { pais = 'PE', firma } = {}) => (await db.query(SQL_DE_APARTAR,
  [pregunta, pais, cambiadaMs, ...(firma ?? firmar('comunidad_apartar_de_guia', [u(pregunta), t(pais), largo(cambiadaMs)]))])).rows[0].hizo;
const tambienDe = async (pregunta, cambiadaMs, numero, pais = 'PE') => (await db.query(
  'select comunidad.tambien_de_guia($1, $2, $3, $4, $5, $6, $7) as hizo',
  [pregunta, pais, cambiadaMs, numero, ...firmar('comunidad_tambien_de_guia', [u(pregunta), t(pais), largo(cambiadaMs), entero(numero)])])).rows[0].hizo;
// Lo reservado de la copia de una pregunta, en milisegundos, como lo lee quien migra.
const copiaDe = async (pregunta) => (await leer(`
  select comunidad.ms_de_instante(cambiada_en)::text as copiada, comunidad.ms_de_instante(cambio_sin_copiar_en)::text as espera,
         quitada_en is not null as quitada
  from comunidad.copia_de_guia where pregunta_del_sitio_id = $1`, [pregunta])).map((r) => ({
  copiada: r.copiada === null ? null : Number(r.copiada), espera: r.espera === null ? null : Number(r.espera), quitada: r.quitada,
}))[0];

const SQL_DE_QUITAR = 'select comunidad.quitar_de_guia($1, $2, $3, $4, $5)';
const quitar = (pregunta, pais = 'PE') => db.query(SQL_DE_QUITAR, [pregunta, pais, ...firmar('comunidad_quitar_de_guia', [u(pregunta), t(pais)])]);
const idDeLaGuia = async (pregunta, sufijo = '') => (await leer(`select comunidad.id_de_lo_cargado('guia', $1) as id`, [pregunta + sufijo]))[0].id;

// Lo que se lee, como lo lee la aplicación (las ediciones, como quien migra: son reservadas).
const aporte = async (id) => (await db.query('select * from comunidad.aporte where id = $1', [id])).rows[0];
const respuestasDe = async (raiz) => (await db.query('select * from comunidad.aporte where raiz_id = $1 and nivel = 1 order by id', [raiz])).rows;
const ediciones = (id) => leer('select numero, texto from comunidad.edicion where aporte_id = $1 order by numero', [id]);
const fuentes = async (id, numero) => (await db.query(
  `select guia_codigo, fecha_guia_verificada::text as fecha from comunidad.fuente
   where aporte_id = $1 and numero_de_edicion = $2 order by orden`, [id, numero])).rows;
const filasDelHilo = async (raiz) => (await db.query(
  'select espacio_codigo, es_principal, respuestas, esta_en_circulacion, esta_sin_responder from comunidad.hilo where raiz_id = $1 order by es_principal desc',
  [raiz])).rows;
const elegidaDe = async (pregunta) => (await db.query('select respuesta_id from comunidad.respuesta_elegida where id = $1', [pregunta])).rows[0]?.respuesta_id ?? null;
const firmaDe = (a) => [a.firma_de_guia_nombre, a.firma_de_guia_rol_codigo, a.firma_de_guia_rubro_codigo, a.firma_de_guia_region_codigo, a.firma_de_guia_tamano_codigo];

before(async () => {
  db = await crearBase();
  await instalarLlaveDePrueba(db);
  await comoLaAplicacion();
});
after(async () => { await db.close(); });

// ---------------------------------------------------------------------------
describe('el catálogo de las guías', () => {
  test('nace con las guías del sitio, cada una en un tema, y con la fecha en que se verificó', async () => {
    const guias = await db.query(`select codigo, ruta, espacio_codigo from comunidad.guia where pais_codigo = 'PE' order by codigo`);
    assert.equal(guias.rows.length, 27);
    assert.deepEqual(guias.rows.find((g) => g.codigo === 'remype'), { codigo: 'remype', ruta: '/blog/remype/', espacio_codigo: 'planilla' });
    assert.deepEqual(guias.rows.find((g) => g.codigo === 'gratificacion'),
      { codigo: 'gratificacion', ruta: '/herramientas/gratificacion/', espacio_codigo: 'planilla' });
    const fechas = await db.query(`select guia_codigo, fecha_verificada::text as fecha from comunidad.guia_verificada where guia_codigo in ('remype', 'cierre-de-caja')`);
    assert.deepEqual(fechas.rows, [{ guia_codigo: 'remype', fecha: '2026-11-19' }], 'el cierre de caja no se verifica contra una norma');
  });

  test('las fechas de una guía solo se anexan', async () => {
    assert.equal(await codigo(() => comoQuienMigra(() => db.query(
      `update comunidad.guia_verificada set fecha_verificada = '2026-12-01' where guia_codigo = 'remype'`))), LIBRO_SOLO_SE_ANEXA);
    assert.equal(await codigo(() => comoQuienMigra(() => db.query(
      `delete from comunidad.guia_verificada where guia_codigo = 'remype'`))), LIBRO_SOLO_SE_ANEXA);
  });
});

// ---------------------------------------------------------------------------
describe('las preguntas de ejemplo', () => {
  test('carga la pregunta y la respuesta del equipo, en su tema y en el de su rubro, sin elegirla', async () => {
    const id = await cargar();
    const p = await aporte(id);
    assert.deepEqual([p.autoria_codigo, p.origen_codigo, p.origen_clave, p.guia_codigo, p.texto, p.numero_de_edicion],
      ['equipo', 'contenido_inicial', 'prueba-planilla-01', null, EJEMPLO.pregunta, 1]);
    assert.ok(Math.abs(new Date(p.publicado_en).getTime() - Date.now()) < 60_000, 'con la hora real de la carga');
    const [r] = await respuestasDe(id);
    assert.deepEqual([r.autoria_codigo, r.texto, r.numero_de_edicion], ['equipo', EJEMPLO.respuesta, 1]);
    assert.equal(await elegidaDe(id), null, 'nadie preguntó de verdad: nadie eligió');
    assert.deepEqual((await filasDelHilo(id)).map((h) => [h.espacio_codigo, h.es_principal, h.respuestas, h.esta_sin_responder]),
      [['planilla', true, 1, false], ['bodega', false, 1, false]]);
  });

  test('cada respuesta queda atada a todas sus guías, en orden y con su fecha', async () => {
    const id = await cargar({ codigo: 'prueba-planilla-02' });
    const [r] = await respuestasDe(id);
    assert.deepEqual(await ediciones(r.id), [{ numero: 1, texto: EJEMPLO.respuesta }]);
    assert.deepEqual(await fuentes(r.id, 1), [
      { guia_codigo: 'gratificacion', fecha: '2026-11-19' },
      { guia_codigo: 'sueldo-minimo', fecha: '2026-11-22' },
      { guia_codigo: 'remype', fecha: '2026-11-19' },
    ]);
    assert.deepEqual(await ediciones(id), [{ numero: 1, texto: EJEMPLO.pregunta }], 'la pregunta también tiene su edición');
  });

  test('se puede repetir: con lo mismo no cambia nada, ni el aporte, ni sus ediciones, ni sus fuentes', async () => {
    const id = await cargar({ codigo: 'prueba-planilla-03' });
    const [r] = await respuestasDe(id);
    const antes = [(await aporte(id)).version, r.version];
    assert.equal(await cargar({ codigo: 'prueba-planilla-03' }), id);
    const [despues] = await respuestasDe(id);
    assert.deepEqual([(await aporte(id)).version, despues.version], antes);
    assert.equal((await ediciones(id)).length, 1);
    assert.equal((await ediciones(r.id)).length, 1);
    assert.equal((await fuentes(r.id, 1)).length, 3);
  });

  test('con otro texto anexa una edición: la misma dirección y la misma hora, y el texto de antes queda en lo reservado', async () => {
    const id = await cargar({ codigo: 'prueba-planilla-04' });
    const [r] = await respuestasDe(id);
    const otra = 'Le paga la liquidación dentro de las 48 horas después de que se va. Revísela con su contador.';
    assert.equal(await cargar({ codigo: 'prueba-planilla-04', respuesta: otra }), id);
    const [despues] = await respuestasDe(id);
    assert.deepEqual([despues.id, despues.texto, despues.numero_de_edicion], [r.id, otra, 2]);
    assert.equal(despues.publicado_en.getTime(), r.publicado_en.getTime());
    assert.deepEqual((await ediciones(r.id)).map((e) => e.texto), [EJEMPLO.respuesta, otra]);
    assert.equal((await fuentes(r.id, 2)).length, 3, 'la edición nueva lleva sus fuentes');
  });

  test('con otras fuentes y el mismo texto también anexa una edición: así se ve qué guía se usó', async () => {
    const id = await cargar({ codigo: 'prueba-planilla-05' });
    const [r] = await respuestasDe(id);
    await cargar({ codigo: 'prueba-planilla-05', guias: ['feriado-trabajado'], fechas: ['2026-11-21'] });
    assert.deepEqual((await ediciones(r.id)).map((e) => e.numero), [1, 2]);
    assert.deepEqual(await fuentes(r.id, 2), [{ guia_codigo: 'feriado-trabajado', fecha: '2026-11-21' }]);
    assert.equal((await fuentes(r.id, 1)).length, 3, 'las de antes quedan');
  });

  test('una guía que no se verifica contra una norma va sin fecha; una que sí, siempre con la suya', async () => {
    const id = await cargar({ codigo: 'prueba-caja-01', espacio: 'caja', segundo: 'minimarket', guias: ['cierre-de-caja'], fechas: [null] });
    const [r] = await respuestasDe(id);
    assert.deepEqual(await fuentes(r.id, 1), [{ guia_codigo: 'cierre-de-caja', fecha: null }]);
    assert.equal(await codigo(() => cargar({ codigo: 'prueba-x-00', guias: ['remype'], fechas: [null] })), FUENTES_INVALIDAS);
  });

  test('las fuentes son guías del catálogo, de a pares con una fecha en que se verificaron, sin repetir', async () => {
    assert.equal(await codigo(() => cargar({ codigo: 'prueba-x-01', guias: ['no-existe'], fechas: [null] })), GUIA_DESCONOCIDA);
    assert.equal(await codigo(() => cargar({ codigo: 'prueba-x-02', guias: ['remype'], fechas: ['2026-11-20'] })), GUIA_DESCONOCIDA);
    assert.equal(await codigo(() => cargar({ codigo: 'prueba-x-03', guias: ['remype'], fechas: [] })), FUENTES_INVALIDAS);
    assert.equal(await codigo(() => cargar({ codigo: 'prueba-x-04', guias: ['remype', 'remype'], fechas: ['2026-11-19', '2026-11-19'] })), FUENTES_INVALIDAS);
    assert.equal(await codigo(() => cargar({ codigo: 'prueba-x-05', guias: [], fechas: [] })), FUENTES_INVALIDAS);
    assert.equal(await codigo(() => cargar({ codigo: 'prueba-x-06', guias: [null], fechas: [null] })), FUENTES_INVALIDAS);
  });

  test('sigue las reglas del texto de todos: su largo y sin direcciones web', async () => {
    assert.equal(await codigo(() => cargar({ codigo: 'prueba-x-10', respuesta: 'Corta.' })), TEXTO_INVALIDO);
    assert.equal(await codigo(() => cargar({ codigo: 'prueba-x-11', respuesta: 'x'.repeat(3001) })), TEXTO_INVALIDO);
    assert.equal(await codigo(() => cargar({ codigo: 'prueba-x-12', respuesta: 'Lea la guía en www.coddvisor.com/blog/remype/ para más.' })), TEXTO_CON_ENLACE);
  });

  test('el espacio es un tema, y el segundo un rubro; el código tiene su forma', async () => {
    assert.equal(await codigo(() => cargar({ codigo: 'prueba-x-20', espacio: 'bodega', segundo: null })), ESPACIO_INVALIDO);
    assert.equal(await codigo(() => cargar({ codigo: 'prueba-x-21', segundo: 'caja' })), ESPACIO_INVALIDO);
    assert.equal(await codigo(() => cargar({ codigo: 'Planilla 01' })), CARGA_INVALIDA);
    assert.equal(await codigo(() => cargar({ codigo: null })), CARGA_INVALIDA);
  });

  test('lo cargado no cambia de espacio: es otra pregunta', async () => {
    await cargar({ codigo: 'prueba-planilla-06' });
    assert.equal(await codigo(() => cargar({ codigo: 'prueba-planilla-06', espacio: 'caja' })), CARGA_INVALIDA);
    assert.equal(await codigo(() => cargar({ codigo: 'prueba-planilla-06', segundo: null })), CARGA_INVALIDA);
  });

  test('una carga que falla después de escribir no deja nada', async () => {
    // Escribe la pregunta, su edición y sus listas, y falla al revisar el espacio de lo ya cargado.
    await cargar({ codigo: 'prueba-planilla-10' });
    const antes = await leer(`select count(*)::int as n from comunidad.edicion`);
    assert.equal(await codigo(() => comoLaComunidad(async () => {
      await db.query(`select comunidad.cargar_del_equipo('PE', 'prueba-planilla-11', 'planilla', null, $1, $2, '{remype}', '{2026-11-19}')`,
        [EJEMPLO.pregunta, EJEMPLO.respuesta]);
      await db.query(`select comunidad.cargar_del_equipo('PE', 'prueba-planilla-10', 'caja', null, $1, $2, '{remype}', '{2026-11-19}')`,
        [EJEMPLO.pregunta, EJEMPLO.respuesta]);
    })), CARGA_INVALIDA);
    assert.equal((await leer(`select count(*)::int as n from comunidad.aporte where origen_clave like 'prueba-planilla-11%'`))[0].n, 0);
    assert.deepEqual(await leer(`select count(*)::int as n from comunidad.edicion`), antes);
  });
});

// ---------------------------------------------------------------------------
describe('lo que la base hace imposible en lo de ejemplo', () => {
  // Cada intento, por el rol de la comunidad, en su transacción.
  const intentar = (sql, parametros) => codigo(() => comoLaComunidad(() => db.query(sql, parametros)));

  test('el aporte lleva siempre el texto y el número de su última edición', async () => {
    const id = await cargar({ codigo: 'prueba-planilla-20' });
    assert.equal(await intentar(`update comunidad.aporte set texto = 'Otro texto de la pregunta' where id = $1`, [id]), CARGA_DESATADA);
    assert.equal(await intentar(`insert into comunidad.edicion (aporte_id, numero, texto) values ($1, 2, 'Otro texto de la pregunta')`, [id]), CARGA_DESATADA);
    assert.equal(await intentar(`update comunidad.aporte set numero_de_edicion = 2 where id = $1`, [id]), CARGA_DESATADA);
    assert.equal(await intentar(`update comunidad.aporte set numero_de_edicion = null where id = $1`, [id]), VIOLA_CHEQUEO);
  });

  test('una respuesta de ejemplo no queda sin fuentes, ni una fuente cuelga de otra cosa', async () => {
    const id = await cargar({ codigo: 'prueba-planilla-21' });
    const [r] = await respuestasDe(id);
    assert.equal(await codigo(() => comoLaComunidad(async () => {
      await db.query(`insert into comunidad.edicion (aporte_id, numero, texto) values ($1, 2, 'Una respuesta sin fuentes, a mano.')`, [r.id]);
      await db.query(`update comunidad.aporte set texto = 'Una respuesta sin fuentes, a mano.', numero_de_edicion = 2 where id = $1`, [r.id]);
    })), CARGA_DESATADA);
    const fuenteDe = (aporteId, pais, nivel) => intentar(
      `insert into comunidad.fuente (id, aporte_id, pais_codigo, origen_codigo, nivel, numero_de_edicion, orden, guia_codigo, fecha_guia_verificada)
       values (gen_random_uuid(), $1, $2, 'contenido_inicial', $3, 1, 9, 'igv', '2026-11-19')`, [aporteId, pais, nivel]);
    assert.equal(await fuenteDe(id, 'PE', 1), VIOLA_CLAVE_FORANEA, 'la pregunta no tiene fuentes');
    assert.equal(await fuenteDe(r.id, 'CO', 1), VIOLA_CLAVE_FORANEA, 'una guía de otro país');
    const { aporte: copiada } = await recibir();
    const [rc] = await respuestasDe(copiada);
    assert.equal(await fuenteDe(rc.id, 'PE', 1), VIOLA_CLAVE_FORANEA, 'lo copiado de una guía no tiene fuentes');
  });

  test('una pregunta de ejemplo no tiene respuesta elegida', async () => {
    const id = await cargar({ codigo: 'prueba-planilla-22' });
    const [r] = await respuestasDe(id);
    assert.equal(await intentar(`insert into comunidad.respuesta_elegida (id, tipo_codigo, respuesta_id, nivel_de_la_respuesta, elegida_en)
                                 values ($1, 'pregunta', $2, 1, now())`, [id, r.id]), RESPUESTA_NO_ELEGIBLE);
  });

  test('lo de ejemplo no lleva guía en el aporte, lo copiado de una guía sí, en su tema, y la fecha vive solo en las fuentes', async () => {
    const id = await cargar({ codigo: 'prueba-planilla-23' });
    assert.equal(await intentar(`update comunidad.aporte set guia_codigo = 'remype' where id = $1`, [id]), VIOLA_CHEQUEO);
    assert.equal(await intentar(`update comunidad.aporte set fecha_guia_verificada = '2026-11-19' where id = $1`, [id]), VIOLA_CHEQUEO);
    const { aporte: copiada } = await recibir();
    assert.equal(await intentar(`update comunidad.aporte set guia_codigo = null where id = $1`, [copiada]), VIOLA_CHEQUEO);
    assert.equal(await intentar(`update comunidad.aporte set espacio_codigo = 'caja' where id = $1`, [copiada]), VIOLA_CLAVE_FORANEA);
  });

  test('si lo de ejemplo sale de circulación, su texto no queda en nada que lea la aplicación', async () => {
    const id = await cargar({ codigo: 'prueba-planilla-24' });
    const [r] = await respuestasDe(id);
    await comoLaComunidad(() => db.query('select comunidad.sacar_de_circulacion($1)', [r.id]));
    assert.equal((await aporte(r.id)).texto, null);
    assert.equal((await aporte(r.id)).numero_de_edicion, 1, 'sigue atada a su edición, que es reservada');
    assert.equal(await codigo(() => db.query('select * from comunidad.edicion limit 1')), PERMISO_DENEGADO);
  });
});

// ---------------------------------------------------------------------------
describe('quién puede cargar', () => {
  test('la aplicación no carga ni ejecuta las piezas de la carga', async () => {
    for (const sql of [
      `select comunidad.cargar_del_equipo('PE', 'prueba-x-40', 'planilla', null, 'Una pregunta de prueba', 'Una respuesta de prueba', '{remype}', '{2026-11-19}')`,
      `select comunidad.poner_texto_del_equipo(gen_random_uuid(), 'Un texto de prueba', '{}', '{}')`,
      `select comunidad.exigir_fuentes('PE', '{remype}', '{2026-11-19}')`,
    ]) {
      assert.equal(await codigo(() => db.query(sql)), PERMISO_DENEGADO, sql);
    }
  });

  test('la aplicación lee las fuentes pero no las escribe; no lee las ediciones ni la copia; nadie las cambia', async () => {
    const id = await cargar({ codigo: 'prueba-planilla-25' });
    const [r] = await respuestasDe(id);
    assert.equal((await fuentes(r.id, 1)).length, 3);
    assert.equal(await codigo(() => db.query('select * from comunidad.edicion limit 1')), PERMISO_DENEGADO);
    assert.equal(await codigo(() => db.query('select * from comunidad.copia_de_guia limit 1')), PERMISO_DENEGADO);
    assert.equal(await codigo(() => db.query(`update comunidad.fuente set orden = 9`)), PERMISO_DENEGADO);
    assert.equal(await codigo(() => comoQuienMigra(() => db.query(`update comunidad.edicion set texto = 'otro' where aporte_id = $1`, [r.id]))), LIBRO_SOLO_SE_ANEXA);
    assert.equal(await codigo(() => comoQuienMigra(() => db.query(`delete from comunidad.fuente where aporte_id = $1`, [r.id]))), LIBRO_SOLO_SE_ANEXA);
  });
});

// ---------------------------------------------------------------------------
describe('la copia de las preguntas de las guías', () => {
  test('copia la pregunta en el tema de su guía, con la firma del sitio y la respuesta del equipo elegida', async () => {
    const p = await recibir();
    const q = await aporte(p.aporte);
    assert.deepEqual([q.autoria_codigo, q.origen_codigo, q.origen_clave, q.guia_codigo, q.espacio_codigo, q.segundo_espacio_codigo, q.numero_de_edicion],
      ['guia', 'guia', p.id, 'remype', 'planilla', null, null]);
    assert.deepEqual(firmaDe(q), ['Rosa', 'duena', 'bodega', 'arequipa', '2-5']);
    assert.equal(q.tambien_en_la_guia, 3);
    assert.equal(q.publicado_en.getTime(), p.publicadaMs, 'con la hora en que el sitio la publicó');
    const [r] = await respuestasDe(p.aporte);
    assert.deepEqual([r.autoria_codigo, r.texto, r.guia_codigo], ['equipo', DEL_SITIO.respuesta, 'remype']);
    assert.equal(await elegidaDe(p.aporte), r.id, 'aquí sí preguntó una persona');
    assert.deepEqual(await ediciones(r.id), [], 'lo copiado no tiene historial');
    assert.deepEqual((await filasDelHilo(p.aporte)).map((h) => [h.espacio_codigo, h.respuestas, h.esta_sin_responder]), [['planilla', 1, false]]);
  });

  test('sin firma en el sitio, sin firma aquí; lo que la comunidad no conoce se calla, y el tamaño solo acompaña al negocio', async () => {
    const sin = await recibir({ nombre: null, rol: null, rubro: null, region: null, tamano: null });
    assert.deepEqual(firmaDe(await aporte(sin.aporte)), [null, null, null, null, null]);
    const rara = await recibir({ rol: 'astronauta', rubro: 'nave', region: 'marte', tamano: '2-5' });
    assert.deepEqual(firmaDe(await aporte(rara.aporte)), ['Rosa', null, null, null, null], 'sin negocio que acompañar, el tamaño se calla');
    const grande = await recibir({ tamano: '16+' });
    assert.deepEqual(firmaDe(await aporte(grande.aporte)), ['Rosa', 'duena', 'bodega', 'arequipa', null], 'un tamaño que no se publica');
  });

  test('se puede repetir: con lo mismo no cambia nada', async () => {
    const p = await recibir();
    const antes = [(await aporte(p.aporte)).version, (await respuestasDe(p.aporte))[0].version];
    await recibir({ id: p.id });
    assert.deepEqual([(await aporte(p.aporte)).version, (await respuestasDe(p.aporte))[0].version], antes);
    assert.equal((await respuestasDe(p.aporte)).length, 1);
  });

  test('un cambio más nuevo del sitio reemplaza la pregunta y la respuesta, sin guardar lo de antes', async () => {
    const p = await recibir({ texto: 'Mi bodega se inscribió en el REMYPE. Mi ayudante, con DNI 41234567, ¿qué régimen tiene?',
      respuesta: 'Rosa, su ayudante con DNI 41234567 conserva el régimen general.' });
    const corregida = 'Mi bodega se inscribió en el REMYPE en marzo. ¿Qué pasa con quien entró antes?';
    const otra = 'Quien ya trabajaba con usted antes de la inscripción conserva el régimen general.';
    await recibir({ id: p.id, texto: corregida, respuesta: otra, tambien: 7, cambiadaMs: AYER + 60_000 });
    const q = await aporte(p.aporte);
    const [r] = await respuestasDe(p.aporte);
    assert.deepEqual([q.texto, q.tambien_en_la_guia, r.texto], [corregida, 7, otra]);
    const conElDni = await leer(`select 'aporte' as donde from comunidad.aporte where texto like '%41234567%'
                                 union all select 'edicion' from comunidad.edicion where texto like '%41234567%'
                                 union all select 'retirado' from comunidad.texto_retirado where texto like '%41234567%'`);
    assert.deepEqual(conElDni, [], 'el DNI no queda en ningún lado');
    const busca = await db.query(`select id from comunidad.aporte where busqueda @@ comunidad.para_buscar(comunidad.busqueda_de('PE'), '41234567')`);
    assert.equal(busca.rows.length, 0);
  });

  test('una lista más vieja no pisa una corrección: solo sube «A mí también me pasa»', async () => {
    const p = await recibir();
    const corregida = 'Mi bodega se inscribió en el REMYPE en marzo. ¿Qué pasa con quien entró antes?';
    await recibir({ id: p.id, texto: corregida, cambiadaMs: AYER + 60_000 });
    await recibir({ id: p.id, tambien: 9 });
    const q = await aporte(p.aporte);
    assert.deepEqual([q.texto, q.tambien_en_la_guia], [corregida, 9]);
    await recibir({ id: p.id, texto: corregida, cambiadaMs: AYER + 60_000, tambien: 4 });
    assert.equal((await aporte(p.aporte)).tambien_en_la_guia, 9, 'lo que en el sitio solo crece no baja');
  });

  test('una hora del sitio en el futuro queda en la de la base', async () => {
    const manana = Date.now() + 86_400_000;
    const p = await recibir({ publicadaMs: manana, cambiadaMs: manana });
    assert.ok((await aporte(p.aporte)).publicado_en.getTime() <= Date.now());
  });

  test('una guía que no está en el catálogo, un texto que no cumple o un dato que falta no se copian', async () => {
    assert.equal(await codigo(() => recibir({ ruta: '/blog/no-existe/' })), GUIA_DESCONOCIDA);
    assert.equal(await codigo(() => recibir({ pais: 'CO' })), GUIA_DESCONOCIDA);
    assert.equal(await codigo(() => recibir({ respuesta: 'Vea https://www.sunat.gob.pe para más.' })), TEXTO_CON_ENLACE);
    assert.equal(await codigo(() => recibir({ texto: 'Corta' })), TEXTO_INVALIDO);
    assert.equal(await codigo(() => recibir({ tambien: -1 })), CARGA_INVALIDA);
    assert.equal(await codigo(() => recibir({ cambiadaMs: AYER - 1 })), CARGA_INVALIDA, 'no cambió antes de publicarse');
  });

  test('pide la firma del servicio sobre todo lo que recibe', async () => {
    const p = { id: randomUUID(), ...DEL_SITIO };
    const firma = firmar('comunidad_recibir_de_guia', camposDeRecibir(p));
    assert.equal(await codigo(() => recibir({ id: p.id, nombre: 'Otra' }, { firma })), FIRMA_INVALIDA);
    assert.equal(await codigo(() => recibir({ id: p.id, tambien: 4 }, { firma })), FIRMA_INVALIDA);
    assert.equal(await codigo(() => recibir({ id: p.id, cambiadaMs: AYER + 1 }, { firma })), FIRMA_INVALIDA);
    assert.equal(await codigo(() => recibir({ id: p.id }, { firma: firmar('comunidad_publicar', camposDeRecibir(p)) })), FIRMA_INVALIDA);
  });

  test('lo que el sitio ya no publica sale de circulación con su respuesta, sin dejar texto ni firma en la comunidad, y no vuelve', async () => {
    // El sitio guarda el original bloqueado y lo borra a su plazo (aviso de privacidad,
    // «Cuánto tiempo los guardamos»; migración 20261129230000): aquí no queda nada.
    const p = await recibir();
    const [r] = await respuestasDe(p.aporte);
    assert.deepEqual(firmaDe(await aporte(p.aporte)), ['Rosa', 'duena', 'bodega', 'arequipa', '2-5']);
    await quitar(p.id);
    const q = await aporte(p.aporte);
    const despues = await aporte(r.id);
    assert.deepEqual([q.texto, despues.texto], [null, null]);
    assert.deepEqual(firmaDe(q), [null, null, null, null, null], 'ni su firma');
    assert.notEqual(despues.retirado_en, null, 'la respuesta del equipo también sale');
    assert.deepEqual((await filasDelHilo(p.aporte)).map((h) => h.esta_en_circulacion), [false]);
    assert.deepEqual(await leer('select texto from comunidad.texto_retirado where aporte_id = any($1::uuid[])', [[p.aporte, r.id]]), [],
      'ni en lo reservado');
    await quitar(p.id);
    await recibir({ id: p.id, texto: 'Ahora sin nada personal, ¿qué pasa con mi ayudante?', cambiadaMs: Date.now() });
    assert.equal((await aporte(p.aporte)).texto, null, 'si el sitio la vuelve a publicar, la copia no la resucita');
  });

  test('quitar antes de la primera copia queda anotado: una lista vieja no la trae', async () => {
    const pregunta = randomUUID();
    await quitar(pregunta);
    await recibir({ id: pregunta });
    assert.equal(await aporte(await idDeLaGuia(pregunta)), undefined);
  });

  test('quitar pide la firma del servicio y solo quita lo copiado de una guía', async () => {
    const pregunta = randomUUID();
    assert.equal(await codigo(() => db.query(SQL_DE_QUITAR, [pregunta, 'PE', ...firmar('comunidad_quitar_de_guia', [u(randomUUID()), t('PE')])])), FIRMA_INVALIDA);
    // Un aporte de ejemplo cuyo id coincidiera con el de una pregunta del sitio no se toca: solo lo de origen guía.
    const id = await cargar({ codigo: 'prueba-planilla-26' });
    const deUnaGuia = await idDeLaGuia('prueba-planilla-26');
    assert.notEqual(deUnaGuia, id);
    assert.equal(await codigo(() => quitar(pregunta, 'XX')), GUIA_DESCONOCIDA);
    await quitar(randomUUID());
    assert.equal((await aporte(id)).retirado_en, null);
  });

  // Lo de no trabajar con un negocio abierto lo prueba comunidad.test.mjs en la pieza común
  // (comunidad.sin_negocio_abierto); aquí, que las dos puertas la llaman.
  test('las tres puertas no corren dentro de un negocio abierto ni después de algo que va solo', async () => {
    const p = { id: randomUUID(), ...DEL_SITIO };
    const firmas = {
      'comunidad.recibir_de_guia(uuid, text, text, text, text, text, text, text, text, text, bigint, bigint, integer, bigint, integer, bytea)': [SQL_DE_RECIBIR, () => argumentosDeRecibir(p)],
      'comunidad.quitar_de_guia(uuid, text, bigint, integer, bytea)': [SQL_DE_QUITAR, () => [p.id, 'PE', ...firmar('comunidad_quitar_de_guia', [u(p.id), t('PE')])]],
      'comunidad.apartar_de_guia(uuid, text, bigint, bigint, integer, bytea)': [SQL_DE_APARTAR, () => [p.id, 'PE', AYER, ...firmar('comunidad_apartar_de_guia', [u(p.id), t('PE'), largo(AYER)])]],
    };
    for (const [funcion, [sql, args]] of Object.entries(firmas)) {
      await db.exec('begin');
      try {
        await db.query(`select set_config('coddvisor.va_sola', 'si', true)`);
        assert.equal(await codigo(() => db.query(sql, args())), TRANSACCION_COMPARTIDA);
      } finally {
        await db.exec('rollback');
      }
      const { rows: [{ dentro }] } = await leer(`select pg_get_functiondef(p.oid) like '%sin_negocio_abierto%' as dentro
        from pg_proc p where p.oid = $1::regprocedure`, [funcion]).then((rows) => ({ rows }));
      assert.equal(dentro, true, funcion);
    }
  });

  test('las tres puertas van firmadas para la aplicación; la carga y las piezas de la circulación, solo para el rol de la comunidad', async () => {
    const rows = await leer(`
      select p.proname, p.prosecdef, r.rolname as dueno,
             has_function_privilege('coddvisor_app', p.oid, 'execute') as app
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace join pg_roles r on r.oid = p.proowner
      where n.nspname = 'comunidad'
        and p.proname in ('recibir_de_guia', 'quitar_de_guia', 'apartar_de_guia', 'cargar_del_equipo',
                          'sacar_de_circulacion', 'dejar_fuera_de_circulacion', 'volver_a_circulacion') order by 1`);
    assert.deepEqual(rows.map((r) => [r.proname, r.prosecdef, r.dueno, r.app]), [
      ['apartar_de_guia', true, 'coddvisor_comunidad', true],
      ['cargar_del_equipo', false, 'coddvisor_comunidad', false],
      ['dejar_fuera_de_circulacion', false, 'coddvisor_comunidad', false],
      ['quitar_de_guia', true, 'coddvisor_comunidad', true],
      ['recibir_de_guia', true, 'coddvisor_comunidad', true],
      ['sacar_de_circulacion', false, 'coddvisor_comunidad', false],
      ['volver_a_circulacion', false, 'coddvisor_comunidad', false],
    ]);
    const p = await recibir();
    for (const sql of [`select comunidad.dejar_fuera_de_circulacion('${p.aporte}', false)`, `select comunidad.volver_a_circulacion('${p.aporte}', 'otro texto')`]) {
      assert.equal(await codigo(() => db.query(sql)), PERMISO_DENEGADO, sql);
    }
  });
});

// ---------------------------------------------------------------------------
// Una corrección del sitio que no entra (revisión del aviso de privacidad, #162)
// ---------------------------------------------------------------------------
describe('una corrección del sitio que no entra', () => {
  const CON_DNI = 'Mi bodega se inscribió en el REMYPE. Mi ayudante, con DNI 41234567, ¿qué régimen tiene?';
  const SIN_DNI = 'Mi bodega se inscribió en el REMYPE. ¿Qué régimen tiene mi ayudante que entró antes?';
  const CON_DOMINIO = 'Revise sunat.gob.pe antes de decidir qué régimen le toca.';
  const BIEN = 'Revise la página de SUNAT antes de decidir qué régimen le toca.';
  const FALLIDA = AYER + 60_000;
  const conElDni = () => leer(`select 'aporte' as donde from comunidad.aporte where texto like '%41234567%'
                               union all select 'edicion' from comunidad.edicion where texto like '%41234567%'
                               union all select 'retirado' from comunidad.texto_retirado where texto like '%41234567%'`);

  test('lo de antes deja de verse, sin guardar su texto ni la firma: ni el DNI ni la búsqueda quedan en ningún lado', async () => {
    const p = await recibir({ texto: CON_DNI });
    const [r] = await respuestasDe(p.aporte);
    // El equipo le quita el DNI en el sitio, pero la respuesta nueva nombra un dominio.
    assert.equal(await codigo(() => recibir({ id: p.id, texto: SIN_DNI, respuesta: CON_DOMINIO, cambiadaMs: FALLIDA })), TEXTO_CON_ENLACE);
    assert.equal((await aporte(p.aporte)).texto, CON_DNI, 'la puerta que falla no deja nada escrito');
    assert.equal(await apartar(p.id, FALLIDA), true);
    const q = await aporte(p.aporte);
    assert.deepEqual([q.texto, (await aporte(r.id)).texto], [null, null]);
    assert.notEqual(q.retirado_en, null);
    assert.deepEqual(firmaDe(q), [null, null, null, null, null], 'la firma también es de la versión de antes');
    assert.deepEqual((await filasDelHilo(p.aporte)).map((h) => [h.esta_en_circulacion, h.respuestas]), [[false, 0]]);
    assert.equal(await elegidaDe(p.aporte), null);
    assert.deepEqual(await conElDni(), [], 'el DNI no queda ni en lo reservado');
    const busca = await db.query(`select id from comunidad.aporte where busqueda @@ comunidad.para_buscar(comunidad.busqueda_de('PE'), '41234567')`);
    assert.equal(busca.rows.length, 0);
    assert.deepEqual(await copiaDe(p.id), { copiada: AYER, espera: FALLIDA, quitada: false });
  });

  test('vuelve cuando entra ese cambio u otro más nuevo: la misma dirección y su respuesta elegida, sin tocar sus «Me sirvió»', async () => {
    const p = await recibir({ texto: CON_DNI });
    const [r] = await respuestasDe(p.aporte);
    await comoQuienMigra(() => db.query(
      'insert into comunidad.conteo_de_aporte (id, personas) values ($1, 3) on conflict (id) do update set personas = 3', [r.id]));
    await apartar(p.id, FALLIDA);
    const arreglada = { id: p.id, texto: SIN_DNI, respuesta: BIEN, nombre: 'Rosa M.', tambien: 5, cambiadaMs: FALLIDA + 60_000 };
    const vuelta = await recibir(arreglada);
    assert.equal(vuelta.aporte, p.aporte, 'la misma dirección');
    const q = await aporte(p.aporte);
    const [despues] = await respuestasDe(p.aporte);
    assert.deepEqual([q.texto, q.retirado_en, despues.id, despues.texto, despues.retirado_en], [SIN_DNI, null, r.id, BIEN, null]);
    assert.deepEqual(firmaDe(q), ['Rosa M.', 'duena', 'bodega', 'arequipa', '2-5'], 'con la firma nueva');
    assert.equal(q.tambien_en_la_guia, 5);
    assert.deepEqual((await filasDelHilo(p.aporte)).map((h) => [h.esta_en_circulacion, h.respuestas]), [[true, 1]]);
    assert.equal(await elegidaDe(p.aporte), r.id);
    assert.equal((await db.query('select personas from comunidad.conteo_de_aporte where id = $1', [r.id])).rows[0].personas, 3);
    assert.deepEqual(await copiaDe(p.id), { copiada: arreglada.cambiadaMs, espera: null, quitada: false });
    const busca = await db.query(`select id from comunidad.aporte where busqueda @@ comunidad.para_buscar(comunidad.busqueda_de('PE'), 'ayudante')`);
    assert.ok(busca.rows.some((f) => f.id === p.aporte), 'vuelve a la búsqueda');
    assert.deepEqual(await conElDni(), []);
  });

  test('con el mismo cambio que esperaba también vuelve, si ahora entra (lo que se arregla de este lado)', async () => {
    const p = await recibir();
    await apartar(p.id, FALLIDA);
    await recibir({ id: p.id, texto: SIN_DNI, cambiadaMs: FALLIDA });
    assert.equal((await aporte(p.aporte)).texto, SIN_DNI);
    assert.deepEqual(await copiaDe(p.id), { copiada: FALLIDA, espera: null, quitada: false });
  });

  test('una versión más vieja que la que espera no la trae, aunque entre bien: podría traer lo que la corrección quitó', async () => {
    const p = await recibir({ texto: CON_DNI });
    await apartar(p.id, FALLIDA + 60_000);
    await recibir({ id: p.id, texto: CON_DNI.replace('41234567', '4123'), cambiadaMs: FALLIDA, tambien: 8 });
    const q = await aporte(p.aporte);
    assert.deepEqual([q.texto, q.tambien_en_la_guia], [null, 3]);
    assert.deepEqual(await copiaDe(p.id), { copiada: AYER, espera: FALLIDA + 60_000, quitada: false });
    // Un apartado con una marca más vieja tampoco baja la que espera.
    assert.equal(await apartar(p.id, FALLIDA), false, 'ya no estaba a la vista');
    assert.equal((await copiaDe(p.id)).espera, FALLIDA + 60_000);
  });

  test('sin nada más viejo a la vista no aparta nada: lo nunca copiado, lo quitado y lo que ya está al día', async () => {
    const nunca = randomUUID();
    assert.equal(await apartar(nunca, Date.now()), false);
    assert.equal(await copiaDe(nunca), undefined, 'ni lo anota');
    const p = await recibir();
    assert.equal(await apartar(p.id, AYER), false, 'lo copiado es esa versión');
    assert.equal(await apartar(p.id, AYER - 60_000), false, 'lo copiado es más nuevo');
    assert.equal((await aporte(p.aporte)).texto, DEL_SITIO.texto);
    assert.deepEqual(await copiaDe(p.id), { copiada: AYER, espera: null, quitada: false });
    await quitar(p.id);
    assert.equal(await apartar(p.id, FALLIDA), false, 'lo quitado ya está fuera, para siempre');
    assert.equal((await copiaDe(p.id)).espera, null);
  });

  test('se puede repetir: lo que ya espera sigue fuera, y con una marca más nueva la que espera sube', async () => {
    const p = await recibir();
    assert.equal(await apartar(p.id, FALLIDA), true);
    assert.equal(await apartar(p.id, FALLIDA), false);
    assert.equal(await apartar(p.id, FALLIDA + 60_000), false);
    assert.equal((await copiaDe(p.id)).espera, FALLIDA + 60_000);
    assert.equal((await aporte(p.aporte)).texto, null);
    assert.deepEqual((await filasDelHilo(p.aporte)).map((h) => [h.esta_en_circulacion, h.respuestas]), [[false, 0]], 'resta su respuesta una sola vez');
  });

  test('lo que el sitio quita mientras espera ya no vuelve', async () => {
    const p = await recibir();
    await apartar(p.id, FALLIDA);
    await quitar(p.id);
    await recibir({ id: p.id, texto: SIN_DNI, cambiadaMs: FALLIDA + 60_000 });
    assert.equal((await aporte(p.aporte)).texto, null);
    assert.equal((await copiaDe(p.id)).quitada, true);
  });

  test('lo que el sitio quitó, y lo que salió guardando su texto, no vuelve nunca a circulación', async () => {
    const p = await recibir();
    await quitar(p.id);
    assert.equal(await codigo(() => comoLaComunidad(() => db.query('select comunidad.volver_a_circulacion($1, $2)', [p.aporte, SIN_DNI]))), CARGA_INVALIDA);
    // Lo de ejemplo tampoco: no es de una guía.
    const ejemplo = await cargar({ codigo: 'planilla-27' });
    await comoLaComunidad(() => db.query('select comunidad.dejar_fuera_de_circulacion($1, false)', [ejemplo]));
    assert.equal(await codigo(() => comoLaComunidad(() => db.query('select comunidad.volver_a_circulacion($1, $2)', [ejemplo, SIN_DNI]))), CARGA_INVALIDA);
  });

  test('apartar y volver dejan las listas como las rehace la base', async () => {
    const p = await recibir();
    const filas = () => leer('select raiz_id, espacio_codigo, respuestas, personas, puntaje, esta_en_circulacion, ultima_respuesta_en from comunidad.hilo where raiz_id = $1', [p.aporte]);
    await apartar(p.id, FALLIDA);
    const apartada = await filas();
    await comoQuienMigra(() => db.query('select comunidad.reconstruir_hilos()'));
    assert.deepEqual(await filas(), apartada);
    await recibir({ id: p.id, texto: SIN_DNI, cambiadaMs: FALLIDA });
    const devuelta = await filas();
    await comoQuienMigra(() => db.query('select comunidad.reconstruir_hilos()'));
    assert.deepEqual(await filas(), devuelta);
    assert.deepEqual(devuelta.map((h) => [h.respuestas, h.esta_en_circulacion]), [[1, true]]);
  });

  test('la marca que espera es siempre más nueva que lo copiado, y nunca sin una copia', async () => {
    const p = await recibir();
    assert.equal(await codigo(() => comoQuienMigra(() => db.query(
      'update comunidad.copia_de_guia set cambio_sin_copiar_en = cambiada_en where pregunta_del_sitio_id = $1', [p.id]))), VIOLA_CHEQUEO);
    const nunca = randomUUID();
    await quitar(nunca);
    assert.equal(await codigo(() => comoQuienMigra(() => db.query(
      `update comunidad.copia_de_guia set cambio_sin_copiar_en = now() where pregunta_del_sitio_id = $1`, [nunca]))), VIOLA_CHEQUEO);
  });

  test('lo liviano de la versión que espera no la hace viajar entera: «A mí también me pasa» devuelve true sin tocarla', async () => {
    const p = await recibir();
    await apartar(p.id, FALLIDA);
    assert.equal(await tambienDe(p.id, FALLIDA, 9), true, 'la versión que no entró');
    assert.equal(await tambienDe(p.id, FALLIDA - 1, 9), true, 'una más vieja');
    assert.equal(await tambienDe(p.id, FALLIDA + 1, 9), false, 'una más nueva tiene que viajar entera');
    assert.equal((await aporte(p.aporte)).tambien_en_la_guia, 3, 'fuera de circulación no se toca');
  });

  test('una marca del futuro no la deja esperando hasta esa fecha: la corrección real la trae de vuelta', async () => {
    const p = await recibir();
    const enUnAno = Date.now() + 365 * 86_400_000;
    assert.equal(await apartar(p.id, enUnAno), true);
    assert.ok((await copiaDe(p.id)).espera <= Date.now(), 'la que espera no pasa de ahora');
    await recibir({ id: p.id, texto: SIN_DNI, cambiadaMs: Date.now() });
    assert.equal((await aporte(p.aporte)).texto, SIN_DNI);
    // Lo copiado con una marca del futuro: la que espera queda igual después de lo copiado.
    const q = await recibir({ cambiadaMs: enUnAno });
    assert.equal(await apartar(q.id, enUnAno + 60_000), true);
    assert.equal((await copiaDe(q.id)).espera, enUnAno + 1);
  });

  test('pide la firma del servicio sobre la pregunta, el país y la marca', async () => {
    const p = await recibir();
    const firma = firmar('comunidad_apartar_de_guia', [u(p.id), t('PE'), largo(FALLIDA)]);
    assert.equal(await codigo(() => apartar(p.id, FALLIDA + 1, { firma })), FIRMA_INVALIDA);
    assert.equal(await codigo(() => apartar(randomUUID(), FALLIDA, { firma })), FIRMA_INVALIDA);
    assert.equal(await codigo(() => apartar(p.id, FALLIDA, { firma: firmar('comunidad_quitar_de_guia', [u(p.id), t('PE'), largo(FALLIDA)]) })), FIRMA_INVALIDA);
    assert.equal((await aporte(p.aporte)).texto, DEL_SITIO.texto);
  });
});
