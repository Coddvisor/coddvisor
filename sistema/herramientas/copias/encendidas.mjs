// ¿Están encendidas las copias de esta base? Lo pregunta el flujo «Copias de
// respaldo» antes de hacer nada (copia.mjs, estadoDeLasCopias).
//
// Uso: node herramientas/copias/encendidas.mjs NOMBRE[=SECRETO] [NOMBRE...]
// Lee esas variables de entorno (si faltan, nombra el SECRETO que las llena), escribe «encendidas=true» o «encendidas=false»
// en la salida del paso (GITHUB_OUTPUT) y falla si están a medias. Nunca escribe
// un valor: solo los nombres que faltan.

import { appendFileSync } from 'node:fs';
import { estadoDeLasCopias, variablesDeLaPregunta } from './copia.mjs';

const nombres = process.argv.slice(2);
if (nombres.length === 0) {
  console.error('✘ Diga qué variables mirar.');
  process.exit(1);
}
const { estado, faltan } = estadoDeLasCopias(variablesDeLaPregunta(nombres, process.env));
const salida = (texto) => {
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${texto}\n`);
};

if (estado === 'apagadas') {
  console.log('::notice title=Copias apagadas::Las copias de respaldo todavía no están encendidas: falta cargar sus secretos en el entorno «copias» (sistema/herramientas/copias/LEEME.md). Esta corrida no hizo nada.');
  salida('encendidas=false');
} else if (estado === 'encendidas') {
  console.log('Las copias están encendidas.');
  salida('encendidas=true');
} else {
  console.log(`::error title=Copias a medias::Al entorno «copias» le faltan: ${faltan.join(', ')}. Sin eso la copia no corre (sistema/herramientas/copias/LEEME.md).`);
  process.exit(1);
}
