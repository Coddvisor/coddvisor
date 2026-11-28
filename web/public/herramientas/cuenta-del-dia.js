/* Coddvisor, herramientas gratis: la cuenta del día, en UN solo lugar.

   Es la cuenta que enseñan las guías «Cómo anotar las ventas de su bodega» y «¿Cuánto gana de verdad
   su negocio?»: el bloque entre las marcas cuenta-del-dia de cada una. El cierre de caja la usa y no
   repite ninguna fórmula. Las pruebas (web/pruebas/cuenta-del-dia.test.mjs) la comparan con los casos
   de la guía: si la guía cambia su cuenta, esta cambia en el mismo cambio.

   Promete:
   - Todo monto entra y sale en céntimos (números enteros). Un casillero vacío entra como null, porque
     «no lo escribió» no es lo mismo que «escribió 0», como un cajón que abrió vacío.
   - No toca la página: recibe montos y devuelve montos y estados.
   - La venta del día es lo vendido en efectivo, por el celular (Yape, Plin y transferencias), con
     tarjeta y al fiado. Lo que entró y no es venta nunca la cambia.

   Cada parte de la venta sale de una de dos fuentes:
   - De la hoja de la persona, si anota cada venta. Entonces la plata se compara con la hoja: es el
     cuadre del cajón y del celular.
   - De la plata, si no anota cada venta (la forma 1 de la guía). Entonces no hay con qué comparar: si
     se perdió plata, sale como una venta menos. La herramienta lo dice.

   El cajón     debería haber  = lo que había al abrir + ventas en efectivo + entró y no es venta − salió
   El celular   le llegó       = Yape + Plin + transferencias − lo que devolvió por ahí
                debería llegar = ventas por celular + entró y no es venta
   Sin la hoja  ventas en efectivo = lo que hay − lo que había al abrir + salió − entró y no es venta
                ventas por celular = le llegó − entró y no es venta

   Sin la hoja, la suma da la línea de la guía: 310 − 50 + 62 + 85 + 15 − 20 = 402.

   Las notas de la guía caben en los mismos casilleros, sin reglas aparte:
   - Lo que entró y salió del cajón cuenta solo si pasó entre las dos cuentas: al abrir y al cerrar.
     Lo de después de contar no va en la hoja.
   - Lo que entró por el celular y no es venta sale de lo que se sumó en lo que le llegó. Por eso
     nunca puede ser más que eso: la cuenta lo marca para revisar.
   - Cambio por Yape: «cambio 50» en lo que salió del cajón y en lo que entró por el celular sin ser
     venta. Las dos cuentas quedan igual.
   - Devolución en efectivo: no va en lo que salió. En la hoja, se resta de las ventas en efectivo.
   - Devolución por Yape o Plin: va en lo que devolvió por el celular.
   - Depósitos: el que hace desde el cajón va en lo que salió. Lo que pasa de una cuenta suya a otra
     no se suma en lo que le llegó ni se resta. Tampoco el depósito de la empresa de la tarjeta: esas
     ventas ya se sumaron en Tarjeta el día que las cobró. */
(function (raiz) {
  'use strict';
  var C = {};

  /* Lo escrito → céntimos. Vacío → null. Acepta «12,50», «12.5», «S/ 12.50» y «1,234.50».
     Lo que no es un número, o es negativo, cuenta como 0, como antes. */
  C.centimos = function (texto) {
    var s = String(texto == null ? '' : texto).replace(/\s/g, '').replace(/^s\//i, '');
    if (s === '') return null;
    if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, '');
    else s = s.replace(',', '.');
    var n = parseFloat(s);
    if (!isFinite(n) || n < 0) return 0;
    return Math.round(n * 100);
  };

  /* 123456 → «S/ 1,234.56»; con signo cuando se pide. */
  C.numero = function (c) {
    return (c < 0 ? '−' : '') + (Math.abs(c) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };
  C.soles = function (c, conSigno) {
    var signo = c < 0 ? '− ' : (conSigno && c > 0 ? '+ ' : '');
    return signo + 'S/ ' + C.numero(Math.abs(c));
  };

  function cero(x) { return x == null ? 0 : x; }
  function lleno(x) { return x != null; }
  function comparar(diferencia) { return diferencia === 0 ? 'cuadra' : (diferencia > 0 ? 'sobran' : 'faltan'); }

  /* La cuenta. Recibe los casilleros en céntimos (null si están vacíos):
       abrio, ventas, entro, salio        el cajón (ventas: las de la hoja, si anota cada venta)
       hay                                lo contado al cerrar (null si no contó)
       yape, plin, transf, devolvio       lo que le llegó al celular y lo que devolvió por ahí
       entroCel, ventasCel                lo que entró por el celular y no es venta, y las ventas de la hoja
       tarjeta, fio                       lo que marca el aparato y lo que fió hoy
     Devuelve los montos de cada parte y dos estados: el del cajón y el del celular. */
  C.cuenta = function (d) {
    var escrito = ['abrio', 'ventas', 'entro', 'salio', 'hay', 'yape', 'plin', 'transf', 'devolvio', 'entroCel', 'ventasCel', 'tarjeta', 'fio']
      .some(function (k) { return lleno(d[k]); });

    // El celular. Se suma cobro por cobro, no con el saldo: el saldo trae plata de otros días.
    var cobros = cero(d.yape) + cero(d.plin) + cero(d.transf);
    var hayCobros = [d.yape, d.plin, d.transf].some(lleno);
    var celular = {
      llego: cobros - cero(d.devolvio),
      entro: cero(d.entroCel),
      anotado: lleno(d.ventasCel) ? d.ventasCel : null,
      deberia: null,
      diferencia: null,
      estado: 'vacio'
    };
    var celularSegunPlata = celular.llego - celular.entro;
    if ([d.yape, d.plin, d.transf, d.devolvio, d.entroCel, d.ventasCel].some(lleno)) {
      if (celular.anotado == null) {
        // Sin la hoja no se compara; solo se revisa que lo que no es venta quepa en lo que llegó.
        celular.estado = celularSegunPlata < 0 ? 'revisar' : 'sin-hoja';
      } else if (!hayCobros) {
        celular.estado = 'falta-llego';
      } else {
        celular.deberia = celular.anotado + celular.entro;
        celular.diferencia = celular.llego - celular.deberia;
        celular.estado = comparar(celular.diferencia);
      }
    }
    celular.ventas = celular.anotado != null ? celular.anotado : celularSegunPlata;

    // El cajón. Lo de la mañana es obligatorio: sin ese número la cuenta no tiene de dónde partir.
    var cajon = {
      abrio: d.abrio,
      hay: d.hay,
      anotado: lleno(d.ventas) ? d.ventas : null,
      deberia: null,
      diferencia: null,
      ventas: null,
      estado: 'vacio'
    };
    if (lleno(d.abrio) && cajon.anotado != null) cajon.deberia = d.abrio + cajon.anotado + cero(d.entro) - cero(d.salio);
    var cajonSegunPlata = lleno(d.abrio) && lleno(d.hay) ? d.hay - d.abrio + cero(d.salio) - cero(d.entro) : null;
    if (!escrito) cajon.estado = 'vacio';
    else if (!lleno(d.abrio)) cajon.estado = 'falta-abrio';
    else if (!lleno(d.hay)) cajon.estado = 'falta-conteo';
    else if (cajon.anotado != null) {
      cajon.diferencia = d.hay - cajon.deberia;
      cajon.estado = cajon.deberia < 0 ? 'revisar' : comparar(cajon.diferencia);
    } else {
      cajon.estado = cajonSegunPlata < 0 ? 'revisar' : 'sin-hoja';
    }
    cajon.ventas = cajon.anotado != null ? cajon.anotado : cajonSegunPlata;

    var tarjeta = cero(d.tarjeta), fiado = cero(d.fio);
    // No hay venta del día sin la parte del cajón (falta contar o falta lo de la mañana), ni cuando
    // una parte que sale de la plata no cuadra consigo misma: daría una venta que no es.
    var sinVenta = cajon.ventas == null || celular.estado === 'revisar' || (cajon.anotado == null && cajon.estado === 'revisar');
    return {
      cajon: cajon,
      celular: celular,
      tarjeta: tarjeta,
      fiado: fiado,
      venta: sinVenta ? null : cajon.ventas + celular.ventas + tarjeta + fiado
    };
  };

  /* «Dónde buscar»: la causa más probable, según cuánto y dónde no cuadra. null si todo cuadra. */
  var DENOM = [20000, 10000, 5000, 2000, 1000, 500, 200, 100, 50, 20, 10];
  function nombreDe(c) { return c >= 100 ? 'S/ ' + c / 100 : c + ' céntimos'; }

  function pistaCajon(dif, conCelular) {
    var a = Math.abs(dif);
    if (a <= 50) return 'Son céntimos: revise las monedas de 10, 20 y 50 céntimos y los vueltos redondeados.';
    var billete = null;
    if (DENOM.indexOf(a) >= 0) {
      billete = 'Es justo ' + (a >= 1000 ? 'un billete' : 'una moneda') + ' de ' + nombreDe(a) + ': revise si en un vuelto se dio o se recibió uno de más.';
    } else {
      for (var i = 0; i < DENOM.length && !billete; i++) {
        for (var j = 0; j < DENOM.length; j++) {
          if (DENOM[i] - DENOM[j] === a) { billete = 'Coincide con confundir un billete de ' + nombreDe(DENOM[i]) + ' con uno de ' + nombreDe(DENOM[j]) + ' en un vuelto.'; break; }
        }
      }
    }
    if (dif > 0) {
      // Lo que más hace sobrar es la plata que entró sin ser venta y no se anotó: va primero.
      return 'Revise primero si entró plata que no es venta y no la anotó, como el pago de un fiado o sencillo de la casa.' +
        (billete ? ' ' + billete : ' Después, una venta en efectivo que no anotó.');
    }
    if (billete) return billete + (conCelular ? ' También puede ser un Yape anotado como efectivo.' : '');
    return 'Revise primero un Yape anotado como efectivo, algo que salió sin anotar o una devolución que no restó de sus ventas.';
  }

  function pistaCelular(dif) {
    return dif < 0
      ? 'En el celular faltan ' + C.soles(-dif) + ': revise cobro por cobro en la app, no en la captura del cliente. Puede ser un pago que nunca llegó.'
      : 'En el celular sobran ' + C.soles(dif) + ': revise si le llegó un pago que no es venta, como un fiado o un cambio, y no lo anotó.';
  }

  C.pista = function (r) {
    var cajonMal = r.cajon.estado === 'sobran' || r.cajon.estado === 'faltan';
    var celularMal = r.celular.estado === 'sobran' || r.celular.estado === 'faltan';
    // Lo que falta en un lado y sobra igual en el otro casi siempre es una venta anotada con el
    // medio de pago equivocado, o un cambio por Yape anotado a medias.
    if (cajonMal && celularMal && r.cajon.diferencia === -r.celular.diferencia) {
      var monto = C.soles(Math.abs(r.cajon.diferencia));
      return r.cajon.diferencia < 0
        ? 'Faltan ' + monto + ' en el cajón y sobran ' + monto + ' en el celular. Puede ser una venta anotada como efectivo que le pagaron por Yape, o un cambio por Yape sin anotar.'
        : 'Sobran ' + monto + ' en el cajón y faltan ' + monto + ' en el celular. Puede ser una venta anotada como Yape que le pagaron en efectivo.';
    }
    var partes = [];
    if (cajonMal) partes.push(pistaCajon(r.cajon.diferencia, r.celular.llego > 0));
    if (celularMal) partes.push(pistaCelular(r.celular.diferencia));
    return partes.length ? partes.join(' ') : null;
  };

  /* El ejemplo de la guía de la herramienta (la misma cuenta que «Cómo se calcula» y la tarjeta del
     paso a paso): faltan S/ 10.00 en el cajón, el celular cuadra y vendió S/ 1,965.50. */
  C.EJEMPLO = {
    campos: {
      sede: 'Sede Centro (ejemplo)', quien: 'Ana',
      fondo: '200.00', ventas: '1350.00', entro: '30.00', salio: '1025.00',
      yape: '420.50', plin: '60.00', transf: '', entro_cel: '20.00', devolvio: '', ventas_cel: '460.50',
      tarjeta: '120.00', fio: '35.00'
    },
    // Un billete de S/ 200, dos de S/ 100, uno de S/ 50, tres de S/ 20, tres de S/ 10 y una moneda de S/ 5.
    conteo: { 20000: 1, 10000: 2, 5000: 1, 2000: 3, 1000: 3, 500: 1 }
  };

  raiz.CoddvisorCuentaDelDia = C;
})(window);
