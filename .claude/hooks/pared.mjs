// La primera pared, tal como la corre Claude Code antes de cada orden de la
// terminal, del monitor y de cada herramienta de un conector (.claude/settings.json).
// Lee la entrada de PreToolUse y responde con lo que deciden las reglas
// (pared-reglas.mjs):
//   - negar: sale con el código 2 y dice por qué en la salida de errores. La
//     sesión lo lee y no corre la orden.
//   - preguntar: responde «ask» y la app le pide a la persona que confirme.
//   - seguir: no dice nada, y decide el permiso de siempre.
// Si algo falla aquí adentro, niega. Si este programa ni siquiera arranca, el
// ajuste lo corre con "onFailure": "block" y con «|| exit 2»: también niega.
//
// Este archivo no se importa desde otro: así siempre corre entero, y una
// diferencia en la forma de escribir su ruta no puede hacer que no revise nada.

import { decidir } from './pared-reglas.mjs';

const CAMBIAR = 'Si cree que la pared se equivoca, dígaselo a un administrador del repositorio: se cambia en .claude/hooks/pared-reglas.mjs, con su prueba, como dice arquitectura/bases/06-antes-de-unir.md.';

function responder({ decision, motivo }) {
  if (decision === 'negar') {
    process.stderr.write(`Pared de Coddvisor: ${motivo}\n${CAMBIAR}\n`);
    process.exitCode = 2;
  } else if (decision === 'preguntar') {
    const respuesta = { hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'ask', permissionDecisionReason: `Pared de Coddvisor: ${motivo}` } };
    process.stdout.write(`${JSON.stringify(respuesta)}\n`);
  }
}

try {
  let texto = '';
  for await (const trozo of process.stdin) texto += trozo;
  let entrada = null;
  try {
    entrada = JSON.parse(texto);
  } catch {
    // Una entrada que no se entiende se niega más abajo.
  }
  responder(entrada === null || typeof entrada !== 'object' ? { decision: 'negar', motivo: 'la pared recibió una entrada que no entiende, así que no puede revisarla.' } : decidir(entrada));
} catch (error) {
  responder({ decision: 'negar', motivo: `la pared falló al revisar (${error instanceof Error ? error.message : String(error)}). Por seguridad, no deja pasar.` });
}
