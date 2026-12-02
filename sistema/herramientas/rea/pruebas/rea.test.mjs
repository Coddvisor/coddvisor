// REA al día (herramientas/rea/rea.mjs): elegir la versión nueva, sacar su lista
// de destructivas, revisarla antes de escribir con ella y cambiar los dos archivos.

import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  ARCHIVOS, RAIZ, aplicar, armarLista, cambiarVersionEnMcp, compararVersiones, cuerpoDeLaSolicitud, diasDeEspera,
  diferencia, herramientasDestructivas, nodeCumple, pedirHerramientas, ultimaConEspera, validarListaNueva, versionFijada,
} from '../rea.mjs';

const FALSO = fileURLToPath(new URL('./servidor-falso.mjs', import.meta.url));
const falso = (modo) => ({ programa: [process.execPath, [FALSO, modo]], plazoMs: 10_000 });

// Una copia de los tres archivos que lee y escribe, para no tocar los del repositorio.
function copia() {
  const raiz = `${mkdtempSync(path.join(tmpdir(), 'rea-al-dia-'))}/`;
  for (const archivo of [ARCHIVOS.mcp, ARCHIVOS.lista, 'sistema/.npmrc']) {
    mkdirSync(path.dirname(path.join(raiz, archivo)), { recursive: true });
    cpSync(path.join(RAIZ, archivo), path.join(raiz, archivo));
  }
  return raiz;
}
const leerEn = (raiz, archivo) => readFileSync(path.join(raiz, archivo), 'utf8');

describe('qué versión se propone', () => {
  test('compara versiones por número, no por texto', () => {
    assert.ok(compararVersiones('6.10.1', '6.9.0') > 0);
    assert.ok(compararVersiones('7.0.0', '6.10.1') > 0);
    assert.equal(compararVersiones('7.0.0', '7.0.0'), 0);
    assert.throws(() => compararVersiones('latest', '7.0.0'));
    assert.throws(() => compararVersiones('^7.0.0', '7.0.0'));
  });

  test('la más nueva que ya esperó los días de sistema/.npmrc, sin versiones de prueba', () => {
    const tiempos = {
      created: '2026-01-01T00:00:00.000Z',
      modified: '2026-12-01T00:00:00.000Z',
      '6.9.0': '2026-11-12T00:00:00.000Z',
      '6.10.1': '2026-11-20T00:00:00.000Z',
      '7.1.0-beta.1': '2026-11-21T00:00:00.000Z',
      '7.0.0': '2026-11-30T00:00:00.000Z',
    };
    assert.equal(ultimaConEspera(tiempos, new Date('2026-12-02T00:00:00Z'), 7), '6.10.1');
    assert.equal(ultimaConEspera(tiempos, new Date('2026-12-07T00:00:00Z'), 7), '7.0.0');
    assert.equal(ultimaConEspera(tiempos, new Date('2026-11-13T00:00:00Z'), 7), null);
  });

  test('la espera sale de sistema/.npmrc, la misma regla de todo paquete del sistema', () => {
    assert.ok(diasDeEspera() >= 1, 'sistema/.npmrc debe pedir al menos un día de espera');
  });
});

describe('el Node que pide REA', () => {
  const rango = '^22.23.4 || ^24.22.1 || >=26.12.1';

  test('entiende ^, >= y la versión exacta, con alternativas', () => {
    for (const bien of ['24.22.1', '24.23.0', 'v24.23.0', '22.23.4', '22.30.0', '26.12.1', '27.0.0']) assert.equal(nodeCumple(bien, rango), true, bien);
    for (const mal of ['24.21.0', '23.9.0', '22.23.3', '25.1.0', '26.12.0']) assert.equal(nodeCumple(mal, rango), false, mal);
    assert.equal(nodeCumple('24.22.1', '24.22.1'), true);
  });

  test('con una forma que no entiende, no da nada por bueno', () => {
    assert.equal(nodeCumple('24.23.0', '~24.1.0'), null);
    assert.equal(nodeCumple('24.23.0', undefined), null);
  });
});

describe('la lista de destructivas', () => {
  test('toma solo las que REA marca con destructiveHint, ordenadas y sin repetir', () => {
    const lista = herramientasDestructivas([
      { name: 'open_binary', annotations: { destructiveHint: true } },
      { name: 'inspect_web_page', annotations: { destructiveHint: false } },
      { name: 'capture_browser_scenario', annotations: { destructiveHint: true } },
      { name: 'open_binary', annotations: { destructiveHint: true } },
      { name: 'search_guidance' },
    ]);
    assert.deepEqual(lista, ['capture_browser_scenario', 'open_binary']);
  });

  test('no acepta una lista vacía, sin destructivas o con un nombre raro', () => {
    assert.throws(() => herramientasDestructivas([]), /ninguna herramienta/);
    assert.throws(() => herramientasDestructivas([{ name: 'inspect_web_page' }]), /ninguna herramienta como destructiva/);
    assert.throws(() => herramientasDestructivas([{ name: 'rm -rf /', annotations: { destructiveHint: true } }]), /no se entiende/);
  });

  test('lo que llega del trabajo que corrió REA se revisa antes de escribir con ello', () => {
    const bien = { version: '7.1.0', node: '^24.22.1 || >=26.12.1', preguntan: ['a_b', 'c_d'] };
    assert.deepEqual(validarListaNueva(bien), []);
    assert.notDeepEqual(validarListaNueva({ ...bien, otra: 1 }), []);
    assert.notDeepEqual(validarListaNueva({ ...bien, version: 'latest' }), []);
    assert.notDeepEqual(validarListaNueva({ ...bien, version: '7.1.0"\nrm' }), []);
    assert.notDeepEqual(validarListaNueva({ ...bien, node: '>=24\n$(curl x)' }), []);
    assert.notDeepEqual(validarListaNueva({ ...bien, preguntan: [] }), []);
    assert.notDeepEqual(validarListaNueva({ ...bien, preguntan: ['c_d', 'a_b'] }), []);
    assert.notDeepEqual(validarListaNueva({ ...bien, preguntan: ['a_b', 'a_b'] }), []);
    assert.notDeepEqual(validarListaNueva({ ...bien, preguntan: ['a_b', '../x'] }), []);
    assert.notDeepEqual(validarListaNueva([bien]), []);
  });

  test('la lista del repositorio pasa la misma revisión y trae el Node que pide', () => {
    const { lista } = versionFijada();
    assert.deepEqual(validarListaNueva({ version: lista.version, node: lista.node, preguntan: lista.preguntan }), []);
  });

  test('dice qué se agrega y qué se quita', () => {
    assert.deepEqual(diferencia(['a', 'b'], ['b', 'c']), { agregadas: ['c'], quitadas: ['a'] });
  });
});

describe('arrancar REA para leer su lista', () => {
  test('saluda, pide la lista y la devuelve', async () => {
    const herramientas = await pedirHerramientas('1.2.3', falso('bien'));
    assert.deepEqual(herramientasDestructivas(herramientas), ['capture_browser_scenario', 'open_binary']);
  });

  test('si REA se cae, si no responde o si la lista viene en páginas, falla diciendo por qué', async () => {
    await assert.rejects(pedirHerramientas('1.2.3', falso('se-cae')), /terminó \(código 3\)/);
    await assert.rejects(pedirHerramientas('1.2.3', falso('paginas')), /varias páginas/);
    await assert.rejects(pedirHerramientas('1.2.3', { ...falso('mudo'), plazoMs: 300 }), /no respondió/);
  });

  test('no arranca nada con una versión que no es fija', () => {
    assert.throws(() => pedirHerramientas('latest', falso('bien')), /no fija/);
  });
});

describe('cambiar los dos archivos', () => {
  test('.mcp.json cambia solo la versión', () => {
    const texto = '{ "mcpServers": { "rea": { "command": "npx", "args": ["-y", "rea-agents@7.0.0", "mcp"] } } }';
    assert.equal(cambiarVersionEnMcp(texto, '7.1.0'), texto.replace('7.0.0', '7.1.0'));
    assert.throws(() => cambiarVersionEnMcp('{}', '7.1.0'), /0 veces/);
    assert.throws(() => cambiarVersionEnMcp(`${texto}"rea-agents@1.0.0"`, '7.1.0'), /2 veces/);
    assert.throws(() => cambiarVersionEnMcp(texto, 'latest'), /no fija/);
  });

  test('rea.json guarda el porqué y cambia la versión, la fuente, el Node y la lista', () => {
    const nueva = armarLista({ version: '7.0.0', fuente: 'x', por_que: 'el porqué', node: 'viejo', preguntan: ['a'] }, { version: '7.1.0', node: '>=24.22.1', preguntan: ['b'] });
    assert.deepEqual(Object.keys(nueva), ['version', 'fuente', 'por_que', 'node', 'preguntan']);
    assert.equal(nueva.por_que, 'el porqué');
    assert.match(nueva.fuente, /rea-agents@7\.1\.0/);
    assert.deepEqual([nueva.version, nueva.node, nueva.preguntan], ['7.1.0', '>=24.22.1', ['b']]);
  });

  test('aplica la versión nueva en los dos archivos, que siguen coincidiendo', () => {
    const raiz = copia();
    const antes = versionFijada(raiz).lista;
    const preguntan = [...antes.preguntan.slice(1), 'zz_nueva'].sort();
    const cambio = aplicar({ version: '99.0.0', node: '>=24.22.1', preguntan }, raiz);
    assert.deepEqual(cambio, { anterior: antes.version, nueva: '99.0.0', nodeAntes: antes.node, node: '>=24.22.1', agregadas: ['zz_nueva'], quitadas: [antes.preguntan[0]] });
    const despues = versionFijada(raiz);
    assert.equal(despues.version, '99.0.0');
    assert.deepEqual(despues.lista.preguntan, preguntan);
    assert.match(leerEn(raiz, ARCHIVOS.mcp), /"rea-agents@99\.0\.0"/);
  });

  test('con una lista que no pasa la revisión, no toca nada', () => {
    const raiz = copia();
    const [mcp, lista] = [leerEn(raiz, ARCHIVOS.mcp), leerEn(raiz, ARCHIVOS.lista)];
    assert.throws(() => aplicar({ version: '99.0.0', node: '>=24', preguntan: ['$(x)'] }, raiz), /no sirve/);
    assert.equal(leerEn(raiz, ARCHIVOS.mcp), mcp);
    assert.equal(leerEn(raiz, ARCHIVOS.lista), lista);
  });
});

describe('el texto de la solicitud', () => {
  const base = { anterior: '7.0.0', nueva: '7.1.0', nodeAntes: '^24.22.1', node: '^24.22.1', agregadas: [], quitadas: [] };

  test('dice en su línea que toca .claude/, las versiones y que no hay nada que decidir', () => {
    const texto = cuerpoDeLaSolicitud(base, 42, 7);
    assert.match(texto.split('\n')[0], /toca `\.claude\/`/);
    assert.match(texto, /de la versión 7\.0\.0 a la 7\.1\.0/);
    assert.match(texto, /compare\/rea-agents-7\.0\.0\.\.\.rea-agents-7\.1\.0/);
    assert.match(texto, /Nuevas, que la pared va a preguntar: ninguna/);
    assert.match(texto, /hace al menos 7 días/);
    assert.match(texto, /Nada: solo revisar y unir\./);
  });

  test('sigue las secciones de la plantilla de solicitud, en su orden', () => {
    const plantilla = readFileSync(path.join(RAIZ, '.github/pull_request_template.md'), 'utf8');
    const secciones = [...plantilla.matchAll(/^## (.+)$/gm)].map((m) => m[1]);
    assert.ok(secciones.length >= 5, 'no se leyeron las secciones de la plantilla');
    const texto = cuerpoDeLaSolicitud(base, 42, 7);
    const enElTexto = [...texto.matchAll(/^## (.+)$/gm)].map((m) => m[1]).filter((s) => secciones.includes(s));
    assert.deepEqual(enElTexto, secciones);
  });

  test('pide decidir si REA deja de marcar alguna o si pide otro Node', () => {
    const texto = cuerpoDeLaSolicitud({ ...base, agregadas: ['nueva_x'], quitadas: ['vieja_y'], node: '^24.30.0' }, 42, 7);
    assert.match(texto, /`nueva_x`/);
    assert.match(texto, /- \[ \] REA ya no marca como destructivas `vieja_y`/);
    assert.match(texto, /- \[ \] REA ahora pide Node `\^24\.30\.0` \(antes `\^24\.22\.1`\)/);
    assert.doesNotMatch(texto, /Nada: solo revisar y unir/);
  });
});

describe('REA para todos los que usan el repositorio', () => {
  test('settings.json aprueba el servidor «rea» de .mcp.json, y solo los que hay ahí', () => {
    const ajustes = JSON.parse(readFileSync(path.join(RAIZ, '.claude/settings.json'), 'utf8'));
    const servidores = Object.keys(JSON.parse(readFileSync(path.join(RAIZ, ARCHIVOS.mcp), 'utf8')).mcpServers);
    assert.ok(ajustes.enabledMcpjsonServers.includes('rea'));
    for (const nombre of ajustes.enabledMcpjsonServers) assert.ok(servidores.includes(nombre), `${nombre} no está en .mcp.json`);
  });

  test('npm run verificar avisa si el Node de la computadora no alcanza para REA', () => {
    const verificar = readFileSync(path.join(RAIZ, 'sistema/herramientas/verificar.mjs'), 'utf8');
    assert.match(verificar, /nodeCumple\(process\.versions\.node, rea\.node\) === false/);
  });
});
