// Las piezas que comparten las calculadoras laborales (public/herramientas/laboral.js): números,
// fechas, la remuneración mínima por fecha y el tiempo en palabras. Las cuentas de cada beneficio
// tienen su archivo: gratificacion, cts, vacaciones y costo-real.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { minimas } from '../src/datos/laboral.ts';
import { cargar } from './pagina-falsa.mjs';

const L = cargar('laboral.js', { CODDVISOR_MINIMAS: minimas }).CoddvisorLaboral;

test('lo escrito se lee como lo escribe una persona', () => {
  assert.equal(L.centimos('1500.00'), 150000);
  assert.equal(L.centimos('1,500.50'), 150050, 'coma de miles');
  assert.equal(L.centimos(' 1230 '), 123000);
  assert.equal(L.centimos('1.15'), 115, 'sin errores de decimales');
  assert.equal(L.centimos(''), 0);
  assert.equal(L.centimos('-100'), 0, 'un sueldo negativo no es un sueldo');
  assert.equal(L.entero('3'), 3);
  assert.equal(L.entero('400', 180), 180, 'con su tope');
  assert.equal(L.entero('-2'), 0);
  assert.equal(L.entero(''), 0);
  assert.equal(L.soles(163500), 'S/ 1,635.00');
  assert.equal(L.numero(4166), '41.66');
});

test('la remuneración mínima se busca por fecha: la de cada fila rige desde su día', () => {
  // src/datos/laboral.ts: S/ 1,230 desde el 1 de octubre de 2026 (D.S. 015-2026-TR).
  assert.equal(L.rmv('2026-11-30'), 123000);
  assert.equal(L.asignacion('2026-11-30'), 12300, 'asignación familiar: 10 % (Ley 25129)');
  // Cuando se agregue la fila del decreto de 2027, cada fecha toma la suya.
  const conOtra = cargar('laboral.js', { CODDVISOR_MINIMAS: [...minimas, { desde: '2027-03-01', rmv: 130000, norma: 'prueba' }] }).CoddvisorLaboral;
  assert.equal(conOtra.rmv('2027-02-28'), 123000);
  assert.equal(conOtra.rmv('2027-03-01'), 130000);
  assert.equal(conOtra.asignacion('2027-03-01'), 13000);
});

test('las fechas: sin depender de la zona horaria ni del idioma del aparato', () => {
  const d = L.fecha('2027-05-15');
  assert.deepEqual([d.getFullYear(), d.getMonth(), d.getDate()], [2027, 4, 15]);
  assert.equal(L.iso(d), '2027-05-15');
  assert.equal(L.larga(d), 'sábado 15 de mayo de 2027');
  assert.equal(L.corta(d), '15 de mayo de 2027');
  assert.equal(L.iso(L.habil(L.fecha('2027-05-16'))), '2027-05-17', 'un domingo pasa al lunes');
});

test('el tiempo entre dos fechas: meses calendario completos y días sueltos', () => {
  const t = (a, b) => ({ ...L.tiempo(L.fecha(a), L.fecha(b)) });
  assert.deepEqual(t('2026-11-01', '2027-04-30'), { meses: 6, dias: 0 });
  assert.deepEqual(t('2026-11-15', '2027-04-30'), { meses: 5, dias: 16 });
  assert.deepEqual(t('2027-04-10', '2027-04-30'), { meses: 0, dias: 21 });
  assert.deepEqual(t('2027-02-01', '2027-02-28'), { meses: 1, dias: 0 }, 'febrero completo es un mes');
  assert.deepEqual(t('2027-05-01', '2027-04-30'), { meses: 0, dias: 0 }, 'al revés no hay tiempo');
  assert.deepEqual({ ...L.menosFaltas({ meses: 1, dias: 3 }, 5) }, { meses: 0, dias: 28 });
  assert.equal(L.textoTiempo({ meses: 4, dias: 20 }), '4 meses y 20 días');
  assert.equal(L.textoTiempo({ meses: 1, dias: 1 }), '1 mes y 1 día');
  assert.equal(L.textoTiempo({ meses: 0, dias: 0 }), 'Ningún día');
});
