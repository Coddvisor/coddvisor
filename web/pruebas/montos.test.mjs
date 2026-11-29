// Los montos de las herramientas gratis (public/herramientas/montos.js): cómo se lee lo escrito, cómo
// se escribe en soles y el número grande que cuenta hasta su valor. Es la única copia: antes cada
// herramienta tenía la suya, y la misma falla apareció tres veces (#135).
//
// Aquí se prueba que siga siendo una sola: que las cuentas usen esas piezas y no otras, que ningún
// archivo de herramientas tenga su copia, que cada página cargue montos.js antes que lo que lo usa, y
// que si no llega, la persona lea «No cargó la cuenta», como cuando no llega la cuenta misma.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { minimas, pensiones, costo } from '../src/datos/laboral.ts';
import { cargar, paginaFalsa } from './pagina-falsa.mjs';

const CARPETA = new URL('../public/herramientas/', import.meta.url);
const PAGINAS = new URL('../src/pages/herramientas/', import.meta.url);
const programa = (archivo) => readFileSync(new URL(archivo, CARPETA), 'utf8');
const programas = readdirSync(CARPETA).filter((a) => a.endsWith('.js'));

// Las cuatro cuentas, tal cual las recibe el navegador: después de montos.js, como en cada página.
const w = cargar(['montos.js', 'igv-cuenta.js', 'laboral.js', 'cuenta-del-dia.js', 'inventario-cuenta.js'], { CODDVISOR_MINIMAS: minimas });
const { CoddvisorMontos: M, CoddvisorIgv: I, CoddvisorLaboral: L, CoddvisorCuentaDelDia: C, CoddvisorInventario: V } = w;

test('la regla de la coma decimal: es de miles solo si la siguen grupos de tres cifras', () => {
  const casos = [
    ['1,500', '1500'], ['1,500.50', '1500.50'], ['15,000.00', '15000.00'], ['1,234,567.89', '1234567.89'],
    ['12,50', '12.50'], ['1500,50', '1500.50'], ['150,00', '150.00'], ['1,5', '1.5'], ['0,01', '0.01'],
    // Cuatro cifras antes de la coma no es una coma de miles: «1,500,500» sí lo sería.
    ['1500,500', '1500.500'], ['118', '118'], ['25.90', '25.90'],
  ];
  for (const [escrito, leido] of casos) assert.equal(M.conPunto(escrito), leido, escrito);
  assert.equal(M.centimos('S/ 1,500.50'), 150050);
  assert.equal(M.centimos('1500,50'), 150050);
  assert.equal(M.soles(123450), 'S/ 1,234.50');
  assert.equal(M.numero(4166), '41.66');
});

test('el IGV, las laborales y el inventario usan las piezas de montos.js, no una copia', () => {
  // La misma función, no una igual: si alguien la cambia en montos.js, cambia en todas.
  for (const [nombre, pieza, de] of [
    ['I.centimos', I.centimos, M.centimos], ['L.centimos', L.centimos, M.centimos],
    ['I.numero', I.numero, M.numero], ['L.numero', L.numero, M.numero],
    ['I.soles', I.soles, M.soles], ['L.soles', L.soles, M.soles], ['V.soles', V.soles, M.soles],
    ['L.contar', L.contar, M.contar], ['L.escribir', L.escribir, M.escribir],
  ]) assert.equal(pieza, de, `${nombre} debe ser la de montos.js`);
  // El cierre de caja y el inventario deciden lo suyo (el signo, el vacío, lo estricto), con la misma coma.
  for (const [escrito, centimos] of [['1,500', 150000], ['12,50', 1250], ['1,234.50', 123450], ['0,01', 1]]) {
    assert.equal(M.centimos(escrito), centimos, `montos.js: ${escrito}`);
    assert.equal(C.centimos(escrito), centimos, `cierre de caja: ${escrito}`);
    assert.equal(V.centimos(escrito), centimos, `inventario: ${escrito}`);
  }
  assert.equal(C.soles(-1050), '− S/ 10.50', 'el cierre pone «− S/» a lo negativo');
});

test('ningún otro archivo de herramientas tiene su copia de los montos', () => {
  // La huella de cada pieza en el texto del programa: la regla de la coma, el formato de los soles, y la
  // ficha y el reloj del número que cuenta.
  const huellas = [
    ['la regla de la coma decimal', /\\d\{1,3\}\(,\\d\{3\}\)/],
    ['el formato de soles', /toLocaleString\(/],
    ['el número que cuenta', /performance\.now\(|new WeakMap/],
  ];
  for (const archivo of programas.filter((a) => a !== 'montos.js')) {
    for (const [pieza, huella] of huellas) {
      assert.doesNotMatch(programa(archivo), huella, `${archivo} tiene su propia copia de ${pieza}: use la de montos.js`);
    }
  }
  // Y montos.js sí las tiene: si cambia su forma de escribirlas, esta prueba se ajusta, no se queda sin revisar nada.
  for (const [pieza, huella] of huellas) assert.match(programa('montos.js'), huella, `montos.js: ${pieza}`);
});

test('cada página carga montos.js antes que todo programa que lo usa', () => {
  const usan = new Set(programas.filter((a) => a !== 'montos.js' && /CoddvisorMontos/.test(programa(a))));
  for (const cuenta of ['igv-cuenta.js', 'laboral.js', 'cuenta-del-dia.js', 'inventario-cuenta.js']) assert.ok(usan.has(cuenta), cuenta);
  const revisadas = [];
  for (const pagina of readdirSync(PAGINAS).filter((a) => a.endsWith('.astro'))) {
    const html = readFileSync(new URL(pagina, PAGINAS), 'utf8');
    // Los programas de la página, en su orden: con «defer», el navegador los corre en ese orden.
    const orden = [...html.matchAll(/<script\b[^>]*\bsrc=\{conVersion\('\/herramientas\/([\w-]+\.js)'\)\}[^>]*>/g)].map((m) => m[1]);
    const primero = orden.findIndex((a) => usan.has(a));
    if (primero < 0) continue;
    revisadas.push(pagina);
    const montos = orden.indexOf('montos.js');
    assert.ok(montos >= 0 && montos < primero, `${pagina} debe cargar montos.js antes que ${orden[primero]}. Hoy: ${orden.join(', ')}`);
  }
  assert.ok(revisadas.length >= 7, `las siete herramientas: ${revisadas.join(', ')}`);
});

// Lo mínimo para abrir cada herramienta en la página falsa: sus programas en el orden de la página, su
// formulario, el nombre con que se registra su cuenta y dónde dice que no cargó.
const NO_CARGO = 'No cargó la cuenta. Revise su conexión a internet y vuelva a cargar la página.';
const HERRAMIENTAS = [
  { nombre: 'IGV', archivos: ['montos.js', 'igv-cuenta.js', 'igv.js'], formulario: 'igv', cuenta: 'CoddvisorIgv', dice: ['frase', NO_CARGO] },
  { nombre: 'gratificación', archivos: ['montos.js', 'laboral.js', 'gratificacion.js'], formulario: 'grati', cuenta: 'CoddvisorLaboral', dice: ['frase', NO_CARGO] },
  { nombre: 'vacaciones', archivos: ['montos.js', 'laboral.js', 'vacaciones.js'], formulario: 'vaca', cuenta: 'CoddvisorLaboral', dice: ['frase', NO_CARGO] },
  { nombre: 'CTS', archivos: ['montos.js', 'laboral.js', 'cts.js'], formulario: 'cts', cuenta: 'CoddvisorLaboral', dice: ['frase', NO_CARGO] },
  { nombre: 'costo real', archivos: ['montos.js', 'laboral.js', 'costo-real.js'], formulario: 'costo', cuenta: 'CoddvisorLaboral', dice: ['frase', NO_CARGO] },
  { nombre: 'cierre de caja', archivos: ['montos.js', 'cuenta-del-dia.js', 'cierre-de-caja.js'], formulario: 'cierre', cuenta: 'CoddvisorCuentaDelDia', dice: ['veredicto', 'No cargó la cuenta'] },
  { nombre: 'inventario', archivos: ['montos.js', 'inventario-cuenta.js', 'inventario.js'], formulario: 'inventario', cuenta: 'CoddvisorInventario', dice: ['veredicto', 'No cargó la cuenta'] },
];
const abrir = (h, archivos) => paginaFalsa({ archivos, formulario: h.formulario, hoy: '2026-11-28T10:00:00',
  ventana: { CODDVISOR_MINIMAS: minimas, CODDVISOR_COSTO: { pensiones, costo } } });
// Lo que pintó la página, elemento por elemento.
const pintado = (p) => Object.fromEntries([...p.elementos].map(([k, e]) => [k, [e.textContent, e.innerHTML, e.hidden]]));

test('si montos.js no llega, cada herramienta dice «No cargó la cuenta», igual que si no llega su cuenta', () => {
  for (const h of HERRAMIENTAS) {
    const [, archivo] = h.archivos;
    const sinMontos = abrir(h, h.archivos.filter((a) => a !== 'montos.js'));
    assert.equal(sinMontos.r(h.dice[0]), h.dice[1], `${h.nombre} sin montos.js`);
    assert.equal(sinMontos.window[h.cuenta], undefined, `${h.nombre}: sin montos.js, ${archivo} no se registra, ni a medias`);
    assert.deepEqual(pintado(sinMontos), pintado(abrir(h, h.archivos.filter((a) => a !== archivo))), `${h.nombre}: lo mismo que sin ${archivo}`);
    // Con montos.js, la misma página abre, registra su cuenta y no dice que no cargó: lo de arriba no pasa por casualidad.
    const con = abrir(h, h.archivos);
    assert.equal(typeof con.window[h.cuenta], 'object', `${h.nombre} con montos.js`);
    assert.notEqual(con.r(h.dice[0]), h.dice[1], `${h.nombre} con montos.js`);
  }
});

test('el número grande escribe con la forma que le dan, también mientras cuenta, y un texto lo detiene', () => {
  const p = paginaFalsa({ archivos: ['montos.js', 'cuenta-del-dia.js'], formulario: 'prueba', animar: true });
  const { CoddvisorMontos: m, CoddvisorCuentaDelDia: cierre } = p.window;
  const grande = p.de('[data-r="grande"]');
  m.contar(grande, 0);
  assert.equal(grande.textContent, 'S/ 0.00', 'la primera vez se escribe de una');
  // El cierre de caja cuenta con su forma: lo negativo lleva «− S/» en cada cuadro, no solo al final.
  m.contar(grande, -1050, cierre.soles);
  p.avanzar(100);
  assert.match(grande.textContent, /^− S\/ \d+\.\d\d$/, `a medio camino: ${grande.textContent}`);
  assert.notEqual(grande.textContent, '− S/ 10.50', 'todavía está contando');
  p.avanzar(1000);
  assert.equal(grande.textContent, '− S/ 10.50');
  // Un texto toma el número mientras cuenta: la cuenta que iba no escribe encima.
  m.contar(grande, 500000);
  p.avanzar(100);
  m.escribir(grande, '—');
  p.avanzar(1000);
  assert.equal(grande.textContent, '—');
});
