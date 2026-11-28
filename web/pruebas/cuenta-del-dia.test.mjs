// La cuenta del día de la herramienta de cierre de caja (public/herramientas/cuenta-del-dia.js).
//
// Es la cuenta que enseñan las guías «Cómo anotar las ventas de su bodega» y «¿Cuánto gana?», en el
// bloque entre las marcas cuenta-del-dia. Cada caso de abajo es uno de esa cuenta y de sus notas: el
// fiado y su pago, en efectivo y por Yape, el mismo día y en otro; los depósitos; el cambio por Yape;
// las devoluciones y el sencillo de la casa. Cada uno se prueba de las dos formas de la guía: sin
// anotar cada venta (la forma 1, la venta sale de la plata) y anotándola (la forma 2, la plata se
// compara con la hoja). Las dos tienen que dar la misma venta del día.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';

// Se carga el archivo tal cual lo recibe el navegador.
const espacio = {};
vm.runInNewContext(readFileSync(new URL('../public/herramientas/cuenta-del-dia.js', import.meta.url), 'utf8'), { window: espacio });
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

// La huella del bloque de la cuenta del día (anotar-ventas.md, entre sus marcas) con que se revisó la
// herramienta. Si el bloque cambia, la prueba de abajo falla: alguien tiene que mirar si la cuenta
// de la herramienta sigue siendo la misma.
const HUELLA = 'f9e0d5a8623e801d';

test('la herramienta hace la cuenta del bloque de la guía con que se revisó', () => {
  const guia = readFileSync(new URL('../src/articulos/anotar-ventas.md', import.meta.url), 'utf8');
  const bloque = guia.match(/<!-- cuenta-del-dia -->\n([\s\S]*?)\n<!-- \/cuenta-del-dia -->/);
  assert.ok(bloque, 'anotar-ventas.md no tiene el bloque de la cuenta del día entre sus marcas');
  const huella = createHash('sha256').update(bloque[1]).digest('hex').slice(0, 16);
  assert.equal(huella, HUELLA, 'La cuenta del día de las guías cambió. Revise que cuenta-del-dia.js, la hoja y la guía de ' +
    'la herramienta de cierre de caja digan lo mismo, y que los días de prueba de abajo sigan dando su venta. ' +
    `Si todo sigue igual, cambie HUELLA por «${huella}».`);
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
  const { campos, conteo } = C.EJEMPLO;
  const n = (k) => C.centimos(campos[k]);
  const hay = Object.entries(conteo).reduce((s, [valor, cantidad]) => s + Number(valor) * cantidad, 0);
  const r = C.cuenta({ abrio: n('fondo'), ventas: n('ventas'), entro: n('entro'), salio: n('salio'), hay,
    yape: n('yape'), plin: n('plin'), transf: n('transf'), devolvio: n('devolvio'), entroCel: n('entro_cel'),
    ventasCel: n('ventas_cel'), tarjeta: n('tarjeta'), fio: n('fio') });
  assert.equal(hay, S(545));
  assert.equal(r.cajon.deberia, S(555), '200 + 1,350 + 30 − 1,025');
  assert.equal(r.cajon.estado, 'faltan');
  assert.equal(r.cajon.diferencia, -S(10));
  assert.equal(r.celular.estado, 'cuadra', '460.50 de ventas + 20 de un fiado = 480.50 que llegaron');
  assert.equal(r.venta, S(1965.50), '1,350 + 460.50 + 120 + 35');
  assert.equal(C.pista(r), 'Es justo un billete de S/ 10: revise si en un vuelto se dio o se recibió uno de más. También puede ser un Yape anotado como efectivo.');
});

test('sin lo de la mañana o sin contar, no hay cuenta; un cajón que abrió vacío sí', () => {
  assert.equal(dia({}).cajon.estado, 'vacio');
  assert.equal(dia({ hay: 310 }).cajon.estado, 'falta-abrio');
  assert.equal(dia({ hay: 310 }).venta, null);
  assert.equal(dia({ abrio: 50, ventas: 302 }).cajon.estado, 'falta-conteo');
  assert.equal(dia({ abrio: 0, hay: 120 }).venta, S(120), 'abrió vacío: escribió 0');
  // Lo que salió no puede ser más que lo que había, lo vendido y lo que entró.
  assert.equal(dia({ abrio: 50, ventas: 10, salio: 100, hay: 0 }).cajon.estado, 'revisar');
  assert.equal(dia({ abrio: 200, hay: 100 }).cajon.estado, 'revisar', 'sin la hoja, una venta negativa en el cajón');
  assert.equal(dia({ abrio: 200, hay: 100 }).venta, null, 'y entonces no hay venta del día que mostrar');
  // Lo que no es venta por el celular no puede ser más que lo que llegó por ahí.
  assert.equal(dia({ abrio: 50, hay: 150, entroCel: 20 }).celular.estado, 'revisar');
  assert.equal(dia({ abrio: 50, hay: 150, entroCel: 20 }).venta, null, 'no S/ 80: falta escribir lo que llegó por Yape');
  assert.equal(dia({ abrio: 50, hay: 150, yape: 20, entroCel: 20 }).venta, S(100));
  assert.equal(dia({ abrio: 50, hay: 50, ventasCel: 20 }).celular.estado, 'falta-llego');
});

test('los montos se escriben como la persona los escribe', () => {
  assert.equal(C.centimos('12,50'), 1250);
  assert.equal(C.centimos('12.5'), 1250);
  assert.equal(C.centimos('S/ 12.50'), 1250);
  assert.equal(C.centimos('s/12'), 1200);
  assert.equal(C.centimos('1,234.50'), 123450);
  assert.equal(C.centimos('0'), 0);
  assert.equal(C.centimos(''), null);
  assert.equal(C.centimos('  '), null);
  assert.equal(C.centimos('abc'), 0);
  assert.equal(C.centimos('-5'), 0);
  assert.equal(C.soles(123456), 'S/ 1,234.56');
  assert.equal(C.soles(-1000, true), '− S/ 10.00');
  assert.equal(C.soles(3000, true), '+ S/ 30.00');
});
