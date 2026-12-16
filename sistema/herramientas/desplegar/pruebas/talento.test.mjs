// RNF-SEG-01: el flujo que publica talento.coddvisor.com
// (.github/workflows/desplegar-talento-real.yml). Solo desde main, en un
// entorno protegido, con la vigencia revisada antes de tocar nada, un solo paso
// con el token de Cloudflare, las acciones fijadas por su huella y una
// publicación a la vez.
//
// La maqueta (prototipos/talento) se publicaba en el mismo Worker hasta la
// ronda R9 (T48, decisión 17 del plan). Ya no la publica nada: una publicación
// suya pondría los datos de ejemplo encima de la web real.

import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('../../../../', import.meta.url));
const leer = (camino) => readFileSync(`${RAIZ}${camino}`, 'utf8');
const sinComentarios = (texto) => texto.replace(/^\s*(#|\/\/).*$/gm, '');

const FLUJOS = readdirSync(`${RAIZ}.github/workflows`).filter((n) => /\.ya?ml$/.test(n));
const REAL = 'desplegar-talento-real.yml';
const texto = leer(`.github/workflows/${REAL}`);
const disparadores = texto.slice(texto.indexOf('\non:'), texto.indexOf('\npermissions:'));
const desplegar = texto.slice(texto.indexOf('\n  desplegar:'));
const pasos = desplegar.split('\n      - ').slice(1);
const indice = (patron) => pasos.findIndex((p) => patron.test(p));
/** El primer paso que guarda o publica algo fuera de GitHub. */
const primerEfecto = () => indice(/supabase secrets set|supabase functions deploy|wrangler"? deploy(?! --dry-run)/);
const publicar = () => indice(/wrangler"? deploy .*--secrets-file/);

/** La guarda que se niega si vuelve la configuración de la maqueta: es lo único que la nombra. */
const GUARDA = /- name: La maqueta ya no se publica sola[\s\S]*?(?=\n {6}- |\n {6}# )/;

describe('el flujo que publica Talento', () => {
  test('corre solo a mano', () => {
    // La lista exacta: cualquier otro disparador correría con github.ref = main.
    assert.deepEqual([...disparadores.matchAll(/^ {2}([a-z_]+):/gm)].map((m) => m[1]), ['workflow_dispatch']);
  });

  test('publica solo desde main y en el entorno protegido «talento»', () => {
    assert.match(desplegar, /^ {4}if: github\.ref == 'refs\/heads\/main'$/m);
    assert.match(desplegar, /^ {4}environment: talento$/m);
  });

  test('revisa la vigencia antes de guardar o publicar algo, sin ver ningún secreto', () => {
    const vigente = indice(/git ls-remote[^\n]*refs\/heads\/main/);
    assert.ok(vigente >= 0, 'ningún paso compara la corrida con el main de hoy');
    assert.ok(pasos[vigente].includes('GITHUB_SHA'));
    assert.ok(primerEfecto() > vigente, 'algo se publica antes de revisar la vigencia');
    assert.ok(!pasos[vigente].includes('secrets.') && !pasos[vigente].includes('env:'));
  });

  test('un solo paso ve el token de Cloudflare: el que publica, y no ve otro secreto', () => {
    const conToken = pasos.filter((p) => p.includes('secrets.CLOUDFLARE_API_TOKEN'));
    assert.equal(conToken.length, 1, 'un solo paso ve el token de Cloudflare');
    assert.equal(pasos.indexOf(conToken[0]), publicar());
    assert.deepEqual([...conToken[0].matchAll(/secrets\.([A-Z_]+)/g)].map((m) => m[1]), ['CLOUDFLARE_API_TOKEN']);
    // Ni al trabajo entero ni al flujo: un «env:» de arriba lo vería cada paso.
    assert.ok(!texto.slice(0, texto.indexOf('\n    steps:')).includes('secrets.'));
  });

  test('ensaya sin publicar, sin secretos, antes de publicar', () => {
    const ensayo = indice(/wrangler"? deploy --dry-run/);
    assert.ok(ensayo >= 0 && ensayo < publicar());
    assert.ok(!pasos[ensayo].includes('secrets.'));
  });

  test('usa Wrangler del mismo candado que el panel, sin correr programas al instalarse', () => {
    assert.match(desplegar, /cp sistema\/herramientas\/repartidor\/wrangler\/package\.json sistema\/herramientas\/repartidor\/wrangler\/package-lock\.json/);
    assert.match(desplegar, /npm ci --ignore-scripts/);
  });

  test('comprueba al final que la dirección responde la web real, con «noindex»', () => {
    const comprobar = pasos.at(-1);
    assert.match(comprobar, /x-robots-tag: noindex/i);
    assert.match(comprobar, /data-producto="talento"/);
    assert.match(comprobar, /! grep -qi 'prototipo'/);
    assert.ok(!comprobar.includes('secrets.'));
  });

  test('toda acción va fijada por su huella', () => {
    const acciones = [...texto.matchAll(/uses: (\S+)/g)];
    assert.ok(acciones.length > 0);
    for (const [, accion] of acciones) assert.match(accion, /@[0-9a-f]{40}$/, accion);
  });

  test('una publicación a la vez, sin cancelar a otra', () => {
    assert.match(texto, /concurrency:\n\s+group: talento-real\n\s+cancel-in-progress: false\n\s+queue: max\n/);
  });
});

describe('la maqueta de Talento ya no se publica', () => {
  test('no queda ninguna configuración de Wrangler en la carpeta de la maqueta', () => {
    const configuraciones = readdirSync(`${RAIZ}prototipos/talento`).filter((n) => /^wrangler\b.*\.(jsonc?|toml)$/.test(n));
    assert.deepEqual(configuraciones, []);
  });

  test('ningún flujo nombra la maqueta ni la arma', () => {
    for (const nombre of FLUJOS) {
      let flujo = leer(`.github/workflows/${nombre}`);
      if (nombre === REAL) flujo = flujo.replace(GUARDA, '');
      assert.doesNotMatch(sinComentarios(flujo), /prototipos\/talento(?![-\w])|empaquetar\.py/, nombre);
    }
  });

  test('solo el flujo real publica el Worker «coddvisor-talento»', () => {
    for (const nombre of FLUJOS.filter((n) => n !== REAL)) {
      assert.doesNotMatch(sinComentarios(leer(`.github/workflows/${nombre}`)), /coddvisor-talento|construir-talento/, nombre);
    }
    // El Worker lo arma construir-talento.ts: ninguna configuración escrita lleva su nombre.
    const escritas = ['prototipos', 'sistema/aplicaciones', 'sistema/herramientas', 'aplicaciones']
      .filter((carpeta) => existsSync(`${RAIZ}${carpeta}`))
      .flatMap((carpeta) => readdirSync(`${RAIZ}${carpeta}`, { recursive: true }).map((n) => `${carpeta}/${n}`))
      .filter((ruta) => !ruta.includes('node_modules') && /(^|\/)wrangler[^/]*\.(jsonc?|toml)$/.test(ruta));
    for (const ruta of escritas) assert.doesNotMatch(leer(ruta), /coddvisor-talento/, ruta);
  });

  test('el flujo real se niega si vuelve la configuración de la maqueta', () => {
    const guarda = indice(/prototipos\/talento\/wrangler\.jsonc/);
    assert.ok(guarda >= 0, 'ningún paso revisa que la maqueta no vuelva');
    assert.ok(guarda < primerEfecto());
    assert.match(pasos[guarda], /exit 1/);
    assert.ok(!pasos[guarda].includes('secrets.'));
  });
});

// La maqueta se sigue armando (pagina-de-error-de-talento.test.mjs la abre como
// la serviría un servidor de archivos fijos): que no le falte ninguno.
describe('el armado de la maqueta', () => {
  test('empaqueta cada archivo propio que pide la página', () => {
    const empaquetar = leer('prototipos/talento/empaquetar.py');
    const propios = JSON.parse(empaquetar.match(/^PROPIOS = (\[.*\])$/m)[1]);
    const pagina = leer('prototipos/talento/index.html');
    const pedidos = [...pagina.matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => m[1]).filter((r) => !/^(https?:|#|data:|\.\.\/)/.test(r));
    assert.ok(pedidos.length > 0);
    for (const archivo of pedidos) assert.ok(propios.includes(archivo), `index.html pide ${archivo} y empaquetar.py no lo copia: agréguelo a PROPIOS`);
  });
});
