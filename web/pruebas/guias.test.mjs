// Las guías que enseñan lo mismo lo dicen igual, palabra por palabra.
//
// La cuenta del día (cómo sacar lo que vendió con la plata del cajón) está en dos guías:
// «¿Cuánto gana de verdad su negocio?» la necesita para la cuenta del mes, y «Cómo anotar las
// ventas de su bodega» es su lugar natural. Si una cambia y la otra no, la dueña que lea las dos
// recibe dos métodos distintos. Por eso el bloque va entre marcas y esta prueba exige que sea el
// mismo en las dos. Para cambiarlo, se cambia en las dos en el mismo cambio.
//
// La prueba asegura que digan lo mismo, no que sea cierto en las dos: el bloque lleva solo lo
// que vale igual en las dos guías. Lo que sirve a una sola (por ejemplo, qué pasa con un fiado
// dado por perdido en la cuenta del mes) va fuera de las marcas, en esa guía.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const MARCA = /<!-- cuenta-del-dia -->\n([\s\S]*?)\n<!-- \/cuenta-del-dia -->/;

function bloque(archivo) {
  const texto = readFileSync(new URL(`../src/articulos/${archivo}`, import.meta.url), 'utf8');
  const hallado = texto.match(MARCA);
  assert.ok(hallado, `${archivo} no tiene el bloque de la cuenta del día entre sus marcas`);
  return hallado[1];
}

test('la cuenta del día es la misma en «¿Cuánto gana?» y en «Cómo anotar las ventas»', () => {
  const enGana = bloque('cuanto-gana.md');
  assert.ok(enGana.includes('1. En la mañana'), 'el bloque debe traer los pasos de la cuenta');
  assert.equal(bloque('anotar-ventas.md'), enGana, 'Cambie la cuenta del día en las dos guías a la vez.');
});
