// ¿Qué bases copia esta corrida? Lo pregunta el flujo «Copias de respaldo»
// antes de copiar (copia.mjs, basesDelReloj): el reloj de cada noche copia la
// base de Talento, el de cada domingo las del sitio y el sistema, y a mano se
// copian todas.
//
// Uso: CODDVISOR_COPIA_RELOJ="<github.event.schedule>" node herramientas/copias/cuales.mjs
// Escribe «bases=<lista en JSON>» en la salida del paso (GITHUB_OUTPUT): la base y
// el nombre de su secreto, nunca un valor. Falla si el reloj no es ninguno de
// los de configuracion.mjs.

import { appendFileSync } from 'node:fs';
import { basesDelReloj } from './copia.mjs';

try {
  const bases = basesDelReloj(process.env.CODDVISOR_COPIA_RELOJ);
  const lista = JSON.stringify(bases);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `bases=${lista}\n`);
  console.log(`Esta corrida copia: ${bases.map((b) => b.base).join(', ')}.`);
} catch (error) {
  console.error(`::error title=Reloj desconocido::${error.message}`);
  process.exit(1);
}
