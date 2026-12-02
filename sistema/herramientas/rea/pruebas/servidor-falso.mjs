// Un servidor que habla como REA (MCP por la entrada y la salida), para probar
// pedirHerramientas sin bajar REA. El modo va en el primer argumento:
//   bien      saluda y da su lista
//   se-cae    saluda y termina sin dar la lista
//   paginas   da la lista en varias páginas
//   mudo      no responde nada

import { createInterface } from 'node:readline';

const modo = process.argv[2];
const responder = (m) => process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', ...m })}\n`);

const HERRAMIENTAS = [
  { name: 'inspect_web_page', annotations: { readOnlyHint: true } },
  { name: 'open_binary', annotations: { destructiveHint: true } },
  { name: 'capture_browser_scenario', annotations: { destructiveHint: true } },
  { name: 'search_guidance' },
];

// Mudo: lee la entrada para seguir vivo, y no contesta.
if (modo === 'mudo') process.stdin.resume();
else {
  // Una línea que no es JSON, como las que a veces escribe un programa: se ignora.
  process.stdout.write('arrancando\n');
  createInterface({ input: process.stdin }).on('line', (linea) => {
    const m = JSON.parse(linea);
    if (m.id === 1) responder({ id: 1, result: { protocolVersion: '2025-06-18', capabilities: {}, serverInfo: { name: 'rea', version: '0.0.0' } } });
    if (m.id === 2) {
      if (modo === 'se-cae') process.exit(3);
      responder({ id: 2, result: { tools: HERRAMIENTAS, ...(modo === 'paginas' ? { nextCursor: 'otra' } : {}) } });
    }
  });
}
