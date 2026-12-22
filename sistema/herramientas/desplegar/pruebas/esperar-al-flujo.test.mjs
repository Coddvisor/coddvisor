// La espera del repartidor al servicio del mismo cambio (esperar-al-flujo.mjs):
// sin aprobaciones (arquitectura/propuestas/publicar-al-unir.md), las pantallas
// nuevas no salen antes que la función que llaman.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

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

/** El bloque de un trabajo del flujo: desde su nombre hasta el trabajo siguiente. */
function trabajo(flujo, nombre) {
  const desde = flujo.indexOf(`\n  ${nombre}:\n`);
  if (desde < 0) return '';
  const resto = flujo.slice(desde);
  const siguiente = resto.slice(1).search(/\n {2}[a-z][\w-]*:\n/);
  return siguiente < 0 ? resto : resto.slice(0, siguiente + 2);
}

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

// Talento espera además a «Cimientos del monorepo» de su misma versión, y solo
// sigue si terminó en verde («en verde»). El 22-dic-2026 publicó #598 y #608 con
// main en rojo: solo esperaba a sus migraciones. A diferencia de la espera sin
// opción, una corrida cancelada o saltada no deja seguir: lo que sale tiene que
// haber pasado la revisión. Y como los cimientos corren en cada unión a main,
// si su corrida todavía no aparece, espera.
describe('esperar a que el otro flujo termine en verde en esta misma versión («en verde»)', () => {
  const EN_VERDE = { ...BASE, archivo: 'cimientos.yml', otroFlujo: 'Cimientos del monorepo', esteFlujo: 'Desplegar Talento real', enVerde: true };
  const cimientos = (status, conclusion = null, extra = {}) => corrida(status, conclusion, { name: 'Cimientos del monorepo', head_sha: VERSION, event: 'push', head_branch: 'main', ...extra });

  test('pide solo la corrida que dejó la unión a main de esta misma versión', async () => {
    const g = github([[cimientos('completed', 'success')]]);
    await esperarAlFlujo({ ...EN_VERDE, pedir: g.pedir, ...tiempo(), avisar: sinAvisos });
    assert.equal(g.pedidos[0], `/repos/Coddvisor/coddvisor/actions/workflows/cimientos.yml/runs?head_sha=${VERSION}&event=push&branch=main&per_page=10`);
  });

  // Revisión del 22-dic-2026: GitHub devuelve por su commit también las
  // corridas de una solicitud o de una corrida a mano en otra rama. Una en verde
  // tapaba la de la unión en rojo, y una de un repositorio ajeno que espera
  // aprobación frenaba. Aquí el GitHub de mentira no filtra: devuelve todo.
  test('solo cuenta la corrida de la unión a main: una de una solicitud o de otra rama, con el mismo commit, no la tapa', async () => {
    const union = (conclusion) => cimientos('completed', conclusion, { run_number: 30 });
    const solicitud = (conclusion) => cimientos('completed', conclusion, { run_number: 31, event: 'pull_request', head_branch: 'claude/otra-rama' });
    await assert.rejects(
      esperarAlFlujo({ ...EN_VERDE, pedir: github([[union('failure'), solicitud('success')]]).pedir, ...tiempo(), avisar: sinAvisos }),
      /«Cimientos del monorepo» #30 terminó en «failure»/,
    );
    const r = await esperarAlFlujo({ ...EN_VERDE, pedir: github([[union('success'), solicitud('action_required')]]).pedir, ...tiempo(), avisar: sinAvisos });
    assert.equal(r.sigue, true);
    const aMano = cimientos('completed', 'success', { run_number: 32, event: 'workflow_dispatch', head_branch: 'rea/al-dia-7.1.0' });
    const t = tiempo();
    const espera = await esperarAlFlujo({ ...EN_VERDE, pedir: github([[aMano], [aMano, union('success')]]).pedir, ...t, avisar: sinAvisos });
    assert.match(espera.mensaje, /#30 terminó en verde/);
    assert.equal(t.siestas.length, 1, 'la corrida a mano en otra rama no cuenta: espera la de la unión');
  });

  test('pregunta cada minuto: una espera larga no gasta el cupo de pedidos del token, que es de todo el repositorio', () => {
    assert.ok(3600 / ESPERA.cadaSEnVerde <= 60, `cada ${ESPERA.cadaSEnVerde} s son ${3600 / ESPERA.cadaSEnVerde} pedidos por hora; el cupo es de 1.000 por hora para todas las corridas`);
  });

  test('espera mientras corre, y sigue cuando termina en verde', async () => {
    const g = github([[cimientos('queued')], [cimientos('in_progress')], [cimientos('completed', 'success')]]);
    const t = tiempo();
    const r = await esperarAlFlujo({ ...EN_VERDE, pedir: g.pedir, ...t, avisar: sinAvisos });
    assert.equal(r.sigue, true);
    assert.equal(t.siestas.length, 2);
    assert.ok(t.siestas.every((ms) => ms === ESPERA.cadaSEnVerde * 1000), 'pregunta cada minuto, no cada 20 segundos');
    assert.match(r.mensaje, /«Cimientos del monorepo» #30 terminó en verde/);
  });

  for (const conclusion of ['failure', 'cancelled', 'skipped', 'timed_out', 'startup_failure']) {
    test(`si terminó en «${conclusion}», no publica y lo dice, con su enlace y qué hacer`, async () => {
      const g = github([[cimientos('completed', conclusion)]]);
      await assert.rejects(
        esperarAlFlujo({ ...EN_VERDE, pedir: g.pedir, ...tiempo(), avisar: sinAvisos }),
        (e) => e.message.split('\n')[0].includes(`«Cimientos del monorepo» #30 terminó en «${conclusion}»`)
          && /No se publicó «Desplegar Talento real»/.test(e.message.split('\n')[0])
          && e.message.includes('https://github.com/Coddvisor/coddvisor/actions/runs/1')
          && /Qué hacer: .*cambio más nuevo.*no haga nada.*vuelva a correr.*lance una corrida nueva: .*Run workflow, rama main/.test(e.message),
      );
    });
  }

  test('cuenta la corrida más nueva de esta versión: la que se volvió a correr', async () => {
    const vieja = (conclusion) => cimientos('completed', conclusion, { run_number: 29 });
    const nueva = (conclusion) => cimientos('completed', conclusion, { run_number: 30 });
    const sigue = await esperarAlFlujo({ ...EN_VERDE, pedir: github([[vieja('failure'), nueva('success')]]).pedir, ...tiempo(), avisar: sinAvisos });
    assert.equal(sigue.sigue, true);
    await assert.rejects(
      esperarAlFlujo({ ...EN_VERDE, pedir: github([[vieja('success'), nueva('failure')]]).pedir, ...tiempo(), avisar: sinAvisos }),
      /terminó en «failure»/,
    );
  });

  test('si su corrida todavía no aparece, la espera y lo dice: los cimientos corren en cada unión a main', async () => {
    const g = github([[], [cimientos('in_progress')], [cimientos('completed', 'success')]]);
    const t = tiempo();
    const avisos = [];
    const r = await esperarAlFlujo({ ...EN_VERDE, pedir: g.pedir, ...t, avisar: (a) => avisos.push(a) });
    assert.equal(r.sigue, true);
    assert.equal(t.siestas.length, 2);
    assert.match(avisos[0] ?? '', /Esperando a que «Cimientos del monorepo» corra para esta versión \(aaaaaaa\)/);
  });

  test('si su corrida no aparece, o no termina, a tiempo, no publica', async () => {
    const nunca = tiempo();
    await assert.rejects(
      esperarAlFlujo({ ...EN_VERDE, pedir: github([[]]).pedir, ...nunca, avisar: sinAvisos }),
      (e) => new RegExp(`«Cimientos del monorepo» no corrió para esta versión en ${ESPERA.hastaMin} minutos`).test(e.message) && /No se publicó/.test(e.message),
    );
    assert.ok(nunca.reloj() >= ESPERA.hastaMin * 60_000);
    await assert.rejects(
      esperarAlFlujo({ ...EN_VERDE, pedir: github([[cimientos('in_progress')]]).pedir, ...tiempo(), avisar: sinAvisos }),
      (e) => new RegExp(`no terminó en ${ESPERA.hastaMin} minutos`).test(e.message) && /No se publicó/.test(e.message),
    );
  });

  // Revisión del 22-dic-2026: si lo que falla es leer GitHub, los cimientos no
  // fallaron, y decir «vuelva a correr esa revisión» mandaba a otro lado.
  test('si no puede leer GitHub, no publica y dice qué hacer con eso, no con los cimientos', async () => {
    const sinPermiso = Object.assign(new Error('GitHub respondió 403: ¿tiene el trabajo el permiso «actions: read»?'), { definitivo: true });
    await assert.rejects(
      esperarAlFlujo({ ...EN_VERDE, pedir: github([sinPermiso]).pedir, ...tiempo(), avisar: sinAvisos }),
      (e) => /^No se pudo leer en GitHub las corridas de «Cimientos del monorepo»/.test(e.message)
        && /^Qué hacer: .*permiso «actions: read».*vuelva a correr esta corrida/.test(e.message.split('\n')[1] ?? '')
        && !/termine en verde en main/.test(e.message),
    );
    await assert.rejects(
      esperarAlFlujo({ ...EN_VERDE, pedir: github([new Error('GitHub respondió 503')]).pedir, ...tiempo(), avisar: sinAvisos }),
      (e) => new RegExp(`durante ${ESPERA.hastaMin} minutos`).test(e.message) && /vuelva a correr esta corrida/.test(e.message) && !/termine en verde en main/.test(e.message),
    );
  });

  test('«todas» y «en verde» no van juntas: no llega a GitHub', async () => {
    const g = github([[cimientos('completed', 'success')]]);
    await assert.rejects(esperarAlFlujo({ ...EN_VERDE, todas: true, pedir: g.pedir, ...tiempo(), avisar: sinAvisos }), /no van juntas/);
    assert.equal(g.pedidos.length, 0);
  });
});

// Lo que corre el flujo de verdad: la orden con su opción. Sin GITHUB_SHA se
// detiene antes de llegar a GitHub, así que esto no sale de la computadora.
describe('la orden', () => {
  const guion = fileURLToPath(new URL('../esperar-al-flujo.mjs', import.meta.url));
  const correr = (...argumentos) => spawnSync(process.execPath, [guion, ...argumentos], { encoding: 'utf8', env: { PATH: process.env.PATH } });

  test('entiende --en-verde y --todas, y se detiene sin la versión de la corrida', () => {
    for (const opcion of ['--en-verde', '--todas']) {
      const r = correr('cimientos.yml', opcion);
      assert.equal(r.status, 1, opcion);
      assert.match(r.stdout, /^::error::La versión de esta corrida \(GITHUB_SHA\)/m, opcion);
    }
  });

  test('cualquier otra opción se rechaza y dice cuáles hay', () => {
    const r = correr('cimientos.yml', '--verde');
    assert.equal(r.status, 1);
    assert.match(r.stdout, /^::error::No se entiende «--verde»\. Las opciones son --todas y --en-verde\./m);
  });
});

describe('el flujo de Talento espera a sus migraciones', () => {
  const flujo = readFileSync(new URL('../../../../.github/workflows/desplegar-talento-real.yml', import.meta.url), 'utf8');
  const espera = trabajo(flujo, 'esperar-a-las-migraciones');
  const desplegar = trabajo(flujo, 'desplegar');
  const arriba = flujo.slice(0, flujo.indexOf('\njobs:'));

  test('espera a todas las migraciones de main, no solo las de su versión', () => {
    assert.match(espera, /\n {8}run: node herramientas\/desplegar\/esperar-al-flujo\.mjs migraciones-talento\.yml --todas\n/);
    assert.match(desplegar, /\n {4}needs: \[esperar-a-los-cimientos, esperar-a-las-migraciones\]\n/);
  });

  // Revisión del 22-dic-2026: a la par de los cimientos, el visto bueno de las
  // migraciones quedaba hasta una hora antes de publicar.
  test('mira las migraciones después de los cimientos: justo antes de publicar', () => {
    assert.match(espera, /\n {4}needs: esperar-a-los-cimientos\n/);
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

// La espera a los cimientos va como la de las migraciones: aparte, sin secretos
// y fuera de la fila «talento-real». Mira solo su misma versión, y solo sigue
// con verde.
describe('el flujo de Talento espera a que los cimientos de su versión terminen en verde', () => {
  const flujo = readFileSync(new URL('../../../../.github/workflows/desplegar-talento-real.yml', import.meta.url), 'utf8');
  const espera = trabajo(flujo, 'esperar-a-los-cimientos');
  const desplegar = trabajo(flujo, 'desplegar');

  test('publica solo después de que «Cimientos del monorepo» de esta misma versión termine en verde', () => {
    assert.notEqual(espera, '', 'falta el trabajo «esperar-a-los-cimientos»');
    assert.match(espera, /\n {8}run: node herramientas\/desplegar\/esperar-al-flujo\.mjs cimientos\.yml --en-verde\n/);
    assert.match(espera, /\n {4}if: github\.ref == 'refs\/heads\/main'\n/);
    assert.match(desplegar, /\n {4}needs: \[esperar-a-los-cimientos, esperar-a-las-migraciones\]\n/);
    assert.ok(!/continue-on-error/.test(espera), 'una espera que falla no se da por buena');
  });

  // Revisión del 22-dic-2026: en una racha de uniones, cada corrida esperaba a
  // sus cimientos ocupando una máquina y preguntando a GitHub, y al final la
  // cancelaba sigue-vigente.mjs igual. Ahora la espera más nueva cancela la de
  // antes, que queda en gris.
  test('la espera más nueva cancela la de una corrida anterior, en su propia fila y no en «talento-real»', () => {
    assert.match(espera, /\n {4}concurrency:\n {6}group: talento-espera-a-los-cimientos-\$\{\{ github\.ref \}\}\n {6}cancel-in-progress: true\n/);
    assert.ok(!/group: talento-real/.test(espera));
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
