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
import { readdirSync, readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('../../../../', import.meta.url));
const leer = (camino) => readFileSync(`${RAIZ}${camino}`, 'utf8');
const sinComentarios = (texto) => texto.replace(/^\s*(#|\/\/).*$/gm, '');

/** Lo que no está en el repositorio: dependencias, lo que se arma, otras copias de trabajo y la copia del sitio. */
const AJENO = new Set(['node_modules', '.git', 'worktrees', 'dist', '.turbo', 'web']);
/** Toda configuración de Wrangler del repositorio, esté en la carpeta que esté. */
const configuraciones = (carpeta = '') =>
  loQueHay(carpeta).flatMap((e) => {
    if (e.isDirectory()) return AJENO.has(e.name) ? [] : configuraciones(`${carpeta}${e.name}/`);
    return /^wrangler\b.*\.(jsonc?|toml)$/.test(e.name) ? [`${carpeta}${e.name}`] : [];
  });
/** En GitHub, las carpetas sin permiso las cerró lo-que-lee.mjs: solo cierra las que no tienen ninguna configuración de Wrangler. */
function loQueHay(carpeta) {
  try {
    return readdirSync(`${RAIZ}${carpeta}`, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'EACCES' && process.env.CI === 'true') return [];
    throw error;
  }
}

const FLUJOS = readdirSync(`${RAIZ}.github/workflows`).filter((n) => /\.ya?ml$/.test(n));
const REAL = 'desplegar-talento-real.yml';
const texto = leer(`.github/workflows/${REAL}`);
const disparadores = texto.slice(texto.indexOf('\non:'), texto.indexOf('\npermissions:'));
const desplegar = texto.slice(texto.indexOf('\n  desplegar:'), texto.indexOf('\n  anotar:'));
const pasos = desplegar.split('\n      - ').slice(1);
const indice = (patron) => pasos.findIndex((p) => patron.test(p));
/** El primer paso que guarda o publica algo fuera de GitHub. */
const primerEfecto = () => indice(/supabase secrets set|supabase functions deploy|wrangler"? deploy(?! --dry-run)/);
const publicar = () => indice(/wrangler"? deploy .*--secrets-file/);

/** La guarda que se niega si vuelve la configuración de la maqueta: es lo único que la nombra. */
const GUARDA = /- name: La maqueta ya no se publica sola[\s\S]*?(?=\n {6}- |\n {6}# )/;

describe('RNF-SEG-01: el flujo que publica Talento', () => {
  test('corre al unir a main un cambio de lo que publica, o a mano', () => {
    // La lista exacta: cualquier otro disparador correría con github.ref = main.
    // Hasta el 17-dic-2026 era solo a mano (decisión 17 de R9); desde entonces
    // publica al unir, como el servicio y el repartidor (publicar-al-unir.md).
    assert.deepEqual([...disparadores.matchAll(/^ {2}([a-z_]+):/gm)].map((m) => m[1]), ['push', 'workflow_dispatch']);
    assert.match(disparadores, /^ {2}push:\n {4}branches: \[main\]\n {4}paths:\n/m);
  });

  test('publica solo desde main y en el entorno protegido «talento»', () => {
    assert.match(desplegar, /^ {4}if: github\.ref == 'refs\/heads\/main'$/m);
    assert.match(desplegar, /^ {4}environment: talento$/m);
  });

  test('revisa la vigencia antes de guardar o publicar algo, sin ver ningún secreto', () => {
    // Desde el 17-dic-2026 la hace sigue-vigente.mjs, como en el servicio y el
    // repartidor: si llegó a main otro cambio de lo que publica, los pasos
    // siguientes no corren y «anotar» cancela la corrida (sigue-vigente.test.mjs).
    const vigente = indice(/run: node herramientas\/desplegar\/sigue-vigente\.mjs desplegar-talento-real\.yml/);
    assert.ok(vigente >= 0, 'ningún paso compara la corrida con el main de hoy');
    assert.ok(primerEfecto() > vigente, 'algo se publica antes de revisar la vigencia');
    assert.ok(!pasos[vigente].includes('secrets.') && !pasos[vigente].includes('env:'));
  });

  test('ningún paso sigue después de un fallo ni se corre por su cuenta', () => {
    // «continue-on-error» deja pasar una revisión fallida; un «if:» de paso puede
    // publicar aunque las revisiones de antes hayan fallado.
    assert.doesNotMatch(sinComentarios(texto), /continue-on-error/);
    // El único «if:» de paso es la guarda de vigencia: sin always(), failure() ni
    // cancelled(), GitHub le suma success() y no corre después de un fallo.
    const condiciones = [...desplegar.matchAll(/^ {6}(?:- | {2})if: (.*)$/gm)].map((m) => m[1]);
    assert.ok(condiciones.length > 0);
    for (const condicion of condiciones) {
      assert.ok(condicion.startsWith("steps.vigente.outputs.publicar == 'true'"), condicion);
      assert.doesNotMatch(condicion, /always\(|failure\(|cancelled\(|\|\|/, condicion);
    }
  });

  test('cada secreto llega solo al paso que lo usa, y el token de Cloudflare solo al que publica', () => {
    // La lista exacta: un secreto de más en un paso que instala o construye lo
    // vería el código de terceros. Un paso nuevo con secretos se agrega aquí.
    const ven = Object.fromEntries(
      pasos
        .map((p) => [p.split('\n')[0].replace(/^name: /, ''), [...new Set([...p.matchAll(/secrets\.([A-Z_]+)/g)].map((m) => m[1]))].sort()])
        .filter(([, secretos]) => secretos.length > 0),
    );
    assert.deepEqual(ven, {
      'Comprobar que el proyecto está en sa-east-1': ['SUPABASE_ACCESS_TOKEN'],
      'Revisar que las llaves de la función ya estén en Supabase': ['SUPABASE_ACCESS_TOKEN'],
      'Revisar las llaves antes de publicar': ['CORREO_DE_CODIGOS_LLAVE', 'GOOGLE_CLIENTE_ID', 'GOOGLE_CLIENTE_SECRETO', 'TALENTO_REPARTIDOR_SECRETO'],
      // «trabajos» va antes de cambiar el secreto y «talento» después (22-dic-2026).
      'Desplegar la función trabajos, antes de tocar el secreto': ['SUPABASE_ACCESS_TOKEN'],
      'Guardar el secreto compartido y las llaves de Google en Supabase': ['CORREO_DE_CODIGOS_LLAVE', 'GOOGLE_CLIENTE_ID', 'GOOGLE_CLIENTE_SECRETO', 'SUPABASE_ACCESS_TOKEN', 'TALENTO_REPARTIDOR_SECRETO'],
      'Desplegar la función talento': ['SUPABASE_ACCESS_TOKEN'],
      'Publicar el Worker coddvisor-talento': ['CLOUDFLARE_API_TOKEN'],
    });
    assert.equal(pasos[publicar()].split('\n')[0], 'name: Publicar el Worker coddvisor-talento');
    // Ni al trabajo entero ni al flujo: un «env:» de arriba lo vería cada paso.
    assert.ok(!texto.slice(0, texto.indexOf('\n    steps:')).includes('secrets.'));
    assert.doesNotMatch(texto, /secrets\[|toJSON\(\s*secrets|secrets: inherit/, 'una forma de pedir secretos que esta lista no ve');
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

describe('RNF-SEG-01: la maqueta de Talento ya no se publica', () => {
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
    // El Worker lo arma construir-talento.ts: ninguna configuración escrita, en
    // ninguna carpeta, lleva su nombre ni sirve los archivos de la maqueta.
    for (const ruta of configuraciones()) {
      assert.doesNotMatch(leer(ruta), /coddvisor-talento|prototipos\/talento(?![-\w])/, ruta);
    }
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
