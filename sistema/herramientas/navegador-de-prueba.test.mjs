// Cerrar el Chrome de las pruebas suelta todo lo que abrió. Chrome a veces deja vivo a
// su ayudante, el que reporta fallas, y ese retiene el canal por donde Chrome escribía:
// la prueba ya pasó, pero su proceso no termina nunca y deja colgada la revisión entera.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { abrirChrome } from './navegador-de-prueba.mjs';

const canales = () => process.getActiveResourcesInfo().filter((r) => r === 'PipeWrap').length;

test('cerrar Chrome no deja ningún canal abierto, aunque quede vivo un proceso suyo', async () => {
  const antes = canales();
  const nav = await abrirChrome({ ancho: 360, alto: 780 });
  assert.ok(canales() > antes, 'el canal de Chrome no se ve: este caso no miraría nada');
  await nav.cerrar();
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(canales(), antes);
});
