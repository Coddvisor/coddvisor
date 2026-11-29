// El costo real de un integrante: la cuenta (public/herramientas/laboral.js) y su pantalla
// (costo-real.js). Cada cifra esperada sale de la norma que cita la página, verificada el 21-nov-2026
// (src/datos/herramientas.ts), y casi todas son los ejemplos de su guía, que no suman el Vida Ley:
// - EsSalud: 9 % del sueldo, nunca sobre menos que la remuneración mínima (Ley 26790, art. 6).
// - Gratificaciones con su bonificación y CTS: las mismas cuentas de sus calculadoras; la mitad en
//   la pequeña empresa y nada en la micro, que paga SIS (TUO de la Ley MYPE, arts. 50, 63 y 64;
//   D.S. 008-2008-TR, art. 39).
// - ONP 13 % (Ley 32123, art. 8) y AFP con las tasas de la SBS (devengue 2026-11): no son costo del
//   negocio, solo cambian lo que le llega a la persona.
// - Seguro Vida Ley: D.U. 044-2019 y D.S. 009-2020-TR, art. 2; 0.53 % es la tasa de la ley.
// - Remuneración mínima: D.S. 015-2026-TR. Jornada de menos de 4 horas: R.M. 091-92-TR, art. 3.
// - Retención de quinta: Ley del Impuesto a la Renta, art. 75; 7 UIT de S/ 5,500 en 2026.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { minimas, pensiones, costo } from '../src/datos/laboral.ts';
import { cargar, paginaFalsa, faltanEnLaPagina } from './pagina-falsa.mjs';

const L = cargar(['montos.js', 'laboral.js'], { CODDVISOR_MINIMAS: minimas }).CoddvisorLaboral;
const PAGINA = readFileSync(new URL('../src/pages/herramientas/costo-real-de-un-integrante.astro', import.meta.url), 'utf8');
const GUIA = PAGINA.replace(/<[^>]+>/g, '');
const S = (soles) => Math.round(soles * 100);
const RMV = S(1230);
// El costo de un sueldo en soles, sin Vida Ley, como lo cuenta la guía.
const costoDe = (sueldo, o = {}) => L.costoReal({
  regimen: 'general', mensual: S(sueldo), baseBeneficios: S(sueldo), salud: 'essalud', rmv: RMV, sis: costo.sis,
  pension: L.pension({ sistema: 'onp', mensual: S(sueldo) }, pensiones), ...o,
});
const enSoles = (c) => c / 100;

test('régimen general con S/ 1,500: S/ 2,053.33 al mes, 36.9 % más que el sueldo', () => {
  const x = costoDe(1500);
  // La guía: «1,500 × 12 = 18,000.00 + 3,000.00 + 270.00 + 1,750.00 + 1,620.00 = 24,640.00 ÷ 12 = 2,053.33».
  assert.equal(enSoles(x.anual), 24640);
  assert.equal(enSoles(x.mes), 2053.33);
  assert.equal(x.sobreSueldo, 36.89);
  // «Cada mes, aparte además del sueldo S/ 250 de gratificaciones, S/ 22.50 de bonificación, S/ 145.83
  // de CTS y S/ 135 de EsSalud».
  assert.deepEqual([x.aparte.grati, x.aparte.bonif, x.aparte.cts, x.aparte.salud].map(enSoles), [250, 22.5, 145.83, 135]);
  // «La persona recibe S/ 1,305 al mes con ONP; en julio y diciembre, S/ 1,635 más, y en mayo y
  // noviembre se depositan S/ 875 de CTS».
  assert.equal(enSoles(x.netoMes), 1305);
  assert.equal(enSoles(x.gratiCada + x.bonifCada), 1635);
  assert.equal(enSoles(x.ctsCada), 875);
  // «el negocio paga S/ 24,640 al año y la persona recibe S/ 20,680 ... Los S/ 3,960 que faltan son
  // S/ 2,340 de la ONP para su pensión y S/ 1,620 de EsSalud».
  assert.equal(enSoles(x.persona), 20680);
  assert.equal(enSoles(x.diferencia), 3960);
  assert.equal(enSoles(x.diferencia), 2340 + 1620);
  for (const frase of ['Le cuesta S/ 2,053.33 al mes, 36.9 % más que el sueldo: S/ 24,640 al año',
    'S/ 250 de gratificaciones, S/ 22.50 de bonificación, S/ 145.83 de CTS y S/ 135 de EsSalud',
    'el negocio paga S/ 24,640 al año y la persona recibe S/ 20,680']) {
    assert.ok(GUIA.replace(/\s+/g, ' ').includes(frase), `La guía ya no dice «${frase}»`);
  }
});

test('pequeña empresa: S/ 1,838.96 al mes; microempresa con SIS: S/ 1,515', () => {
  const p = costoDe(1500, { regimen: 'pequena' });
  // La guía: «Le cuesta S/ 1,838.96 al mes, 22.6 % más: S/ 22,067.50 al año. Cada mes, aparte S/ 125 de
  // gratificaciones, S/ 11.25 de bonificación, S/ 67.71 de CTS y S/ 135 de EsSalud»; «en julio y
  // diciembre, S/ 817.50 más, y en mayo y noviembre se depositan S/ 406.25 de CTS».
  assert.deepEqual([p.anual, p.mes].map(enSoles), [22067.5, 1838.96]);
  assert.equal(Math.round(p.sobreSueldo * 10) / 10, 22.6);
  assert.deepEqual([p.aparte.grati, p.aparte.bonif, p.aparte.cts, p.aparte.salud].map(enSoles), [125, 11.25, 67.71, 135]);
  assert.deepEqual([p.gratiCada + p.bonifCada, p.ctsCada].map(enSoles), [817.5, 406.25]);
  for (const frase of ['Le cuesta S/ 1,838.96 al mes, 22.6 % más: S/ 22,067.50 al año',
    'aparte S/ 125 de gratificaciones, S/ 11.25 de bonificación, S/ 67.71 de CTS y S/ 135 de EsSalud',
    'en julio y diciembre, S/ 817.50 más, y en mayo y noviembre se depositan S/ 406.25 de CTS',
    'Le cuesta S/ 1,515 al mes, 1 % más: S/ 18,180 al año. Cada mes, aparte S/ 15 de SIS']) {
    assert.ok(GUIA.replace(/\s+/g, ' ').includes(frase), `La guía ya no dice «${frase}»`);
  }
  const m = costoDe(1500, { regimen: 'micro', salud: 'sis' });
  // «Le cuesta S/ 1,515 al mes, 1 % más: S/ 18,180 al año. Cada mes, aparte S/ 15 de SIS».
  assert.deepEqual([m.anual, m.mes, m.aparte.salud].map(enSoles), [18180, 1515, 15]);
  assert.equal(m.sobreSueldo, 1);
  assert.deepEqual([m.gratiCada, m.cts], [0, 0], 'sin gratificación ni CTS');
  // La micro también puede pagar EsSalud sin salir del régimen especial.
  assert.equal(enSoles(costoDe(1500, { regimen: 'micro', salud: 'essalud' }).aparte.salud), 135);
});

test('a sueldo mínimo con asignación familiar: S/ 1,852.11 al mes, y a la persona le llegan S/ 1,177.11', () => {
  const x = costoDe(1230 + 123);
  assert.equal(enSoles(x.mes), 1852.11);
  assert.equal(enSoles(x.netoMes), 1177.11);
  assert.ok(GUIA.includes('cuesta S/ 1,852.11 al mes. A la persona le llegan S/ 1,177.11'));
});

test('EsSalud nunca baja del 9 % de la mínima, aunque la persona gane menos por trabajar pocas horas', () => {
  // La guía: «EsSalud nunca baja de S/ 110.70 al mes, el 9 % de la remuneración mínima».
  assert.equal(enSoles(costoDe(600, { menos4h: true }).saludMes), 110.7);
  assert.equal(enSoles(costoDe(2000).saludMes), 180);
  assert.ok(GUIA.includes('EsSalud nunca baja de S/ 110.70 al mes'));
});

test('con EPS el negocio nunca paga menos de 9 %, y la bonificación baja a 6.75 %', () => {
  // Ley 26790, art. 16: el crédito por la EPS es hasta 25 % del aporte (2.25 de los 9 puntos), y
  // nunca más que lo que el negocio paga a la EPS. Lo que no va a EsSalud va a la EPS: el negocio paga
  // 9 % o más. La guía: «El negocio paga 6.75 % a EsSalud y el resto a la EPS». La bonificación con
  // EPS es 6.75 % (D.S. 012-2016-TR, art. 6).
  const x = costoDe(1500, { salud: 'eps' });
  assert.equal(enSoles(x.saludMes), 135, '9 %, no 6.75 %');
  assert.equal(enSoles(x.bonifCada), 101.25);
  assert.equal(enSoles(x.mes), 2047.71);
  assert.equal(enSoles(costoDe(600, { salud: 'eps', menos4h: true }).saludMes), 110.7, 'tampoco baja del 9 % de la mínima');
  assert.ok(GUIA.includes('El negocio paga 6.75 % a EsSalud y el resto a la EPS'));
});

test('el Seguro Vida Ley suma su tasa sobre el sueldo: S/ 7.95 con S/ 1,500 y 0.53 %', () => {
  const x = costoDe(1500, { vidaLey: costo.vidaLey });
  assert.equal(enSoles(x.aparte.vida), 7.95);
  assert.equal(enSoles(x.mes), 2061.28);
  assert.equal(Math.round(x.sobreSueldo * 10) / 10, 37.4);
  assert.ok(GUIA.includes('S/ 7.95 al mes con S/ 1,500'));
});

test('la jornada: con menos de 4 horas en promedio, la mínima es proporcional y no hay CTS', () => {
  // La guía: «con S/ 1,230 y 23 horas a la semana en 6 días, S/ 589.38».
  assert.deepEqual({ ...L.jornada(RMV, 23, 6) }, { menos4h: true, divisor: 6, minima: S(589.38) });
  assert.equal(L.jornada(RMV, 24, 6).menos4h, false, '24 horas en 6 días son 4 por día');
  // Con 5 días o menos, el límite es 20 horas.
  assert.equal(L.jornada(RMV, 19, 5).menos4h, true);
  assert.equal(L.jornada(RMV, 20, 4).menos4h, false);
  assert.equal(L.jornada(RMV, 48, 6).minima, RMV);
  assert.equal(costoDe(800, { menos4h: true }).cts, 0);
  assert.ok(costoDe(800, { menos4h: true }).gratiCada > 0, 'la gratificación sí le toca');
  assert.ok(GUIA.includes('con S/ 1,230 y 23 horas a la semana en 6 días, S/ 589.38'));
});

test('el sueldo de quien cobra por horas: tarifa × horas a la semana × 52 ÷ 12', () => {
  assert.equal(L.sueldoPorHoras(S(8), 48), S(1664));
  assert.equal(L.sueldoPorHoras(S(8), 23), S(797.33));
});

test('la pensión: ONP 13 %; AFP con aporte, prima hasta la máxima asegurable y comisión', () => {
  const afp = (o) => enSoles(L.pension({ sistema: 'afp', afp: 'Integra', mensual: S(1500), fecha: '2026-11-28', ...o }, pensiones));
  assert.equal(enSoles(L.pension({ sistema: 'onp', mensual: S(1500) }, pensiones)), 195);
  // 10 % de aporte + 1.37 % de prima + 1.55 % de comisión sobre flujo de Integra.
  assert.equal(afp({}), 150 + 20.55 + 23.25);
  assert.equal(afp({ mixta: true }), 150 + 20.55, 'con comisión mixta la planilla no descuenta la de flujo');
  assert.equal(afp({ fecha: '2027-01-15' }), 150 + 16.8 + 23.25, 'la prima baja a 1.12 % en 2027');
  // La prima se cobra solo hasta la remuneración máxima asegurable (S/ 12,732.70).
  assert.equal(afp({ mensual: S(15000) }), 1500 + 174.44 + 232.5);
});

test('la retención de quinta: si lo que gana en el año pasa de 7 UIT, S/ 38,500', () => {
  const quinta = (sueldo, o) => L.retieneQuinta(S(sueldo), costoDe(sueldo, o), costo.uit);
  assert.equal(quinta(1500), false);
  assert.equal(quinta(2700), false, '12 sueldos y dos gratificaciones con bonificación: S/ 38,286');
  assert.equal(quinta(2750), true, 'S/ 38,995');
  assert.equal(quinta(3000, { regimen: 'pequena' }), true);
  // «Pasa de» 7 UIT: lo justo no pasa. 12 sueldos de S/ 2,500 y dos gratificaciones de S/ 4,250 cada una,
  // con su bonificación, suman S/ 38,500 exactos.
  assert.equal(L.retieneQuinta(S(2500), { gratiCada: S(4000), bonifCada: S(250) }, costo.uit), false);
  assert.equal(L.retieneQuinta(S(2500), { gratiCada: S(4000), bonifCada: S(250.01) }, costo.uit), true);
  assert.ok(GUIA.includes('7 UIT, S/ 38,500 en 2026'));
});

// ---------- La pantalla, en una página falsa ----------

// La página falsa abre el 28 de noviembre de 2026: la mínima, el piso de EsSalud y la prima de la AFP de ese día.
const pagina = (opciones = {}) => paginaFalsa({
  archivos: ['montos.js', 'laboral.js', 'costo-real.js'], formulario: 'costo', hoy: '2026-11-28T10:00:00',
  ventana: { CODDVISOR_MINIMAS: minimas, CODDVISOR_COSTO: { pensiones, costo } },
  campos: { sueldo: '1500.00', tarifa: '8.00', horas: '48', dias: '6', personas: '1', vida: '0.53', afp: 'Habitat',
    asignacion: false, extras3: false, mixta: false, sctr: false, antes: false },
  elegidos: { pago: 'fijo', regimen: 'nose', salud: 'a', pension: 'onp' },
  ocultos: ['[data-f="horas"]', '[data-f="horas-sueldo"]', '[data-r="aviso-minima"]', '[data-antes]', '[data-f="afp"]',
    '[data-f="prima"]', '[data-fila="sctr"]', '[data-r="quinta"]'], ...opciones,
});

test('al abrir: sin saber el régimen, el costo del régimen general, con el Vida Ley', () => {
  const p = pagina();
  assert.equal(p.r('costo'), PAGINA.match(/data-r="costo">([^<]*)</)[1]);
  assert.equal(p.r('costo'), 'S/ 2,061.28');
  assert.equal(p.r('frase'), 'Con el régimen general, el más alto: así no se queda corto. 37.4 % más que lo que gana en el mes.');
  assert.equal(p.r('t-general'), 'S/ 2,061.28');
  assert.equal(p.r('t-general-det'), '+37.4 % sobre el sueldo');
  assert.equal(p.r('t-pequena'), 'S/ 1,846.91');
  assert.equal(p.r('t-micro'), 'S/ 1,522.95');
  assert.equal(p.de('[data-barra-n]').textContent, 'S/ 2,061.28');
});

test('la pantalla: el régimen general de la guía, sin el Vida Ley', () => {
  const p = pagina();
  p.escribir({ vida: '0' });
  p.elegir({ regimen: 'general' });
  assert.equal(p.r('costo'), 'S/ 2,053.33');
  assert.equal(p.de('[data-fila="grati"] b').textContent, 'S/ 250.00');
  assert.equal(p.de('[data-fila="bonif"] b').textContent, 'S/ 22.50');
  assert.equal(p.de('[data-fila="cts"] b').textContent, 'S/ 145.83');
  assert.equal(p.de('[data-fila="salud"] b').textContent, 'S/ 135.00');
  assert.equal(p.de('[data-fila="vida"]').hidden, true, 'sin Vida Ley, su fila no sale');
  assert.equal(p.r('anual'), 'S/ 24,640.00');
  assert.equal(p.r('persona'), 'S/ 20,680.00');
  assert.equal(p.r('neto'), 'S/ 1,305.00');
  assert.equal(p.r('diferencia'), 'S/ 3,960.00');
  assert.equal(p.de('[data-r="calendario"]').innerHTML,
    '<li><b>Cada mes</b> sueldo de S/ 1,500.00 y seguro de S/ 135.00</li>' +
    '<li><b>Julio y diciembre</b> gratificación con bonificación: S/ 1,635.00 cada vez</li>' +
    '<li><b>Mayo y noviembre</b> depósito de CTS: S/ 875.00 cada vez</li>');
  p.elegir({ regimen: 'micro' });
  assert.equal(p.r('costo'), 'S/ 1,515.00');
  assert.equal(p.r('salud-et'), 'SIS');
});

test('la pantalla: una tarifa por hora con coma decimal', () => {
  // Antes, «8,50» se leía como S/ 850 la hora.
  const p = pagina();
  p.elegir({ pago: 'horas', regimen: 'general' });
  p.escribir({ tarifa: '8,50' });
  assert.equal(p.r('sueldo-horas'), 'S/ 1,768.00 al mes');
});

test('la pantalla: por horas, con el aviso de la mínima de la jornada', () => {
  const p = pagina();
  p.elegir({ pago: 'horas', regimen: 'general' });
  assert.equal(p.r('sueldo-horas'), 'S/ 1,664.00 al mes');
  p.escribir({ horas: '23', tarifa: '5' });
  assert.equal(p.r('sueldo-horas'), 'S/ 498.33 al mes');
  assert.equal(p.r('jornada'), 'Menos de 4 horas al día en promedio: tiene gratificación, pero no CTS.');
  assert.equal(p.de('[data-r="aviso-minima"]').hidden, false);
  assert.equal(p.r('aviso-minima'), 'Este sueldo está por debajo de la mínima que corresponde a la jornada: S/ 589.38 al mes. Pagar menos es una infracción ante la SUNAFIL.');
  p.escribir({ tarifa: '8' });
  assert.equal(p.de('[data-r="aviso-minima"]').hidden, true);
  // Sin las horas, la jornada completa de 48: el costo más alto, para no quedarse corto.
  p.escribir({ horas: '' });
  assert.equal(p.r('sueldo-horas'), 'S/ 1,664.00 al mes');
});

test('la pantalla: el SCTR se suma cada mes, con su fila', () => {
  const p = pagina();
  p.escribir({ vida: '0' });
  p.elegir({ regimen: 'general' });
  assert.equal(p.de('[data-fila="sctr"]').hidden, true);
  p.escribir({ sctr: true, prima: '25.00' });
  assert.equal(p.de('[data-f="prima"]').hidden, false);
  assert.equal(p.de('[data-fila="sctr"] b').textContent, 'S/ 25.00');
  assert.equal(p.r('costo'), 'S/ 2,078.33', 'S/ 2,053.33 más S/ 25 de SCTR');
});

test('la pantalla: la quinta se avisa y no se suma; varias personas multiplican el costo', () => {
  const p = pagina();
  p.elegir({ regimen: 'general' });
  p.escribir({ sueldo: '2750' });
  assert.equal(p.de('[data-r="quinta"]').hidden, false);
  p.escribir({ sueldo: '2700' });
  assert.equal(p.de('[data-r="quinta"]').hidden, true);
  p.escribir({ sueldo: '1500', vida: '0', personas: '3' });
  // Tres personas como las de la guía: 3 × S/ 24,640 al año, entre 12 meses. Antes la página redondeaba
  // el mes de una persona y lo multiplicaba: S/ 6,159.99, con «Paga su negocio S/ 73,920.00» al lado.
  assert.equal(p.r('anual'), 'S/ 73,920.00');
  assert.equal(p.r('costo'), 'S/ 6,160.00');
  assert.equal(p.de('[data-barra-n]').textContent, 'S/ 6,160.00');
  assert.equal(p.r('frase'), '36.9 % más que lo que gana en el mes, por 3 personas.');
  p.elegir({ regimen: 'nose' });
  assert.equal(p.r('t-general'), 'S/ 6,160.00');
});

test('borrar el sueldo mientras el número grande cuenta deja S/ 0.00, no la cifra de antes', () => {
  const p = pagina({ animar: true });
  p.escribir({ sueldo: '2000' });
  p.avanzar(100);
  p.escribir({ sueldo: '' });
  p.avanzar(1000);
  assert.equal(p.r('costo'), 'S/ 0.00');
});

test('sin sueldo, lo de abajo no se queda con el costo de antes', () => {
  // Antes, con el sueldo borrado la página decía S/ 0.00 y debajo seguía «Paga su negocio S/ 24,735.40».
  const p = pagina();
  p.escribir({ sueldo: '' });
  assert.equal(p.de('[data-uno]').hidden, true);
  assert.equal(p.de('[data-tres]').hidden, true);
  assert.equal(p.de('[data-barra-n]').textContent, 'S/ 0.00', 'tampoco la barra del celular');
  p.escribir({ sueldo: '1500' });
  assert.equal(p.de('[data-uno]').hidden, false);
  assert.equal(p.de('[data-tres]').hidden, false, 'sin saber el régimen, vuelven los tres');
});

test('la pantalla: con EPS, la salud cuesta lo mismo que con EsSalud', () => {
  // Antes, con EPS la página contaba 6.75 %: S/ 2,013.96 al mes, S/ 33.75 menos de lo que cuesta.
  const p = pagina();
  p.escribir({ vida: '0' });
  p.elegir({ regimen: 'general', salud: 'b' });
  assert.equal(p.r('costo'), 'S/ 2,047.71');
  assert.equal(p.de('[data-fila="salud"] b').textContent, 'S/ 135.00');
  assert.equal(p.r('salud-et'), 'EsSalud y EPS');
  assert.equal(p.r('salud-ayuda'), 'EsSalud: 9 % del sueldo, nunca menos de S/ 110.70 al mes. Con EPS, paga lo mismo: 6.75 % a EsSalud y el resto a la EPS. Si su plan cuesta más, la diferencia también es costo suyo.');
  p.elegir({ salud: 'a' });
  assert.equal(p.r('salud-et'), 'EsSalud');
});

test('si no cargó la cuenta (laboral.js), la página lo dice en vez de quedarse con cifras de ejemplo', () => {
  // Como el cierre de caja: la pantalla sola no puede responder, y dice qué hacer.
  const p = pagina({ archivos: ['costo-real.js'] });
  assert.equal(p.r('costo'), '—');
  // Lo mismo si la página no dejó la mínima o sus datos en window.
  assert.equal(pagina({ ventana: { CODDVISOR_COSTO: { pensiones, costo } } }).r('costo'), '—');
  assert.equal(pagina({ ventana: { CODDVISOR_MINIMAS: minimas } }).r('costo'), '—');
  assert.equal(p.r('frase'), 'No cargó la cuenta. Revise su conexión a internet y vuelva a cargar la página.');
  assert.equal(p.de('[data-uno]').hidden, true);
});

test('lo que el programa busca existe en la página: campos, ids, clases y [data-…]', () => {
  const p = pagina();
  p.elegir({ pago: 'horas', pension: 'afp' });
  p.escribir({ sctr: true, prima: '20' });
  assert.deepEqual(faltanEnLaPagina(p.pedidos, 'costo-real-de-un-integrante.astro'), []);
});
