// Las piezas que comparten las calculadoras laborales (public/herramientas/laboral.js): los números
// (los de montos.js, que laboral.js ofrece con su nombre), las fechas, la remuneración mínima por fecha
// y el tiempo en palabras. Las cuentas de cada beneficio tienen su archivo: gratificacion, cts,
// vacaciones y costo-real.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { minimas, periodos, minimaVigente, asignacionFamiliar, solesCortos } from '../src/datos/laboral.ts';
import { cargar } from './pagina-falsa.mjs';

const L = cargar(['montos.js', 'laboral.js'], { CODDVISOR_MINIMAS: minimas }).CoddvisorLaboral;

test('cada período tiene su fecha de corte dentro de su semestre, y una mínima ese día', () => {
  // src/datos/laboral.ts (periodos): la página arma la etiqueta de la asignación al publicarse
  // (minimaVigente) y el navegador hace la cuenta (L.asignacion), las dos con la fecha de corte. Antes de la
  // primera fila de la tabla no hay mínima: la cuenta no inventa una, y la etiqueta diría la de la primera fila.
  const todos = Object.entries(periodos).flatMap(([nombre, p]) => (p.grati ? [[nombre, p], [nombre + '.grati', p.grati]] : [[nombre, p]]));
  assert.ok(todos.length >= 3, 'la gratificación, la CTS y la gratificación de la CTS');
  for (const [nombre, p] of todos) {
    for (const f of ['desde', 'hasta', 'corte']) assert.match(p[f], /^\d{4}-\d{2}-\d{2}$/, `${nombre}.${f}`);
    assert.ok(p.desde <= p.corte && p.corte <= p.hasta, `${nombre}: el corte ${p.corte} cae entre ${p.desde} y ${p.hasta}`);
    assert.ok(Number.isFinite(L.rmv(p.corte)), `${nombre}: hay una mínima el ${p.corte}`);
    assert.equal(asignacionFamiliar(minimaVigente(p.corte).rmv), L.asignacion(p.corte), `${nombre}: la etiqueta y la cuenta`);
    assert.ok(typeof p.nombre === 'string' && p.nombre.length > 0, `${nombre}: el nombre del período, para lo que se copia`);
  }
});

test('la fecha de corte de cada período es la que pide su norma', () => {
  // Gratificación: la remuneración vigente al 30 de junio para la de julio y al 30 de noviembre para la de
  // diciembre (D.S. 005-2002-TR, art. 3.2). CTS: la de abril para el depósito de mayo y la de octubre para el
  // de noviembre, el último mes de su semestre (TUO de la Ley de CTS, art. 21). Se revisa la regla, no la
  // fecha de hoy: vale también para el período que venga.
  const anio = (f) => f.slice(0, 4);
  const corteDeGrati = (p) => (p.hasta.endsWith('-06-30') ? anio(p.hasta) + '-06-30' : p.hasta.endsWith('-12-31') ? anio(p.hasta) + '-11-30' : 'sin regla');
  for (const [nombre, p] of [['gratificacion', periodos.gratificacion], ['cts.grati', periodos.cts.grati]]) {
    assert.equal(p.corte, corteDeGrati(p), `${nombre}: un semestre de ${p.desde} a ${p.hasta}`);
  }
  const C = periodos.cts;
  assert.ok(C.hasta.endsWith('-04-30') || C.hasta.endsWith('-10-31'), 'el semestre de la CTS termina en abril u octubre');
  assert.equal(C.corte, C.hasta);
  // Quien se va cobra con la mínima de su cese, que cae dentro del semestre: desde su primer día hay una.
  assert.ok(Number.isFinite(L.rmv(C.desde)), `hay una mínima el ${C.desde}`);
  // El depósito, el día 15 del mes siguiente (art. 22).
  const siguiente = L.masMeses(L.fecha(C.hasta), 1);
  assert.equal(C.deposito, L.iso(new Date(siguiente.getFullYear(), siguiente.getMonth(), 15)));
});

test('la tabla de mínimas va en orden de fecha, sin dos filas el mismo día', () => {
  // La mínima de una fecha es la de la última fila que ya rige: con una fila fuera de orden, la página y la
  // cuenta tomarían otra.
  for (let i = 1; i < minimas.length; i++) assert.ok(minimas[i - 1].desde < minimas[i].desde, `${minimas[i - 1].desde} antes de ${minimas[i].desde}`);
});

test('sin fecha no hay mínima: nadie la pide con la de hoy por descuido', () => {
  // 03-nada-fijo-en-el-codigo.md: toda consulta lleva la fecha del hecho. El costo real dice la suya, hoy.
  assert.ok(Number.isNaN(L.rmv()));
  assert.ok(Number.isNaN(L.rmv('')));
  assert.ok(Number.isNaN(L.asignacion()));
  // La cifra corta de la etiqueta, igual en la página y en el programa.
  for (const c of [12300, 13000, 12350, 123000]) assert.equal(L.solesCortos(c), solesCortos(c));
});

test('lo escrito se lee como lo escribe una persona', () => {
  assert.equal(L.centimos('1500.00'), 150000);
  assert.equal(L.centimos('1,500.50'), 150050, 'coma de miles');
  // EX-13: un importe se acepta como «12,50», «12.5» o «S/ 12.50». Antes, «1500,50» se leía como
  // S/ 150,050: cien veces más, en un sueldo.
  assert.equal(L.centimos('1500,50'), 150050, 'coma decimal');
  assert.equal(L.centimos('12,50'), 1250);
  assert.equal(L.centimos('150,00'), 15000);
  assert.equal(L.centimos('1,500'), 150000, 'tres cifras después de la coma: es de miles');
  assert.equal(L.centimos('15,000.00'), 1500000);
  assert.equal(L.centimos('S/ 1,500.50'), 150050, 'con el símbolo');
  assert.equal(L.centimos('s/1230'), 123000);
  // «S/.», con punto, es como muchos escriben los soles. Antes de este arreglo, «S/. 1,500.50» se leía
  // como S/ 0.10: el punto del símbolo pasaba como punto decimal.
  assert.equal(L.centimos('S/. 1,500.50'), 150050, 'con el símbolo de antes, «S/.»');
  assert.equal(L.centimos('S/.1500.50'), 150050);
  assert.equal(L.centimos('s/. 12,50'), 1250);
  // El punto del «S/.» va pegado a la barra: el de «S/ .50» es el punto decimal, cincuenta céntimos.
  assert.equal(L.centimos('S/ .50'), 50);
  assert.equal(L.centimos('S /. 1500'), 150000);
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
  const conOtra = cargar(['montos.js', 'laboral.js'], { CODDVISOR_MINIMAS: [...minimas, { desde: '2027-03-01', rmv: 130000, norma: 'prueba' }] }).CoddvisorLaboral;
  assert.equal(conOtra.rmv('2027-02-28'), 123000);
  assert.equal(conOtra.rmv('2027-03-01'), 130000);
  assert.equal(conOtra.asignacion('2027-03-01'), 13000);
  // Sin datos, o antes de la primera fila, no inventa una mínima: antes devolvía S/ 1,230 escrito a mano.
  assert.ok(Number.isNaN(cargar(['montos.js', 'laboral.js'], {}).CoddvisorLaboral.rmv('2026-11-30')));
  assert.ok(Number.isNaN(L.rmv('2026-09-30')), 'en septiembre de 2026 regía otra, que no está en la tabla');
});

test('las fechas dan lo mismo en cualquier zona horaria, y en palabras no dependen del idioma del aparato', () => {
  // El aparato de la persona puede estar en otra zona (un celular comprado afuera, o en UTC): la fecha
  // se lee y se escribe en el calendario local, sin horas, y da el mismo día.
  const antes = process.env.TZ;
  const desfases = new Set();
  try {
    for (const zona of ['America/Lima', 'UTC', 'Asia/Tokyo', 'Pacific/Kiritimati', 'America/Los_Angeles', 'Europe/Madrid']) {
      process.env.TZ = zona;
      const d = L.fecha('2027-05-15');
      desfases.add(d.getTimezoneOffset());
      assert.deepEqual([d.getFullYear(), d.getMonth(), d.getDate()], [2027, 4, 15], zona);
      assert.equal(L.iso(d), '2027-05-15', zona);
      assert.equal(L.larga(d), 'sábado 15 de mayo de 2027', zona);
      assert.equal(L.corta(d), '15 de mayo de 2027', zona);
      assert.equal(L.iso(L.habil(L.fecha('2027-05-16'))), '2027-05-17', `${zona}: un domingo pasa al lunes`);
      assert.deepEqual({ ...L.tiempo(L.fecha('2026-11-01'), L.fecha('2027-04-30')) }, { meses: 6, dias: 0 }, zona);
      assert.equal(L.cumpleMes('2027-04-01', '2027-04-30'), true, zona);
    }
  } finally {
    if (antes === undefined) delete process.env.TZ; else process.env.TZ = antes;
  }
  assert.ok(desfases.size >= 5, 'las zonas de verdad cambiaron');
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
