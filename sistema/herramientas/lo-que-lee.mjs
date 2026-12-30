// Qué archivos del repositorio lee la revisión de sistema/ (npm run verificar).
// Lo usa .github/workflows/bases.yml para no correrla, tres minutos y medio, en
// una solicitud que no cambia ninguno.
//
// Uso, dentro de GitHub:
//   node herramientas/lo-que-lee.mjs decidir   «corre=si» o «corre=no», según lo
//     que cambió la solicitud. Corre sobre la unión que arma GitHub (HEAD) y la
//     compara con su primer padre, la rama base.
//   node herramientas/lo-que-lee.mjs apartar   borra de la copia lo que la lista
//     dice que no se lee, antes de revisar, y cierra las carpetas que quedan vacías.
//
// Promete: lo que nadie nombró se lee. La lista no se puede quedar vieja sin
// avisar: cada corrida completa aparta antes esos archivos, así que una prueba
// nueva que abra uno, o que recorra sus carpetas, falla en la misma solicitud que
// la trae. Se corrige aquí.
// Asume: Node, sin nada de npm, porque corre antes de instalar.

import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Lo que no se lee: el monorepo nuevo, sus planes y los documentos de Talento. */
const NO_SE_LEE = [
  'aplicaciones/',
  'arquitectura/funciones/',
  'arquitectura/talento/',
  'herramientas/',
  'modulos/',
  'paquetes/',
  'pnpm-lock.yaml',
  'pnpm-workspace.yaml',
  'turbo.json',
];

/**
 * Lo que sí se lee de esas carpetas: las bases, los textos de Talento, los colores y las tarjetas del CV, que la maqueta
 * repite (RF-TAL-29).
 */
const SI_SE_LEE = ['paquetes/base/', 'paquetes/paises/pe/cv.json', 'paquetes/textos/', 'paquetes/tokens/'];

/** Las busca en todo el repositorio desplegar/pruebas/talento.test.mjs. */
const DE_WRANGLER = /(^|\/)wrangler\b[^/]*\.(jsonc?|toml)$/;

const empiezaCon = (ruta, lista) => lista.some((e) => (e.endsWith('/') ? ruta.startsWith(e) : ruta === e));

/** Si la revisión de sistema/ lee ese archivo (ruta desde la raíz del repositorio). */
export function seLee(ruta) {
  return DE_WRANGLER.test(ruta) || empiezaCon(ruta, SI_SE_LEE) || !empiezaCon(ruta, NO_SE_LEE);
}

/** Si hay que revisar sistema/ con esos cambios. Sin saber qué cambió, sí. */
export function hayQueRevisar(rutas) {
  return rutas.length === 0 || rutas.some(seLee);
}

const git = (...argumentos) =>
  execFileSync('git', argumentos, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const rutasDe = (salida) => salida.split('\0').filter(Boolean);

function decidir() {
  // Sin juntar los cambios de nombre: mover un archivo también muestra de dónde salió.
  const rutas = rutasDe(git('diff', '--name-only', '--no-renames', '-z', 'HEAD^1', 'HEAD'));
  console.log(`corre=${hayQueRevisar(rutas) ? 'si' : 'no'}`);
  return 0;
}

/** Las carpetas de un archivo, de la de afuera a la de adentro. */
const carpetasDe = (ruta) => ruta.split('/').slice(0, -1).map((_, i, partes) => partes.slice(0, i + 1).join('/'));

function apartar() {
  if (process.env.CI !== 'true') {
    console.error('«apartar» borra archivos: solo corre en GitHub.');
    return 2;
  }
  const raiz = git('rev-parse', '--show-toplevel').trim();
  const todas = rutasDe(git('-C', raiz, 'ls-files', '-z'));
  const rutas = todas.filter((ruta) => !seLee(ruta));
  for (const ruta of rutas) rmSync(path.join(raiz, ruta), { force: true });
  // Las carpetas sin nada que se lea quedan sin permiso: lo que las recorra
  // buscando algo falla, en vez de encontrar menos archivos y darse por bueno.
  const abiertas = new Set(todas.filter(seLee).flatMap(carpetasDe));
  const cerradas = new Set(rutas.map((ruta) => carpetasDe(ruta).find((c) => !abiertas.has(c))).filter(Boolean));
  for (const carpeta of cerradas) {
    rmSync(path.join(raiz, carpeta), { recursive: true, force: true });
    mkdirSync(path.join(raiz, carpeta), { mode: 0 });
  }
  console.log(`Se apartaron ${rutas.length} archivos que esta revisión no lee (herramientas/lo-que-lee.mjs).`);
  return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const orden = { decidir, apartar }[process.argv[2]];
  if (!orden) console.error('Use: node herramientas/lo-que-lee.mjs decidir | apartar');
  process.exit(orden ? orden() : 2);
}
