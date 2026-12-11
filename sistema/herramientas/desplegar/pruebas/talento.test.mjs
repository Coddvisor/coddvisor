// El flujo que publica Talento (.github/workflows/desplegar-talento.yml) sigue el
// mismo camino que el panel: solo desde main, en el entorno «base-real» (que no
// pide aprobación desde el 2-dic-2026), con la revisión de vigencia antes de tocar nada y
// con Wrangler del mismo candado. Decidido el 1-dic-2026: una sola ruta de
// publicación para todo el equipo, sin el armado automático de Cloudflare.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { rutasDelFlujo } from '../sigue-vigente.mjs';

const leer = (camino) => readFileSync(new URL(camino, import.meta.url), 'utf8');
const flujo = (nombre) => leer(`../../../../.github/workflows/${nombre}`);
const texto = flujo('desplegar-talento.yml');
const disparadores = texto.slice(texto.indexOf('\non:'), texto.indexOf('\npermissions:'));
const desplegar = texto.slice(texto.indexOf('\n  desplegar:'), texto.indexOf('\n  anotar:'));

describe('el flujo que publica Talento', () => {
  test('corre solo al unir a main lo que publica, o a mano', () => {
    // La lista exacta: cualquier otro disparador correría con github.ref = main.
    assert.deepEqual([...disparadores.matchAll(/^ {2}([a-z_]+):/gm)].map((m) => m[1]), ['push', 'workflow_dispatch']);
    const rutas = rutasDelFlujo(texto);
    for (const ruta of ['prototipos/talento/**', 'marca/**', 'sistema/diseno/medidas.css', '.github/workflows/desplegar-talento.yml']) {
      assert.ok(rutas.includes(ruta), `publica si cambia ${ruta}`);
    }
    assert.ok(rutas.includes('!**/*.md'), 'una guía sola no publica');
  });

  test('copia al armarse solo lo que vigila', () => {
    // Si empaquetar.py empieza a copiar algo de otra carpeta, ese cambio también
    // tiene que publicar Talento.
    const empaquetar = leer('../../../../prototipos/talento/empaquetar.py');
    const copiados = [...empaquetar.matchAll(/RAIZ \/ "([^"]+)"/g)].map((m) => m[1]);
    assert.ok(copiados.length > 0);
    const rutas = rutasDelFlujo(texto).filter((r) => !r.startsWith('!'));
    for (const archivo of copiados) {
      const vigilado = rutas.some((r) => (r.endsWith('/**') ? archivo.startsWith(r.slice(0, -2)) : archivo === r));
      assert.ok(vigilado, `${archivo} lo copia empaquetar.py y el flujo no lo vigila`);
    }
  });

  test('empaqueta cada archivo propio que pide la página', () => {
    // empaquetar.py copia una lista fija (PROPIOS). Un archivo que index.html
    // pide y no está en la lista falta en lo publicado: la página sale sin esos
    // estilos o sin esas pantallas, y aquí se veía bien.
    const empaquetar = leer('../../../../prototipos/talento/empaquetar.py');
    const propios = JSON.parse(empaquetar.match(/^PROPIOS = (\[.*\])$/m)[1]);
    const pagina = leer('../../../../prototipos/talento/index.html');
    const pedidos = [...pagina.matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => m[1]).filter((r) => !/^(https?:|#|data:|\.\.\/)/.test(r));
    assert.ok(pedidos.length > 0);
    for (const archivo of pedidos) assert.ok(propios.includes(archivo), `index.html pide ${archivo} y empaquetar.py no lo copia: agréguelo a PROPIOS`);
  });

  test('publica solo desde main, en el entorno protegido y después de revisar la vigencia', () => {
    assert.match(desplegar, /if: github\.ref == 'refs\/heads\/main'/);
    assert.match(desplegar, /environment: base-real/);
    const pasos = desplegar.split('\n      - ').slice(1);
    const indice = (patron) => pasos.findIndex((p) => patron.test(p));
    const vigente = indice(/run: node herramientas\/desplegar\/sigue-vigente\.mjs desplegar-talento\.yml\n/);
    assert.ok(vigente >= 0, 'revisa la vigencia con su propio archivo');
    assert.ok(!pasos[vigente].includes('secrets.') && !pasos[vigente].includes('env:'), 'esa revisión no ve ningún secreto');
    const publicar = indice(/wrangler" deploy --config wrangler\.jsonc'/);
    assert.ok(publicar > vigente, 'publica después de revisar la vigencia');
    assert.ok(indice(/deploy --dry-run/) > vigente && indice(/deploy --dry-run/) < publicar, 'ensaya sin publicar antes de publicar');
    const conToken = pasos.filter((p) => p.includes('secrets.'));
    assert.equal(conToken.length, 1, 'un solo paso ve el token de Cloudflare');
    assert.match(conToken[0], /secrets\.CLOUDFLARE_API_TOKEN/);
  });

  test('usa Wrangler del mismo candado que el panel', () => {
    assert.match(desplegar, /cp herramientas\/repartidor\/wrangler\/package\.json herramientas\/repartidor\/wrangler\/package-lock\.json/);
    assert.match(desplegar, /npm ci --ignore-scripts/);
  });

  test('publica el Worker de Talento, con la configuración de su carpeta', () => {
    const configuracion = leer('../../../../prototipos/talento/wrangler.jsonc');
    assert.match(configuracion, /"name": "coddvisor-talento"/);
    assert.match(configuracion, /"directory": "\.\/dist"/);
  });

  test('a una dirección que no existe le responde con la página de error', () => {
    // Sin esto, Cloudflare responde 404 con la página en blanco. La página la arma
    // empaquetar.py; cómo se ve, lo prueba pagina-de-error-de-talento.test.mjs.
    const configuracion = leer('../../../../prototipos/talento/wrangler.jsonc');
    assert.match(configuracion, /"not_found_handling": "404-page"/);
  });

  test('toda acción va fijada por su huella', () => {
    for (const [, accion] of texto.matchAll(/uses: (\S+)/g)) assert.match(accion, /@[0-9a-f]{40}$/, accion);
  });

  test('una publicación a la vez, sin cancelar a otra', () => {
    assert.match(texto, /concurrency:\n\s+group: talento\n\s+cancel-in-progress: false\n\s+queue: max\n/);
  });
});
