// Arma lo que recibe Cloudflare: las páginas y la configuración de Wrangler.
//
// Uso (dentro de sistema/; lo corre el flujo «Desplegar el repartidor»):
//   node herramientas/repartidor/construir.ts --salida <carpeta>
// con las variables SUPABASE_PROYECTO_REF, SUPABASE_REGION y CODDVISOR_ORIGEN del
// entorno «base-real», las mismas que lee «Desplegar el servicio», y, si ya se
// abre la comunidad, CODDVISOR_COMUNIDAD_ORIGEN y CODDVISOR_SITIO_ORIGEN, que lee
// también el servicio. No necesita ningún secreto ni toca nada fuera de <carpeta>.

import path from 'node:path';
import { armarElDespliegue, VARIABLES } from './despliegue.ts';

const argumentos = process.argv.slice(2);
const i = argumentos.indexOf('--salida');
const salida = i >= 0 ? argumentos[i + 1] ?? '' : '';

try {
  if (salida === '') throw new Error('Falta --salida <carpeta>: dónde se arma el despliegue.');
  const r = await armarElDespliegue({
    salida: path.resolve(salida),
    proyecto: process.env[VARIABLES.proyectoDeSupabase] ?? '',
    region: process.env[VARIABLES.regionDeSupabase] ?? '',
    panel: process.env[VARIABLES.origenDelPanel] ?? '',
    comunidad: process.env[VARIABLES.origenDeLaComunidad] ?? null,
    sitio: process.env[VARIABLES.origenDelSitio] ?? null,
  });
  console.log(`Listo: ${String(r.archivos.length)} archivos en ${r.paginas}, y la configuración en ${r.configuracion}.`);
} catch (error) {
  console.error(`\n✘ ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
}
