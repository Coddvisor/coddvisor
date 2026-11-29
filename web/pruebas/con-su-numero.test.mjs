// «S/» y su número van en la misma línea, y el número y su «%» también. La revisión de la solicitud
// #129 lo encontró el 28-nov-2026: en el celular, a 375 px, «vendió S/ 2,800» se partía con «S/» al
// final de una línea y «2,800» en la siguiente. La fundadora pidió el mismo día unir también el «%».
// Lo arregla astro.config.mjs al terminar de armar el sitio (unirAlArmar): ese espacio pasa a ser
// &nbsp;, un espacio que no se parte. Estas pruebas cuidan que lo haga en el texto que se lee, y solo
// ahí.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import config, { unirConSuNumero, unirAlArmar } from '../astro.config.mjs';

const SITIO = new URL('../', import.meta.url);
const leer = (ruta) => readFileSync(new URL(ruta, SITIO), 'utf8');

// El texto que se lee: sin etiquetas y sin lo que va dentro de script, style, textarea, pre y code.
const textoQueSeLee = (html) =>
  html.replace(/<(script|style|textarea|pre|code)\b[\s\S]*?<\/\1\s*>/gi, '').replace(/<[^>]*>/g, '\n');
// «S/» o «US$» seguido de un espacio que se puede partir, o una cifra y su «%» separados así.
const PARTIDO = /(?<![\w/$])(S\/|US\$)[ \t\r\n]|\d[ \t\r\n]+%/;

test('«S/» queda unido a su número, y el número a su «%»', () => {
  assert.equal(unirConSuNumero('<p>Vendió S/ 2,800 y gastó S/ 1,400.</p>'), '<p>Vendió S/&nbsp;2,800 y gastó S/&nbsp;1,400.</p>');
  assert.equal(unirConSuNumero('<p>Le deja el 25 %, o el 29.5 %.</p>'), '<p>Le deja el 25&nbsp;%, o el 29.5&nbsp;%.</p>');
  // Si el número va en otra etiqueta, también: lo que se une es «S/» con lo que sigue.
  assert.equal(unirConSuNumero('<p>Total: S/ <span id="t">0.00</span></p>'), '<p>Total: S/&nbsp;<span id="t">0.00</span></p>');
  // Un salto de línea del molde es un espacio más, y tampoco se parte.
  assert.equal(unirConSuNumero('<b>S/\n  50</b> y <b>18\n%</b>'), '<b>S/&nbsp;50</b> y <b>18&nbsp;%</b>');
  // Hacerlo dos veces da lo mismo que hacerlo una.
  const una = unirConSuNumero('<p>S/ 5 y S/ 10, el 25 %</p>');
  assert.equal(unirConSuNumero(una), una);
  // Los dólares de la guía de Yape y Plin, igual.
  assert.equal(unirConSuNumero('<p>S/ 2,000 o US$ 500</p>'), '<p>S/&nbsp;2,000 o US$&nbsp;500</p>');
});

test('no se tocan las etiquetas, sus atributos ni el código', () => {
  const quietos = [
    '<input value="S/ 5" aria-label="S/ 5">',
    '<meta name="description" content="Hasta S/ 5,000 al mes, el 18 %">',
    '<script>var s = \'S/ \' + 5; if (a < b) { s = "S/ 1"; } var p = 5 % 2;</script>',
    '<script type="application/ld+json">{"precio": "S/ 5"}</script>',
    '<style>.x::before { content: "S/ 1"; } .y { width: 50 %; }</style>',
    '<textarea>S/ 5</textarea>',
    '<pre>S/ 5</pre>',
    '<code>=SI(A1>0;"S/ 5";"")</code>',
    // Sin espacio detrás, no hay nada que unir.
    '<p>No hace falta escribir «S/»: anote el número.</p>',
    '<p>En US/ 5 no hay soles, y «el %» va solo.</p>',
  ];
  for (const html of quietos) assert.equal(unirConSuNumero(html), html);
  // Después de un bloque que no se toca, el texto sigue uniéndose.
  assert.equal(unirConSuNumero('<code>S/ 5</code> cuesta S/ 5'), '<code>S/ 5</code> cuesta S/&nbsp;5');
});

test('en ningún artículo armado queda «S/» ni «%» separado de su número', async () => {
  const procesador = await config.markdown.processor.createRenderer({ syntaxHighlight: false });
  const articulos = readdirSync(new URL('src/articulos/', SITIO)).filter((a) => a.endsWith('.md'));
  let soles = 0;
  let porcentajes = 0;
  for (const a of articulos) {
    const html = (await procesador.render(leer('src/articulos/' + a).replace(/^---\n[\s\S]*?\n---\n/, ''))).code;
    const final = unirConSuNumero(html);
    const partido = textoQueSeLee(final).split('\n').find((l) => PARTIDO.test(l));
    assert.equal(partido, undefined, `${a}: quedó un número separado de «S/» o de «%» en «${partido}»`);
    soles += (final.match(/S\/&nbsp;/g) || []).length;
    porcentajes += (final.match(/&nbsp;%/g) || []).length;
  }
  // Si no se uniera ninguno, la prueba no estaría revisando nada.
  assert.ok(soles > 100, `solo se unieron ${soles} «S/»`);
  assert.ok(porcentajes > 50, `solo se unieron ${porcentajes} «%»`);
});

test('al armar el sitio, se unen en cada página HTML y en nada más', () => {
  assert.ok(config.integrations.includes(unirAlArmar), 'astro.config.mjs debe usar unirAlArmar');
  const carpeta = mkdtempSync(join(tmpdir(), 'con-su-numero-'));
  try {
    mkdirSync(join(carpeta, 'blog', 'poner-precio'), { recursive: true });
    writeFileSync(join(carpeta, 'blog', 'poner-precio', 'index.html'), '<p>Vendió S/ 2,800: el 25 %.</p>');
    writeFileSync(join(carpeta, 'sitio.js'), "var s = 'S/ ' + 5;");
    const avisos = [];
    unirAlArmar.hooks['astro:build:done']({ dir: pathToFileURL(carpeta + '/'), logger: { info: (m) => avisos.push(m) } });
    assert.equal(readFileSync(join(carpeta, 'blog', 'poner-precio', 'index.html'), 'utf8'), '<p>Vendió S/&nbsp;2,800: el 25&nbsp;%.</p>');
    assert.equal(readFileSync(join(carpeta, 'sitio.js'), 'utf8'), "var s = 'S/ ' + 5;", 'un programa no se toca');
    assert.match(avisos.join(), /en 1 página\./);
  } finally {
    rmSync(carpeta, { recursive: true, force: true });
  }
});
