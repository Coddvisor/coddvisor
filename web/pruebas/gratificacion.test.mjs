// La gratificación de diciembre: la cuenta (public/herramientas/laboral.js) y su pantalla
// (gratificacion.js). Es plata que se le debe a una persona: cada cifra esperada sale de la norma que
// cita la página, verificada el 19-nov-2026 (src/datos/herramientas.ts), y casi todas son los
// ejemplos de su guía:
// - Un sueldo por semestre completo (Ley 27735, art. 2) y, si trabajó menos, un sexto por cada mes
//   calendario completo (D.S. 005-2002-TR, arts. 3.3 y 3.4). Quien ya se fue cobra la proporcional
//   (Ley 27735, art. 7). La remuneración es la vigente al 30 de noviembre (D.S. 005-2002-TR, art. 3.2)
//   y cada día de falta descuenta un treintavo del sexto de su mes (art. 3.4).
// - Las horas extra y comisiones entran si se pagaron en al menos 3 de los 6 meses
//   (D.S. 005-2002-TR, art. 3.1), sumadas y divididas entre 6 (Ley 27735, art. 3).
// - La bonificación extraordinaria del 9 %, o 6.75 % con EPS: Ley 30334 y D.S. 012-2016-TR.
// - La pequeña empresa paga la mitad y la microempresa no paga: TUO de la Ley MYPE, art. 50.
// - Remuneración mínima de S/ 1,230 (D.S. 015-2026-TR) y asignación familiar del 10 % (Ley 25129).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { minimas, periodos, minimaVigente, asignacionFamiliar, solesCortos } from '../src/datos/laboral.ts';
import { diaYMes } from '../src/datos/herramientas.ts';
import { cargar, paginaFalsa, faltanEnLaPagina } from './pagina-falsa.mjs';

const L = cargar(['montos.js', 'laboral.js'], { CODDVISOR_MINIMAS: minimas }).CoddvisorLaboral;
const PAGINA = readFileSync(new URL('../src/pages/herramientas/gratificacion.astro', import.meta.url), 'utf8');
const GUIA = PAGINA.replace(/<[^>]+>/g, '');
const S = (soles) => Math.round(soles * 100);
// La gratificación en soles, como la escribe la guía.
const grati = (o) => { const x = L.gratificacion({ regimen: 'general', meses: 6, ...o, base: S(o.base) }); return [x.grati / 100, x.bonif / 100, x.total / 100]; };

test('un semestre completo: un sueldo más 9 %; la mitad en la pequeña empresa; nada en la micro', () => {
  // La guía: «S/ 1,500 + S/ 135 de bonificación = S/ 1,635», «S/ 750 + S/ 67.50 = S/ 817.50», «S/ 0».
  assert.deepEqual(grati({ base: 1500 }), [1500, 135, 1635]);
  assert.deepEqual(grati({ base: 1500, regimen: 'pequena' }), [750, 67.5, 817.5]);
  assert.deepEqual(grati({ base: 1500, regimen: 'micro' }), [0, 0, 0]);
  assert.ok(GUIA.includes('S/ 1,500 + S/ 135 de bonificación = S/ 1,635 por persona'));
  assert.ok(GUIA.includes('S/ 750 + S/ 67.50 = S/ 817.50 por persona'));
  assert.ok(GUIA.includes('Microempresa inscrita: no corresponde, S/ 0'));
});

test('quien entró a mitad del semestre o se va antes: un sexto por cada mes completo', () => {
  // La guía: entró el 10 de agosto, cuenta de septiembre a diciembre: «S/ 1,500 ÷ 6 × 4 = S/ 1,000,
  // más S/ 90 de bonificación: S/ 1,090».
  assert.deepEqual(grati({ base: 1500, meses: 4 }), [1000, 90, 1090]);
  // Se va el 31 de agosto: julio y agosto, 2 meses. «S/ 500 más S/ 45 de bonificación, S/ 545».
  assert.deepEqual(grati({ base: 1500, meses: 2 }), [500, 45, 545]);
  // Agosto no cuenta si entró el 10: el mes calendario tiene que estar completo.
  assert.equal(L.tiempo(L.fecha('2026-08-10'), L.fecha('2026-12-31')).meses, 4);
  assert.ok(GUIA.includes('S/ 1,500 ÷ 6 × 4 = S/ 1,000, más S/ 90 de bonificación: S/ 1,090'));
  assert.ok(GUIA.includes('S/ 500 más S/ 45 de bonificación, S/ 545'));
});

test('las horas extra entran si se pagaron en 3 de los 6 meses, divididas entre 6', () => {
  // La guía: S/ 480 en 4 meses suman S/ 80 a un sueldo de S/ 1,500: base S/ 1,580, total S/ 1,722.20.
  assert.equal(L.promedioRegular(S(480), true), S(80));
  assert.deepEqual(grati({ base: 1580 }), [1580, 142.2, 1722.2]);
  // Pagadas en menos de 3 meses, no entran.
  assert.equal(L.promedioRegular(S(480), false), 0);
  assert.ok(GUIA.includes('la base queda en S/ 1,580 y el total en S/ 1,722.20'));
});

test('la asignación familiar es el 10 % de la mínima vigente el 30 de noviembre, y entra en la base', () => {
  assert.equal(L.rmv('2026-11-30'), S(1230));
  assert.equal(L.asignacion('2026-11-30'), S(123));
  // La guía: con el sueldo mínimo, la base es S/ 1,353 y el total S/ 1,474.77.
  assert.deepEqual(grati({ base: 1230 + 123 }), [1353, 121.77, 1474.77]);
  assert.ok(GUIA.includes('la base es S/ 1,353 y el total con bonificación es S/ 1,474.77'));
});

test('la página cuenta la gratificación de diciembre de 2026, con la remuneración del 30 de noviembre', () => {
  // D.S. 005-2002-TR, art. 3.2: la remuneración vigente al 30 de noviembre. El período vive en
  // src/datos/laboral.ts (periodos.gratificacion). La página escribe con su fecha de corte el texto que la
  // nombra y la etiqueta de la asignación, y le pasa ese mismo período al programa.
  const P = periodos.gratificacion;
  assert.deepEqual({ ...P }, { desde: '2026-07-01', hasta: '2026-12-31', corte: '2026-11-30', nombre: 'diciembre de 2026' });
  assert.ok(PAGINA.includes('const periodo = periodos.gratificacion;'));
  assert.ok(PAGINA.includes('const corte = diaYMes(periodo.corte);'));
  assert.ok(PAGINA.includes('asignacionFamiliar(minimaVigente(periodo.corte).rmv)'), 'la etiqueta, con la fecha de corte');
  assert.ok(PAGINA.includes('<small>(<span data-r="asig-mes">{asignacion}</span> al mes)</small>'));
  assert.ok(PAGINA.includes('define:vars={{ minimas, periodo }}>window.CODDVISOR_MINIMAS = minimas; window.CODDVISOR_PERIODO = periodo;'));
  // La fecha de corte no está escrita a mano en ninguna parte de la página, tampoco en su guía.
  assert.ok(PAGINA.includes('Sueldo mensual al {corte}'));
  assert.equal(diaYMes(P.corte), '30 de noviembre');
  assert.ok(!/30 de (junio|noviembre)/.test(PAGINA), 'una fecha de corte de gratificación escrita a mano');
  assert.ok(!/20\d\d-\d\d-\d\d/.test(readFileSync(new URL('../public/herramientas/gratificacion.js', import.meta.url), 'utf8')), 'el programa no escribe fechas');
});

test('con EPS, la bonificación es 6.75 %', () => {
  assert.deepEqual(grati({ base: 1500, eps: true }), [1500, 101.25, 1601.25]);
  assert.deepEqual(grati({ base: 1500, eps: true, regimen: 'pequena' }), [750, 50.63, 800.63]);
});

test('cada falta sin justificar descuenta un treintavo de su mes', () => {
  // La guía (Si no cuadra, 4): «Las faltas injustificadas descuentan un treintavo de ese mes por cada
  // día» (D.S. 005-2002-TR, art. 3.4). Un mes de gratificación son S/ 250 (S/ 1,500 ÷ 6): 3 faltas
  // son S/ 25.
  assert.deepEqual(grati({ base: 1500, faltas: 3 }), [1475, 132.75, 1607.75]);
  assert.deepEqual(grati({ base: 1500, faltas: 3, regimen: 'pequena' }), [737.5, 66.38, 803.88]);
  // Más faltas que días del semestre no dejan una gratificación negativa.
  assert.deepEqual(grati({ base: 1500, faltas: 200 }), [0, 0, 0]);
  assert.ok(GUIA.includes('Las faltas injustificadas descuentan un treintavo de ese mes por cada día'));
});

test('cada término se redondea por separado y la suma que ve la persona cuadra', () => {
  for (let base = 100000; base <= 300000; base += 7) {
    for (const regimen of ['general', 'pequena']) {
      for (let meses = 1; meses <= 6; meses++) {
        const x = L.gratificacion({ regimen, base, meses });
        if (x.total !== x.grati + x.bonif) assert.fail(`${base} ${regimen} ${meses}: no suma`);
        const sexto = regimen === 'pequena' ? base / 12 : base / 6;
        if (Math.abs(x.grati - sexto * meses) > 0.5) assert.fail(`${base} ${regimen} ${meses}: ${x.grati}`);
        if (Math.abs(x.bonif - x.grati * 0.09) > 0.5) assert.fail(`${base} ${regimen} ${meses}: bonificación ${x.bonif}`);
      }
    }
  }
});

test('quien ya trabajaba antes de la inscripción en el REMYPE conserva el régimen general', () => {
  assert.equal(L.regimenEfectivo('pequena', true), 'general');
  assert.equal(L.regimenEfectivo('micro', true), 'general');
  assert.equal(L.regimenEfectivo('pequena', false), 'pequena');
  assert.equal(L.regimenEfectivo('general', true), 'general');
});

// ---------- La pantalla, en una página falsa ----------

// La página falsa abre el 28 de noviembre de 2026: la gratificación de diciembre de 2026, con su mínima.
const pagina = (opciones = {}) => paginaFalsa({
  archivos: ['montos.js', 'laboral.js', 'gratificacion.js'], formulario: 'grati', ventana: { CODDVISOR_MINIMAS: minimas, CODDVISOR_PERIODO: periodos.gratificacion }, hoy: '2026-11-28T10:00:00',
  campos: { sueldo: '1500.00', personas: '1', asignacion: false, extras3: false, eps: false, antes: false },
  elegidos: { regimen: 'general', meses: '6' }, ocultos: ['[data-tres]', '[data-antes]'], ...opciones,
});

test('al abrir, la página pinta lo mismo que trae escrito', () => {
  const p = pagina();
  for (const clave of ['total', 'frase', 'base', 'grati', 'bonif-tasa', 'bonif', 'por-persona', 'base-det']) {
    const escrito = PAGINA.match(new RegExp(`data-r="${clave}"[^>]*>([^<]*)<`));
    assert.equal(p.r(clave), escrito[1], clave);
  }
  assert.equal(p.de('[data-barra-n]').textContent, 'S/ 1,635.00');
});

test('la etiqueta de la asignación dice la misma cifra que la cuenta, desde que se abre', () => {
  // La página la trae escrita (la arma al publicarse, con minimaVigente) y el programa la reescribe con la
  // asignación que entra en la cuenta: las dos con la fecha de corte. Al abrir no cambia.
  const P = periodos.gratificacion;
  const p = pagina();
  assert.equal(p.r('asig-mes'), solesCortos(asignacionFamiliar(minimaVigente(P.corte).rmv)));
  assert.equal(p.r('asig-mes'), 'S/ 123');
  p.escribir({ asignacion: true });
  assert.equal(p.r('base-det'), 'Sueldo S/ 1,500.00 + asignación S/ 123.00.');
});

test('la pantalla: el ejemplo de la tienda con 3 integrantes', () => {
  const p = pagina();
  p.escribir({ personas: '3' });
  // La guía: «prepare el monto del régimen general: S/ 4,905 por las 3 personas».
  assert.equal(p.r('total'), 'S/ 4,905.00');
  assert.equal(p.r('frase'), 'Por 3 personas, S/ 1,635.00 a cada una. Sin descontar AFP, ONP ni EsSalud.');
  p.elegir({ regimen: 'nose' });
  assert.equal(p.r('total'), 'S/ 4,905.00', 'sin saber el régimen, el más alto');
  assert.equal(p.r('t-general'), 'S/ 4,905.00');
  assert.equal(p.r('t-pequena'), 'S/ 2,452.50');
  assert.equal(p.r('t-micro'), 'S/ 0.00');
  assert.equal(p.r('t-micro-det'), 'No corresponde');
  assert.equal(p.de('[data-tres]').hidden, false);
  assert.ok(GUIA.includes('S/ 4,905 por las 3 personas'));
});

test('la pantalla arma la base con la asignación y las horas extra regulares', () => {
  const p = pagina();
  p.escribir({ asignacion: true, extras: '480', extras3: true });
  assert.equal(p.r('base'), 'S/ 1,703.00');
  assert.equal(p.r('base-det'), 'Sueldo S/ 1,500.00 + asignación S/ 123.00 + horas extra S/ 80.00.');
  assert.equal(p.r('total'), 'S/ 1,856.27');
  p.escribir({ extras3: false });
  assert.equal(p.r('base-det'), 'Sueldo S/ 1,500.00 + asignación S/ 123.00. Las horas extra no entran: se pagaron en menos de 3 meses.');
});

test('la pantalla: un sueldo con coma decimal se lee como lo escribe la persona', () => {
  // Antes, «1500,50» daba «Sueldo S/ 150,050.00» y una gratificación de S/ 163,554.50.
  const p = pagina();
  p.escribir({ sueldo: '1500,50' });
  assert.equal(p.r('base'), 'S/ 1,500.50');
  assert.equal(p.r('total'), 'S/ 1,635.55');
  // Con «S/.» delante, igual. Antes daba «Sueldo S/ 0.10».
  p.escribir({ sueldo: 'S/. 1,500.50' });
  assert.equal(p.r('base'), 'S/ 1,500.50');
});

test('la pantalla: pequeña empresa, y quien ya trabajaba antes de la inscripción', () => {
  const p = pagina();
  p.elegir({ regimen: 'pequena' });
  assert.equal(p.r('total'), 'S/ 817.50');
  assert.equal(p.de('[data-antes]').hidden, false, 'pregunta si ya trabajaba antes');
  p.escribir({ antes: true });
  assert.equal(p.r('total'), 'S/ 1,635.00');
  assert.match(p.r('frase'), /^Con el régimen general, porque ya trabajaba antes de la inscripción\./);
  p.escribir({ antes: false });
  p.elegir({ regimen: 'micro' });
  assert.equal(p.r('total'), 'S/ 0.00');
  assert.equal(p.r('frase'), 'La microempresa inscrita en el REMYPE no paga gratificación. Si no está inscrita, paga como el régimen general.');
  assert.equal(p.de('[data-uno]').hidden, true, 'como en la CTS: debajo no queda una cuenta en ceros');
  assert.equal(p.de('[data-barra-n]').textContent, 'S/ 0.00');
});

test('borrar el sueldo mientras el número grande cuenta deja S/ 0.00, no la cifra de antes', () => {
  // La misma falla que la #125 arregló en el IGV: la cuenta que iba seguía y pisaba el «S/ 0.00».
  const p = pagina({ animar: true });
  p.escribir({ sueldo: '1800' });
  p.avanzar(100);
  p.escribir({ sueldo: '' });
  p.avanzar(1000);
  assert.equal(p.r('total'), 'S/ 0.00');
  assert.equal(p.r('frase'), 'Escriba el sueldo para ver cuánto pagar.');
});

test('sin sueldo, la cuenta de abajo no se queda con la de antes', () => {
  const p = pagina();
  p.escribir({ sueldo: '' });
  assert.equal(p.de('[data-uno]').hidden, true);
  assert.equal(p.de('[data-barra-n]').textContent, 'S/ 0.00', 'tampoco la barra del celular'); 
  p.escribir({ sueldo: '1500' });
  assert.equal(p.de('[data-uno]').hidden, false);
  p.elegir({ regimen: 'nose' });
  p.escribir({ sueldo: '' });
  assert.equal(p.de('[data-tres]').hidden, true);
});

// Era un pendiente de la solicitud #135: la página pedía la asignación con la mínima del día en que se
// abría (L.asignacion() sin fecha). Con una sola fila en src/datos/laboral.ts no cambiaba nada; con la fila
// del decreto de 2027, la gratificación de diciembre habría salido con una mínima que todavía no regía.
test('la asignación familiar sale de la mínima del 30 de noviembre, aunque después rija otra', () => {
  // D.S. 005-2002-TR, art. 3.2: la remuneración vigente al 30 de noviembre.
  const p = pagina({ hoy: '2027-04-15T10:00:00', ventana: { CODDVISOR_MINIMAS: [...minimas, { desde: '2027-03-01', rmv: 130000, norma: 'prueba' }], CODDVISOR_PERIODO: periodos.gratificacion } });
  p.escribir({ asignacion: true });
  assert.equal(p.r('asig-mes'), 'S/ 123');
  assert.equal(p.r('base'), 'S/ 1,623.00');
  assert.equal(p.r('base-det'), 'Sueldo S/ 1,500.00 + asignación S/ 123.00.');
  assert.equal(p.r('total'), 'S/ 1,769.07');
});

test('el corte es el 30 de noviembre: una mínima que rige desde ese día entra, una del 1 de diciembre no', () => {
  // La gratificación se paga en diciembre, pero con la remuneración del 30 de noviembre (art. 3.2).
  const conMinima = (desde) => {
    const p = pagina({ hoy: '2026-12-10T10:00:00', ventana: { CODDVISOR_MINIMAS: [...minimas, { desde, rmv: 130000, norma: 'prueba' }], CODDVISOR_PERIODO: periodos.gratificacion } });
    p.escribir({ asignacion: true });
    return [p.r('asig-mes'), p.r('base')];
  };
  assert.deepEqual(conMinima('2026-12-01'), ['S/ 123', 'S/ 1,623.00']);
  assert.deepEqual(conMinima('2026-11-30'), ['S/ 130', 'S/ 1,630.00']);
});

test('el texto que se copia nombra la gratificación del período', async () => {
  const p = pagina();
  assert.equal(await p.copiar(), 'Gratificación de diciembre de 2026: S/ 1,635.00. Sin descontar AFP, ONP ni EsSalud. (coddvisor.com/herramientas/gratificacion/)');
});

test('si no cargó la cuenta (laboral.js), la página lo dice en vez de quedarse con cifras de ejemplo', () => {
  // Como el cierre de caja: la pantalla sola no puede responder, y dice qué hacer.
  const p = pagina({ archivos: ['gratificacion.js'] });
  assert.equal(p.r('total'), '—');
  // Lo mismo si la página no dejó en window la mínima o su período.
  assert.equal(pagina({ ventana: { CODDVISOR_PERIODO: periodos.gratificacion } }).r('total'), '—');
  assert.equal(pagina({ ventana: { CODDVISOR_MINIMAS: minimas } }).r('total'), '—');
  assert.equal(p.r('frase'), 'No cargó la cuenta. Revise su conexión a internet y vuelva a cargar la página.');
  assert.equal(p.de('[data-uno]').hidden, true);
});

test('lo que el programa busca existe en la página: campos, ids, clases y [data-…]', () => {
  const p = pagina();
  p.elegir({ regimen: 'nose' });
  assert.deepEqual(faltanEnLaPagina(p.pedidos, 'gratificacion.astro'), []);
});
