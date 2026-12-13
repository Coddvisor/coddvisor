// Los acuerdos con el sitio: las pruebas del sistema que leen la copia del sitio
// (herramientas/sitio.mjs). npm run verificar las corre con todas las demás; este
// programa corre solo estas, para la revisión «Acuerdos con el sistema» de
// Coddvisor/web, que las corre con cada cambio del sitio contra el main de aquí.
// Uso: npm run verificar:acuerdos-con-el-sitio
//
// La lista es explícita para que se lea de un vistazo qué compara el sistema con
// el sitio. acuerdos-con-el-sitio.test.mjs exige que sea completa: toda prueba
// que llega a sitio.mjs, aunque sea por otro archivo, tiene que estar aquí.

import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { carpetaDelSitio } from './sitio.mjs';

// Rutas desde sistema/.
export const PRUEBAS_DE_LOS_ACUERDOS = [
  // El responsable ante la ley del aviso de privacidad es el del sitio (servidor/titular.js).
  'aplicaciones/oficina/pruebas/privacidad.test.ts',
  // Los roles, rubros, regiones y tamaños de la comunidad son los del sitio (servidor/firma.js), y sus temas los del blog.
  'base-de-datos/pruebas/comunidad.test.mjs',
  // Las preguntas de ejemplo de la comunidad van a guías que existen en el sitio.
  'base-de-datos/pruebas/comunidad-preguntas-de-ejemplo.test.mjs',
  // Las guías del sitio, sus temas y su contenido inicial en la comunidad.
  'herramientas/comunidad/guias-del-sitio.test.mjs',
  'herramientas/comunidad/contenido-inicial.test.mjs',
  // Los esquemas que trae la copia de respaldo del sitio son los de sus migraciones.
  'herramientas/copias/pruebas/copia.test.mjs',
  // Los tiempos y la curva de movimiento del sitio son los de diseno/medidas.css.
  'herramientas/movimiento-del-sitio.test.mjs',
  // El proyecto de la base del sitio (servidor/supabase.js): la web nueva nunca enciende con su función.
  'herramientas/repartidor/pruebas/proyecto-del-sitio.test.ts',
];

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // Sin la copia del sitio, se detiene aquí y dice cómo traerla.
  console.log(`Acuerdos con el sitio: ${carpetaDelSitio()}`);
  const r = spawnSync(process.execPath, ['--test', ...PRUEBAS_DE_LOS_ACUERDOS], {
    cwd: fileURLToPath(new URL('../', import.meta.url)),
    stdio: 'inherit',
  });
  process.exit(r.status ?? 1);
}
