// La CTS del depósito de mayo de 2027: la cuenta (public/herramientas/laboral.js) y su pantalla
// (cts.js). Es plata que se le debe a una persona: cada cifra esperada sale de la norma que cita la
// página, verificada el 21-nov-2026 (src/datos/herramientas.ts), y casi todas son los ejemplos de su
// guía. TUO de la Ley de CTS, D.S. 001-97-TR:
// - un dozavo de la base por cada mes completo del semestre y un treintavo por cada día (art. 21);
// - un sexto de la gratificación del semestre entra en la base (art. 18);
// - cada falta sin justificar resta un treintavo, un día (art. 8);
// - solo con 4 horas diarias o más en promedio (art. 4);
// - se deposita en los primeros 15 días de mayo y, si el último es inhábil, el primer día hábil
//   siguiente (art. 22);
// - quien se va antes del depósito la cobra directo, dentro de las 48 horas (art. 3).
// La pequeña empresa deposita la mitad y la microempresa no deposita: TUO de la Ley MYPE, art. 50.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { minimas, periodos, minimaVigente, asignacionFamiliar, solesCortos } from '../src/datos/laboral.ts';
import { mesDe } from '../src/datos/herramientas.ts';
import { cargar, paginaFalsa, faltanEnLaPagina } from './pagina-falsa.mjs';

const L = cargar(['montos.js', 'laboral.js'], { CODDVISOR_MINIMAS: minimas }).CoddvisorLaboral;
const PAGINA = readFileSync(new URL('../src/pages/herramientas/cts.astro', import.meta.url), 'utf8');
const GUIA = PAGINA.replace(/<[^>]+>/g, '');
const S = (soles) => Math.round(soles * 100);
const SEMESTRE = { desde: '2026-11-01', hasta: '2027-04-30' };
// La CTS en soles: [base, por los meses, por los días, total].
const cts = (o) => {
  const x = L.cts({ regimen: 'general', meses: 6, dias: 0, ...o, mensual: S(o.mensual), grati: S(o.grati) });
  return x && [x.base / 100, x.porMeses / 100, x.porDias / 100, x.total / 100];
};

test('un semestre completo: la mitad de la base, que es el sueldo más un sexto de la gratificación', () => {
  // La guía: «base S/ 1,500 + S/ 250 = S/ 1,750. CTS = S/ 1,750 ÷ 12 × 6 = S/ 875» y, en la pequeña
  // empresa, «base S/ 1,500 + S/ 125 = S/ 1,625. CTS = S/ 1,625 ÷ 24 × 6 = S/ 406.25».
  assert.deepEqual(cts({ mensual: 1500, grati: 1500 }), [1750, 875, 0, 875]);
  assert.deepEqual(cts({ mensual: 1500, grati: 750, regimen: 'pequena' }), [1625, 406.25, 0, 406.25]);
  assert.equal(L.cts({ regimen: 'micro', mensual: S(1500), grati: S(1500), meses: 6, dias: 0 }), null, 'la micro no deposita');
  assert.ok(GUIA.includes('base S/ 1,500 + S/ 250 = S/ 1,750. CTS = S/ 1,750 ÷ 12 × 6 = S/ 875'));
  assert.ok(GUIA.includes('base S/ 1,500 + S/ 125 = S/ 1,625. CTS = S/ 1,625 ÷ 24 × 6 = S/ 406.25'));
  assert.ok(GUIA.includes('Microempresa inscrita: S/ 0'));
});

test('la gratificación que entra en la base es la de su régimen, con sus meses de julio a diciembre', () => {
  assert.equal(L.gratiParaCts('general', S(1500), 6), S(1500));
  assert.equal(L.gratiParaCts('pequena', S(1500), 6), S(750));
  // Quien entró el 1 de noviembre tuvo 2 meses de gratificación: S/ 500, y un sexto son S/ 83.33.
  assert.equal(L.tiempoEnPeriodo({ desde: '2026-07-01', hasta: '2026-12-31', ingreso: '2026-11-01' }).meses, 2);
  assert.equal(L.gratiParaCts('general', S(1500), 2), S(500));
  assert.deepEqual(cts({ mensual: 1500, grati: 500 }), [1583.33, 791.67, 0, 791.67]);
});

test('con asignación familiar: el ejemplo de la guía', () => {
  // La guía: «Con S/ 1,500 de sueldo y S/ 123 de asignación familiar, la gratificación fue S/ 1,623, la
  // base queda en S/ 1,893.50 y la CTS en S/ 946.75». Cada asignación sale de su propio corte: la del mes,
  // de abril (art. 21), y la de la gratificación, del 30 de noviembre (D.S. 005-2002-TR, art. 3.2). Más
  // abajo, la misma frase se compara con lo que pinta la página.
  const P = periodos.cts;
  const asigMes = L.asignacion(P.corte), asigGrati = L.asignacion(P.grati.corte);
  assert.deepEqual([asigMes, asigGrati], [S(123), S(123)]);
  const grati = L.gratiParaCts('general', S(1500) + asigGrati, 6);
  assert.equal(grati, S(1623));
  assert.deepEqual(cts({ mensual: (S(1500) + asigMes) / 100, grati: grati / 100 }), [1893.5, 946.75, 0, 946.75]);
  assert.ok(GUIA.includes('Con S/ 1,500 de sueldo y S/ 123 de asignación familiar, la gratificación fue S/ 1,623, la base queda en S/ 1,893.50 y la CTS en S/ 946.75'));
});

test('se va entre depósitos: los meses completos y los días sueltos', () => {
  // La guía: «Si gana S/ 1,500 y se va el 20 de marzo, le tocan 4 meses y 20 días: S/ 583.33 + S/ 97.22
  // = S/ 680.55».
  const t = L.tiempoEnPeriodo({ ...SEMESTRE, cese: '2027-03-20' });
  assert.deepEqual({ ...t }, { meses: 4, dias: 20 });
  assert.deepEqual(cts({ mensual: 1500, grati: 1500, ...t }), [1750, 583.33, 97.22, 680.55]);
  assert.ok(GUIA.includes('le tocan 4 meses y 20 días: S/ 583.33 + S/ 97.22 = S/ 680.55'));
});

test('el tiempo del semestre: meses calendario completos y días sueltos, menos las faltas', () => {
  const tiempo = (o) => ({ ...L.tiempoEnPeriodo({ ...SEMESTRE, ...o }) });
  assert.deepEqual(tiempo({}), { meses: 6, dias: 0 });
  // Entró el 10 de enero: 22 días de enero y febrero, marzo y abril completos.
  assert.deepEqual(tiempo({ ingreso: '2027-01-10' }), { meses: 3, dias: 22 });
  // Cada falta resta un día; si faltan días, se toma un mes.
  assert.deepEqual(tiempo({ ingreso: '2027-01-10', faltas: 2 }), { meses: 3, dias: 20 });
  assert.deepEqual(tiempo({ ingreso: '2027-01-27', faltas: 10 }), { meses: 2, dias: 25 });
  assert.deepEqual(tiempo({ faltas: 400 }), { meses: 0, dias: 0 });
  // Un ingreso antes del semestre o un cese después no lo alargan.
  assert.deepEqual(tiempo({ ingreso: '2026-05-01', cese: '2027-06-30' }), { meses: 6, dias: 0 });
  // Los 30 días sueltos de un mes partido valen un mes: un treintavo por día es un dozavo por 30 días.
  assert.deepEqual(tiempo({ ingreso: '2027-03-02' }), { meses: 2, dias: 0 });
});

test('cada término se redondea por separado y la suma cuadra', () => {
  for (let base = 100000; base <= 300000; base += 13) {
    for (const regimen of ['general', 'pequena']) {
      for (const [meses, dias] of [[6, 0], [4, 20], [0, 21], [5, 29]]) {
        const x = L.cts({ regimen, mensual: base, grati: base, meses, dias });
        if (x.total !== x.porMeses + x.porDias) assert.fail(`${base} ${regimen}: no suma`);
        const dozavo = x.base / (regimen === 'pequena' ? 24 : 12);
        if (Math.abs(x.porMeses - dozavo * meses) > 0.5 || Math.abs(x.porDias - dozavo / 30 * dias) > 0.5) assert.fail(`${base} ${regimen} ${meses} ${dias}`);
      }
    }
  }
});

test('el depósito de mayo vence el lunes 17: el 15 cae sábado', () => {
  const limite = L.habil(L.fecha('2027-05-15'));
  assert.equal(L.iso(limite), '2027-05-17');
  assert.equal(L.larga(limite), 'lunes 17 de mayo de 2027');
  assert.equal(L.iso(L.habil(L.fecha('2026-11-16'))), '2026-11-16', 'un lunes se queda donde está');
  assert.ok(GUIA.includes('Depósito de mayo: hasta el lunes 17 de mayo de 2027. El 15 cae sábado'));
});

test('el período de la página: noviembre a abril, el depósito de mayo y la gratificación de diciembre', () => {
  // src/datos/laboral.ts (periodos.cts) es el único lugar de estas fechas: la página las usa en sus campos
  // de fecha y en su etiqueta, y se las pasa al programa (window.CODDVISOR_PERIODO), que no escribe ninguna.
  const P = periodos.cts;
  assert.deepEqual({ desde: P.desde, hasta: P.hasta }, SEMESTRE);
  assert.equal(P.corte, '2027-04-30', 'la remuneración de abril (art. 21), el último mes del semestre');
  assert.equal(P.deposito, '2027-05-15', 'los primeros 15 días de mayo (art. 22)');
  // La gratificación de diciembre, la última que se pagó, con la remuneración del 30 de noviembre
  // (D.S. 005-2002-TR, art. 3.2).
  assert.deepEqual({ ...P.grati }, { desde: '2026-07-01', hasta: '2026-12-31', corte: '2026-11-30', nombre: 'diciembre de 2026' });
  assert.ok(PAGINA.includes('asignacionFamiliar(minimaVigente(periodo.corte).rmv)'), 'la etiqueta, con la fecha de corte');
  assert.ok(PAGINA.includes('<small>(<span data-r="asig-mes">{asignacion}</span> al mes)</small>'));
  // El mes de corte no está escrito a mano: «Sueldo mensual de {mesCorte}», también en su guía.
  assert.ok(PAGINA.includes('const mesCorte = mesDe(periodo.corte);'));
  assert.ok(PAGINA.includes('data-r="sueldo-et">Sueldo mensual de {mesCorte}</label>'));
  assert.ok(!/sueldo (mensual )?de (abril|octubre)/i.test(PAGINA), 'un mes de corte escrito a mano');
  // Las fechas de ejemplo de sus campos caen dentro del semestre: al cambiar de período, también se cambian.
  for (const campo of ['ingreso', 'cese']) {
    const valor = PAGINA.match(new RegExp(`name="${campo}" type="date" min=\\{periodo\\.desde\\} max=\\{periodo\\.hasta\\} value="([\\d-]+)"`));
    assert.ok(valor && P.desde <= valor[1] && valor[1] <= P.hasta, `la fecha de ejemplo de «${campo}» cae en el semestre`);
  }
  assert.ok(PAGINA.includes('min={periodo.desde} max={periodo.hasta}'), 'los campos de fecha aceptan solo días del semestre');
  assert.ok(PAGINA.includes('define:vars={{ minimas, periodo }}>window.CODDVISOR_MINIMAS = minimas; window.CODDVISOR_PERIODO = periodo;'));
  assert.ok(!/20\d\d-\d\d-\d\d/.test(readFileSync(new URL('../public/herramientas/cts.js', import.meta.url), 'utf8')), 'el programa no escribe fechas');
});

test('quien no cumple un mes al cerrar el semestre no recibe depósito: va con el siguiente', () => {
  // D.S. 004-97-TR, art. 9: si al 30 de abril no cumple un mes completo de servicios desde su ingreso,
  // «su importe se calculará y depositará conjuntamente con la que corresponda al siguiente período».
  // La guía lo dice así: «No se pierde. Ese tiempo se deposita junto con el período siguiente, en noviembre».
  // El mes se cuenta desde el día de ingreso, que también se trabaja: es un criterio de Coddvisor, el de
  // la práctica laboral. El Código Civil (art. 183) no cuenta el día inicial de un plazo; de él se toma
  // solo que, si el día no existe en el mes siguiente, vale el último del mes.
  assert.equal(L.cumpleMes('2027-04-01', '2027-04-30'), true, 'abril completo');
  assert.equal(L.cumpleMes('2027-04-02', '2027-04-30'), false);
  assert.equal(L.cumpleMes('2027-04-10', '2027-04-30'), false);
  assert.equal(L.cumpleMes('2027-03-31', '2027-04-30'), true, 'del 31 de marzo, el mes se cumple el 30 de abril');
  assert.equal(L.cumpleMes('2027-03-16', '2027-04-14'), false);
  assert.equal(L.cumpleMes('2027-03-16', '2027-04-15'), true);
  // En el semestre de mayo a octubre, octubre tiene 31 días.
  assert.equal(L.cumpleMes('2027-10-01', '2027-10-31'), true);
  assert.equal(L.cumpleMes('2027-10-02', '2027-10-31'), false);
  assert.ok(GUIA.includes('No se pierde. Ese tiempo se deposita junto con el período siguiente, en noviembre.'));
});

// ---------- La pantalla, en una página falsa ----------

// La página falsa abre el 28 de noviembre de 2026, dentro del semestre de noviembre a abril.
const pagina = (opciones = {}) => paginaFalsa({
  archivos: ['montos.js', 'laboral.js', 'cts.js'], formulario: 'cts', ventana: { CODDVISOR_MINIMAS: minimas, CODDVISOR_PERIODO: periodos.cts }, hoy: '2026-11-28T10:00:00',
  campos: { sueldo: '1500.00', ingreso: '2027-01-10', cese: '2027-03-20', horas4: true, asignacion: false, extras3: false, antes: false },
  elegidos: { regimen: 'general', modo: 'completo' },
  ocultos: ['[data-tres]', '[data-antes]', '[data-f="ingreso"]', '[data-f="cese"]'], ...opciones,
});

test('al abrir, la página pinta lo mismo que trae escrito', () => {
  const p = pagina();
  for (const clave of ['cts', 'frase', 'base', 'tiempo', 'por-meses', 'por-dias', 'base-det']) {
    const escrito = PAGINA.match(new RegExp(`data-r="${clave}"[^>]*>([^<]*)<`));
    assert.equal(p.r(clave), escrito[1], clave);
  }
  assert.equal(p.de('[data-limite]').textContent, 'lunes 17 de mayo de 2027');
  assert.equal(p.de('[data-barra-n]').textContent, 'S/ 875.00');
});

test('la pantalla: los tres regímenes, y la gratificación que se calcula sola', () => {
  const p = pagina();
  assert.equal(p.r('grati-ayuda'), 'Calculada con su sueldo de abril y 6 meses de julio a diciembre. Cámbiela si fue otra.');
  assert.equal(p.de('campo grati').placeholder, '1500.00');
  p.elegir({ regimen: 'pequena' });
  assert.equal(p.r('cts'), 'S/ 406.25');
  assert.equal(p.de('campo grati').placeholder, '750.00');
  p.elegir({ regimen: 'micro' });
  assert.equal(p.r('cts'), 'S/ 0.00');
  assert.equal(p.r('frase'), 'La microempresa inscrita en el REMYPE no deposita CTS. Si no está inscrita, paga como el régimen general.');
  p.elegir({ regimen: 'nose' });
  assert.equal(p.r('cts'), 'S/ 875.00', 'sin saber el régimen, el más alto');
  assert.equal(p.r('t-pequena'), 'S/ 406.25');
  assert.equal(p.r('t-micro-det'), 'No corresponde');
});

test('la etiqueta de la asignación y el sueldo del mes dicen lo mismo que la cuenta, desde que se abre', () => {
  // La página los trae escritos (al publicarse, con la fecha de corte) y el programa los reescribe con lo
  // que entra en la cuenta. Al abrir no cambian.
  const P = periodos.cts;
  const p = pagina();
  assert.equal(p.r('asig-mes'), solesCortos(asignacionFamiliar(minimaVigente(P.corte).rmv)));
  assert.equal(p.r('asig-mes'), 'S/ 123');
  assert.equal(p.r('sueldo-et'), 'Sueldo mensual de ' + mesDe(P.corte));
  assert.equal(p.r('sueldo-et'), 'Sueldo mensual de abril');
});

test('la guía dice lo que pinta la página con asignación familiar', () => {
  // Si una mínima nueva cambia estas cifras, la guía se corrige con las que pinta la página.
  const p = pagina();
  p.escribir({ asignacion: true });
  // El ejemplo nombra una sola asignación, porque la de abril y la de noviembre son la misma. Si una mínima
  // nueva las separa, el ejemplo tiene que decir las dos: se reescribe, y esta prueba con él.
  assert.equal(p.r('asig-mes'), solesCortos(L.asignacion(periodos.cts.grati.corte)),
    'la asignación de abril ya no es la de noviembre: el ejemplo de la guía tiene que nombrar las dos');
  const grati = solesCortos(S(Number(p.de('campo grati').placeholder)));
  const frase = `Con S/ 1,500 de sueldo y ${p.r('asig-mes')} de asignación familiar, la gratificación fue ${grati}, la base queda en ${p.r('base')} y la CTS en ${p.r('cts')}`;
  assert.ok(GUIA.includes(frase), frase);
});

test('la pantalla: la gratificación que escribe la persona manda sobre la calculada', () => {
  const p = pagina();
  p.escribir({ grati: '1623', sueldo: '1623' });
  assert.equal(p.r('grati-ayuda'), 'La que usted escribió.');
  assert.equal(p.r('cts'), 'S/ 946.75');
  assert.equal(p.r('base-det'), 'S/ 1,623.00 + S/ 270.50 (un sexto de la gratificación)');
});

test('el texto que se copia nombra el depósito del período', async () => {
  const p = pagina();
  assert.equal(await p.copiar(), 'CTS de mayo de 2027: S/ 875.00. Completo, sin descontar nada, en el banco que eligió la persona. (coddvisor.com/herramientas/cts/)');
});

test('la pantalla: se va el 20 de marzo', () => {
  const p = pagina();
  p.elegir({ modo: 'cese' });
  assert.equal(p.r('et'), 'Pague directo a la persona, dentro de 48 horas');
  assert.equal(p.r('cts'), 'S/ 680.55');
  assert.equal(p.r('tiempo'), '4 meses y 20 días');
  assert.equal(p.de('[data-r="cuenta"]').innerHTML, '1,750.00 ÷ 12 × 4 = <span class="ce">583.33</span><br>1,750.00 ÷ 360 × 20 = <span class="ce">97.22</span><br>Total: <span class="am">680.55</span>');
  assert.equal(p.de('[data-f="cese"]').hidden, false);
});

test('la pantalla: quien ya trabajaba antes de la inscripción conserva la CTS completa', () => {
  const p = pagina();
  p.elegir({ regimen: 'pequena' });
  assert.equal(p.r('cts'), 'S/ 406.25');
  assert.equal(p.de('[data-antes]').hidden, false);
  p.escribir({ antes: true });
  assert.equal(p.r('cts'), 'S/ 875.00');
  assert.match(p.r('frase'), /^Con el régimen general, porque ya trabajaba antes de la inscripción\./);
  p.elegir({ regimen: 'micro' });
  assert.equal(p.r('cts'), 'S/ 875.00', 'también en la micro');
});

test('la pantalla: con menos de 4 horas diarias no hay CTS', () => {
  const p = pagina();
  p.escribir({ horas4: false });
  assert.equal(p.r('cts'), 'S/ 0.00');
  assert.equal(p.r('frase'), 'Con menos de 4 horas diarias en promedio, no corresponde CTS.');
});

test('al tocar un botón, el número grande cuenta hasta su valor, y no salta', () => {
  // El navegador avisa dos veces al tocar un botón, «input» y «change»: la segunda no debe cortar la
  // cuenta que empezó la primera. La revisión independiente lo vio en la vista previa de la #135.
  const p = pagina({ animar: true });
  p.elegir({ regimen: 'pequena' });
  p.avanzar(100);
  assert.ok(!['S/ 875.00', 'S/ 406.25'].includes(p.r('cts')), `a medio camino, no ${p.r('cts')}`);
  p.avanzar(1000);
  assert.equal(p.r('cts'), 'S/ 406.25');
});

test('elegir «Micro» mientras el número grande cuenta deja S/ 0.00, no la cifra de antes', () => {
  // La misma falla que la #125 arregló en el IGV: la cuenta que iba hacia S/ 406.25 seguía y terminaba
  // escribiéndola junto a «no deposita CTS».
  const p = pagina({ animar: true });
  p.elegir({ regimen: 'pequena' });
  p.avanzar(100);
  p.elegir({ regimen: 'micro' });
  p.avanzar(1000);
  assert.equal(p.r('cts'), 'S/ 0.00');
  // Y lo mismo si marca que trabaja menos de 4 horas mientras cuenta.
  p.elegir({ regimen: 'general' });
  p.avanzar(100);
  p.escribir({ horas4: false });
  p.avanzar(1000);
  assert.equal(p.r('cts'), 'S/ 0.00');
});

test('cuando no corresponde CTS, la cuenta de abajo no se queda con la del régimen de antes', () => {
  // Antes, con «Micro» la página decía S/ 0.00 y «no deposita CTS», y debajo seguía «Total: 875.00».
  const p = pagina();
  p.elegir({ regimen: 'micro' });
  assert.equal(p.de('[data-uno]').hidden, true);
  assert.equal(p.de('[data-barra-n]').textContent, 'S/ 0.00', 'tampoco la barra del celular');
  p.elegir({ regimen: 'general' });
  assert.equal(p.de('[data-uno]').hidden, false);
  assert.equal(p.r('cts'), 'S/ 875.00');
  p.elegir({ regimen: 'nose' });
  p.escribir({ horas4: false });
  assert.equal(p.de('[data-uno]').hidden, true);
  assert.equal(p.de('[data-tres]').hidden, true, 'tampoco los tres regímenes de antes');
  p.escribir({ horas4: true, sueldo: '' });
  assert.equal(p.de('[data-tres]').hidden, true);
});

test('la pantalla: cuando no hay depósito, un solo porqué, el que manda', () => {
  // La microempresa inscrita nunca deposita CTS: aunque haya entrado en abril, no se le dice que deposite
  // en noviembre. La revisión independiente lo encontró en el arreglo del primer mes.
  const p = pagina();
  p.elegir({ modo: 'entro', regimen: 'micro' });
  p.escribir({ ingreso: '2027-04-10' });
  assert.equal(p.r('cts'), 'S/ 0.00');
  assert.equal(p.r('frase'), 'La microempresa inscrita en el REMYPE no deposita CTS. Si no está inscrita, paga como el régimen general.');
  // Si ya trabajaba antes de la inscripción, conserva el régimen general: entonces sí, va en noviembre.
  p.escribir({ antes: true });
  assert.match(p.r('frase'), /^Todavía no cumple un mes de trabajo/);
  // Con más faltas que días, no queda tiempo que depositar: no es un depósito «completo».
  p.escribir({ antes: false });
  p.elegir({ modo: 'completo', regimen: 'general' });
  p.escribir({ faltas: '200' });
  assert.equal(p.r('cts'), 'S/ 0.00');
  assert.equal(p.r('frase'), 'Con esas faltas no queda tiempo trabajado en el semestre: no hay CTS que depositar.');
  assert.equal(p.de('[data-uno]').hidden, true);
});

test('la pantalla: entró el 10 de abril, así que en mayo no deposita nada', () => {
  // Antes, la página pedía depositar S/ 87.50 hasta el 17 de mayo por esos 21 días.
  const p = pagina();
  p.elegir({ modo: 'entro' });
  p.escribir({ ingreso: '2027-04-10' });
  assert.equal(p.r('cts'), 'S/ 0.00');
  assert.equal(p.r('frase'), 'Todavía no cumple un mes de trabajo: este tiempo se deposita en noviembre de 2027, junto con el semestre que viene.');
  assert.equal(p.de('[data-uno]').hidden, true);
  // Si entró el 1 de abril, cumple abril completo: un dozavo de su sueldo, S/ 125.
  p.escribir({ ingreso: '2027-04-01' });
  assert.equal(p.r('cts'), 'S/ 125.00');
  assert.equal(p.r('tiempo'), '1 mes');
  // Sin saber el régimen, tampoco.
  p.escribir({ ingreso: '2027-04-10' });
  p.elegir({ regimen: 'nose' });
  assert.equal(p.r('cts'), 'S/ 0.00');
  assert.equal(p.de('[data-tres]').hidden, true);
});

// Era un pendiente de la solicitud #135: la página pedía la asignación con la mínima del día en que se
// abría. Esperaba una base de S/ 1,873.00, como si la gratificación no llevara la asignación; la guía y la
// norma dan S/ 1,893.50: la gratificación de diciembre también la lleva (D.S. 005-2002-TR, art. 3).
const conOtraMinima = (desde, hoy) => pagina({ hoy, ventana: { CODDVISOR_MINIMAS: [...minimas, { desde, rmv: 130000, norma: 'prueba' }], CODDVISOR_PERIODO: periodos.cts } });

test('la asignación familiar sale de la mínima del 30 de abril, aunque después rija otra', () => {
  // TUO de la Ley de CTS, art. 21: la remuneración computable de abril. Una mínima que rige desde mayo no entra.
  const p = conOtraMinima('2027-05-01', '2027-05-10T10:00:00');
  p.escribir({ asignacion: true });
  assert.equal(p.r('asig-mes'), 'S/ 123');
  // La guía: «Con S/ 1,500 de sueldo y S/ 123 de asignación familiar, la gratificación fue S/ 1,623, la base
  // queda en S/ 1,893.50 y la CTS en S/ 946.75».
  assert.equal(p.r('base'), 'S/ 1,893.50');
  assert.equal(p.r('base-det'), 'S/ 1,623.00 + S/ 270.50 (un sexto de la gratificación)');
  assert.equal(p.r('cts'), 'S/ 946.75');
  assert.equal(p.de('campo grati').placeholder, '1623.00');
});

test('si la mínima sube entre diciembre y abril, la base lleva la nueva y la gratificación, la de noviembre', () => {
  // La mínima de S/ 1,300 desde el 1 de marzo: la asignación de abril es S/ 130 (art. 21), pero la
  // gratificación de diciembre se pagó con la del 30 de noviembre, S/ 123 (D.S. 005-2002-TR, art. 3.2).
  // La que se propone es la que se pagó: S/ 1,623, no S/ 1,630.
  const p = conOtraMinima('2027-03-01', '2027-04-20T10:00:00');
  p.escribir({ asignacion: true });
  assert.equal(p.r('asig-mes'), 'S/ 130');
  assert.equal(p.de('campo grati').placeholder, '1623.00');
  // La ayuda dice con qué se calculó, para que no parezca un error que no sea S/ 1,630.
  assert.equal(p.r('grati-ayuda'), 'Calculada con su sueldo de abril, la asignación de noviembre (S/ 123) y 6 meses de julio a diciembre. Cámbiela si fue otra.');
  assert.equal(p.r('base-det'), 'S/ 1,630.00 + S/ 270.50 (un sexto de la gratificación)');
  assert.equal(p.r('base'), 'S/ 1,900.50');
  assert.equal(p.r('cts'), 'S/ 950.25');
  // En la pequeña empresa, la mitad de esa gratificación: S/ 811.50.
  p.elegir({ regimen: 'pequena' });
  assert.equal(p.de('campo grati').placeholder, '811.50');
});

test('una mínima que rige desde diciembre entra en la CTS de mayo, pero no en la gratificación de diciembre', () => {
  // Rige después del 30 de noviembre (el corte de la gratificación) y antes del 30 de abril (el de la CTS).
  const p = conOtraMinima('2026-12-01', '2027-04-20T10:00:00');
  p.escribir({ asignacion: true });
  assert.equal(p.r('asig-mes'), 'S/ 130');
  assert.equal(p.r('base-det'), 'S/ 1,630.00 + S/ 270.50 (un sexto de la gratificación)');
  assert.equal(p.de('campo grati').placeholder, '1623.00');
});

test('un modo que pide una fecha, sin la fecha, dice que falta', () => {
  // Mientras la persona escribe la fecha, o si la borra, el campo queda vacío: no se calcula el semestre
  // entero como si no la pidiera, ni se mezclan «Pague directo» y «su sueldo de abril».
  const p = pagina();
  p.elegir({ modo: 'cese' });
  p.escribir({ cese: '' });
  assert.equal(p.r('cts'), 'S/ 0.00');
  assert.equal(p.r('frase'), 'Escriba el último día de trabajo para ver cuánto pagarle.');
  assert.equal(p.r('sueldo-et'), 'Sueldo mensual al dejar el trabajo');
  assert.match(p.r('grati-ayuda'), /^Calculada con su último sueldo/);
  assert.equal(p.de('[data-uno]').hidden, true);
  p.elegir({ modo: 'entro' });
  p.escribir({ ingreso: '' });
  assert.equal(p.r('frase'), 'Escriba la fecha de ingreso para ver el depósito.');
  assert.equal(p.r('sueldo-et'), 'Sueldo mensual de abril');
  // Con la fecha, vuelve la cuenta.
  p.escribir({ ingreso: '2027-01-10' });
  assert.equal(p.r('tiempo'), '3 meses y 22 días');
});

test('quien entró después de diciembre no recibió esa gratificación, y la ayuda lo dice', () => {
  // Entró el 10 de enero: ningún mes completo de julio a diciembre, así que no hay sexto que sumar.
  const p = pagina();
  p.elegir({ modo: 'entro' });
  p.escribir({ asignacion: true, ingreso: '2027-01-10' });
  assert.equal(p.de('campo grati').placeholder, '0.00');
  assert.equal(p.r('grati-ayuda'), 'No le tocó la gratificación de diciembre de 2026: no completó un mes de julio a diciembre. Cámbiela si fue otra.');
  assert.equal(p.r('base-det'), 'S/ 1,623.00 + S/ 0.00 (un sexto de la gratificación)');
});

test('quien se va cobra con la remuneración del día de su cese, no con la de abril', () => {
  // TUO de la Ley de CTS, art. 3: «La remuneración computable será la vigente a la fecha del cese». Con una
  // mínima de S/ 1,300 desde el 1 de marzo, quien se va el 15 de febrero cobra con S/ 123 de asignación.
  const p = conOtraMinima('2027-03-01', '2027-02-16T10:00:00');
  p.escribir({ asignacion: true });
  assert.equal(p.r('asig-mes'), 'S/ 130', 'mientras cuenta el semestre entero, la de abril');
  p.elegir({ modo: 'cese' });
  p.escribir({ cese: '2027-02-15' });
  assert.equal(p.r('sueldo-et'), 'Sueldo mensual al dejar el trabajo');
  assert.equal(p.r('asig-mes'), 'S/ 123');
  assert.equal(p.r('base'), 'S/ 1,893.50');
  assert.equal(p.r('tiempo'), '3 meses y 15 días');
  assert.equal(p.r('cts'), 'S/ 552.28');
  assert.equal(p.r('grati-ayuda'), 'Calculada con su último sueldo, la asignación de noviembre (S/ 123) y 6 meses de julio a diciembre. Cámbiela si fue otra.');
  // Si se va el 20 de marzo, ya regía la de S/ 1,300.
  p.escribir({ cese: '2027-03-20' });
  assert.equal(p.r('asig-mes'), 'S/ 130');
  assert.equal(p.r('base'), 'S/ 1,900.50');
  // Un cese escrito a mano fuera del semestre se cuenta dentro de él: la etiqueta no queda en «S/ NaN».
  p.escribir({ cese: '2026-09-15' });
  assert.equal(p.r('asig-mes'), 'S/ 123');
  p.escribir({ cese: '2027-06-10' });
  assert.equal(p.r('asig-mes'), 'S/ 130');
  // Y al volver a contar el semestre entero, otra vez la de abril.
  p.elegir({ modo: 'completo' });
  assert.equal(p.r('sueldo-et'), 'Sueldo mensual de abril');
  assert.equal(p.r('asig-mes'), 'S/ 130');
});

test('si no cargó la cuenta (laboral.js), la página lo dice en vez de quedarse con cifras de ejemplo', () => {
  // Como el cierre de caja: la pantalla sola no puede responder, y dice qué hacer.
  const p = pagina({ archivos: ['cts.js'] });
  assert.equal(p.r('cts'), '—');
  // Lo mismo si la página no dejó en window la mínima o su período.
  assert.equal(pagina({ ventana: { CODDVISOR_PERIODO: periodos.cts } }).r('cts'), '—');
  assert.equal(pagina({ ventana: { CODDVISOR_MINIMAS: minimas } }).r('cts'), '—');
  assert.equal(p.r('frase'), 'No cargó la cuenta. Revise su conexión a internet y vuelva a cargar la página.');
  assert.equal(p.de('[data-uno]').hidden, true);
});

test('lo que el programa busca existe en la página: campos, ids, clases y [data-…]', () => {
  const p = pagina();
  p.elegir({ regimen: 'nose', modo: 'cese' });
  assert.deepEqual(faltanEnLaPagina(p.pedidos, 'cts.astro'), []);
});
