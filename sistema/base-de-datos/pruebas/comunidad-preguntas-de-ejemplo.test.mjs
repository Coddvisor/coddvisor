// Las 94 preguntas de ejemplo, como quedan en la base después de la migración
// 20261129140000: cada una en su tema (y en su rubro, si lo nombra), con la
// respuesta del equipo sin elegir, sus guías en orden y la fecha de cada una.
// Y que volver a correr la migración no duplique nada.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, describe, test } from 'node:test';

import { contenidoInicial } from '../../herramientas/comunidad/contenido-inicial.mjs';
import { crearBase } from '../verificador/base.mjs';

const MIGRACION = new URL('../migraciones/20261129140000_comunidad_preguntas_de_ejemplo.sql', import.meta.url);

let db;
const filas = async (sql, parametros = []) => (await db.query(sql, parametros)).rows;

before(async () => { db = await crearBase(); });
after(async () => { await db.close(); });

describe('las preguntas de ejemplo en la base', () => {
  test('están las 94, cada una con una sola respuesta del equipo, que no queda elegida', async () => {
    const [r] = await filas(`
      select count(*) filter (where a.tipo_codigo = 'pregunta')::int as preguntas,
             count(*) filter (where a.tipo_codigo = 'respuesta')::int as respuestas,
             count(*) filter (where a.tipo_codigo = 'pregunta' and e.id is not null)::int as elegidas
      from comunidad.aporte a left join comunidad.respuesta_elegida e on e.id = a.id
      where a.origen_codigo = 'contenido_inicial'`);
    assert.deepEqual(r, { preguntas: 94, respuestas: 94, elegidas: 0 });
  });

  test('cada una dice lo mismo que el documento, en su tema y en el rubro que nombra', async () => {
    const delDocumento = new Map(contenidoInicial().map((p) => [p.codigo, p]));
    const enLaBase = await filas(`
      select a.origen_clave as codigo, a.espacio_codigo, a.segundo_espacio_codigo, a.texto as pregunta, r.texto as respuesta
      from comunidad.aporte a join comunidad.aporte r on r.padre_id = a.id and r.origen_codigo = 'contenido_inicial'
      where a.origen_codigo = 'contenido_inicial' and a.tipo_codigo = 'pregunta'`);
    assert.equal(enLaBase.length, 94);
    for (const f of enLaBase) {
      const p = delDocumento.get(f.codigo);
      assert.ok(p !== undefined, f.codigo);
      assert.equal(f.espacio_codigo, p.tema, f.codigo);
      assert.equal(f.segundo_espacio_codigo !== null, p.rubro !== null, f.codigo);
      assert.equal(f.pregunta, p.pregunta, f.codigo);
      assert.equal(f.respuesta, p.respuesta, f.codigo);
    }
  });

  test('cada respuesta tiene sus guías en orden, y la que se verifica, una fecha en que se verificó', async () => {
    const [r] = await filas(`
      select count(distinct f.aporte_id)::int as con_fuentes,
             count(*) filter (where f.fecha_guia_verificada is null
                              and exists (select 1 from comunidad.guia_verificada v where v.pais_codigo = f.pais_codigo and v.guia_codigo = f.guia_codigo))::int as sin_fecha
      from comunidad.fuente f join comunidad.aporte a on a.id = f.aporte_id and a.numero_de_edicion = f.numero_de_edicion
      where a.origen_codigo = 'contenido_inicial'`);
    assert.deepEqual(r, { con_fuentes: 94, sin_fecha: 0 });
  });

  test('quedan a la vista, en las listas de su tema', async () => {
    const [r] = await filas(`
      select count(*)::int as n from comunidad.hilo h join comunidad.aporte a on a.id = h.raiz_id
      where a.origen_codigo = 'contenido_inicial' and h.es_principal and h.esta_en_circulacion and h.espacio_codigo = a.espacio_codigo`);
    assert.equal(r.n, 94);
  });

  test('correr la migración otra vez no agrega preguntas, respuestas, ediciones ni fuentes', async () => {
    const contar = async () => (await filas(`
      select (select count(*) from comunidad.aporte where origen_codigo = 'contenido_inicial')::int as aportes,
             (select count(*) from comunidad.edicion)::int as ediciones,
             (select count(*) from comunidad.fuente)::int as fuentes`))[0];
    const antes = await contar();
    // Sin las fechas del catálogo, que ya están y no se repiten: su clave lo impide.
    const sql = readFileSync(MIGRACION, 'utf8').replace(/insert into comunidad\.guia_verificada[\s\S]*?;\n/, '');
    await db.exec(sql);
    assert.deepEqual(await contar(), antes);
  });
});
