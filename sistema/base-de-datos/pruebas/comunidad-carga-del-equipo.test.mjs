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
// Lo que esta base en memoria no ve: dos copias a la vez de la misma pregunta.
// Chocan en la misma fila porque su id sale de la pregunta del sitio; se prueba
// con dos conexiones en base-de-datos/ensayo/.

import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, describe, test } from 'node:test';

import { crearBase } from '../verificador/base.mjs';
import { firmar, instalarLlaveDePrueba, ROL_DE_ENTRADA } from './apoyo.mjs';

const PERMISO_DENEGADO = '42501';
const VIOLA_CHEQUEO = '23514';
const LIBRO_SOLO_SE_ANEXA = 'CV002';
const FIRMA_INVALIDA = 'CV104';
const ESPACIO_INVALIDO = 'CV311';
const TEXTO_INVALIDO = 'CV312';
const TEXTO_CON_ENLACE = 'CV327';
const GUIA_DESCONOCIDA = 'CV330';
const FUENTES_INVALIDAS = 'CV331';
const CARGA_INVALIDA = 'CV332';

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

// ---------------------------------------------------------------------------
// La carga, como en la migración que la usa
// ---------------------------------------------------------------------------
const EJEMPLO = {
  pais: 'PE',
  codigo: 'planilla-01',
  espacio: 'planilla',
  segundo: 'bodega',
  pregunta: 'Tengo una bodega con dos ayudantes que ganan el mínimo. ¿Les toca gratificación en diciembre?',
  respuesta: 'Depende de si su negocio está inscrito en el REMYPE, no de cuántas personas tiene. Revísela con su contador.',
  guias: ['gratificacion', 'sueldo-minimo', 'remype'],
  fechas: ['2026-11-19', '2026-11-22', '2026-11-19'],
};

function cargar(datos = {}) {
  const d = { ...EJEMPLO, ...datos };
  return comoQuienMigra(async () => {
    await db.exec('begin');
    try {
      await db.exec('set local role coddvisor_comunidad');
      const { rows: [r] } = await db.query('select comunidad.cargar_del_equipo($1, $2, $3, $4, $5, $6, $7::text[], $8::date[]) as id',
        [d.pais, d.codigo, d.espacio, d.segundo, d.pregunta, d.respuesta, d.guias, d.fechas]);
      await db.exec('commit');
      return r.id;
    } catch (error) {
      await db.exec('rollback');
      throw error;
    }
  });
}

// ---------------------------------------------------------------------------
// La copia de las guías, como la llama el servicio
// ---------------------------------------------------------------------------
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
  publicadaMs: Date.now() - 86_400_000,
  tambien: 3,
};

function camposDeRecibir(p) {
  return [u(p.id), t(p.pais), t(p.ruta), t(p.texto), t(p.nombre), t(p.rol), t(p.rubro), t(p.region), t(p.tamano),
    t(p.respuesta), largo(p.publicadaMs), entero(p.tambien)];
}

async function recibir(datos = {}, { firma } = {}) {
  const p = { id: randomUUID(), ...DEL_SITIO, ...datos };
  const { rows: [r] } = await db.query(
    'select comunidad.recibir_de_guia($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15) as id',
    [p.id, p.pais, p.ruta, p.texto, p.nombre, p.rol, p.rubro, p.region, p.tamano, p.respuesta, p.publicadaMs, p.tambien,
      ...(firma ?? firmar('comunidad_recibir_de_guia', camposDeRecibir(p)))]);
  return { ...p, aporte: r.id };
}

const quitar = (pregunta, pais = 'PE') => db.query('select comunidad.quitar_de_guia($1, $2, $3, $4, $5)',
  [pregunta, pais, ...firmar('comunidad_quitar_de_guia', [u(pregunta), t(pais)])]);

// Lo que se lee, como lo lee la aplicación.
const aporte = async (id) => (await db.query('select * from comunidad.aporte where id = $1', [id])).rows[0];
const respuestasDe = async (raiz) => (await db.query('select * from comunidad.aporte where raiz_id = $1 and nivel = 1 order by id', [raiz])).rows;
const ediciones = async (id) => (await db.query('select numero, texto from comunidad.edicion where aporte_id = $1 order by numero', [id])).rows;
const fuentes = async (id, numero) => (await db.query(
  `select guia_codigo, fecha_guia_verificada::text as fecha from comunidad.fuente
   where aporte_id = $1 and numero_de_edicion = $2 order by orden`, [id, numero])).rows;
const filasDelHilo = async (raiz) => (await db.query(
  'select espacio_codigo, es_principal, respuestas, esta_en_circulacion, esta_sin_responder from comunidad.hilo where raiz_id = $1 order by es_principal desc',
  [raiz])).rows;
const elegidaDe = async (pregunta) => (await db.query('select respuesta_id from comunidad.respuesta_elegida where id = $1', [pregunta])).rows[0]?.respuesta_id ?? null;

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
    assert.equal(p.autoria_codigo, 'equipo');
    assert.equal(p.origen_codigo, 'contenido_inicial');
    assert.equal(p.origen_clave, 'planilla-01');
    assert.equal(p.guia_codigo, null, 'sus guías están en las fuentes');
    assert.equal(p.texto, EJEMPLO.pregunta);
    assert.ok(Math.abs(new Date(p.publicado_en).getTime() - Date.now()) < 60_000, 'con la hora real de la carga');
    const [r] = await respuestasDe(id);
    assert.equal(r.autoria_codigo, 'equipo');
    assert.equal(r.texto, EJEMPLO.respuesta);
    assert.equal(await elegidaDe(id), null, 'nadie preguntó de verdad: nadie eligió');
    assert.deepEqual((await filasDelHilo(id)).map((h) => [h.espacio_codigo, h.es_principal, h.respuestas, h.esta_sin_responder]),
      [['planilla', true, 1, false], ['bodega', false, 1, false]]);
  });

  test('cada respuesta queda atada a todas sus guías, en orden y con su fecha', async () => {
    const id = await cargar({ codigo: 'planilla-02' });
    const [r] = await respuestasDe(id);
    assert.deepEqual(await ediciones(r.id), [{ numero: 1, texto: EJEMPLO.respuesta }]);
    assert.deepEqual(await fuentes(r.id, 1), [
      { guia_codigo: 'gratificacion', fecha: '2026-11-19' },
      { guia_codigo: 'sueldo-minimo', fecha: '2026-11-22' },
      { guia_codigo: 'remype', fecha: '2026-11-19' },
    ]);
    assert.deepEqual(await ediciones(id), [{ numero: 1, texto: EJEMPLO.pregunta }], 'la pregunta también tiene su edición');
  });

  test('se puede repetir: con lo mismo no hace nada', async () => {
    const id = await cargar({ codigo: 'planilla-03' });
    const antes = await aporte(id);
    assert.equal(await cargar({ codigo: 'planilla-03' }), id);
    const despues = await aporte(id);
    assert.equal(despues.version, antes.version);
    assert.equal((await respuestasDe(id)).length, 1);
    assert.equal((await ediciones((await respuestasDe(id))[0].id)).length, 1);
  });

  test('con otro texto anexa una edición: la misma dirección y la misma hora, y el texto de antes queda', async () => {
    const id = await cargar({ codigo: 'planilla-04' });
    const [r] = await respuestasDe(id);
    const otra = 'Le paga la liquidación dentro de las 48 horas después de que se va. Revísela con su contador.';
    assert.equal(await cargar({ codigo: 'planilla-04', respuesta: otra }), id);
    const despues = (await respuestasDe(id))[0];
    assert.equal(despues.id, r.id);
    assert.equal(despues.texto, otra);
    assert.equal(despues.publicado_en.getTime(), r.publicado_en.getTime());
    assert.deepEqual((await ediciones(r.id)).map((e) => e.texto), [EJEMPLO.respuesta, otra]);
    assert.equal((await fuentes(r.id, 2)).length, 3, 'la edición nueva lleva sus fuentes');
  });

  test('con otras fuentes y el mismo texto también anexa una edición: así se ve qué guía se usó', async () => {
    const id = await cargar({ codigo: 'planilla-05' });
    const [r] = await respuestasDe(id);
    await cargar({ codigo: 'planilla-05', guias: ['feriado-trabajado'], fechas: ['2026-11-21'] });
    assert.deepEqual((await ediciones(r.id)).map((e) => e.numero), [1, 2]);
    assert.deepEqual(await fuentes(r.id, 2), [{ guia_codigo: 'feriado-trabajado', fecha: '2026-11-21' }]);
    assert.equal((await fuentes(r.id, 1)).length, 3, 'las de antes quedan');
  });

  test('una guía que no se verifica contra una norma va sin fecha', async () => {
    const id = await cargar({ codigo: 'caja-01', espacio: 'caja', segundo: 'minimarket', guias: ['cierre-de-caja'], fechas: [null] });
    const [r] = await respuestasDe(id);
    assert.deepEqual(await fuentes(r.id, 1), [{ guia_codigo: 'cierre-de-caja', fecha: null }]);
  });

  test('las fuentes son guías del catálogo, de a pares con una fecha en que se verificaron, sin repetir', async () => {
    assert.equal(await codigo(() => cargar({ codigo: 'x-01', guias: ['no-existe'], fechas: [null] })), GUIA_DESCONOCIDA);
    assert.equal(await codigo(() => cargar({ codigo: 'x-02', guias: ['remype'], fechas: ['2026-11-20'] })), GUIA_DESCONOCIDA);
    assert.equal(await codigo(() => cargar({ codigo: 'x-03', guias: ['remype'], fechas: [] })), FUENTES_INVALIDAS);
    assert.equal(await codigo(() => cargar({ codigo: 'x-04', guias: ['remype', 'remype'], fechas: ['2026-11-19', '2026-11-19'] })), FUENTES_INVALIDAS);
    assert.equal(await codigo(() => cargar({ codigo: 'x-05', guias: [], fechas: [] })), FUENTES_INVALIDAS);
    assert.equal(await codigo(() => cargar({ codigo: 'x-06', guias: [null], fechas: [null] })), FUENTES_INVALIDAS);
  });

  test('sigue las reglas del texto de todos: su largo y sin direcciones web', async () => {
    assert.equal(await codigo(() => cargar({ codigo: 'x-10', respuesta: 'Corta.' })), TEXTO_INVALIDO);
    assert.equal(await codigo(() => cargar({ codigo: 'x-11', respuesta: 'x'.repeat(3001) })), TEXTO_INVALIDO);
    assert.equal(await codigo(() => cargar({ codigo: 'x-12', respuesta: 'Lea la guía en www.coddvisor.com/blog/remype/ para más.' })), TEXTO_CON_ENLACE);
  });

  test('el espacio es un tema, y el segundo un rubro; el código tiene su forma', async () => {
    assert.equal(await codigo(() => cargar({ codigo: 'x-20', espacio: 'bodega', segundo: null })), ESPACIO_INVALIDO);
    assert.equal(await codigo(() => cargar({ codigo: 'x-21', segundo: 'caja' })), ESPACIO_INVALIDO);
    assert.equal(await codigo(() => cargar({ codigo: 'Planilla 01' })), CARGA_INVALIDA);
    assert.equal(await codigo(() => cargar({ codigo: null })), CARGA_INVALIDA);
  });

  test('lo cargado no cambia de espacio: es otra pregunta', async () => {
    await cargar({ codigo: 'planilla-06' });
    assert.equal(await codigo(() => cargar({ codigo: 'planilla-06', espacio: 'caja' })), CARGA_INVALIDA);
    assert.equal(await codigo(() => cargar({ codigo: 'planilla-06', segundo: null })), CARGA_INVALIDA);
  });

  test('una carga que falla no deja nada', async () => {
    assert.equal(await codigo(() => cargar({ codigo: 'x-30', fechas: ['2026-11-19', '2026-11-22', '2026-01-01'] })), GUIA_DESCONOCIDA);
    assert.equal((await leer(`select count(*)::int as n from comunidad.aporte where origen_clave like 'x-30%'`))[0].n, 0);
  });
});

// ---------------------------------------------------------------------------
describe('quién puede cargar', () => {
  test('la aplicación no carga ni ejecuta las piezas de la carga', async () => {
    for (const sql of [
      `select comunidad.cargar_del_equipo('PE', 'x-40', 'planilla', null, 'Una pregunta de prueba', 'Una respuesta de prueba', '{remype}', '{2026-11-19}')`,
      `select comunidad.poner_texto_del_equipo(gen_random_uuid(), 'Un texto de prueba', '{}', '{}')`,
      `select comunidad.exigir_fuentes('PE', '{remype}', '{2026-11-19}')`,
    ]) {
      assert.equal(await codigo(() => db.query(sql)), PERMISO_DENEGADO, sql);
    }
  });

  test('la aplicación lee las ediciones y las fuentes, pero no las escribe; nadie las cambia', async () => {
    const id = await cargar({ codigo: 'planilla-07' });
    const [r] = await respuestasDe(id);
    assert.equal((await ediciones(r.id)).length, 1);
    assert.equal(await codigo(() => db.query(`insert into comunidad.edicion (id, aporte_id, autoria_codigo, numero, texto) values (gen_random_uuid(), $1, 'equipo', 9, 'otro texto')`, [r.id])), PERMISO_DENEGADO);
    assert.equal(await codigo(() => db.query(`update comunidad.edicion set texto = 'otro'`)), PERMISO_DENEGADO);
    assert.equal(await codigo(() => comoQuienMigra(() => db.query(`update comunidad.edicion set texto = 'otro' where aporte_id = $1`, [r.id]))), LIBRO_SOLO_SE_ANEXA);
    assert.equal(await codigo(() => comoQuienMigra(() => db.query(`delete from comunidad.fuente where aporte_id = $1`, [r.id]))), LIBRO_SOLO_SE_ANEXA);
  });

  test('solo lo del equipo tiene ediciones', async () => {
    const { aporte: pregunta } = await recibir();
    assert.equal(await codigo(() => comoQuienMigra(() => db.query(
      `insert into comunidad.edicion (id, aporte_id, autoria_codigo, numero, texto) values (gen_random_uuid(), $1, 'guia', 1, 'otro texto')`,
      [pregunta]))), VIOLA_CHEQUEO);
    assert.deepEqual(await ediciones(pregunta), [], 'la pregunta de una guía la escribió una persona');
  });

  test('lo de ejemplo no lleva guía en el aporte, lo copiado de una guía sí, y la fecha vive solo en las fuentes', async () => {
    const id = await cargar({ codigo: 'planilla-08' });
    for (const sql of [
      `update comunidad.aporte set guia_codigo = 'remype' where id = $1`,
      `update comunidad.aporte set fecha_guia_verificada = '2026-11-19' where id = $1`,
    ]) {
      assert.equal(await codigo(() => comoQuienMigra(() => db.query(sql, [id]))), VIOLA_CHEQUEO, sql);
    }
    const { aporte: copiada } = await recibir();
    assert.equal(await codigo(() => comoQuienMigra(() => db.query(`update comunidad.aporte set guia_codigo = null where id = $1`, [copiada]))), VIOLA_CHEQUEO);
  });
});

// ---------------------------------------------------------------------------
describe('la copia de las preguntas de las guías', () => {
  test('copia la pregunta en el tema de su guía, con la firma del sitio y la respuesta del equipo elegida', async () => {
    const p = await recibir();
    const q = await aporte(p.aporte);
    assert.equal(q.autoria_codigo, 'guia');
    assert.equal(q.origen_codigo, 'guia');
    assert.equal(q.origen_clave, p.id);
    assert.equal(q.guia_codigo, 'remype');
    assert.equal(q.espacio_codigo, 'planilla');
    assert.equal(q.segundo_espacio_codigo, null);
    assert.deepEqual([q.firma_de_guia_nombre, q.firma_de_guia_rol_codigo, q.firma_de_guia_rubro_codigo, q.firma_de_guia_region_codigo, q.firma_de_guia_tamano_codigo],
      ['Rosa', 'duena', 'bodega', 'arequipa', '2-5']);
    assert.equal(q.tambien_en_la_guia, 3);
    assert.equal(q.publicado_en.getTime(), p.publicadaMs, 'con la hora en que el sitio la publicó');
    const [r] = await respuestasDe(p.aporte);
    assert.equal(r.autoria_codigo, 'equipo');
    assert.equal(r.texto, DEL_SITIO.respuesta);
    assert.equal(await elegidaDe(p.aporte), r.id, 'aquí sí preguntó una persona');
    assert.deepEqual(await ediciones(r.id), [{ numero: 1, texto: DEL_SITIO.respuesta }]);
    assert.deepEqual((await filasDelHilo(p.aporte)).map((h) => [h.espacio_codigo, h.respuestas, h.esta_sin_responder]), [['planilla', 1, false]]);
  });

  test('sin firma en el sitio, sin firma aquí; lo que la comunidad no conoce de la firma se calla', async () => {
    const sin = await recibir({ nombre: null, rol: null, rubro: null, region: null, tamano: null });
    const q = await aporte(sin.aporte);
    assert.deepEqual([q.firma_de_guia_nombre, q.firma_de_guia_rol_codigo, q.firma_de_guia_rubro_codigo, q.firma_de_guia_region_codigo, q.firma_de_guia_tamano_codigo],
      [null, null, null, null, null]);
    const rara = await aporte((await recibir({ rol: 'astronauta', rubro: 'nave', region: 'marte', tamano: '1000' })).aporte);
    assert.deepEqual([rara.firma_de_guia_nombre, rara.firma_de_guia_rol_codigo, rara.firma_de_guia_rubro_codigo, rara.firma_de_guia_region_codigo, rara.firma_de_guia_tamano_codigo],
      ['Rosa', null, null, null, null]);
  });

  test('se puede repetir: con lo mismo no cambia nada', async () => {
    const p = await recibir();
    const antes = await aporte(p.aporte);
    await recibir({ id: p.id, publicadaMs: p.publicadaMs });
    assert.equal((await aporte(p.aporte)).version, antes.version);
    assert.equal((await respuestasDe(p.aporte)).length, 1);
  });

  test('pone al día «A mí también me pasa», el texto corregido (sin guardar el de antes) y la respuesta por su edición', async () => {
    const p = await recibir();
    const corregida = 'Mi bodega se inscribió en el REMYPE en marzo. ¿Qué pasa con quien entró antes?';
    const otra = 'Quien ya trabajaba con usted antes de la inscripción conserva el régimen general.';
    await recibir({ id: p.id, publicadaMs: p.publicadaMs, tambien: 7, texto: corregida, respuesta: otra });
    const q = await aporte(p.aporte);
    assert.equal(q.tambien_en_la_guia, 7);
    assert.equal(q.texto, corregida);
    assert.deepEqual(await ediciones(p.aporte), [], 'el texto de la persona no se guarda en ninguna edición');
    const [r] = await respuestasDe(p.aporte);
    assert.equal(r.texto, otra);
    assert.deepEqual((await ediciones(r.id)).map((e) => e.texto), [DEL_SITIO.respuesta, otra]);
    const busca = await db.query(`select id from comunidad.aporte where busqueda @@ comunidad.para_buscar(comunidad.busqueda_de('PE'), 'quien entró antes') and id = $1`, [p.aporte]);
    assert.equal(busca.rows.length, 1, 'la búsqueda encuentra el texto corregido');
  });

  test('una hora del sitio en el futuro queda en la de la base', async () => {
    const p = await recibir({ publicadaMs: Date.now() + 86_400_000 });
    assert.ok((await aporte(p.aporte)).publicado_en.getTime() <= Date.now());
  });

  test('una guía que no está en el catálogo, o un texto que no cumple, no se copia', async () => {
    assert.equal(await codigo(() => recibir({ ruta: '/blog/no-existe/' })), GUIA_DESCONOCIDA);
    assert.equal(await codigo(() => recibir({ pais: 'CO' })), GUIA_DESCONOCIDA);
    assert.equal(await codigo(() => recibir({ respuesta: 'Vea https://www.sunat.gob.pe para más.' })), TEXTO_CON_ENLACE);
    assert.equal(await codigo(() => recibir({ texto: 'Corta' })), TEXTO_INVALIDO);
    assert.equal(await codigo(() => recibir({ tambien: -1 })), CARGA_INVALIDA);
  });

  test('pide la firma del servicio sobre todo lo que recibe', async () => {
    const p = { id: randomUUID(), ...DEL_SITIO };
    const firma = firmar('comunidad_recibir_de_guia', camposDeRecibir(p));
    assert.equal(await codigo(() => recibir({ id: p.id, nombre: 'Otra' }, { firma })), FIRMA_INVALIDA);
    assert.equal(await codigo(() => recibir({ id: p.id, tambien: 4 }, { firma })), FIRMA_INVALIDA);
    assert.equal(await codigo(() => recibir({ id: p.id }, { firma: firmar('comunidad_publicar', camposDeRecibir(p)) })), FIRMA_INVALIDA);
  });

  test('lo que el sitio ya no publica sale de circulación, su texto a lo reservado, y no vuelve', async () => {
    const p = await recibir();
    await quitar(p.id);
    const q = await aporte(p.aporte);
    assert.notEqual(q.retirado_en, null);
    assert.equal(q.texto, null);
    assert.deepEqual((await filasDelHilo(p.aporte)).map((h) => h.esta_en_circulacion), [false]);
    assert.equal((await leer('select texto from comunidad.texto_retirado where aporte_id = $1', [p.aporte]))[0].texto, DEL_SITIO.texto);
    await quitar(p.id);
    await recibir({ id: p.id, publicadaMs: p.publicadaMs });
    assert.equal((await aporte(p.aporte)).texto, null, 'si el sitio la vuelve a publicar, la copia no la resucita');
    await quitar(randomUUID());
  });

  test('quitar pide la firma del servicio y solo quita lo copiado de una guía', async () => {
    const id = await cargar({ codigo: 'planilla-09' });
    const pregunta = randomUUID();
    assert.equal(await codigo(() => db.query('select comunidad.quitar_de_guia($1, $2, $3, $4, $5)',
      [pregunta, 'PE', ...firmar('comunidad_quitar_de_guia', [u(randomUUID()), t('PE')])])), FIRMA_INVALIDA);
    await quitar(id);
    assert.equal((await aporte(id)).retirado_en, null);
  });

  test('las dos puertas van firmadas para la aplicación, y no dentro de un negocio abierto', async () => {
    const { rows } = await leer(`
      select p.proname, p.prosecdef, r.rolname as dueno,
             has_function_privilege('coddvisor_app', p.oid, 'execute') as app
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace join pg_roles r on r.oid = p.proowner
      where n.nspname = 'comunidad' and p.proname in ('recibir_de_guia', 'quitar_de_guia', 'cargar_del_equipo') order by 1`).then((rows) => ({ rows }));
    assert.deepEqual(rows.map((r) => [r.proname, r.prosecdef, r.dueno, r.app]), [
      ['cargar_del_equipo', false, 'coddvisor_comunidad', false],
      ['quitar_de_guia', true, 'coddvisor_comunidad', true],
      ['recibir_de_guia', true, 'coddvisor_comunidad', true],
    ]);
  });
});
