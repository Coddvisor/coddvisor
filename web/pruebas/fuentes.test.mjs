// La cita de una norma partida en capítulos enlaza el PDF del capítulo que trae su artículo.
//
// SUNAT publica el Reglamento de Comprobantes de Pago en cinco PDF, uno por capítulo. La guía «Lo
// que sus ventas le dicen de su cliente» enlazaba el art. 5 al capítulo II y el art. 15 al III. Los
// dos enlaces abrían, así que ninguna prueba lo vio: lo encontró una persona, y la #124 lo corrigió
// el 28-nov-2026. Esta prueba busca cada artículo citado en normas-por-capitulo.json, que dice qué
// artículos trae cada PDF, de dónde salió y cuándo se comprobó.
//
// Qué lee, en src/: las fuentes del encabezado de cada guía (pares norma y enlace) y todo enlace
// escrito como <a href="...">texto</a> o [texto](dirección). La cita va en el texto de la fuente o
// del enlace: «Reglamento de Comprobantes de Pago, art. 8, inc. 3.10». Solo son artículos los
// números que siguen a «art.», «arts.» o «artículo»: en «art. 5, num. 1 y 5», el último 5 es un
// numeral. Una fuente o un enlace de una norma del mapa que la prueba no sabe leer también falla:
// lo que no se revisa no es una regla (principio 10).
//
// Lo que acepta no ver (lo mira quien revisa el cambio):
// - Que el enlace abra. La prueba no entra a SUNAT: compara con lo comprobado en la fecha del mapa.
//   Si SUNAT cambia el nombre de un PDF o mueve un artículo, se vuelve a comprobar el mapa.
// - Que el artículo diga lo que dice la guía. Solo revisa que el enlace lleve a su capítulo.
// - Un enlace cuya dirección no está escrita en el archivo (href={...}), y lo que está fuera de src/.
// - Las normas que no están en el mapa, aunque SUNAT también las parta en capítulos.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITIO = fileURLToPath(new URL('../', import.meta.url));
const { normas: NORMAS } = JSON.parse(readFileSync(new URL('normas-por-capitulo.json', import.meta.url), 'utf8'));

const minusculas = (texto) => texto.toLowerCase();
// La carpeta sin «https://» ni «www.»: así también se reconoce un enlace mal escrito.
const sinEsquema = (direccion) => minusculas(direccion).replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
const nombra = (texto, norma) => norma.se_cita_como.some((nombre) => minusculas(texto).includes(minusculas(nombre)));
const apuntaA = (enlace, norma) => minusculas(enlace).includes(sinEsquema(norma.carpeta));
const deUnaNorma = (cita) => NORMAS.some((norma) => nombra(cita.texto, norma) || apuntaA(cita.enlace, norma));
const capituloDe = (norma, articulo) => Object.keys(norma.capitulos).find((archivo) => norma.capitulos[archivo].includes(articulo));
const arts = (lista) => (lista.length === 1 ? `el art. ${lista[0]}` : `los arts. ${lista.slice(0, -1).join(', ')} y ${lista.at(-1)}`);
const esta = (lista) => (lista.length === 1 ? 'está' : 'están');
const direcciones = (n) => (n === 1 ? 'una dirección' : `${n} direcciones`);

// Un artículo: «5», «5°», «16-A», «16°-A». Lo que sigue a un punto («4.1») es un numeral del mismo
// artículo, y una letra con paréntesis («1 a)»), un literal.
const ARTICULO = String.raw`(\d+)(?:\s*[°º])?(?:\s*-\s*([A-Za-z])(?!\p{L}))?(?:\.\d+)*(?:\s+[a-z]\))?`;
// «art.», «arts.» o «artículo», y los artículos que siguen, separados por una coma, «y», «o», «a» o
// «al». En un rango («arts. 11 a 15») bastan las puntas: un capítulo trae artículos seguidos.
const PALABRA = String.raw`(?<![\p{L}\p{N}])(?:arts?\.|art[íi]culos?)\s*`;
const LISTA = new RegExp(String.raw`${PALABRA}${ARTICULO}(?:\s*(?:,|y|o|al|a)\s*${ARTICULO})*`, 'giu');
const UNO = new RegExp(ARTICULO, 'giu');

function articulosCitados(texto) {
  const citados = [];
  for (const [lista] of texto.matchAll(LISTA)) {
    for (const [, numero, letra] of lista.replace(new RegExp(`^${PALABRA}`, 'iu'), '').matchAll(UNO)) {
      citados.push(letra ? `${numero}-${letra.toUpperCase()}` : numero);
    }
  }
  return [...new Set(citados)];
}

// Lo que está mal en una cita { donde, texto, enlace }. Nada si está bien o si no es de una norma del mapa.
function revisarCita({ donde, texto, enlace }, { normas = NORMAS } = {}) {
  const citadas = normas.filter((norma) => nombra(texto, norma));
  const enlazada = normas.find((norma) => apuntaA(enlace, norma));
  if (citadas.length === 0 && !enlazada) return [];
  const cita = `«${texto.length > 70 ? texto.slice(0, 70) + '…' : texto}»`;
  if (citadas.length > 1) return [`${donde}: ${cita} cita más de una norma. Ponga cada una en su propia fuente, con su enlace.`];
  if (citadas.length === 0) return [`${donde}: ${cita} enlaza el ${enlazada.norma}, pero no lo cita. Escriba la norma y su artículo en el texto del enlace.`];
  const [norma] = citadas;
  const articulos = articulosCitados(texto);
  if (articulos.length === 0) return [`${donde}: ${cita} no dice el artículo. Escríbalo («art. 15») para saber a qué capítulo enlazar.`];
  const sinCapitulo = articulos.filter((articulo) => !capituloDe(norma, articulo));
  if (sinCapitulo.length > 0) {
    return [`${donde}: ${cita}: ${arts(sinCapitulo)} no ${esta(sinCapitulo)} en el mapa del ${norma.norma}, comprobado el ${norma.comprobado}. Revise el número o vuelva a comprobar pruebas/normas-por-capitulo.json.`];
  }
  const capitulos = [...new Set(articulos.map((articulo) => capituloDe(norma, articulo)))];
  if (capitulos.length > 1) return [`${donde}: ${cita}: ${arts(articulos)} ${esta(articulos)} en ${capitulos.join(' y ')}. Un enlace lleva a un solo PDF: ponga una fuente por capítulo.`];
  const debe = norma.carpeta + capitulos[0];
  if (enlace !== debe) return [`${donde}: ${cita} enlaza ${enlace}, pero ${arts(articulos)} ${esta(articulos)} en ${debe}`];
  return [];
}

// Una fuente del encabezado: «- norma: "..."» y, en la línea de abajo, «enlace: "..."».
const FUENTE = /^[ \t]*-[ \t]+norma:[ \t]*"((?:[^"\\\n]|\\.)*)"[ \t]*\n[ \t]+enlace:[ \t]*"((?:[^"\\\n]|\\.)*)"[ \t]*$/gm;
const BLOQUE_DE_FUENTES = /^fuentes:[^\n]*\n((?:(?!---\n)[ \t-][^\n]*\n)*)/m;
const ANCLA = /<a\b[^>]*?\bhref="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi;
const MARKDOWN = /\[([^\]\n]+)\]\(\s*<?([^\s)>]+)>?[^)\n]*\)/g;
const lineaDe = (texto, indice) => texto.slice(0, indice).split('\n').length;

// Las citas con enlace de un archivo, y lo que tiene de una norma del mapa que no se pudo leer.
function leerArchivo(ruta, texto) {
  const citas = [];
  const errores = [];
  const encabezado = ruta.endsWith('.md') ? (texto.match(/^---\n[\s\S]*?\n---\n/)?.[0] ?? '') : '';
  const leidas = new Set();
  for (const m of encabezado.matchAll(FUENTE)) {
    leidas.add(lineaDe(texto, m.index));
    citas.push({ donde: `${ruta}:${lineaDe(texto, m.index)}`, texto: m[1], enlace: m[2] });
  }
  const bloque = encabezado.match(BLOQUE_DE_FUENTES);
  if (bloque) {
    const primera = lineaDe(texto, bloque.index) + 1;
    bloque[1].split('\n').forEach((linea, i) => {
      if (NORMAS.some((norma) => nombra(linea, norma)) && !leidas.has(primera + i)) {
        errores.push(`${ruta}:${primera + i}: la prueba no pudo leer esta fuente. Escríbala como las demás: «- norma: "..."» y, debajo, «enlace: "..."».`);
      }
    });
  }
  const cuerpo = texto.slice(encabezado.length);
  const donde = (indice) => `${ruta}:${lineaDe(texto, encabezado.length + indice)}`;
  for (const m of cuerpo.matchAll(ANCLA)) {
    citas.push({ donde: donde(m.index), texto: m[2].replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(), enlace: m[1] });
  }
  for (const m of cuerpo.matchAll(MARKDOWN)) citas.push({ donde: donde(m.index), texto: m[1], enlace: m[2] });
  // Toda dirección escrita hacia la carpeta de una norma del mapa tiene que haberse leído como cita.
  for (const norma of NORMAS) {
    const escritas = minusculas(texto).split(sinEsquema(norma.carpeta)).length - 1;
    const leidasComoCita = citas.filter((cita) => apuntaA(cita.enlace, norma)).length;
    if (escritas !== leidasComoCita) {
      errores.push(`${ruta}: trae ${direcciones(escritas)} del ${norma.norma} y la prueba leyó ${leidasComoCita} como cita. Escriba cada una como fuente del encabezado, <a href="...">cita</a> o [cita](dirección).`);
    }
  }
  return { citas, errores };
}

const DE_TEXTO = /\.(astro|md|mdx|ts|js|mjs|html|json|svg|txt)$/;

function leerSitio() {
  const citas = [];
  const errores = [];
  for (const e of readdirSync(path.join(SITIO, 'src'), { recursive: true, withFileTypes: true })) {
    if (!e.isFile() || !DE_TEXTO.test(e.name)) continue;
    const archivo = path.join(e.parentPath, e.name);
    const leido = leerArchivo(path.relative(SITIO, archivo).split(path.sep).join('/'), readFileSync(archivo, 'utf8'));
    citas.push(...leido.citas);
    errores.push(...leido.errores);
  }
  return { citas, errores };
}

const R = 'https://www.sunat.gob.pe/legislacion/comprob/regla/';

test('el mapa dice de dónde salió y cuándo se comprobó, y ningún artículo está en dos capítulos', () => {
  assert.ok(NORMAS.length > 0);
  const hoy = new Date().toISOString().slice(0, 10);
  for (const norma of NORMAS) {
    assert.ok(norma.norma && norma.se_cita_como.length > 0, 'cada norma dice su nombre y cómo se cita');
    assert.match(norma.carpeta, /^https:\/\/[^\s]+\/$/, `${norma.norma}: la carpeta es una dirección https que termina en /`);
    assert.match(norma.fuente, /^https:\/\//, `${norma.norma}: falta de dónde salió el mapa`);
    assert.match(norma.comprobado, /^\d{4}-\d{2}-\d{2}$/, `${norma.norma}: falta cuándo se comprobó (AAAA-MM-DD)`);
    assert.ok(!Number.isNaN(Date.parse(norma.comprobado)) && norma.comprobado <= hoy, `${norma.norma}: la fecha no es válida`);
    assert.ok(norma.como_se_comprobo.length > 40, `${norma.norma}: falta cómo se comprobó`);
    const todos = Object.values(norma.capitulos).flat();
    assert.equal(new Set(todos).size, todos.length, `${norma.norma}: un artículo está en dos capítulos`);
    for (const archivo of Object.keys(norma.capitulos)) assert.match(archivo, /^[^/\s]+\.pdf$/);
    // Cada artículo del mapa se lee igual cuando una guía lo cita.
    for (const articulo of todos) assert.deepEqual(articulosCitados(`art. ${articulo}`), [articulo]);
  }
});

test('solo son artículos los números que siguen a «art.»: un numeral, un inciso o un monto no cuentan', () => {
  const casos = [
    ['Reglamento de Comprobantes de Pago, art. 5, num. 1 y 5: en servicios, al terminar', ['5']],
    ['Reglamento de Comprobantes de Pago, art. 5, nums. 1, 4 y 5: si le pagan antes', ['5']],
    ['Reglamento de Comprobantes de Pago, art. 5, numeral 5: en los servicios', ['5']],
    ['Reglamento de Comprobantes de Pago, art. 8, inciso 3.10', ['8']],
    ['Reglamento de Comprobantes de Pago, art. 8, num. 1, inc. 1.7, 1.8, 1.11 a 1.13: la factura', ['8']],
    ['Reglamento de Comprobantes de Pago, art. 15: hasta S/ 5 a un consumidor final; más de S/ 700', ['15']],
    ['Reglamento de Comprobantes de Pago (R.S. 007-99/SUNAT), art. 4, num. 1, inc. 1.1 a) y b): factura; num. 3, inc. 3.2: boleta', ['4']],
    ['Reglamento de Comprobantes de Pago, arts. 4 y 8: qué se emite y qué lleva', ['4', '8']],
    ['Reglamento de Comprobantes de Pago, arts. 1 a) y 7', ['1', '7']],
    ['Reglamento de Comprobantes de Pago, artículo 16°-A: las guías', ['16-A']],
    ['Reglamento de Comprobantes de Pago, arts. 11 a 15', ['11', '15']],
    ['Reglamento de Comprobantes de Pago, art. 4.1', ['4']],
    ['R.S. 007-99/SUNAT, Art. 10°, num. 1.1 y 1.4', ['10']],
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
  const { citas, errores } = leerArchivo('src/articulos/ventas-cliente.md', antes);
  assert.deepEqual(errores, []);
  assert.equal(citas.length, 3);
  assert.deepEqual(citas.flatMap(revisarCita).map((e) => e.replace(/«[^»]*»/, '«…»')), [
    `src/articulos/ventas-cliente.md:6: «…» enlaza ${R}capituloII.pdf, pero el art. 5 está en ${R}capituloI.pdf`,
    `src/articulos/ventas-cliente.md:8: «…» enlaza ${R}capituloIII.pdf, pero el art. 15 está en ${R}capituloIV.pdf`,
  ]);
  // Con la corrección de la #124, las tres pasan.
  const despues = antes.replace(`${R}capituloII.pdf`, `${R}capituloI.pdf`).replace(/capituloIII\.pdf"\n---/, 'capituloIV.pdf"\n---');
  assert.deepEqual(leerArchivo('src/articulos/ventas-cliente.md', despues).citas.flatMap(revisarCita), []);
});

test('una cita que no se puede revisar también falla', () => {
  const casos = [
    [{ texto: 'Reglamento de Comprobantes de Pago, arts. 5 y 8', enlace: `${R}capituloI.pdf` }, /los arts\. 5 y 8 están en capituloI\.pdf y capituloIII\.pdf/],
    // Un numeral sin «num.» se lee como artículo, y el mensaje dice cuál leyó.
    [{ texto: 'Reglamento de Comprobantes de Pago, art. 8, 1.7', enlace: `${R}capituloIII.pdf` }, /los arts\. 8 y 1 están en/],
    [{ texto: 'Reglamento de Comprobantes de Pago: la lista de comprobantes', enlace: `${R}capituloI.pdf` }, /no dice el artículo/],
    [{ texto: 'Reglamento de Comprobantes de Pago, art. 99', enlace: `${R}capituloV.pdf` }, /el art\. 99 no está en el mapa/],
    [{ texto: 'Código Tributario, art. 174: no emitir comprobantes', enlace: `${R}capituloIV.pdf` }, /pero no lo cita/],
    [{ texto: 'Ley del IGV, art. 5, y Reglamento de Comprobantes de Pago, art. 15', enlace: `${R}capituloIV.pdf` }, /los arts\. 5 y 15 están en capituloI\.pdf y capituloIV\.pdf/],
    // El texto de 1999, sin los cambios que tuvo después, no es el capítulo.
    [{ texto: 'Reglamento de Comprobantes de Pago, art. 15', enlace: 'https://www.sunat.gob.pe/legislacion/superin/1999/007.pdf' }, /está en https:\/\/www\.sunat\.gob\.pe\/legislacion\/comprob\/regla\/capituloIV\.pdf/],
    // La dirección se escribe igual que en el mapa.
    [{ texto: 'Reglamento de Comprobantes de Pago, art. 15', enlace: 'http://sunat.gob.pe/legislacion/comprob/regla/capituloIV.pdf' }, /está en https:\/\/www\.sunat/],
    [{ texto: 'Reglamento de Comprobantes de Pago, art. 15', enlace: R }, /está en .*capituloIV\.pdf/],
  ];
  for (const [cita, error] of casos) assert.match(revisarCita({ donde: 'caso', ...cita }).join('\n'), error, cita.texto);
  // Con dos normas en el mapa, una fuente que nombra las dos no sabe a cuál enlazar.
  const dosNormas = [...NORMAS, { ...NORMAS[0], norma: 'Ley de ejemplo', se_cita_como: ['Ley de ejemplo'], carpeta: 'https://www.ejemplo.pe/ley/' }];
  assert.match(revisarCita({ donde: 'caso', texto: 'Ley de ejemplo, art. 3, y Reglamento de Comprobantes de Pago, art. 15', enlace: `${R}capituloIV.pdf` }, { normas: dosNormas }).join(), /cita más de una norma/);
  assert.deepEqual(revisarCita({ donde: 'caso', texto: 'Reglamento de Comprobantes de Pago, art. 16-A', enlace: `${R}capituloIV.pdf` }), []);
  assert.deepEqual(revisarCita({ donde: 'caso', texto: 'Código Tributario, art. 174', enlace: 'https://www.sunat.gob.pe/legislacion/codigo/tablaI.pdf' }), []);
});

test('una fuente o un enlace que la prueba no sabe leer falla: no se salta', () => {
  const guia = (fuentes, cuerpo = '') => ['---', 'titulo: "Una guía"', 'fuentes:', ...fuentes, '---', cuerpo, ''].join('\n');
  const errores = (ruta, texto) => {
    const leido = leerArchivo(ruta, texto);
    return [...leido.errores, ...leido.citas.flatMap(revisarCita)].join('\n');
  };
  // Comillas simples: no se lee la fuente, ni la dirección.
  assert.match(errores('src/articulos/x.md', guia([
    "  - norma: 'Reglamento de Comprobantes de Pago, art. 15'",
    `    enlace: '${R}capituloIII.pdf'`,
  ])), /x\.md:4: la prueba no pudo leer esta fuente[\s\S]*trae una dirección del Reglamento/);
  // El enlace arriba de la norma, hacia otro sitio: la dirección no es de SUNAT, pero la norma sí se nombra.
  assert.match(errores('src/articulos/x.md', guia([
    '  - enlace: "https://www.ejemplo.pe/reglamento.pdf"',
    '    norma: "Reglamento de Comprobantes de Pago, art. 15"',
  ])), /x\.md:5: la prueba no pudo leer esta fuente/);
  // Una dirección suelta en el cuerpo.
  assert.match(errores('src/articulos/x.md', guia([], `Vea ${R}capituloIII.pdf, art. 15.`)), /trae una dirección del Reglamento[^\n]*leyó 0 como cita/);
  // La cita fuera del texto del enlace: el enlace no dice qué artículo trae.
  assert.match(errores('src/pages/x.astro', `<li>Reglamento de Comprobantes de Pago, art. 15: <a href="${R}capituloIV.pdf">SUNAT</a></li>`), /«SUNAT» enlaza el Reglamento[^\n]*pero no lo cita/);
  // Una dirección dentro de un dato de programa.
  assert.match(errores('src/datos/x.ts', `export const f = { norma: 'Reglamento de Comprobantes de Pago, art. 15', href: '${R}capituloIV.pdf' };`), /trae una dirección del Reglamento/);
  // Lo que sí sabe leer, bien escrito, pasa: una fuente, un enlace de HTML y uno de markdown.
  assert.equal(errores('src/articulos/x.md', guia([
    '  - norma: "Reglamento de Comprobantes de Pago, art. 8, num. 3, inc. 3.10: el DNI en la boleta"',
    `    enlace: "${R}capituloIII.pdf"`,
  ], `Vea el [Reglamento de Comprobantes de Pago, art. 15](${R}capituloIV.pdf) y el <a href="${R}capituloI.pdf" rel="noopener">Reglamento de Comprobantes de Pago, <b>art. 4</b></a>.`)), '');
});

test('cada cita del sitio lleva al PDF del capítulo que trae su artículo', () => {
  const { citas, errores } = leerSitio();
  const revisadas = citas.filter(deUnaNorma);
  // Si la prueba no encontrara citas, no estaría revisando nada.
  assert.ok(revisadas.length >= 20, `solo se encontraron ${revisadas.length} citas de normas del mapa`);
  assert.ok(revisadas.some((cita) => cita.donde.startsWith('src/pages/herramientas/igv.astro:')), 'no se leyó la cita de la herramienta del IGV');
  assert.ok(revisadas.some((cita) => cita.donde.startsWith('src/articulos/')), 'no se leyeron las fuentes de las guías');
  assert.deepEqual([...errores, ...revisadas.flatMap(revisarCita)], []);
});
