// Arma lo que recibe Cloudflare: las páginas y la configuración de Wrangler.
//
// Uso (dentro de sistema/; lo corre el flujo «Desplegar el repartidor»):
//   node herramientas/repartidor/construir.ts --salida <carpeta>
// con las variables SUPABASE_PROYECTO_REF, SUPABASE_REGION y CODDVISOR_ORIGEN del
// entorno «base-real», las mismas que lee «Desplegar el servicio», y, si ya se
// abre la comunidad, CODDVISOR_COMUNIDAD_ORIGEN y CODDVISOR_SITIO_ORIGEN, que lee
// también el servicio. Con la web nueva encendida, también CODDVISOR_GESTION_DIRECCION
// y CODDVISOR_GESTION_REGION, y entonces lee el proyecto de la base del sitio de
// la copia del sitio (herramientas/sitio.mjs: en web/ de la raíz, o en
// CODDVISOR_SITIO), para negarse a usar ese proyecto. No necesita ningún secreto
// ni escribe nada fuera de <carpeta>.

import { readFileSync } from 'node:fs';
import path from 'node:path';
// @ts-expect-error: la herramienta es JavaScript y no declara tipos.
import { carpetaDelSitio as carpetaSinTipos } from '../sitio.mjs';
import { ARCHIVO_DEL_PROYECTO_DEL_SITIO, armarElDespliegue, proyectoDelSitio, VARIABLES } from './despliegue.ts';

const carpetaDelSitio = carpetaSinTipos as (...partes: string[]) => string;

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
    gestion: { direccion: process.env[VARIABLES.direccionDeGestion] ?? null, region: process.env[VARIABLES.regionDeGestion] ?? null },
    proyectoDelSitio: () => proyectoDelSitio(readFileSync(carpetaDelSitio(ARCHIVO_DEL_PROYECTO_DEL_SITIO), 'utf8')),
  });
  console.log(`Listo: ${String(r.archivos.length)} archivos en ${r.paginas}, y la configuración en ${r.configuracion}.`);
} catch (error) {
  console.error(`\n✘ ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
}
