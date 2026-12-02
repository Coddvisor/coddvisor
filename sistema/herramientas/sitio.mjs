// Dónde está la copia del sitio que leen las pruebas de los acuerdos con el sitio.
//
// Desde el 2-dic-2026 el sitio vive en su propio repositorio, Coddvisor/web
// (arquitectura/propuestas/sitio-en-su-repositorio.md). El sistema todavía lee
// unas pocas piezas suyas: las guías y sus temas (la comunidad), la firma de
// quien pregunta, el responsable ante la ley (el aviso de privacidad) y las
// migraciones de su base (las copias de respaldo). Las pruebas que las comparan
// son los acuerdos con el sitio: npm run verificar:acuerdos-con-el-sitio.
//
// Promete:
// - La copia está en la variable CODDVISOR_SITIO o, si no se dio, en web/ de la
//   raíz de este repositorio (ignorada por git). En GitHub, la revisión la baja
//   ahí; en una computadora, npm run traer-sitio.
// - Si no está, falla diciendo qué hacer: una prueba de los acuerdos nunca pasa
//   en verde sin haber mirado el sitio.

import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const REPOSITORIO_DEL_SITIO = 'https://github.com/Coddvisor/web.git';
export const VARIABLE_DEL_SITIO = 'CODDVISOR_SITIO';

// El nombre del paquete del sitio: distingue su copia de cualquier otra carpeta.
const NOMBRE_DEL_PAQUETE = 'coddvisor-sitio';
const RAIZ = fileURLToPath(new URL('../../', import.meta.url));

/** La carpeta donde debería estar la copia del sitio, exista o no. */
export function dondeVaElSitio(entorno = process.env) {
  const dada = entorno[VARIABLE_DEL_SITIO];
  return dada ? resolve(dada) : join(RAIZ, 'web');
}

/** Una ruta dentro de la copia del sitio. Falla con lo que hay que hacer si la copia no está. */
export function carpetaDelSitio(...partes) {
  const base = dondeVaElSitio();
  const paquete = join(base, 'package.json');
  const nombre = existsSync(paquete) ? JSON.parse(readFileSync(paquete, 'utf8')).name : undefined;
  if (nombre !== NOMBRE_DEL_PAQUETE) {
    throw new Error(
      `No está la copia del sitio en ${base}. Las pruebas de los acuerdos con el sitio la leen. ` +
        `Tráigala con «npm run traer-sitio» dentro de sistema/, o diga dónde está con ${VARIABLE_DEL_SITIO}.`,
    );
  }
  return join(base, ...partes);
}
