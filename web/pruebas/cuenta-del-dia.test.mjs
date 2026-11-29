// La cuenta del día de la herramienta de cierre de caja (public/herramientas/cuenta-del-dia.js).
//
// Es la cuenta que enseñan las guías «Cómo anotar las ventas de su bodega» y «¿Cuánto gana?», en el
// bloque entre las marcas cuenta-del-dia, y el cuadre de la forma 2 de «Cómo anotar las ventas».
// También se prueba lo que la hoja dice de cada resultado. Cada caso de abajo es uno de esa cuenta y de sus notas: el
// fiado y su pago, en efectivo y por Yape, el mismo día y en otro; los depósitos; el cambio por Yape;
// las devoluciones y el sencillo de la casa. Cada uno se prueba de las dos formas de la guía: sin
// anotar cada venta (la forma 1, la venta sale de la plata) y anotándola (la forma 2, la plata se
// compara con la hoja). Las dos tienen que dar la misma venta del día.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';

// Se carga el archivo tal cual lo recibe el navegador: después de montos.js, como en la página.
const espacio = {};
for (const archivo of ['montos.js', 'cuenta-del-dia.js']) {
  vm.runInNewContext(readFileSync(new URL(`../public/herramientas/${archivo}`, import.meta.url), 'utf8'), { window: espacio });
}
const C = espacio.CoddvisorCuentaDelDia;

// Soles → céntimos, para escribir los casos como los escribe la guía.
const S = (soles) => Math.round(soles * 100);
const VACIO = { abrio: null, ventas: null, entro: null, salio: null, hay: null, yape: null, plin: null, transf: null,
  devolvio: null, entroCel: null, ventasCel: null, tarjeta: null, fio: null };
// Un día: los montos en soles; lo que no se nombra queda vacío.
const dia = (montos) => C.cuenta(Object.fromEntries(Object.entries({ ...VACIO, ...montos })
  .map(([k, v]) => [k, v == null ? null : S(v)])));

// La línea de la guía: lo que hay − lo que había + salió + lo que llegó al celular y a la tarjeta
// + fió − entró y no es venta − lo que devolvió por Yape.
const lineaDeLaGuia = ({ hay, abrio, salio = 0, yape = 0, plin = 0, transf = 0, tarjeta = 0, fio = 0, entro = 0, entroCel = 0, devolvio = 0 }) =>
  S(hay) - S(abrio) + S(salio) + S(yape) + S(plin) + S(transf) + S(tarjeta) + S(fio) - S(entro) - S(entroCel) - S(devolvio);

// Las huellas de los textos de «Cómo anotar las ventas» con que se revisó la herramienta. Si uno
// cambia, la prueba de abajo falla: alguien tiene que mirar si la cuenta de la herramienta sigue
// siendo la misma.
// - La cuenta del día: el bloque entre las marcas cuenta-del-dia (la forma 1).
// - El cuadre: cómo se comparan el efectivo y el Yape en la forma 2, y la devolución con un menos.
const HUELLAS = { cuenta: 'f9e0d5a8623e801d', cuadre: '25e7462b07eee210' };
const huellaDe = (texto) => createHash('sha256').update(texto).digest('hex').slice(0, 16);
const AVISO = 'Revise que cuenta-del-dia.js, la hoja y la guía de la herramienta de cierre de caja digan lo mismo, ' +
  'y que los días de prueba de abajo sigan dando su venta.';

test('la herramienta hace la cuenta y el cuadre de la guía con que se revisó', () => {
  const guia = readFileSync(new URL('../src/articulos/anotar-ventas.md', import.meta.url), 'utf8');
  const bloque = guia.match(/<!-- cuenta-del-dia -->\n([\s\S]*?)\n<!-- \/cuenta-del-dia -->/);
  assert.ok(bloque, 'anotar-ventas.md no tiene el bloque de la cuenta del día entre sus marcas');
  const cuenta = huellaDe(bloque[1]);
  assert.equal(cuenta, HUELLAS.cuenta, `La cuenta del día de las guías cambió. ${AVISO} Si todo sigue igual, cambie HUELLAS.cuenta por «${cuenta}».`);
  const lineas = guia.match(/^- \*\*(Si devuelve plata\*\*|El efectivo\.\*\*|Yape o Plin\.\*\*).*$/gm) || [];
  assert.equal(lineas.length, 3, 'anotar-ventas.md ya no trae, en la forma 2, «Si devuelve plata», «El efectivo.» y «Yape o Plin.»');
  const cuadre = huellaDe(lineas.join('\n'));
  assert.equal(cuadre, HUELLAS.cuadre, `El cuadre de la forma 2 cambió en la guía. ${AVISO} Si todo sigue igual, cambie HUELLAS.cuadre por «${cuadre}».`);
});

// Los días con que la guía pide comprobar cualquier cambio de su cuenta (web/pruebas/guias.test.mjs),
// corridos con la cuenta de la herramienta. El día base: abre con 80, vende 350 en efectivo, 120 por
// Yape y 40 con tarjeta, y fía 25. Vende 535. Cada día se corre sin la hoja (forma 1) y con ella (forma 2).
const BASE = { abrio: 80, hay: 430, yape: 120, tarjeta: 40, fio: 25, ventas: 350, ventasCel: 120 };
const DIAS = [
  ['el día base', {}, 535],
  ['deposita 150 del cajón en un agente, a su cuenta', { salio: 150, hay: 280 }, 535],
  ['la empresa de la tarjeta le deposita hoy 60 de ventas de ayer: no va en ningún casillero', {}, 535],
  ['un vecino le yapea 50 para llevarse 50 en efectivo', { salio: 50, hay: 380, yape: 170, entroCel: 50 }, 535],
  ['pasa 100 de su Yape personal al del negocio: ni se suma ni se resta', {}, 535],
  ['trae 20 de sencillo de la casa después de contar en la mañana', { entro: 20, hay: 450 }, 535],
  ['le pagan 20 de los 25 fiados hoy y 30 de antes de anotar en efectivo, y 15 de la semana pasada por Yape',
    { entro: 50, hay: 480, yape: 135, entroCel: 15 }, 535],
  ['le pagan un fiado de 20 en efectivo después de contar al cerrar: no va en la hoja', {}, 535],
  ['saca 100 para la casa después de contar al cerrar: no va en la hoja', {}, 535],
  ['un menú saca 208 para el mercado antes de contar en la mañana: no va en lo que salió', {}, 535],
  ['un pensionista paga 45 el lunes por 5 almuerzos y come ese día', { entro: 45, hay: 475, fio: 34 }, 544],
  ['devuelve 10 en efectivo por algo que vendió ayer', { hay: 420, ventas: 340 }, 525],
  ['devuelve 10 por Yape por algo que vendió ayer', { devolvio: 10, ventasCel: 110 }, 525],
];

for (const [caso, cambio, venta] of DIAS) {
  test(`los días de la guía: ${caso}`, () => {
    const conHoja = dia({ ...BASE, ...cambio });
    const sinHoja = dia({ ...BASE, ...cambio, ventas: null, ventasCel: null });
    assert.equal(sinHoja.venta, S(venta), 'sin la hoja');
    assert.equal(conHoja.venta, S(venta), 'con la hoja');
    assert.equal(conHoja.cajon.estado, 'cuadra', 'el cajón');
    assert.equal(conHoja.celular.estado, 'cuadra', 'el celular');
  });
}

test('si resta la plata propia que no sumó, el cuadre del celular lo muestra', () => {
  // La guía lo corrigió el 28-nov-2026: 100 pasados del Yape personal daban 435 en vez de 535.
  // Sin la hoja, la cuenta no lo puede ver: solo lo evita la nota del casillero. Con la hoja, sí.
  const r = dia({ ...BASE, entroCel: 100 });
  assert.equal(r.celular.estado, 'faltan');
  assert.equal(r.celular.diferencia, -S(100));
});

test('el ejemplo de la guía: 310 − 50 + 62 + 85 + 15 − 20 = S/ 402.00', () => {
  // Las dos guías lo traen palabra por palabra. Si cambia su ejemplo, esta prueba avisa: revise que
  // la herramienta siga haciendo la misma cuenta.
  for (const archivo of ['cuanto-gana.md', 'anotar-ventas.md']) {
    const guia = readFileSync(new URL(`../src/articulos/${archivo}`, import.meta.url), 'utf8');
    assert.ok(guia.includes('310 − 50 + 62 + 85 + 15 − 20 = **S/ 402.00**'), `${archivo} cambió su ejemplo de la cuenta del día: revise la herramienta de cierre de caja.`);
  }

  const sinHoja = { abrio: 50, hay: 310, salio: 62, yape: 85, fio: 15, entro: 20 };
  const r = dia(sinHoja);
  assert.equal(r.venta, S(402));
  assert.equal(r.venta, lineaDeLaGuia(sinHoja));
  assert.equal(r.cajon.estado, 'sin-hoja', 'sin la hoja no hay con qué comparar');

  // Con la hoja de la forma 2: S/ 302 en efectivo y S/ 85 por Yape. Todo cuadra y la venta es la misma.
  const conHoja = dia({ ...sinHoja, ventas: 302, ventasCel: 85 });
  assert.equal(conHoja.cajon.deberia, S(310), '50 + 302 + 20 − 62');
  assert.equal(conHoja.cajon.estado, 'cuadra');
  assert.equal(conHoja.celular.estado, 'cuadra');
  assert.equal(conHoja.venta, S(402));
});

test('la vecina que paga su fiado en efectivo ya no hace sobrar plata', () => {
  // Antes: debería haber 50 + 200 = 250, y con 280 en el cajón decía «sobran S/ 30».
  const r = dia({ abrio: 50, ventas: 200, entro: 30, hay: 280 });
  assert.equal(r.cajon.deberia, S(280));
  assert.equal(r.cajon.estado, 'cuadra');
  assert.equal(r.venta, S(200), 'el pago del fiado no es venta');
  assert.equal(dia({ abrio: 50, entro: 30, hay: 280 }).venta, S(200), 'sin la hoja, lo mismo');
});

test('un fiado y su pago en efectivo, el mismo día: la venta se cuenta una vez', () => {
  // Rosa se lleva S/ 8 al fiado y en la tarde los paga en efectivo. El resto: S/ 100 en efectivo.
  const sinHoja = { abrio: 50, hay: 158, fio: 8, entro: 8 };
  assert.equal(dia(sinHoja).venta, S(108));
  assert.equal(dia(sinHoja).venta, lineaDeLaGuia(sinHoja));
  const conHoja = dia({ ...sinHoja, ventas: 100 });
  assert.equal(conHoja.cajon.estado, 'cuadra', '50 + 100 + 8 = 158');
  assert.equal(conHoja.venta, S(108), '100 en efectivo + 8 al fiado');
});

test('un fiado y su pago en efectivo, en días distintos: la venta es del día que fió', () => {
  // Día 1: vende S/ 100 en efectivo y fía S/ 35. Día 2: vende S/ 100 y le pagan S/ 20 de ese fiado.
  const dia1 = { abrio: 50, hay: 150, fio: 35 };
  assert.equal(dia(dia1).venta, S(135));
  assert.equal(dia({ ...dia1, ventas: 100 }).venta, S(135));
  const dia2 = { abrio: 50, hay: 170, entro: 20 };
  assert.equal(dia(dia2).venta, S(100));
  assert.equal(dia(dia2).venta, lineaDeLaGuia(dia2));
  const dia2ConHoja = dia({ ...dia2, ventas: 100 });
  assert.equal(dia2ConHoja.cajon.estado, 'cuadra', '50 + 100 + 20 = 170');
  assert.equal(dia2ConHoja.venta, S(100));
});

test('un fiado y su pago por Yape, el mismo día: tampoco se cuenta dos veces', () => {
  // Luis se lleva S/ 10 al fiado y los paga por Yape. El resto: S/ 100 en efectivo y S/ 40 por Yape.
  const sinHoja = { abrio: 50, hay: 150, yape: 50, fio: 10, entroCel: 10 };
  assert.equal(dia(sinHoja).venta, S(150));
  assert.equal(dia(sinHoja).venta, lineaDeLaGuia(sinHoja));
  const conHoja = dia({ ...sinHoja, ventas: 100, ventasCel: 40 });
  assert.equal(conHoja.cajon.estado, 'cuadra');
  assert.equal(conHoja.celular.deberia, S(50), '40 de ventas + 10 que no es venta');
  assert.equal(conHoja.celular.estado, 'cuadra');
  assert.equal(conHoja.venta, S(150), '100 + 40 + 10 al fiado');
});

test('un fiado de otro día pagado por Yape: no todo lo que llega por Yape es venta', () => {
  // Le llegan S/ 50 por Yape: S/ 40 de ventas y S/ 10 de un fiado de la semana pasada.
  const sinHoja = { abrio: 50, hay: 150, yape: 50, entroCel: 10 };
  assert.equal(dia(sinHoja).venta, S(140), 'antes decía 150');
  assert.equal(dia(sinHoja).venta, lineaDeLaGuia(sinHoja));
  const conHoja = dia({ ...sinHoja, ventas: 100, ventasCel: 40 });
  assert.equal(conHoja.celular.estado, 'cuadra');
  assert.equal(conHoja.venta, S(140));
});

test('un depósito propio va en lo que salió y no se suma en lo que le llegó', () => {
  // Abre con S/ 200 y vende S/ 800 en efectivo. Sin depósito, cierra con S/ 1,000.
  const sinDeposito = dia({ abrio: 200, hay: 1000 });
  // Deposita S/ 500 del cajón en su cuenta: salen del cajón y esa plata no se suma como cobro.
  const conDeposito = dia({ abrio: 200, hay: 500, salio: 500 });
  assert.equal(sinDeposito.venta, S(800));
  assert.equal(conDeposito.venta, S(800), 'el depósito no cambia la venta');
  const conHoja = dia({ abrio: 200, hay: 500, salio: 500, ventas: 800 });
  assert.equal(conHoja.cajon.deberia, S(500), '200 + 800 − 500');
  assert.equal(conHoja.cajon.estado, 'cuadra');
});

test('el depósito de la empresa de la tarjeta no es venta: la venta ya está en el aparato', () => {
  // Día 1: S/ 100 en efectivo y S/ 120 con tarjeta. Día 2: S/ 100 en efectivo, y la empresa de la
  // tarjeta le deposita S/ 116.50 por el día 1. Ese depósito no va en ningún casillero.
  const dia1 = { abrio: 50, hay: 150, tarjeta: 120 };
  assert.equal(dia(dia1).venta, S(220));
  assert.equal(dia(dia1).venta, lineaDeLaGuia(dia1));
  assert.equal(dia({ abrio: 50, hay: 150 }).venta, S(100), 'el día 2 vende solo lo del cajón');
  assert.equal(dia({ ...dia1, ventas: 100 }).venta, S(220), 'con la hoja, lo mismo');
});

test('un cambio por Yape: anotado en los dos lados, nada cambia', () => {
  // Vende S/ 200 en efectivo. Alguien le yapea S/ 50 para llevarse S/ 50 del cajón.
  const sinCambio = dia({ abrio: 50, hay: 250 });
  const sinHoja = { abrio: 50, hay: 200, salio: 50, yape: 50, entroCel: 50 };
  assert.equal(sinCambio.venta, S(200));
  assert.equal(dia(sinHoja).venta, S(200));
  assert.equal(dia(sinHoja).venta, lineaDeLaGuia(sinHoja));
  const conHoja = dia({ ...sinHoja, ventas: 200, ventasCel: 0 });
  assert.equal(conHoja.cajon.estado, 'cuadra', '50 + 200 − 50 = 200');
  assert.equal(conHoja.celular.estado, 'cuadra', '0 de ventas + 50 de cambio');
  assert.equal(conHoja.venta, S(200));
});

test('un cambio por Yape sin anotar: falta en el cajón lo que sobra en el celular, y la pista lo dice', () => {
  const r = dia({ abrio: 50, hay: 200, yape: 50, ventas: 200, ventasCel: 0 });
  assert.equal(r.cajon.estado, 'faltan');
  assert.equal(r.cajon.diferencia, -S(50));
  assert.equal(r.celular.estado, 'sobran');
  assert.equal(r.celular.diferencia, S(50));
  assert.match(C.pista(r), /cambio por Yape/);
  // Al revés: una venta anotada como Yape que le pagaron en efectivo (el ejemplo de la guía de Yape).
  const alReves = dia({ abrio: 50, hay: 310, ventas: 200, yape: 0, ventasCel: 60 });
  assert.equal(alReves.cajon.diferencia, S(60));
  assert.equal(alReves.celular.diferencia, -S(60));
  assert.match(C.pista(alReves), /anotada como Yape que le pagaron en efectivo/);
});

test('una devolución en efectivo no va en lo que salió: la venta ya sale sin ella', () => {
  // Vende S/ 200 en efectivo y devuelve S/ 15 por algo que le devolvieron.
  const sinHoja = { abrio: 50, hay: 235 };
  assert.equal(dia(sinHoja).venta, S(185));
  assert.equal(dia(sinHoja).venta, lineaDeLaGuia(sinHoja));
  // En la hoja, la devolución va en la columna del efectivo con un menos: 200 − 15 = 185.
  const conHoja = dia({ ...sinHoja, ventas: 185 });
  assert.equal(conHoja.cajon.estado, 'cuadra');
  assert.equal(conHoja.venta, S(185));
  // Si la anotara en lo que salió, la venta saldría sin restar la devolución.
  assert.equal(dia({ ...sinHoja, salio: 15 }).venta, S(200));
});

test('una devolución por Yape se resta: en la cuenta y en lo que le llegó', () => {
  // El ejemplo de la guía, con S/ 15 devueltos por Yape: 310 − 50 + 62 + 85 + 15 − 20 − 15 = 387.
  const sinHoja = { abrio: 50, hay: 310, salio: 62, yape: 85, fio: 15, entro: 20, devolvio: 15 };
  assert.equal(dia(sinHoja).venta, S(387));
  assert.equal(dia(sinHoja).venta, lineaDeLaGuia(sinHoja));
  // En la hoja, la columna de Yape lleva la devolución con un menos: 85 − 15 = 70.
  const conHoja = dia({ ...sinHoja, ventas: 302, ventasCel: 70 });
  assert.equal(conHoja.celular.llego, S(70), '85 que llegaron − 15 devueltos');
  assert.equal(conHoja.celular.estado, 'cuadra');
  assert.equal(conHoja.venta, S(387));
});

test('el sencillo traído de la casa después de contar no es venta', () => {
  // Vende S/ 200 en efectivo y, ya contado lo de la mañana, trae S/ 50 en monedas de la casa.
  const sinHoja = { abrio: 50, hay: 300, entro: 50 };
  assert.equal(dia(sinHoja).venta, S(200));
  assert.equal(dia(sinHoja).venta, lineaDeLaGuia(sinHoja));
  const conHoja = dia({ ...sinHoja, ventas: 200 });
  assert.equal(conHoja.cajon.estado, 'cuadra', 'antes decía «sobran S/ 50»');
});

test('el ejemplo de la herramienta: faltan S/ 10.00 en el cajón, el celular cuadra y vendió S/ 1,965.50', () => {
  const { montos, conteo } = C.EJEMPLO;
  const hay = Object.entries(conteo).reduce((s, [valor, cantidad]) => s + Number(valor) * cantidad, 0);
  const r = C.cuenta({ ...montos, hay });
  assert.equal(hay, S(545));
  assert.equal(r.cajon.deberia, S(555), '200 + 1,350 + 30 − 1,025');
  assert.equal(r.cajon.estado, 'faltan');
  assert.equal(r.cajon.diferencia, -S(10));
  assert.equal(r.celular.estado, 'cuadra', '460.50 de ventas + 20 de un fiado = 480.50 que llegaron');
  assert.equal(r.venta, S(1965.50), '1,350 + 460.50 + 120 + 35');
  // El celular cuadra: un Yape anotado como efectivo queda descartado, y la pista no lo nombra.
  assert.equal(C.pista(r), 'Es justo un billete de S/ 10: revise si en un vuelto se dio o se recibió uno de más.');
  // Se copia en un objeto de aquí: el de la cuenta nace en otro contexto y no se compararía igual.
  assert.deepEqual({ ...C.veredicto(r) }, { e: 'falta', v: 'Faltan S/ 10.00', l: 'Hay menos efectivo del que debería.', monto: -S(10) });
});

test('un Yape anotado como efectivo solo se sugiere si el celular no cuadra o no se comparó', () => {
  const sinComparar = dia({ abrio: 50, ventas: 100, hay: 140, yape: 30 });
  assert.equal(sinComparar.cajon.diferencia, -S(10));
  assert.match(C.pista(sinComparar), /Yape anotado como efectivo/);
  const yaCuadra = dia({ abrio: 50, ventas: 100, hay: 137, yape: 30, ventasCel: 30 });
  assert.equal(yaCuadra.celular.estado, 'cuadra');
  assert.doesNotMatch(C.pista(yaCuadra), /Yape/);
});

test('si el cajón cuadra pero el celular no, el resultado no dice «puede cerrar con tranquilidad»', () => {
  const r = dia({ abrio: 50, ventas: 200, hay: 250, yape: 100, ventasCel: 150 });
  assert.equal(r.cajon.estado, 'cuadra');
  assert.equal(r.celular.estado, 'faltan');
  const v = C.veredicto(r);
  assert.equal(v.e, 'falta');
  assert.equal(v.v, 'En el celular faltan S/ 50.00');
  assert.match(v.l, /^El cajón cuadra, pero/);
  assert.equal(v.monto, -S(50), 'la barra del celular muestra lo que falta');
  // Si cuadran los dos, sí.
  assert.equal(C.veredicto(dia({ abrio: 50, ventas: 200, hay: 250, yape: 100, ventasCel: 100 })).l,
    'El cajón y el celular cuadran. Puede cerrar con tranquilidad.');
});

test('un 0 en las ventas de la hoja no es lo mismo que dejarlas vacías, y la hoja lo dice', () => {
  // El día base de la guía, de alguien que no anota cada venta, con un 0 en «Ventas en efectivo».
  const conCero = dia({ ...BASE, ventas: 0, ventasCel: null });
  assert.equal(conCero.cajon.estado, 'sobran');
  assert.match(C.pista(conCero), /^Si no anota cada venta, deje vacío «Ventas en efectivo»/);
  // Con 0 en «Ventas por celular»: lo que manda es el celular, no una venta «según la plata» sin el Yape.
  const celularCero = dia({ ...BASE, ventas: null, ventasCel: 0 });
  assert.equal(C.veredicto(celularCero).v, 'En el celular sobran S/ 120.00');
  assert.match(C.pista(celularCero), /^Si no anota cada venta, deje vacío «Ventas por celular»/);
  // Vacías, la venta es la de la guía.
  assert.equal(dia({ ...BASE, ventas: null, ventasCel: null }).venta, S(535));
});

test('una devolución puede ser más que lo vendido ese día por ese medio: es de otro día', () => {
  // Por Yape: le llegan 20 y devuelve 30 de una venta de ayer. 350 − 50 + 20 − 30 = 290.
  const sinHoja = { abrio: 50, hay: 350, yape: 20, devolvio: 30 };
  assert.equal(dia(sinHoja).celular.estado, 'sin-hoja', 'no hay nada que revisar');
  assert.equal(dia(sinHoja).venta, S(290));
  assert.equal(dia(sinHoja).venta, lineaDeLaGuia(sinHoja));
  // Con la hoja, la columna de Yape lleva la devolución con un menos: 20 − 30 = −10.
  const conHoja = dia({ ...sinHoja, ventas: 300, ventasCel: -10 });
  assert.equal(conHoja.celular.estado, 'cuadra');
  assert.equal(conHoja.venta, S(290));
  // Un cambio de 150 y un fiado de 55 por Yape, y 77 devueltos por Yape, sin ventas por Yape.
  const cambio = { abrio: 100, hay: 150, salio: 150, yape: 205, entroCel: 205, devolvio: 77 };
  assert.equal(dia(cambio).celular.estado, 'sin-hoja', 'lo que no es venta (205) no pasa de lo que llegó (205)');
  assert.equal(dia(cambio).venta, S(123), '200 en efectivo − 77 devueltos');
  assert.equal(dia(cambio).venta, lineaDeLaGuia(cambio));
  // En efectivo: una tienda que vende casi todo por Yape abre con 200, devuelve 10 y cierra con 190.
  const boutique = dia({ abrio: 200, hay: 190, yape: 120 });
  assert.equal(boutique.cajon.estado, 'sin-hoja');
  assert.equal(boutique.venta, S(110));
  assert.match(C.veredicto(boutique).l, /^En efectivo sale − S\/ 10\.00: devolvió más de lo que vendió en efectivo/);
});

test('sin lo de la mañana o sin contar, no hay cuenta; un cajón que abrió vacío sí', () => {
  assert.equal(dia({}).cajon.estado, 'vacio');
  assert.equal(dia({ hay: 310 }).cajon.estado, 'falta-abrio');
  assert.equal(dia({ hay: 310 }).venta, null);
  assert.equal(dia({ abrio: 50, ventas: 302 }).cajon.estado, 'falta-conteo');
  assert.equal(dia({ abrio: 0, hay: 120 }).venta, S(120), 'abrió vacío: escribió 0');
  // Lo imposible 1: que deba haber menos que nada en el cajón. Entonces no hay diferencia que mostrar.
  const imposible = dia({ abrio: 50, ventas: 10, salio: 100, hay: 0 });
  assert.equal(imposible.cajon.estado, 'revisar');
  assert.equal(imposible.cajon.diferencia, null);
  assert.equal(C.veredicto(imposible).v, 'Revise el paso 2');
  // Lo imposible 2: que lo que entró por el celular sin ser venta sea más que lo que llegó.
  assert.equal(dia({ abrio: 50, hay: 150, entroCel: 20 }).celular.estado, 'revisar');
  assert.equal(dia({ abrio: 50, hay: 150, entroCel: 20 }).venta, null, 'no S/ 80: falta escribir lo que llegó por Yape');
  assert.equal(C.veredicto(dia({ abrio: 50, hay: 150, entroCel: 20 })).v, 'Revise el paso 4');
  assert.equal(dia({ abrio: 50, hay: 150, yape: 20, entroCel: 20 }).venta, S(100));
  assert.equal(dia({ abrio: 50, hay: 50, ventasCel: 20 }).celular.estado, 'falta-llego');
});

test('los montos se escriben como la persona los escribe', () => {
  assert.equal(C.centimos('12,50'), 1250);
  assert.equal(C.centimos('12.5'), 1250);
  assert.equal(C.centimos('S/ 12.50'), 1250);
  assert.equal(C.centimos('s/12'), 1200);
  assert.equal(C.centimos('S/. 12.50'), 1250, 'el símbolo de antes');
  assert.equal(C.centimos('S/.1,350.00'), 135000);
  assert.equal(C.centimos('1,234.50'), 123450);
  assert.equal(C.centimos('0'), 0);
  assert.equal(C.centimos(''), null);
  assert.equal(C.centimos('  '), null);
  assert.equal(C.centimos('-'), null);
  assert.equal(C.centimos('abc'), 0);
  // «−62» en «Salió del cajón» quiere decir que salieron 62. En las ventas de la hoja, el menos vale.
  assert.equal(C.centimos('-62'), 6200);
  assert.equal(C.centimos('−15'), 1500);
  assert.equal(C.centimos('-10', true), -1000);
  assert.equal(C.centimos('−S/ 10.50', true), -1050);
  assert.equal(C.centimos('S/ -10', true), -1000);
  assert.equal(C.soles(123456), 'S/ 1,234.56');
  assert.equal(C.soles(-1000, true), '− S/ 10.00');
  assert.equal(C.soles(3000, true), '+ S/ 30.00');
});
