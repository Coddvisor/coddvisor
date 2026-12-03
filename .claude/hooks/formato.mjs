// El gancho «formato al editar», tal como lo corre Claude Code después de cada
// Edit, Write o MultiEdit (.claude/settings.json, PostToolUse). Las reglas están
// en formato-reglas.ts, con sus pruebas en herramientas/ganchos.test.ts.
//
// Nunca frena el trabajo: si algo falla aquí adentro, no dice nada. El formato lo
// revisa igual pnpm verificar.

import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { planearFormato, responderFormato } from './formato-reglas.ts';

const ambiente = {
  raizDe: (dir) => {
    try {
      return execFileSync('git', ['-C', dir, 'rev-parse', '--show-toplevel'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() || null;
    } catch {
      return null;
    }
  },
  existe: existsSync,
};

try {
  let texto = '';
  for await (const trozo of process.stdin) texto += trozo;
  let entrada = null;
  try {
    entrada = JSON.parse(texto);
  } catch {
    // Una entrada que no se entiende no se ordena.
  }
  const plan = planearFormato(entrada, ambiente);
  if (plan.accion === 'correr') {
    const r = spawnSync(process.execPath, plan.orden, {
      cwd: plan.raiz,
      encoding: 'utf8',
      timeout: 20_000,
      env: { ...process.env, NO_COLOR: '1' },
    });
    const { codigo, mensaje } = responderFormato(plan.archivo, { codigo: r.error ? null : r.status, salida: `${r.stdout ?? ''}${r.stderr ?? ''}` });
    if (mensaje) process.stderr.write(`${mensaje}\n`);
    process.exitCode = codigo;
  }
} catch {
  process.exitCode = 0;
}
