/* Coddvisor, herramientas gratis: la cuenta del día, en UN solo lugar.

   Es la cuenta que enseñan las guías «Cómo anotar las ventas de su bodega» y «¿Cuánto gana de verdad
   su negocio?»: el bloque entre las marcas cuenta-del-dia de cada una, y la comparación de la forma 2
   de «Cómo anotar las ventas». El cierre de caja la usa y no repite ninguna fórmula. Las pruebas
   (web/pruebas/cuenta-del-dia.test.mjs) la comparan con los casos de la guía y guardan la huella de
   esos textos: si la guía cambia su cuenta, esta cambia en el mismo cambio.

   Promete:
   - Todo monto entra y sale en céntimos (números enteros). Un casillero vacío entra como null, porque
     «no lo escribió» no es lo mismo que «escribió 0», como un cajón que abrió vacío.
   - No toca la página: recibe montos y devuelve montos, estados y lo que hay que decir.
   - Lee la coma y escribe los soles con montos.js, que la página carga antes. Sin ese archivo, esta
     cuenta no se registra y la hoja dice «No cargó la cuenta».
   - La venta del día es lo vendido en efectivo, por el celular (Yape, Plin y transferencias), con
     tarjeta y al fiado, ya sin las devoluciones. Lo que entró y no es venta nunca la cambia.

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

   Lo único imposible, y por eso lo único que se marca para revisar:
   - Que deba haber menos que nada en el cajón: lo que salió no puede ser más que lo que había, lo
     vendido y lo que entró.
   - Que lo que entró por el celular sin ser venta sea más que lo que le llegó: sale de ahí.
   Todo lo demás puede pasar. Una devolución puede ser más que lo vendido ese día por ese medio, porque
   puede ser de una venta de otro día. Entonces esa parte de la venta queda negativa, y está bien.

   Las notas de la guía caben en los mismos casilleros, sin reglas aparte:
   - Lo que entró y salió del cajón cuenta solo si pasó entre las dos cuentas: al abrir y al cerrar.
     Lo de después de contar no va en la hoja.
   - Cambio por Yape: «cambio 50» en lo que salió del cajón y en lo que entró por el celular sin ser
     venta. Las dos cuentas quedan igual.
   - Devolución en efectivo: no va en lo que salió. En la hoja, se resta de las ventas en efectivo.
   - Devolución por Yape o Plin: va en lo que devolvió por el celular. En la hoja, se resta de las
     ventas por celular.
   - Depósitos: el que hace desde el cajón va en lo que salió. Lo que pasa de una cuenta suya a otra
     no se suma en lo que le llegó ni se resta. Tampoco el depósito de la empresa de la tarjeta: esas
     ventas ya se sumaron en Tarjeta el día que las cobró.
   - Un pensionista que paga por adelantado: el pago va en lo que entró y no es venta, y cada plato que
     se lleva, en lo que fió. */
(function (raiz) {
  'use strict';
  var M = raiz.CoddvisorMontos;
  if (!M) return;
  var C = {};

  /* Lo escrito → céntimos. Vacío → null. Acepta «12,50», «12.5», «S/ 12.50», «S/. 12.50» y «1,234.50»;
     la coma se lee con la regla de montos.js (M.conPunto).
     El signo menos vale solo en las ventas de la hoja (conSigno): la guía pone ahí las devoluciones
     con un menos, y el total puede quedar negativo. En los demás casilleros, «−62» en «Salió del
     cajón» quiere decir que salieron 62: se lee sin el signo. Lo que no es un número cuenta como 0. */
  C.centimos = function (texto, conSigno) {
    var menos = false;
    var sinSigno = function (t) { return t.replace(/^[-−–]/, function () { menos = true; return ''; }); };
    // El símbolo se quita antes que los espacios, y su punto solo si va pegado a la barra: el de «S/ .50»
    // es el punto decimal (pruebas/montos-iguales.test.mjs).
    var s = sinSigno(String(texto == null ? '' : texto).replace(/^\s+/, '')).replace(/^\s*s\s*\/\.?/i, '').replace(/\s/g, '');
    s = sinSigno(s);
    if (s === '') return null;
    var n = parseFloat(M.conPunto(s));
    if (!isFinite(n)) return 0;
    var c = Math.round(Math.abs(n) * 100);
    return menos && conSigno && c > 0 ? -c : c;
  };

  /* 123456 → «1,234.56» y «S/ 1,234.56», escritos por montos.js. Lo negativo lleva «−» delante, y con
     conSigno lo positivo lleva «+»: así la hoja dice si sobra o falta. */
  C.numero = function (c) { return (c < 0 ? '−' : '') + M.numero(Math.abs(c)); };
  C.soles = function (c, conSigno) {
    var signo = c < 0 ? '− ' : (conSigno && c > 0 ? '+ ' : '');
    return signo + M.soles(Math.abs(c));
  };

  function cero(x) { return x == null ? 0 : x; }
  function lleno(x) { return x != null; }
  function comparar(diferencia) { return diferencia === 0 ? 'cuadra' : (diferencia > 0 ? 'sobran' : 'faltan'); }

  /* La cuenta. Recibe los casilleros en céntimos (null si están vacíos):
       abrio, ventas, entro, salio        el cajón (ventas: las de la hoja, si anota cada venta)
       hay                                lo contado al cerrar (null si no contó)
       yape, plin, transf, devolvio       lo que le llegó al celular y lo que devolvió por ahí
       entroCel, ventasCel                lo que entró por el celular y no es venta, y las ventas de la hoja
       tarjeta, fio                       lo que marca el aparato y lo que fió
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
    if ([d.yape, d.plin, d.transf, d.devolvio, d.entroCel, d.ventasCel].some(lleno)) {
      if (celular.anotado == null) celular.estado = celular.entro > cobros ? 'revisar' : 'sin-hoja';
      else if (!hayCobros) celular.estado = 'falta-llego';
      else {
        celular.deberia = celular.anotado + celular.entro;
        celular.diferencia = celular.llego - celular.deberia;
        celular.estado = comparar(celular.diferencia);
      }
    }
    celular.ventas = celular.anotado != null ? celular.anotado : celular.llego - celular.entro;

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
    if (!escrito) cajon.estado = 'vacio';
    else if (!lleno(d.abrio)) cajon.estado = 'falta-abrio';
    else if (!lleno(d.hay)) cajon.estado = 'falta-conteo';
    else if (cajon.anotado == null) cajon.estado = 'sin-hoja';
    else if (cajon.deberia < 0) cajon.estado = 'revisar';
    else {
      cajon.diferencia = d.hay - cajon.deberia;
      cajon.estado = comparar(cajon.diferencia);
    }
    if (cajon.anotado != null) cajon.ventas = cajon.anotado;
    else if (lleno(d.abrio) && lleno(d.hay)) cajon.ventas = d.hay - d.abrio + cero(d.salio) - cero(d.entro);

    var tarjeta = cero(d.tarjeta), fiado = cero(d.fio);
    return {
      cajon: cajon,
      celular: celular,
      tarjeta: tarjeta,
      fiado: fiado,
      // No hay venta del día sin la parte del cajón (falta contar o lo de la mañana), ni cuando lo del
      // celular no cuadra consigo mismo: daría una venta que no es.
      venta: cajon.ventas == null || celular.estado === 'revisar' ? null : cajon.ventas + celular.ventas + tarjeta + fiado
    };
  };

  /* El cuadre del celular en palabras. «e» es el color: cuadra, sobra, falta o vacio.
     null si no hay nada que comparar: no escribió nada del celular o no anotó sus ventas por ahí. */
  C.veredictoCelular = function (r) {
    var cel = r.celular;
    switch (cel.estado) {
      case 'cuadra': return { e: 'cuadra', v: 'Cuadra', l: 'Lo que le llegó es igual a sus ventas por celular y lo que entró sin ser venta.' };
      case 'sobran': return { e: 'sobra', v: 'Sobran ' + C.soles(cel.diferencia), l: 'Le llegó más de lo que dice su hoja.' };
      case 'faltan': return { e: 'falta', v: 'Faltan ' + C.soles(-cel.diferencia), l: 'Le llegó menos de lo que dice su hoja.' };
      case 'falta-llego': return { e: 'vacio', v: 'Falta un dato', l: 'Escriba lo que le llegó por Yape, Plin o transferencias (paso 4).' };
      case 'revisar': return { e: 'falta', v: 'Revise el paso 4', l: 'Lo que entró sin ser venta es más que lo que le llegó. Escriba todo lo que le llegó.' };
    }
    return null;
  };

  /* El resultado de toda la hoja, en palabras: el peor de los dos cuadres. Si el cajón cuadra pero el
     celular no, no se dice «puede cerrar con tranquilidad».
     «e» es el color (vacio, cuadra, sobra, falta o venta) y «monto», lo que va en la barra del celular. */
  C.veredicto = function (r) {
    var caj = r.cajon, cel = r.celular;
    switch (caj.estado) {
      case 'vacio': return { e: 'vacio', v: 'Llene la hoja', l: 'Cuando cuente el efectivo, aquí verá si la caja cuadra y cuánto vendió. O pruebe con un ejemplo.', monto: null };
      case 'falta-abrio': return { e: 'vacio', v: 'Llene la hoja', l: 'Falta lo que había en el cajón al abrir (paso 2). Si abrió con el cajón vacío, escriba 0.', monto: null };
      case 'falta-conteo': return { e: 'vacio', v: 'Llene la hoja', l: 'Falta contar los billetes y monedas (paso 3).', monto: null };
      case 'revisar': return { e: 'falta', v: 'Revise el paso 2', l: 'Lo que salió del cajón suma más que lo que había, lo vendido y lo que entró. Quizás un monto quedó en el casillero equivocado.', monto: null };
      case 'sobran': return { e: 'sobra', v: 'Sobran ' + C.soles(caj.diferencia), l: 'Hay más efectivo del que debería.', monto: caj.diferencia };
      case 'faltan': return { e: 'falta', v: 'Faltan ' + C.soles(-caj.diferencia), l: 'Hay menos efectivo del que debería.', monto: caj.diferencia };
    }
    // El cajón cuadra, o no se compara porque no anotó sus ventas en efectivo: manda lo del celular.
    var pero = caj.estado === 'cuadra' ? 'El cajón cuadra, pero l' : 'L';
    switch (cel.estado) {
      case 'sobran': return { e: 'sobra', v: 'En el celular sobran ' + C.soles(cel.diferencia), l: pero + 'e llegó más de lo que dice su hoja.', monto: cel.diferencia };
      case 'faltan': return { e: 'falta', v: 'En el celular faltan ' + C.soles(-cel.diferencia), l: pero + 'e llegó menos de lo que dice su hoja.', monto: cel.diferencia };
      case 'falta-llego': return { e: 'vacio', v: 'Llene la hoja', l: 'Falta lo que le llegó por Yape, Plin o transferencias (paso 4).', monto: null };
      case 'revisar': return { e: 'falta', v: 'Revise el paso 4', l: 'Lo que entró por el celular sin ser venta es más que lo que le llegó. Escriba todo lo que le llegó.', monto: null };
    }
    if (caj.estado === 'cuadra') {
      return { e: 'cuadra', v: 'La caja cuadra', monto: 0, l: cel.estado === 'cuadra'
        ? 'El cajón y el celular cuadran. Puede cerrar con tranquilidad.'
        : 'Lo contado es igual a lo que debería haber. Puede cerrar con tranquilidad.' };
    }
    // Sin la hoja: la venta sale de la plata.
    var l;
    if (r.venta < 0) l = 'Devolvió más de lo que vendió, o falta anotar algo. Revise lo que había al abrir y lo que salió.';
    else if (caj.ventas < 0) l = 'En efectivo sale ' + C.soles(caj.ventas) + ': devolvió más de lo que vendió en efectivo, o falta anotar algo que salió del cajón.';
    else if (cel.anotado != null) l = 'La parte en efectivo sale de la plata. Si se perdió plata del cajón, aquí no se nota: para saberlo, escriba sus ventas en efectivo.';
    else l = 'Es la venta según la plata. Si se perdió plata, aquí no se nota: para saberlo, anote cada venta y escriba sus ventas en efectivo.';
    return { e: 'venta', v: 'Vendió ' + C.soles(r.venta), l: l, monto: r.venta };
  };

  /* «Dónde buscar»: la causa más probable, según cuánto y dónde no cuadra. null si todo cuadra. */
  var DENOM = [20000, 10000, 5000, 2000, 1000, 500, 200, 100, 50, 20, 10];
  function nombreDe(c) { return c >= 100 ? 'S/ ' + c / 100 : c + ' céntimos'; }

  // Un 0 en las ventas de la hoja cambia la cuenta: dice «no vendí nada así», no «no anoto cada venta».
  var VACIE_EFECTIVO = 'Si no anota cada venta, deje vacío «Ventas en efectivo»: la herramienta sacará la venta con la plata.';
  var VACIE_CELULAR = 'Si no anota cada venta, deje vacío «Ventas por celular».';

  function pistaCajon(r) {
    var dif = r.cajon.diferencia, a = Math.abs(dif);
    // Un Yape anotado como efectivo hace sobrar en el celular lo que falta en el cajón. Si el celular
    // se comparó y cuadra, no es eso.
    var yape = r.celular.llego > 0 && r.celular.estado !== 'cuadra';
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
      return (r.cajon.anotado === 0 ? VACIE_EFECTIVO + ' ' : '') +
        'Revise si entró plata que no es venta y no la anotó, como el pago de un fiado o sencillo de la casa.' +
        (billete ? ' ' + billete : ' Después, una venta en efectivo que no anotó.');
    }
    if (billete) return billete + (yape ? ' También puede ser un Yape anotado como efectivo.' : '');
    return yape
      ? 'Revise primero un Yape anotado como efectivo, algo que salió sin anotar o una devolución que no restó de sus ventas.'
      : 'Revise primero algo que salió sin anotar o una devolución que no restó de sus ventas.';
  }

  function pistaCelular(r) {
    var dif = r.celular.diferencia;
    if (dif < 0) {
      return 'En el celular faltan ' + C.soles(-dif) + ': revise cobro por cobro en la app, no en la captura del cliente. ' +
        'Puede ser un pago que nunca llegó, o una devolución que no restó de sus ventas.';
    }
    return (r.celular.anotado === 0 ? VACIE_CELULAR + ' ' : '') +
      'En el celular sobran ' + C.soles(dif) + '. Revise si sumó plata suya que pasó de otra cuenta: esa no va. ' +
      'O si le llegó un fiado o un cambio y no lo anotó.';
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
    if (cajonMal) partes.push(pistaCajon(r));
    if (celularMal) partes.push(pistaCelular(r));
    return partes.length ? partes.join(' ') : null;
  };

  /* El ejemplo de la guía de la herramienta (la misma cuenta que «Cómo se calcula» y la tarjeta del
     paso a paso), en céntimos: faltan S/ 10.00 en el cajón, el celular cuadra y vendió S/ 1,965.50. */
  C.EJEMPLO = {
    montos: {
      abrio: 20000, ventas: 135000, entro: 3000, salio: 102500,
      yape: 42050, plin: 6000, transf: null, entroCel: 2000, devolvio: null, ventasCel: 46050,
      tarjeta: 12000, fio: 3500
    },
    // Un billete de S/ 200, dos de S/ 100, uno de S/ 50, tres de S/ 20, tres de S/ 10 y una moneda de S/ 5.
    conteo: { 20000: 1, 10000: 2, 5000: 1, 2000: 3, 1000: 3, 500: 1 }
  };

  raiz.CoddvisorCuentaDelDia = C;
})(window);
