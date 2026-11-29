// El conteo de inventario por talla y color: la cuenta (public/herramientas/inventario-cuenta.js) y su
// pantalla (inventario.js). No es una fórmula legal: es una resta, contó − debería haber, celda por
// celda, y el valor de lo que falta a precio de costo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cargar, paginaFalsa, faltanEnLaPagina, guardadoFalso } from './pagina-falsa.mjs';

const V = cargar(['montos.js', 'inventario-cuenta.js']).CoddvisorInventario;
const SEP = V.SEP;
// Un modelo como lo guarda la página: cada celda, por su color y su talla.
const modelo = (nombre, costo, tallas, colores, contado, deberia) =>
  V.armar({ nombre, costo, tallas, colores, contado, deberia }, nombre);
const ejemplo = () => V.EJEMPLO.modelos.map((e, i) => V.armar(e, 'm' + i));

test('el ejemplo: faltan 3 unidades, S/ 81.00 a precio de costo, y sobra 1', () => {
  const k = V.cuenta(ejemplo());
  assert.deepEqual([k.contado, k.deberia, k.conDeb, k.faltan, k.sobran, k.valorFalta], [74, 76, 20, 3, 1, 8100]);
  assert.deepEqual([...k.difs], ['Polo básico, Blanco, M: falta 1', 'Polo básico, Negro, L: sobra 1', 'Polo básico, Azul, XL: falta 1', 'Jean clásico, Negro, 32: falta 1']);
  assert.deepEqual({ ...V.veredicto(k, true, true) }, { e: 'falta', v: 'Faltan 3 unidades', linea: 'A precio de costo: S/ 81.00. Además sobra 1 unidad.' });
  assert.deepEqual([...k.pistas], [
    'En Polo básico falta en una combinación y sobra en otra: revise si alguna prenda quedó en el gancho equivocado, de otra talla u otro color.',
    'Falta la única unidad de Polo básico azul, talla XL: busque en el probador, en lo separado para un cliente y en el almacén.',
    'Revise las ventas y los cambios de hoy que todavía no se anotaron, y después el almacén. Si las mismas faltas se repiten en cada conteo, puede ser robo hormiga.',
  ]);
  assert.deepEqual([...k.modelos].map((m) => m.total), [47, 27]);
  assert.deepEqual({ ...k.modelos[0].celdas['Blanco' + SEP + 'M'] }, { dif: -1, e: 'falta' });
  assert.deepEqual({ ...k.modelos[0].celdas['Negro' + SEP + 'L'] }, { dif: 1, e: 'sobra' });
  assert.deepEqual({ ...k.modelos[0].celdas['Blanco' + SEP + 'S'] }, { dif: 0, e: 'ok' });
});

test('sin «debería haber» no se dice falta ni sobra; con él, una celda vacía cuenta como 0', () => {
  const m = modelo('Polo', 1800, ['S', 'M'], ['Rojo'], [[null, null]], [[null, 2]]);
  const k = V.cuenta([m]);
  assert.deepEqual({ ...k.modelos[0].celdas['Rojo' + SEP + 'S'] }, { dif: null, e: '' });
  assert.deepEqual({ ...k.modelos[0].celdas['Rojo' + SEP + 'M'] }, { dif: -2, e: 'falta' });
  assert.deepEqual([k.faltan, k.valorFalta, k.conDeb], [2, 3600, 1]);
});

test('dónde buscar: la talla vecina y el color confundido', () => {
  const vecina = V.cuenta([modelo('Polo', 1800, ['S', 'M', 'L'], ['Blanco'], [[3, 1, 5]], [[3, 2, 4]])]);
  assert.equal(vecina.pistas[0], 'En Polo blanco falta en talla M y sobra en talla L: revise si una prenda quedó en el gancho o la caja de la talla vecina.');
  const color = V.cuenta([modelo('Polo', 1800, ['M'], ['Blanco', 'Negro'], [[1], [3]], [[2], [2]])]);
  assert.equal(color.pistas[0], 'En Polo talla M falta en blanco y sobra en negro: revise si se confundió el color al guardar o al vender.');
  const sobra = V.cuenta([modelo('Polo', 1800, ['M'], ['Blanco'], [[3]], [[2]])]);
  assert.deepEqual([...sobra.pistas], ['Una sobra suele ser una devolución o un ingreso de mercadería que no se anotó.']);
  assert.deepEqual({ ...V.veredicto(sobra, true, true) }, { e: 'sobra', v: 'Sobra 1 unidad', linea: 'Hay más prendas de las que debería haber.' });
});

test('el veredicto en cada momento del conteo', () => {
  assert.equal(V.veredicto(V.cuenta([]), true, false).v, 'Agregue un modelo');
  const k = V.cuenta(ejemplo());
  assert.deepEqual({ ...V.veredicto(k, false, true) }, { e: 'vacio', v: 'Contó 74 unidades', linea: 'Conteo a ciegas. Al terminar, marque «Mostrar debería haber» para comparar.' });
  const sinContar = V.cuenta([modelo('Polo', null, ['M'], ['Blanco'], [[null]], [[null]])]);
  assert.equal(V.veredicto(sinContar, false, true).v, 'Empiece a contar');
  assert.equal(V.veredicto(sinContar, true, true).v, 'Anote lo que debería haber');
  const cuadra = V.cuenta([modelo('Polo', null, ['M'], ['Blanco'], [[2]], [[2]])]);
  assert.deepEqual({ ...V.veredicto(cuadra, true, true) }, { e: 'cuadra', v: 'El inventario cuadra', linea: 'Lo contado es igual a lo que debería haber en todas las celdas que anotó.' });
});

test('un modelo sin costo no suma valor y se nombra aparte', () => {
  const k = V.cuenta([modelo('Polo', null, ['M'], ['Blanco'], [[1]], [[2]]), modelo('Jean', 4500, ['30'], ['Azul'], [[0]], [[1]])]);
  assert.deepEqual([k.faltan, k.valorFalta], [2, 4500]);
  assert.deepEqual([...k.sinCosto], ['Polo']);
  const solo = V.cuenta([modelo('Polo', null, ['M'], ['Blanco'], [[1]], [[2]])]);
  assert.equal(V.veredicto(solo, true, true).linea, 'Anote el costo de cada modelo para ver cuánto vale.');
});

test('la cuenta no cambia los modelos que recibe, y no depende de que sus ids no se repitan', () => {
  const modelos = ejemplo();
  const antes = JSON.stringify(modelos);
  V.cuenta(modelos);
  assert.equal(JSON.stringify(modelos), antes);
  const repetidos = ejemplo().map((m) => ({ ...m, id: 'mismo' }));
  assert.deepEqual([...V.cuenta(repetidos).modelos].map((m) => m.total), [47, 27]);
});

test('lo escrito se lee como lo escribe una persona', () => {
  assert.equal(V.entero('3,5'), 3, '«3,5» es 3, no 35');
  assert.equal(V.entero('-4'), null);
  assert.equal(V.entero(''), null, 'vacío no es 0');
  assert.equal(V.entero(' 007'), 7);
  assert.equal(V.entero('999999'), 99999);
  assert.equal(V.centimos(''), null);
  assert.equal(V.centimos('18.50'), 1850);
  assert.equal(V.centimos('18,5'), 1850);
  assert.equal(V.centimos('1,234.50'), 123450);
  assert.ok(Number.isNaN(V.centimos('18.505')), 'tres decimales no es un monto');
  assert.ok(Number.isNaN(V.centimos('dieciocho')));
  assert.deepEqual([...V.lista('s, m; L\nm', true)], ['S', 'M', 'L'], '«M» y «m» son la misma talla');
  assert.deepEqual([...V.lista('azul, Azul , rojo  oscuro', false)], ['Azul', 'Rojo oscuro']);
  assert.equal(V.tiene(['Azul'], 'AZUL'), true);
  assert.equal(V.unidades(1), '1 unidad');
  assert.equal(V.unidades(0), '0 unidades');
});

test('el archivo para Excel: una fila por celda, con la diferencia y su valor', () => {
  const texto = V.csv(ejemplo(), { sede: 'Sede Centro, piso 2', fecha: '2026-11-28', quien: 'Luis' });
  assert.ok(texto.startsWith('﻿'), 'lleva la marca de UTF-8, para que Excel lea bien las tildes');
  const filas = texto.slice(1).split('\r\n');
  assert.equal(filas.length, 1 + 12 + 8, 'la cabecera y una fila por cada color y talla');
  assert.equal(filas[0], 'Sede,Fecha,Quién contó,Modelo,Color,Talla,Contó,Debería haber,Diferencia,Costo por unidad (S/),Valor de la diferencia (S/)');
  assert.equal(filas[2], '"Sede Centro, piso 2",2026-11-28,Luis,Polo básico,Blanco,M,6,7,-1,18.00,-18.00');
  assert.equal(filas[20], '"Sede Centro, piso 2",2026-11-28,Luis,Jean clásico,Negro,34,1,1,0,45.00,0.00');
  const vacia = V.csv([modelo('Polo', null, ['M'], ['Blanco'], [[null]], [[null]])], { sede: '', fecha: '', quien: '' });
  assert.equal(vacia.slice(1).split('\r\n')[1], ',,,Polo,Blanco,M,,,,,');
  assert.equal(V.nombreArchivo('Sede Centro (ejemplo)', '2026-11-28'), 'inventario-sede-centro-ejemplo-2026-11-28.csv');
  assert.equal(V.nombreArchivo('Tienda Ñaña', '2026-11-28'), 'inventario-tienda-nana-2026-11-28.csv');
  assert.equal(V.nombreArchivo('', '2026-11-28'), 'inventario-sede-2026-11-28.csv');
});

// ---------- La pantalla, en una página falsa ----------

const pagina = (opciones = {}) => paginaFalsa({
  archivos: ['montos.js', 'inventario-cuenta.js', 'inventario.js'], formulario: 'inventario', hoy: '2026-11-28T10:00:00',
  campos: { sede: '', quien: '', fecha: '', ver: false }, ocultos: ['[data-sugiere]', '[data-r="nota-costo"]'], ...opciones,
});
// Una celda de la hoja que pintó el programa, para tocarla: la página falsa no arma el HTML, así que el
// campo y su bloque se hacen a mano, con los mismos atributos que escribe el programa.
const celdaDe = (p, modelo, color, talla) => {
  const id = [...p.de('[data-modelos]').innerHTML.matchAll(/data-id="([^"]+)"/g)].map((m) => m[1])[modelo];
  const bloque = { getAttribute: (a) => (a === 'data-id' ? id : null) };
  let contado = '';
  const n = { get value() { return contado; }, set value(v) { contado = String(v); } };
  const div = { getAttribute: (a) => ({ 'data-co': color, 'data-t': talla })[a] ?? null, querySelector: () => n };
  const dentro = (s) => (s === '.inv-celda' ? div : /^details/.test(s) ? bloque : null);
  return {
    escribir(valor, cual = 'inv-n') {
      // Como en el navegador, lo que el programa pone en el campo queda como texto.
      let texto = valor;
      const input = { get value() { return texto; }, set value(v) { texto = String(v); }, classList: { contains: (c) => c === cual }, closest: dentro };
      p.de('[data-modelos]').oyentes.input.forEach((f) => f({ target: input }));
      return input.value;
    },
    mas() {
      const boton = { closest: (s) => (s === '[data-mas]' ? boton : dentro(s)) };
      p.de('[data-modelos]').oyentes.click.forEach((f) => f({ target: boton }));
      return n.value;
    },
  };
};

test('la pantalla: vacía al abrir, y con el ejemplo dice lo que falta', () => {
  const p = pagina();
  assert.equal(p.r('veredicto'), 'Agregue un modelo');
  assert.equal(p.de('campo fecha').value, '2026-11-28', 'la fecha de hoy');
  p.de('[data-accion="ejemplo"]').oyentes.click[0]();
  assert.equal(p.r('veredicto'), 'Faltan 3 unidades');
  assert.equal(p.r('linea'), 'A precio de costo: S/ 81.00. Además sobra 1 unidad.');
  assert.equal(p.r('valor'), 'S/ 81.00');
  assert.equal(p.r('contado'), '74 unidades');
  assert.equal(p.de('[data-sugiere]').hidden, false);
  assert.equal(p.de('[data-avance-tx]').textContent, '3 de 3 pasos');
  assert.equal(p.de('[data-barra] [data-barra-n]').textContent, 'S/ 81.00', 'la barra del celular');
  assert.equal(p.de('campo sede').value, 'Sede Centro (ejemplo)');
  assert.match(p.de('[data-difs]').innerHTML, /^<li>Polo básico, Blanco, M: falta 1<\/li>/);
  // A ciegas, las diferencias no se ven.
  p.escribir({ ver: false });
  assert.equal(p.r('veredicto'), 'Contó 74 unidades');
  assert.equal(p.de('[data-difs]').innerHTML, '');
});

test('la pantalla: los dos modelos del ejemplo nunca salen con el mismo id', () => {
  // El id era la hora en milésimas más un número al azar de 0 a 999. Los dos modelos del ejemplo se
  // crean en la misma milésima: una de cada mil veces salían con el mismo id, y el segundo bloque no
  // se podía contar (lo escrito iba al primer modelo). Con un azar que siempre da lo mismo, se ve.
  const p = paginaFalsa({
    archivos: ['montos.js', 'inventario-cuenta.js', 'inventario.js'], formulario: 'inventario', hoy: '2026-11-28T10:00:00',
    campos: { sede: '', quien: '', fecha: '', ver: false }, azar: () => 0.5,
  });
  p.de('[data-accion="ejemplo"]').oyentes.click[0]();
  const ids = [...p.de('[data-modelos]').innerHTML.matchAll(/data-id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(ids.length, 2);
  assert.notEqual(ids[0], ids[1]);
});

test('la pantalla: la hoja que arma el programa trae lo que después busca en cada celda', () => {
  const p = pagina();
  p.de('[data-accion="ejemplo"]').oyentes.click[0]();
  const hoja = p.de('[data-modelos]').innerHTML;
  for (const e of V.EJEMPLO.modelos) {
    for (const co of e.colores) {
      for (const t of e.tallas) {
        assert.ok(hoja.includes(`<div class="inv-celda" data-co="${co}" data-t="${t}">`), `${e.nombre}, ${co}, ${t}`);
      }
    }
  }
  assert.ok(hoja.includes('class="inv-n"') && hoja.includes('class="inv-d"') && hoja.includes('class="inv-dif"'));
  assert.ok(hoja.includes('data-tot') && hoja.includes('data-mas'));
});

test('la pantalla: contar en una celda vuelve a sacar la cuenta, y + suma una sola prenda', () => {
  const p = pagina();
  p.de('[data-accion="ejemplo"]').oyentes.click[0]();
  // El polo blanco M: contó 6 de 7. Al contar 7, falta una prenda menos.
  const celda = celdaDe(p, 0, 'Blanco', 'M');
  assert.equal(celda.escribir('7'), '7');
  assert.equal(p.r('veredicto'), 'Faltan 2 unidades');
  assert.equal(p.r('linea'), 'A precio de costo: S/ 63.00. Además sobra 1 unidad.');
  // «3,5» se queda en 3, como dice la cuenta.
  assert.equal(celda.escribir('3,5'), '3');
  assert.equal(p.r('veredicto'), 'Faltan 6 unidades');
  // + suma una, no dos.
  assert.equal(celda.mas(), '4');
  assert.equal(p.r('veredicto'), 'Faltan 5 unidades');
  // «debería haber» también se puede corregir.
  celda.escribir('4', 'inv-d');
  assert.equal(p.r('veredicto'), 'Faltan 2 unidades');
});

test('la pantalla: la hoja se guarda en el navegador y vuelve al abrir la página otra vez', () => {
  const guardado = guardadoFalso();
  const p = pagina({ guardado });
  p.de('[data-accion="ejemplo"]').oyentes.click[0]();
  assert.ok(guardado.datos['coddvisor-inventario-v1'], 'quedó guardada');
  const otra = pagina({ guardado });
  assert.equal(otra.r('veredicto'), 'Faltan 3 unidades');
  assert.equal(otra.de('campo sede').value, 'Sede Centro (ejemplo)');
  assert.equal(otra.de('campo ver').checked, true);
});

test('si no cargó la cuenta (inventario-cuenta.js), la página lo dice, y lo guardado no se toca', () => {
  const guardado = guardadoFalso({ 'coddvisor-inventario-v1': '{"modelos":[]}' });
  const p = pagina({ archivos: ['inventario.js'], guardado });
  assert.equal(p.r('veredicto'), 'No cargó la cuenta');
  assert.equal(p.r('linea'), 'Revise su conexión a internet y vuelva a cargar la página. Lo que escribió no se pierde.');
  assert.equal(guardado.datos['coddvisor-inventario-v1'], '{"modelos":[]}');
});

test('una hoja guardada con dos modelos del mismo id se repara al abrirla', () => {
  // Antes del arreglo de los ids, una de cada mil veces el ejemplo guardaba dos modelos con el mismo id.
  // Esa hoja sigue guardada en algún navegador: al abrirla, el segundo modelo recibe un id propio.
  const hoja = { sede: 'Sede Centro', fecha: '2026-11-28', quien: 'Luis', ver: true,
    modelos: V.EJEMPLO.modelos.map((e) => V.armar(e, 'mlo1234500')) };
  const guardado = guardadoFalso({ 'coddvisor-inventario-v1': JSON.stringify(hoja) });
  const p = pagina({ guardado });
  const ids = [...p.de('[data-modelos]').innerHTML.matchAll(/data-id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(ids.length, 2);
  assert.notEqual(ids[0], ids[1]);
  assert.equal(ids[0], 'mlo1234500', 'el primero conserva el suyo');
  // Y lo que se cuenta en el segundo modelo cuenta en el segundo: el jean negro 32, de 4 a 5.
  celdaDe(p, 1, 'Negro', '32').escribir('5');
  assert.equal(p.r('veredicto'), 'Faltan 2 unidades');
});

test('lo que el programa busca existe en la página: campos, ids, clases y [data-…]', () => {
  const p = pagina();
  p.de('[data-accion="ejemplo"]').oyentes.click[0]();
  assert.deepEqual(faltanEnLaPagina(p.pedidos, 'inventario-por-talla-y-color.astro'), []);
});
