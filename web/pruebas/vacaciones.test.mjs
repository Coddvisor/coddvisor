// Las vacaciones: la cuenta (public/herramientas/laboral.js) y su pantalla (vacaciones.js). Es plata
// que se le debe a una persona: cada cifra esperada sale de la norma que cita la página, verificada el
// 24-nov-2026 (src/datos/herramientas.ts), y casi todas son los ejemplos de su guía:
// - 30 días por año completo (D. Leg. 713, art. 10), pagados con el sueldo del mes ÷ 30 por día.
// - Truncas: dozavos y treintavos de la remuneración vacacional (D. Leg. 713, art. 22), desde un mes
//   de servicios (D.S. 012-92-TR, art. 23).
// - No tomadas dentro del año siguiente: el descanso y una indemnización, además del sueldo por el
//   trabajo (D. Leg. 713, art. 23).
// - Venta de hasta 15 días en el régimen general: D. Leg. 1405 y D.S. 002-2019-TR.
// - 15 días en la micro y pequeña empresa: TUO de la Ley MYPE, art. 55. Truncas sobre esos 15 días:
//   criterio del Ministerio de Trabajo, Boletín Informativo Laboral N.° 85. No tomadas: 15 + 15 días,
//   el criterio que adoptó Coddvisor, con su nota en la página.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cargar, paginaFalsa, faltanEnLaPagina } from './pagina-falsa.mjs';

const L = cargar(['montos.js', 'laboral.js']).CoddvisorLaboral;
const PAGINA = readFileSync(new URL('../src/pages/herramientas/vacaciones.astro', import.meta.url), 'utf8');
const GUIA = PAGINA.replace(/<[^>]+>/g, '');
const S = (soles) => Math.round(soles * 100);
const enSoles = (x, claves) => claves.map((k) => (typeof x[k] === 'number' && k !== 'dias' ? x[k] / 100 : x[k]));

test('las vacaciones del año: 30 días en el régimen general y 15 en la micro y pequeña empresa', () => {
  // La guía: «Régimen general: 30 días, S/ 1,500» y «15 días, S/ 1,500 ÷ 30 × 15 = S/ 750».
  assert.deepEqual(enSoles(L.vacacionesAnio({ regimen: 'general', sueldo: S(1500) }), ['dias', 'pago', 'total']), [30, 1500, 1500]);
  assert.deepEqual(enSoles(L.vacacionesAnio({ regimen: 'pequena', sueldo: S(1500) }), ['dias', 'pago', 'total']), [15, 750, 750]);
  assert.deepEqual(enSoles(L.vacacionesAnio({ regimen: 'micro', sueldo: S(1500) }), ['dias', 'pago', 'total']), [15, 750, 750]);
  assert.ok(GUIA.includes('Régimen general: 30 días, S/ 1,500'));
  assert.ok(GUIA.includes('15 días, S/ 1,500 ÷ 30 × 15 = S/ 750'));
});

test('vender 15 días: descansa 15 pagados y cobra 15 más, solo en el régimen general', () => {
  // La guía: «descansa 15 días pagados con S/ 750, trabaja los otros 15 y recibe S/ 750 más».
  assert.deepEqual(enSoles(L.vacacionesAnio({ regimen: 'general', sueldo: S(1500), vende: true }), ['dias', 'pago', 'venta', 'total']), [15, 750, 750, 1500]);
  assert.deepEqual(enSoles(L.vacacionesAnio({ regimen: 'pequena', sueldo: S(1500), vende: true }), ['dias', 'venta', 'total']), [15, 0, 750], 'en la MYPE no hay venta');
  assert.ok(GUIA.includes('descansa 15 días pagados con S/ 750, trabaja los otros 15 y recibe S/ 750 más'));
});

test('las truncas de quien se va antes del año: dozavos por los meses y treintavos por los días', () => {
  // La guía: «Si gana S/ 1,500 y se va con 7 meses y 10 días, recibe S/ 1,500 ÷ 12 × 7 = S/ 875 más
  // S/ 1,500 ÷ 360 × 10 = S/ 41.67. Total: S/ 916.67».
  const g = L.vacacionesTruncas({ regimen: 'general', sueldo: S(1500), meses: 7, dias: 10 });
  assert.deepEqual(enSoles(g, ['remuneracion', 'porMeses', 'porDias', 'total']), [1500, 875, 41.67, 916.67]);
  assert.equal(g.criterioMtpe, false);
  // En la MYPE, sobre sus 15 días: «Con el mismo sueldo y el mismo tiempo, son S/ 458.33».
  const m = L.vacacionesTruncas({ regimen: 'pequena', sueldo: S(1500), meses: 7, dias: 10 });
  assert.deepEqual(enSoles(m, ['remuneracion', 'porMeses', 'porDias', 'total']), [750, 437.5, 20.83, 458.33]);
  assert.equal(m.criterioMtpe, true, 'la página muestra la nota del Boletín N.° 85');
  assert.ok(GUIA.includes('S/ 1,500 ÷ 12 × 7 = S/ 875 más S/ 1,500 ÷ 360 × 10 = S/ 41.67. Total: S/ 916.67'));
  assert.ok(GUIA.includes('Con el mismo sueldo y el mismo tiempo, son S/ 458.33'));
});

test('no las tomó a tiempo: el descanso más una indemnización', () => {
  // La guía: «Con S/ 1,500, son S/ 3,000 además del sueldo que ya le pagó por trabajar» y, en la MYPE,
  // «S/ 750 + S/ 750 = S/ 1,500».
  assert.deepEqual(enSoles(L.vacacionesVencidas({ regimen: 'general', sueldo: S(1500) }), ['descanso', 'indemnizacion', 'total', 'mype']), [1500, 1500, 3000, false]);
  assert.deepEqual(enSoles(L.vacacionesVencidas({ regimen: 'micro', sueldo: S(1500) }), ['descanso', 'indemnizacion', 'total', 'mype']), [750, 750, 1500, true]);
  assert.ok(GUIA.includes('Con S/ 1,500, son S/ 3,000 además del sueldo que ya le pagó por trabajar'));
  assert.ok(GUIA.includes('S/ 750 + S/ 750 = S/ 1,500'));
});

test('cuándo cumple su año y hasta cuándo debe tomarlas', () => {
  const ciclo = (ingreso, hoy) => { const c = L.cicloVacacional(L.fecha(ingreso), new Date(hoy)); return [L.iso(c.gana), L.iso(c.limite)]; };
  // La guía: «Entró el 10 de marzo de 2025, cumple su año el 10 de marzo de 2026»; «Tomadas antes del
  // 10 de marzo de 2027».
  assert.deepEqual(ciclo('2025-03-10', '2026-11-28T10:00:00'), ['2026-03-10', '2027-03-10']);
  // Antes de su primer año: el año que viene.
  assert.deepEqual(ciclo('2026-05-01', '2026-11-28T10:00:00'), ['2027-05-01', '2028-05-01']);
  // Con varios años, el último que cumplió.
  assert.deepEqual(ciclo('2019-08-15', '2026-11-28T10:00:00'), ['2026-08-15', '2027-08-15']);
  // El mismo día en que cumple, ya cumplió.
  assert.deepEqual(ciclo('2024-11-28', '2026-11-28T10:00:00'), ['2026-11-28', '2027-11-28']);
  assert.ok(GUIA.includes('Entró el 10 de marzo de 2025 cumple su año el 10 de marzo de 2026'));
});

test('quien entró un 29 de febrero cumple su año el 28 en los años que no son bisiestos', () => {
  // Código Civil, art. 183: si en el mes del vencimiento falta ese día, el plazo se cumple el último
  // día del mes. Antes la página decía «1 de marzo», un día tarde para tomar las vacaciones a tiempo.
  const ciclo = (ingreso, hoy) => { const c = L.cicloVacacional(L.fecha(ingreso), new Date(hoy)); return [L.iso(c.gana), L.iso(c.limite)]; };
  assert.deepEqual(ciclo('2024-02-29', '2026-11-28T10:00:00'), ['2026-02-28', '2027-02-28']);
  assert.deepEqual(ciclo('2024-02-29', '2025-01-10T10:00:00'), ['2025-02-28', '2026-02-28']);
  assert.deepEqual(ciclo('2024-02-29', '2028-06-01T10:00:00'), ['2028-02-29', '2029-02-28'], 'en un año bisiesto, el 29');
  assert.deepEqual(ciclo('2024-02-29', '2027-02-28T10:00:00'), ['2027-02-28', '2028-02-29'], 'el mismo día en que cumple');
});

// ---------- La pantalla, en una página falsa ----------

const pagina = (opciones = {}) => paginaFalsa({
  archivos: ['montos.js', 'laboral.js', 'vacaciones.js'], formulario: 'vaca', hoy: '2026-11-28T10:00:00',
  campos: { sueldo: '1500.00', ingreso: '', meses: '7', dias: '10', horas4: true, vende: false },
  elegidos: { modo: 'anio', regimen: 'general' },
  ocultos: ['[data-tres]', '[data-modo="truncas"]', '[data-r="nota"]', '[data-r="nota-mype"]'], ...opciones,
});

test('al abrir, la página pinta lo mismo que trae escrito', () => {
  const p = pagina();
  for (const clave of ['et', 'total', 'frase', 'dias', 'pago']) {
    const escrito = PAGINA.match(new RegExp(`data-r="${clave}"[^>]*>([^<]*)<`));
    assert.equal(p.r(clave), escrito[1], clave);
  }
});

test('la pantalla: el año, con la venta y con las fechas de la persona', () => {
  const p = pagina();
  p.escribir({ vende: true });
  assert.equal(p.r('dias'), '15 + 15 vendidos');
  assert.equal(p.r('frase'), 'S/ 750.00 por los 15 días de descanso y S/ 750.00 por los 15 vendidos, aparte de su sueldo. Todo por escrito.');
  p.escribir({ vende: false, ingreso: '2025-03-10' });
  assert.equal(p.de('[data-fila="gana"] b').textContent, '10 de marzo de 2026');
  assert.equal(p.de('[data-fila="limite"] b').textContent, '10 de marzo de 2027');
  p.elegir({ regimen: 'pequena' });
  assert.equal(p.r('total'), 'S/ 750.00');
  assert.equal(p.de('[data-vende]').hidden, true, 'en la MYPE no se ofrece vender');
});

test('la pantalla: las truncas, en el régimen general y en la MYPE', () => {
  const p = pagina();
  p.elegir({ modo: 'truncas' });
  assert.equal(p.r('total'), 'S/ 916.67');
  assert.equal(p.r('dias'), '7 meses y 10 días');
  assert.equal(p.r('pago'), 'S/ 875.00 + S/ 41.67');
  assert.equal(p.de('[data-r="nota"]').hidden, true);
  p.elegir({ regimen: 'micro' });
  assert.equal(p.r('total'), 'S/ 458.33');
  assert.equal(p.de('[data-r="nota"]').hidden, false, 'la nota del criterio del Ministerio de Trabajo');
  p.escribir({ meses: '0' });
  assert.equal(p.r('total'), 'S/ 0.00');
  assert.equal(p.r('frase'), 'Las vacaciones truncas se pagan si la persona trabajó al menos un mes completo.');
  assert.equal(p.de('[data-uno]').hidden, true, 'sin la cuenta de antes debajo');
  p.elegir({ regimen: 'nose' });
  assert.equal(p.de('[data-tres]').hidden, true, 'ni los tres regímenes');
});

test('la pantalla: no las tomó, y sin saber el régimen el monto más alto', () => {
  const p = pagina();
  p.elegir({ modo: 'vencidas' });
  assert.equal(p.r('total'), 'S/ 3,000.00');
  assert.equal(p.r('frase'), 'Además del sueldo que ya le pagó por trabajar. La indemnización, S/ 1,500.00, no lleva aportes ni impuestos.');
  p.elegir({ regimen: 'pequena' });
  assert.equal(p.r('total'), 'S/ 1,500.00');
  assert.equal(p.de('[data-r="nota-mype"]').hidden, false);
  p.elegir({ regimen: 'nose' });
  assert.equal(p.r('total'), 'S/ 3,000.00');
  assert.equal(p.r('t-micro'), 'S/ 1,500.00');
  assert.equal(p.r('t-micro-det'), '15 + 15 días');
});

test('la pantalla: con menos de 4 horas al día, al menos 6 días de descanso y ningún monto', () => {
  const p = pagina();
  p.escribir({ horas4: false });
  assert.equal(p.r('total'), 'S/ 0.00');
  assert.match(p.r('frase'), /al menos 6 días de descanso pagado al año/);
});

test('marcar menos de 4 horas mientras el número grande cuenta deja S/ 0.00, no la cifra de antes', () => {
  const p = pagina({ animar: true });
  p.elegir({ regimen: 'pequena' });
  p.avanzar(100);
  p.escribir({ horas4: false });
  p.avanzar(1000);
  assert.equal(p.r('total'), 'S/ 0.00');
});

test('si no cargó la cuenta (laboral.js), la página lo dice en vez de quedarse con cifras de ejemplo', () => {
  // Como el cierre de caja: la pantalla sola no puede responder, y dice qué hacer.
  const p = pagina({ archivos: ['vacaciones.js'] });
  assert.equal(p.r('total'), '—');
  assert.equal(p.r('frase'), 'No cargó la cuenta. Revise su conexión a internet y vuelva a cargar la página.');
  assert.equal(p.de('[data-uno]').hidden, true);
});

test('lo que el programa busca existe en la página: campos, ids, clases y [data-…]', () => {
  const p = pagina();
  p.escribir({ ingreso: '2025-03-10', vende: true });
  p.elegir({ modo: 'truncas', regimen: 'nose' });
  assert.deepEqual(faltanEnLaPagina(p.pedidos, 'vacaciones.astro'), []);
});
