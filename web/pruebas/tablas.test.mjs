// Una tabla más ancha que la columna se desliza de lado dentro de su caja, y la página no se mueve.
// Lo pidió la fundadora el 28-nov-2026: en el celular, una tabla ancha del blog se cortaba y no se
// podía mover. La caja la pone astro.config.mjs al armar cada artículo (envolverTablas) y su estilo
// vive en public/estilos.css (.tabla-caja). Estas pruebas arman los artículos de verdad, con el mismo
// programa y la misma configuración que usa el sitio. También cuidan que una fórmula larga se parta.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import config from '../astro.config.mjs';

const SITIO = new URL('../', import.meta.url);
const leer = (ruta) => readFileSync(new URL(ruta, SITIO), 'utf8');

// Arma el markdown como lo arma el sitio. El encabezado del artículo (entre los dos ---) no es texto.
const procesador = await config.markdown.processor.createRenderer({ syntaxHighlight: false });
const armar = async (markdown) => (await procesador.render(markdown.replace(/^---\n[\s\S]*?\n---\n/, ''))).code;
const tablas = (html) => (html.match(/<table[\s>]/g) || []).length;
const enCaja = (html) => (html.match(/<div class="tabla-caja"><table[\s>]/g) || []).length;

test('cada tabla de cada artículo sale dentro de su caja', async () => {
  const articulos = readdirSync(new URL('src/articulos/', SITIO)).filter((a) => a.endsWith('.md'));
  let total = 0;
  for (const a of articulos) {
    const html = await armar(leer('src/articulos/' + a));
    assert.equal(enCaja(html), tablas(html),
      `${a}: una tabla quedó fuera de su caja. Escríbala con | en markdown, o póngala dentro de <div class="tabla-caja">.`);
    total += tablas(html);
  }
  // Si nadie encontrara tablas, la prueba no estaría revisando nada.
  assert.ok(total >= 20, `solo se encontraron ${total} tablas en los artículos`);
});

test('una tabla dentro de una lista o de una cita también va en su caja, y nunca en dos', async () => {
  const html = await armar([
    'Antes.', '', '| A | B |', '|---|---|', '| 1 | 2 |', '',
    '- Un punto con tabla:', '', '  | C | D |', '  |---|---|', '  | 3 | 4 |', '',
    '> | E | F |', '> |---|---|', '> | 5 | 6 |', '',
    '<div class="tabla-caja"><table><tr><td>ya en su caja</td></tr></table></div>', '',
  ].join('\n'));
  assert.equal(tablas(html), 4);
  assert.equal(enCaja(html), 4);
  assert.doesNotMatch(html, /tabla-caja">\s*<div class="tabla-caja/, 'una tabla quedó en dos cajas');
});

// El cuerpo de la regla de estilos.css que empieza en la línea con este selector (no las de @media,
// que van con sangría).
const regla = (selector) => {
  const lineas = leer('public/estilos.css').split('\n');
  const inicio = lineas.findIndex((l) => l.startsWith(selector + ' {'));
  assert.ok(inicio >= 0, `falta la regla ${selector} en estilos.css`);
  return lineas.slice(inicio).join('\n').split('}')[0];
};

test('la caja se desliza de lado y la tabla de adentro se ve igual que antes', () => {
  assert.match(regla('.tabla-caja'), /overflow-x:auto/, 'la caja debe deslizarse de lado');
  // La tabla sigue ocupando todo el ancho de su caja: una tabla que cabe no cambia.
  assert.match(regla('.art-cuerpo table'), /width:100%/);
  assert.doesNotMatch(regla('.art-cuerpo table'), /display:/, 'la tabla debe seguir siendo tabla');
  // Una tabla dentro de un punto de una lista no ensancha la lista.
  assert.match(regla('.art-cuerpo ul, .art-cuerpo ol'), /grid-template-columns:minmax\(0, 1fr\)/);
});

test('una fórmula o una dirección larga se parte y no se sale de la pantalla', () => {
  // «Su lista de clientes en Excel» y «Lo que sus ventas le dicen de su cliente» traen fórmulas sin
  // espacios de hasta 85 caracteres. En el celular sacaban de la pantalla los pasos que las llevan.
  assert.match(regla('.art-cuerpo code'), /overflow-wrap:anywhere/);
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
