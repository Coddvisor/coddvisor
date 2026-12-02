// Lo que deciden las pruebas de carga (herramientas/carga/revisar.js), sin k6:
// los datos de los escenarios y las metas, que ninguna máquina pase del freno
// del Worker, las sesiones, el destino, si una respuesta es de su negocio y el
// resumen. Y que el guion de k6 no se aparte del servicio ni baje código de afuera.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';

import { FRENOS } from '../../../aplicaciones/repartidor/configuracion.ts';
import { COOKIES } from '../../../aplicaciones/servicio/rutas/http.ts';
import { RUTAS as RUTAS_DEL_SERVICIO } from '../../../aplicaciones/servicio/rutas/rutas.ts';
import {
  COOKIE_DE_LA_SESION, METRICAS, PEDIDOS, RESULTADOS, RUTAS, TIPOS_DE_ESCENARIO, VARIABLES,
  etapaEn, leerEntorno, leerSesiones, negociosAjenos, opcionesDe, pedidosPorSegundoMasAlto, resumenDe,
  revisarComparacion, revisarEscenarios, revisarMetas, revisarNegocio, revisarNegocios, sesionDeLaVuelta, textoDelResumen,
} from '../revisar.js';

const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');
const ESCENARIOS = JSON.parse(leer('escenarios.json'));
const METAS = JSON.parse(leer('metas.json'));
const GUION = leer('carga.js');

const NEGOCIO_A = '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b';
const NEGOCIO_B = '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5c';
const SESIONES = [{ sesion: 'pase.de.prueba-a', negocio: NEGOCIO_A }, { sesion: 'pase.de.prueba-b', negocio: NEGOCIO_B }];
const entornoCon = (cambios) => ({
  [VARIABLES.escenario]: 'negocios',
  [VARIABLES.destino]: 'https://app.ejemplo.test',
  [VARIABLES.sesiones]: JSON.stringify(SESIONES),
  ...cambios,
});
const respuesta = (estado, cuerpo) => ({ estado, cuerpo: JSON.stringify(cuerpo) });

describe('los datos', () => {
  test('escenarios.json y metas.json tienen la forma que lee el guion', () => {
    assert.doesNotThrow(() => revisarEscenarios(ESCENARIOS));
    assert.doesNotThrow(() => revisarMetas(METAS));
  });

  test('ninguna máquina pasa del freno del Worker en /api', () => {
    const tope = FRENOS.api.pedidos / FRENOS.api.periodoS;
    for (const nombre of Object.keys(TIPOS_DE_ESCENARIO)) {
      assert.ok(pedidosPorSegundoMasAlto(nombre, ESCENARIOS[nombre]) <= tope, `«${nombre}» pasa de ${String(tope)} pedidos por segundo por máquina`);
    }
  });

  test('un escenario de más, uno que falta o un ritmo sin forma no corren', () => {
    assert.throws(() => revisarEscenarios({ ...ESCENARIOS, otro: ESCENARIOS.negocios }), /«otro» no es un escenario/);
    const { techo: _, ...sinTecho } = ESCENARIOS;
    assert.throws(() => revisarEscenarios(sinTecho), /falta el escenario «techo»/);
    assert.throws(() => revisarEscenarios({ ...ESCENARIOS, negocios: { ...ESCENARIOS.negocios, vueltasPorSegundo: 0 } }), /negocios: cada ritmo/);
    assert.throws(() => revisarEscenarios({ ...ESCENARIOS, techo: { ...ESCENARIOS.techo, etapas: [] } }), /techo: «etapas»/);
  });

  test('una meta es un número mayor que cero o null', () => {
    const conMeta = (p95Ms) => ({ ...METAS, tiempos: { ...METAS.tiempos, negocio: { p95Ms, p99Ms: null } } });
    assert.doesNotThrow(() => revisarMetas(conMeta(300)));
    assert.throws(() => revisarMetas(conMeta(0)), /negocio\.p95Ms/);
    assert.throws(() => revisarMetas(conMeta('300')), /negocio\.p95Ms/);
    assert.throws(() => revisarMetas({ ...METAS, fallidosMaximo: 1 }), /fallidosMaximo/);
  });
});

describe('las opciones de k6', () => {
  test('negocios: ritmo fijo, sus dos pedidos y ninguna respuesta ajena', () => {
    const o = opcionesDe('negocios', ESCENARIOS, METAS);
    const e = o.scenarios.negocios;
    assert.equal(e.executor, 'constant-arrival-rate');
    assert.equal(e.rate, ESCENARIOS.negocios.vueltasPorSegundo);
    assert.equal(e.duration, `${String(ESCENARIOS.negocios.duracionS)}s`);
    assert.equal(e.exec, 'trabajar');
    assert.deepEqual(o.thresholds[METRICAS.ajenas], ['rate==0']);
    // Sin meta, solo se mide: la condición siempre se cumple.
    assert.deepEqual(o.thresholds[`${METRICAS.tiempo}{nombre:negocio}`], ['max>=0']);
    assert.deepEqual(o.thresholds[`${METRICAS.tiempo}{nombre:negocios}`], ['max>=0']);
    assert.equal(o.thresholds[`${METRICAS.tiempo}{nombre:comparacion}`], undefined);
  });

  test('las metas de metas.json se vuelven condiciones de k6', () => {
    const metas = { tiempos: { ...METAS.tiempos, negocio: { p95Ms: 300, p99Ms: 800 } }, fallidosMaximo: 0.01 };
    const o = opcionesDe('negocios', ESCENARIOS, metas);
    assert.deepEqual(o.thresholds[`${METRICAS.tiempo}{nombre:negocio}`], ['p(95)<300', 'p(99)<800']);
    assert.deepEqual(o.thresholds[METRICAS.fallidos], ['rate<=0.01']);
  });

  test('comparacion: no usa cuentas, así que no mira respuestas ajenas', () => {
    const o = opcionesDe('comparacion', ESCENARIOS, METAS);
    assert.equal(o.scenarios.comparacion.exec, 'comparar');
    assert.equal(o.thresholds[METRICAS.ajenas], undefined);
  });

  test('techo: el ritmo sube por etapas y cada etapa guarda lo suyo', () => {
    const o = opcionesDe('techo', ESCENARIOS, METAS);
    const e = o.scenarios.techo;
    assert.equal(e.executor, 'ramping-arrival-rate');
    assert.deepEqual(e.stages, ESCENARIOS.techo.etapas.map((t) => ({ target: t.vueltasPorSegundo, duration: `${String(t.duracionS)}s` })));
    ESCENARIOS.techo.etapas.forEach((_, i) => {
      for (const m of [METRICAS.tiempo, METRICAS.fallidos, METRICAS.frenados]) assert.ok(o.thresholds[`${m}{etapa:${String(i + 1)}}`], `falta ${m} de la etapa ${String(i + 1)}`);
    });
  });

  test('la etapa sale de los segundos que lleva la prueba', () => {
    const etapas = [{ vueltasPorSegundo: 1, duracionS: 60 }, { vueltasPorSegundo: 2, duracionS: 30 }];
    assert.equal(etapaEn(etapas, 0), 1);
    assert.equal(etapaEn(etapas, 59.9), 1);
    assert.equal(etapaEn(etapas, 60), 2);
    assert.equal(etapaEn(etapas, 500), 2);
  });
});

describe('las sesiones y el destino', () => {
  test('lee la lista y deja los negocios en minúsculas', () => {
    const leidas = leerSesiones(JSON.stringify([{ sesion: 'abc', negocio: NEGOCIO_A.toUpperCase() }]));
    assert.deepEqual(leidas, [{ sesion: 'abc', negocio: NEGOCIO_A }]);
  });

  test('lo que no se entiende no corre, y el error nunca muestra una sesión', () => {
    const secreta = 'una-sesion-que-no-se-muestra';
    const casos = [
      undefined,
      '',
      'no es json',
      '[]',
      JSON.stringify({ sesion: secreta, negocio: NEGOCIO_A }),
      JSON.stringify([{ sesion: `${secreta}; otra=cosa`, negocio: NEGOCIO_A }]),
      JSON.stringify([{ sesion: secreta, negocio: 'no-es-un-id' }]),
      JSON.stringify([{ sesion: secreta, negocio: NEGOCIO_A }, { sesion: secreta, negocio: NEGOCIO_B }]),
      JSON.stringify([{ sesion: secreta, negocio: NEGOCIO_A }, { sesion: `${secreta}-2`, negocio: NEGOCIO_A }]),
    ];
    for (const texto of casos) {
      assert.throws(() => leerSesiones(texto), (e) => e instanceof Error && !e.message.includes(secreta));
    }
  });

  test('el destino es el origen del panel en https, o el modo de prueba de esta computadora', () => {
    for (const destino of ['https://app.coddvisor.com', 'http://localhost:8080', 'http://127.0.0.1:8080']) {
      assert.equal(leerEntorno(entornoCon({ [VARIABLES.destino]: destino }), ESCENARIOS).destino, destino);
    }
    for (const destino of [undefined, 'https://app.coddvisor.com/', 'https://app.coddvisor.com/api', 'http://app.coddvisor.com', 'https://localhost', 'http://localhost:8080/']) {
      assert.throws(() => leerEntorno(entornoCon({ [VARIABLES.destino]: destino }), ESCENARIOS), new RegExp(VARIABLES.destino));
    }
  });

  test('el escenario tiene que ser uno de los tres, y solo los de cuentas piden sesiones', () => {
    assert.throws(() => leerEntorno(entornoCon({ [VARIABLES.escenario]: 'otro' }), ESCENARIOS), new RegExp(VARIABLES.escenario));
    assert.throws(() => leerEntorno(entornoCon({ [VARIABLES.sesiones]: '' }), ESCENARIOS), new RegExp(VARIABLES.sesiones));
    const comparacion = leerEntorno(entornoCon({ [VARIABLES.escenario]: 'comparacion', [VARIABLES.sesiones]: '' }), ESCENARIOS);
    assert.deepEqual(comparacion.sesiones, []);
    assert.equal(comparacion.maquina, 1);
    assert.equal(leerEntorno(entornoCon({ [VARIABLES.maquina]: '3' }), ESCENARIOS).maquina, 3);
    assert.throws(() => leerEntorno(entornoCon({ [VARIABLES.maquina]: '0' }), ESCENARIOS), new RegExp(VARIABLES.maquina));
  });

  test('las cuentas se turnan, y las ajenas son las demás', () => {
    assert.deepEqual([0, 1, 2, 3].map((v) => sesionDeLaVuelta(SESIONES, v).negocio), [NEGOCIO_A, NEGOCIO_B, NEGOCIO_A, NEGOCIO_B]);
    assert.deepEqual([...negociosAjenos(SESIONES, SESIONES[0])], [NEGOCIO_B]);
  });
});

describe('si una respuesta es de su negocio', () => {
  test('comparacion: 401 «sin_sesion» está bien, 429 es el freno, lo demás falla', () => {
    assert.equal(revisarComparacion(respuesta(401, { error: 'sin_sesion' })), RESULTADOS.bien);
    assert.equal(revisarComparacion(respuesta(429, { error: 'demasiados_intentos' })), RESULTADOS.frenado);
    assert.equal(revisarComparacion(respuesta(403, { error: 'sin_repartidor' })), RESULTADOS.fallido);
    assert.equal(revisarComparacion(respuesta(500, { error: 'interno' })), RESULTADOS.fallido);
    assert.equal(revisarComparacion({ estado: 401, cuerpo: 'no es json' }), RESULTADOS.fallido);
  });

  test('negocio: el mismo que pidió está bien; otro es ajeno', () => {
    assert.equal(revisarNegocio(respuesta(200, { negocio: { id: NEGOCIO_A, nombre: 'A' } }), NEGOCIO_A), RESULTADOS.bien);
    assert.equal(revisarNegocio(respuesta(200, { negocio: { id: NEGOCIO_A.toUpperCase() } }), NEGOCIO_A), RESULTADOS.bien);
    assert.equal(revisarNegocio(respuesta(200, { negocio: { id: NEGOCIO_B } }), NEGOCIO_A), RESULTADOS.ajena);
    assert.equal(revisarNegocio(respuesta(200, {}), NEGOCIO_A), RESULTADOS.fallido);
    assert.equal(revisarNegocio(respuesta(401, { error: 'sin_sesion' }), NEGOCIO_A), RESULTADOS.fallido);
    assert.equal(revisarNegocio(respuesta(429, {}), NEGOCIO_A), RESULTADOS.frenado);
  });

  test('negocios: con el propio y sin ninguno de las otras cuentas', () => {
    const ajenos = new Set([NEGOCIO_B]);
    const lista = (...ids) => respuesta(200, { negocios: ids.map((id) => ({ id })), siguiente: null });
    assert.equal(revisarNegocios(lista(NEGOCIO_A), NEGOCIO_A, ajenos), RESULTADOS.bien);
    assert.equal(revisarNegocios(lista(NEGOCIO_A, NEGOCIO_B), NEGOCIO_A, ajenos), RESULTADOS.ajena);
    assert.equal(revisarNegocios(lista(NEGOCIO_B), NEGOCIO_A, ajenos), RESULTADOS.ajena);
    assert.equal(revisarNegocios(lista(), NEGOCIO_A, ajenos), RESULTADOS.fallido);
    assert.equal(revisarNegocios(respuesta(200, { negocios: 'no' }), NEGOCIO_A, ajenos), RESULTADOS.fallido);
    assert.equal(revisarNegocios(respuesta(429, {}), NEGOCIO_A, ajenos), RESULTADOS.frenado);
  });
});

describe('el resumen', () => {
  const tiempos = (med) => ({ type: 'trend', values: { med, 'p(95)': med * 2, 'p(99)': med * 3, max: med * 4, count: 10 } });
  const datos = {
    state: { testRunDurationMs: 61_400 },
    metrics: {
      [`${METRICAS.tiempo}{nombre:negocio}`]: { ...tiempos(100), thresholds: { 'p(95)<150': { ok: false } } },
      [`${METRICAS.tiempo}{nombre:negocios}`]: tiempos(120),
      [`${METRICAS.tiempo}{etapa:1}`]: tiempos(90),
      [METRICAS.fallidos]: { type: 'rate', values: { rate: 0.1, passes: 2, fails: 18 } },
      [`${METRICAS.fallidos}{etapa:1}`]: { type: 'rate', values: { rate: 0, passes: 0, fails: 18 } },
      [METRICAS.frenados]: { type: 'counter', values: { count: 3, rate: 0.05 } },
      [METRICAS.ajenas]: { type: 'rate', values: { rate: 0, passes: 0, fails: 20 }, thresholds: { 'rate==0': { ok: true } } },
    },
  };
  const escenarios = { ...ESCENARIOS, techo: { ...ESCENARIOS.techo, etapas: [{ vueltasPorSegundo: 1, duracionS: 60 }] } };
  const r = resumenDe(datos, { nombre: 'techo', destino: 'https://app.ejemplo.test', maquina: 2, escenarios });

  test('cuenta lo de cada resultado, los tiempos y lo que no se cumplió', () => {
    assert.equal(r.duracionS, 61);
    assert.deepEqual([r.bien, r.fallidos, r.frenados, r.ajenas], [18, 2, 3, 0]);
    assert.deepEqual(r.tiempos.negocio, { medianaMs: 100, p95Ms: 200, p99Ms: 300, maximoMs: 400, pedidos: 10 });
    assert.deepEqual(r.etapas[0], { etapa: 1, vueltasPorSegundo: 1, bien: 18, fallidos: 0, frenados: 0, tiempos: { medianaMs: 90, p95Ms: 180, p99Ms: 270, maximoMs: 360, pedidos: 10 } });
    assert.deepEqual(r.noSeCumplio, [{ metrica: `${METRICAS.tiempo}{nombre:negocio}`, condicion: 'p(95)<150' }]);
  });

  test('en palabras, sin el punto medio y sin ninguna sesión', () => {
    const texto = textoDelResumen(r);
    assert.match(texto, /Frenados por el Worker \(429\): 3\. Fallidos: 2\./);
    assert.match(texto, /No se cumplió:\n {2}tiempo_de_respuesta\{nombre:negocio\}: p\(95\)<150/);
    assert.ok(!texto.includes('\u00b7'));
    assert.ok(!JSON.stringify(r).includes('pase.de.prueba'));
  });
});

describe('el guion de k6', () => {
  test('pide las mismas rutas y manda la misma cookie que el servicio', () => {
    assert.equal(RUTAS.negocios, RUTAS_DEL_SERVICIO.negocios);
    assert.equal(RUTAS.negocio, RUTAS_DEL_SERVICIO.negocio);
    assert.equal(COOKIE_DE_LA_SESION, COOKIES.sesion);
  });

  test('tiene una función por cada tipo de escenario', () => {
    for (const { funcion } of Object.values(TIPOS_DE_ESCENARIO)) assert.match(GUION, new RegExp(`^export function ${funcion}\\(\\)`, 'm'));
    assert.match(GUION, /^export function handleSummary\(data\)/m);
    assert.deepEqual(Object.values(PEDIDOS).sort(), ['comparacion', 'negocio', 'negocios']);
  });

  test('no baja código de afuera: solo importa k6 y revisar.js, y solo abre sus datos', () => {
    const importa = [...GUION.matchAll(/ from '([^']+)';$/gm)].map((m) => m[1]);
    assert.equal(importa.length, (GUION.match(/^import /gm) ?? []).length, 'cada import dice de dónde viene');
    assert.deepEqual(importa.sort(), ['./revisar.js', 'k6/execution', 'k6/http', 'k6/metrics']);
    assert.deepEqual([...GUION.matchAll(/open\('([^']+)'\)/g)].map((m) => m[1]).sort(), ['./escenarios.json', './metas.json']);
    assert.ok(!/https?:\/\//.test(GUION.replace(/^\/\/.*$/gm, '')), 'el guion no nombra direcciones: el destino llega por una variable');
  });
});
