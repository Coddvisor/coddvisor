// Qué versión de Talento se publica (elegir-version.mjs): la más nueva de main en verde,
// sin ir nunca hacia atrás. Git es de verdad, en una carpeta temporal con un «GitHub» que
// es un repositorio local; las respuestas de GitHub se escriben aquí. Los casos son los del
// plan: arquitectura/funciones/2026-12-30-talento-publica-lo-mas-nuevo-en-verde/plan.md.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { devNull, tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';

import { anotarEleccion, elegirVersion } from '../elegir-version.mjs';
import { RUTAS_DE_TALENTO } from '../rutas-de-talento.mjs';
import { crearGit, rutasDelFlujo, rutasParaGit } from '../sigue-vigente.mjs';

const ARCHIVO = 'desplegar-talento-real.yml';
const FLUJO = `.github/workflows/${ARCHIVO}`;
const REPOSITORIO = 'Coddvisor/coddvisor';
const ENTORNO = 'talento-version';
const BOT = 'github-actions[bot]';

describe('lo que publica Talento', () => {
  test('RNF-PRO-05: la lista es la misma que arranca el flujo de hoy, y git la entiende', () => {
    const texto = readFileSync(new URL(`../../../../${FLUJO}`, import.meta.url), 'utf8');
    assert.deepEqual([...RUTAS_DE_TALENTO], rutasDelFlujo(texto));
    assert.doesNotThrow(() => rutasParaGit([...RUTAS_DE_TALENTO]));
  });
});

describe('la versión que se elige', () => {
  let carpeta;
  let remoto;
  let copia;
  const v = {};
  const entornoDeGit = {
    PATH: process.env.PATH,
    HOME: tmpdir(),
    GIT_CONFIG_GLOBAL: devNull,
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_AUTHOR_NAME: 'Prueba', GIT_AUTHOR_EMAIL: 'prueba@example.com',
    GIT_COMMITTER_NAME: 'Prueba', GIT_COMMITTER_EMAIL: 'prueba@example.com',
  };
  const enRemoto = (...argumentos) => {
    const r = spawnSync('git', argumentos, { cwd: remoto, encoding: 'utf8', env: entornoDeGit });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.trim();
  };
  const cambiar = (archivo, contenido) => {
    mkdirSync(path.dirname(path.join(remoto, archivo)), { recursive: true });
    writeFileSync(path.join(remoto, archivo), contenido);
    enRemoto('add', '-A');
    enRemoto('commit', '-q', '-m', `cambia ${archivo}`);
    return enRemoto('rev-parse', 'HEAD');
  };

  before(() => {
    carpeta = mkdtempSync(path.join(tmpdir(), 'elegir-version-'));
    remoto = path.join(carpeta, 'github');
    copia = path.join(carpeta, 'copia');
    mkdirSync(remoto);
    enRemoto('init', '-q', '-b', 'main');
    v.antes = cambiar(FLUJO, 'el flujo de antes');
    v.flujo = cambiar(FLUJO, 'el flujo nuevo');
    v.a = cambiar('aplicaciones/talento/a.ts', 'a');
    v.b = cambiar('modulos/empleo/b.ts', 'b');
    v.c = cambiar('aplicaciones/talento/c.ts', 'c');
    v.guia = cambiar('modulos/empleo/LEEME.md', 'una guía');
    v.gestion = cambiar('paquetes/base/migraciones-gestion/20270101000000_algo.sql', 'select 1;');
    v.base = cambiar('paquetes/base/migraciones-talento-comunidad/20270101000000_algo.sql', 'select 1;');
    // Una rama que nunca entró a main.
    enRemoto('switch', '-q', '-c', 'suelta', v.a);
    v.suelta = cambiar('aplicaciones/talento/suelta.ts', 'suelta');
    // Y una unión de esa rama, como las de GitHub: su commit queda dentro de la historia.
    enRemoto('switch', '-q', '-c', 'con-union', v.c);
    enRemoto('merge', '-q', '--no-ff', '-m', 'une la rama', 'suelta');
    v.union = enRemoto('rev-parse', 'HEAD');
    enRemoto('switch', '-q', 'main');
    const r = spawnSync('git', ['clone', '-q', remoto, copia], { encoding: 'utf8', env: entornoDeGit });
    assert.equal(r.status, 0, r.stderr);
  });
  after(() => rmSync(carpeta, { recursive: true, force: true }));

  let hora = 0;
  /** Una corrida de los cimientos; cada una empieza después de la anterior. */
  const corrida = (head_sha, conclusion = 'success', mas = {}) => {
    hora += 1;
    return {
      head_sha, conclusion, status: 'completed', event: 'push', head_branch: 'main', run_number: hora,
      run_started_at: new Date(Date.UTC(2026, 11, 30, 0, hora)).toISOString(),
      head_repository: { full_name: REPOSITORIO }, ...mas,
    };
  };
  const enCurso = (sha) => corrida(sha, null, { status: 'in_progress' });
  const anotacion = (sha, id = 1, login = BOT) => ({ id, sha, environment: ENTORNO, creator: { login } });

  /** Corre la herramienta con main en «punta» y lo que GitHub contestaría. */
  async function elegida({ punta = v.c, corridas, anotaciones = [], estado = 'success', estados, desde = copia, aMano = false, versionDelFlujo = v.flujo, pedir }) {
    const actual = enRemoto('rev-parse', 'main');
    enRemoto('update-ref', 'refs/heads/main', punta);
    try {
      return await elegirVersion({
        archivo: ARCHIVO, entorno: ENTORNO, nombre: 'Desplegar Talento real', repositorio: REPOSITORIO, versionDelFlujo, aMano,
        git: crearGit(desde, entornoDeGit), origen: remoto,
        pedir: pedir ?? (async (ruta) => {
          if (ruta.includes('/statuses')) return estados ?? (estado ? [{ state: estado, creator: { login: BOT } }] : []);
          if (ruta.includes('/deployments?')) return anotaciones;
          // GitHub filtra por la clase que se pide.
          const evento = /event=(\w+)/.exec(ruta)[1];
          return { workflow_runs: corridas.filter((c) => c.event === evento) };
        }),
      });
    } finally {
      enRemoto('update-ref', 'refs/heads/main', actual);
    }
  }

  test('RNF-PRO-01: la última de main en verde sale, también si nunca se anotó ninguna', async () => {
    const r = await elegida({ corridas: [corrida(v.a), corrida(v.b), corrida(v.c)] });
    assert.equal(r.version, v.c);
    assert.equal(r.recordatorio, null);
  });

  test('RNF-PRO-01: si la última se prueba, falló o se canceló, sale la anterior en verde', async () => {
    for (const ultima of [enCurso(v.c), corrida(v.c, 'failure'), corrida(v.c, 'cancelled'), corrida(v.c, 'timed_out')]) {
      assert.equal((await elegida({ corridas: [corrida(v.a), corrida(v.b), ultima] })).version, v.b);
    }
  });

  test('RNF-PRO-01: con tres uniones seguidas sale una intermedia, y después la última', async () => {
    const corridas = [corrida(v.a), corrida(v.b), enCurso(v.c)];
    const primera = await elegida({ corridas, anotaciones: [anotacion(v.a)] });
    assert.equal(primera.version, v.b);
    const segunda = await elegida({ corridas: [...corridas, corrida(v.c)], anotaciones: [anotacion(v.b, 2), anotacion(v.a, 1)] });
    assert.equal(segunda.version, v.c);
  });

  test('RNF-PRO-01: de una versión probada varias veces cuenta la última que terminó', async () => {
    assert.equal((await elegida({ corridas: [corrida(v.b), corrida(v.c, 'failure'), corrida(v.c)] })).version, v.c);
    assert.equal((await elegida({ corridas: [corrida(v.b), corrida(v.c), corrida(v.c, 'failure')] })).version, v.b);
    // La que todavía corre no tapa a la que ya pasó.
    assert.equal((await elegida({ corridas: [corrida(v.b), corrida(v.c), enCurso(v.c)] })).version, v.c);
    // Ni una que se canceló: no terminó de probar nada.
    assert.equal((await elegida({ corridas: [corrida(v.b), corrida(v.c), corrida(v.c, 'cancelled', { event: 'schedule' })] })).version, v.c);
    assert.equal((await elegida({ corridas: [corrida(v.b), corrida(v.c, 'failure'), corrida(v.c, 'cancelled')] })).version, v.b);
    // El orden lo da la hora, no el número: una vieja repetida es la más nueva.
    const nueva = corrida(v.c, 'success', { event: 'schedule', run_number: 900 });
    const repetida = corrida(v.c, 'failure', { run_number: 3 });
    assert.equal((await elegida({ corridas: [corrida(v.b), nueva, repetida] })).version, v.b);
  });

  test('RNF-PRO-01: la revisión diaria cuenta: si pasa, sale la versión cuyas pruebas se cancelaron; si falla, no', async () => {
    const diaria = (sha, conclusion) => corrida(sha, conclusion, { event: 'schedule' });
    assert.equal((await elegida({ corridas: [corrida(v.b), corrida(v.c, 'cancelled'), diaria(v.c, 'success')] })).version, v.c);
    assert.equal((await elegida({ corridas: [corrida(v.b), corrida(v.c), diaria(v.c, 'failure')] })).version, v.b);
  });

  test('RNF-PRO-01: nunca va hacia atrás, ni sola ni a mano', async () => {
    // Alguien repite las pruebas de la versión publicada: por un rato no está en verde.
    for (const aMano of [false, true]) {
      const r = await elegida({ corridas: [corrida(v.a), corrida(v.b), enCurso(v.c)], anotaciones: [anotacion(v.c)], aMano });
      assert.equal(r.version, null);
      assert.match(r.mensaje, /ir hacia atrás/);
    }
  });

  test('RNF-PRO-01: la que ya se intentó no se repite sola; a mano, sí', async () => {
    const caso = { corridas: [corrida(v.b), corrida(v.c)], anotaciones: [anotacion(v.c)], estado: 'failure' };
    const sola = await elegida(caso);
    assert.equal(sola.version, null);
    assert.match(sola.mensaje, /ya se intentó publicar/);
    assert.equal((await elegida({ ...caso, aMano: true })).version, v.c);
  });

  test('RNF-PRO-01: compara con la última anotada, venga la lista en el orden que venga', async () => {
    const lista = [anotacion(v.c, 2), anotacion(v.a, 1)];
    for (const anotaciones of [lista, lista.toReversed()]) {
      assert.match((await elegida({ corridas: [corrida(v.c)], anotaciones })).mensaje, /ya se intentó publicar/);
    }
  });

  test('RNF-PRO-01: si el último intento no salió bien, lo recuerda y dice cómo lanzarla', async () => {
    for (const estado of ['failure', 'in_progress', null]) {
      const r = await elegida({ punta: v.guia, corridas: [corrida(v.c), corrida(v.guia)], anotaciones: [anotacion(v.c)], estado });
      assert.equal(r.version, null);
      assert.match(r.recordatorio, new RegExp(v.c.slice(0, 7)));
      assert.match(r.recordatorio, /Desplegar Talento real → Run workflow, rama main/);
    }
    const bien = await elegida({ punta: v.guia, corridas: [corrida(v.c), corrida(v.guia)], anotaciones: [anotacion(v.c)] });
    assert.equal(bien.recordatorio, null);
  });

  test('RNF-PRO-05: una guía o algo solo de gestión no publica; lo de la base de Talento, sí', async () => {
    const con = (punta, mas) => elegida({ punta, corridas: [corrida(v.c), corrida(punta)], anotaciones: [anotacion(v.c)], ...mas });
    for (const punta of [v.guia, v.gestion]) {
      const r = await con(punta);
      assert.equal(r.version, null);
      assert.match(r.mensaje, /no cambió nada de lo que lleva Talento/);
      assert.equal((await con(punta, { aMano: true })).version, punta, 'a mano, siempre');
    }
    assert.equal((await con(v.base)).version, v.base);
  });

  test('RNF-PRO-01: con otro archivo del flujo no sale, ni a mano, y dice qué falta', async () => {
    for (const aMano of [false, true]) {
      const r = await elegida({ punta: v.flujo, corridas: [corrida(v.antes), enCurso(v.flujo)], aMano });
      assert.equal(r.version, null);
      assert.match(r.mensaje, /otro «desplegar-talento-real\.yml»/);
    }
  });

  test('RNF-PRO-01: si ninguna está en verde, no sale nada y lo dice', async () => {
    const r = await elegida({ corridas: [corrida(v.b, 'failure'), corrida(v.c, 'cancelled')] });
    assert.equal(r.version, null);
    assert.match(r.mensaje, /en verde/);
  });

  test('RNF-SEG-02: una versión en verde que no está en main no se elige', async () => {
    assert.equal((await elegida({ corridas: [corrida(v.b), corrida(v.suelta)] })).version, v.b);
    // Ni un commit suelto de una rama ya unida: solo lo que fue la punta de main.
    assert.equal((await elegida({ punta: v.union, corridas: [corrida(v.b), corrida(v.suelta)] })).version, v.b);
    assert.equal((await elegida({ punta: v.union, corridas: [corrida(v.b), corrida(v.union)] })).version, v.union);
  });

  test('RNF-SEG-02: no cuenta la corrida de una solicitud, de otra rama ni de la copia de otra persona', async () => {
    const pedidas = [];
    for (const mas of [{ event: 'pull_request' }, { head_branch: 'otra' }, { head_repository: { full_name: 'alguien/coddvisor' } }, { head_repository: null }]) {
      const corridas = [corrida(v.b), corrida(v.c, 'success', mas)];
      // GitHub sin filtrar, como si ignorara lo que se le pidió.
      const r = await elegida({ pedir: async (ruta) => {
        pedidas.push(ruta);
        return ruta.includes('/deployments?') ? [] : { workflow_runs: corridas };
      } });
      assert.equal(r.version, v.b, JSON.stringify(mas));
    }
    assert.ok(pedidas.filter((r) => r.includes('/runs?')).every((r) => /branch=main&event=(push|schedule)&/.test(r)));
  });

  test('RNF-SEG-02: una anotación que no escribió una corrida no cuenta', async () => {
    const corridas = [corrida(v.b), corrida(v.c)];
    // Una persona anota la última para que no salga nada: sale igual.
    assert.equal((await elegida({ corridas, anotaciones: [anotacion(v.c, 9, 'alguien'), anotacion(v.b, 1)] })).version, v.c);
    // Si ninguna es de una corrida, no se adivina: podría ir hacia atrás.
    await assert.rejects(elegida({ corridas, anotaciones: [anotacion(v.c, 9, 'alguien')] }), /ninguna la escribió una corrida.*administrador/);
    // GitHub puede poner de autor a la persona que lanzó la corrida, y decir aparte que fue una.
    const conPersona = { ...anotacion(v.c, 9, 'alguien'), performed_via_github_app: { slug: 'github-actions' } };
    const r = await elegida({ corridas: [corrida(v.b), enCurso(v.c)], anotaciones: [conPersona] });
    assert.match(r.mensaje, /ir hacia atrás/);
    // El estado que puso otra persona no tapa una falla.
    const estados = [{ state: 'success', creator: { login: 'alguien' } }, { state: 'failure', creator: { login: BOT } }];
    assert.ok((await elegida({ corridas, anotaciones: [anotacion(v.c)], estados })).recordatorio);
    // Y una de otro entorno, tampoco.
    assert.equal((await elegida({ corridas, anotaciones: [{ ...anotacion(v.c), environment: 'talento' }] })).version, v.c);
  });

  test('RNF-PRO-01: si algo no se puede leer, falla y no elige', async () => {
    const corridas = [corrida(v.c)];
    await assert.rejects(elegida({ pedir: async () => { throw new Error('GitHub respondió 502'); } }), /502/);
    await assert.rejects(elegida({ corridas: [] }), /vacía/);
    await assert.rejects(elegida({ pedir: async (r) => (r.includes('/deployments?') ? [] : {}) }), /no devolvió la lista/);
    await assert.rejects(elegida({ corridas, anotaciones: {} }), /no devolvió la lista/);
    await assert.rejects(elegida({ corridas, anotaciones: [anotacion(v.suelta)] }), /no está en la historia de main/);
    await assert.rejects(elegida({ corridas, versionDelFlujo: v.suelta }), /no está en la historia de main/);
    await assert.rejects(elegida({ corridas, versionDelFlujo: 'main' }), /GITHUB_WORKFLOW_SHA/);
    await assert.rejects(elegida({ corridas: [corrida(v.c, 'success', { run_started_at: null })] }), /cuándo empezó/);
    // Bajó solo la punta de main: no diría la verdad.
    const corto = path.join(carpeta, 'corto');
    assert.equal(spawnSync('git', ['clone', '-q', '--depth=1', `file://${remoto}`, corto], { env: entornoDeGit }).status, 0);
    await assert.rejects(elegida({ corridas: [corrida(v.b), enCurso(v.c)], desde: corto }), /fetch-depth: 0/);
  });
});

describe('lo que deja dicho', () => {
  const anotar = (eleccion, entorno) => {
    const escrito = {};
    anotarEleccion(eleccion, entorno, (archivo, texto) => { escrito[archivo] = (escrito[archivo] ?? '') + texto; });
    return escrito;
  };
  const entorno = { GITHUB_OUTPUT: 'salida', GITHUB_STEP_SUMMARY: 'resumen', GITHUB_ACTIONS: 'true' };

  test('RNF-PRO-01: la versión y si se publica, para los trabajos siguientes; y el resumen para quien mira', () => {
    const version = 'a'.repeat(40);
    assert.equal(anotar({ version, mensaje: 'Se publica.', recordatorio: null }, entorno).salida, `publicar=true\nversion=${version}\n`);
    const no = anotar({ version: null, mensaje: 'Nada nuevo.', recordatorio: 'Quedó una sin salir.' }, entorno);
    assert.equal(no.salida, 'publicar=false\nversion=\n');
    assert.equal(no.resumen, '**No se publica.** Nada nuevo.\n\nQuedó una sin salir.\n');
  });

  test('RNF-PRO-01: lo que contesta git cabe, también con una historia muy larga', () => {
    // 60,000 versiones son unos 2.4 MB; el tope de Node, si no se dice otro, es 1 MB.
    const git = crearGit(tmpdir(), { PATH: process.env.PATH, GIT_CONFIG_GLOBAL: devNull, GIT_CONFIG_NOSYSTEM: '1' });
    assert.equal(git(['-c', 'alias.largo=!head -c 2400000 /dev/zero | tr "\\0" a', 'largo']).length, 2_400_000);
  });

  test('RNF-PRO-01: en GitHub sin dónde dejar la salida, falla: nadie sabría por qué no se publicó', () => {
    assert.throws(() => anotar({ version: null, mensaje: '', recordatorio: null }, { GITHUB_ACTIONS: 'true' }), /GITHUB_OUTPUT/);
  });
});
