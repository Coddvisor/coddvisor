// La cita de una norma partida en capítulos enlaza el PDF del capítulo que trae su artículo.
//
// SUNAT publica el Reglamento de Comprobantes de Pago en cinco PDF, uno por capítulo. La guía «Lo
// que sus ventas le dicen de su cliente» enlazaba el art. 5 al capítulo II y el art. 15 al III. Los
// dos enlaces abrían, así que ninguna prueba lo vio: lo encontró una persona, y la #124 lo corrigió
// el 28-nov-2026. Esta prueba busca cada artículo citado en normas-por-capitulo.json, que dice qué
// artículos trae cada PDF, de dónde salió y cuándo se comprobó.
//
// Qué lee, en todos los archivos de src/:
// - Las fuentes del encabezado de cada guía, con el mismo lector que usa Astro.
// - Los enlaces escritos como <a href="...">texto</a> o [texto](dirección).
// - Cada dirección escrita hacia la carpeta de una norma del mapa. Si no es de una fuente o de un
//   enlace que la prueba sabe leer, falla: lo que no se revisa no es una regla (principio 10).
//
// Cómo decide: la norma citada es la que se nombra antes del artículo. En «R.S. 156-2013/SUNAT,
// art. 2: cambia el Reglamento...», el Reglamento solo se menciona. Si el texto de un enlace dice
// solo «art. 15», o si lleva a la carpeta de la norma sin nombrarla («SUNAT»), la norma y el
// artículo salen de su línea. Son artículos los números que siguen a «art.», «arts.» o «artículo»,
// y los que vienen después tras una coma, «y», «o», «a» o «al». En «art. 5, num. 1 y 5», el
// último 5 es un numeral.
//
// Lo que acepta no ver (lo mira quien revisa el cambio):
// - Que el enlace abra. La prueba no entra a SUNAT: compara con lo comprobado en la fecha del mapa.
//   Si SUNAT cambia el nombre de un PDF o mueve un artículo, se vuelve a comprobar el mapa.
// - Que el artículo diga lo que dice la guía. Solo revisa que el enlace lleve a su capítulo.
// - Una cita escrita fuera del texto de su enlace, si el enlace no va a la carpeta de la norma. El
//   sitio nombra normas sin enlazarlas («TUO de la Ley del IGV, art. 17», en igv.astro), y no se
//   sabe de qué enlace es cada una.
// - Una norma nombrada de una forma que su «se_cita_como» no trae, con un enlace fuera de su carpeta.
// - Un enlace armado por el programa (href={...}) hacia fuera de la carpeta.
// - Las normas que no están en el mapa, aunque SUNAT también las parta en capítulos.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// El lector de encabezados de Astro 7, el mismo con que el sitio lee cada guía. Astro va fija: si una
// versión nueva lo mueve, esta línea falla el día que se sube Astro a propósito.
import { parseFrontmatter } from '@astrojs/internal-helpers/frontmatter';

const SITIO = fileURLToPath(new URL('../', import.meta.url));
const { normas: NORMAS } = JSON.parse(readFileSync(new URL('normas-por-capitulo.json', import.meta.url), 'utf8'));

// Para comparar nombres: minúsculas, un solo espacio (también el duro) y «/» igual que «-».
const normal = (texto) => texto.toLowerCase().replace(/\s+/g, ' ').replace(/\//g, '-');
// Una dirección sin «https://», «www.», puerto ni barras repetidas: así se reconoce también una mal escrita.
const sinAdornos = (enlace) => enlace.toLowerCase().replace(/^[a-z]+:\/\//, '').replace(/^www\./, '').replace(/^([^/]*?):\d+/, '$1').replace(/\/{2,}/g, '/');
const carpetaDe = (norma) => sinAdornos(norma.carpeta).replace(/\/$/, '');
const apuntaA = (enlace, norma) => sinAdornos(enlace).includes(carpetaDe(norma));
// Cuántas veces escribe un texto la carpeta de una norma, también con puerto, barras de más o mayúsculas.
function vecesQueEscribe(texto, norma) {
  const escapar = (parte) => parte.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const [anfitrion, ...ruta] = carpetaDe(norma).split('/');
  return (texto.match(new RegExp(`${escapar(anfitrion)}(?::\\d+)?${ruta.map((parte) => `/+${escapar(parte)}`).join('')}`, 'gi')) || []).length;
}
const capituloDe = (norma, articulo) => Object.keys(norma.capitulos).find((archivo) => norma.capitulos[archivo].includes(articulo));
const arts = (lista) => (lista.length === 1 ? `el art. ${lista[0]}` : `los arts. ${lista.slice(0, -1).join(', ')} y ${lista.at(-1)}`);
const esta = (lista) => (lista.length === 1 ? 'está' : 'están');
const direcciones = (n) => (n === 1 ? 'una dirección' : `${n} direcciones`);

// Un artículo: «5», «5°», «16-A», «16°-A». Lo que sigue a un punto («4.1») es un numeral del mismo
// artículo, y una letra con paréntesis («1 a)»), un literal.
const ARTICULO = String.raw`(\d+)(?:\s*[°º])?(?:-([A-Za-z])(?![\p{L}\p{N}]))?(?:\.\d+)*(?:\s+[a-z]\))?`;
// «art.», «art», «art.º», «arts.», «artículo» o «artículo N°», y los artículos que siguen. En un rango
// («arts. 11 a 15») bastan las puntas: un capítulo trae artículos seguidos.
const PALABRA = String.raw`(?<![\p{L}\p{N}])(?:arts?\.?\s*[°º]?|art[íi]culos?)(?:\s*(?:Nro|N)\.?\s*[°º]?)?\s*`;
const LISTA = new RegExp(String.raw`${PALABRA}${ARTICULO}(?:\s*(?:,|y|o|al|a)\s*${ARTICULO})*`, 'giu');
const UNO = new RegExp(ARTICULO, 'giu');
const SIN_PALABRA = new RegExp(`^${PALABRA}`, 'iu');

function articulosCitados(texto) {
  const citados = [];
  for (const [lista] of texto.matchAll(LISTA)) {
    for (const [, numero, letra] of lista.replace(SIN_PALABRA, '').matchAll(UNO)) citados.push(letra ? `${numero}-${letra.toUpperCase()}` : numero);
  }
  return [...new Set(citados)];
}

// Las normas del mapa que nombra un texto. Si un nombre está dentro de otro («Ley del Impuesto a la
// Renta» en «Reglamento de la Ley del Impuesto a la Renta»), cuenta solo el más largo.
function nombradas(texto, normas) {
  const halladas = normas
    .map((norma) => ({ norma, nombre: norma.se_cita_como.map(normal).filter((nombre) => normal(texto).includes(nombre)).sort((a, b) => b.length - a.length)[0] }))
    .filter((hallada) => hallada.nombre);
  return halladas.filter((h) => !halladas.some((otra) => otra.nombre !== h.nombre && otra.nombre.includes(h.nombre))).map((h) => h.norma);
}

// De qué normas del mapa es una cita y qué artículos cita. La norma es la que se nombra antes del
// primer artículo (o, si no cita ninguno, antes de los dos puntos); si antes no hay nada («art. 15
// del Reglamento...»), la que nombra el texto entero.
function queNorma({ texto, enlace = '', contexto = '' }, normas = NORMAS) {
  const primera = texto.search(LISTA);
  const delante = primera >= 0 ? texto.slice(0, primera) : texto.split(':')[0];
  const porSuTexto = nombradas(delante.trim() ? delante : texto, normas);
  if (porSuTexto.length > 0 || !contexto || nombradas(texto, normas).length > 0) return { citadas: porSuTexto, articulos: articulosCitados(texto) };
  // El texto de un enlace no nombra ninguna norma del mapa. Si dice solo el artículo («art. 15») o si
  // lleva a la carpeta de una norma («SUNAT»), la norma y el artículo salen de su línea.
  const soloArticulo = !delante.trim();
  if (!soloArticulo && !normas.some((norma) => apuntaA(enlace, norma))) return { citadas: [], articulos: [] };
  return { citadas: nombradas(contexto, normas), articulos: articulosCitados(soloArticulo ? texto : contexto), deLaLinea: true };
}

// Lo que está mal en una cita { donde, texto, enlace, contexto }. Nada si está bien o si no es de una norma del mapa.
function revisarCita(cita, { normas = NORMAS } = {}) {
  const { donde, texto, enlace } = cita;
  const { citadas, articulos, deLaLinea } = queNorma(cita, normas);
  const enlazada = normas.find((norma) => apuntaA(enlace, norma));
  if (citadas.length === 0 && !enlazada) return [];
  const corta = `«${texto.length > 70 ? texto.slice(0, 70) + '…' : texto}»`;
  const deOtra = deLaLinea ? ' Si el enlace es de otra norma, escriba su nombre en el texto del enlace.' : '';
  if (citadas.length > 1) return [`${donde}: ${corta} cita más de una norma. Ponga cada una en su propia fuente, con su enlace.`];
  if (citadas.length === 0) {
    const porque = nombradas(texto, normas).includes(enlazada)
      ? `cita primero otra norma. Ponga el ${enlazada.norma} en su propia fuente`
      : 'no lo cita. Escriba la norma y su artículo en el texto del enlace';
    return [`${donde}: ${corta} enlaza el ${enlazada.norma}, pero ${porque}.`];
  }
  const [norma] = citadas;
  // Un enlace puede llevar a una página del PDF («#page=48»): se revisa el PDF.
  const destino = enlace.split('#')[0];
  if (articulos.length === 0) {
    // Una mención general, sin artículo, puede llevar al índice de la norma.
    if (destino === norma.carpeta) return [];
    return [`${donde}: ${corta} no dice el artículo. Escríbalo («art. 15») para enlazar su capítulo, o enlace el índice de la norma: ${norma.carpeta}${deOtra}`];
  }
  const sinCapitulo = articulos.filter((articulo) => !capituloDe(norma, articulo));
  if (sinCapitulo.length > 0) {
    return [`${donde}: ${corta}: ${arts(sinCapitulo)} no ${esta(sinCapitulo)} en el mapa del ${norma.norma}, comprobado el ${norma.comprobado}. Revise el número o vuelva a comprobar pruebas/normas-por-capitulo.json.${deOtra}`];
  }
  const capitulos = [...new Set(articulos.map((articulo) => capituloDe(norma, articulo)))];
  if (capitulos.length > 1) return [`${donde}: ${corta}: ${arts(articulos)} ${esta(articulos)} en ${capitulos.join(' y ')}. Un enlace lleva a un solo PDF: ponga una fuente por capítulo.${deOtra}`];
  const debe = norma.carpeta + capitulos[0];
  if (destino !== debe) return [`${donde}: ${corta} enlaza ${enlace}, pero ${arts(articulos)} ${esta(articulos)} en ${debe}.${deOtra}`];
  return [];
}

// Las extensiones que Astro publica como markdown (SUPPORTED_MARKDOWN_FILE_EXTENSIONS), y .mdx.
const MARKDOWN = /\.(md|mdx|markdown|mdown|mkdn|mkd|mdwn)$/i;
const ANCLA = /<a\b[^>]*?\bhref="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi;
const ENLACE_MD = /\[([^\]\n]+)\]\(\s*<?([^\s)>]+)>?[^)\n]*\)/g;
const lineaDe = (texto, indice) => texto.slice(0, indice).split('\n').length;
const textoDeHtml = (html) => html.replace(/<[^>]*>/g, '').replace(/&nbsp;|&#160;|&#xa0;/gi, ' ').replace(/&deg;|&#176;|&ordm;|&#186;/gi, '°').replace(/\s+/g, ' ').trim();
const nombraAlguna = (valor) => NORMAS.some((norma) => nombradas(valor, [norma]).length > 0 || apuntaA(valor, norma));

// Un enlace del cuerpo, con su línea: de ahí sale la norma si su texto dice solo «art. 15».
function enlaceDe(ruta, cuerpo, m, texto, enlace) {
  const inicio = cuerpo.lastIndexOf('\n', m.index) + 1;
  const fin = cuerpo.indexOf('\n', m.index + m[0].length);
  return { donde: `${ruta}:${lineaDe(cuerpo, m.index)}`, texto, enlace, contexto: textoDeHtml(cuerpo.slice(inicio, fin < 0 ? undefined : fin)) };
}

// Las citas con enlace de un archivo, la fecha en que se verificó (si es una guía) y lo que tiene de
// una norma del mapa que no se pudo leer.
function leerArchivo(ruta, texto) {
  const citas = [];
  const errores = [];
  let cuerpo = texto;
  let verificada = null;
  if (MARKDOWN.test(ruta)) {
    let encabezado = {};
    try {
      // «empty-with-lines» deja el cuerpo con sus mismos números de línea.
      ({ frontmatter: encabezado, content: cuerpo } = parseFrontmatter(texto, { frontmatter: 'empty-with-lines' }));
    } catch (error) {
      errores.push(`${ruta}: Astro no puede leer su encabezado (${error.message.split('\n')[0]}).`);
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(encabezado.verificada ?? ''))) verificada = String(encabezado.verificada);
    const fuentes = encabezado.fuentes ?? [];
    (Array.isArray(fuentes) ? fuentes : [fuentes]).forEach((fuente, i) => {
      if (typeof fuente?.norma === 'string' && typeof fuente?.enlace === 'string') {
        const indice = texto.indexOf(fuente.norma);
        citas.push({ donde: indice >= 0 ? `${ruta}:${lineaDe(texto, indice)}` : `${ruta}, fuente ${i + 1}`, texto: fuente.norma, enlace: fuente.enlace });
      } else if (nombraAlguna(JSON.stringify(fuente ?? ''))) {
        errores.push(`${ruta}: la fuente ${i + 1} no es un par «norma» y «enlace»: ${JSON.stringify(fuente).slice(0, 80)}`);
      }
    });
  }
  for (const m of cuerpo.matchAll(ANCLA)) citas.push(enlaceDe(ruta, cuerpo, m, textoDeHtml(m[2]), m[1]));
  for (const m of cuerpo.matchAll(ENLACE_MD)) citas.push(enlaceDe(ruta, cuerpo, m, textoDeHtml(m[1]), m[2]));
  // Toda dirección escrita hacia la carpeta de una norma del mapa tiene que haberse leído como cita.
  for (const norma of NORMAS) {
    const escritas = vecesQueEscribe(texto, norma);
    const leidas = citas.filter((cita) => apuntaA(cita.enlace, norma)).length;
    if (escritas !== leidas) {
      errores.push(`${ruta}: trae ${direcciones(escritas)} del ${norma.norma} y la prueba leyó ${leidas} como cita. Escriba cada una como fuente del encabezado, <a href="...">cita</a> o [cita](dirección).`);
    }
  }
  return { ruta, citas, errores, verificada };
}

const leerSitio = () => readdirSync(path.join(SITIO, 'src'), { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile())
  .map((e) => path.join(e.parentPath, e.name))
  .map((archivo) => leerArchivo(path.relative(SITIO, archivo).split(path.sep).join('/'), readFileSync(archivo, 'utf8')));

const R = 'https://www.sunat.gob.pe/legislacion/comprob/regla/';
const caso = (texto, enlace, contexto) => ({ donde: 'caso', texto, enlace, contexto });
// Lo que dice la prueba de un archivo de ejemplo: sus errores de lectura y los de sus citas.
const errores = (ruta, texto) => {
  const leido = leerArchivo(ruta, texto);
  return [...leido.errores, ...leido.citas.flatMap((cita) => revisarCita(cita))].join('\n');
};

test('el mapa dice de dónde salió y cuándo se comprobó, y ningún artículo está en dos capítulos', () => {
  assert.ok(NORMAS.length > 0);
  const hoy = new Date().toISOString().slice(0, 10);
  for (const norma of NORMAS) {
    assert.ok(norma.norma && norma.se_cita_como.length > 0, 'cada norma dice su nombre y cómo se cita');
    assert.match(norma.carpeta, /^https:\/\/\S+\/$/, `${norma.norma}: la carpeta es una dirección https que termina en /`);
    assert.match(norma.fuente, /^https:\/\//, `${norma.norma}: falta de dónde salió el mapa`);
    const fechaReal = /^\d{4}-\d{2}-\d{2}$/.test(norma.comprobado) && new Date(`${norma.comprobado}T00:00:00Z`).toISOString().startsWith(norma.comprobado);
    assert.ok(fechaReal && norma.comprobado <= hoy, `${norma.norma}: «comprobado» no es una fecha real y pasada (AAAA-MM-DD)`);
    assert.ok(norma.como_se_comprobo.length > 40, `${norma.norma}: falta cómo se comprobó`);
    const todos = Object.values(norma.capitulos).flat();
    assert.equal(new Set(todos).size, todos.length, `${norma.norma}: un artículo está en dos capítulos`);
    for (const archivo of Object.keys(norma.capitulos)) assert.match(archivo, /^(?!\/)\S+\.(pdf|html?)$/);
    // Cada artículo del mapa se lee igual cuando una guía lo cita.
    for (const articulo of todos) assert.deepEqual(articulosCitados(`art. ${articulo}`), [articulo]);
  }
  assert.ok(!new Date('2026-02-30T00:00:00Z').toISOString().startsWith('2026-02-30'), 'la revisión de la fecha atrapa un día que no existe');
});

test('solo son artículos los números que siguen a «art.»: un numeral, un inciso o un monto no cuentan', () => {
  const casos = [
    ['Reglamento de Comprobantes de Pago, art. 5, num. 1 y 5: en servicios, al terminar', ['5']],
    ['Reglamento de Comprobantes de Pago, art. 5, nums. 1, 4 y 5: si le pagan antes', ['5']],
    ['Reglamento de Comprobantes de Pago, art. 5, numeral 5: en los servicios', ['5']],
    ['Reglamento de Comprobantes de Pago, art. 8, inciso 3.10', ['8']],
    ['Reglamento de Comprobantes de Pago, art. 8, num. 1, inc. 1.7, 1.8, 1.11 a 1.13: la factura', ['8']],
    ['Reglamento de Comprobantes de Pago, art. 15: hasta S/ 5 a un consumidor final; más de S/ 700', ['15']],
    ['Reglamento de Comprobantes de Pago, art. 15 - a un consumidor final', ['15']],
    ['Reglamento de Comprobantes de Pago (R.S. 007-99/SUNAT), art. 4, num. 1, inc. 1.1 a) y b): factura; num. 3, inc. 3.2: boleta', ['4']],
    ['Reglamento de Comprobantes de Pago, arts. 4 y 8: qué se emite y qué lleva', ['4', '8']],
    ['Reglamento de Comprobantes de Pago, arts. 1 a) y 7', ['1', '7']],
    ['Reglamento de Comprobantes de Pago, artículo 16°-A: las guías', ['16-A']],
    ['Reglamento de Comprobantes de Pago, arts. 11 a 15', ['11', '15']],
    ['Reglamento de Comprobantes de Pago, art. 4.1', ['4']],
    ['R.S. 007-99/SUNAT, Art. 10°, num. 1.1 y 1.4', ['10']],
    ['Reglamento de Comprobantes de Pago, artículo N° 15', ['15']],
    ['Reglamento de Comprobantes de Pago, Art 15', ['15']],
    ['Reglamento de Comprobantes de Pago, art.º 15', ['15']],
    ['Reglamento de Comprobantes de Pago, art. 15', ['15']],
    ['Reglamento de Comprobantes de Pago: la lista de comprobantes', []],
  ];
  for (const [texto, esperado] of casos) assert.deepEqual(articulosCitados(texto), esperado, texto);
});

test('el error que encontró una persona: el art. 5 enlazado al capítulo II y el art. 15 al III', () => {
  // Las fuentes de «Lo que sus ventas le dicen de su cliente» antes de la #124, tal como estaban.
  const antes = [
    '---',
    'titulo: "Lo que sus ventas le dicen de su cliente"',
    'fuentes:',
    '  - norma: "Reglamento de Comprobantes de Pago (R.S. 007-99/SUNAT), art. 10, num. 1.1 y 1.4: la nota de crédito se emite por anulaciones, descuentos, bonificaciones y devoluciones; en ventas a consumidores finales, el descuento consta en el mismo comprobante"',
    `    enlace: "${R}capituloIII.pdf"`,
    '  - norma: "Reglamento de Comprobantes de Pago, art. 5, num. 1: en la venta de bienes, el comprobante se emite al entregar el bien o al cobrar, lo que ocurra primero"',
    `    enlace: "${R}capituloII.pdf"`,
    '  - norma: "Reglamento de Comprobantes de Pago, art. 15: hasta S/ 5 a un consumidor final, el comprobante es facultativo, salvo que lo pida"',
    `    enlace: "${R}capituloIII.pdf"`,
    '---',
    'El cuerpo de la guía.',
    '',
  ].join('\n');
  const { citas, errores: deLectura } = leerArchivo('src/articulos/ventas-cliente.md', antes);
  assert.deepEqual(deLectura, []);
  assert.equal(citas.length, 3);
  assert.deepEqual(citas.flatMap((cita) => revisarCita(cita)).map((e) => e.replace(/«[^»]*»/, '«…»')), [
    `src/articulos/ventas-cliente.md:6: «…» enlaza ${R}capituloII.pdf, pero el art. 5 está en ${R}capituloI.pdf.`,
    `src/articulos/ventas-cliente.md:8: «…» enlaza ${R}capituloIII.pdf, pero el art. 15 está en ${R}capituloIV.pdf.`,
  ]);
  // Con la corrección de la #124, las tres pasan.
  const despues = antes.replace(`${R}capituloII.pdf`, `${R}capituloI.pdf`).replace(/capituloIII\.pdf"\n---/, 'capituloIV.pdf"\n---');
  assert.equal(errores('src/articulos/ventas-cliente.md', despues), '');
});

test('una cita que no se puede revisar también falla', () => {
  const casos = [
    [caso('Reglamento de Comprobantes de Pago, arts. 5 y 8', `${R}capituloI.pdf`), /los arts\. 5 y 8 están en capituloI\.pdf y capituloIII\.pdf/],
    // Un numeral sin «num.» se lee como artículo, y el mensaje dice cuál leyó.
    [caso('Reglamento de Comprobantes de Pago, art. 8, 1.7', `${R}capituloIII.pdf`), /los arts\. 8 y 1 están en/],
    [caso('Reglamento de Comprobantes de Pago: la lista de comprobantes', `${R}capituloI.pdf`), /no dice el artículo/],
    [caso('Reglamento de Comprobantes de Pago, art. 99', `${R}capituloV.pdf`), /el art\. 99 no está en el mapa/],
    [caso('Código Tributario, art. 174: no emitir comprobantes', `${R}capituloIV.pdf`), /pero no lo cita/],
    // Otra norma va primero: el enlace al Reglamento no es de esa norma.
    [caso('Ley del IGV, art. 5, y Reglamento de Comprobantes de Pago, art. 15', `${R}capituloIV.pdf`), /cita primero otra norma/],
    [caso('TUO de la Ley del IGV, art. 4, y Reglamento de Comprobantes de Pago, artículo N° 15', `${R}capituloI.pdf`), /cita primero otra norma/],
    // La resolución que aprobó el Reglamento (dos páginas) no trae sus artículos.
    [caso('Reglamento de Comprobantes de Pago, art. 15', 'https://www.sunat.gob.pe/legislacion/superin/1999/007.pdf'), /está en https:\/\/www\.sunat\.gob\.pe\/legislacion\/comprob\/regla\/capituloIV\.pdf/],
    [caso('Resolución de Superintendencia N° 007-99-SUNAT, art. 15', 'https://www.sunat.gob.pe/legislacion/superin/1999/007.pdf'), /está en .*capituloIV\.pdf/],
    [caso('Reglamento de Comprobante de Pago, art. 15', 'https://busquedas.elperuano.pe/normaslegales/1'), /está en .*capituloIV\.pdf/],
    [caso('Reglamento de los Comprobantes de Pago, art. 15', 'https://www.gob.pe/x'), /está en .*capituloIV\.pdf/],
    [caso('Reglamento de Comprobantes  de Pago, art. 15', 'https://www.gob.pe/x'), /está en .*capituloIV\.pdf/],
    // La dirección se escribe igual que en el mapa.
    [caso('Reglamento de Comprobantes de Pago, art. 15', 'http://sunat.gob.pe/legislacion/comprob/regla/capituloIV.pdf'), /está en https:\/\/www\.sunat/],
    [caso('Reglamento de Comprobantes de Pago, art. 15', 'https://www.sunat.gob.pe:443/legislacion//comprob/regla/capituloIV.pdf'), /está en https:\/\/www\.sunat/],
    [caso('SUNAT', 'https://www.sunat.gob.pe:443/legislacion/comprob/regla/capituloIII.pdf'), /pero no lo cita/],
    [caso('Reglamento de Comprobantes de Pago, art. 15', `${R}capituloIV.pdf?v=2`), /está en .*capituloIV\.pdf/],
    // Un enlace que dice solo el artículo toma la norma de su línea.
    [caso('art. 15', 'https://www.sunat.gob.pe/legislacion/superin/1999/007.pdf', 'Según el art. 15 del Reglamento de Comprobantes de Pago, hasta S/ 5'), /está en .*capituloIV\.pdf\. Si el enlace es de otra norma/],
  ];
  for (const [cita, error] of casos) assert.match(revisarCita(cita).join('\n'), error, cita.texto);
  // Con dos normas en el mapa, una fuente que nombra las dos no sabe a cuál enlazar...
  const ejemplo = { ...NORMAS[0], norma: 'Ley de ejemplo', se_cita_como: ['Ley de ejemplo'], carpeta: 'https://www.ejemplo.pe/ley/' };
  assert.match(revisarCita(caso('Ley de ejemplo y Reglamento de Comprobantes de Pago, art. 15', `${R}capituloIV.pdf`), { normas: [...NORMAS, ejemplo] }).join(), /cita más de una norma/);
  // ...salvo que un nombre esté dentro del otro: entonces es el más largo.
  const suReglamento = { ...ejemplo, norma: 'Reglamento de la Ley de ejemplo', se_cita_como: ['Reglamento de la Ley de ejemplo'], carpeta: 'https://www.ejemplo.pe/regla/' };
  assert.deepEqual(revisarCita(caso('Reglamento de la Ley de ejemplo, art. 15', 'https://www.ejemplo.pe/regla/capituloIV.pdf'), { normas: [ejemplo, suReglamento] }), []);
});

test('lo que está bien escrito pasa, aunque no sea la forma de siempre', () => {
  const bien = [
    caso('Reglamento de Comprobantes de Pago, art. 16-A', `${R}capituloIV.pdf`),
    caso('Reglamento de Comprobantes de Pago, art. 15: hasta S/ 5', `${R}capituloIV.pdf#page=48`),
    caso('Reglamento de Comprobantes de Pago, artículo N° 15', `${R}capituloIV.pdf`),
    caso('art. 15 del Reglamento de Comprobantes de Pago', `${R}capituloIV.pdf`),
    // Una mención general, sin artículo, lleva al índice de la norma.
    caso('Reglamento de Comprobantes de Pago', R),
    // Otras normas que solo mencionan el Reglamento no son el Reglamento.
    caso('R.S. 156-2013/SUNAT, art. 2: sustituye el art. 1 del Reglamento de Comprobantes de Pago', 'https://www.sunat.gob.pe/legislacion/superin/2013/156-2013.pdf'),
    caso('D.L. 25632, art. 1: lo que dice el Reglamento de Comprobantes de Pago', 'https://www.sunat.gob.pe/legislacion/comprob/ley/ley.pdf'),
    caso('Código Tributario, art. 174', 'https://www.sunat.gob.pe/legislacion/codigo/tablaI.pdf'),
    // Un enlace que dice solo el artículo, con la norma en su línea, y bien enlazado.
    caso('art. 15', `${R}capituloIV.pdf`, 'Según el art. 15 del Reglamento de Comprobantes de Pago, hasta S/ 5'),
  ];
  for (const cita of bien) assert.deepEqual(revisarCita(cita), [], `${cita.texto} → ${cita.enlace}`);
});

test('una fuente o un enlace que la prueba no sabe leer falla: no se salta', () => {
  const guia = (fuentes, cuerpo = '') => ['---', 'titulo: "Una guía"', 'fuentes:', ...fuentes, '---', cuerpo, ''].join('\n');
  // Una dirección suelta en el cuerpo, o dentro de un dato de programa.
  assert.match(errores('src/articulos/x.md', guia([], `Vea ${R}capituloIII.pdf, art. 15.`)), /trae una dirección del Reglamento[^\n]*leyó 0 como cita/);
  assert.match(errores('src/datos/x.ts', `export const f = { norma: 'Reglamento de Comprobantes de Pago, art. 15', href: '${R}capituloIV.pdf' };`), /trae una dirección del Reglamento/);
  // Un archivo de cualquier tipo, también uno que la prueba no conoce.
  assert.match(errores('src/datos/fuentes.yml', `- norma: Reglamento de Comprobantes de Pago, art. 15\n  enlace: ${R}capituloIII.pdf\n`), /trae una dirección del Reglamento/);
  // Una fuente que no es un par norma y enlace.
  assert.match(errores('src/articulos/x.md', guia(['  - "Reglamento de Comprobantes de Pago, art. 15"'])), /la fuente 1 no es un par «norma» y «enlace»/);
  // Un enlace a la carpeta que no dice la norma: se revisa con su línea, y si la línea tampoco la
  // dice, falla.
  assert.match(errores('src/pages/x.astro', `<li>Monto mínimo: Reglamento de Comprobantes de Pago, art. 15. <a href="${R}capituloIII.pdf">SUNAT</a></li>`), /«SUNAT» enlaza .*capituloIII\.pdf, pero el art\. 15 está en .*capituloIV\.pdf\. Si el enlace es de otra norma/);
  assert.match(errores('src/pages/x.astro', `<li>Monto mínimo: <a href="${R}capituloIV.pdf">SUNAT</a></li>`), /«SUNAT» enlaza el Reglamento[^\n]*pero no lo cita/);
  // Al estilo de igv.astro, con el capítulo que es, pasa.
  assert.equal(errores('src/pages/x.astro', `<li>Monto mínimo: Reglamento de Comprobantes de Pago, art. 15. <a href="${R}capituloIV.pdf" rel="noopener">SUNAT</a></li>`), '');
});

test('el encabezado se lee como lo lee Astro, en cualquier forma que Astro acepte', () => {
  const fuente = ['  - norma: "Reglamento de Comprobantes de Pago, art. 15: hasta S/ 5"', '    enlace: "https://www.sunat.gob.pe/legislacion/superin/1999/007.pdf"'];
  const formas = {
    'la de siempre': ['---', 'fuentes:', ...fuente, '---', ''].join('\n'),
    'con una línea en blanco antes': ['', '---', 'fuentes:', ...fuente, '---', ''].join('\n'),
    'con marca BOM': ['﻿---', 'fuentes:', ...fuente, '---', ''].join('\n'),
    'con saltos CRLF': ['---', 'fuentes:', ...fuente, '---', ''].join('\r\n'),
    'en TOML': ['+++', '[[fuentes]]', 'norma = "Reglamento de Comprobantes de Pago, art. 15"', 'enlace = "https://www.sunat.gob.pe/legislacion/superin/1999/007.pdf"', '+++', ''].join('\n'),
    'en una sola línea': ['---', 'fuentes: [{ norma: "Reglamento de Comprobantes de Pago, art. 15", enlace: "https://www.sunat.gob.pe/legislacion/superin/1999/007.pdf" }]', '---', ''].join('\n'),
    'con comentarios, líneas en blanco y comillas simples': ['---', 'fuentes:', '# la del monto mínimo', '', "  - norma: 'Reglamento de Comprobantes de Pago, art. 15'", "    enlace: 'https://www.sunat.gob.pe/legislacion/superin/1999/007.pdf'", '---', ''].join('\n'),
  };
  for (const [forma, texto] of Object.entries(formas)) {
    assert.match(errores('src/articulos/x.md', texto), /pero el art\. 15 está en .*capituloIV\.pdf/, forma);
  }
  // Un archivo markdown con otra extensión que Astro publica.
  assert.match(errores('src/pages/nota.markdown', formas['la de siempre']), /pero el art\. 15 está en/);
});

const SITIO_LEIDO = leerSitio();

test('cada cita del sitio lleva al PDF del capítulo que trae su artículo', () => {
  // Si la prueba no leyera los archivos o las citas, no estaría revisando nada.
  assert.ok(SITIO_LEIDO.filter((a) => a.ruta.startsWith('src/articulos/')).length >= 10, 'no se leyeron las guías');
  assert.ok(SITIO_LEIDO.some((a) => a.ruta.startsWith('src/pages/')), 'no se leyeron las páginas');
  const revisadas = SITIO_LEIDO.flatMap((a) => a.citas).filter((cita) => queNorma(cita).citadas.length > 0 || NORMAS.some((norma) => apuntaA(cita.enlace, norma)));
  assert.ok(revisadas.length >= 10, `solo se leyeron ${revisadas.length} citas de normas del mapa. Si se quitaron a propósito, baje este piso.`);
  assert.deepEqual([...SITIO_LEIDO.flatMap((a) => a.errores), ...revisadas.flatMap((cita) => revisarCita(cita))], []);
});

test('una guía no se verifica después de la última vez que se comprobó el mapa que usa', () => {
  // Quien vuelve a verificar una guía lee sus artículos en SUNAT: es cuando se vuelve a comprobar el mapa.
  const tarde = [];
  for (const { ruta, verificada, citas } of SITIO_LEIDO) {
    if (!verificada) continue;
    for (const norma of new Set(citas.flatMap((cita) => queNorma(cita).citadas))) {
      if (verificada > norma.comprobado) {
        tarde.push(`${ruta}: se verificó el ${verificada}, y el mapa del ${norma.norma} se comprobó el ${norma.comprobado}. Vuelva a comprobar el mapa y ponga la fecha en «comprobado».`);
      }
    }
  }
  assert.deepEqual(tarde, []);
});
