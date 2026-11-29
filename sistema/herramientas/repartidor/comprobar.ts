// Comprueba, después de publicar, que el panel responde como el panel en la
// dirección con que se publicó el Worker. Lo corre el paso «Comprobar» del flujo
// «Desplegar el repartidor», sin ningún secreto: pide la raíz y entrar como
// cualquiera desde afuera. Lo que mira y cuánto espera está en despliegue.ts
// (COMPROBACION); qué hacer si falla, en LEEME.md, «Si el paso Comprobar termina
// en rojo».
//
// Uso (dentro de sistema/):
//   node herramientas/repartidor/comprobar.ts --config <wrangler.json>

import { readFile } from 'node:fs/promises';
import { comprobarLoPublicado } from './despliegue.ts';

const argumentos = process.argv.slice(2);
const i = argumentos.indexOf('--config');
const archivo = i >= 0 ? argumentos[i + 1] ?? '' : '';

try {
  if (archivo === '') throw new Error('Falta --config <wrangler.json>: la configuración que se acaba de publicar.');
  const configuracion: unknown = JSON.parse(await readFile(archivo, 'utf8'));
  const { avisoDeLaComunidad } = await comprobarLoPublicado({ configuracion });
  // GitHub muestra «::warning::» como aviso en el resumen de la corrida, sin hacerla fallar.
  if (avisoDeLaComunidad !== null) console.log(`::warning::${avisoDeLaComunidad}`);
  console.log('Listo: el panel responde como el panel.');
} catch (error) {
  console.error(`\n✘ ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
}
