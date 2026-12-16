// Arma lo que recibe Cloudflare para Talento (talento.coddvisor.com): la
// configuración de Wrangler del Worker «coddvisor-talento». La web ya viene
// construida (aplicaciones/talento, «construir»): no se copia ni se toca.
//
// Uso (dentro de sistema/; lo corre el flujo «Desplegar Talento real»):
//   node herramientas/repartidor/construir-talento.ts --salida <carpeta> --paginas <carpeta de la web construida>
// con TALENTO_ORIGEN, TALENTO_SUPABASE_PROYECTO y TALENTO_REGION del entorno
// «talento» de GitHub. No necesita ningún secreto ni escribe nada fuera de <carpeta>.

import path from 'node:path';
import { armarElDespliegueDeTalento, VARIABLES_DE_TALENTO } from './despliegue.ts';

const argumentos = process.argv.slice(2);
const opcion = (nombre: string): string => {
  const i = argumentos.indexOf(nombre);
  return i >= 0 ? argumentos[i + 1] ?? '' : '';
};

try {
  const salida = opcion('--salida');
  const paginas = opcion('--paginas');
  if (salida === '' || paginas === '') throw new Error('Faltan --salida <carpeta> (dónde se arma) y --paginas <carpeta> (la web de Talento ya construida).');
  const r = await armarElDespliegueDeTalento({
    salida: path.resolve(salida),
    paginas: path.resolve(paginas),
    origen: process.env[VARIABLES_DE_TALENTO.origen] ?? '',
    proyecto: process.env[VARIABLES_DE_TALENTO.proyecto] ?? '',
    region: process.env[VARIABLES_DE_TALENTO.region] ?? '',
  });
  console.log(`Listo: la configuración del Worker de Talento está en ${r.configuracion}.`);
} catch (error) {
  console.error(`\n✘ ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
}
