/* Coddvisor ERP, maqueta: el inicio.
   Una lista de tareas, no un tablero (EX-07): cuatro acciones grandes, tres
   cifras en palabras y lo que hay que hacer hoy, ordenado por cuánto importa en
   soles. Sin gráficos. Todo se calcula de los datos: nada va escrito a mano. */

(function () {
  'use strict';
  var C = window.C, e = C.e, D = window.MAQUETA;

  /* Los datos de esta pantalla. En el sistema real salen de sus tablas. */
  Object.assign(D, {
    // Desde cuántos casos del mismo tipo «Por resolver» los junta en un solo renglón que se abre
    resolverJuntaDesde: 3,
    // El caso de ejemplo de un número de operación repetido (RF-VEN-06): el medio, el número que
    // anotaron dos cajas sin internet, qué día fue respecto de hoy y a qué hora volvió la red
    operacionRepetida: { medio: 'plin', numero: '517734', dia: -2, volvio: '20:15' }
  });

  /* ---------- El caso de ejemplo de un número repetido (RF-VEN-06 y RF-VEN-11) ----------
     Sin internet, cada caja solo conoce los números de operación que anotó ella. Ese día
     dos cajas anotaron el mismo: al volver la red, el sistema lo detecta y lo manda a «Por
     resolver». Se arma con dos ventas de ejemplo que ya existen, cada una en una caja
     distinta, y nace con los demás datos: «Empezar de cero» lo vuelve a sembrar. */
  function trabajaEn(persona, sede) { var m = C.miembro(persona); return !!m && (m.sedes === 'todas' || m.sedes.indexOf(sede) >= 0); }
  function sembrarOperacion() {
    var E = C.E, o = D.operacionRepetida, tope = C.medio(o.medio).porConfirmar, par = [], enSede = {};
    if (!E || E.operacionSembrada) return;
    E.operacionSembrada = true;
    // Las ventas de ese día cobradas con ese medio. En cada sede, la primera va a su primera caja y la segunda, a la segunda
    E.ventas.forEach(function (v) {
      var c = v.cobros[0];
      if (par.length === 2 || C.diasHasta(v.fecha) !== o.dia || v.anulada || v.devoluciones.length || v.cobros.length !== 1 || c.medio !== o.medio ||
        c.operacion || c.porConfirmar || (tope && c.monto >= C.regla(tope)) || !trabajaEn(v.vendedor, v.sede)) return;
      var caja = C.cajasDe(v.sede)[enSede[v.sede] || 0];
      if (!caja) return;
      enSede[v.sede] = (enSede[v.sede] || 0) + 1;
      par.push({ v: v, caja: caja.id });
    });
    if (par.length < 2) return;
    var f = C.dia(o.dia, o.volvio);
    par.forEach(function (x, i) {
      x.v.cobros[0].operacion = o.numero;
      x.v.historial.push({ fecha: f, texto: 'Se guardó sin internet y subió al volver la red. Su número de operación, el ' + o.numero + ', también está en la venta ' + par[1 - i].v.id + ': quedó en «Por resolver»', quien: x.v.vendedor });
    });
    (E.porResolver = E.porResolver || []).push({ id: 'pr-operacion-' + o.numero, tipo: 'operacion', fecha: f, medio: o.medio, operacion: o.numero,
      cobros: par.map(function (x) { return { venta: x.v.id, caja: x.caja, quien: x.v.vendedor, fecha: x.v.fecha, monto: x.v.cobros[0].monto }; }) });
    C.guardar();
  }
  var cargar0 = C.cargar;
  C.cargar = function () { var r = cargar0.apply(this, arguments); sembrarOperacion(); return r; };
  var reiniciar0 = C.reiniciar;
  C.reiniciar = function () { var antes = reiniciar0.apply(this, arguments); sembrarOperacion(); return antes; };

  function saludo() {
    var h = new Date(C.ahora()).getHours();
    return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
  }

  // Quién le debe es un dato sensible (RNF-PRI-05): lo ve quien tiene el permiso, y queda anotado
  function veDeuda() { return !C.veSensible || C.veSensible('deuda'); }
  /* Cada tarea sale de un permiso, nunca del nombre del rol: pagar a un proveedor la ve quien ve lo que el
     negocio debe; la mercadería que llega, quien la recibe; lo que debe un cliente, quien ve las deudas.
     Lo que se acaba lo ve todo el equipo. */
  function tareas() {
    var E = C.E, lista = [], vePagos = C.vePagos(), paga = !D.permisosPagos || C.yoPuedo(D.permisosPagos.pagar), recibe = C.yoPuedo('stock'), veDeben = veDeuda();
    E.compras.forEach(function (c) {
      var falta = C.porPagar(c), n = C.diasHasta(c.vence);
      if (vePagos && falta > 0 && n <= 7 && c.ingreso !== 'pendiente') {
        lista.push({ soles: falta, tono: n < 0 ? 'error' : 'aviso', icono: n < 0 ? 'alert' : 'clock',
          titulo: (paga ? 'Pague ' : 'Falta pagar ') + C.soles(falta) + ' a ' + C.proveedor(c.prov).nombre,
          texto: C.cuando(c.vence, 'Vence', 'Venció') + '. Es la compra ' + c.serie + '.',
          boton: '<a class="btn btn-2" href="#compra-' + c.id + '">' + (paga ? 'Pagar' : 'Ver') + '</a>' });
      }
      if (recibe && c.ingreso === 'pendiente' && !c.anulada) {
        lista.push({ soles: C.totalCompra(c), tono: '', icono: 'truck',
          titulo: 'Llega mercadería de ' + C.proveedor(c.prov).nombre,
          texto: C.prendas(C.prendasCompra(c)) + ', ' + (c.llega ? C.cuando(c.llega, 'llega', 'debió llegar') : 'sin fecha') + '. Al recibirla, confirme lo que llegó.',
          boton: '<a class="btn btn-2" href="#compra-' + c.id + '">Revisar</a>' });
      }
    });
    if (veDeben) E.ventas.forEach(function (v) {
      var falta = C.porCobrar(v);
      if (falta <= 0 || !v.vence) return;
      var n = C.diasHasta(v.vence);
      if (n > 7 || n < 0) return; // los vencidos están en «Por resolver»
      var cli = C.cliente(v.cliente);
      lista.push({ deuda: true, soles: falta, tono: n < 0 ? 'error' : '', icono: n < 0 ? 'alert' : 'hand-coins',
        titulo: cli.nombre + ' le debe ' + C.soles(falta),
        texto: C.cuando(v.vence, 'Vence', 'Venció') + '. Es la venta ' + v.id + '.',
        boton: '<button class="btn btn-2" data-accion="recordar" data-id="' + e(v.id) + '">' + C.ic('whatsapp') + 'Recordar</button>' });
    });
    var pocos = [];
    E.productos.forEach(function (p) {
      C.variantes(p).forEach(function (v) {
        var n = C.stockVar(p, v.clave);
        if (n <= D.pocoStock) pocos.push({ p: p, v: v, n: n });
      });
    });
    pocos.sort(function (a, b) { return a.n - b.n || b.p.precio - a.p.precio; });
    if (pocos.length) {
      var prod = {};
      pocos.forEach(function (x) { prod[x.p.id] = 1; });
      var uno = pocos.find(function (x) { return x.n > 0; }) || pocos[0];
      lista.push({ soles: 0, tono: 'aviso', icono: 'package',
        titulo: Object.keys(prod).length === 1 ? 'Se acaba 1 producto' : 'Se acaban ' + Object.keys(prod).length + ' productos',
        texto: uno.p.nombre + ', ' + C.etiquetaVariante(uno.p, uno.v.clave) + ': ' + (uno.n === 1 ? 'queda 1' : uno.n === 0 ? 'no queda ninguno' : 'quedan ' + uno.n) + '.',
        boton: '<button class="btn btn-2" data-accion="ver-pocos">Ver productos</button>' });
    }
    lista.sort(function (a, b) { return b.soles - a.soles; });
    return lista;
  }

  /* ---------- Por resolver (RF-VEN-11) ----------
     Todo lo que quedó pendiente, en un solo lugar: cobros que esperan
     confirmación, números de operación repetidos, ventas sin stock, notas sin
     completar, saldos vencidos y cierres con diferencia. Cada caso se resuelve
     con autor y motivo, y pasa al historial. Lo ve quien puede autorizar.
     Debajo van, en un renglón por tema, las cosas de las olas 2 a 4 que se
     deciden en su propia pantalla (vea «Lo que espera en otra pantalla»). */
  function veResolver() { return C.yoPuedo('autorizar'); }
  /* EX-27 (9-dic-2026, a pedido de la fundadora): dar por perdido un cobro que no llegó, un saldo que el cliente no va
     a pagar o la diferencia de un cierre pide la autorización de otra persona solo si el dueño prende esta regla en
     «Reglas de su tienda». De fábrica no se pide, como toda traba: queda igual a nombre de quien lo resolvió. Quien ya
     tiene el permiso que pide la regla no le pide nada a nadie. Por eso la regla no ofrece «del encargado»: «Por
     resolver» lo ve quien puede autorizar (veResolver), y esa opción no le pediría nada a nadie. Este archivo carga
     antes que pdv.js: por eso define sus opciones */
  var PIN_O_NO = [['autorizar-reservado', 'Con el PIN del dueño', 'Con el visto bueno del dueño'], ['no', 'No se pide, queda anotado']];
  C.sumarReglas('Cobros', [
    { id: 'dar-por-perdido', t: 'Dar por perdido un cobro o un saldo', d: 'Un pago que no llegó o un saldo que el cliente no va a pagar.', tipo: 'opcion', fabrica: 'no', propuesto: true, opciones: PIN_O_NO }
  ]);
  /* Lo que decide el dueño («decide» en el tipo del caso, como un aparato desconectado) no es una traba: cuida la cuenta
     y sus aparatos, y no se apaga (EX-27). Con el PIN prendido, quien no tiene ese permiso lo prepara y el dueño pone su
     PIN en persona. Con el PIN apagado no se autoriza tocando un nombre en la pantalla de otra persona: se decide desde
     la cuenta de quien tiene el permiso, y los demás ven el caso sin poder resolverlo */
  function soloLoVe(T) { return !!T.decide && !C.yoPuedo(T.decide) && !C.conPin('autoriza'); }
  function casos() {
    // Una nota guardada sin internet todavía no llegó: está solo en la caja que la anotó.
    // Un caso de un tipo que esta pantalla no conoce no se dibuja.
    var E = C.E, lista = (E.porResolver || []).filter(function (x) { return TIPOS[x.tipo] && !(x.tipo === 'nota' && x.subida === false); });
    if (veDeuda()) E.ventas.forEach(function (v) {
      var falta = C.porCobrar(v);
      if (falta > 0 && v.vence && C.diasHasta(v.vence) < 0) lista.push({ id: 'vencido-' + v.id, tipo: 'vencido', fecha: v.vence, venta: v.id, monto: falta });
    });
    return lista.sort(function (a, b) { return a.fecha - b.fecha; });
  }
  /* Cada tipo de caso: su ícono, su título, su texto y lo que se puede decidir.
     «nombre»: cómo se dice uno y varios, para juntarlos en un renglón. «suma»: el renglón
     que los junta dice cuánto suman en soles. «pide», «revisa», «monto» y «como»: lo que
     el caso pregunta además del motivo. */
  var TIPOS = {
    'por-confirmar': {
      icono: 'clock', tono: 'aviso', nombre: ['cobro por confirmar', 'cobros por confirmar'], suma: true,
      titulo: function (x) { var c = cobroDe(x); return 'Confirme un ' + C.medio(c ? c.medio : 'yape').nombre + ' de ' + C.soles(x.monto); },
      texto: function (x) { var c = cobroDe(x), v = C.venta(x.venta); return 'Venta ' + x.venta + ', la cobró ' + C.persona((v && v.cobro) || x.quien).corto + ' ' + cuandoFue(x.fecha) + (c && c.operacion ? ', operación ' + c.operacion : '') + '. Revise que llegó.'; },
      opciones: [['llego', 'Llegó: queda cobrado'], ['perdido', 'No llegó: darlo por perdido']],
      ejemplo: 'Por ejemplo: lo vi en el celular del negocio'
    },
    /* Dos cobros con el mismo número de operación (RF-VEN-06 y RF-VEN-11). Quien lo resuelve
       mira en la billetera cuántos pagos llegaron. Si llegaron los dos, uno se anotó mal: dice
       cuál y escribe el número correcto. Si llegó uno solo, dice cuál no llegó y ese cobro se
       da por perdido, sin tocar la venta (si lo autoriza alguien más lo dice la regla
       «Dar por perdido un cobro o un saldo»). */
    'operacion': {
      icono: 'copy', tono: 'error', nombre: ['número de operación repetido', 'números de operación repetidos'],
      titulo: function (x) { return 'Dos cobros por ' + C.medio(x.medio).nombre + ' con el mismo número de operación'; },
      texto: function (x) {
        return 'El ' + x.operacion + ' se anotó sin internet en dos ventas: ' + x.cobros.map(function (c) { return c.venta + ', de ' + C.soles(c.monto); }).join(', y ') +
          '. Mire en el celular del negocio cuántos pagos llegaron.';
      },
      opciones: [['dos', 'Llegaron los dos pagos: un número se anotó mal'], ['perdido', 'Llegó un solo pago: dar el otro por perdido']],
      ejemplo: 'Por ejemplo: en el celular del negocio hay dos pagos, uno termina en 43',
      pide: function (x, op, est) {
        return '<div class="campo"><span class="campo__rotulo" id="r-cual">' + (op === 'dos' ? '¿Cuál se anotó mal?' : '¿Cuál no llegó?') + '</span>' +
          '<div class="opciones opciones-regla" role="radiogroup" aria-labelledby="r-cual">' + x.cobros.map(function (c, i) {
            return '<button type="button" class="opcion opcion-alta" role="radio" aria-checked="' + (est.cual === i) + '" data-cual="' + i + '"><span class="prod__texto">' +
              '<b>' + C.soles(c.monto) + ', venta ' + e(c.venta) + '</b><span>' + e(C.lugar(c.caja).nombre) + ', ' + e(C.persona(c.quien).corto) + ', ' + cuandoFue(c.fecha) + '</span></span></button>';
          }).join('') + '</div><div class="campo__msg" id="res-cual-msg" aria-live="polite"></div></div>' +
          (op === 'dos' ? '<div class="campo"><label for="res-numero">Número de operación correcto</label>' +
            '<input class="control mono" id="res-numero" inputmode="numeric" maxlength="12" autocomplete="off" value="' + e(est.numero || '') + '">' +
            '<div class="campo__msg" id="res-numero-msg" aria-live="polite"></div>' +
            '<span class="campo__nota">El que sale en el aviso de ' + e(C.medio(x.medio).nombre) + ' de ese pago.</span></div>' : '');
      },
      // Lo mismo que al cobrar: el número va completo y no se repite en el negocio
      revisa: function (x, op, est) {
        if (est.cual == null) return { campo: 'cual', texto: op === 'dos' ? 'Elija cuál de los dos se anotó mal.' : 'Elija cuál de los dos no llegó.' };
        if (op !== 'dos') return null;
        var num = est.numero || '';
        if (!/^\d{4,12}$/.test(num)) return { campo: 'numero', texto: 'Escriba el número de operación que sale en el aviso de ' + C.medio(x.medio).nombre + '.' };
        if (num === x.operacion) return { campo: 'numero', texto: 'Ese es el número repetido. Escriba el que sale en el aviso de ese pago.' };
        var otra = C.E.ventas.find(function (v) { return v.cobros.some(function (c) { return c.medio === x.medio && c.operacion === num; }); });
        return otra ? { campo: 'numero', texto: 'Ese número ya se usó en la venta ' + otra.id + '. Revíselo en el aviso del pago.' } : null;
      },
      monto: function (x, est) { return x.cobros[est.cual].monto; },
      como: function (x, op, est) {
        var k = x.cobros[est.cual];
        return op === 'dos' ? 'Llegaron los dos pagos: el número de la venta ' + k.venta + ' es ' + est.numero
          : 'Llegó un solo pago: el de la venta ' + k.venta + ', de ' + C.soles(k.monto) + ', se dio por perdido';
      }
    },
    'sin-stock': {
      icono: 'package', tono: 'aviso', nombre: ['venta sin stock', 'ventas sin stock'],
      titulo: function (x) { return 'Se vendió sin stock: ' + x.texto; },
      texto: function (x) { return 'Venta ' + x.venta + ' en ' + C.sede(x.sede).nombre + ', de ' + C.persona(x.quien).corto + '. El sistema decía que no había.'; },
      opciones: [['habia', 'Sí había: corregir el stock'], ['contar', 'Lo reviso en el próximo conteo']],
      ejemplo: 'Por ejemplo: estaba en la vitrina sin contar'
    },
    'nota': {
      icono: 'pencil', tono: '', nombre: ['nota sin completar', 'notas sin completar'],
      titulo: function (x) { return 'Complete ' + C.tipoNota(x.nota).frase + ' anotado sin internet'; },
      texto: function (x) { return C.resumenNota(x) + '. Lo anotó ' + C.persona(x.quien).corto + ' ' + cuandoFue(x.fecha) + ', en la ' + C.lugar(x.caja).nombre.charAt(0).toLowerCase() + C.lugar(x.caja).nombre.slice(1) + (x.venta ? ', venta ' + x.venta : x.datos && x.datos.ventaDicha ? ', venta ' + x.datos.ventaDicha + ' según la nota' : '') + '.'; },
      opciones: [['hecho', 'Ya lo registré aparte'], ['descartar', 'No hace falta: descartarla']],
      ejemplo: 'Por ejemplo: ya registré el ingreso en la compra',
      extra: function (x) { return C.sePuedeCompletar(x) ? '<button class="btn btn-principal" data-accion="completar-nota" data-id="' + e(x.id) + '">Completar</button>' : ''; }
    },
    'vencido': {
      icono: 'alert', tono: 'error', nombre: ['saldo vencido', 'saldos vencidos'], suma: true,
      titulo: function (x) { return C.cliente(C.venta(x.venta).cliente).nombre + ' le debe ' + C.soles(x.monto); },
      texto: function (x) { var v = C.venta(x.venta); return C.cuando(v.vence, 'Vence', 'Venció') + '. Es la venta ' + v.id + '.'; },
      opciones: [['fecha', 'Le dio otra fecha: en 7 días'], ['perdido', 'No va a pagar: darlo por perdido']],
      ejemplo: 'Por ejemplo: me pidió una semana más',
      extra: function (x) { return '<button class="btn btn-2" data-accion="recordar" data-id="' + e(x.venta) + '">' + C.ic('whatsapp') + 'Recordar</button>'; }
    },
    // Un aparato marcado como perdido quiso subir lo que guardó sin internet (RF-NEG-08).
    // No se suma solo: lo decide el dueño. «decide»: el permiso que pide resolverlo.
    'aparato': {
      icono: 'smartphone', tono: 'aviso', decide: 'autorizar-reservado', nombre: ['aparato desconectado con ventas', 'aparatos desconectados con ventas'],
      titulo: function (x) { return 'Un aparato desconectado intentó subir ' + C.cuenta(x.ventas.length, 'venta', 'ventas'); },
      texto: function (x) {
        var total = x.ventas.reduce(function (a, v) { return a + v.lineas.reduce(function (b, l) { return b + l.cant * l.precio; }, 0); }, 0);
        var caja = C.lugar(x.caja).nombre, pri = x.ventas[0].fecha, ult = x.ventas[x.ventas.length - 1].fecha;
        var quienes = x.ventas.map(function (v) { return v.vendedor; }).filter(function (q, i, a) { return a.indexOf(q) === i; });
        var cuando = x.ventas.length === 1 ? cuandoFue(pri) : cuandoFue(pri).replace(/ a las .*/, '') + ', entre las ' + C.hora(pri) + ' y las ' + C.hora(ult);
        return '«' + x.aparato + '», de la ' + caja.charAt(0).toLowerCase() + caja.slice(1) + ', las guardó sin internet ' + cuando + '. ' +
          (x.ventas.length === 1 ? 'La vendió ' : 'Las vendió ') + quienes.map(function (q) { return C.persona(q).corto; }).join(' y ') + ', por ' + C.soles(total) + (x.ventas.length === 1 ? '' : ' en total') +
          '. Todavía no suman a sus ventas ni a su stock.';
      },
      opciones: [['sumar', 'Son ventas de verdad: sumarlas'], ['no', 'No las reconozco: no sumarlas']],
      ejemplo: 'Por ejemplo: Lucía me confirmó que las hizo antes del robo'
    },
    'cierre': {
      icono: 'calculator', tono: 'error', nombre: ['cierre de caja con diferencia', 'cierres de caja con diferencia'],
      titulo: function (x) { return C.lugar(x.caja).nombre + ': ' + (x.monto < 0 ? 'faltaron ' : 'sobraron ') + C.soles(Math.abs(x.monto)); },
      texto: function (x) { return 'Cerró ' + C.persona(x.quien).corto + ' ' + cuandoFue(x.fecha) + (x.texto ? '. Dijo: «' + x.texto + '»' : '') + '.'; },
      opciones: [['aclarado', 'Se aclaró'], ['perdido', 'Se da por perdido']],
      ejemplo: 'Por ejemplo: era un vuelto mal dado'
    }
  };
  // «hoy a las 11:42», «ayer a las 18:40», «el 01/12/26 a las 10:05»
  function cuandoFue(ms) { var n = C.diasHasta(ms); return (n === 0 ? 'hoy' : n === -1 ? 'ayer' : 'el ' + C.fecha(ms)) + ' a las ' + C.hora(ms); }
  function cobroDe(x) { var v = C.venta(x.venta); return v && v.cobros.find(function (c) { return c.porConfirmar; }); }

  /* ---------- Lo que espera en otra pantalla (olas 2 a 4) ----------
     Comprobantes que SUNAT rechazó o que faltan enviar, separaciones vencidas, conteos
     por aprobar, pedidos nuevos y traslados en camino. No se resuelven aquí: cada uno
     se decide en su pantalla, donde quedan el autor y el motivo. Va un renglón por tema,
     con cuántos hay, como «Se acaban 8 productos»: lleva a la ficha si es uno y a la
     lista si son varios, así la lista no crece con cada uno. Cada módulo dice qué
     espera: si no está cargado, o el plan no trae su pantalla, su renglón no sale. */
  function abre(ruta) { return !(C.rutaSinPlan && C.rutaSinPlan(ruta)); }
  // Lo que avisa un módulo sale si su pantalla se abre: su plan la trae, el módulo está prendido y el rol la abre
  function deModulo(l) {
    return (l || []).filter(function (a) { return a && a.ruta && abre(a.ruta) && !(C.moduloApagado && C.moduloApagado(a.ruta)) && !(C.rutaSinPermiso && C.rutaSinPermiso(a.ruta)); });
  }
  function elPrimero(lista, fecha) { return lista.slice().sort(function (a, b) { return fecha(a) - fecha(b); })[0]; }
  // Si la regla de la tienda pide un permiso que la persona no tiene, el renglón dice quién pone su PIN
  function conPin(regla) { var v = C.regla(regla), d = v && C.permisoDef(v); return d && !C.yoPuedo(v) ? ' Lo autoriza ' + d.quien + (C.conPin('autoriza') ? ' con su PIN.' : '.') : ''; }
  function otras() {
    var r = [], yo = C.E.sesion.persona;
    // Ola 2, emitir.js: lo que SUNAT rechazó y lo que se hizo sin internet y falta enviar
    if (C.resumenSunat && abre('comprobantes')) {
      var s = C.resumenSunat(), rech = s.rechazados, pend = s.pendientes;
      if (rech || pend) r.push({ icono: 'file-text', tono: rech ? 'error' : 'aviso', ruta: 'comprobantes', verbo: 'Ver comprobantes',
        titulo: rech ? 'SUNAT rechazó ' + C.cuenta(rech, 'comprobante', 'comprobantes') + (pend ? (pend === 1 ? ' y falta enviar 1' : ' y faltan enviar ' + C.numero(pend)) : '')
          : pend === 1 ? 'Falta enviar 1 comprobante a SUNAT' : 'Faltan enviar ' + C.numero(pend) + ' comprobantes a SUNAT',
        texto: (rech ? (rech === 1 ? 'El rechazado no vale hasta que lo corrija.' : 'Los rechazados no valen hasta que los corrija.')
          : (pend === 1 ? 'Se hizo sin internet. Sale solo' : 'Se hicieron sin internet. Salen solos') + ' cuando vuelva.') +
          // Lo que está cerca del plazo de SUNAT se dice aquí; lo que está en cola sale solo y no se muestra
          (s.cercaPlazo ? ' ' + C.cuenta(s.cercaPlazo, 'está', 'están') + ' cerca del plazo de SUNAT.' : '') });
    }
    // Ola 3, tienda.js: separaciones que vencieron y esperan que alguien decida el adelanto
    if (C.separacionesPorDecidir && abre('separaciones')) {
      var sp = C.separacionesPorDecidir(), s0 = sp.length && elPrimero(sp, function (k) { return k.vence; });
      var adelanto = function (k) { return k.pagos.reduce(function (a, p) { return a + p.monto; }, 0); };
      if (sp.length === 1) r.push({ icono: 'hand-coins', tono: 'error', ruta: 'separacion-' + s0.id, verbo: 'Decidir',
        titulo: 'Decida el adelanto de ' + C.cliente(s0.cliente).nombre,
        texto: 'Su separación ' + C.cuando(s0.vence, 'vence', 'venció') + ' y dejó ' + C.soles(adelanto(s0)) + '.' + conPin('separar-decide') });
      else if (sp.length) r.push({ icono: 'hand-coins', tono: 'error', ruta: 'separaciones', verbo: 'Ver separaciones',
        titulo: 'Decida el adelanto de ' + C.numero(sp.length) + ' separaciones vencidas',
        texto: 'Suman ' + C.soles(sp.reduce(function (a, k) { return a + adelanto(k); }, 0)) + '. La más antigua ' + C.cuando(s0.vence, 'vence', 'venció') + '.' + conPin('separar-decide') });
    }
    // Ola 3, tienda.js: conteos terminados que esperan que alguien apruebe sus diferencias. Si lo aprueba otra persona
    // lo dice la regla «conteo-aprueba»: apagada (así viene, EX-27), quien contó aprueba lo suyo
    if (C.conteosPorAprobar && abre('conteos')) {
      var ct = C.conteosPorAprobar(), fin = function (k) { return k.fin || k.inicio; }, k0 = ct.length && elPrimero(ct, fin);
      var ajeno = k0 && k0.quien === yo && C.regla('conteo-aprueba') !== 'no';
      if (ct.length === 1) r.push({ icono: 'calculator', tono: 'aviso', ruta: 'conteo-' + k0.id, verbo: 'Revisar',
        titulo: ajeno ? 'Su conteo de ' + C.sede(k0.sede).nombre + ' espera aprobación' : k0.quien === yo ? 'Apruebe su conteo de ' + C.sede(k0.sede).nombre : 'Apruebe el conteo de ' + C.persona(k0.quien).corto + ' en ' + C.sede(k0.sede).nombre,
        texto: ajeno ? 'Lo aprueba otra persona' + (C.conPin('autoriza') ? ' con su PIN' : '') + '. El stock no cambia hasta entonces.'
          : 'Lo terminó ' + cuandoFue(fin(k0)) + '. El stock no cambia hasta que lo apruebe.' + conPin('conteo-aprueba') });
      else if (ct.length) r.push({ icono: 'calculator', tono: 'aviso', ruta: 'conteos', verbo: 'Ver conteos',
        titulo: 'Apruebe ' + C.numero(ct.length) + ' conteos',
        texto: 'El más antiguo se terminó ' + cuandoFue(fin(k0)) + '. El stock no cambia hasta que los apruebe.' + conPin('conteo-aprueba') });
    }
    // productos.js: ajustes de stock propuestos que esperan a otra persona (RF-CAT-08, RF-NEG-05)
    if (C.ajustesPorAprobar) {
      var aj = C.ajustesPorAprobar().filter(function (a) { return C.puedoAprobarAjuste(a); }), a0 = aj.length && elPrimero(aj, function (a) { return a.fecha; });
      if (aj.length) r.push({ icono: 'clock', tono: 'aviso', ruta: 'stock-ajustes', verbo: 'Revisar',
        // Lo que uno mismo propuso se aprueba o se retira, no se rechaza: lo ve quien ajusta sin esperar a otro (EX-27)
        titulo: aj.length === 1 ? (a0.quien === yo ? 'Apruebe o retire su ajuste de stock' : 'Apruebe o rechace un ajuste de stock de ' + C.persona(a0.quien).corto) : 'Apruebe o rechace ' + C.numero(aj.length) + ' ajustes de stock',
        texto: (aj.length === 1 ? C.textoAjustePropuesto(a0) + '. ' : 'El más antiguo se propuso ' + cuandoFue(a0.fecha) + '. ') + 'El stock no cambia hasta que lo resuelva.' });
    }
    /* Ola 4, canales.js: todavía no expone una función que diga qué espera. Se lee su estado
       con «C.ola4()» y las mismas dos condiciones de sus pantallas: un pedido en su primer
       estado no tiene respuesta, y un traslado en camino lo recibe quien tiene el permiso. */
    var o4 = C.ola4 ? C.ola4() : null;
    if (o4 && D.estadosPedido && abre('pedidos')) {
      // Los que pasaron el tope sin respuesta ya salen en rojo con C.avisosClientes (canales.js), si la persona los ve: aquí no se repiten
      var tarde = C.pedidoSinAtender && C.avisosClientes && C.avisosClientes().some(function (a) { return /^pedidos?-tarde/.test(a.id || ''); });
      var nuevos = o4.pedidos.filter(function (p) { var s = tarde && C.pedidoSinAtender(p); return p.estado === D.estadosPedido[0].id && !(s && s.pasa); }), p0 = nuevos.length && elPrimero(nuevos, function (p) { return p.fecha; });
      var canal = p0 && ((D.canalesPedido || []).find(function (c) { return c.id === p0.canal; }) || { nombre: 'sus canales' }).nombre;
      if (nuevos.length === 1) r.push({ icono: 'inbox', tono: 'aviso', ruta: 'pedido-' + p0.id, verbo: 'Atender',
        titulo: 'Responda un pedido nuevo', texto: 'Llegó ' + cuandoFue(p0.fecha) + ' por ' + canal + '.' });
      else if (nuevos.length) r.push({ icono: 'inbox', tono: 'aviso', ruta: 'pedidos', verbo: 'Ver pedidos',
        titulo: 'Responda ' + C.numero(nuevos.length) + ' pedidos nuevos', texto: 'El más antiguo llegó ' + cuandoFue(p0.fecha) + ' por ' + canal + '.' });
    }
    if (o4 && D.recibirTraslado && C.yoPuedo(D.recibirTraslado.permiso) && abre('traslados')) {
      var cam = o4.traslados.filter(function (t) { return t.estado === 'camino'; }), salio = function (t) { return (t.envio || t.preparo).fecha; }, t0 = cam.length && elPrimero(cam, salio);
      var lugar = function (id) { return C.o4 && C.o4.nombreLugar ? C.o4.nombreLugar(id) : C.sede(id).nombre; };
      if (cam.length === 1) r.push({ icono: 'truck', tono: '', ruta: 'traslado-' + t0.id, verbo: 'Recibir',
        titulo: 'Viene un traslado a ' + lugar(t0.a), texto: 'Salió de ' + lugar(t0.de) + ' ' + cuandoFue(salio(t0)) + '. Al llegar, cuente las prendas.' });
      else if (cam.length) r.push({ icono: 'truck', tono: '', ruta: 'traslados', verbo: 'Ver traslados',
        titulo: 'Vienen ' + C.numero(cam.length) + ' traslados en camino', texto: 'El más antiguo salió de ' + lugar(t0.de) + ' ' + cuandoFue(salio(t0)) + '. Al llegar, cuente las prendas.' });
    }
    var orden = ['error', 'aviso', ''];
    /* Los módulos nuevos (propuesta): cada uno dice qué espera con su función de D.avisosDeModulos,
       ya filtrado por permiso. No sale lo de un módulo apagado ni lo que el plan no trae. De cada
       módulo salen los más graves, hasta D.avisosPorModulo, para que la lista no crezca. */
    (D.avisosDeModulos || []).forEach(function (n) {
      var l = [];
      if (typeof C[n] === 'function') { try { l = C[n]() || []; } catch (err) { l = []; } }
      l = deModulo(l).sort(function (a, b) { return orden.indexOf(a.tono || '') - orden.indexOf(b.tono || ''); });
      l.slice(0, D.avisosPorModulo).forEach(function (a, i) {
        var mas = i === D.avisosPorModulo - 1 ? l.length - D.avisosPorModulo : 0;
        r.push({ icono: a.icono || 'info', tono: a.tono || '', ruta: a.ruta, verbo: a.boton || 'Ver', titulo: a.titulo,
          texto: a.texto + (mas > 0 ? ' Hay ' + C.cuenta(mas, 'aviso más', 'avisos más') +
            // La frase nombra «esa pantalla» solo si los que faltan están ahí
            (l.slice(D.avisosPorModulo).every(function (x) { return x.ruta === a.ruta; }) ? ' en esa pantalla.' : ' del mismo tema en otras pantallas.') : '') });
      });
    });
    // Lo más grave, arriba
    return r.sort(function (a, b) { return orden.indexOf(a.tono) - orden.indexOf(b.tono); });
  }

  /* ---------- Avisos para el dueño ----------
     Lo que no se bloquea pero alguien tiene que saber: abrir más cajas que las
     del plan (RF-PLA-02) y lo que no cabe en el régimen (RF-TRI-05). Quién los
     ve lo deciden el permiso y la regla; «Entendido» lo guarda hasta que cambie. */
  function avisos() {
    var E = C.E, r = [], leidos = E.avisosLeidos || {};
    if (C.yoPuedo('ajustes')) (E.cupoAvisos || []).filter(function (a) { return C.diasHasta(a.fecha) === 0; }).forEach(function (a) {
      r.push({ id: 'cupo-' + a.fecha, icono: 'banknote', tono: 'aviso',
        titulo: 'Hoy tuvo ' + C.cuenta(a.abiertas, 'caja abierta', 'cajas abiertas') + ' a la vez y su plan incluye ' + a.cupo,
        texto: C.persona(a.quien).corto + ' abrió la ' + C.lugar(a.caja).nombre.charAt(0).toLowerCase() + C.lugar(a.caja).nombre.slice(1) + ' a las ' + C.hora(a.fecha) + '. La dejamos abrir: no cortamos ni cobramos nada por nuestra cuenta.',
        boton: '<a class="btn btn-2" href="#ajustes-plan">Ver su plan</a>' });
    });
    // La tienda que se va tiene unos días para descargar todo (RF-DAT-03)
    if (E.salida && C.yoPuedo('exportar')) r.push({ id: 'salida-' + E.salida.desde, icono: 'log-out', tono: 'aviso',
      titulo: 'Su negocio se va de Coddvisor el ' + C.fecha(E.salida.hasta),
      texto: 'Hasta esa fecha puede descargar todo, las veces que quiera. Después solo quedan cifras sin nombres.',
      boton: '<a class="btn btn-2" href="#ajustes-datos">Descargar sus datos</a>' });
    if (C.meLlegaRegimen()) C.avisosRegimen().forEach(function (a) {
      r.push({ id: a.id, icono: a.icono, tono: 'aviso', titulo: a.titulo, texto: a.texto, boton: '<a class="btn btn-2" href="#ajustes-negocio">Ver su régimen</a>' });
    });
    // Quien no ve «Por resolver» igual recibe lo que los módulos le avisan, como la respuesta a su pedido (propuesta)
    if (!veResolver()) (D.avisosDeModulos || []).forEach(function (n) {
      var l = [];
      if (typeof C[n] === 'function') { try { l = C[n]() || []; } catch (err) { l = []; } }
      deModulo(l).slice(0, D.avisosPorModulo).forEach(function (a) {
        r.push({ id: a.id || n + '-' + a.ruta, icono: a.icono || 'info', tono: a.tono || '', titulo: a.titulo, texto: a.texto,
          boton: '<a class="btn btn-2" href="#' + e(a.ruta) + '">' + e(a.boton || 'Ver') + '</a>' });
      });
    });
    // Lo más grave, arriba, como en «Por resolver»
    var orden = ['error', 'aviso', ''];
    r.sort(function (a, b) { return orden.indexOf(a.tono || '') - orden.indexOf(b.tono || ''); });
    return r.filter(function (a) { return !leidos[a.id]; });
  }
  function avisosHTML() {
    var lista = avisos();
    if (!lista.length) return '';
    return '<section class="bloque" aria-labelledby="t-avisos"><h2 id="t-avisos">Avisos</h2><div class="tarjeta-plana tareas">' + lista.map(function (a) {
      return '<div class="tarea"><span class="tarea__ico tono-' + a.tono + '">' + C.ic(a.icono) + '</span>' +
        '<div class="tarea__texto"><b>' + e(a.titulo) + '</b><span class="medio chico">' + C.sinCorte(e(a.texto)) + '</span></div>' +
        '<span class="tarea__botones">' + a.boton + '<button class="btn btn-2" data-accion="aviso-leido" data-id="' + e(a.id) + '">Entendido</button></span></div>';
    }).join('') + '</div></section>';
  }
  C.acciones['aviso-leido'] = function (el) {
    var E = C.E, id = el.dataset.id;
    (E.avisosLeidos = E.avisosLeidos || {})[id] = C.ahora();
    C.guardar(); C.resolver();
    C.aviso('Listo. Si vuelve a pasar, le avisamos otra vez.', { icono: 'check', boton: 'Deshacer', fn: function () { delete E.avisosLeidos[id]; C.guardar(); C.resolver(); } });
  };

  // Un caso: se resuelve aquí. «dentro»: va debajo del renglón que junta los de su tipo, sin repetir el ícono.
  // El botón dice lo que hace: «Ver» para quien solo lo ve (soloLoVe)
  function casoHTML(x, dentro) {
    var T = TIPOS[x.tipo];
    return '<div class="tarea' + (dentro ? ' b2-dentro' : '') + '">' + (dentro ? '' : '<span class="tarea__ico' + (T.tono ? ' tono-' + T.tono : '') + '">' + C.ic(T.icono) + '</span>') +
      '<div class="tarea__texto"><b>' + e(T.titulo(x)) + '</b><span class="medio chico">' + C.sinCorte(e(T.texto(x))) + '</span></div>' +
      '<span class="tarea__botones">' + (T.extra ? T.extra(x) : '') + '<button class="btn btn-2" data-accion="resolver-caso" data-id="' + e(x.id) + '">' + (soloLoVe(T) ? 'Ver' : 'Resolver') + '</button></span></div>';
  }
  /* Con varios casos del mismo tipo, van juntos en un renglón que dice cuántos son y, si
     llevan monto, cuánto suman; se abre para resolverlos uno por uno. Así la lista no se
     vuelve un muro. Desde cuántos se juntan es un dato. */
  var abiertos = {};
  function grupoHTML(tipo, g) {
    var T = TIPOS[tipo], abierto = !!abiertos[tipo], suma = T.suma ? g.reduce(function (a, x) { return a + Math.abs(x.monto || 0); }, 0) : 0;
    return '<div class="tarea"><span class="tarea__ico' + (T.tono ? ' tono-' + T.tono : '') + '">' + C.ic(T.icono) + '</span>' +
      '<div class="tarea__texto"><b>' + e(C.cuenta(g.length, T.nombre[0], T.nombre[1]) + (suma ? ': ' + C.soles(suma) : '')) + '</b>' +
      '<span class="medio chico">' + C.sinCorte(e('El más antiguo: ' + T.titulo(g[0]) + '.')) + '</span></div>' +
      '<span class="tarea__botones"><button class="btn btn-2" data-accion="abrir-grupo" data-tipo="' + e(tipo) + '" aria-expanded="' + abierto + '">' +
      C.ic(abierto ? 'chevron-up' : 'chevron-down') + (abierto ? 'Ocultar' : 'Mostrar') + '</button></span></div>';
  }
  // Lo que espera en otra pantalla: todo el renglón es el enlace
  function otraHTML(o) {
    return '<a class="tarea b2-enlace" href="#' + e(o.ruta) + '"><span class="tarea__ico' + (o.tono ? ' tono-' + o.tono : '') + '">' + C.ic(o.icono) + '</span>' +
      '<span class="tarea__texto"><b>' + e(o.titulo) + '</b><span class="medio chico">' + C.sinCorte(e(o.texto)) + '</span></span>' +
      '<span class="b2-enlace__fin"><span class="solo-compu">' + e(o.verbo) + '</span>' + C.ic('chevron-right', 'ic-16') + '</span></a>';
  }
  function casosHTML() {
    var lista = casos(), porTipo = {}, ya = {}, filas = [];
    lista.forEach(function (x) { (porTipo[x.tipo] = porTipo[x.tipo] || []).push(x); });
    lista.forEach(function (x) {
      var g = porTipo[x.tipo];
      if (g.length < D.resolverJuntaDesde) { filas.push(casoHTML(x)); return; }
      if (ya[x.tipo]) return;
      ya[x.tipo] = true;
      filas.push(grupoHTML(x.tipo, g));
      if (abiertos[x.tipo]) g.forEach(function (k) { filas.push(casoHTML(k, true)); });
    });
    // Lo que espera en otra pantalla, lo más urgente primero. Si son muchos avisos, el resto se abre con un toque
    var o = otras(), max = D.inicioOtrasMax, muchos = o.length > max + 1, corta = muchos && !abiertos._otras;
    filas = filas.concat((corta ? o.slice(0, max) : o).map(otraHTML));
    if (muchos) filas.push('<div class="tarea"><span class="tarea__ico">' + C.ic('list') + '</span>' +
      '<div class="tarea__texto"><b>' + e(corta ? 'Hay ' + C.cuenta(o.length - max, 'aviso más', 'avisos más') : 'Estos son todos sus avisos') + '</b>' +
      '<span class="medio chico">' + (corta ? 'Primero va lo más urgente.' : 'Cada uno lo lleva a la pantalla donde se resuelve.') + '</span></div>' +
      '<span class="tarea__botones"><button class="btn btn-2" data-accion="abrir-grupo" data-tipo="_otras" aria-expanded="' + !corta + '">' +
      C.ic(corta ? 'chevron-down' : 'chevron-up') + (corta ? 'Ver todos' : 'Ver menos') + '</button></span></div>');
    return filas.length ? filas.join('') : C.vacio({ icono: 'circle-check', titulo: 'Nada por resolver', texto: 'Cuando una venta, un cobro o una caja quede pendiente, aparece aquí.' });
  }
  function porResolverHTML() {
    if (!veResolver()) return '';
    var hechos = (C.E.resueltos || []).length;
    return '<section class="bloque" aria-labelledby="t-resolver"><div class="bloque__enc"><h2 id="t-resolver">Por resolver</h2>' +
      (hechos ? '<button class="enlace chico" data-accion="ver-resueltos">Ver lo resuelto (' + hechos + ')</button>' : '') + '</div>' +
      '<div class="tarjeta-plana tareas" id="casos-resolver">' + casosHTML() + '</div></section>';
  }
  // Abrir o cerrar un grupo no vuelve a pintar la pantalla: la lista se queda donde estaba
  C.acciones['abrir-grupo'] = function (el) {
    var tipo = el.dataset.tipo, caja = document.getElementById('casos-resolver');
    abiertos[tipo] = !abiertos[tipo];
    caja.innerHTML = casosHTML();
    var b = caja.querySelector('[data-accion="abrir-grupo"][data-tipo="' + tipo + '"]');
    if (b) b.focus();
  };
  C.acciones['resolver-caso'] = function (el) {
    var x = casos().find(function (k) { return k.id === el.dataset.id; }), T = TIPOS[x.tipo], op = T.opciones[0][0];
    var cabeza = '<div class="tarea" style="padding:0"><span class="tarea__ico' + (T.tono ? ' tono-' + T.tono : '') + '">' + C.ic(T.icono) + '</span><div class="tarea__texto"><b>' + e(T.titulo(x)) + '</b><span class="medio chico">' + e(T.texto(x)) + '</span></div></div>';
    // Quien solo lo ve: el caso y quién lo decide. Sin nada que llenar ni «Resolver», y sin tocar el nombre de nadie
    if (soloLoVe(T)) {
      C.panel({ titulo: 'Por resolver', html: cabeza + '<p class="aviso info" id="res-pin">' + C.ic('lock', 'ic-16') + '<span>' +
        e('Esto lo decide ' + C.permisoDef(T.decide).quien + ', desde su propia cuenta. Usted puede verlo y avisarle.') + '</span></p>' });
      return;
    }
    // «est»: lo que el caso pregunta además del motivo, como qué cobro y qué número
    var est = {};
    C.panel({
      titulo: 'Resolver',
      html: cabeza +
        '<div class="campo"><span class="campo__rotulo" id="r-res">¿Qué pasó?</span><div class="opciones opciones-regla" role="radiogroup" aria-labelledby="r-res">' + T.opciones.map(function (o, i) {
          return '<button type="button" class="opcion opcion-alta" role="radio" aria-checked="' + (i === 0) + '" data-op="' + o[0] + '">' + e(o[1]) + '</button>';
        }).join('') + '</div></div>' +
        (T.pide ? '<div class="b2-pide" id="res-pide"></div>' : '') +
        '<div class="campo"><label for="res-motivo">Motivo</label><input class="control" id="res-motivo" placeholder="' + e(T.ejemplo) + '"><div class="campo__msg" id="res-motivo-msg" aria-live="polite"></div>' +
        '<span class="campo__nota">Queda en el historial con su nombre y la hora.</span></div>' +
        '<p class="suave chico" id="res-pin"></p>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="ok-res">' + C.ic('check') + 'Resolver</button>',
      alMontar: function (p) {
        var pin = p.querySelector('#res-pin'), caja = p.querySelector('#res-pide');
        // Lo que pide resolverlo: el permiso del tipo («decide»), o para dar algo por perdido, lo que diga la regla «Dar
        // por perdido un cobro o un saldo» (de fábrica nada: EX-27)
        var perdido = function () { var v = C.regla('dar-por-perdido'); return v && v !== 'no' ? v : null; };
        var pide = function () { return T.decide || (op === 'perdido' ? perdido() : null); };
        var nota = function () { var v = pide(), d = v && C.permisoDef(v); pin.textContent = v && !C.yoPuedo(v) ? (T.decide ? 'Esto lo decide el dueño' : 'Dar por perdido lo autoriza ' + (d ? d.quien : 'el dueño')) + (C.conPin('autoriza') ? ' con su PIN.' : '.') : ''; };
        var pintar = function () { if (caja) caja.innerHTML = T.pide(x, op, est); };
        var error = function (campo, texto) {
          var c = p.querySelector('#res-' + campo), m = p.querySelector('#res-' + campo + '-msg');
          if (c) c.setAttribute('aria-invalid', String(!!texto));
          if (m) m.innerHTML = texto ? '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(texto) + '</span></p>' : '';
        };
        p.addEventListener('click', function (ev) {
          var k = ev.target.closest('[data-cual]');
          if (k) {
            est.cual = +k.dataset.cual;
            p.querySelectorAll('[data-cual]').forEach(function (y) { y.setAttribute('aria-checked', String(y === k)); });
            error('cual', '');
            return;
          }
          var b = ev.target.closest('[data-op]'); if (!b) return;
          op = b.dataset.op;
          p.querySelectorAll('[data-op]').forEach(function (k) { k.setAttribute('aria-checked', String(k === b)); });
          pintar(); nota();
        });
        p.addEventListener('input', function (ev) {
          if (ev.target.id !== 'res-numero') return;
          est.numero = ev.target.value = ev.target.value.replace(/\D/g, '');
          error('numero', '');
        });
        pintar(); nota();
        p.querySelector('#ok-res').addEventListener('click', function () {
          var mal = T.revisa ? T.revisa(x, op, est) : null;
          if (mal) {
            error(mal.campo, mal.texto);
            var donde = p.querySelector('#res-' + mal.campo) || p.querySelector('[data-' + mal.campo + ']');
            if (donde) donde.focus();
            return;
          }
          var inp = p.querySelector('#res-motivo'), motivo = inp.value.trim();
          if (!motivo) { error('motivo', 'Escriba el motivo. Queda en el historial.'); inp.focus(); return; }
          var monto = T.monto ? T.monto(x, est) : x.monto;
          var seguir = function (autorizo) { resolver(x, op, motivo, autorizo, est); };
          if (pide() && !C.yoPuedo(pide())) C.autorizar({ accion: T.decide ? 'decidir qué pasa con estas ventas' : 'dar por perdido ' + C.soles(Math.abs(monto || 0)), porque: T.decide ? 'Lo decide el dueño.' : 'Dar algo por perdido lo decide ' + C.permisoDef(pide()).quien + '.', valor: pide(), quien: C.E.sesion.persona, alOk: seguir });
          else seguir(null);
        });
      }
    });
  };
  function resolver(x, op, motivo, autorizo, est) {
    var E = C.E, antes = C.copia(E), f = C.ahora(), quien = E.sesion.persona, T = TIPOS[x.tipo];
    var texto = T.como ? T.como(x, op, est) : T.opciones.find(function (o) { return o[0] === op; })[1];
    var v = x.venta ? C.venta(x.venta) : null, aviso = 'Resuelto. Quedó en el historial.';
    if (x.tipo === 'por-confirmar') {
      var c = cobroDe(x);
      if (op === 'llego') { if (c) { delete c.porConfirmar; c.confirmo = quien; } v.historial.push({ fecha: f, texto: 'Confirmó que llegó el ' + C.medio(c ? c.medio : 'yape').nombre + ': ' + motivo, quien: quien }); }
      else {
        // La venta no se toca: queda un hecho de tesorería con autor, motivo y autorización
        if (c) { delete c.porConfirmar; E.dinero.mov.push({ tipo: 'ajuste', texto: 'Cobro que no llegó', fecha: f, lugar: C.lugarDe(c.medio, v.sede), monto: -c.monto, nota: 'No llegó el cobro de la venta ' + v.id + ': ' + motivo, quien: quien }); }
        aviso = 'Lo dio por perdido. Ya se ve en «Cajas y su dinero».';
      }
    } else if (x.tipo === 'sin-stock' && op === 'habia') {
      var p = C.producto(x.p), s = p.stock[x.v] = p.stock[x.v] || {};
      if ((s[x.sede] || 0) < 0) s[x.sede] = 0;
      aviso = 'Corrigió el stock de ' + x.texto + '.';
    } else if (x.tipo === 'aparato') {
      if (op === 'sumar') {
        // Entran como ventas de su día, con su número, y bajan el stock de la sede
        x.ventas.forEach(function (a) {
          var nv = C.nuevaVentaBase({ comp: a.comp, fecha: a.fecha, cliente: 'publico', vendedor: a.vendedor, sede: x.sede, lineas: C.copia(a.lineas) });
          if (E.contadores[a.comp] == null) E.contadores[a.comp] = 1;
          nv.numero = E.contadores[a.comp]++; nv.id = C.numeroVenta(nv); nv.caja = x.caja; nv.cobro = a.vendedor;
          var t = C.totalVenta(nv);
          nv.cobros = [{ medio: 'efectivo', monto: t, fecha: a.fecha }];
          nv.historial.push({ fecha: f, texto: 'Llegó tarde desde «' + x.aparato + '», que estaba marcado como perdido. Se sumó: ' + motivo + (autorizo ? '. Autorizó ' + C.persona(autorizo).nombre : ''), quien: quien });
          nv.lineas.forEach(function (l) { var p = C.producto(l.p); if (p.stock[l.v]) p.stock[l.v][x.sede] = (p.stock[l.v][x.sede] || 0) - l.cant; });
          E.ventas.push(nv);
        });
        aviso = 'Se sumaron ' + C.cuenta(x.ventas.length, 'venta', 'ventas') + ' y su stock ya bajó.';
      } else aviso = 'No se sumaron. Quedaron anotadas con su motivo.';
    } else if (x.tipo === 'vencido') {
      if (op === 'fecha') { v.vence = C.dia(7, '23:59'); v.historial.push({ fecha: f, texto: 'Nueva fecha de pago, el ' + C.fecha(v.vence) + ': ' + motivo, quien: quien }); aviso = 'Anotamos la nueva fecha. Le recordamos un día antes.'; }
      else { v.perdido = { monto: x.monto, fecha: f, quien: quien, motivo: motivo, autorizo: autorizo }; v.historial.push({ fecha: f, texto: 'Saldo de ' + C.soles(x.monto) + ' dado por perdido: ' + motivo, quien: quien }); aviso = 'Dio el saldo por perdido. Ya no figura en lo que le deben.'; }
    } else if (x.tipo === 'operacion') {
      var k = x.cobros[est.cual], otro = x.cobros[1 - est.cual], vk = C.venta(k.venta), medio = C.medio(x.medio).nombre;
      var ck = vk.cobros.find(function (c) { return c.medio === x.medio && c.operacion === x.operacion; });
      if (op === 'dos') {
        // El cobro guarda el número que decía antes y la venta lo cuenta en su historial
        if (ck) { ck.operacionAntes = ck.operacion; ck.operacion = est.numero; }
        vk.historial.push({ fecha: f, texto: 'Corrigió el número de operación del ' + medio + ': decía ' + x.operacion + ' y es ' + est.numero + '. ' + motivo, quien: quien });
        aviso = 'Corrigió el número. Los dos cobros quedan cobrados.';
      } else {
        // Como un cobro que no llegó: la venta no se toca y queda un hecho de tesorería con autor, motivo y autorización
        E.dinero.mov.push({ tipo: 'ajuste', texto: 'Cobro que no llegó', fecha: f, lugar: C.lugarDe(x.medio, vk.sede), monto: -k.monto, nota: 'No llegó el ' + medio + ' de la venta ' + vk.id + ': tenía el mismo número de operación que la venta ' + otro.venta + '. ' + motivo, quien: quien });
        aviso = 'Dio por perdido el cobro de ' + C.soles(k.monto) + '. Ya se ve en «Cajas y su dinero».';
      }
    }
    E.porResolver = (E.porResolver || []).filter(function (k) { return k.id !== x.id; });
    (E.resueltos = E.resueltos || []).unshift(Object.assign({}, x, { titulo: T.titulo(x), resuelto: { como: texto, motivo: motivo, quien: quien, fecha: f, autorizo: autorizo } }));
    C.guardar(); C.cerrarTodo(); C.resolver();
    C.aviso(aviso, { icono: 'circle-check', boton: 'Deshacer', fn: function () {
      Object.keys(E).forEach(function (k) { delete E[k]; }); Object.assign(E, antes); C.guardar(); C.resolver();
    } });
  }
  C.acciones['ver-resueltos'] = function () {
    C.panel({
      titulo: 'Lo resuelto',
      html: '<div class="lista-simple">' + (C.E.resueltos || []).map(function (r) {
        return '<div class="fila-ajuste"><span class="fila-ajuste__texto"><b>' + e(r.titulo) + '</b><span class="suave chico">' + e(r.resuelto.como) + '. ' + e(r.resuelto.motivo) + '</span>' +
          '<span class="suave chico">' + e(C.persona(r.resuelto.quien).nombre) + (r.resuelto.autorizo ? ', autorizó ' + e(C.persona(r.resuelto.autorizo).nombre) : '') + ', ' + C.diaHora(r.resuelto.fecha) + '</span></span></div>';
      }).join('') + '</div>'
    });
  };

  C.ruta('inicio', function () {
    var E = C.E, yo = E.sesion.persona, per = C.persona(yo), sede = C.sede(E.sesion.sede);
    // Qué cifras y qué atajos salen lo decide cada permiso, nunca el nombre del rol
    var veSaldos = C.veSaldos(), veDeben = veDeuda(), vePagos = C.vePagos(), veTodo = C.yoPuedo('reportes');
    // «Cuánto tiene» suma todas las cajas, Yape y el banco: lo ve quien ve todas las cajas, como en «Cajas y su dinero».
    // Quien lleva una caja sin «Ver y cerrar todas las cajas» ve la suya, aunque la regla le muestre lo que debería haber
    var veTotal = veSaldos && (!C.veTodasLasCajas || C.veTodasLasCajas());
    var deben = C.leDeben(), debe = C.debe();
    var hoyV = E.ventas.filter(function (v) { return C.diasHasta(v.fecha) === 0 && !v.anulada; });
    var vendido = function (l) { return l.reduce(function (a, v) { return a + C.totalVenta(v) - C.devuelto(v); }, 0); };
    var misV = hoyV.filter(function (v) { return v.vendedor === yo; });
    var hoyTotal = vendido(hoyV);
    var hoyGana = hoyV.reduce(function (a, v) { return a + C.gananciaVenta(v); }, 0);
    var caja = (sede.caja && E.dinero && E.dinero.cajas && E.dinero.cajas[sede.caja]) || {};
    var semana = {};
    E.ventas.forEach(function (v) {
      if (v.anulada || C.diasHasta(v.fecha) < -6) return;
      v.lineas.forEach(function (l) { semana[l.p] = (semana[l.p] || 0) + l.cant; });
    });
    var top = Object.keys(semana).sort(function (a, b) { return semana[b] - semana[a]; }).slice(0, 4);
    var vencePronto = debe.compras.filter(function (c) { return C.diasHasta(c.vence) <= 7; }).reduce(function (a, c) { return a + C.porPagar(c); }, 0);
    var ts = tareas();
    // Si Inicio nombra a un cliente que debe, queda anotado quién lo vio (RNF-PRI-05)
    if (veDeben && C.anotarConsulta && (ts.some(function (t) { return t.deuda; }) || (veResolver() && casos().some(function (x) { return x.tipo === 'vencido'; })))) C.anotarConsulta('deuda', null, 'Inicio');
    // Los atajos: los cuatro primeros que su rol le deja usar
    var atajos = [
      C.yoPuedo('vender') && ['#venta-nueva', 'store', 'Vender'],
      C.yoPuedo('stock') && ['#compra-nueva', 'shopping-bag', 'Registrar compra'],
      C.yoPuedo('productos') && ['#producto-nuevo', 'package', 'Crear producto'],
      C.yoPuedo('vender') && veDeben && ['ver-porcobrar', 'hand-coins', 'Anotar un cobro'],
      ['#ventas', 'receipt', 'Ventas hechas'],
      !C.yoPuedo('productos') && ['#productos', 'package', 'Ver productos'],
      C.yoPuedo('caja') && sede.caja && ['#cobros-dinero', 'calculator', caja.abierta ? 'Cerrar la caja' : 'Abrir la caja'],
      veTodo && ['#reportes', 'chart', 'Ventas y ganancia'],
      ['#clientes', 'users', 'Clientes y proveedores']
    ].filter(Boolean).slice(0, 4);
    var cifras = [];
    if (veTotal) cifras.push(cifra('Cuánto tiene', C.soles(C.cuantoTiene()), 'En ' + C.cuenta(D.cajas.length, 'caja', 'cajas') + ', Yape, Plin y el banco.', ''));
    if (veDeben) cifras.push(cifra('Lo que le deben', C.soles(deben.monto), C.cuenta(deben.clientes, 'cliente', 'clientes') + '. ' + (deben.vencido > 0 ? C.soles(deben.vencido) + ' ya venció.' : 'Nada vencido.'), deben.vencido > 0 ? 'error' : '', 'ver-porcobrar'));
    if (vePagos) cifras.push(cifra('Lo que usted debe', C.soles(debe.monto), debe.proveedores + ' proveedores. ' + (vencePronto > 0 ? C.soles(vencePronto) + ' vence esta semana.' : 'Nada vence esta semana.'), '', 'ver-porpagar'));
    // Quien no ve los reportes de toda la tienda ve lo suyo: lo que vendió hoy y cómo está su caja
    if (!veTodo) cifras.push(cifra('Usted vendió hoy', C.soles(vendido(misV)), misV.length ? C.cuenta(misV.length, 'venta', 'ventas') + ' a su nombre.' : 'Todavía no vende hoy.', '', '#reportes'));
    if (!veTotal && C.yoPuedo('caja') && sede.caja) cifras.push(cifra('Su caja', caja.abierta ? 'Abierta' : 'Cerrada',
      caja.abierta ? 'Desde las ' + C.hora(caja.abierta) + ', a nombre de ' + C.persona(caja.quien).corto + '.' : 'Ábrala con su fondo para empezar a vender.', '', '#cobros-dinero'));

    var html = '<div class="pagina">' +
      C.encabezado({ titulo: saludo() + ', ' + per.corto, bajada: e(C.fechaLarga(C.HOY)) + '. Sede ' + e(sede.nombre) + '.' }) +
      '<nav class="acciones" aria-label="Lo que más hace">' + atajos.map(function (a, i) {
        var dentro = '<span class="accion__ico">' + C.ic(a[1]) + '</span>' + e(a[2]), clase = 'tarjeta accion' + (i ? '' : ' principal');
        return a[0].charAt(0) === '#' ? '<a class="' + clase + '" href="' + a[0] + '">' + dentro + '</a>' : '<button class="' + clase + '" data-accion="' + a[0] + '">' + dentro + '</button>';
      }).join('') + '</nav>' +
      (cifras.length ? '<section class="cifras cifras-dinero" aria-label="' + (veTotal || veDeben || vePagos ? 'Su dinero' : 'Lo suyo de hoy') + '">' + cifras.join('') + '</section>' : '') +
      '<div class="dos-col">' +
        '<div class="bloque">' + avisosHTML() + porResolverHTML() +
        '<section class="bloque" aria-labelledby="t-hoy"><div class="bloque__enc"><h2 id="t-hoy">Para hoy</h2><span class="suave chico">Ordenado por cuánto importa en soles</span></div>' +
        '<div class="tarjeta-plana tareas">' + (ts.length ? ts.map(function (t) {
          return '<div class="tarea"><span class="tarea__ico' + (t.tono ? ' tono-' + t.tono : '') + '">' + C.ic(t.icono) + '</span>' +
            '<div class="tarea__texto"><b>' + e(t.titulo) + '</b><span class="medio chico">' + C.sinCorte(e(t.texto)) + '</span></div>' + t.boton + '</div>';
        }).join('') : C.vacio({ icono: 'circle-check', titulo: 'Nada pendiente para hoy', texto: 'Cuando algo necesite su atención, aparecerá aquí.' })) + '</div></section></div>' +
        '<aside class="pegado" aria-label="Lo de hoy">' +
          (!veTodo ? '' : '<a class="tarjeta bloque" href="#ventas" data-accion="ver-hoy" style="gap:8px"><span class="rotulo">Hoy vendió</span>' +
            '<b style="font-size:var(--t-cifra);font-weight:500;letter-spacing:-0.02em" class="num">' + C.soles(hoyTotal) + '</b>' +
            '<span class="medio chico">' + C.cuenta(hoyV.length, 'venta', 'ventas') + '.' + (C.veCosto() ? ' Ganó ' + C.soles(hoyGana) + '.' : '') + '</span></a>') +
          '<section class="tarjeta bloque" style="gap:12px" aria-labelledby="t-top"><h3 id="t-top">Lo más vendido esta semana</h3>' +
            '<div class="lista-simple">' + top.map(function (id) {
              var p = C.producto(id);
              return '<a href="#producto-' + p.id + '" class="prod" style="padding:10px 0;color:inherit;text-decoration:none">' + C.mini(p) +
                '<span class="prod__texto" style="flex:1"><b>' + e(p.nombre) + '</b><span>' + C.numero(C.stockTotal(p)) + ' en stock</span></span>' +
                '<span class="num peso">' + semana[id] + '</span></a>';
            }).join('') + '</div></section>' +
        '</aside>' +
      '</div>' +
    '</div>';
    C.pantalla({ titulo: 'Inicio', activo: 'inicio', html: html });

    function cifra(rot, val, sub, tono, accion) {
      return '<div class="cifra"><span class="rotulo">' + rot + '</span>' +
        '<b>' + val + '</b>' +
        '<span class="chico ' + (tono === 'error' ? 'estado error' : 'medio') + '">' + (tono === 'error' ? C.ic('alert') : '') + '<span>' + e(sub) + '</span></span>' +
        (accion && accion.charAt(0) !== '#' ? '<button class="enlace cifra__enlace" data-accion="' + accion + '">Ver detalle</button>' : '<a class="enlace cifra__enlace" href="' + (accion || '#cobros-dinero') + '">Ver detalle</a>') + '</div>';
    }
  });

  Object.assign(C.acciones, {
    'ver-porcobrar': function () { C.E.filtros.ventas.guardado = 'porcobrar'; C.E.filtros.ventas.q = ''; C.ir('ventas'); },
    'ver-porpagar': function () { C.E.filtros.compras.guardado = 'porpagar'; C.ir('compras'); },
    'ver-hoy': function () { C.E.filtros.ventas.guardado = 'hoy'; C.E.filtros.ventas.q = ''; C.ir('ventas'); },
    'ver-pocos': function () { C.E.filtros.productos.guardado = 'poco'; C.ir('productos'); },
    // Recordar por WhatsApp: el mensaje ya redactado (EX-15). Nada sale sin confirmación.
    'recordar': function (el) {
      var v = C.venta(el.dataset.id), cli = C.cliente(v.cliente), neg = C.negocio();
      var nombre = cli.nombre.split(' ')[0];
      var texto = 'Hola, ' + nombre + '. Le escribe ' + neg.nombre + '. Tiene un saldo de ' + C.soles(C.porCobrar(v)) +
        ' de su compra del ' + C.fecha(v.fecha) + ', que ' + C.cuando(v.vence, 'vence', 'venció') + '. Puede pagar por Yape o en la tienda. Gracias.';
      C.panel({
        titulo: 'Recordar a ' + cli.nombre,
        html: '<div class="campo"><label for="msg-recordar">Mensaje por WhatsApp</label><textarea class="control" id="msg-recordar" rows="6">' + e(texto) + '</textarea>' +
          '<span class="campo__nota">Va al ' + e(cli.celular || 'celular del cliente') + '. Puede cambiar el texto antes de enviarlo.</span></div>' +
          '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Cuando le paguen, el recordatorio se detiene solo.</span></p>',
        pie: '<button class="btn btn-2" data-accion="copiar-recordar">' + C.ic('copy') + 'Copiar</button>' +
          '<button class="btn btn-principal" data-accion="enviar-recordar" data-id="' + e(v.id) + '">' + C.ic('whatsapp') + 'Abrir WhatsApp</button>'
      });
    },
    'copiar-recordar': function () {
      var t = document.getElementById('msg-recordar').value;
      try { navigator.clipboard.writeText(t).then(function () { C.aviso('Mensaje copiado.', { icono: 'copy' }); }, function () { C.aviso('No se pudo copiar. Seleccione el texto y cópielo.', { icono: 'info' }); }); }
      catch (err) { C.aviso('No se pudo copiar. Seleccione el texto y cópielo.', { icono: 'info' }); }
    },
    'enviar-recordar': function (el) {
      var v = C.venta(el.dataset.id);
      v.historial.push({ fecha: C.ahora(), texto: 'Recordatorio enviado por WhatsApp', quien: C.E.sesion.persona });
      C.guardar(); C.cerrarTodo();
      C.aviso('En el sistema real se abre WhatsApp con el mensaje listo. Quedó anotado en la venta.', { icono: 'whatsapp', boton: 'Ver la venta', fn: function () { C.ir('venta-' + v.id); } });
    }
  });

  /* ---------- Lo que todavía no se diseña ---------- */
  var PRONTO = {
    clientes: ['Clientes y proveedores', 'users', 'Una sola ficha para cada persona o empresa, con lo que le compró, lo que le debe y su estado de cuenta.'],
    cobros: ['Cobros y pagos', 'wallet', 'Cuánto tiene en cada caja, en Yape y en el banco; abrir y cerrar la caja del día y cuadrar con el banco.'],
    reportes: ['Reportes', 'chart', 'Cuánto ganó por mes, por prenda y por vendedor, y lo que necesita su contador.'],
    ajustes: ['Ajustes', 'settings', 'Su negocio, sus sedes, las personas que entran y sus permisos, las series de sus comprobantes.'],
    ayuda: ['Ayuda', 'help', 'Respuestas cortas y una persona del equipo por WhatsApp cuando se traba.'],
    privacidad: ['Privacidad', 'lock', 'Qué datos guarda Coddvisor, para qué y cómo pedir que los borren.'],
    abrir: ['Abra su negocio', 'store', 'Dos preguntas y su primer producto. Toma unos cinco minutos.']
  };
  C.ruta(/^pronto-(.+)$/, function (cual) {
    var p = PRONTO[cual] || ['Esta parte', 'info', ''];
    var html = '<div class="pagina">' + C.encabezado({ titulo: p[0] }) +
      '<div class="tarjeta-plana">' + C.vacio({ icono: p[1], titulo: 'Esta parte se diseña en la siguiente ronda', texto: e(p[2]),
        boton: '<a class="btn btn-2" href="#inicio">' + C.ic('house') + 'Volver al inicio</a>' }) + '</div></div>';
    if (cual === 'privacidad' || cual === 'abrir') {
      C.pantallaSola({ titulo: p[0], html: '<div class="entrar"><div class="entrar__cuerpo"><div class="entrar__caja">' + C.logotipo('entrar__logo') +
        C.vacio({ icono: p[1], titulo: p[0], texto: e(p[2]) + ' Esta parte se diseña en la siguiente ronda.', boton: '<a class="btn btn-2" href="#entrar">' + C.ic('arrow-left') + 'Volver a entrar</a>' }) + '</div></div></div>' });
      return;
    }
    C.pantalla({ titulo: p[0], activo: cual, html: html });
  });
  C.ruta('no-existe', function () {
    C.pantalla({ titulo: 'No encontramos esa página', activo: '', html: '<div class="pagina">' +
      C.vacio({ icono: 'search', titulo: 'No encontramos esa página', texto: 'Puede que el enlace esté incompleto. Vuelva al inicio o busque lo que necesita.',
        boton: '<a class="btn btn-2" href="#inicio">' + C.ic('house') + 'Volver al inicio</a>' }) + '</div>' });
  });
})();
