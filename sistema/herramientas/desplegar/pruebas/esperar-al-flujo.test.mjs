// La espera del repartidor al servicio del mismo cambio (esperar-al-flujo.mjs):
// sin aprobaciones (arquitectura/propuestas/publicar-al-unir.md), las pantallas
// nuevas no salen antes que la función que llaman.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';

import { ESPERA, crearPedir, esperarAlFlujo } from '../esperar-al-flujo.mjs';

const VERSION = 'a'.repeat(40);
const BASE = { archivo: 'desplegar-servicio.yml', version: VERSION, repositorio: 'Coddvisor/coddvisor', esteFlujo: 'Desplegar el repartidor' };
const corrida = (status, conclusion = null, extra = {}) => ({ name: 'Desplegar el servicio', run_number: 30, status, conclusion, created_at: '2026-12-02T23:00:00Z', html_url: 'https://github.com/Coddvisor/coddvisor/actions/runs/1', ...extra });

// Un GitHub de mentira: cada pedido devuelve la respuesta que sigue de la lista.
function github(respuestas) {
  const pedidos = [];
  return {
    pedidos,
    pedir: async (ruta) => {
      pedidos.push(ruta);
      const r = respuestas[Math.min(pedidos.length - 1, respuestas.length - 1)];
      if (r instanceof Error) throw r;
      return { workflow_runs: r };
    },
  };
}

// Un reloj que avanza solo cuando se duerme.
function tiempo() {
  let ahora = 0;
  const siestas = [];
  return { siestas, reloj: () => ahora, dormir: async (ms) => { siestas.push(ms); ahora += ms; } };
}

const sinAvisos = () => {};

describe('esperar al otro flujo del mismo cambio', () => {
  test('si el otro flujo no corre para esta versión, sigue sin esperar', async () => {
    const g = github([[]]);
    const t = tiempo();
    const r = await esperarAlFlujo({ ...BASE, pedir: g.pedir, ...t, avisar: sinAvisos });
    assert.equal(r.sigue, true);
    assert.equal(t.siestas.length, 0);
    assert.match(r.mensaje, /no toca lo que publica/);
  });

  test('pide solo las corridas de ese flujo para esta misma versión', async () => {
    const g = github([[]]);
    await esperarAlFlujo({ ...BASE, pedir: g.pedir, ...tiempo(), avisar: sinAvisos });
    assert.equal(g.pedidos[0], `/repos/Coddvisor/coddvisor/actions/workflows/desplegar-servicio.yml/runs?head_sha=${VERSION}&per_page=10`);
  });

  test('si el otro flujo está corriendo, espera hasta que publique, y entonces sigue', async () => {
    const g = github([[corrida('queued')], [corrida('in_progress')], [corrida('completed', 'success')]]);
    const t = tiempo();
    const r = await esperarAlFlujo({ ...BASE, pedir: g.pedir, ...t, avisar: sinAvisos });
    assert.equal(r.sigue, true);
    assert.equal(t.siestas.length, 2);
    assert.ok(t.siestas.every((ms) => ms === ESPERA.cadaS * 1000));
    assert.match(r.mensaje, /ya publicó/);
  });

  test('mira la corrida más nueva, si el otro flujo corrió más de una vez para esta versión', async () => {
    const vieja = corrida('completed', 'failure', { created_at: '2026-12-02T22:00:00Z', run_number: 29 });
    const nueva = corrida('completed', 'success', { created_at: '2026-12-02T23:00:00Z', run_number: 30 });
    const r = await esperarAlFlujo({ ...BASE, pedir: github([[vieja, nueva]]).pedir, ...tiempo(), avisar: sinAvisos });
    assert.equal(r.sigue, true);
  });

  test('si al otro lo reemplazó un cambio más nuevo (gris), sigue', async () => {
    const r = await esperarAlFlujo({ ...BASE, pedir: github([[corrida('completed', 'cancelled')]]).pedir, ...tiempo(), avisar: sinAvisos });
    assert.equal(r.sigue, true);
    assert.match(r.mensaje, /cancelled/);
  });

  test('si el otro falló, no publica y dice qué hacer', async () => {
    const g = github([[corrida('completed', 'failure')]]);
    await assert.rejects(
      esperarAlFlujo({ ...BASE, pedir: g.pedir, ...tiempo(), avisar: sinAvisos }),
      (e) => /terminó en «failure»/.test(e.message) && /No se publicó «Desplegar el repartidor»/.test(e.message) && /Run workflow/.test(e.message),
    );
  });

  test('si el otro no termina a tiempo, no publica', async () => {
    const t = tiempo();
    await assert.rejects(
      esperarAlFlujo({ ...BASE, pedir: github([[corrida('in_progress')]]).pedir, ...t, avisar: sinAvisos }),
      (e) => new RegExp(`no terminó en ${ESPERA.hastaMin} minutos`).test(e.message),
    );
    assert.ok(t.reloj() >= ESPERA.hastaMin * 60_000);
  });

  test('si GitHub falla un rato, vuelve a preguntar; si no vuelve a tiempo, dice por qué', async () => {
    const corte = new Error('GitHub respondió 503');
    const r = await esperarAlFlujo({ ...BASE, pedir: github([corte, [corrida('completed', 'success')]]).pedir, ...tiempo(), avisar: sinAvisos });
    assert.equal(r.sigue, true);
    await assert.rejects(
      esperarAlFlujo({ ...BASE, pedir: github([corte]).pedir, ...tiempo(), avisar: sinAvisos }),
      (e) => /GitHub respondió 503/.test(e.message),
    );
  });

  test('lo que no se arregla esperando (un permiso que falta) se dice ya, sin esperar', async () => {
    const t = tiempo();
    const sinPermiso = Object.assign(new Error('GitHub respondió 403'), { definitivo: true });
    await assert.rejects(
      esperarAlFlujo({ ...BASE, pedir: github([sinPermiso]).pedir, ...t, avisar: sinAvisos }),
      (e) => /GitHub respondió 403/.test(e.message) && /No se publicó/.test(e.message),
    );
    assert.equal(t.siestas.length, 0);
  });

  test('una versión o un flujo con otra forma no llegan a GitHub', async () => {
    const g = github([[]]);
    await assert.rejects(esperarAlFlujo({ ...BASE, version: 'main', pedir: g.pedir, ...tiempo(), avisar: sinAvisos }));
    await assert.rejects(esperarAlFlujo({ ...BASE, archivo: '../x.yml', pedir: g.pedir, ...tiempo(), avisar: sinAvisos }));
    assert.equal(g.pedidos.length, 0);
  });
});

describe('cómo le pide a GitHub', () => {
  const respuesta = (status, cabeceras = {}) => ({ ok: status < 300, status, headers: new Headers(cabeceras), json: async () => ({ workflow_runs: [] }) });
  const pedirCon = (r, token = 'token-de-la-corrida') => {
    const pedidos = [];
    return { pedidos, pedir: crearPedir({ api: 'https://api.github.com', token, traer: async (url, opciones) => { pedidos.push({ url, opciones }); return r; } }) };
  };

  test('lee con el token de la corrida, y devuelve lo que contesta GitHub', async () => {
    const { pedidos, pedir } = pedirCon(respuesta(200));
    assert.deepEqual(await pedir('/repos/a/b/actions/workflows/x.yml/runs'), { workflow_runs: [] });
    assert.equal(pedidos[0].url, 'https://api.github.com/repos/a/b/actions/workflows/x.yml/runs');
    assert.equal(pedidos[0].opciones.headers.authorization, 'Bearer token-de-la-corrida');
    assert.equal(pedidos[0].opciones.method, undefined, 'solo lee');
  });

  test('GitHub caído o el cupo agotado es pasajero; cualquier otro error, definitivo', async () => {
    const definitivo = async (r) => {
      try {
        await pedirCon(r).pedir('/x');
      } catch (e) {
        return e.definitivo;
      }
      throw new Error('no falló');
    };
    assert.equal(await definitivo(respuesta(503)), false);
    assert.equal(await definitivo(respuesta(429)), false);
    assert.equal(await definitivo(respuesta(403, { 'x-ratelimit-remaining': '0' })), false);
    assert.equal(await definitivo(respuesta(403, { 'retry-after': '60' })), false);
    assert.equal(await definitivo(respuesta(403, { 'x-ratelimit-remaining': '900' })), true);
    assert.equal(await definitivo(respuesta(404)), true);
    assert.equal(await definitivo(respuesta(401)), true);
  });
});

describe('el flujo del repartidor espera al servicio', () => {
  const flujo = readFileSync(new URL('../../../../.github/workflows/desplegar-repartidor.yml', import.meta.url), 'utf8');
  const inicio = flujo.indexOf('\n  esperar-al-servicio:\n');
  const espera = flujo.slice(inicio, flujo.indexOf('\n  revisar:\n'));
  const desplegar = flujo.slice(flujo.indexOf('\n  desplegar:\n'), flujo.indexOf('\n  anotar:\n'));

  test('publica solo después de que el servicio de esta misma versión termine', () => {
    assert.ok(inicio > 0 && espera.length > 0, 'el trabajo «esperar-al-servicio» va antes de «revisar»');
    assert.match(espera, /\n {8}run: node herramientas\/desplegar\/esperar-al-flujo\.mjs desplegar-servicio\.yml\n/);
    assert.match(espera, /\n {4}if: github\.ref == 'refs\/heads\/main'\n/);
    assert.match(desplegar, /\n {4}needs: \[revisar, esperar-al-servicio\]\n/, 'desplegar espera la revisión y al servicio');
  });

  test('aparte, fuera del entorno y sin secretos: solo lee las corridas con el token de la corrida', () => {
    assert.match(espera, /\n {10}GH_TOKEN: \$\{\{ github\.token \}\}\n/);
    assert.ok(!/environment:|secrets\.|vars\./.test(espera), 'no ve el entorno, sus secretos ni sus variables');
    assert.match(espera, /\n {4}permissions:\n {6}contents: read\n {6}actions: read\n {4}[a-z]/, 'solo leer');
    assert.ok(!/npm (ci|install|run)/.test(espera), 'no instala ni corre nada del sistema');
  });

  test('el trabajo dura más que la espera más larga', () => {
    const minutos = Number(/\n {4}timeout-minutes: (\d+)\n/.exec(espera)?.[1]);
    assert.ok(minutos >= ESPERA.hastaMin + 5, `timeout-minutes ${minutos}: la espera puede durar ${ESPERA.hastaMin} minutos, y antes hay que bajar el repositorio`);
  });
});

// Talento espera a sus migraciones de otro modo («todas»): no solo las de su
// versión. Si un cambio con una migración (A) y otro solo de código que la usa
// (B) se unen seguidos, B no tiene migraciones propias, pero no puede publicar
// antes de que termine la de A. Y una migración cancelada no deja la base al día:
// no publica (revisión de concurrencia del 17-dic-2026).
describe('esperar a todas las corridas del otro flujo en main («todas»)', () => {
  const TODAS = { ...BASE, archivo: 'migraciones-talento.yml', esteFlujo: 'Desplegar Talento real', todas: true };
  const migracion = (status, conclusion, numero, extra = {}) => corrida(status, conclusion, { name: 'Migraciones de Talento', run_number: numero, head_sha: 'b'.repeat(40), ...extra });

  test('pide las corridas de main, de cualquier versión', async () => {
    const g = github([[]]);
    await esperarAlFlujo({ ...TODAS, pedir: g.pedir, ...tiempo(), avisar: sinAvisos });
    assert.equal(g.pedidos[0], '/repos/Coddvisor/coddvisor/actions/workflows/migraciones-talento.yml/runs?branch=main&per_page=20');
  });

  test('si nunca corrió en main, sigue sin esperar', async () => {
    const r = await esperarAlFlujo({ ...TODAS, pedir: github([[]]).pedir, ...tiempo(), avisar: sinAvisos });
    assert.equal(r.sigue, true);
  });

  test('espera a la migración de otra versión que todavía corre, y sigue cuando termina bien', async () => {
    const g = github([
      [migracion('in_progress', null, 8), migracion('completed', 'success', 7)],
      [migracion('completed', 'success', 8), migracion('completed', 'success', 7)],
    ]);
    const t = tiempo();
    const r = await esperarAlFlujo({ ...TODAS, pedir: g.pedir, ...t, avisar: sinAvisos });
    assert.equal(r.sigue, true);
    assert.equal(t.siestas.length, 1);
  });

  test('espera a cualquiera que no terminó, aunque la más nueva ya terminó', async () => {
    const g = github([
      [migracion('completed', 'success', 9), migracion('queued', null, 8)],
      [migracion('completed', 'success', 9), migracion('completed', 'success', 8)],
    ]);
    const t = tiempo();
    await esperarAlFlujo({ ...TODAS, pedir: g.pedir, ...t, avisar: sinAvisos });
    assert.equal(t.siestas.length, 1);
  });

  for (const conclusion of ['cancelled', 'failure', 'skipped', 'timed_out']) {
    test(`si la última migración terminó en «${conclusion}», no publica: la base puede no estar al día`, async () => {
      const g = github([[migracion('completed', conclusion, 9), migracion('completed', 'success', 8)]]);
      await assert.rejects(esperarAlFlujo({ ...TODAS, pedir: g.pedir, ...tiempo(), avisar: sinAvisos }), /No se publicó «Desplegar Talento real»/);
    });
  }

  test('una falla vieja no frena si después una migración terminó bien', async () => {
    const g = github([[migracion('completed', 'success', 9), migracion('completed', 'failure', 8)]]);
    const r = await esperarAlFlujo({ ...TODAS, pedir: g.pedir, ...tiempo(), avisar: sinAvisos });
    assert.equal(r.sigue, true);
  });
});

describe('el flujo de Talento espera a sus migraciones', () => {
  const flujo = readFileSync(new URL('../../../../.github/workflows/desplegar-talento-real.yml', import.meta.url), 'utf8');
  const espera = flujo.slice(flujo.indexOf('\n  esperar-a-las-migraciones:\n'), flujo.indexOf('\n  desplegar:\n'));
  const desplegar = flujo.slice(flujo.indexOf('\n  desplegar:\n'), flujo.indexOf('\n  anotar:\n'));
  const arriba = flujo.slice(0, flujo.indexOf('\njobs:'));

  test('espera a todas las migraciones de main, no solo las de su versión', () => {
    assert.match(espera, /\n {8}run: node herramientas\/desplegar\/esperar-al-flujo\.mjs migraciones-talento\.yml --todas\n/);
    assert.match(desplegar, /\n {4}needs: esperar-a-las-migraciones\n/);
  });

  test('la espera no hace fila con las migraciones: la fila «talento-real» es solo del trabajo que publica', () => {
    // Las migraciones, el padrón y la preparación usan la misma fila. Si fuera de
    // todo el flujo, la espera haría fila detrás de las migraciones a las que
    // espera, y las dos se trabarían hasta el tiempo límite.
    assert.doesNotMatch(arriba, /^concurrency:/m);
    assert.doesNotMatch(espera, /concurrency:/);
    assert.match(desplegar, /\n {4}concurrency:\n {6}group: talento-real\n {6}cancel-in-progress: false\n {6}queue: max\n/);
  });

  test('aparte, fuera del entorno y sin secretos, y dura más que la espera más larga', () => {
    assert.ok(!/environment:|secrets\.|vars\./.test(espera));
    assert.match(espera, /\n {4}permissions:\n {6}contents: read\n {6}actions: read\n {4}[a-z]/);
    assert.ok(Number(/\n {4}timeout-minutes: (\d+)\n/.exec(espera)?.[1]) >= ESPERA.hastaMin + 5);
  });
});
