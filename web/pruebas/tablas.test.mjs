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
// Se corre el archivo tal cual lo recibe el navegador, sobre una página falsa: una caja con su tabla
// y sus medidas, los títulos del artículo y un ResizeObserver que la prueba hace avisar cuando quiere.

// Un elemento con lo que tablas.js usa de él. Sus atributos quedan a la vista, como en el navegador.
function elemento(tagName, propias = {}) {
  const atributos = {};
  return {
    tagName, textContent: '', previousElementSibling: null, parentElement: null, estilo: {},
    classList: { contains: (c) => (propias.clases || []).includes(c) },
    setAttribute: (k, v) => { atributos[k] = String(v); },
    getAttribute: (k) => (k in atributos ? atributos[k] : null),
    removeAttribute: (k) => { delete atributos[k]; },
    set tabIndex(v) { atributos.tabindex = String(v); },
    ...propias,
  };
}

// Un artículo con un título y, debajo, una caja con su tabla. Las medidas se ponen con medir().
function pagina({ conObservador = true } = {}) {
  const cuerpo = elemento('DIV', { clases: ['art-cuerpo'] });
  const titulo = elemento('H2', { textContent: ' Lo que más se vende ', parentElement: cuerpo });
  const caja = elemento('DIV', { clases: ['tabla-caja'], parentElement: cuerpo, previousElementSibling: titulo });
  // La última columna tiene 12 px de relleno a la derecha, como en estilos.css.
  const ultima = elemento('TH', { estilo: { paddingRight: '12px' } });
  const tabla = elemento('TABLE', { parentElement: caja, rows: [{ cells: [elemento('TH'), ultima] }] });
  caja.querySelector = (s) => (s === 'table' ? tabla : null);
  caja.closest = () => caja;
  tabla.closest = () => caja;
  const oyentes = {};
  const observadores = [];
  const documento = {
    activeElement: null,
    querySelectorAll: (s) => (s === '.tabla-caja' ? [caja] : []),
    fonts: { ready: { then: (fn) => { oyentes.letra = fn; } } },
  };
  const ventana = { document: documento, getComputedStyle: (el) => el.estilo, addEventListener: (tipo, fn) => { oyentes[tipo] = fn; } };
  if (conObservador) {
    ventana.ResizeObserver = class {
      constructor(aviso) { this.aviso = aviso; this.mirados = []; observadores.push(this); }
      observe(el) { this.mirados.push(el); }
    };
  }
  return {
    caja, tabla, cuerpo, titulo, documento, oyentes, observadores,
    medir: ({ margen, tabla: ancho, caja: visible, total }) => {
      caja.estilo.paddingLeft = margen + 'px';
      tabla.offsetWidth = ancho;
      caja.clientWidth = visible;
      caja.scrollWidth = total;
    },
    correr: () => vm.runInNewContext(leer('public/tablas.js'), { window: ventana }),
    // Lo que el navegador avisa cuando cambia el ancho de la caja o de la tabla.
    cambia: (el) => observadores[0].aviso([{ target: el }]),
  };
}
const atributos = (caja) => [caja.getAttribute('tabindex'), caja.getAttribute('role'), caja.getAttribute('aria-label')];
// Medidas tomadas en el navegador. «Lo que sus ventas le dicen de su cliente», a 375 px: la tabla de 8
// columnas mide 610 px y la caja, de borde a borde, 375. En la computadora, todo cabe en 700.
const ANCHA_375 = { margen: 20, tabla: 610, caja: 375, total: 650 };
const CABE_1280 = { margen: 0, tabla: 700, caja: 700, total: 700 };

test('solo la tabla con texto oculto recibe el foco del teclado y un nombre, y se revisa sola', () => {
  const p = pagina();
  p.medir(ANCHA_375);
  p.correr();
  assert.deepEqual(atributos(p.caja), ['0', 'region', 'Tabla: Lo que más se vende']);
  assert.deepEqual(p.observadores[0].mirados, [p.caja, p.tabla], 'se miran la caja y la tabla');
  // La ventana crece y la tabla cabe: deja de ser una parada y pierde el nombre.
  p.medir(CABE_1280);
  p.cambia(p.tabla);
  assert.deepEqual(atributos(p.caja), [null, null, null]);
  // «medio-tiempo» a 360 px: la tabla se ve entera, pero la caja se mueve 16 px de margen. No es
  // una parada, tampoco en Chrome, que sin el -1 se detenía ahí.
  p.medir({ margen: 20, tabla: 336, caja: 360, total: 376 });
  p.cambia(p.caja);
  assert.deepEqual(atributos(p.caja), ['-1', null, null]);
  // «t-registro» a 320 px: solo quedan ocultos 6 px del relleno vacío de la última columna.
  p.medir({ margen: 20, tabla: 306, caja: 320, total: 346 });
  p.cambia(p.caja);
  assert.deepEqual(atributos(p.caja), ['-1', null, null]);
  // A 360 px, una tabla de 357 px que empieza en el margen de 20: sus últimas letras quedan tras el borde.
  p.medir({ margen: 20, tabla: 357, caja: 360, total: 397 });
  p.cambia(p.caja);
  assert.equal(p.caja.getAttribute('tabindex'), '0');
});

test('quien está en la tabla no pierde el foco cuando la tabla pasa a caber', () => {
  const p = pagina();
  p.medir(ANCHA_375);
  p.correr();
  p.documento.activeElement = p.caja;
  p.medir(CABE_1280);
  p.cambia(p.caja);
  assert.deepEqual(atributos(p.caja), ['-1', null, null]);
});

test('sin ResizeObserver, la tabla se revisa al cambiar la ventana y cuando llega la letra', () => {
  const p = pagina({ conObservador: false });
  p.medir(ANCHA_375);
  p.correr();
  assert.equal(p.caja.getAttribute('tabindex'), '0');
  p.medir(CABE_1280);
  p.oyentes.resize();
  assert.equal(p.caja.getAttribute('tabindex'), null);
  p.medir(ANCHA_375);
  p.oyentes.letra();
  assert.equal(p.caja.getAttribute('tabindex'), '0');
});

test('la tabla se llama por el título bajo el que está, también dentro de una lista', () => {
  // La caja va dentro de un punto de una lista, y el título está antes de la lista.
  const p = pagina();
  const lista = elemento('UL', { parentElement: p.cuerpo, previousElementSibling: p.titulo });
  const punto = elemento('LI', { parentElement: lista });
  p.caja.parentElement = punto;
  p.caja.previousElementSibling = elemento('P', { textContent: 'Un punto con su tabla:' });
  p.medir(ANCHA_375);
  p.correr();
  assert.equal(p.caja.getAttribute('aria-label'), 'Tabla: Lo que más se vende');
  // Sin un título antes, dentro del artículo, se llama «Tabla».
  const sola = pagina();
  sola.caja.previousElementSibling = null;
  sola.medir(ANCHA_375);
  sola.correr();
  assert.equal(sola.caja.getAttribute('aria-label'), 'Tabla');
});

test('todo artículo carga public/tablas.js, y el anillo del foco va por dentro de la caja', () => {
  assert.match(leer('src/pages/blog/[slug].astro'), /conVersion\(\s*['"]\/tablas\.js['"]\s*\)/);
  // En el celular la caja llega al borde de la pantalla: un anillo por fuera no se vería.
  assert.match(regla('.tabla-caja:focus'), /outline-offset:-/);
});
