// Trae, o pone al día, la copia del sitio (Coddvisor/web) que leen las pruebas
// de los acuerdos con el sitio. La deja donde la buscan (herramientas/sitio.mjs):
// en web/ de la raíz de este repositorio, o en CODDVISOR_SITIO.
// Uso: npm run traer-sitio

import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { carpetaDelSitio, dondeVaElSitio, REPOSITORIO_DEL_SITIO } from './sitio.mjs';

const donde = dondeVaElSitio();
const git = (...args) => execFileSync('git', args, { stdio: 'inherit' });

if (existsSync(donde)) {
  // Si la carpeta existe y no es el sitio, se detiene aquí sin tocarla.
  carpetaDelSitio();
  git('-C', donde, 'pull', '--ff-only', '--quiet');
} else {
  git('clone', '--quiet', REPOSITORIO_DEL_SITIO, donde);
}
console.log(`La copia del sitio está al día en ${donde}.`);
