// Las 94 preguntas de ejemplo, como quedan en la base después de la migración
// 20261129140000: cada una en su tema (y en su rubro, si lo nombra), con la
// respuesta del equipo sin elegir, sus guías en orden y la fecha de cada una.
// Y que volver a correr la migración no duplique nada.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, describe, test } from 'node:test';

import { readdirSync } from 'node:fs';
import { join } from 'node:path';

import { codigoDeRubro, ejemplosParaCargar, MIGRACIONES, ultimasCargas } from '../../herramientas/comunidad/armar-carga.mjs';
import { contenidoInicial } from '../../herramientas/comunidad/contenido-inicial.mjs';
import { guiasDelSitio } from '../../herramientas/comunidad/guias-del-sitio.mjs';
import { crearBase } from '../verificador/base.mjs';

// Las que la migración 20261130010000 corrigió (sunat-04, 08 y 10) o pasó a citar la guía del
// IGV verificada el 29-nov (sunat-09, finanzas-02 y 05): cada una con su segunda edición.
const CORREGIDAS_EL_29_NOV = ['sunat-04', 'sunat-08', 'sunat-09', 'sunat-10', 'finanzas-02', 'finanzas-05'];
// sunat-10 tiene una tercera: 20261201000000 le quitó el título del tema siguiente, que se había pegado al final.
const EDICIONES = (codigo) => (codigo === 'sunat-10' ? 3 : 2);

let db;
const filas = async (sql, parametros = []) => (await db.query(sql, parametros)).rows;

before(async () => { db = await crearBase(); });
after(async () => { await db.close(); });

describe('las preguntas de ejemplo en la base', () => {
  test('las corregidas el 29-nov tienen su segunda edición, con el texto de antes en lo reservado', async () => {
    const r = await filas(`
      select p.origen_clave as codigo, r.numero_de_edicion, (select count(*) from comunidad.edicion e where e.aporte_id = r.id)::int as ediciones
      from comunidad.aporte p join comunidad.aporte r on r.padre_id = p.id and r.origen_codigo = 'contenido_inicial'
      where p.origen_clave = any ($1) order by 1`, [CORREGIDAS_EL_29_NOV]);
    assert.deepEqual(r.map((x) => [x.codigo, x.numero_de_edicion, x.ediciones]), [...CORREGIDAS_EL_29_NOV].sort().map((c) => [c, EDICIONES(c), EDICIONES(c)]));
    // La primera edición guarda el texto que cargó 20261129140000, en lo reservado.
    const primera = readFileSync(join(MIGRACIONES, '20261129140000_comunidad_preguntas_de_ejemplo.sql'), 'utf8');
    const reservadas = await filas(`
      select p.origen_clave as codigo, e.texto from comunidad.edicion e
      join comunidad.aporte r on r.id = e.aporte_id join comunidad.aporte p on p.id = r.padre_id
      where p.origen_clave = any ($1) and e.numero = 1 order by 1`, [CORREGIDAS_EL_29_NOV]);
    assert.equal(reservadas.length, CORREGIDAS_EL_29_NOV.length);
    for (const x of reservadas) assert.ok(primera.includes(`'${x.texto.replaceAll("'", "''")}'`), x.codigo);
  });

  test('sunat-10 se lee sin el título pegado, y el texto que lo traía queda en lo reservado', async () => {
    const ediciones = await filas(`
      select e.numero, e.texto, r.texto as a_la_vista from comunidad.edicion e
      join comunidad.aporte r on r.id = e.aporte_id join comunidad.aporte p on p.id = r.padre_id
      where p.origen_clave = 'sunat-10' and r.origen_codigo = 'contenido_inicial' order by e.numero`);
    assert.equal(ediciones.length, 3);
    assert.match(ediciones[1].texto, /contador\. ### Inventario y compras/);
    assert.doesNotMatch(ediciones[0].a_la_vista, /[#`]/);
    assert.match(ediciones[0].a_la_vista, /31-dic-2027\. Revísela con su contador\.$/);
  });

  test('fuera de esas, ninguna respuesta de ejemplo cambió: siguen en su primera edición', async () => {
    const [r] = await filas(`
      select count(*)::int as n from comunidad.aporte p join comunidad.aporte r on r.padre_id = p.id and r.origen_codigo = 'contenido_inicial'
      where p.origen_codigo = 'contenido_inicial' and not (p.origen_clave = any ($1))
        and (r.numero_de_edicion <> 1 or p.numero_de_edicion <> 1)`, [CORREGIDAS_EL_29_NOV]);
    assert.equal(r.n, 0);
  });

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
      assert.equal(f.segundo_espacio_codigo, codigoDeRubro(p.rubro), f.codigo);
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

  test('cada respuesta tiene exactamente las guías del documento, en su orden y con su fecha', async () => {
    const textos = readdirSync(MIGRACIONES).filter((n) => n.endsWith('.sql')).sort().map((n) => readFileSync(join(MIGRACIONES, n), 'utf8'));
    const esperado = new Map(ejemplosParaCargar('PE', contenidoInicial(), guiasDelSitio(), textos).map((e) => [e.codigo, e.guias.map((g, i) => `${g}|${e.fechas[i] ?? ''}`)]));
    const enLaBase = await filas(`
      select p.origen_clave as codigo, array_agg(f.guia_codigo || '|' || coalesce(f.fecha_guia_verificada::text, '') order by f.orden) as fuentes
      from comunidad.aporte p
      join comunidad.aporte r on r.padre_id = p.id and r.origen_codigo = 'contenido_inicial'
      join comunidad.fuente f on f.aporte_id = r.id and f.numero_de_edicion = r.numero_de_edicion
      where p.origen_codigo = 'contenido_inicial' and p.tipo_codigo = 'pregunta'
      group by p.origen_clave`);
    assert.equal(enLaBase.length, 94);
    for (const f of enLaBase) assert.deepEqual(f.fuentes, esperado.get(f.codigo), f.codigo);
  });

  test('quedan a la vista, en las listas de su tema y de su rubro', async () => {
    const [r] = await filas(`
      select count(*)::int as n from comunidad.aporte a join comunidad.hilo h on h.raiz_id = a.id and h.espacio_codigo = a.segundo_espacio_codigo
      where a.origen_codigo = 'contenido_inicial' and a.segundo_espacio_codigo is not null and h.esta_en_circulacion`);
    assert.equal(r.n, 38);
  });

  test('quedan a la vista, en las listas de su tema', async () => {
    const [r] = await filas(`
      select count(*)::int as n from comunidad.hilo h join comunidad.aporte a on a.id = h.raiz_id
      where a.origen_codigo = 'contenido_inicial' and h.es_principal and h.esta_en_circulacion and h.espacio_codigo = a.espacio_codigo`);
    assert.equal(r.n, 94);
  });

  test('correr otra vez la última carga de cada una no agrega preguntas, respuestas, ediciones ni fuentes', async () => {
    const contar = async () => (await filas(`
      select (select count(*) from comunidad.aporte where origen_codigo = 'contenido_inicial')::int as aportes,
             (select count(*) from comunidad.edicion)::int as ediciones,
             (select count(*) from comunidad.fuente)::int as fuentes`))[0];
    const antes = await contar();
    // La última carga de cada una de las 94, como la base la tiene hoy, con el rol de la comunidad.
    const textos = readdirSync(MIGRACIONES).filter((n) => n.endsWith('.sql')).sort().map((n) => readFileSync(join(MIGRACIONES, n), 'utf8'));
    const lineas = [...ultimasCargas(textos).values()].map((x) => x.linea);
    assert.equal(lineas.length, 94);
    await db.exec(['grant coddvisor_comunidad to current_user with set true, inherit false;', 'set role coddvisor_comunidad;',
      ...lineas, 'reset role;', 'revoke coddvisor_comunidad from current_user;'].join('\n'));
    assert.deepEqual(await contar(), antes);
  });
});
