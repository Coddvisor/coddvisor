// La lista de las pruebas de los acuerdos con el sitio está completa: toda prueba
// del sistema que llega a herramientas/sitio.mjs, directo o por otro archivo, está
// en PRUEBAS_DE_LOS_ACUERDOS. Si faltara una, la revisión «Acuerdos con el
// sistema» de Coddvisor/web dejaría pasar un cambio del sitio que la rompe, y
// recién lo vería la siguiente solicitud del sistema.

import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { PRUEBAS_DE_LOS_ACUERDOS } from './acuerdos-con-el-sitio.mjs';

const SISTEMA = fileURLToPath(new URL('../', import.meta.url));
const SITIO_MJS = join(SISTEMA, 'herramientas/sitio.mjs');
const DE_CODIGO = /\.(mjs|js|ts|mts)$/;

const archivos = readdirSync(SISTEMA, { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile() && DE_CODIGO.test(e.name) && !e.parentPath.split(/[\\/]/).includes('node_modules'))
  .map((e) => join(e.parentPath, e.name));

// Lo que importa cada archivo, solo las rutas relativas: «from '…'» e «import('…')».
const importados = (archivo) => [...readFileSync(archivo, 'utf8').matchAll(/(?:from\s+|import\s*\(\s*)['"](\.{1,2}\/[^'"]+)['"]/g)]
  .map((m) => resolve(dirname(archivo), m[1]));

describe('los acuerdos con el sitio', () => {
  test('cada prueba de la lista existe', () => {
    for (const ruta of PRUEBAS_DE_LOS_ACUERDOS) assert.ok(existsSync(join(SISTEMA, ruta)), ruta);
  });

  test('toda prueba que llega a sitio.mjs está en la lista', () => {
    // Los archivos que llegan a sitio.mjs, siguiendo los import hacia atrás.
    const llegan = new Set([SITIO_MJS]);
    for (let cambio = true; cambio;) {
      cambio = false;
      for (const a of archivos) {
        if (!llegan.has(a) && importados(a).some((i) => llegan.has(i))) {
          llegan.add(a);
          cambio = true;
        }
      }
    }
    const pruebas = [...llegan].filter((a) => /\.test\.(mjs|ts)$/.test(a)).map((a) => relative(SISTEMA, a).split('\\').join('/'));
    assert.ok(pruebas.length >= PRUEBAS_DE_LOS_ACUERDOS.length - 1, 'no se encontraron las pruebas que leen el sitio');
    const faltan = pruebas.filter((p) => p !== 'herramientas/acuerdos-con-el-sitio.test.mjs' && !PRUEBAS_DE_LOS_ACUERDOS.includes(p));
    assert.deepEqual(faltan, [], 'agregue estas pruebas a PRUEBAS_DE_LOS_ACUERDOS en herramientas/acuerdos-con-el-sitio.mjs');
  });
});
