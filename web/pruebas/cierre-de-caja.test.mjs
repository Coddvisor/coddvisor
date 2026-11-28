// La pantalla del cierre de caja (public/herramientas/cierre-de-caja.js). Su cuenta, la cuenta del día
// de las guías, tiene sus pruebas en cuenta-del-dia.test.mjs; aquí se prueba lo que ve la persona: el
// ejemplo de la guía, la venta según la plata y la hoja para firmar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { paginaFalsa, faltanEnLaPagina } from './pagina-falsa.mjs';

const PAGINA = readFileSync(new URL('../src/pages/herramientas/cierre-de-caja.astro', import.meta.url), 'utf8');
const GUIA = PAGINA.replace(/<[^>]+>/g, '');
// Los billetes y monedas de la página, en céntimos, tal como los arma su lista.
const VALORES = [...PAGINA.match(/const billetes = \[([\s\S]*?)\];/)[1].matchAll(/c: (\d+)/g)].map((m) => m[1])
  .concat(PAGINA.match(/const monedas = \[([^\]]*)\]/)[1].split(',').map((x) => x.trim()));

const pagina = (opciones = {}) => paginaFalsa({
  archivos: ['cuenta-del-dia.js', 'cierre-de-caja.js'], formulario: 'cierre', hoy: '2026-11-28T20:00:00',
  listas: { '[data-valor]': VALORES }, ocultos: ['[data-sugiere]', '[data-celular]', '[data-t-celular]'], ...opciones,
});
const ejemplo = (p) => p.de('[data-accion="ejemplo"]').oyentes.click[0]();

test('la página falsa cuenta con los mismos billetes y monedas que la página', () => {
  assert.deepEqual(VALORES, ['20000', '10000', '5000', '2000', '1000', '500', '200', '100', '50', '20', '10']);
});

test('vacía al abrir: pide llenar la hoja', () => {
  const p = pagina();
  assert.equal(p.r('veredicto'), 'Llene la hoja');
  assert.equal(p.r('v-total'), '—');
  assert.equal(p.de('campo fecha').value, '2026-11-28', 'la fecha de hoy');
});

test('el ejemplo de la guía: faltan S/ 10.00 en el cajón, el celular cuadra y vendió S/ 1,965.50', () => {
  const p = pagina();
  ejemplo(p);
  // La guía: «Debería haber 200 + 1,350 + 30 − 25 − 1,000 = S/ 555.00. Si al contar hay S/ 545.00,
  // faltan S/ 10.00» y «En total vendió 1,350 + 460.50 + 120 con tarjeta + 35 al fiado = S/ 1,965.50».
  assert.equal(p.r('veredicto'), 'Faltan S/ 10.00');
  assert.equal(p.r('linea'), 'Hay menos efectivo del que debería.');
  assert.equal(p.r('esperado'), 'S/ 555.00');
  assert.equal(p.r('contado'), 'S/ 545.00');
  assert.equal(p.r('diferencia'), '− S/ 10.00');
  assert.equal(p.r('celular'), 'Cuadra');
  assert.equal(p.r('v-total'), 'S/ 1,965.50');
  assert.equal(p.de('[data-sub="20000"]').textContent, 'S/ 200.00', 'un billete de S/ 200');
  assert.equal(p.de('[data-t="estado"]').textContent, 'FALTAN 10.00', 'la hoja para firmar');
  assert.equal(p.de('[data-t="firma"]').textContent, 'Firma de Ana');
  assert.equal(p.de('[data-barra] [data-barra-n]').textContent, '− S/ 10.00');
  assert.ok(GUIA.includes('Si al contar hay S/ 545.00, faltan S/ 10.00.'));
  assert.ok(GUIA.includes('35 al fiado = S/ 1,965.50'));
});

test('sin la hoja de ventas, la venta sale de la plata', () => {
  const p = pagina();
  ejemplo(p);
  p.escribir({ ventas: '', ventas_cel: '' });
  assert.equal(p.r('veredicto'), 'Vendió S/ 1,955.50', 'los S/ 10.00 que faltan salen como una venta menos');
  assert.equal(p.r('linea'), 'Es la venta según la plata. Si se perdió plata, aquí no se nota: para saberlo, anote cada venta y escriba sus ventas en efectivo.');
});

test('si no cargó la cuenta, la hoja dice qué hacer', () => {
  const p = pagina({ archivos: ['cierre-de-caja.js'] });
  assert.equal(p.r('veredicto'), 'No cargó la cuenta');
  assert.equal(p.r('linea'), 'Revise su conexión a internet y vuelva a cargar la página. Lo que escribió no se pierde.');
});

test('borrar lo de la mañana mientras la venta cuenta deja «—», no una cifra a medio camino', () => {
  // La falla que la #125 arregló en el IGV, aquí peor: la cuenta que iba escribía un cuadro más encima
  // del «—», y quedaba una venta que no era ni la de antes ni la de ahora: aquí, «S/ 2,208.95».
  const p = pagina({ animar: true });
  ejemplo(p);
  p.escribir({ ventas: '', ventas_cel: '' });
  p.avanzar(1000);
  p.de('[data-valor="20000"]').value = '3';
  p.escribir({});
  p.avanzar(100);
  p.escribir({ fondo: '' });
  p.avanzar(1000);
  assert.equal(p.r('linea'), 'Falta lo que había en el cajón al abrir (paso 2). Si abrió con el cajón vacío, escriba 0.');
  assert.equal(p.r('v-total'), '—');
});

test('todo lo que el programa escribe existe en la página', () => {
  const p = pagina();
  ejemplo(p);
  assert.deepEqual(faltanEnLaPagina(p.pedidos, 'cierre-de-caja.astro'), []);
});
