// Arma, desde los archivos aprobados, el SQL de lo que carga el equipo en la
// comunidad. No toca ninguna base: imprime lo que va en una migración nueva,
// que se revisa en su propia solicitud y se sella con npm run candado.
//
// Uso:
//   node herramientas/comunidad/armar-carga.mjs guias PE
//     Las guías del sitio y la fecha en que se verificó cada una, para el
//     catálogo comunidad.guia y comunidad.guia_verificada.
//
// Promete: el mismo texto para los mismos archivos, con cada valor como un
// literal de SQL bien cerrado (las comillas se doblan). Nada se arma dentro de
// una consulta: los valores van como argumentos de una función o en un INSERT.
// Asume: el país lo dice quien lo corre; el programa no lo supone.

import { guiasDelSitio } from './guias-del-sitio.mjs';

// Un texto como literal de SQL: entre comillas simples, con las de adentro dobladas.
export const literal = (valor) => (valor === null ? 'null' : `'${String(valor).replaceAll("'", "''")}'`);

export function sqlDeLasGuias(pais, guias) {
  const filas = guias.map((g) => `  (${literal(pais)}, ${literal(g.codigo)}, ${literal(g.ruta)}, ${literal(g.titulo)}, ${literal(g.tema)}, 'tema')`);
  const fechas = guias.filter((g) => g.verificada !== null)
    .map((g) => `  (${literal(pais)}, ${literal(g.codigo)}, ${literal(g.verificada)})`);
  return [
    'insert into comunidad.guia (pais_codigo, codigo, ruta, titulo, espacio_codigo, espacio_tipo_codigo) values',
    `${filas.join(',\n')};`,
    '',
    'insert into comunidad.guia_verificada (pais_codigo, guia_codigo, fecha_verificada) values',
    `${fechas.join(',\n')};`,
  ].join('\n');
}

const [, , que, pais] = process.argv;
if (import.meta.main) {
  if (que !== 'guias' || !/^[A-Z]{2}$/.test(pais ?? '')) {
    console.error('Uso: node herramientas/comunidad/armar-carga.mjs guias <país, como PE>');
    process.exit(2);
  }
  console.log(sqlDeLasGuias(pais, guiasDelSitio()));
}
