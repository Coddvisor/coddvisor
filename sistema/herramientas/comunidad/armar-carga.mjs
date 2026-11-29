// Arma, desde los archivos aprobados, el SQL de lo que carga el equipo en la
// comunidad. No toca ninguna base: imprime lo que va en una migración nueva,
// que se revisa en su propia solicitud y se sella con npm run candado.
//
// Uso:
//   node herramientas/comunidad/armar-carga.mjs guias PE
//     Las guías del sitio y las fechas en que se verificó cada una que todavía
//     no están en ninguna migración, para comunidad.guia y
//     comunidad.guia_verificada. Si no falta nada, lo dice y no imprime SQL.
//   node herramientas/comunidad/armar-carga.mjs ejemplos PE
//     Las preguntas de ejemplo de arquitectura/propuestas/comunidad-contenido-inicial.md
//     que todavía no están, o que cambiaron, en ninguna migración: cada una por
//     comunidad.cargar_del_equipo, con el rol de la comunidad, que toma quien
//     migra. Compara con la última carga de cada pregunta. Nunca inventa una
//     fecha de verificación: si el documento cita una que la guía no tuvo, falla.
//     A la guía que se verifica y «Sale de» no le da fecha, la de su última carga,
//     o la de la guía el día en que se arma (decisión de la fundadora del
//     29-nov-2026). Si no falta nada, lo dice y no imprime SQL.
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

import { contenidoInicial } from './contenido-inicial.mjs';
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

// Una lista de SQL: array['a', null]::tipo[].
const lista = (valores, tipo) => `array[${valores.map(literal).join(', ')}]::${tipo}[]`;

// El código del rubro que nombra el documento: en minúsculas y sin tildes («ferretería» es ferreteria).
export const codigoDeRubro = (nombre) => (nombre === null ? null : nombre.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase());

const LLAMADA = new RegExp(`^select comunidad\\.cargar_del_equipo\\(${TEXTO}, ${TEXTO}, ${TEXTO}, (?:${TEXTO}|null), ${TEXTO}, ${TEXTO}, (array\\[[^\\]]*\\]::text\\[\\]), (array\\[[^\\]]*\\]::date\\[\\])\\);$`, 'gm');

/** Lo que se carga de una pregunta, como la línea que lo imprime: sirve para ver si ya está. */
const llamadaDe = (pais, e) => `select comunidad.cargar_del_equipo(${[pais, e.codigo, e.espacio].map(literal).join(', ')}, ${literal(e.segundo)}, ${literal(e.pregunta)}, ${literal(e.respuesta)}, ${lista(e.guias, 'text')}, ${lista(e.fechas, 'date')});`;

// Una lista de SQL, como la imprime lista(), de vuelta a sus valores.
const valoresDe = (texto) => [...texto.matchAll(/'((?:[^']|'')*)'|null/g)].map((m) => (m[1] === undefined ? null : m[1].replaceAll("''", "'")));

/** La última carga de cada pregunta en las migraciones, en su orden: es la que la base tiene. */
export function ultimasCargas(textos) {
  const ultimas = new Map();
  for (const texto of textos) {
    for (const m of texto.matchAll(LLAMADA)) {
      ultimas.set(`${m[1]}|${m[2]}`, { linea: m[0], guias: valoresDe(m[7]), fechas: valoresDe(m[8]) });
    }
  }
  return ultimas;
}

/**
 * Las preguntas de ejemplo como las recibe comunidad.cargar_del_equipo: cada
 * fuente por el código de su guía, con su fecha.
 *   - La fecha que da el documento tiene que ser una en que la guía se verificó:
 *     la que muestra hoy o una que el catálogo ya tiene. Nunca se inventa una.
 *   - Si el documento no la da y la guía se verifica, va la de la última carga de
 *     esa pregunta, si citaba la misma guía en el mismo lugar; si no, la que la
 *     guía muestra el día en que se arma (decisión de la fundadora del 29-nov-2026).
 *     Así volver a verificar una guía no cambia en silencio sus respuestas.
 *   - Lo que sigue «Por revisar con el contador» no se arma.
 */
export function ejemplosParaCargar(pais, preguntas, guias, textos = []) {
  const porRuta = new Map(guias.map((g) => [g.ruta, g]));
  const { fechas: conocidas } = yaCargado(textos);
  const ultimas = ultimasCargas(textos);
  return preguntas.map((p) => {
    if (p.porRevisar) throw new Error(`${p.codigo}: todavía tiene una parte «Por revisar con el contador». No se arma hasta resolverla.`);
    const antes = ultimas.get(`${pais}|${p.codigo}`);
    const fuentes = p.fuentes.map((f, i) => {
      const g = porRuta.get(f.ruta);
      if (g === undefined) throw new Error(`${p.codigo}: «Sale de» cita ${f.ruta}, que no es una guía del sitio.`);
      if (f.fecha !== null) {
        if (g.verificada === null) throw new Error(`${p.codigo}: «Sale de» le da fecha a ${g.codigo}, que no se verifica contra una norma.`);
        if (f.fecha !== g.verificada && !conocidas.has(`${pais}|${g.codigo}|${f.fecha}`)) {
          throw new Error(`${p.codigo}: «Sale de» dice que ${g.codigo} se verificó el ${f.fecha}, pero la guía dice ${g.verificada} y el catálogo no tiene esa fecha.`);
        }
        return { guia: g.codigo, fecha: f.fecha };
      }
      if (g.verificada === null) return { guia: g.codigo, fecha: null };
      const migrada = antes !== undefined && antes.guias[i] === g.codigo ? antes.fechas[i] : null;
      return { guia: g.codigo, fecha: migrada ?? g.verificada };
    });
    return {
      codigo: p.codigo, espacio: p.tema, segundo: codigoDeRubro(p.rubro), pregunta: p.pregunta, respuesta: p.respuesta,
      guias: fuentes.map((f) => f.guia), fechas: fuentes.map((f) => f.fecha),
    };
  });
}

/**
 * El SQL de las preguntas de ejemplo que faltan o cambiaron frente a su última
 * carga en las migraciones, o '' si no falta nada.
 */
export function sqlDeLosEjemplos(pais, ejemplos, textos = []) {
  const ultimas = ultimasCargas(textos);
  const faltan = ejemplos.filter((e) => ultimas.get(`${pais}|${e.codigo}`)?.linea !== llamadaDe(pais, e));
  if (faltan.length === 0) return '';
  return ['-- Las preguntas, con el rol de la comunidad: solo él ejecuta cargar_del_equipo.',
    'grant coddvisor_comunidad to current_user with set true, inherit false;',
    'set role coddvisor_comunidad;',
    ...faltan.map((e) => llamadaDe(pais, e)),
    'reset role;',
    'revoke coddvisor_comunidad from current_user;'].join('\n');
}

const leerMigraciones = () => readdirSync(MIGRACIONES).filter((n) => n.endsWith('.sql')).sort()
  .map((n) => readFileSync(join(MIGRACIONES, n), 'utf8'));

if (import.meta.main) {
  const [, , que, pais] = process.argv;
  if (!['guias', 'ejemplos'].includes(que) || !/^[A-Z]{2}$/.test(pais ?? '')) {
    console.error('Uso: node herramientas/comunidad/armar-carga.mjs <guias o ejemplos> <país, como PE>');
    process.exit(2);
  }
  const textos = leerMigraciones();
  const sql = que === 'guias'
    ? sqlDeLasGuias(pais, guiasDelSitio(), yaCargado(textos))
    : sqlDeLosEjemplos(pais, ejemplosParaCargar(pais, contenidoInicial(), guiasDelSitio(), textos), textos);
  if (sql === '') console.error(que === 'guias' ? 'No falta nada: cada guía del sitio y su fecha ya están en una migración.' : 'No falta nada: cada pregunta de ejemplo del documento ya está, igual, en una migración.');
  else console.log(sql);
}
