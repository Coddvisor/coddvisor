// Una tabla más ancha que la columna se desliza de lado dentro de su caja, y la página no se mueve.
// Lo pidió la fundadora el 28-nov-2026: en el celular, una tabla ancha del blog se cortaba y no se
// podía mover. La caja la pone astro.config.mjs al armar cada artículo (envolverTablas) y su estilo
// vive en public/estilos.css (.tabla-caja). Estas pruebas arman los artículos de verdad, con el mismo
// programa y la misma configuración que usa el sitio. También cuidan que una fórmula larga se parta,
// y que la tabla que no cabe reciba el foco del teclado, también en Safari (public/tablas.js).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import vm from 'node:vm';
import config from '../astro.config.mjs';

const SITIO = new URL('../', import.meta.url);
const leer = (ruta) => readFileSync(new URL(ruta, SITIO), 'utf8');

// Arma el markdown como lo arma el sitio. El encabezado del artículo (entre los dos ---) no es texto.
const procesador = await config.markdown.processor.createRenderer({ syntaxHighlight: false });
const armar = async (markdown) => (await procesador.render(markdown.replace(/^---\n[\s\S]*?\n---\n/, ''))).code;
const contar = (html, patron) => (html.match(patron) || []).length;
const TABLA = /<table[\s>]/g;
const CAJA = /<div class="[^"]*\btabla-caja\b[^"]*"/g;
// Una caja con su tabla justo adentro: puede haber espacios o saltos de línea entre las dos.
const CAJA_CON_TABLA = /<div class="[^"]*\btabla-caja\b[^"]*">\s*<table[\s>]/g;

// Qué está mal con las cajas de un HTML armado: cada tabla va en su caja, una sola.
const faltas = (html) => {
  const tablas = contar(html, TABLA);
  if (contar(html, CAJA_CON_TABLA) < tablas) {
    return 'una tabla quedó fuera de su caja. Una tabla escrita en HTML va dentro de <div class="tabla-caja">.';
  }
  if (contar(html, CAJA) > tablas) {
    return 'una tabla quedó en dos cajas. Una tabla de markdown (con |) entra sola en su caja: no la envuelva a mano.';
  }
  return '';
};

test('cada tabla de cada artículo sale dentro de su caja, y en una sola', async () => {
  const articulos = readdirSync(new URL('src/articulos/', SITIO)).filter((a) => a.endsWith('.md'));
  let total = 0;
  for (const a of articulos) {
    const html = await armar(leer('src/articulos/' + a));
    assert.equal(faltas(html), '', a);
    total += contar(html, TABLA);
  }
  // Si nadie encontrara tablas, la prueba no estaría revisando nada.
  assert.ok(total > 0, 'no se encontró ninguna tabla en los artículos');
});

test('una tabla dentro de una lista o de una cita también va en su caja', async () => {
  const html = await armar([
    'Antes.', '', '| A | B |', '|---|---|', '| 1 | 2 |', '',
    '- Un punto con tabla:', '', '  | C | D |', '  |---|---|', '  | 3 | 4 |', '',
    '> | E | F |', '> |---|---|', '> | 5 | 6 |', '',
    '<div class="tabla-caja otra">', '<table><tr><td>escrita a mano, en su caja</td></tr></table>', '</div>', '',
  ].join('\n'));
  assert.equal(contar(html, TABLA), 4);
  assert.equal(faltas(html), '');
});

test('la prueba de los artículos atrapa una tabla sin caja y una tabla en dos cajas', async () => {
  const suelta = await armar('<table><tr><td>escrita a mano, sin caja</td></tr></table>\n');
  assert.match(faltas(suelta), /fuera de su caja/);
  const doble = await armar('<div class="tabla-caja">\n\n| A | B |\n|---|---|\n| 1 | 2 |\n\n</div>\n');
  assert.match(faltas(doble), /dos cajas/);
});

// El cuerpo de la regla de estilos.css que empieza en la línea con este selector, fuera de los
// bloques @media (esas reglas van con sangría).
const regla = (selector) => {
  const lineas = leer('public/estilos.css').split('\n');
  const inicio = lineas.findIndex((l) => l.startsWith(selector + ' {'));
  assert.ok(inicio >= 0, `falta la regla ${selector} en estilos.css`);
  return lineas.slice(inicio).join('\n').split('}')[0];
};

test('la caja se desliza de lado y la tabla de adentro se ve igual que antes', () => {
  assert.match(regla('.tabla-caja'), /overflow-x:auto/, 'la caja debe deslizarse de lado');
  // Sin el border-radius, Samsung Internet no mueve el velo con la tabla y la sombra nunca aparece.
  assert.match(regla('.tabla-caja'), /border-radius:/, 'Samsung Internet necesita un border-radius en la caja');
  // El velo toma el color de lo que está detrás: sobre el amarillo de una cita no pinta franjas claras.
  assert.match(regla('.tabla-caja'), /var\(--velo/);
  assert.match(regla('.art-cuerpo blockquote'), /--velo:/);
  // La tabla sigue ocupando todo el ancho de su caja, con el mismo espacio arriba: una tabla que cabe
  // no cambia. Sin margin-top:0, el espacio sobre cada tabla pasa de 16 a 32 px.
  assert.match(regla('.art-cuerpo table'), /width:100%/);
  assert.doesNotMatch(regla('.art-cuerpo table'), /display:/, 'la tabla debe seguir siendo tabla');
  assert.match(regla('.art-cuerpo .tabla-caja > table'), /margin-top:0/);
  // Una tabla dentro de un punto de una lista no ensancha la lista.
  assert.match(regla('.art-cuerpo ul, .art-cuerpo ol'), /grid-template-columns:minmax\(0, 1fr\)/);
});

test('en el celular, la caja llega a los bordes de la pantalla', () => {
  // A 360 px, una tabla de 336 px en una columna de 320 se veía entera, metida en el margen. Si la
  // caja cortara en el borde de la columna, se taparía media cifra de su última columna.
  const lineas = leer('public/estilos.css').split('\n');
  const i = lineas.findIndex((l) => l.trim().startsWith('.art-cuerpo > .tabla-caja {'));
  assert.ok(i >= 0, 'falta la regla .art-cuerpo > .tabla-caja para el celular');
  assert.match(lineas[i], /margin-inline:calc\(-1 \* var\(--gutter\)\)/);
  assert.match(lineas[i], /padding-inline:var\(--gutter\)/);
  const media = lineas.slice(0, i).reverse().find((l) => l.startsWith('@media'));
  assert.equal(media, '@media (max-width:620px) {', 'la regla va en el bloque del celular');
});

test('una fórmula o una dirección larga se parte y no se sale de la pantalla', () => {
  // «Su lista de clientes en Excel» y «Lo que sus ventas le dicen de su cliente» traen fórmulas sin
  // espacios de hasta 85 caracteres. En el celular sacaban de la pantalla los pasos que las llevan.
  // break-word, no anywhere: una fórmula dentro de una tabla queda entera y la tabla se desliza.
  assert.match(regla('.art-cuerpo code'), /overflow-wrap:break-word/);
});

test('package.json nombra a Sätteri en la misma versión que trae Astro', () => {
  const nombre = '@astrojs/markdown-satteri';
  const propia = JSON.parse(leer('package.json')).dependencies[nombre];
  const candado = JSON.parse(leer('package-lock.json')).packages;
  const deAstro = candado['node_modules/astro'].dependencies[nombre];
  assert.equal(propia, deAstro,
    `Astro pide ${nombre} ${deAstro} y package.json dice ${propia}. Al subir Astro, suba también esta línea.`);
  assert.equal(candado['node_modules/astro/node_modules/' + nombre], undefined, `hay dos copias de ${nombre}`);
});

// ---------- El teclado (public/tablas.js) ----------
// Se carga el archivo tal cual lo recibe el navegador, sin página: solo expone su decisión.
const espacio = {};
vm.runInNewContext(leer('public/tablas.js'), { window: espacio });
const { estado } = espacio.CoddvisorTablas;

test('solo la tabla que queda en parte oculta recibe el foco del teclado', () => {
  // Medidas tomadas en el navegador. «Lo que sus ventas le dicen de su cliente», a 375 px: la tabla
  // de 8 columnas mide 610 px y la caja, de borde a borde, 375.
  assert.equal(estado({ margen: 20, tabla: 610, caja: 375, total: 650 }), 'foco');
  // Una tabla ancha dentro de una lista, en la computadora: la caja no tiene margen.
  assert.equal(estado({ margen: 0, tabla: 957, caja: 677, total: 957 }), 'foco');
  // A 360 px, una tabla de 345 px empieza en el margen de 20: sus últimos 5 px quedan tras el borde.
  assert.equal(estado({ margen: 20, tabla: 345, caja: 360, total: 385 }), 'foco');
  // «medio-tiempo» a 360 px: la tabla (335.6 px) se ve entera, pero la caja se mueve 16 px de margen.
  // No es una parada del teclado.
  assert.equal(estado({ margen: 20, tabla: 335.6, caja: 360, total: 376 }), 'quieta');
  // A 375 px, la misma tabla mide 336 px: se ve entera, y la caja se mueve 1 px.
  assert.equal(estado({ margen: 20, tabla: 336, caja: 375, total: 376 }), 'quieta');
  // Una tabla que cabe: ni foco ni parada.
  assert.equal(estado({ margen: 20, tabla: 335, caja: 375, total: 375 }), 'nada');
  // Medio píxel de redondeo no la vuelve una parada.
  assert.equal(estado({ margen: 20, tabla: 335.5, caja: 355, total: 355 }), 'nada');
});

test('el artículo con tablas carga public/tablas.js, y el anillo del foco se ve en el celular', () => {
  const pagina = leer('src/pages/blog/[slug].astro');
  assert.match(pagina, /\{conTablas && <script is:inline src=\{conVersion\('\/tablas\.js'\)\} defer><\/script>\}/);
  assert.match(pagina, /const conTablas = \(await md\.compiledContent\(\)\)\.includes\('class="tabla-caja"'\)/);
  // En el celular la caja llega al borde de la pantalla: un anillo por fuera no se vería.
  assert.match(regla('.tabla-caja:focus-visible'), /outline-offset:-/);
});
