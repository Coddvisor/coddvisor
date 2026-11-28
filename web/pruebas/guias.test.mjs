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
//
// Tampoco asegura que la cuenta esté bien. Dos veces, el 28-nov-2026, un arreglo del bloque
// rompió otro caso. Antes de unir un cambio del bloque, siga el texto nuevo al pie de la letra
// en estos días. Si alguno no da la venta verdadera, el cambio está mal.
//
//   Día base: abre con 80, vende 350 en efectivo, 120 por Yape y 40 con tarjeta, y fía 25.
//   La venta es 535. Con cada uno de estos agregados, sigue siendo 535:
//   - deposita 150 del cajón en un agente, a su cuenta;
//   - la empresa de la tarjeta le deposita hoy 60 de ventas de ayer;
//   - un vecino le yapea 50 para llevarse 50 en efectivo;
//   - pasa 100 de su Yape personal al del negocio;
//   - trae 20 de sencillo de la casa después de contar en la mañana;
//   - le pagan tres fiados: 20 de los 25 de hoy, en efectivo; 15 de la semana pasada, por
//     Yape; y 30 de antes de empezar a anotar, en efectivo;
//   - le pagan un fiado de 20 en efectivo después de contar al cerrar;
//   - saca 100 para la casa después de contar al cerrar.
//   Si devuelve 10 por algo que vendió ayer, en efectivo o por Yape, la venta es 525.
//   Un menú que saca 208 para el mercado antes de contar en la mañana no los suma en el paso 3.
//   Un pensionista que paga 45 el lunes por 5 almuerzos suma 9 de venta cada día que come.
//
// La herramienta de cierre de caja hace esta misma cuenta (public/herramientas/cuenta-del-dia.js).
// cuenta-del-dia.test.mjs corre estos días con ella y guarda la huella del bloque: si el bloque
// cambia, esa prueba falla y pide revisar también la herramienta.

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
