// Qué cambios dejan pasar la revisión del sistema sin correrla (lo-que-lee.mjs).
// La lista se cuida sola: en GitHub, antes de una corrida completa se apartan los
// archivos que dice que no se leen, y lo que los leyera fallaría ahí mismo.

import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { hayQueRevisar, seLee } from './lo-que-lee.mjs';

const PROGRAMA = fileURLToPath(new URL('lo-que-lee.mjs', import.meta.url));

describe('qué lee la revisión del sistema', () => {
  test('lo que no se lee: el monorepo nuevo, sus planes y los documentos de Talento', () => {
    for (const ruta of [
      'aplicaciones/talento/src/app.tsx',
      'modulos/caja/index.ts',
      'paquetes/ui-web/src/boton.tsx',
      'paquetes/paises/pe/index.ts',
      'herramientas/reparto.ts',
      'arquitectura/talento/rondas/r9/plan.md',
      'arquitectura/funciones/LEEME.md',
      'pnpm-lock.yaml',
      'turbo.json',
    ]) assert.equal(seLee(ruta), false, ruta);
  });

  test('lo que sí se lee, y todo lo que nadie nombró: ante la duda se revisa', () => {
    for (const ruta of [
      'sistema/package.json',
      'sistema/aplicaciones/servicio/index.ts',
      'paquetes/base/bases.ts',
      'paquetes/paises/pe/cv.json',
      'paquetes/textos/catalogo/es-PE/talento.json',
      'paquetes/tokens/generado/variables.css',
      'prototipos/talento/app.js',
      'marca/colores.css',
      '.github/workflows/cimientos.yml',
      '.claude/settings.json',
      'arquitectura/bases/06-antes-de-unir.md',
      'arquitectura/talento-otra.md',
      'package.json',
      'carpeta-nueva/algo.ts',
    ]) assert.equal(seLee(ruta), true, ruta);
  });

  test('una configuración de Wrangler se lee esté donde esté (desplegar/pruebas/talento.test.mjs)', () => {
    for (const ruta of ['aplicaciones/talento/wrangler.jsonc', 'modulos/x/wrangler.toml', 'arquitectura/talento/wrangler.prueba.json']) {
      assert.equal(seLee(ruta), true, ruta);
    }
  });

  test('se revisa si un solo archivo se lee, o si no se sabe qué cambió', () => {
    assert.equal(hayQueRevisar(['aplicaciones/a.ts', 'herramientas/b.ts']), false);
    assert.equal(hayQueRevisar(['aplicaciones/a.ts', 'sistema/b.ts']), true);
    assert.equal(hayQueRevisar([]), true);
  });
});

describe('en un repositorio de verdad', () => {
  /** Un repositorio con dos cambios: el segundo es el de la solicitud. */
  function repositorio(cambio) {
    const raiz = mkdtempSync(path.join(tmpdir(), 'lo-que-lee-'));
    const git = (...a) => execFileSync('git', ['-c', 'user.name=x', '-c', 'user.email=x@x', '-c', 'commit.gpgsign=false', ...a], { cwd: raiz, stdio: ['ignore', 'pipe', 'ignore'] });
    const poner = (ruta) => {
      mkdirSync(path.dirname(path.join(raiz, ruta)), { recursive: true });
      writeFileSync(path.join(raiz, ruta), 'x');
    };
    git('init', '-q');
    for (const ruta of ['sistema/a.ts', 'aplicaciones/t/a ñ.ts', 'aplicaciones/t/wrangler.jsonc', 'modulos/x/y.ts']) poner(ruta);
    git('add', '-A');
    git('commit', '-qm', 'uno');
    cambio({ git, poner });
    git('add', '-A');
    git('commit', '-qm', 'dos');
    return raiz;
  }
  const correr = (raiz, orden, env = {}) => spawnSync('node', [PROGRAMA, orden], { cwd: raiz, encoding: 'utf8', env: { ...process.env, CI: '', ...env } });

  test('«decidir» compara la unión con main y responde para GitHub', () => {
    const casos = [
      ['corre=no', ({ poner }) => poner('aplicaciones/t/b.ts')],
      ['corre=si', ({ poner }) => poner('sistema/b.ts')],
      // Sacar un archivo de sistema/ también lo cambia: se mira la ruta de la que salió.
      ['corre=si', ({ git }) => git('mv', 'sistema/a.ts', 'aplicaciones/t/c.ts')],
    ];
    for (const [espera, cambio] of casos) {
      const raiz = repositorio(cambio);
      const { status, stdout } = correr(raiz, 'decidir');
      rmSync(raiz, { recursive: true, force: true });
      assert.equal(status, 0);
      assert.match(stdout, new RegExp(`^${espera}$`, 'm'));
    }
  });

  test('«apartar» quita solo lo que no se lee, y fuera de GitHub se niega', () => {
    const raiz = repositorio(({ poner }) => poner('sistema/b.ts'));
    const esta = (ruta) => existsSync(path.join(raiz, ruta));
    assert.equal(correr(raiz, 'apartar').status, 2);
    assert.ok(esta('aplicaciones/t/a ñ.ts'), 'en una computadora no borra nada');
    assert.equal(correr(raiz, 'apartar', { CI: 'true' }).status, 0);
    assert.ok(!esta('aplicaciones/t/a ñ.ts'));
    assert.ok(esta('aplicaciones/t/wrangler.jsonc') && esta('sistema/a.ts'));
    // Lo que recorre carpetas buscando algo también se entera: no ve menos archivos, falla.
    const cerrada = path.join(raiz, 'modulos');
    assert.throws(() => readdirSync(cerrada), { code: 'EACCES' });
    assert.deepEqual(readdirSync(path.join(raiz, 'aplicaciones/t')), ['wrangler.jsonc']);
    chmodSync(cerrada, 0o700);
    rmSync(raiz, { recursive: true, force: true });
  });

  test('sin historia con qué comparar, falla: el flujo entonces revisa todo', () => {
    const raiz = mkdtempSync(path.join(tmpdir(), 'lo-que-lee-'));
    assert.notEqual(correr(raiz, 'decidir').status, 0);
    rmSync(raiz, { recursive: true, force: true });
  });
});

test('el programa no usa nada de npm: corre antes de instalar', () => {
  const codigo = readFileSync(PROGRAMA, 'utf8');
  for (const [, de] of codigo.matchAll(/^import .* from '([^']+)'/gm)) assert.match(de, /^node:/);
});
