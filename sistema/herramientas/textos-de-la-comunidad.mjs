// Arma la copia en TypeScript de los textos de la comunidad, desde el catálogo
// (diseno/textos/es-PE.json). El servicio arma las páginas de la comunidad en
// el servidor y no lee el JSON directo (comunidad-etapa-2.md, sección 11): lee
// esta copia, que es código como el resto. Una prueba exige que diga lo mismo
// que el catálogo (aplicaciones/servicio/comunidad/pruebas/textos.test.ts).
//
// Uso, dentro de sistema/, después de cambiar un texto de la comunidad:
//
//   node herramientas/textos-de-la-comunidad.mjs

import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SISTEMA = fileURLToPath(new URL('../', import.meta.url));
export const CATALOGO = `${SISTEMA}diseno/textos/es-PE.json`;
export const COPIA = `${SISTEMA}aplicaciones/servicio/comunidad/textos.ts`;
export const PREFIJO = 'comunidad.';
/** El idioma del catálogo, como lo dice el nombre de su archivo: va en el lang de cada página. */
export const IDIOMA = path.basename(CATALOGO, '.json');

/** El texto de la copia para un catálogo: solo las claves de la comunidad, en su orden. */
export function textoDeLaCopia(catalogo) {
  const lineas = Object.entries(catalogo)
    .filter(([clave]) => clave.startsWith(PREFIJO))
    .map(([clave, valor]) => `  ${JSON.stringify(clave)}: ${JSON.stringify(valor)},`);
  return [
    '// Lo arma herramientas/textos-de-la-comunidad.mjs desde diseno/textos/es-PE.json.',
    '// No se edita a mano: una prueba exige que diga lo mismo que el catálogo.',
    '',
    '/** El idioma de estos textos, como lo dice el nombre del catálogo: va en el lang de cada página. */',
    `export const IDIOMA = ${JSON.stringify(IDIOMA)};`,
    '',
    '/** Los textos de la comunidad, con su clave del catálogo (EX-19). */',
    'export const TEXTOS = {',
    ...lineas,
    '} as const;',
    '',
    'export type ClaveDeTexto = keyof typeof TEXTOS;',
    '',
    '/** Un catálogo con las mismas claves: el de un idioma, o el de una prueba. */',
    'export type Textos = Readonly<Record<ClaveDeTexto, string>>;',
    '',
  ].join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const catalogo = JSON.parse(await readFile(CATALOGO, 'utf8'));
  await writeFile(COPIA, textoDeLaCopia(catalogo));
  console.log(`Escrita ${COPIA}`);
}
