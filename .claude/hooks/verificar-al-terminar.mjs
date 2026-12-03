// El gancho «verificar al terminar», tal como lo corre Claude Code al final de
// cada turno (.claude/settings.json, Stop). Las reglas están en
// verificar-reglas.ts, con sus pruebas en herramientas/ganchos.test.ts.
//
// Si algo falla aquí adentro, no frena: deja terminar el turno. La solicitud de
// revisión corre pnpm verificar igual, y main no la deja unir si falla.

import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { planearVerificar, responderVerificar, TIEMPO_MAXIMO_MS } from './verificar-reglas.ts';

function git(dir, args) {
  try {
    return execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    return null;
  }
}

const rutas = (texto) => (texto ?? '').split('\0').filter(Boolean);

const ambiente = {
  raizDe: (dir) => git(dir, ['rev-parse', '--show-toplevel'])?.trim() || null,
  tieneVerificar: (raiz) => {
    try {
      return typeof JSON.parse(readFileSync(path.join(raiz, 'package.json'), 'utf8')).scripts?.verificar === 'string';
    } catch {
      return false;
    }
  },
  cambiados: (raiz) => {
    // Lo que no está guardado, lo nuevo y lo que la rama tiene desde main.
    const lista = [...rutas(git(raiz, ['diff', '--name-only', '-z', 'HEAD'])), ...rutas(git(raiz, ['ls-files', '--others', '--exclude-standard', '-z']))];
    const base = git(raiz, ['merge-base', 'HEAD', 'origin/main'])?.trim();
    if (base) lista.push(...rutas(git(raiz, ['diff', '--name-only', '-z', base, 'HEAD'])));
    return lista;
  },
};

try {
  let texto = '';
  for await (const trozo of process.stdin) texto += trozo;
  let entrada = null;
  try {
    entrada = JSON.parse(texto);
  } catch {
    // Una entrada que no se entiende no se verifica.
  }
  const plan = planearVerificar(entrada, ambiente);
  if (plan.accion === 'correr') {
    const r = spawnSync('pnpm', ['verificar'], {
      cwd: plan.raiz,
      encoding: 'utf8',
      timeout: TIEMPO_MAXIMO_MS,
      maxBuffer: 32 * 1024 * 1024,
      env: { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0' },
      shell: process.platform === 'win32',
    });
    const agotado = r.error?.code === 'ETIMEDOUT' || r.signal === 'SIGTERM';
    const salida = `${r.stdout ?? ''}${r.stderr ?? ''}${r.error && !agotado ? r.error.message : ''}`;
    const respuesta = responderVerificar({ codigo: r.error ? null : r.status, salida, agotado }, entrada);
    if (respuesta) process.stdout.write(`${respuesta}\n`);
  }
} catch {
  process.exitCode = 0;
}
