// Arma, desde los archivos aprobados, el SQL de lo que carga el equipo en la
// comunidad. No toca ninguna base: imprime lo que va en una migración nueva,
// que se revisa en su propia solicitud y se sella con npm run candado.
//
// Uso:
//   node herramientas/comunidad/armar-carga.mjs guias PE
//     Las guías del sitio y las fechas en que se verificó cada una que todavía
//     no están en ninguna migración, para comunidad.guia y
//     comunidad.guia_verificada. Si no falta nada, lo dice y no imprime SQL.
//
// Promete: el mismo texto para los mismos archivos, con cada valor como un
// literal de SQL bien cerrado (las comillas se doblan). Nada se arma dentro de
// una consulta: los valores van en un INSERT. Lo ya cargado lo lee de las
// migraciones del sistema, nunca de una base.
// Asume: el país lo dice quien lo corre; el programa no lo supone. Lo ya cargado
// se reconoce por la forma de las filas que imprime este mismo programa.

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { guiasDelSitio } from './guias-del-sitio.mjs';

export const MIGRACIONES = fileURLToPath(new URL('../../base-de-datos/migraciones/', import.meta.url));

// Un texto como literal de SQL: entre comillas simples, con las de adentro dobladas.
export const literal = (valor) => (valor === null ? 'null' : `'${String(valor).replaceAll("'", "''")}'`);

const TEXTO = "'((?:[^']|'')*)'";
const FILA_DE_GUIA = new RegExp(`^  \\(${TEXTO}, ${TEXTO}, ${TEXTO}, ${TEXTO}, ${TEXTO}, 'tema'\\)[,;]$`, 'gm');
const FILA_DE_FECHA = new RegExp(`^  \\(${TEXTO}, ${TEXTO}, '(\\d{4}-\\d{2}-\\d{2})'\\)[,;]$`, 'gm');

// Lo que ya cargaron las migraciones: las guías por país y código, y sus fechas.
export function yaCargado(textos) {
  const guias = new Set();
  const fechas = new Set();
  for (const texto of textos) {
    for (const m of texto.matchAll(FILA_DE_GUIA)) guias.add(`${m[1]}|${m[2]}`);
    for (const m of texto.matchAll(FILA_DE_FECHA)) fechas.add(`${m[1]}|${m[2]}|${m[3]}`);
  }
  return { guias, fechas };
}

export function sqlDeLasGuias(pais, guias, cargado = { guias: new Set(), fechas: new Set() }) {
  const nuevas = guias.filter((g) => !cargado.guias.has(`${pais}|${g.codigo}`));
  const fechas = guias.filter((g) => g.verificada !== null && !cargado.fechas.has(`${pais}|${g.codigo}|${g.verificada}`));
  const partes = [];
  if (nuevas.length > 0) {
    partes.push('insert into comunidad.guia (pais_codigo, codigo, ruta, titulo, espacio_codigo, espacio_tipo_codigo) values',
      `${nuevas.map((g) => `  (${literal(pais)}, ${literal(g.codigo)}, ${literal(g.ruta)}, ${literal(g.titulo)}, ${literal(g.tema)}, 'tema')`).join(',\n')};`);
  }
  if (fechas.length > 0) {
    if (partes.length > 0) partes.push('');
    partes.push('insert into comunidad.guia_verificada (pais_codigo, guia_codigo, fecha_verificada) values',
      `${fechas.map((g) => `  (${literal(pais)}, ${literal(g.codigo)}, ${literal(g.verificada)})`).join(',\n')};`);
  }
  return partes.join('\n');
}

const leerMigraciones = () => readdirSync(MIGRACIONES).filter((n) => n.endsWith('.sql')).sort()
  .map((n) => readFileSync(join(MIGRACIONES, n), 'utf8'));

if (import.meta.main) {
  const [, , que, pais] = process.argv;
  if (que !== 'guias' || !/^[A-Z]{2}$/.test(pais ?? '')) {
    console.error('Uso: node herramientas/comunidad/armar-carga.mjs guias <país, como PE>');
    process.exit(2);
  }
  const sql = sqlDeLasGuias(pais, guiasDelSitio(), yaCargado(leerMigraciones()));
  if (sql === '') console.error('No falta nada: cada guía del sitio y su fecha ya están en una migración.');
  else console.log(sql);
}
