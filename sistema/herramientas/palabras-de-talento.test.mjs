// Prueba que los textos visibles de Talento no usan las palabras que dejó
// fuera la fundadora el 6-dic-2026 («Palabras de Talento»): nada de
// «empleado», «vacante» ni de un «no» que juzga a la persona. La regla y sus
// porqués están en arquitectura/bases/04-experiencia.md (EX-01 y EX-15) y en
// .claude/skills/textos/SKILL.md; la decisión de Talento, en
// arquitectura/talento/propuestas/talento-su-proximo-paso.md.
//
// Lee los textos visibles de los prototipos de Talento: las cadenas entre
// comillas y las plantillas del código, y el texto y los atributos que se leen
// del HTML. No lee los comentarios ni los nombres internos del código (una
// cadena de una sola palabra en minúsculas, como 'descartado' o 'salario', es
// una clave o un estado, no un texto que lee la persona).
//
// Excepciones, a la vista:
// - prototipos/talento/cargos.js no se lee: son los sinónimos ocultos del
//   buscador, para que quien escribe «empleada del hogar» encuentre el aviso.
// - Los términos legales (contrato, planilla, términos y condiciones) usan la
//   palabra de la ley. Van entre dos comentarios que lo dicen:
//     // palabras-legales: inicio
//     ...
//     // palabras-legales: fin
//   Lo que queda entre los dos no se revisa.
// - Una regla puede traer «salvo»: la frase exacta donde la palabra sí va. Se
//   quita del texto antes de buscar. Hoy son dos: «únase» en el cartel impreso
//   («Postule con su celular y únase al equipo.») y «rechazado» cuando habla de
//   un pago, no de una persona.
//
// La «ú» no es una letra para «\b» en JavaScript: por eso «únase» se busca con
// «(?<!\p{L})» delante.

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));

/** Los archivos con textos visibles de Talento. cargos.js queda fuera a propósito (ver arriba). */
export const ARCHIVOS = [
  'prototipos/talento/app.js',
  'prototipos/talento/datos.js',
  'prototipos/talento/almacen.js',
  'prototipos/talento/equipo.js',
  'prototipos/talento/index.html',
  'prototipos/talento-proximo-paso/app.js',
  'prototipos/talento-proximo-paso/index.html',
  // La maqueta del rediseño, el diseño a seguir desde el 7-dic-2026: lo que se copie de ahí a
  // producción tiene que llegar ya sin las palabras que la regla deja fuera.
  'prototipos/talento-rediseno/datos.js',
  'prototipos/talento-rediseno/nucleo.js',
  'prototipos/talento-rediseno/persona.js',
  'prototipos/talento-rediseno/cv.js',
  'prototipos/talento-rediseno/negocio.js',
  'prototipos/talento-rediseno/equipo.js',
  'prototipos/talento-rediseno/index.html',
];

/** Cada palabra que no sale en pantalla, con lo que dice la regla en su lugar. */
export const PROHIBIDAS = [
  { patron: /\bemplead[oa]s?\b/iu, palabra: 'empleado', reemplazo: '«integrante» (o «colaborador», «su gente»); para quien busca, «trabajo» o «puesto»' },
  { patron: /\bempleos?\b/iu, palabra: 'empleo', reemplazo: '«trabajo» («su primer trabajo»; «Avisos nuevos para usted»)' },
  { patron: /\bvacantes?\b/iu, palabra: 'vacante', reemplazo: '«Buscan {n} personas para el equipo.»; al dueño, «¿Cuántas personas necesita?» o «contrató a {k} de {n}»; en un rechazo, «puesto»' },
  { patron: /\bganar más\b/iu, palabra: 'Ganar más', reemplazo: '«Un mejor sueldo»' },
  { patron: /\bfinalista\b/iu, palabra: 'Finalista', reemplazo: '«Llegó a entrevista»' },
  { patron: /\blo descartó\b/iu, palabra: 'Lo descartó', reemplazo: '«No siguió con esta persona para {aviso} el {fecha}»' },
  { patron: /\ble falta\b/iu, palabra: 'Le falta', reemplazo: 'lo que ya tiene y el paso que sigue: «Ya completó {n} de {m}. Lo que sigue: {campo}.» o «Pedían {requisito}…»' },
  { patron: /\bno califica\b/iu, palabra: 'No califica', reemplazo: 'el hecho, un motivo de la lista cerrada y un paso: «Esta vez no quedó en {negocio}.»' },
  { patron: /\brechazad[oa]s?\b/iu, palabra: 'Rechazado', reemplazo: '«Esta vez no quedó en {negocio}.» con su motivo y un paso', salvo: /\b(?:tarjeta|transferencia|operación|pago)\b[^.]*\brechazad[oa]s?\b/giu },
  { patron: /\bdescartad[oa]s?\b/iu, palabra: 'Descartado', reemplazo: '«Esta vez no quedó en {negocio}.»; al dueño, «Esta vez no»' },
  { patron: /\bsalarios?\b/iu, palabra: 'Salario', reemplazo: '«Sueldo» («Sueldo al mes»)' },
  { patron: /\bpara otra oportunidad\b/iu, palabra: 'Para otra oportunidad', reemplazo: '«★ Le tienen en cuenta»' },
  { patron: /\botra oportunidad\b/iu, palabra: 'Otra oportunidad', reemplazo: '«★ Para la próxima»' },
  { patron: /(?<!\botra )\boportunidad(?:es)?\b(?! de crecer)/iu, palabra: 'oportunidad', reemplazo: 'solo «oportunidad de crecer», con un ascenso comprobado con la planilla' },
  { patron: /\bpostul[ae]\w*\s+gratis\b/iu, palabra: 'Postular gratis', reemplazo: '«Postular no le cuesta nada»' },
  { patron: /(?<!\p{L})únase\b/iu, palabra: 'Únase', reemplazo: 'solo en el cartel impreso; la tarjeta no nombra al negocio (RF-TAL-07)', salvo: /postule con su celular y únase al equipo/giu },
  { patron: /\besfuércese\b/iu, palabra: 'Esfuércese', reemplazo: 'el paso concreto que puede tocar' },
  { patron: /\bno pasó la prueba\b/iu, palabra: 'No pasó la prueba', reemplazo: 'el hecho, un motivo de la lista cerrada y un paso' },
  { patron: /\bno pide estudios\b/iu, palabra: 'No pide estudios', reemplazo: '«Cualquier nivel de estudios»' },
  { patron: /\btipo de persona\b/iu, palabra: 'tipo de persona', reemplazo: '«A quién busca»' },
  { patron: /\bbusc[ao] personal\b/iu, palabra: 'Busco personal', reemplazo: '«¿Necesita gente para su negocio?»; la pestaña, «Busco gente»' },
  { patron: /\blo que le está frenando\b/iu, palabra: 'Lo que le está frenando', reemplazo: '«Lo que le pidieron, y cómo conseguirlo»' },
  { patron: /\bla empresa\b/iu, palabra: 'la empresa', reemplazo: '«el negocio» (lo legal va entre las marcas de palabras legales)' },
  { patron: /\bver (?:a )?(?:mis |sus |los )?postulantes\b/iu, palabra: 'postulante como algo que se ve', reemplazo: '«Ver a quienes postulan»' },
  { patron: /¿\s*volvería a contratar/iu, palabra: '¿Volvería a contratar', reemplazo: 'preguntas de hechos: «¿Cumplió lo acordado?» y «¿Avisó cuando no podía ir?»' },
];

const MARCA_INICIO = /palabras-legales:\s*inicio/u;
const MARCA_FIN = /palabras-legales:\s*fin/u;

/** Atributos del HTML que la persona lee o escucha. */
const ATRIBUTOS_VISIBLES = /\b(?:placeholder|title|alt|aria-label|aria-description|content|value|label)\s*=\s*"([^"]*)"/giu;

/**
 * Lo que lee la persona dentro de un pedazo de HTML: el texto fuera de las
 * etiquetas y los atributos visibles. Las clases, los id y los data-* no.
 */
function textoDelHtml(html) {
  const partes = [];
  // Un pedazo que empieza a mitad de una etiqueta ('" class="x">Hola'): lo que
  // va antes del primer «>» es parte de la etiqueta.
  const primerCierre = html.indexOf('>');
  const primeraApertura = html.indexOf('<');
  let resto = primerCierre !== -1 && (primeraApertura === -1 || primerCierre < primeraApertura)
    ? html.slice(primerCierre + 1)
    : html;
  resto = resto.replace(/<[^>]*>?/gu, (etiqueta) => {
    for (const m of etiqueta.matchAll(ATRIBUTOS_VISIBLES)) partes.push(m[1]);
    return ' ';
  });
  return [resto, ...partes].join(' ');
}

/** Una cadena de una sola palabra en minúsculas y sin acentos es una clave o un estado del código. */
const esClave = (texto) => /^[a-z0-9_.:/#@-]*$/u.test(texto);

/**
 * Las cadenas de un archivo de JavaScript, con su línea: las de comillas
 * simples y dobles, y los pedazos de texto de las plantillas. Salta los
 * comentarios, las expresiones regulares y lo que está entre las marcas de
 * palabras legales.
 */
export function cadenasDelCodigo(fuente) {
  const cadenas = [];
  let i = 0;
  let linea = 1;
  let legal = false;
  let anterior = ''; // el último carácter con sentido, para saber si «/» abre una expresión regular
  const pilaDePlantillas = []; // cuántas llaves abiertas hay dentro de cada ${ } de una plantilla

  const avanzar = () => {
    if (fuente[i] === '\n') linea++;
    i++;
  };

  const leerPlantilla = () => {
    // i está justo después de «`» o de la «}» que cierra un ${ }.
    let texto = '';
    const inicio = linea;
    while (i < fuente.length) {
      const c = fuente[i];
      if (c === '\\') { texto += fuente[i + 1] ?? ''; avanzar(); avanzar(); continue; }
      if (c === '`') { avanzar(); if (!legal) cadenas.push({ linea: inicio, texto }); anterior = '`'; return; }
      if (c === '$' && fuente[i + 1] === '{') {
        avanzar(); avanzar();
        if (!legal) cadenas.push({ linea: inicio, texto });
        pilaDePlantillas.push(0);
        anterior = '{';
        return;
      }
      texto += c;
      avanzar();
    }
  };

  while (i < fuente.length) {
    const c = fuente[i];
    const s = fuente[i + 1];

    if (c === '/' && s === '/') {
      let comentario = '';
      while (i < fuente.length && fuente[i] !== '\n') { comentario += fuente[i]; avanzar(); }
      if (MARCA_INICIO.test(comentario)) legal = true;
      if (MARCA_FIN.test(comentario)) legal = false;
      continue;
    }
    if (c === '/' && s === '*') {
      avanzar(); avanzar();
      while (i < fuente.length && !(fuente[i] === '*' && fuente[i + 1] === '/')) avanzar();
      avanzar(); avanzar();
      continue;
    }
    if (c === '/' && (anterior === '' || '(,=:[!&|?{};+-*%<>~^'.includes(anterior))) {
      // Una expresión regular: se salta entera, con sus clases [...].
      avanzar();
      let enClase = false;
      while (i < fuente.length && fuente[i] !== '\n') {
        const r = fuente[i];
        if (r === '\\') { avanzar(); avanzar(); continue; }
        if (r === '[') enClase = true;
        else if (r === ']') enClase = false;
        else if (r === '/' && !enClase) { avanzar(); break; }
        avanzar();
      }
      while (/[a-z]/u.test(fuente[i] ?? '')) avanzar();
      anterior = ')';
      continue;
    }
    if (c === "'" || c === '"') {
      const inicio = linea;
      let texto = '';
      avanzar();
      while (i < fuente.length && fuente[i] !== c && fuente[i] !== '\n') {
        if (fuente[i] === '\\') { texto += fuente[i + 1] ?? ''; avanzar(); avanzar(); continue; }
        texto += fuente[i];
        avanzar();
      }
      avanzar();
      if (!legal) cadenas.push({ linea: inicio, texto });
      anterior = '"';
      continue;
    }
    if (c === '`') { avanzar(); leerPlantilla(); continue; }
    if (pilaDePlantillas.length) {
      if (c === '{') pilaDePlantillas[pilaDePlantillas.length - 1]++;
      if (c === '}') {
        if (pilaDePlantillas[pilaDePlantillas.length - 1] === 0) {
          pilaDePlantillas.pop();
          avanzar();
          leerPlantilla();
          continue;
        }
        pilaDePlantillas[pilaDePlantillas.length - 1]--;
      }
    }
    if (!/\s/u.test(c)) anterior = c;
    avanzar();
  }
  return cadenas;
}

/** Los textos de un archivo de HTML, con su línea, sin comentarios ni estilos; el JavaScript de adentro se lee como código. */
export function textosDelHtml(fuente) {
  const textos = [];
  let legal = false;
  // Los comentarios y los estilos se vuelven espacios del mismo largo, para no mover las líneas.
  const blanco = (m) => m.replace(/[^\n]/gu, ' ');
  const limpio = fuente
    .replace(/<!--[\s\S]*?-->/gu, (m) => {
      if (MARCA_INICIO.test(m)) return '\u0001' + blanco(m).slice(1);
      if (MARCA_FIN.test(m)) return '\u0002' + blanco(m).slice(1);
      return blanco(m);
    })
    .replace(/<style[\s\S]*?<\/style>/giu, blanco);
  const conScripts = limpio.replace(/(<script[^>]*>)([\s\S]*?)(<\/script>)/giu, (m, abre, codigo, cierra) => {
    const primeraLinea = limpio.slice(0, limpio.indexOf(m)).split('\n').length;
    for (const cadena of cadenasDelCodigo(codigo)) {
      textos.push({ linea: primeraLinea + cadena.linea - 1, texto: cadena.texto, html: true });
    }
    return abre + blanco(codigo) + cierra;
  });
  conScripts.split('\n').forEach((texto, n) => {
    if (texto.includes('\u0001')) legal = true;
    if (!legal) textos.push({ linea: n + 1, texto, html: true });
    if (texto.includes('\u0002')) legal = false;
  });
  return textos;
}

/** Los hallazgos de un archivo: dónde aparece cada palabra prohibida y con qué reemplazarla. */
export function revisarArchivo(ruta, fuente) {
  const textos = ruta.endsWith('.html')
    ? textosDelHtml(fuente)
    : cadenasDelCodigo(fuente).map((c) => ({ ...c, html: true }));
  const hallazgos = [];
  for (const { linea, texto, html } of textos) {
    if (esClave(texto)) continue;
    const visible = html ? textoDelHtml(texto) : texto;
    for (const { patron, palabra, reemplazo, salvo } of PROHIBIDAS) {
      const m = (salvo ? visible.replace(salvo, ' ') : visible).match(patron);
      if (m) hallazgos.push(`${ruta}:${linea}: «${m[0]}» (regla «${palabra}»); use ${reemplazo}. Texto: ${JSON.stringify(visible.trim().slice(0, 120))}`);
    }
  }
  return hallazgos;
}

describe('palabras de Talento (decisión del 6-dic-2026)', () => {
  for (const ruta of ARCHIVOS) {
    test(`${ruta} no usa palabras que la regla deja fuera de pantalla`, async () => {
      const fuente = await readFile(`${RAIZ}${ruta}`, 'utf8');
      const hallazgos = revisarArchivo(ruta, fuente);
      assert.deepEqual(hallazgos, [], `\n${hallazgos.join('\n')}`);
    });
  }

  for (const [caso, codigo] of [
    ['«vacantes» en una plantilla', 'var t = `Hay ${n} vacantes en ${negocio}`;'],
    ['«Finalista» en una etiqueta', "var t = '<span class=\"x\">Finalista</span>';"],
    ['«Le falta» al perfil', "var t = 'Le falta: foto y DNI.';"],
    ['«empleo» en un título', 'var t = "Avisos de empleos nuevos";'],
    ['«Otra oportunidad» en un botón', "var b = ['reserva', '★ Otra oportunidad'];"],
    ['«¿Volvería a contratar» en una pregunta', "var p = '¿Volvería a contratar a esta persona?';"],
    ['«Salario» en un filtro', "var h = '<h3>Salario al mes</h3>';"],
    ['«Usted fue descartada»', "var t = 'Usted fue descartada.';"],
    ['«rechazada» dicho a una persona', "var t = 'Su postulación fue rechazada.';"],
    ['«Postular gratis»', "var t = 'Postular gratis';"],
    ['«Únase» en la tarjeta', "var t = 'Únase a Pollería Doña Rosa';"],
    ['«oportunidad» como nombre general', "var t = 'Nuevas oportunidades cerca de usted';"],
    ['«Ver mis postulantes»', "var t = 'Ver mis postulantes';"],
  ]) {
    test(`atrapa ${caso}`, () => {
      assert.equal(revisarArchivo('prueba.js', codigo).length, 1);
    });
  }

  for (const [caso, codigo] of [
    ['un comentario', '// En pantalla nunca se dice «vacante».\nvar x = 1;'],
    ['una propiedad del código', 'var n = a.vacantes + op.vacantes;'],
    ['un estado del código', "if (p.etapa === 'descartado') {}"],
    ['una clase del HTML', "var t = '<div class=\"tarjeta-vacante\">Hola</div>';"],
    ['el panel del dueño, que sí dice «Le faltan»', "var t = '{puesto}: contrató a {k} de {n}. Le faltan {m}.';"],
    ['un pago rechazado', "var t = 'La tarjeta fue rechazada por el banco.';"],
    ['«únase» en el cartel impreso', "var t = 'Postule con su celular y únase al equipo.';"],
    ['«oportunidad de crecer»', "var t = 'Una oportunidad de crecer en su negocio';"],
    ['un término legal marcado', "// palabras-legales: inicio\nvar t = 'El empleador y el trabajador';\nvar u = 'el empleado';\n// palabras-legales: fin"],
    ['una expresión regular', "var ok = /empleo|vacante/.test(x);"],
  ]) {
    test(`deja pasar ${caso}`, () => {
      assert.deepEqual(revisarArchivo('prueba.js', codigo), []);
    });
  }
});
