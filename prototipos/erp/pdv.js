/* Coddvisor ERP, maqueta: el punto de venta.
   La pantalla del mostrador. Ocupa todo el aparato: a la izquierda los
   productos en cuadrícula (se tocan, se buscan o se escanean), a la derecha
   la venta que se va armando, y abajo un solo botón ámbar para cobrar.
   Quién vende entra con su PIN, una venta puede quedar en espera mientras se
   atiende a otro cliente y, sin internet, la caja sigue vendiendo: guarda en
   el aparato y sube sola al volver (arquitectura, D12 y D13).
   Sigue los requerimientos de la ola 1 (arquitectura/requerimientos): el tope
   de descuento y la anulación piden la autorización de otra persona si la
   tienda prende esas reglas, que vienen apagadas (RF-VEN-03 y 04, EX-27),
   lo que el sistema da sin stock se vende con aviso (RF-CAT-10), el vendedor
   del piso arma la venta en su celular y la cobra la caja (RF-NEG-09), y lo
   que se entrega al cliente depende de la situación tributaria (RF-TRI-03).
   Ola 3 (tienda.js): la caja aplica sola las promociones y el precio por mayor,
   y cada línea dice cuál usó; las prendas separadas para otro cliente no se
   venden; «Separar» deja las prendas con un adelanto, y un vale se usa como
   parte del pago. */

(function () {
  'use strict';
  var C = window.C, e = C.e, D = window.MAQUETA;
  var vista = { cat: 'frecuentes', q: '', verVenta: false };
  // Esta carga de la página. La venta a medio armar lleva la suya: si no coincide, hubo un corte (propuesta)
  var SESION = 'pv-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);

  /* ---------- Los datos que pueden variar (de la caja) ---------- */
  // Qué comprobantes electrónicos da cada régimen, con su vigencia y su norma («Nuevo RUS con boleta electrónica»,
  // ola 2). Es un dato de una ley: si cambia, se agrega una fila con su fecha y el programa no se toca. Un régimen
  // sin fila da todos los electrónicos. Propuesta: que lo confirme el contador.
  if (!D.comprobantesRegimen) Object.assign(D, {
    comprobantesRegimen: [
      { regimen: 'Nuevo RUS', desde: [2017, 0, 1], comprobantes: ['boleta'], norma: 'Decreto Legislativo 937' }
    ]
  });
  // RF-VEN-07: el límite de saldo de un cliente que no tiene uno propio en su ficha. Sale en Ajustes, «Reglas de su
  // tienda», junto a «Límite de saldo por cliente», y solo vale si el dueño encendió esa regla. Propuesta.
  (function () {
    var g = D.reglas.find(function (x) { return x.items.some(function (it) { return it.id === 'limite-saldo'; }); });
    if (!g || g.items.some(function (it) { return it.id === 'limite-saldo-monto'; })) return;
    var i = g.items.findIndex(function (it) { return it.id === 'limite-saldo'; });
    g.items.splice(i + 1, 0, { id: 'limite-saldo-monto', t: 'Límite de saldo de quien no tiene uno propio', d: 'Si usted no le puso un límite en su ficha, el cliente puede deber hasta este monto.', tipo: 'monto', fabrica: 500, req: 'RF-VEN-07', propuesto: true });
  })();

  /* ---------- Propuesta: más opciones en el punto de venta ----------
     No está en las olas 0 a 4. Son ideas que se tomaron de la referencia y se hicieron más simples: el QR de Yape y
     Plin al cobrar, la venta a medio hacer que se recupera tras un corte, la prenda de regalo y ocho reglas de la
     tienda con su efecto en la caja. Vienen con cualquier plan. */
  Object.assign(window.MAQUETA, {
    // Por qué se da una prenda de regalo: se elige al marcarla y queda en la venta. Propuesta.
    pdvMotivosRegalo: ['Cliente de siempre', 'Compra grande', 'Cumpleaños', 'Compensar una demora'],
    // La comisión de la tarjeta que paga el cliente va en una línea aparte de la venta y del comprobante. Es un
    // servicio y no una prenda: no tiene stock ni sale en la cuadrícula de la caja. El porcentaje es el de cada medio
    // («comision» en D.medios). Propuesta: que lo confirmen el contador y un abogado.
    pdvCargoTarjeta: { id: 'cargo-tarjeta', nombre: 'Comisión por pagar con tarjeta', codigo: 'CARGO-TARJETA', cat: 'accesorios' },
    // El QR sale con los medios que entran a un lugar de este tipo (D.lugaresDinero): hoy, Yape y Plin
    pdvQrLugar: 'billetera',
    // Los nombres que puede llevar el cliente cuando no se elige ninguno. Propuesta.
    pdvNombresPublico: ['Público general', 'Clientes varios', 'Consumidor final']
  });
  // Propuesta: usar los puntos del cliente en la caja pide lo mismo que canjearlos en «Programa de puntos»
  D.permisosAcciones['pdv-puntos'] = { accion: 'pt-canjear' };
  D.permisosAcciones['pdv-sin-puntos'] = { accion: 'pt-canjear' };
  // Propuesta: reglas que se tomaron de la referencia (el molde de la cuarta tanda, para varios grupos)
  var sumarReglas = C.sumarReglas;
  var PIN_O_NO = [['autorizar', 'Con el PIN del encargado', 'Con el visto bueno del encargado'], ['autorizar-reservado', 'Con el PIN del dueño', 'Con el visto bueno del dueño'], ['no', 'No se pide, queda anotado']];
  sumarReglas('Cobros', [
    { id: 'qr-yape', t: 'Mostrar el QR de Yape al cobrar', d: 'Con Yape o Plin, la caja muestra el QR del negocio con el monto para que el cliente lo escanee.', tipo: 'si-no', fabrica: true, propuesto: true },
    { id: 'comision-tarjeta-cliente', t: 'Cobrar la comisión de tarjeta al cliente', d: 'Lo que cobra el banco va en una línea aparte. Avíseselo al cliente antes de cobrar.', tipo: 'si-no', fabrica: false, propuesto: true },
    { id: 'recordar-vuelto', t: 'Recordar el vuelto en efectivo', d: 'Al terminar, el vuelto sale grande y se repite en el aviso de la venta.', tipo: 'si-no', fabrica: true, propuesto: true }
  ]);
  sumarReglas('Descuentos y permisos', [
    // De fábrica, «Sí, queda anotado»: bajar el precio es otra forma de descontar, y qué pasa cuando pasa el tope de
    // su rol ya lo dice «Pasar el tope de descuento» (editarLinea), que de fábrica no pide nada (EX-27).
    // Las otras dos opciones piden la autorización para cualquier cambio de precio, también para subirlo.
    { id: 'vendedor-precio', t: 'El vendedor cambia el precio en el punto de venta', d: 'Bajar el precio cuenta como descuento: si pasa el tope de su rol, vale la regla «' + C.reglaDef('pasar-tope').t + '».', tipo: 'opcion', fabrica: 'libre', propuesto: true,
      opciones: [['libre', 'Sí, queda anotado'], ['autorizar', 'No, pide el PIN del encargado', 'No, pide el visto bueno del encargado'], ['autorizar-reservado', 'No, pide el PIN del dueño', 'No, pide el visto bueno del dueño']] },
    { id: 'precio-minimo', t: 'Precio mínimo por producto', d: 'Debajo del mínimo de cada producto no se vende sin autorización.', tipo: 'opcion', fabrica: 'no', propuesto: true,
      opciones: [['no', 'Apagado'], ['autorizar', 'Con el PIN del encargado', 'Con el visto bueno del encargado'], ['autorizar-reservado', 'Con el PIN del dueño', 'Con el visto bueno del dueño']] },
    // EX-27 (9-dic-2026): como toda traba, viene apagada y el dueño la prende
    { id: 'regalo', t: 'Dar una prenda de regalo', d: 'Sale a precio 0, descuenta el stock y queda con su motivo.', tipo: 'opcion', fabrica: 'no', propuesto: true, opciones: PIN_O_NO }
  ]);
  sumarReglas('Stock', [
    { id: 'stock-otras-sedes', t: 'Ver el stock de otras sedes al vender', d: 'Al elegir la talla y el color, la caja dice cuántas hay en sus otras sedes.', tipo: 'si-no', fabrica: true, propuesto: true }
  ]);
  sumarReglas('La caja', [
    { id: 'solo-caja-abierta', t: 'Vender solo con la caja abierta', d: 'Si está cerrada, la caja ofrece abrirla. Si no, se vende igual y el efectivo no entra a un turno.', tipo: 'si-no', fabrica: true, propuesto: true },
    // Propuesta (8-dic-2026), «Su caja»: sacar dinero de la caja desde un monto pide el PIN de otra persona. Nadie autoriza
    // lo suyo, y quien ya tiene ese permiso no se lo pide a nadie, como con los descuentos. Desde el 9-dic-2026 viene
    // apagada, como toda traba (EX-27): el dueño la prende, y el monto de abajo vale desde ese momento
    { id: 'salida-autoriza', t: 'Sacar dinero de la caja', d: 'Para una salida de dinero desde el monto de abajo. Si se pide, quien puede autorizarla no pide nada.', tipo: 'opcion', fabrica: 'no', propuesto: true, opciones: PIN_O_NO },
    // El monto no promete una autorización: con la regla de arriba apagada, como viene de fábrica, nadie la pide. Dice
    // desde cuánto una salida es grande, como en Gastos, y qué pasa con ella lo dice «Sacar dinero de la caja»
    { id: 'salida-desde', t: 'Desde cuánto una salida de dinero es grande', d: 'Qué pasa con una salida grande lo dice la regla «Sacar dinero de la caja». Una menor sale sin pedir nada y queda anotada igual, con su nombre.', tipo: 'monto', fabrica: 100, propuesto: true }
  ]);
  /* EX-27 (9-dic-2026, a pedido de la fundadora): el PIN lo pide la tienda que lo quiere. Cada momento en que se pide
     es una regla, y las tres van juntas, después de «La caja». De fábrica no se pide, como toda traba: el dueño lo
     prende. Sin PIN se toca el nombre y basta (C.conPin, nucleo.js). La de la asistencia sale solo si el plan la trae y
     su módulo está prendido («ruta», ajustes.js). Desde ese día lo dicen también RF-NEG-07 (cambiar quién vende) y
     RF-VEN-04 (quien autoriza): esas dos ya no llevan «propuesto». La de la asistencia no tiene requerimiento todavía,
     y lo sigue llevando */
  if (!D.reglas.some(function (g) { return g.grupo === 'El PIN'; })) {
    var trasCaja = D.reglas.findIndex(function (g) { return g.grupo === 'La caja'; });
    D.reglas.splice(trasCaja < 0 ? D.reglas.length : trasCaja + 1, 0, { grupo: 'El PIN', items: [] });
  }
  sumarReglas('El PIN', [
    { id: 'pin-vende', t: 'Pedir el PIN para cambiar quién vende', d: 'En una caja que usan varias personas. Sin PIN, cada quien toca su nombre y vende.', tipo: 'si-no', fabrica: false, req: 'RF-NEG-07' },
    { id: 'pin-autoriza', t: 'Pedir el PIN de quien autoriza', d: 'Cuando una regla pide una autorización, como pasar el tope de descuento. Sin PIN, quien autoriza toca su nombre.', tipo: 'si-no', fabrica: false, req: 'RF-VEN-04' },
    { id: 'pin-asistencia', t: 'Pedir el PIN para marcar asistencia', d: 'Al marcar la entrada y la salida. Sin PIN, cada quien toca su nombre.', tipo: 'si-no', fabrica: false, ruta: 'asistencia', propuesto: true }
  ]);
  // «Siempre boleta» sale de los comprobantes que no piden RUC (D.comprobantes): no se escribe en el programa
  var sinRuc = D.comprobantes.filter(function (c) { return c.electronico && !c.pideRuc; });
  sumarReglas('Comprobantes y régimen', [
    { id: 'comprobante-defecto', t: 'Comprobante que sale por defecto', d: 'Con qué empieza cada venta. A un cliente con RUC igual le sale factura.', tipo: 'opcion', fabrica: (sinRuc[0] || D.comprobantes[0]).id, propuesto: true,
      opciones: sinRuc.map(function (c) { return [c.id, 'Siempre ' + c.nombre.toLowerCase()]; }).concat([['ultimo', 'El último que usó esa caja']]) },
    { id: 'nombre-publico', t: 'Nombre del cliente cuando no se elige ninguno', d: 'Sale en la venta y en la boleta de quien no da su nombre.', tipo: 'opcion', fabrica: D.pdvNombresPublico[0], propuesto: true,
      opciones: D.pdvNombresPublico.map(function (n) { return [n, n]; }) }
  ]);
  // «Nombre del cliente cuando no se elige ninguno»: el cliente «publico» de D.clientes toma el nombre que diga la
  // regla, en la caja, en las ventas y en la boleta. Antes de cargar los datos vale el nombre de fábrica.
  (function () {
    var pub = D.clientes.find(function (c) { return c.id === 'publico'; });
    if (!pub) return;
    var base = pub.nombre;
    Object.defineProperty(pub, 'nombre', { enumerable: true, configurable: true,
      get: function () { return (C.E && C.regla('nombre-publico')) || base; },
      set: function (v) { base = v; } });
  })();

  /* ---------- El estado de la caja ---------- */
  function pdv() {
    var E = C.E;
    if (!E.pdv) E.pdv = { espera: [], red: true, porSubir: 0, modo: 'electronica', piso: false };
    return E.pdv;
  }
  // Qué queda de la venta según cómo vende el negocio: boleta o factura, talonario o nada
  function compDe(b) { var m = C.modoVenta(); return m === 'electronica' ? b.comp : m === 'talonario' ? 'talonario' : 'anotada'; }
  // En el piso, el celular del vendedor arma la venta y no necesita una caja abierta
  function enPiso() { return !!pdv().piso; }
  function cobraAqui() { return !enPiso() || !!C.regla('vendedor-cobra'); }
  function borrador() {
    var E = C.E;
    if (!E.borradores.venta) E.borradores.venta = { cliente: 'publico', comp: compInicial(), vendedor: pdv().vende || E.sesion.persona, lineas: [], nota: '' };
    return E.borradores.venta;
  }
  // Propuesta, regla «Comprobante que sale por defecto»: con qué empieza la venta nueva. «ultimo» toma el que usó
  // esta caja en su venta anterior (pdv().ultimoComp); si no hay, el de fábrica de la regla.
  function compInicial() {
    var r = C.regla('comprobante-defecto'), fab = C.reglaDef('comprobante-defecto').fabrica;
    if (r === 'ultimo') return (pdv().ultimoComp || {})[cajaId()] || fab;
    return C.tipoComp(r) ? r : fab;
  }
  // La venta a medio armar de la caja, para quien la necesite fuera de aquí (usar un vale desde su ficha)
  C.borradorVenta = borrador;
  // Los comprobantes electrónicos que da el negocio hoy, según su régimen (D.comprobantesRegimen). Nunca se compara
  // el nombre del régimen en el programa: se busca su fila, como los topes de C.limiteRegimen.
  C.comprobantesPermitidos = function () {
    var reg = (C.E.negocioDatos || {}).regimen, hoy = C.ahora();
    var todos = D.comprobantes.filter(function (c) { return c.electronico; });
    var fila = (D.comprobantesRegimen || []).filter(function (x) { return x.regimen === reg && new Date(x.desde[0], x.desde[1], x.desde[2]).getTime() <= hoy; })
      .sort(function (a, b) { return new Date(b.desde[0], b.desde[1], b.desde[2]) - new Date(a.desde[0], a.desde[1], a.desde[2]); })[0];
    var dan = fila ? todos.filter(function (c) { return fila.comprobantes.indexOf(c.id) >= 0; }) : todos;
    return dan.length ? dan : todos;
  };
  /* RF-VEN-07: cuánto puede deber un cliente. Mira el límite de su ficha («cliente.limite») y, si no tiene, la regla
     «limite-saldo-monto». Devuelve el monto, o null si el dueño no encendió el límite («limite-saldo») o si es
     «Público general». Un límite de 0 vale: ese cliente no puede dejar saldo sin el aviso o el permiso. */
  C.limiteDe = function (cliente) {
    var c = typeof cliente === 'string' ? C.cliente(cliente) : cliente;
    if (!c || c.id === 'publico' || C.regla('limite-saldo') === 'no') return null;
    var propio = c.limite != null && c.limite !== '' && !isNaN(+c.limite);
    var n = propio ? +c.limite : +C.regla('limite-saldo-monto');
    return isFinite(n) && n >= 0 ? n : null;
  };
  // Lo que el cliente ya debe por sus ventas con saldo
  function debeCliente(id) {
    return r2(C.E.ventas.filter(function (v) { return v.cliente === id; }).reduce(function (a, v) { return a + C.porCobrar(v); }, 0));
  }
  function cajaId() { return C.sede(C.E.sesion.sede).caja; }
  function caja() { return D.cajas.find(function (c) { return c.id === cajaId(); }); }
  function cajaAbierta() { var c = (C.E.dinero.cajas || {})[cajaId()]; return c && c.abierta ? c : null; }
  // RF-TRI-06: si el negocio todavía no puede vender, la caja no arma ventas aunque esté abierta.
  // Propuesta, regla «Vender solo con la caja abierta»: apagada, se vende aunque nadie haya abierto la caja.
  function puedeArmar() { return !C.todaviaNoVende() && (enPiso() || !!cajaAbierta() || !soloAbierta()); }
  function soloAbierta() { return !!C.regla('solo-caja-abierta'); }
  function primeraMin(t) { return t.charAt(0).toLowerCase() + t.slice(1); }
  function total(b) { return b.lineas.reduce(function (a, l) { return a + l.cant * l.precio - (l.desc || 0) - (l.descPromo || 0); }, 0); }
  function r2(n) { return Math.round(n * 100) / 100; }
  // «vale, puntos y efectivo»: con tres o más, comas y una sola «y»
  function yLista(xs) { return xs.length > 2 ? xs.slice(0, -1).join(', ') + ' y ' + xs[xs.length - 1] : xs.join(' y '); }
  // «El pago de Miguel S. por Yape»: el nombre va en medio, para que su punto no choque con el final de la frase
  function pagoDe(c) { var de = (c.avisoDe || {}).nombre; return 'El pago ' + (de ? 'de ' + de + ' ' : '') + 'por ' + C.medio(c.medio).nombre; }
  // Ola 3: cada línea toma su mejor precio (promoción o por mayor) antes de pintar o cobrar
  // La prenda de regalo no toma promoción ni cuenta para el precio por mayor: va a 0 (propuesta de esta tanda)
  function precios(b) { if (C.preciosCaja) C.preciosCaja(b.lineas.filter(function (l) { return !l.regalo; }), C.E.sesion.sede); }
  // Ola 4: lo separado para un pedido de los canales (C.separadas, canales.js) tampoco se vende en la caja.
  // Son otras prendas que las separaciones con adelanto (C.reservado, tienda.js): se restan las dos y ninguna cuenta dos veces.
  function dePedidos(p, clave) { return C.separadas ? C.separadas(p.id, clave, C.E.sesion.sede) : 0; }
  function dePedidosTotal(p) { return C.separadas ? C.variantes(p).reduce(function (a, v) { return a + dePedidos(p, v.clave); }, 0) : 0; }
  function libre(p, clave) { var sede = C.E.sesion.sede; return (C.disponible ? C.disponible(p, clave, sede) : C.stockVar(p, clave, sede)) - dePedidos(p, clave); }
  // Propuesta: las otras sedes del negocio y lo libre en ellas (lo separado allí tampoco cuenta)
  function otrasSedes() { var sede = C.E.sesion.sede; return D.sedes.filter(function (s) { return s.id !== sede; }); }
  function libreOtras(p, clave) {
    return otrasSedes().reduce(function (a, s) {
      var n = (C.disponible ? C.disponible(p, clave, s.id) : C.stockVar(p, clave, s.id)) - (C.separadas ? C.separadas(p.id, clave, s.id) : 0);
      return a + Math.max(0, n);
    }, 0);
  }
  function nombresOtras() { var n = otrasSedes().map(function (s) { return s.nombre; }); return n.length > 2 ? 'sus otras sedes' : n.join(' y '); }
  // Lo que queda está separado para otro cliente o para un pedido: no se vende
  function separadaPara(p, clave, cant) {
    var sede = C.E.sesion.sede, res = C.reservado ? C.reservado(p, clave, sede) : 0, ped = dePedidos(p, clave);
    if (!(res + ped) || cant <= libre(p, clave)) return null;
    // Si el pedido solo ya no deja vender esa cantidad, se dice que es por el pedido
    if (ped && (!res || cant > C.stockVar(p, clave, sede) - ped)) return { pedido: true, cant: ped };
    return C.separacionesCon(p.id, clave, sede)[0] || { pedido: true, cant: ped };
  }
  function avisoSeparada(p, clave, s) {
    if (s.pedido) return C.aviso('Está separada para un pedido: ' + (s.cant === 1 ? 'una' : s.cant) + ' de ' + p.nombre + (clave ? ', ' + C.etiquetaVariante(p, clave) : '') +
      (s.cant === 1 ? ' espera' : ' esperan') + ' su pago. No se vende aquí hasta que el pedido se pague o se libere.',
      // El botón lleva a otra pantalla: sale solo si quien cobra la puede abrir con su plan, su módulo y su rol
      C.abre('pedidos') ? { icono: 'lock', boton: 'Ver los pedidos', ms: 6000, fn: function () { C.ir('pedidos'); } } : { icono: 'lock', ms: 6000 });
    C.aviso('Lo que queda de ' + p.nombre + (clave ? ', ' + C.etiquetaVariante(p, clave) : '') + ' está separado para ' + C.cliente(s.cliente).nombre + ' (' + s.id + '). No se vende a otro cliente.',
      C.abre('separacion-' + s.id) ? { icono: 'lock', boton: 'Ver la separación', ms: 6000, fn: function () { C.ir('separacion-' + s.id); } } : { icono: 'lock', ms: 6000 });
  }
  // El vale que se usa en esta venta y cuánto cubre. Uno que se anuló o venció después de ponerlo ya no cuenta.
  function valeDe(b) {
    var v = b.vale && C.vale ? C.vale(b.vale.id) : null;
    var k = v ? C.estadoVale(v).clave : '';
    return k === 'vigente' || k === 'pronto' ? v : null;
  }
  function montoVale(b) { var v = valeDe(b); return v ? r2(Math.min(C.saldoVale(v), total(b))) : 0; }
  /* Propuesta: los puntos del cliente al cobrar. No está en las olas 0 a 4. Los puntos son del programa de puntos
     (fidelidad.js): C.puntosDe dice cuántos tiene y si la caja se los puede canjear; C.canjearPuntos los vuelve un vale.
     La venta solo anota cuántos usa («b.puntos»): el canje pasa al confirmar el cobro, así no queda un vale suelto
     si la venta no se cobra. */
  function puntosCli(b) {
    if (!C.puntosDe || !b.cliente || b.cliente === 'publico') return null;
    // Lo barato primero: sin el programa en el plan o con el módulo apagado no se cuentan los puntos de nadie
    if (C.existeRuta && (!C.existeRuta('puntos') || C.rutaSinPlan('puntos') || C.moduloApagado('puntos'))) return null;
    var x = C.puntosDe(b.cliente);
    return x && x.puntos > 0 && x.valor > 0 ? x : null;
  }
  /* Lo que el plan no trae no aparece en la caja: sin «Separaciones y vales» no salen «Separar» ni
     «Usar un vale». Se pregunta por la ruta de cada cosa, nunca por el nombre del plan (8-dic-2026) */
  function enPlan(h) { return !C.rutaSinPlan || !C.rutaSinPlan(h); }
  // Los que caben en lo que falta cobrar: no se canjea más de lo que cuesta la venta
  function maxPuntos(b, x) { return Math.min(x.puntos, Math.floor(r2(total(b) - montoVale(b)) / x.valor + 1e-6)); }
  function montoPuntos(b) { return b.puntos ? b.puntos.soles : 0; }
  // Como el vale: si cambió el cliente, la venta o el programa, los puntos se ajustan o se quitan. Dice por qué los quitó
  function revisarPuntos(b, x) {
    if (!b.puntos) return '';
    if (x === undefined) x = puntosCli(b);
    var mx = x && x.canjea ? maxPuntos(b, x) : 0;
    var porque = b.puntos.cliente !== b.cliente ? 'son de otro cliente' : !x || !x.canjea || !C.canjearPuntos ? 'hoy la caja no los puede canjear'
      : mx < x.minimo ? 'lo que falta cobrar no llega a lo mínimo para canjear, ' + C.cuenta(x.minimo, 'punto', 'puntos') : '';
    if (porque) { delete b.puntos; C.guardar(); return porque; }
    if (b.puntos.n > mx) b.puntos.n = mx;
    b.puntos.soles = r2(b.puntos.n * x.valor);
    return '';
  }
  function unidades(b) { return b.lineas.reduce(function (a, l) { return a + l.cant; }, 0); }
  function enVenta(p) { return borrador().lineas.filter(function (l) { return l.p === p.id; }).reduce(function (a, l) { return a + l.cant; }, 0); }
  function nombreCaja() { var n = caja().nombre; return n.charAt(0).toLowerCase() + n.slice(1); }
  function puedeVenderAqui(m) {
    return m && m.situacion === 'activa' && C.puede(m.rol, 'vender') && (m.sedes === 'todas' || m.sedes.indexOf(C.E.sesion.sede) >= 0);
  }

  function frecuentes() {
    var cuenta = {};
    C.E.ventas.forEach(function (v) { if (C.diasHasta(v.fecha) >= -13) v.lineas.forEach(function (l) { cuenta[l.p] = (cuenta[l.p] || 0) + l.cant; }); });
    return Object.keys(cuenta).sort(function (a, b) { return cuenta[b] - cuenta[a]; }).slice(0, 8);
  }
  function productosVista() {
    var activos = C.E.productos.filter(function (p) { return p.activo; });
    if (vista.q) return activos.filter(function (p) { return C.coincide(p.nombre + ' ' + p.codigo + ' ' + C.categoria(p.cat).nombre, vista.q); });
    if (vista.cat === 'frecuentes') {
      var f = frecuentes();
      // Una línea de servicio, como la comisión de la tarjeta, no es una prenda: no sale en la cuadrícula
      return f.map(C.producto).filter(function (p) { return p && !p.servicio; }).concat(activos.filter(function (p) { return f.indexOf(p.id) < 0; }).slice(0, Math.max(0, 8 - f.length)));
    }
    if (vista.cat === 'todo') return activos;
    return activos.filter(function (p) { return p.cat === vista.cat; });
  }

  /* ---------- La pantalla ---------- */
  C.ruta('venta-nueva', function () {
    // Vender pide su permiso: quien solo lee (el contador) ve el candado, no la caja
    if (!C.yoPuedo('vender')) {
      var dv = C.permisoDef('vender');
      C.pantalla({ titulo: 'Punto de venta', activo: 'venta-nueva', html: '<div class="pagina">' + C.encabezado({ titulo: 'Punto de venta' }) +
        '<div class="tarjeta-plana">' + C.vacio({ icono: 'lock', titulo: 'Vender no está en su rol', texto: 'Lo hace quien tiene el permiso «' + (dv ? dv.t : '') + '». Usted puede ver las ventas hechas.',
          boton: '<a class="btn btn-2" href="#ventas">Ver ventas hechas</a>' }) + '</div></div>' });
      return;
    }
    var b = borrador(), P = pdv(), abierta = puedeArmar(), espera = C.todaviaNoVende();
    vista.q = ''; vista.verVenta = false;
    // Propuesta: una venta a medias que se armó antes de que la página se cargara de nuevo (un corte de luz)
    var cortada = b.lineas.length && b.armando && b.armando.sesion !== SESION ? C.copia(b.armando) : null;
    if (!b.vendedor) b.vendedor = P.vende || C.E.sesion.persona;
    var cats = D.categorias.filter(function (c) { return C.E.productos.some(function (p) { return p.activo && p.cat === c.id; }); });
    var html = '<div class="pdv" id="pdv">' +
      '<header class="pdv-barra">' +
        '<a class="btn-ico" href="#inicio" aria-label="Salir del punto de venta" title="Salir del punto de venta">' + C.ic('arrow-left') + '</a>' +
        // Propuesta (8-dic-2026): el nombre de la caja abre «Su caja»
        '<button type="button" class="pdv-caja" id="pdv-caja" data-accion="pdv-su-caja" aria-haspopup="dialog"><b id="pdv-caja-nombre"></b><span id="pdv-caja-estado"></span></button>' +
        '<div class="pdv-barra__fin">' +
          '<span id="pdv-red"></span>' +
          '<button class="btn btn-2 pdv-espera" data-accion="pdv-espera" aria-haspopup="menu" id="pdv-espera"></button>' +
          '<button class="pdv-quien" data-accion="pdv-quien" id="pdv-quien" aria-haspopup="dialog"></button>' +
          '<button class="btn-ico" data-accion="pdv-menu" aria-haspopup="menu" aria-label="Más acciones de la caja">' + C.ic('ellipsis') + '</button>' +
        '</div>' +
      '</header>' +
      '<div class="pdv-cuerpo">' +
        '<section class="pdv-catalogo" aria-label="Productos">' +
          '<div class="pdv-busca">' +
            '<div class="control-ico">' + C.ic('scan') +
              '<label class="oculto" for="pdv-q">Busque o escanee un producto</label>' +
              '<input class="control" id="pdv-q" autocomplete="off" placeholder="Busque o escanee" data-entrada="pdv-q" aria-controls="pdv-grilla">' +
              '<kbd class="solo-compu">/</kbd></div>' +
            '<button class="btn btn-2 solo-cel" data-accion="pdv-camara" aria-label="Escanear con la cámara">' + C.ic('barcode') + '</button>' +
          '</div>' +
          '<div class="chips chips-desliza" role="group" aria-label="Qué productos ver" id="pdv-cats">' +
            '<button class="chip" data-accion="pdv-cat" data-valor="frecuentes">' + C.ic('trending-up', 'ic-16') + 'Lo que más vende</button>' +
            cats.map(function (c) { return '<button class="chip" data-accion="pdv-cat" data-valor="' + c.id + '">' + e(c.nombre) + '</button>'; }).join('') +
            '<button class="chip" data-accion="pdv-cat" data-valor="todo">Todo</button>' +
          '</div>' +
          (abierta ? '' : espera
            ? '<div class="aviso pdv-cerrada-cel">' + C.ic('clock', 'ic-16') + '<span>Todavía no puede vender con Coddvisor: la boleta electrónica llega pronto.</span>' +
              '<button class="btn btn-principal" data-accion="abrir-caja" data-id="' + e(cajaId()) + '">Ver qué puede hacer</button></div>'
            : '<div class="aviso pdv-cerrada-cel">' + C.ic('lock', 'ic-16') + '<span>La ' + nombreCaja() + ' está cerrada. Ábrala para vender.</span>' +
            '<button class="btn btn-principal" data-accion="abrir-caja" data-id="' + e(cajaId()) + '">Abrir la caja</button></div>') +
          '<div class="pdv-grilla" id="pdv-grilla" aria-live="polite"></div>' +
        '</section>' +
        '<aside class="pdv-venta" id="pdv-venta" aria-label="La venta">' +
          (abierta ? '' : espera ? '<div class="pdv-cerrada">' + C.vacio({ icono: 'clock', titulo: 'Todavía no puede vender con Coddvisor',
            texto: 'Su negocio tiene RUC en otro régimen y debe entregar boleta o factura electrónica. Esa parte llega pronto y le avisamos el mismo día. Mientras tanto, deje listo su catálogo, su stock y sus compras.',
            boton: '<a class="btn btn-principal" href="#productos">' + C.ic('package') + 'Ir a mi catálogo</a>' }) + '</div>'
            : '<div class="pdv-cerrada">' + C.vacio({ icono: 'lock', titulo: 'La ' + nombreCaja() + ' está cerrada',
            texto: 'Ábrala para empezar a vender. Anotamos con cuánto empieza y quién la abrió.',
            boton: '<button class="btn btn-principal" data-accion="abrir-caja" data-id="' + e(cajaId()) + '">' + C.ic('banknote') + 'Abrir la caja</button>' }) + '</div>') +
          '<div class="pdv-venta__cab">' +
            '<button class="solo-cel enlace pdv-seguir" data-accion="pdv-ver-venta" data-valor="0">' + C.ic('arrow-left', 'ic-16') + 'Seguir agregando</button>' +
            '<button class="pdv-cliente" data-accion="pdv-cliente" id="pdv-cliente"></button>' +
            '<div id="pdv-comp"></div>' +
          '</div>' +
          '<div class="pdv-lineas" id="pdv-lineas"></div>' +
          '<div class="pdv-venta__pie" id="pdv-pie"></div>' +
        '</aside>' +
      '</div>' +
      '<div class="pie-doc pdv-pie-cel" id="pdv-pie-cel"></div>' +
    '</div>';
    C.pantallaSola({ titulo: 'Punto de venta', html: html });
    pintarTodo();
    C.tecla = function (ev) {
      var escribiendo = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
      if (ev.key === 'F9' || ((ev.ctrlKey || ev.metaKey) && ev.key === 'Enter')) { ev.preventDefault(); C.acciones['pdv-cobrar'](); }
      else if ((ev.key === '/' && !escribiendo) || ev.key === 'F2') { ev.preventDefault(); document.getElementById('pdv-q').focus(); }
    };
    if (abierta) { var q = document.getElementById('pdv-q'); if (q && window.matchMedia('(pointer: fine)').matches) q.focus({ preventScroll: true }); }
    if (cortada) recuperada(cortada);
  });

  function pintarTodo() { pintarBarra(); pintarCats(); pintarGrilla(); pintarVenta(); }

  function pintarBarra() {
    var P = pdv(), b = borrador(), abierta = cajaAbierta(), per = C.persona(b.vendedor);
    var nom = document.getElementById('pdv-caja-nombre');
    if (nom) nom.innerHTML = enPiso() ? '<span class="solo-compu">Celular de ' + e(per.corto) + ', en el piso</span><span class="solo-cel">' + e(caja().nombre) + '</span>' : e(caja().nombre);
    var suya = document.getElementById('pdv-caja');
    if (suya) { suya.setAttribute('aria-label', 'Ver su caja: ' + caja().nombre + (abierta ? ', abierta a nombre de ' + C.persona(abierta.quien).corto : ', cerrada')); suya.title = 'Ver su caja'; }
    var est = document.getElementById('pdv-caja-estado'), quienCobra = (cobraAqui() ? 'en ' : '') + 'la ' + nombreCaja();
    if (est) est.innerHTML = (P.red ? '' : '<span class="estado aviso solo-cel">' + C.ic('wifi-off') + '<span>Sin internet</span></span>') +
      (enPiso() ? '<span class="estado neutro' + (P.red ? '' : ' solo-compu') + '">' + C.ic('store') + '<span><span class="solo-compu">Cobra ' + quienCobra + '</span><span class="solo-cel">' + (cobraAqui() ? 'Cobra en el piso' : 'Vende en el piso') + '</span></span></span>'
        : abierta ? '<span class="estado ok' + (P.red ? '' : ' solo-compu') + '">' + C.ic('circle-check') + '<span>Abierta<span class="solo-compu"> desde las ' + C.hora(abierta.abierta) + ', a nombre de ' + e(C.persona(abierta.quien).corto) + '</span></span></span>' : soloAbierta() ? C.estadoHTML({ t: 'Cerrada', tono: 'neutro', ic: 'lock' })
          // Propuesta, regla «Vender solo con la caja abierta» apagada: en el celular cabe solo «Cerrada»
          : '<span class="estado neutro">' + C.ic('lock') + '<span>Cerrada<span class="solo-compu">, se vende igual</span></span></span>');
    var notas = C.notasDeCaja(cajaId());
    document.getElementById('pdv-red').innerHTML = (P.red ? '' :
      '<span class="pdv-sinred solo-compu"><span class="estado aviso">' + C.ic('wifi-off') + '<span>Sin internet' + (P.porSubir ? '<span class="solo-compu">, ' + C.cuenta(P.porSubir, 'venta por subir', 'ventas por subir') + '</span>' : '') + '</span></span></span>') +
      (notas.length ? '<button class="btn btn-2 pdv-espera" data-accion="pdv-notas" aria-haspopup="dialog" aria-label="Notas por completar: ' + notas.length + '">' + C.ic('pencil') + '<span class="solo-compu">Notas</span><span class="cuenta">' + notas.length + '</span></button>' : '');
    var esp = document.getElementById('pdv-espera');
    esp.innerHTML = C.ic('clock') + '<span class="solo-compu">En espera</span><span class="cuenta">' + P.espera.length + '</span>';
    esp.setAttribute('aria-label', 'Ventas en espera: ' + P.espera.length);
    esp.disabled = !P.espera.length;
    document.getElementById('pdv-quien').innerHTML = '<span class="avatar">' + e(per.iniciales) + '</span><span class="pdv-quien__texto"><small>Vende</small><b>' + e(per.corto) + '</b></span>' + C.ic('chevron-down', 'ic-16 solo-compu');
    document.getElementById('pdv-quien').setAttribute('aria-label', 'Vende ' + per.nombre + '. Cambiar quién vende');
  }
  function pintarCats() {
    document.querySelectorAll('#pdv-cats .chip').forEach(function (c) { c.setAttribute('aria-pressed', String(!vista.q && c.dataset.valor === vista.cat)); });
  }

  function pintarGrilla() {
    var g = document.getElementById('pdv-grilla');
    if (!g) return;
    var lista = productosVista(), sede = C.E.sesion.sede;
    if (!lista.length) {
      g.innerHTML = '<div class="pdv-sin">' + C.vacio({ icono: 'search', titulo: 'No hay productos con «' + e(vista.q) + '»',
        texto: 'Revise cómo lo escribió o escanee su código.', boton: '<a class="btn btn-2" href="#producto-nuevo">' + C.ic('plus') + 'Crear el producto</a>' }) + '</div>';
      return;
    }
    g.innerHTML = lista.map(function (p) {
      var hay = Math.max(0, (C.disponibleTotal ? C.disponibleTotal(p, sede) : C.stockTotal(p, sede)) - dePedidosTotal(p)), n = enVenta(p);
      var mp = C.mejorPrecio && p.ejes ? C.mejorPrecio(p, C.variantes(p)[0].clave, 1, sede) : null, promo = mp && mp.promo && !mp.promo.mayor ? mp : null;
      var stock = hay === 0 ? C.estadoHTML({ t: 'Sin stock aquí', tono: 'error', ic: 'ban' })
        : hay <= D.pocoStock * 2 ? C.estadoHTML({ t: 'Quedan ' + hay, tono: 'aviso', ic: 'alert' })
        : '<span class="suave">' + C.numero(hay) + ' aquí</span>';
      return '<button class="pdv-prod' + (hay === 0 ? ' pdv-prod--sin' : '') + '" data-accion="pdv-prod" data-id="' + e(p.id) + '"' +
        ' aria-label="' + e(p.nombre + ', ' + C.soles(p.precio) + (n ? ', ' + n + ' en la venta' : '')) + '">' +
        C.mini(p, 'pdv-prod__foto') +
        (n ? '<span class="pdv-prod__n num" aria-hidden="true">' + n + '</span>' : '') +
        '<span class="pdv-prod__nombre">' + e(p.nombre) + '</span>' +
        '<span class="pdv-prod__pie"><b class="num peso">' + C.soles(promo ? promo.precio : p.precio) + (promo ? ' <s class="suave chico">' + C.soles(p.precio) + '</s>' : '') + '</b><span class="chico">' + stock + '</span></span>' +
      '</button>';
    }).join('');
  }

  function pintarVenta() {
    var b = borrador();
    // Una línea de servicio (la comisión de la tarjeta) nace solo al cobrar: si llegó copiada de otra venta, se quita
    for (var k = b.lineas.length - 1; k >= 0; k--) { var pk = C.producto(b.lineas[k].p); if (pk && pk.servicio) b.lineas.splice(k, 1); }
    precios(b);
    // Propuesta: la venta a medias lleva la marca de esta carga de la página (vea «recuperada», más abajo)
    if (b.lineas.length) b.armando = { sesion: SESION, hora: C.ahora(), quien: b.vendedor };
    if (b.vale && (!valeDe(b) || C.vale(b.vale.id).cliente !== b.cliente)) { var vq = C.vale(b.vale.id); delete b.vale; C.guardar(); if (vq) C.aviso('Quitamos el vale ' + vq.codigo + ': es de ' + C.cliente(vq.cliente).nombre + ' o ya no se puede usar.', { icono: 'ticket' }); }
    var xp = puntosCli(b), sinPuntos = revisarPuntos(b, xp);
    if (sinPuntos) C.aviso('Quitamos los puntos de esta venta: ' + sinPuntos + '.', { icono: 'ticket' });
    var cli = C.cliente(b.cliente), tipo = C.tipoComp(compDe(b)), t = total(b), P = pdv(), modo = C.modoVenta();
    var vale = valeDe(b), mv = montoVale(b), mp = montoPuntos(b), falta = r2(t - mv - mp);
    var porModelo = {};
    b.lineas.forEach(function (l) { porModelo[l.p] = (porModelo[l.p] || 0) + l.cant; });
    var bc = document.getElementById('pdv-cliente');
    bc.innerHTML = C.ic('user') + '<span class="pdv-cliente__texto"><small>Cliente</small><b>' + e(cli.nombre) + '</b>' +
      (cli.ruc ? '<span class="mono suave chico">RUC ' + e(cli.ruc) + '</span>' : cli.dni ? '<span class="mono suave chico">DNI ' + e(cli.dni) + '</span>' : '') +
      // RF-VEN-07: con el límite prendido, la caja ve cuánto debe antes de cobrar
      (function () { var lim = C.limiteDe(cli), debe = lim == null ? 0 : debeCliente(cli.id);
        return debe > 0 ? '<span class="suave chico">Debe ' + C.soles(debe) + ' de su límite de ' + C.soles(lim) + '</span>' : ''; })() +
      '</span>' + C.ic('chevron-right', 'ic-16');
    var pc = document.getElementById('pdv-comp');
    if (modo === 'electronica') {
      // Ola 2, «Nuevo RUS con boleta electrónica»: solo se ofrece lo que da el régimen del negocio (un dato)
      var dan = C.comprobantesPermitidos();
      if (!dan.some(function (c) { return c.id === b.comp; })) { b.comp = dan[0].id; C.guardar(); tipo = C.tipoComp(compDe(b)); }
      pc.innerHTML = dan.length > 1
        ? '<div class="segmento segmento-ancho" role="radiogroup" aria-label="Comprobante">' + dan.map(function (c) {
            return '<button role="radio" aria-checked="' + (b.comp === c.id) + '" data-accion="pdv-comp" data-valor="' + c.id + '">' + e(c.nombre) + '</button>'; }).join('') + '</div>'
        : (function () {
            var noDa = D.comprobantes.filter(function (c) { return c.electronico && dan.indexOf(c) < 0; });
            return '<div class="pdv-modo">' + C.ic('file-text', 'ic-16') + '<span><b>' + e(dan[0].nombre) + ' electrónica</b><span class="suave chico">Su régimen, ' + e((C.E.negocioDatos || {}).regimen || '') +
              (noDa.length ? ', no da ' + e(noDa.map(function (c) { return primeraMin(c.nombre); }).join(' ni ')) : '') + '.' +
              (noDa.some(function (c) { return c.pideRuc; }) ? ' A un cliente con RUC también le sale ' + e(primeraMin(dan[0].nombre)) + '.' : '') + '</span></span></div>';
          })();
    } else if (modo === 'talonario') {
      pc.innerHTML = '<div class="pdv-modo">' + C.ic('file-text', 'ic-16') + '<span><b>Boleta de talonario</b><span class="suave chico">Entregue su boleta de papel. Aquí queda anotada la venta.</span></span></div>' +
        (C.regla('talonario-numero') ? '<div class="campo"><label for="pdv-talonario">Número de su boleta de talonario</label><input class="control mono" id="pdv-talonario" inputmode="numeric" data-entrada="pdv-talonario" value="' + e(b.talonario || '') + '" placeholder="Por ejemplo, 001-000245"></div>' : '');
    } else {
      pc.innerHTML = '<div class="pdv-modo">' + C.ic('info', 'ic-16') + '<span><b>Venta sin comprobante</b><span class="suave chico">Su negocio no tiene RUC: la venta queda anotada y no se entrega nada al cliente.</span></span></div>';
    }

    var cont = document.getElementById('pdv-lineas');
    cont.innerHTML = b.lineas.length ? b.lineas.map(function (l, i) {
      var p = C.producto(l.p), stock = C.stockVar(p, l.v, C.E.sesion.sede), base = C.precioVar(p, l.v), sep = stock - libre(p, l.v);
      var pista = C.pistaMayor ? C.pistaMayor(p, porModelo[l.p]) : '';
      var nota = l.cant > stock ? C.estadoHTML({ t: 'En esta sede hay ' + stock, tono: 'aviso', ic: 'alert' })
        : sep > 0 && l.cant > stock - sep ? C.estadoHTML({ t: 'Hay ' + stock + ', ' + sep + (dePedidos(p, l.v) ? ' separadas para un pedido u otro cliente' : ' separadas para otro cliente'), tono: 'aviso', ic: 'lock' })
        : l.regalo ? ''
        : (l.promo ? C.estadoHTML({ t: '', tono: 'ok', ic: 'tag' }).replace('<span></span>', '<span>' + C.notaPrecio(l) + '</span>') : '') +
          (l.desc ? '<span class="suave">Descuento ' + C.soles(l.desc) + '</span>'
          : !l.promo && l.precio !== base ? '<span class="suave">Precio cambiado, antes ' + C.soles(base) + '</span>' : '');
      if (pista && !(l.cant > stock) && !l.regalo) nota += '<span class="suave">' + e(pista) + '</span>';
      // Propuesta: la prenda de regalo dice su motivo y no suma más unidades sin volver a pedirlo
      if (l.regalo) nota += C.estadoHTML({ t: 'De regalo: ' + l.regalo.motivo, tono: 'ok', ic: 'package' });
      return '<div class="pdv-linea' + (l.regalo ? ' pv-regalo' : '') + '">' +
        '<button class="pdv-linea__info" data-accion="pdv-linea" data-i="' + i + '" aria-label="Cambiar ' + e(p.nombre) + (l.regalo ? ', de regalo' : '') + '">' +
          '<b>' + e(p.nombre) + '</b>' +
          '<span class="suave chico">' + (l.v ? e(C.etiquetaVariante(p, l.v)) + ', ' : '') + (l.regalo ? 'vale ' + C.soles(l.regalo.valor) + ' c/u' : C.soles(l.precio) + ' c/u') + '</span>' +
          (nota ? '<span class="chico pdv-linea__nota">' + nota + '</span>' : '') +
        '</button>' +
        '<b class="num peso pdv-linea__monto">' + C.soles(l.cant * l.precio - (l.desc || 0) - (l.descPromo || 0)) + '</b>' +
        '<div class="paso"><button data-accion="pdv-menos" data-i="' + i + '" aria-label="Quitar uno de ' + e(p.nombre) + '">' + C.ic(l.cant > 1 ? 'minus' : 'x', 'ic-16') + '</button>' +
          '<span class="num" aria-label="Cantidad">' + l.cant + '</span>' +
          '<button data-accion="pdv-mas" data-i="' + i + '"' + (l.regalo ? ' disabled' : '') + ' aria-label="Agregar uno de ' + e(p.nombre) + '">' + C.ic('plus', 'ic-16') + '</button></div>' +
      '</div>';
    }).join('') : '<div class="pdv-vacia">' + C.ic('scan', 'ic-28') + '<b>Toque un producto o escanee su código</b>' +
      '<span class="suave chico solo-compu">Para buscar, <kbd>/</kbd>. Para cobrar, <kbd>F9</kbd>.</span></div>';

    var problema = !b.lineas.length ? 'Agregue al menos un producto.'
      : tipo.pideRuc && !cli.ruc ? 'Para una factura, elija un cliente con RUC.'
      : faltaTalonario(b) ? faltaTalonario(b)
      : faltaDoc(tipo, cli, t) ? 'Una boleta de más de ' + C.soles(tipo.pideDocDesde) + ' lleva el DNI del cliente. Toque «Cliente».' : '';
    var igv = tipo.impuesto ? t - t / (1 + D.igv) : 0;
    var boton = cobraAqui()
      ? '<button class="btn btn-principal pdv-cobrar" data-accion="pdv-cobrar" aria-keyshortcuts="F9" title="Atajo: F9"' + (problema ? ' aria-disabled="true"' : '') + ' aria-describedby="pdv-porque">' +
        C.ic('banknote') + (b.lineas.length && falta <= 0 ? 'Terminar la venta' : 'Cobrar ' + C.soles(falta)) + '</button>'
      : '<button class="btn btn-principal pdv-cobrar" data-accion="pdv-enviar"' + (b.lineas.length ? '' : ' aria-disabled="true"') + '>' + C.ic('send') + 'Enviar a la caja</button>';
    document.getElementById('pdv-pie').innerHTML =
      (P.red ? '' : '<p class="aviso">' + C.ic('wifi-off', 'ic-16') + '<span>' + (enPiso() && !cobraAqui() ? 'Sin internet: al enviarla, la caja escanea un código en su pantalla.' : 'Sin internet puede seguir vendiendo. La venta se guarda en esta caja y sube sola al volver la conexión.') + '</span></p>') +
      '<dl class="pdv-totales">' +
        '<dt>' + C.cuenta(unidades(b), 'producto', 'productos') + '</dt><dd></dd>' +
        (tipo.impuesto && b.lineas.length ? '<dt>Incluye IGV</dt><dd class="num">' + C.soles(igv) + '</dd>' : '') +
        (vale || mp ? '<dt>Total</dt><dd class="num">' + C.soles(t) + '</dd>' +
          (vale ? '<dt><span class="pdv-vale">' + C.ic('ticket', 'ic-16') + 'Vale <span class="mono">' + e(vale.codigo) + '</span><button class="enlace chico" data-accion="pdv-sin-vale">Quitar</button></span></dt><dd class="num">−' + C.soles(mv) + '</dd>' : '') +
          // Propuesta: los puntos que usa, con «Quitar» como el vale
          (mp ? '<dt><span class="pdv-vale pv-puntos">' + C.ic('ticket', 'ic-16') + e(C.cuenta(b.puntos.n, 'punto', 'puntos')) + '<button class="enlace chico" data-accion="pdv-sin-puntos">Quitar</button></span></dt><dd class="num">−' + C.soles(mp) + '</dd>' : '') +
          '<dt class="pdv-total">Falta cobrar</dt><dd class="pdv-total num">' + C.soles(falta) + '</dd>'
        : '<dt class="pdv-total">Total</dt><dd class="pdv-total num">' + C.soles(t) + '</dd>') +
      '</dl>' +
      (function () {
        // Si los puntos ya cubren todo, no queda nada que pagar con un vale
        var usarVale = b.lineas.length && !vale && falta > 0 && cobraAqui() && C.elegirVale && enPlan('vales') ? '<button class="enlace chico pdv-usar-vale" data-accion="pdv-vale">' + C.ic('ticket', 'ic-16') + 'Usar un vale</button>' : '';
        // Propuesta: «Usar puntos» sale si el cliente tiene para canjear y la venta llega a lo mínimo
        var usarPts = b.lineas.length && !b.puntos && cobraAqui() && xp && xp.canjea && maxPuntos(b, xp) >= xp.minimo
          ? '<button class="enlace chico pdv-usar-vale pv-usar-puntos" data-accion="pdv-puntos">' + C.ic('ticket', 'ic-16') + 'Usar puntos: tiene ' + e(C.numero(xp.puntos)) + '</button>' : '';
        return usarPts ? '<div class="pv-usar">' + usarVale + usarPts + '</div>' : usarVale;
      })() +
      (problema && b.lineas.length ? '<p class="estado neutro" id="pdv-porque">' + C.ic('info') + '<span>' + e(problema) + '</span></p>' : '<span id="pdv-porque" class="oculto">' + e(problema) + '</span>') +
      '<div class="pdv-botones' + (cobraAqui() && C.abrirSeparar && enPlan('separaciones') ? ' pdv-botones--tres' : '') + '">' +
        '<button class="btn btn-2" data-accion="pdv-poner-espera"' + (b.lineas.length ? '' : ' disabled') + '>' + C.ic('clock') + 'En espera</button>' +
        (cobraAqui() && C.abrirSeparar && enPlan('separaciones') ? '<button class="btn btn-2" data-accion="pdv-separar"' + (b.lineas.length ? '' : ' disabled') + '>' + C.ic('hand-coins') + 'Separar</button>' : '') +
        boton + '</div>';

    var cel = document.getElementById('pdv-pie-cel');
    cel.hidden = !puedeArmar();
    cel.innerHTML = '<button class="btn btn-2" data-accion="pdv-ver-venta" data-valor="1"' + (b.lineas.length ? '' : ' disabled') + '>' +
        C.ic('receipt') + 'La venta<span class="cuenta">' + unidades(b) + '</span></button>' +
      (cobraAqui() ? '<button class="btn btn-principal" data-accion="pdv-cobrar"' + (problema ? ' aria-disabled="true"' : '') + '>' + (b.lineas.length && falta <= 0 ? 'Terminar la venta' : 'Cobrar ' + C.soles(falta)) + '</button>'
        : '<button class="btn btn-principal" data-accion="pdv-enviar"' + (b.lineas.length ? '' : ' aria-disabled="true"') + '>' + C.ic('send') + 'Enviar a la caja</button>');
    document.getElementById('pdv').classList.toggle('ver-venta', vista.verVenta);
  }

  /* ---------- Agregar: la talla y el color en una cuadrícula ---------- */
  function agregar(p, clave, cuanto) {
    if (!puedeArmar()) { avisoCerrada(); return false; }
    // La prenda de regalo va en su propia línea: lo que se agrega después se cobra (propuesta)
    var b = borrador(), ya = b.lineas.find(function (l) { return l.p === p.id && l.v === clave && !l.regalo; });
    var deRegalo = b.lineas.reduce(function (a, l) { return a + (l.p === p.id && l.v === clave && l.regalo ? l.cant : 0); }, 0);
    var sep = separadaPara(p, clave, (ya ? ya.cant : 0) + deRegalo + (cuanto || 1));
    if (sep) { avisoSeparada(p, clave, sep); return false; }
    if (ya) ya.cant += cuanto || 1;
    else b.lineas.push({ p: p.id, v: clave, cant: cuanto || 1, precio: C.precioVar(p, clave), costo: p.costo });
    C.guardar(); pintarGrilla(); pintarVenta(); pintarBarra();
    var q = document.getElementById('pdv-q');
    if (q && q.value) { q.value = ''; vista.q = ''; pintarCats(); pintarGrilla(); }
    return true;
  }

  // Propuesta, regla «Vender solo con la caja abierta»: con la caja cerrada, la caja ofrece abrirla ahí mismo
  function avisoCerrada() {
    if (C.todaviaNoVende() || !C.yoPuedo('caja')) { C.aviso('Primero abra la caja.', { icono: 'lock' }); return; }
    C.aviso('Primero abra la caja.', { icono: 'lock', boton: 'Abrir la caja', fn: function () { C.abrirCaja(cajaId()); } });
  }

  // Lo que el sistema da sin stock se vende igual si la prenda está en la mano (RF-CAT-10)
  function agregarSinStock(p, clave) {
    var etiqueta = p.nombre + (clave ? ', ' + C.etiquetaVariante(p, clave) : '');
    function listo() { agregar(p, clave); C.aviso('Agregó ' + etiqueta + '. El sistema decía que no había: al cobrar queda un aviso en «Por resolver».', { icono: 'alert', ms: 4200 }); }
    if (C.regla('sin-stock') === 'permiso') C.autorizar({ accion: 'vender ' + etiqueta + ', que el sistema da sin stock', regla: 'sin-stock', valor: 'autorizar', quien: borrador().vendedor, alOk: listo });
    else listo();
  }
  function elegirVariante(p) {
    var sede = C.E.sesion.sede;
    if (!p.ejes.length) {
      if (!C.stockVar(p, '', sede)) { agregarSinStock(p, ''); return; }
      var s0 = separadaPara(p, '', enVenta(p) + 1); if (s0) { avisoSeparada(p, '', s0); return; }
      if (agregar(p, '')) C.aviso('Agregó ' + p.nombre + '.', { icono: 'plus', ms: 2200 }); return;
    }
    // El número es lo que se puede vender: lo separado para otro cliente no cuenta.
    // Propuesta, regla «Ver el stock de otras sedes al vender»: debajo, en gris, lo libre en las otras sedes.
    var verOtras = !!C.regla('stock-otras-sedes') && otrasSedes().length > 0, algunaOtra = false;
    var celda = function (clave, etiqueta) {
      var hay = C.stockVar(p, clave, sede), n = Math.max(0, libre(p, clave)), sp = hay - n, ot = verOtras ? libreOtras(p, clave) : 0;
      if (ot) algunaOtra = true;
      return '<button class="pdv-celda' + (n ? '' : ' pdv-celda--sin') + (ot ? ' pv-celda-otras' : '') + '" data-clave="' + e(clave) + '" data-hay="' + hay + '" aria-label="' + e(etiqueta) + ', ' + (n ? n + ' en esta sede' : sp > 0 ? 'todas separadas' : 'el sistema dice que no hay') + (n && sp > 0 ? ', y ' + sp + ' separadas' : '') + (ot ? ', ' + ot + ' en otras sedes' : '') + '">' +
        (n ? '<b class="num">' + n + '</b>' : sp > 0 ? C.ic('lock', 'ic-16') : '<span class="num">0</span>') + (ot ? '<small class="pv-otras num" aria-hidden="true">+' + ot + '</small>' : '') + '</button>';
    };
    var cuerpo;
    if (p.ejes.length === 1) {
      cuerpo = '<div class="pdv-uno">' + p.ejes[0].v.map(function (val) {
        var hay = C.stockVar(p, val, sede), n = Math.max(0, libre(p, val)), ot = verOtras ? libreOtras(p, val) : 0;
        if (ot) algunaOtra = true;
        return '<button class="chip vchip' + (n ? '' : ' vchip--sin') + '" data-clave="' + e(val) + '" data-hay="' + hay + '">' + C.valorHTML(p.ejes[0].a, val) + ' <small>' + (n || (hay ? 'separadas' : 'sin stock')) + '</small>' +
          (ot ? '<small class="pv-otras num">+' + ot + '</small>' : '') + '</button>';
      }).join('') + '</div>';
    } else {
      // Filas: el primer eje (la talla). Columnas: el segundo (el color). Cada celda dice cuántas hay aquí.
      var filas = p.ejes[0], cols = p.ejes[1];
      cuerpo = '<div class="pdv-matriz-caja"><table class="pdv-matriz"><thead><tr><th><span class="oculto">' + e(C.atributo(filas.a).nombre) + '</span></th>' +
        cols.v.map(function (c) { return '<th scope="col">' + C.valorHTML(cols.a, c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        filas.v.map(function (f) {
          return '<tr><th scope="row">' + e(C.valor(filas.a, f).nombre) + '</th>' + cols.v.map(function (c) {
            return '<td>' + celda(f + '|' + c, C.valor(filas.a, f).nombre + ', ' + C.valor(cols.a, c).nombre) + '</td>';
          }).join('') + '</tr>';
        }).join('') + '</tbody></table></div>';
    }
    var el = C.dialogo('<div class="dialogo__cuerpo pdv-elegir">' +
      '<div class="prod">' + C.mini(p, 'mini-56') + '<span class="prod__texto" style="flex:1"><h2 tabindex="-1">' + e(p.nombre) + '</h2><span>' + C.soles(p.precio) + '</span></span>' +
        '<button class="btn-ico" data-accion="cerrar-capa" aria-label="Cerrar">' + C.ic('x') + '</button></div>' +
      '<p class="medio chico">Toque ' + (p.ejes.length > 1 ? 'la talla y el color' : 'la opción') + ' que se lleva. El número es lo que hay en esta sede. Si el sistema dice 0 y la tiene en la mano, tóquela igual.' + ((C.reservado && C.reservado(p, null, sede)) || dePedidosTotal(p) ? ' Con candado: está separada para otro cliente o para un pedido.' : '') + '</p>' +
      cuerpo + (algunaOtra ? '<p class="suave chico pv-otras-nota">' + C.ic('store', 'ic-16') + '<span>El número con + es lo que hay en ' + e(nombresOtras()) + '.' +
        (C.tieneFuncion('sedes') ? ' Pídalo con un traslado.' : '') + '</span></p>' : '') +
      '</div>', 'dialogo-chico pdv-dialogo');
    el.querySelector('h2').focus();
    el.addEventListener('click', function (ev) {
      var bt = ev.target.closest('[data-clave]');
      if (!bt || bt.disabled) return;
      C.cerrar();
      if (bt.dataset.hay === '0') { agregarSinStock(p, bt.dataset.clave); return; }
      if (agregar(p, bt.dataset.clave)) C.aviso('Agregó ' + p.nombre + ', ' + C.etiquetaVariante(p, bt.dataset.clave) + '.', { icono: 'plus', ms: 2200 });
    });
  }

  // Lo que hace el lector de código de barras: escribe 13 números y un Enter
  function porCodigo(q) {
    // Propuesta: también por los otros códigos de fábrica; la etiqueta de un producto que se unió a otro lleva al que quedó (productos.js)
    if (C.varianteDeBarras) { var h = C.varianteDeBarras(q); return h && !h.p.servicio ? { p: h.p, clave: h.clave } : null; }
    for (var k = 0; k < C.E.productos.length; k++) {
      if (C.E.productos[k].servicio) continue;
      var p = C.E.productos[k], v = C.variantes(p).find(function (x) { return C.barras(p, x.clave) === q || (p.barrasFabrica || {})[x.clave] === q; });
      if (v) return { p: p, clave: v.clave };
    }
    return null;
  }

  /* ---------- Cambiar una línea ---------- */
  // Propuesta, regla «Precio mínimo por producto»: el mínimo de cada producto lo da C.precioMinimo (los precios).
  // Sin esa función, o sin mínimo para el producto, no hay tope por abajo.
  function minimoDe(p, clave) {
    var n = C.precioMinimo ? C.precioMinimo(p.id, clave) : null;
    return n == null || n === '' || isNaN(+n) || +n <= 0 ? null : +n;
  }
  // Quien vende no pide un PIN si su rol ya tiene el permiso que pide la regla («Nadie autoriza lo suyo»)
  function pidePin(valor, quien) { var m = C.miembro(quien); return (valor === 'autorizar' || valor === 'autorizar-reservado') && !(m && C.puede(m.rol, valor)); }
  function editarLinea(i) {
    var b = borrador(), l = b.lineas[i], p = C.producto(l.p), m = C.miembro(b.vendedor);
    if (l.regalo) { verRegalo(i); return; }
    var tope = m ? C.topeDescuento(m.rol) : null, lista = C.precioVar(p, l.v), auto = l.auto != null ? l.auto : lista;
    var vp = C.regla('vendedor-precio'), pm = C.regla('precio-minimo'), min = pm !== 'no' ? minimoDe(p, l.v) : null;
    C.panel({
      titulo: p.nombre,
      html: (l.v ? '<p class="medio">' + e(C.etiquetaVariante(p, l.v)) + ', <span class="mono">' + e(C.codigoVariante(p, l.v)) + '</span></p>' : '') +
        '<div class="fila-campos">' +
          '<div class="campo"><label for="ln-precio">Precio de cada uno</label><input class="control control-monto" id="ln-precio" inputmode="decimal" value="' + e(C.soles(l.precio)) + '"></div>' +
          '<div class="campo"><label for="ln-desc">Descuento en total (si hay)</label><input class="control control-monto" id="ln-desc" inputmode="decimal" placeholder="' + e(C.soles(0)) + '" value="' + (l.desc ? e(C.soles(l.desc)) : '') + '"></div>' +
        '</div>' +
        (l.promo && !l.manual ? '<p class="medio chico">' + C.ic('tag', 'ic-16') + ' ' + C.notaPrecio(l) + '. Si cambia el precio, la promoción se quita de esta prenda.</p>' : '') +
        (l.manual ? '<button class="enlace" id="ln-auto" style="align-self:flex-start">' + C.ic('undo', 'ic-16') + 'Volver al precio de la caja</button>' : '') +
        '<p class="suave chico">El precio de la lista es ' + C.soles(lista) + '. Si lo cambia, queda anotado quién lo cambió.' +
          // Bajar el precio cuenta para el tope igual que un descuento (vea «baja», abajo). Con la regla «Pasar el tope de
          // descuento» apagada, como viene de fábrica (EX-27), no se pide nada y el texto no promete una autorización
          (tope == null ? '' : C.regla('pasar-tope') === 'no'
            ? ' Si ' + e(C.persona(b.vendedor).corto) + ' pasa su tope de ' + C.pct(tope) + ', con el precio o con el descuento, queda anotado a su nombre.'
            : ' ' + e(C.persona(b.vendedor).corto) + ' puede bajar hasta ' + C.pct(tope) + ' sin pedir nada, con el precio o con el descuento; más que eso, ' + e(C.textoRegla(C.reglaDef('pasar-tope'), C.regla('pasar-tope')).charAt(0).toLowerCase() + C.textoRegla(C.reglaDef('pasar-tope'), C.regla('pasar-tope')).slice(1)) + '.') +
          // Propuesta: lo que piden las reglas «El vendedor cambia el precio…» y «Precio mínimo por producto»
          (pidePin(vp, b.vendedor) ? ' Para cambiar el precio, ' + e(C.permisoDef(vp).quien) + ' ' + C.ponePin() + '.' : '') +
          (min != null ? ' No baja de ' + C.soles(min) + (pidePin(pm, b.vendedor) ? ' sin ' + (C.conPin('autoriza') ? 'un PIN' : 'un visto bueno') : '') + '.' : '') + '</p>' +
        '<div id="ln-error"></div>' +
        '<button class="enlace pv-enlace-izq" id="ln-regalo">' + C.ic('package', 'ic-16') + 'Va de regalo</button>' +
        '<button class="enlace" id="ln-quitar" style="align-self:flex-start">' + C.ic('x', 'ic-16') + 'Quitar de la venta</button>',
      pie: '<button class="btn btn-principal" id="ln-ok">' + C.ic('check') + 'Guardar</button>',
      alMontar: function (el) {
        el.querySelector('#ln-ok').addEventListener('click', function () {
          var precio = C.leerMonto(el.querySelector('#ln-precio').value), dv = el.querySelector('#ln-desc').value.trim(), desc = dv ? C.leerMonto(dv) : 0, err = '';
          if (isNaN(precio) || precio <= 0) err = 'Escriba un precio mayor que cero.';
          else if (isNaN(desc) || desc < 0) err = 'El descuento es un monto en soles, por ejemplo 5.00.';
          else if (desc >= precio * l.cant) err = 'El descuento no puede ser igual o mayor que lo que cuesta.';
          el.querySelector('#ln-error').innerHTML = err ? '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(err) + '</span></p>' : '';
          if (err) return;
          // Un precio que ya se autorizó sigue valiendo mientras no cambie
          var yaPrecio = !!l.autorizo && (l.autorizoPor || []).indexOf('precio') >= 0 && Math.abs(precio - l.precio) < 0.004;
          function aplicar(autorizo, que) {
            // La prenda que vino de una cotización deja de contar como cotizada cuando aquí le cambian el precio o el
            // descuento: desde ahí se mide como cualquier prenda de la caja (vea «Pasó su tope», en guardarVenta)
            if (l.cotizada && (Math.abs(precio - l.precio) > 0.004 || Math.abs(desc - (l.desc || 0)) > 0.004)) delete l.cotizada;
            l.precio = Math.round(precio * 100) / 100; l.desc = Math.round(desc * 100) / 100 || 0;
            if (Math.abs(l.precio - auto) > 0.004) l.manual = true; else delete l.manual;
            if (yaPrecio && l.manual && que.indexOf('precio') < 0) que = que.concat('precio');
            if (autorizo) { l.autorizo = autorizo; l.autorizoPor = que; }
            else if (yaPrecio && l.manual) l.autorizoPor = ['precio'];
            else { delete l.autorizo; delete l.autorizoPor; }
            C.guardar(); C.cerrarTodo(); pintarVenta();
            if (autorizo) C.aviso((que.length === 1 && que[0] === 'tope' ? 'Descuento' : 'Cambio') + ' autorizado por ' + C.persona(autorizo).corto + '. Queda a nombre de los dos.', { icono: 'shield-check' });
          }
          // Cuánto baja respecto del precio de la lista: el tope del rol lo dice la regla (RF-VEN-03)
          var baja = 1 - (precio * l.cant - desc) / (lista * l.cant), cada = (precio * l.cant - desc) / l.cant, pedir = [];
          if (tope != null && baja > tope + 0.0005) pedir.push({ regla: 'pasar-tope', valor: C.regla('pasar-tope'), que: 'tope', accion: 'un descuento de ' + C.pct(baja) + ' en ' + p.nombre });
          // Propuesta: cambiar el precio y bajar del mínimo piden su PIN; si piden varios, se pide una sola vez
          if (Math.abs(precio - auto) > 0.004 && !yaPrecio && pidePin(vp, b.vendedor)) pedir.push({ regla: 'vendedor-precio', valor: vp, que: 'precio', accion: 'cambiar el precio de ' + p.nombre + ' a ' + C.soles(precio) });
          if (min != null && cada < min - 0.004 && pidePin(pm, b.vendedor)) pedir.push({ regla: 'precio-minimo', valor: pm, que: 'minimo', accion: 'venderlo a ' + C.soles(cada) + ', debajo de su mínimo de ' + C.soles(min) });
          pedir = pedir.filter(function (x) { return x.valor !== 'no'; });
          if (!pedir.length) { aplicar(null, []); return; }
          var o = { accion: pedir.map(function (x) { return x.accion; }).join(' y '), regla: pedir[0].regla, quien: b.vendedor, alOk: function (id) { aplicar(id, pedir.map(function (x) { return x.que; })); } };
          if (pedir.length > 1) {
            o.valor = pedir.some(function (x) { return x.valor === 'autorizar-reservado'; }) ? 'autorizar-reservado' : 'autorizar';
            o.porque = 'Lo piden las reglas ' + pedir.map(function (x) { return '«' + C.reglaDef(x.regla).t + '»'; }).join(' y ') + '. Las cambia el dueño en Ajustes.';
          } else if (pedir[0].regla !== 'pasar-tope') o.valor = pedir[0].valor;
          C.autorizar(o);
        });
        el.querySelector('#ln-regalo').addEventListener('click', function () { C.cerrarTodo(); darRegalo(i); });
        el.querySelector('#ln-quitar').addEventListener('click', function () { C.cerrarTodo(); quitar(i); });
        var la = el.querySelector('#ln-auto'); if (la) la.addEventListener('click', function () {
          delete l.manual;
          // Lo autorizado del precio ya no hace falta: queda lo del descuento, si había
          if (l.autorizoPor) { l.autorizoPor = l.autorizoPor.filter(function (x) { return x === 'tope'; }); if (!l.autorizoPor.length) { delete l.autorizo; delete l.autorizoPor; } }
          C.guardar(); C.cerrarTodo(); pintarVenta();
        });
      }
    });
  }

  /* ---------- Propuesta: la prenda de regalo ----------
     No está en las olas 0 a 4. La prenda sale a precio 0, descuenta el stock y queda con su motivo y con quién la dio
     o la autorizó, según la regla «Dar una prenda de regalo». En el comprobante va como regalo, con su valor: es una
     operación gratuita y el contador debe confirmar cómo se emite. */
  function darRegalo(i) {
    var b = borrador(), l = b.lineas[i], p = C.producto(l.p), valor = C.precioVar(p, l.v), est = { cant: 1, motivo: '' };
    var regla = C.regla('regalo'), pin = pidePin(regla, b.vendedor);
    C.panel({
      titulo: 'Va de regalo',
      html: '<div class="prod">' + C.mini(p, 'mini-56') + '<span class="prod__texto"><b>' + e(p.nombre) + '</b><span>' + (l.v ? e(C.etiquetaVariante(p, l.v)) + ', ' : '') + 'vale ' + C.soles(valor) + '</span></span></div>' +
        (l.cant > 1 ? '<div class="campo"><span class="campo__rotulo" id="rg-cant-r">¿Cuántas van de regalo?</span><div class="paso pv-paso" role="group" aria-labelledby="rg-cant-r">' +
          '<button type="button" data-rg="-1" aria-label="Una menos">' + C.ic('minus', 'ic-16') + '</button><span class="num" id="rg-cant" aria-live="polite">1</span>' +
          '<button type="button" data-rg="1" aria-label="Una más">' + C.ic('plus', 'ic-16') + '</button></div><span class="campo__nota">De las ' + l.cant + ' de la venta. Las demás se cobran.</span></div>' : '') +
        '<div class="campo"><span class="campo__rotulo" id="rg-mot-r">¿Por qué?</span><div class="chips" role="radiogroup" aria-labelledby="rg-mot-r">' + D.pdvMotivosRegalo.map(function (t) {
          return '<button type="button" class="chip" role="radio" aria-checked="false" aria-pressed="false" data-motivo="' + e(t) + '">' + e(t) + '</button>'; }).join('') + '</div></div>' +
        '<div class="campo"><label for="rg-otro">Otro motivo</label><input class="control" id="rg-otro" autocomplete="off" placeholder="Por ejemplo, trajo a una amiga"><div id="rg-error"></div></div>' +
        '<p class="aviso info">' + C.ic('file-text', 'ic-16') + '<span>Sale a ' + C.soles(0) + ' y descuenta el stock. En el comprobante va como regalo, con su valor. <span class="etiqueta">Propuesta</span></span></p>' +
        '<p class="suave chico">' + (pin ? 'Para darla, ' + e(C.permisoDef(regla).quien) + ' ' + C.ponePin() + '. Lo pide la regla «' + e(C.reglaDef('regalo').t) + '».'
          : 'Queda anotada con su motivo, a nombre de ' + e(C.persona(b.vendedor).corto) + '.') + '</p>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="rg-ok">' + C.ic(pin ? 'key-round' : 'package') + (pin ? 'Pedir autorización' : 'Dar de regalo') + '</button>',
      alMontar: function (el) {
        var chips = el.querySelectorAll('[data-motivo]'), otro = el.querySelector('#rg-otro'), error = el.querySelector('#rg-error');
        function marcar(bt) { chips.forEach(function (x) { x.setAttribute('aria-checked', String(x === bt)); x.setAttribute('aria-pressed', String(x === bt)); }); }
        chips.forEach(function (bt) { bt.addEventListener('click', function () { marcar(bt); est.motivo = bt.dataset.motivo; otro.value = ''; error.innerHTML = ''; }); });
        otro.addEventListener('input', function () { if (otro.value.trim()) { marcar(null); est.motivo = ''; error.innerHTML = ''; } });
        el.querySelectorAll('[data-rg]').forEach(function (bt) { bt.addEventListener('click', function () {
          est.cant = Math.min(l.cant, Math.max(1, est.cant + +bt.dataset.rg)); el.querySelector('#rg-cant').textContent = est.cant;
        }); });
        el.querySelector('#rg-ok').addEventListener('click', function () {
          var motivo = otro.value.trim() || est.motivo;
          if (!motivo) { error.innerHTML = '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>Elija o escriba por qué va de regalo.</span></p>'; return; }
          var hecho = function (autorizo) { ponerRegalo(i, est.cant, motivo, autorizo); };
          if (!pin) { hecho(null); return; }
          C.autorizar({ accion: 'dar de regalo ' + (est.cant > 1 ? est.cant + ' de ' : '') + p.nombre, regla: 'regalo', valor: regla, quien: b.vendedor, alOk: hecho });
        });
      }
    });
  }
  function ponerRegalo(i, n, motivo, autorizo) {
    var b = borrador(), l = b.lineas[i], p = C.producto(l.p), antes = C.copia(b.lineas), valor = C.precioVar(p, l.v);
    var r = { p: l.p, v: l.v, cant: n, precio: 0, costo: l.costo, manual: true, base: valor, regalo: { motivo: motivo, valor: valor, quien: b.vendedor, autorizo: autorizo || null } };
    if (n >= l.cant) b.lineas.splice(i, 1, r); else { l.cant -= n; b.lineas.splice(i + 1, 0, r); }
    C.guardar(); C.cerrarTodo(); pintarGrilla(); pintarVenta();
    C.aviso((n > 1 ? 'Van de regalo ' + n + ': ' : 'Va de regalo: ') + p.nombre + (autorizo ? '. Autorizó ' + C.persona(autorizo).corto : '') + '.', { icono: 'package', boton: 'Deshacer', fn: function () {
      b.lineas.splice.apply(b.lineas, [0, b.lineas.length].concat(antes)); C.guardar(); pintarGrilla(); pintarVenta();
    } });
  }
  function verRegalo(i) {
    var b = borrador(), l = b.lineas[i], p = C.producto(l.p), g = l.regalo;
    C.panel({
      titulo: p.nombre,
      html: (l.v ? '<p class="medio">' + e(C.etiquetaVariante(p, l.v)) + ', <span class="mono">' + e(C.codigoVariante(p, l.v)) + '</span></p>' : '') +
        '<dl class="resumen-filas">' +
          '<dt>Va de regalo</dt><dd>' + C.cuenta(l.cant, 'prenda', 'prendas') + '</dd>' +
          '<dt>Por qué</dt><dd>' + e(g.motivo) + '</dd>' +
          '<dt>Vale</dt><dd class="num">' + C.soles(g.valor * l.cant) + '</dd>' +
          '<dt>' + (g.autorizo ? 'Autorizó' : 'La dio') + '</dt><dd>' + e(C.persona(g.autorizo || g.quien).nombre) + '</dd>' +
        '</dl>' +
        '<button class="enlace pv-enlace-izq" id="rg-cobrar">' + C.ic('undo', 'ic-16') + 'Ya no va de regalo</button>' +
        '<button class="enlace pv-enlace-izq" id="ln-quitar">' + C.ic('x', 'ic-16') + 'Quitar de la venta</button>',
      alMontar: function (el) {
        el.querySelector('#rg-cobrar').addEventListener('click', function () { sinRegalo(i); });
        el.querySelector('#ln-quitar').addEventListener('click', function () { C.cerrarTodo(); quitar(i); });
      }
    });
  }
  // Vuelve a cobrarse al precio de la caja; si ya había una línea que se cobra de la misma prenda, se juntan
  function sinRegalo(i) {
    var b = borrador(), l = b.lineas[i], p = C.producto(l.p), antes = C.copia(b.lineas);
    delete l.regalo; delete l.manual; delete l.base; l.precio = C.precioVar(p, l.v);
    var otra = b.lineas.find(function (x, k) { return k !== i && x.p === l.p && x.v === l.v && !x.regalo; });
    if (otra) { otra.cant += l.cant; b.lineas.splice(i, 1); }
    C.guardar(); C.cerrarTodo(); pintarGrilla(); pintarVenta();
    C.aviso(p.nombre + ' ya no va de regalo: se cobra.', { icono: 'undo', boton: 'Deshacer', fn: function () {
      b.lineas.splice.apply(b.lineas, [0, b.lineas.length].concat(antes)); C.guardar(); pintarGrilla(); pintarVenta();
    } });
  }
  function quitar(i) {
    var b = borrador(), l = b.lineas.splice(i, 1)[0], p = C.producto(l.p);
    C.guardar(); pintarGrilla(); pintarVenta(); pintarBarra();
    C.aviso('Quitó ' + p.nombre + '.', { icono: 'x', boton: 'Deshacer', fn: function () { b.lineas.splice(i, 0, l); C.guardar(); pintarGrilla(); pintarVenta(); pintarBarra(); } });
  }

  /* ---------- El cliente ---------- */
  function elegirCliente() {
    C.panel({
      titulo: 'Cliente',
      html: '<div class="campo"><label for="pc-q">Nombre, DNI o RUC</label><div class="control-ico">' + C.ic('search') + '<input class="control" id="pc-q" autocomplete="off" data-foco></div></div>' +
        '<div class="sugerencias pdv-clientes" role="listbox" aria-label="Clientes" id="pc-lista"></div>',
      alMontar: function (el) {
        var inp = el.querySelector('#pc-q'), lista = el.querySelector('#pc-lista');
        function pintar() {
          var q = inp.value.trim(), todos = C.clientes().filter(function (c) { return !q || C.coincide(c.nombre + ' ' + (c.ruc || '') + ' ' + (c.dni || ''), q); }).slice(0, 8);
          lista.innerHTML = todos.map(function (c) {
            return '<button class="sugerencia" role="option" aria-selected="' + (c.id === borrador().cliente) + '" data-cli="' + e(c.id) + '">' + C.ic('user') +
              '<span class="prod__texto"><b>' + e(c.nombre) + '</b><span>' + (c.ruc ? 'RUC ' + e(c.ruc) : c.dni ? 'DNI ' + e(c.dni) : c.celular ? e(c.celular) : 'Sin datos') + '</span></span></button>';
          }).join('') + (q && !C.clientes().some(function (c) { return C.norm(c.nombre) === C.norm(q); })
            ? '<button class="sugerencia" data-nuevo="1">' + C.ic('plus') + '<span>Crear cliente «' + e(q) + '»</span></button>' : '');
        }
        inp.addEventListener('input', pintar);
        lista.addEventListener('click', function (ev) {
          var bt = ev.target.closest('[data-cli], [data-nuevo]'); if (!bt) return;
          var b = borrador(), id = bt.dataset.cli;
          if (bt.dataset.nuevo) {
            var E = C.E; E.clientesNuevos = E.clientesNuevos || [];
            var c = { id: 'cli-' + Date.now(), nombre: inp.value.trim() }; E.clientesNuevos.push(c); id = c.id;
            C.aviso('Creó a ' + c.nombre + '. Complete su DNI o su celular después, desde Clientes.', { icono: 'user' });
          }
          b.cliente = id;
          var cli = C.cliente(id);
          // Solo cambia a factura si el régimen del negocio la da (D.comprobantesRegimen).
          if (cli.ruc && b.comp === 'boleta' && C.comprobantesPermitidos().some(function (c) { return c.id === 'factura'; })) { b.comp = 'factura'; C.aviso('Como tiene RUC, le preparamos factura.', { icono: 'info', boton: 'Deshacer', fn: function () { b.comp = 'boleta'; C.guardar(); pintarVenta(); } }); }
          C.guardar(); C.cerrarTodo(); pintarVenta();
        });
        pintar();
      }
    });
  }

  /* ---------- El PIN de caja: lo usan «quién vende» y las autorizaciones ---------- */
  // Tres PIN equivocados seguidos: espera un minuto y se avisa al encargado (RF-NEG-07).
  // En el celular, la huella o Face ID reemplazan el PIN (stack: la app con Expo).
  var errores = {};
  function tecladoPin(el, m, o) {
    var p = C.persona(m.id), escrito = '', bloq = m.pin && m.pin[cajaId()] === 'bloqueado', reloj = null;
    function espera() { var x = errores[m.id]; return x && x.hasta > Date.now() ? Math.ceil((x.hasta - Date.now()) / 1000) : 0; }
    function encargado() { var x = C.autorizadores(C.E.sesion.sede, m.id).find(function (a) { return C.rol(a.rol).ambito === 'sedes'; }) || C.autorizadores(C.E.sesion.sede, m.id)[0]; return x ? C.persona(x.id).corto : 'el dueño'; }
    function pintar(msg) {
      var seg = espera();
      el.innerHTML = '<div class="bloque__enc">' + (o.volver ? '<button class="enlace" data-volver="1">' + C.ic('arrow-left', 'ic-16') + 'Otra persona</button>' : '<span></span>') +
          '<button class="btn-ico" data-accion="cerrar-capa" aria-label="Cerrar">' + C.ic('x') + '</button></div>' +
        '<div class="pin-cab"><span class="avatar avatar-48">' + e(p.iniciales) + '</span><h2 tabindex="-1">' + e(o.titulo || 'Hola, ' + p.corto) + '</h2>' +
        (bloq ? '<p class="aviso error">' + C.ic('lock', 'ic-16') + '<span>Su PIN está en pausa en esta caja. Pida al encargado que lo libere desde Su equipo.</span></p>'
          : seg ? '<p class="aviso error" role="alert">' + C.ic('clock', 'ic-16') + '<span>Escribió mal el PIN 3 veces. Espere ' + seg + ' segundos; ya le avisamos a ' + e(encargado()) + '.</span></p>'
          : '<p class="medio chico">' + e(o.texto || 'Escriba su PIN de 6 números.') + '</p>') + '</div>' +
        (bloq || seg ? '' : '<div class="pin-puntos" aria-label="' + escrito.length + ' de 6 números">' + [0, 1, 2, 3, 4, 5].map(function (k) { return '<i class="' + (k < escrito.length ? 'lleno' : '') + '"></i>'; }).join('') + '</div>' +
          '<div id="pin-msg" aria-live="polite">' + (msg || '') + '</div>' +
          '<div class="teclado" role="group" aria-label="Teclado del PIN">' + ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'borrar'].map(function (t) {
            if (!t) return '<span></span>';
            return t === 'borrar' ? '<button data-tecla="borrar" aria-label="Borrar">' + C.ic('arrow-left') + '</button>' : '<button data-tecla="' + t + '" class="num">' + t + '</button>';
          }).join('') + '</div>' +
          '<button class="btn btn-2 btn-ancho solo-cel" data-huella="1">' + C.ic('fingerprint') + 'Usar su huella o Face ID</button>' +
          '<p class="suave chico pin-nota">' + C.ic('info', 'ic-16') + '<span>En la maqueta sirve cualquier PIN de 6 números. Con 000000 se ve el error.</span></p>');
      var h = el.querySelector('h2'); if (h) h.focus();
      clearTimeout(reloj);
      if (seg) reloj = setTimeout(function () { if (el.isConnected) pintar(); }, 1000);
    }
    function listo() { setTimeout(function () { o.alOk(m.id); }, 160); }
    function tecla(t) {
      if (bloq || espera()) return;
      if (t === 'borrar') escrito = escrito.slice(0, -1);
      else if (escrito.length < 6) escrito += t;
      pintar();
      if (escrito.length === 6) {
        if (escrito === '000000') {
          var x = errores[m.id] = errores[m.id] || { n: 0, hasta: 0 };
          x.n++; escrito = '';
          if (x.n >= 3) { x.n = 0; x.hasta = Date.now() + 60000; pintar(); return; }
          pintar('<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>Ese PIN no es. Le quedan ' + (3 - x.n) + ' intentos antes de esperar un minuto.</span></p>');
          return;
        }
        delete errores[m.id];
        listo();
      }
    }
    pintar();
    return { tecla: tecla, huella: function () { if (!bloq && !espera()) listo(); }, parar: function () { clearTimeout(reloj); } };
  }
  function enlazarTeclado(dlg, obtener) {
    dlg.onkeydown = function (ev) { var t = obtener(); if (!t) return; if (/^\d$/.test(ev.key)) t.tecla(ev.key); if (ev.key === 'Backspace') t.tecla('borrar'); };
    dlg.addEventListener('click', function (ev) {
      var t = obtener(); if (!t) return;
      var k = ev.target.closest('[data-tecla]'); if (k) { t.tecla(k.dataset.tecla); return; }
      if (ev.target.closest('[data-huella]')) t.huella();
    });
  }

  /* ---------- Autorizar: el PIN de otra persona, según la regla de la tienda (RF-VEN-04) ---------- */
  // o: { accion, regla, quien, excluir, alOk(quienAutorizo) }. Nadie autoriza lo suyo.
  // «excluir»: más personas que no pueden autorizar, por ejemplo todas las que contaron un conteo.
  // «gente»: quiénes pueden, cuando no lo dice un permiso sino el caso, como cerrar una caja abierta a nombre de otra
  // persona (EX-24, C.cerrarCaja en dinero.js). Con ella van «titulo», «texto», «textoPin» y «nadie», que dicen qué se hace
  // Sin PIN (EX-27, regla «Pedir el PIN de quien autoriza»), quien autoriza toca su nombre y basta
  C.autorizar = function (o) {
    var valor = o.valor || C.regla(o.regla), sede = C.E.sesion.sede, sinPin = !C.conPin('autoriza');
    if (!o.gente && valor === 'no') { o.alOk(null); return; }
    var gente = o.gente || C.autorizadores(sede, o.quien, valor).filter(function (m) { return C.puede(m.rol, valor) && (!o.excluir || o.excluir.indexOf(m.id) < 0); });
    var dlg = C.dialogo('<div class="dialogo__cuerpo" id="pin-autoriza"></div>', 'dialogo-chico pdv-dialogo'), caja = dlg.querySelector('#pin-autoriza'), t = null;
    function lista() {
      if (t) t.parar(); t = null;
      caja.innerHTML = '<div class="bloque__enc"><h2 tabindex="-1">' + e(o.titulo || 'Hace falta una autorización') + '</h2><button class="btn-ico" data-accion="cerrar-capa" aria-label="Cerrar">' + C.ic('x') + '</button></div>' +
        '<p class="medio">' + e(o.texto || 'Para ' + o.accion + ', ' + C.permisoDef(valor).quien + (sinPin ? ' toca su nombre' : ' pone su PIN') + ' en esta caja. Queda a nombre de los dos.') + '</p>' +
        (gente.length ? '<div class="pdv-gente">' + gente.map(function (m) {
          var p = C.persona(m.id);
          return '<button class="pdv-persona" data-id="' + e(m.id) + '"><span class="avatar">' + e(p.iniciales) + '</span><span class="prod__texto"><b>' + e(p.nombre) + '</b><span>' + e(C.nombreRol(m.rol, m.id)) + '</span></span></button>';
        }).join('') + '</div>' : '<p class="aviso">' + C.ic('info', 'ic-16') + '<span>' + e(o.nadie || 'No hay nadie más en esta sede que pueda autorizar. El dueño puede cambiar esta regla en Ajustes, «Reglas de su tienda».') + '</span></p>') +
        '<p class="suave chico">' + (o.porque ? e(o.porque) : 'Lo pide la regla «' + e(C.reglaDef(o.regla).t) + '». La cambia el dueño en Ajustes.') + '</p>';
      caja.querySelector('h2').focus();
    }
    caja.addEventListener('click', function (ev) {
      var per = ev.target.closest('.pdv-persona');
      if (per) {
        var m = C.miembro(per.dataset.id), p = C.persona(m.id);
        if (sinPin) { C.cerrar(); o.alOk(m.id); return; }
        t = tecladoPin(caja, m, { volver: true, titulo: p.corto + ', ponga su PIN', texto: o.textoPin || 'Autoriza ' + o.accion + '.', alOk: function (id) { C.cerrar(); o.alOk(id); } });
        return;
      }
      if (ev.target.closest('[data-volver]')) lista();
    });
    enlazarTeclado(dlg, function () { return t; });
    lista();
  };

  /* ---------- Quién vende: entra con su PIN, o toca su nombre si la tienda no lo pide (EX-27) ---------- */
  function cambiarQuien() {
    var gente = C.E.equipo.filter(puedeVenderAqui), conPin = C.conPin('vende');
    var el = C.dialogo('<div class="dialogo__cuerpo" id="pin-caja"></div>', 'dialogo-chico pdv-dialogo'), caja = el.querySelector('#pin-caja'), t = null;
    function lista() {
      if (t) t.parar(); t = null;
      caja.innerHTML = '<div class="bloque__enc"><h2 tabindex="-1">¿Quién vende ahora?</h2><button class="btn-ico" data-accion="cerrar-capa" aria-label="Cerrar">' + C.ic('x') + '</button></div>' +
        '<p class="medio chico">Cada venta queda con el nombre de quien atendió y de quien cobró. ' + (conPin ? 'Quien vende entra con su PIN de esta caja' : 'Quien vende toca su nombre') + '; la caja sigue abierta a nombre de quien la abrió.</p>' +
        '<div class="pdv-gente">' + gente.map(function (m) {
          var p = C.persona(m.id), bloq = conPin && m.pin && m.pin[cajaId()] === 'bloqueado';
          return '<button class="pdv-persona" data-id="' + e(m.id) + '"' + (m.id === borrador().vendedor ? ' aria-current="true"' : '') + '><span class="avatar">' + e(p.iniciales) + '</span>' +
            '<span class="prod__texto"><b>' + e(p.nombre) + '</b><span>' + (bloq ? C.estadoHTML({ t: 'PIN en pausa', tono: 'error', ic: 'lock' }) : m.id === borrador().vendedor ? 'Vende ahora' : e(C.nombreRol(m.rol, m.id))) + '</span></span></button>';
        }).join('') + '</div>';
      caja.querySelector('h2').focus();
    }
    caja.addEventListener('click', function (ev) {
      var per = ev.target.closest('.pdv-persona');
      if (per) {
        var m = C.miembro(per.dataset.id), p = C.persona(m.id);
        var vende = function (id) {
          var b = borrador(); b.vendedor = id; pdv().vende = id; C.guardar();
          C.cerrar(); pintarBarra(); C.aviso('Ahora vende ' + p.corto + '. Sus ventas quedan con su nombre.', { icono: 'user' });
        };
        if (!conPin) { vende(m.id); return; }
        t = tecladoPin(caja, m, { volver: true, alOk: vende });
        return;
      }
      if (ev.target.closest('[data-volver]')) lista();
    });
    enlazarTeclado(el, function () { return t; });
    lista();
  }

  /* ---------- Ventas en espera ---------- */
  function ponerEnEspera(silencio) {
    var b = borrador(), P = pdv();
    if (!b.lineas.length) return null;
    var cli = C.cliente(b.cliente);
    var publico = b.cliente === 'publico';
    var item = { id: 'esp-' + Date.now(), hora: C.ahora(), caja: cajaId(), nombre: publico ? 'Venta de las ' + C.hora(C.ahora()) : cli.nombre, de: publico ? 'la venta de las ' + C.hora(C.ahora()) : 'la venta de ' + cli.nombre, venta: C.copia(b) };
    P.espera.push(item);
    C.E.borradores.venta = null; borrador().vendedor = b.vendedor;
    C.guardar(); vista.verVenta = false; pintarTodo();
    if (!silencio) C.aviso('Dejó en espera ' + item.de + '. La retoma desde «En espera».', { icono: 'clock', boton: 'Deshacer', fn: function () { retomar(item.id); } });
    return item;
  }
  function retomar(id) {
    var P = pdv(), i = P.espera.findIndex(function (x) { return x.id === id; });
    if (i < 0) return;
    var item = P.espera.splice(i, 1)[0];
    if (borrador().lineas.length) ponerEnEspera(true);
    C.E.borradores.venta = item.venta;
    C.guardar(); pintarTodo();
    C.aviso(item.piso ? 'Llegó la venta que armó ' + C.persona(item.venta.vendedor).corto + ' en el piso. Queda como quien atendió; cóbrela.' : 'Retomó ' + (item.de || 'la venta de ' + item.nombre) + '.', { icono: item.piso ? 'store' : 'clock' });
  }

  /* ---------- Propuesta: la venta a medio hacer se recupera tras un corte ----------
     No está en las olas 0 a 4. La venta que se arma ya vive en el aparato (C.E.borradores.venta), igual que las que
     quedan «En espera». Si la página se cargó de nuevo con una venta a medias (se fue la luz, se cerró el navegador),
     la caja lo dice al entrar y deja seguir con ella o descartarla. Descartarla no la borra: queda en
     pdv().descartadas, con quién y cuándo, y tiene «Deshacer». */
  function recuperada(a) {
    var b = borrador(), mas = b.lineas.length - 3, viejo = document.querySelector('.toast');
    if (viejo) viejo.remove();
    var el = C.dialogo('<div class="dialogo__cuerpo pv-recupera">' +
      '<span class="sello-ok sello-neutro">' + C.ic('history', 'ic-28') + '</span>' +
      '<h2 tabindex="-1">Recuperamos la venta que dejó a medias</h2>' +
      '<p class="medio">' + C.cuenta(unidades(b), 'producto', 'productos') + ', ' + C.soles(total(b)) + '. La armaba ' + e(C.persona(a.quien || b.vendedor).corto) + (a.hora ? ' a las ' + C.hora(a.hora) : '') + ', antes del corte.</p>' +
      '<ul class="pv-recupera__lineas">' + b.lineas.slice(0, 3).map(function (l) {
        var p = C.producto(l.p);
        return '<li><span>' + l.cant + ' × ' + e(p.nombre) + (l.v ? ', ' + e(C.etiquetaVariante(p, l.v)) : '') + '</span>' +
          (l.regalo ? '<span class="suave">De regalo</span>' : '<span class="num">' + C.soles(l.cant * l.precio - (l.desc || 0) - (l.descPromo || 0)) + '</span>') + '</li>';
      }).join('') + (mas > 0 ? '<li class="suave">Y ' + C.cuenta(mas, 'línea más', 'líneas más') + '</li>' : '') + '</ul>' +
      '<div class="botones pv-botones"><button class="btn btn-2" data-pv-recupera="descartar">' + C.ic('x') + 'Descartarla</button>' +
        '<button class="btn btn-principal" data-pv-recupera="seguir">' + C.ic('check') + 'Seguir con ella</button></div>' +
      '<p class="suave chico">Si la descarta, no se borra: queda anotada en la caja.</p>' +
    '</div>', 'dialogo-chico pdv-dialogo');
    el.querySelector('[data-pv-recupera="seguir"]').focus();
    el.addEventListener('click', function (ev) {
      var bt = ev.target.closest('[data-pv-recupera]'); if (!bt) return;
      C.cerrar();
      if (bt.dataset.pvRecupera === 'seguir') { b.armando = { sesion: SESION, hora: C.ahora(), quien: b.vendedor }; C.guardar(); return; }
      descartar(b);
    });
  }
  function descartar(b) {
    var P = pdv(), item = { id: 'desc-' + Date.now(), hora: C.ahora(), caja: cajaId(), quien: C.E.sesion.persona, por: 'corte', venta: C.copia(b),
      total: r2(total(b)), productos: unidades(b) };
    (P.descartadas = P.descartadas || []).push(item);
    C.E.borradores.venta = null; borrador().vendedor = b.vendedor;
    C.guardar(); vista.verVenta = false; pintarTodo();
    C.aviso('Descartó la venta a medias. Quedó anotada en la caja.', { icono: 'x', boton: 'Deshacer', fn: function () {
      // Nada se borra: la que volvió queda marcada y ya no sale entre las descartadas
      item.deshecha = C.ahora();
      var otra = borrador().lineas.length ? ponerEnEspera(true) : null;
      C.E.borradores.venta = item.venta;
      C.guardar(); pintarTodo();
      C.aviso('Volvió la venta a medias.' + (otra ? ' La que armaba quedó en espera.' : ''), { icono: 'history' });
    } });
  }
  // Las ventas a medias que se descartaron, para quien las muestre (por ejemplo, el cierre de la caja).
  // Cada una: { id, hora, caja, quien, por: 'corte', venta, total, productos } y «venta» es la venta a medio armar,
  // tal como estaba. «total» y «productos» son los de esa venta. La que volvió con «Deshacer» no sale.
  C.ventasDescartadas = function (idCaja, desde) {
    return (pdv().descartadas || []).filter(function (x) { return !x.deshecha && (!idCaja || x.caja === idCaja) && (!desde || x.hora >= desde); })
      .map(function (x) { return Object.assign({}, x, { total: x.total != null ? x.total : r2(total(x.venta)), productos: x.productos != null ? x.productos : unidades(x.venta) }); });
  };
  // En la maqueta: se guarda todo y la página se carga de nuevo, como si se hubiera ido la luz
  function corteDeLuz() {
    C.guardar();
    C.aviso('Se fue la luz. La caja vuelve en un momento.', { icono: 'refresh', ms: 2000 });
    setTimeout(function () { location.reload(); }, 700);
  }

  /* ---------- Equipo de piso: el vendedor arma, la caja cobra (RF-NEG-09) ---------- */
  function enviarACaja() {
    var b = borrador(), P = pdv(), per = C.persona(b.vendedor);
    if (!b.lineas.length) return;
    var item = { id: 'piso-' + Date.now(), hora: C.ahora(), caja: cajaId(), piso: true, nombre: 'Del piso, ' + per.corto + ', ' + C.hora(C.ahora()), de: 'la venta de ' + per.corto, venta: C.copia(b) };
    P.espera.push(item);
    C.E.borradores.venta = null; borrador().vendedor = b.vendedor;
    C.guardar(); vista.verVenta = false; pintarTodo();
    var t = total(item.venta);
    var el = C.dialogo('<div class="dialogo__cuerpo pdv-lista">' +
      (P.red
        ? '<span class="sello-ok">' + C.ic('circle-check', 'ic-28') + '</span><h2 tabindex="-1">La venta llegó a la ' + e(nombreCaja()) + '</h2>' +
          '<p class="medio">' + C.cuenta(unidades(item.venta), 'producto', 'productos') + ', ' + C.soles(t) + '. Lleve al cliente a la caja: allí la cobran y queda con usted como quien atendió.</p>'
        : '<h2 tabindex="-1">Muestre este código en la caja</h2>' +
          '<p class="medio">Sin internet, la caja lo escanea con su cámara o su lector y recibe la venta armada, sin cobrar y con usted como quien atendió.</p>' +
          '<div class="pdv-qr">' + C.qrDibujo() + '</div>' +
          '<p class="suave chico">' + C.cuenta(unidades(item.venta), 'producto', 'productos') + ', ' + C.soles(t) + '. Nada se mueve del stock ni de la caja hasta que la cobren.</p>') +
      '<button class="btn btn-principal btn-ancho" data-cerrar-envio="1">' + C.ic('plus') + 'Atender a otro cliente</button>' +
      '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>En la maqueta, apague «Probar el celular de un vendedor» en «…» y búsquela en «En espera».</span></p>' +
    '</div>', 'dialogo-chico pdv-dialogo');
    el.querySelector('h2').focus();
    el.addEventListener('click', function (ev) { if (ev.target.closest('[data-cerrar-envio]')) C.cerrar(); });
  }

  /* ---------- El cobro y la venta lista ---------- */
  // SUNAT pide el documento del cliente en la boleta desde cierto importe (dato en datos.js).
  function faltaDoc(tipo, cli, t) { return !!tipo.pideDocDesde && t > tipo.pideDocDesde && !cli.dni && !cli.ruc; }
  // Con la regla encendida, el número de la boleta de talonario se pide y no se repite en la serie (RF-TRI-04)
  function faltaTalonario(b) {
    if (C.modoVenta() !== 'talonario' || !C.regla('talonario-numero')) return '';
    var n = (b.talonario || '').trim();
    if (!n) return 'Escriba el número de la boleta de talonario que entregó.';
    var otra = C.E.ventas.find(function (v) { return v.comp === 'talonario' && v.talonario === n; });
    return otra ? 'La boleta de talonario ' + n + ' ya se anotó en la venta ' + otra.id + '.' : '';
  }
  // Lo mismo vale fuera de la caja: al entregar una separación (tienda.js) se valida igual
  C.faltaDoc = faltaDoc;
  C.faltaTalonario = faltaTalonario;
  // RF-VEN-07: si la venta deja saldo y con ella el cliente pasa su límite, la caja lo avisa o pide permiso, según
  // la regla «limite-saldo». El permiso es el PIN del encargado (Propuesta: el requerimiento no dice de quién).
  function revisarLimite(b, r, seguir) {
    var lim = C.limiteDe(b.cliente), modo = C.regla('limite-saldo');
    if (!r.vence || lim == null) { seguir(r); return; }
    var saldo = r2(total(b) - montoVale(b) - montoPuntos(b) - r.cobros.reduce(function (a, c) { return a + c.monto; }, 0));
    var debe = debeCliente(b.cliente), queda = r2(debe + saldo);
    if (saldo <= 0 || queda <= lim + 0.004) { seguir(r); return; }
    var cli = C.cliente(b.cliente), propio = cli.limite != null && cli.limite !== '', nombre = cli.nombre.split(' ')[0];
    var paso = { limite: lim, debia: debe, queda: queda };
    var el = C.dialogo('<div class="dialogo__cuerpo">' +
      '<div class="bloque__enc"><h2 tabindex="-1">Con esta venta, ' + e(nombre) + ' pasa su límite</h2><button class="btn-ico" data-accion="cerrar-capa" aria-label="Cerrar">' + C.ic('x') + '</button></div>' +
      '<dl class="resumen-filas">' +
        '<dt>Ya le debe</dt><dd class="num">' + C.soles(debe) + '</dd>' +
        '<dt>Esta venta deja por cobrar</dt><dd class="num">' + C.soles(saldo) + '</dd>' +
        '<dt>Le debería</dt><dd class="num peso">' + C.soles(queda) + '</dd>' +
        '<dt>Su límite' + (propio ? '' : ', el de su tienda') + '</dt><dd class="num">' + C.soles(lim) + '</dd>' +
      '</dl>' +
      '<p class="aviso">' + C.ic('alert', 'ic-16') + '<span>Pasa su límite por ' + C.soles(r2(queda - lim)) + '. ' +
        (modo === 'permiso' ? 'Para dejarle el saldo, alguien que puede autorizarlo ' + C.ponePin() + '.' : 'Puede dejarle el saldo igual o cobrarle una parte ahora.') + '</span></p>' +
      '<p class="suave chico">Lo pide la regla «' + e(C.reglaDef('limite-saldo').t) + '». La cambia el dueño en Ajustes.</p>' +
      '<div class="botones"><button class="btn btn-2" id="lim-volver">Cobrarle una parte</button>' +
        '<button class="btn btn-principal" id="lim-ok" style="flex:1">' + C.ic(modo === 'permiso' ? 'key-round' : 'hand-coins') + (modo === 'permiso' ? 'Pedir autorización' : 'Dejarle el saldo igual') + '</button></div>' +
    '</div>', 'dialogo-chico pdv-dialogo');
    el.querySelector('h2').focus();
    el.querySelector('#lim-volver').addEventListener('click', function () { C.cerrar(); cobrar(); });
    el.querySelector('#lim-ok').addEventListener('click', function () {
      C.cerrar();
      if (modo !== 'permiso') { r.limite = paso; seguir(r); return; }
      C.autorizar({ accion: 'dejarle a ' + cli.nombre + ' más saldo que su límite', valor: 'autorizar', regla: 'limite-saldo', quien: b.vendedor,
        porque: 'Lo pide la regla «' + C.reglaDef('limite-saldo').t + '»: le debería ' + C.soles(queda) + ' y su límite es ' + C.soles(lim) + '.',
        alOk: function (id) { paso.autorizo = id; r.limite = paso; seguir(r); } });
    });
  }
  function cobrar() {
    var b = borrador(), t = total(b), tipo = C.tipoComp(compDe(b)), cli = C.cliente(b.cliente);
    if (!cobraAqui()) { enviarACaja(); return; }
    // Propuesta: con la regla «Vender solo con la caja abierta» apagada, se cobra aunque nadie la haya abierto
    if (!enPiso() && !cajaAbierta() && soloAbierta()) { avisoCerrada(); return; }
    if (!b.lineas.length) { document.getElementById('pdv-q').focus(); return; }
    if ((tipo.pideRuc && !cli.ruc) || faltaDoc(tipo, cli, t)) { elegirCliente(); return; }
    if (faltaTalonario(b)) { var tal = document.getElementById('pdv-talonario'); if (tal) tal.focus(); return; }
    precios(b);
    // Propuesta: los puntos se revisan antes de cobrar; si ya no van, la caja muestra el total de nuevo
    var sp = revisarPuntos(b);
    if (sp) { pintarVenta(); C.aviso('Quitamos los puntos de esta venta: ' + sp + '. Revise el total antes de cobrar.', { icono: 'ticket' }); return; }
    var falta = r2(total(b) - montoVale(b) - montoPuntos(b));
    if (falta <= 0.004) { confirmar({ cobros: [], vence: null, vuelto: 0 }); return; }
    var gancho = prepararCobro(falta);
    C.abrirCobro({ total: falta, titulo: 'Cobrar ' + C.soles(falta), cliente: b.cliente, quien: b.vendedor, alConfirmar: function (r) { cargoTarjeta(r); revisarLimite(b, r, confirmar); } });
    if (!gancho) extrasCobro(falta);
  }

  /* ---------- Propuesta: el QR de Yape y Plin, y la comisión de la tarjeta, al cobrar en la caja ----------
     No está en las olas 0 a 4. El cobro es de ventas.js (C.abrirCobro) y también lo usan las separaciones: aquí solo
     se le suma algo al cobro que abre la caja. Cada vez que el cobro pinta el detalle del medio, se pone arriba el QR
     (regla «Mostrar el QR de Yape al cobrar») o el aviso de la comisión (regla «Cobrar la comisión de tarjeta al
     cliente»), y el botón dice el total con la comisión.
     Con C.alPintarCobro (ventas.js) la ventana avisa cada vez que se dibuja y dice qué se eligió; sin esa función, la
     caja mira el detalle del medio con un MutationObserver, como antes. Con la función, además: la caja espera el
     aviso del celular del negocio (C.esperarPagoCelular, automatizar.js) y recuerda los puntos del cliente. */
  var fPct2 = new Intl.NumberFormat(D.idioma, { style: 'percent', maximumFractionDigits: 2 });
  // El QR y el aviso de la comisión para lo que se cobra con cada medio. «pares»: [[medio, monto], …]
  function extrasHTML(pares) {
    var partes = [], cargo = 0, pcts = [];
    pares.forEach(function (x) {
      if (!x[0] || x[0] === 'credito' || !(x[1] > 0)) return;
      var m = C.medio(x[0]);
      if (C.regla('qr-yape') && C.lugar(m.lugar).tipo === D.pdvQrLugar) partes.push(qrCobro(m, x[1]));
      if (C.regla('comision-tarjeta-cliente') && m.comision) { cargo += r2(x[1] * m.comision); if (pcts.indexOf(m.comision) < 0) pcts.push(m.comision); }
    });
    if (cargo > 0) partes.push('<p class="aviso pv-cargo">' + C.ic('credit-card', 'ic-16') + '<span>Se suma la comisión de la tarjeta, ' + pcts.map(function (x) { return fPct2.format(x); }).join(' y ') +
      ': <b class="num">' + C.soles(cargo) + '</b>. Va en una línea aparte. Avísele al cliente antes de cobrar. <span class="etiqueta">Propuesta</span></span></p>');
    return { html: partes.join(''), cargo: r2(cargo) };
  }
  function extrasCobro(falta) {
    var ps = document.querySelectorAll('#capas .panel'), panel = ps[ps.length - 1], d = panel && panel.querySelector('#detalle-medio');
    if (!d) return;
    // Lo que eligió la caja: el medio y, si paga con dos, el otro y su monto
    function leer() {
      var sel = panel.querySelector('[data-medio][aria-checked="true"]'), m2 = panel.querySelector('#medio2'), mo2 = panel.querySelector('#monto2');
      var n2 = m2 && mo2 ? C.leerMonto(mo2.value) : 0, dos = isNaN(n2) ? 0 : Math.min(falta, Math.max(0, n2));
      return [[sel ? sel.dataset.medio : '', r2(falta - dos)], [m2 ? m2.value : '', r2(dos)]];
    }
    function pintar() {
      if (!panel.isConnected) { obs.disconnect(); return; }
      var ex = extrasHTML(leer()), firma = ex.html, ya = d.querySelector('[data-pv-extra]');
      var btn = panel.querySelector('#confirmar-cobro');
      if (btn && ex.cargo > 0) btn.innerHTML = C.ic('check') + 'Confirmar cobro de ' + C.soles(falta + ex.cargo);
      // Lo que se pone aquí también cambia el detalle: si ya está igual, no se vuelve a poner
      if (ya && ya.pvFirma === firma) return;
      if (ya) ya.remove();
      if (firma) { d.insertAdjacentHTML('afterbegin', '<div class="pv-cobro-extra" data-pv-extra>' + firma + '</div>'); d.firstElementChild.pvFirma = firma; }
    }
    var obs = new MutationObserver(pintar);
    obs.observe(d, { childList: true });
    pintar();
  }
  // El cobro que abrió la caja: su ventana, lo que falta y la espera del aviso del celular. Los demás cobros (una
  // separación, una deuda) también avisan a C.alPintarCobro, pero no son de la caja y no se tocan.
  var enCobro = null, conGancho = false;
  function prepararCobro(falta) {
    if (enCobro) pararCelular(enCobro);
    enCobro = { falta: falta, el: null, parar: null };
    if (C.alPintarCobro && !conGancho) { C.alPintarCobro(pintarExtras); conGancho = true; }
    return conGancho;
  }
  function pintarExtras(el, cobro) {
    var x = enCobro;
    if (!x || !el) return;
    if (!x.el) { x.el = el; vigilarCierre(x); }
    if (x.el !== el) return;
    var d = el.querySelector('#detalle-medio'); if (!d) return;
    var ex = extrasHTML([[cobro.medio, cobro.monto], [cobro.medio2, cobro.monto2]]), cel = celularDe(cobro), pista = pistaPuntos(borrador(), cobro);
    var html = ex.html + (cel ? '<div class="pv-celular" data-pv-celular></div>' : '') + pista;
    if (html) d.insertAdjacentHTML('afterbegin', '<div class="pv-cobro-extra" data-pv-extra>' + html + '</div>');
    var btn = el.querySelector('#confirmar-cobro');
    if (btn && ex.cargo > 0) btn.innerHTML = C.ic('check') + 'Confirmar cobro de ' + C.soles(r2(x.falta + ex.cargo));
    var bp = d.querySelector('[data-pv-usar-puntos]');
    if (bp) bp.addEventListener('click', function () { C.cerrarTodo(); usarPuntos(); });
    esperarCelular(x, cel ? cobro : null, d.querySelector('[data-pv-celular]'));
  }
  // Cuando la ventana del cobro se cierra (se cobró o se cerró sin cobrar), se deja de esperar el aviso
  function vigilarCierre(x) {
    var capas = document.getElementById('capas'); if (!capas) return;
    var obs = new MutationObserver(function () {
      if (x.el.isConnected) return;
      obs.disconnect(); pararCelular(x);
      if (enCobro === x) enCobro = null;
    });
    obs.observe(capas, { childList: true });
  }
  // Propuesta: el cliente tiene puntos para canjear y no los usa en esta venta. Lo recuerda una vez, en el cobro
  function pistaPuntos(b, cobro) {
    var x = puntosCli(b);
    if (b.puntos || !x || !x.canjea || !C.puedeAccion('pdv-puntos') || maxPuntos(b, x) < x.minimo || cobro.medio === 'credito') return '';
    return '<p class="aviso info pv-puntos-pista">' + C.ic('ticket', 'ic-16') + '<span>' + e(C.cliente(b.cliente).nombre.split(' ')[0]) + ' tiene ' + e(C.cuenta(x.puntos, 'punto', 'puntos')) +
      ', que valen ' + C.soles(x.valen) + '. <button class="enlace" data-pv-usar-puntos>Usar puntos</button></span></p>';
  }

  /* ---------- Propuesta, se tomó de la referencia: el aviso del pago en el celular del negocio ----------
     Con un solo medio que entra al celular del negocio (Yape o Plin), la caja espera el aviso del pago
     (C.esperarPagoCelular, automatizar.js). Esa función dibuja «Esperando el pago de S/ …» y «Llegó …», con su botón
     «Cerrar la venta»; con la regla «Cerrar la venta sola cuando llega el pago exacto» lo cierra sola. Cuando llama
     alLlegar(pago), la venta se cierra aquí con ese pago. El aviso es la prueba del pago: no pide el número de
     operación, y el cobro guarda «aviso: pago.id» para que el pago quede unido a la venta. */
  function celularDe(cobro) {
    if (!C.esperarPagoCelular || !cobro || cobro.medio === 'credito' || !(cobro.monto > 0) || (cobro.medio2 && cobro.monto2 > 0)) return false;
    var m = C.medio(cobro.medio), tipo = D.avisosCelular ? D.avisosCelular.lugar : D.pdvQrLugar;
    return !!m && C.lugar(m.lugar).tipo === tipo;
  }
  function pararCelular(x) {
    if (!x || !x.parar) return;
    var p = x.parar; x.parar = null;
    try { p(); } catch (ex) { console.error(ex); }
  }
  // Cada vez que se dibuja el detalle se vuelve a esperar, con el medio y el monto de ahora
  function esperarCelular(x, cobro, cont) {
    pararCelular(x);
    if (!cobro || !cont) return;
    // Con un pago a la vista, el ámbar es «Cerrar la venta» del aviso y el pie de la ventana se esconde (EX-10).
    // Lo que pide el número de operación también sobra: se esconde, y vuelve si el pago no era de este cliente
    var parar = C.esperarPagoCelular(cont, { monto: cobro.monto, medio: cobro.medio, principal: true,
      alVer: function (pago) {
        var el = x.el; if (!el) return;
        var pie = el.querySelector('.panel__pie'), d = el.querySelector('#detalle-medio');
        if (pie) pie.hidden = !!pago;
        if (d) [].forEach.call(d.children, function (n) { if (!n.hasAttribute('data-pv-extra')) n.hidden = !!pago; });
      },
      alLlegar: function (pago) { llegoPago(x, cobro, pago); } });
    x.parar = typeof parar === 'function' ? parar : null;
  }
  function llegoPago(x, cobro, pago) {
    if (enCobro !== x || !x.el || !x.el.isConnected || !pago) return;
    cerrarConAviso(x, cobro, pago);
  }
  // Cierra la venta con el pago que llegó, como si se hubiera confirmado el cobro. «aviso» es el id del pago y
  // «avisoDe», lo que mostró: quién pagó y a qué hora
  function cerrarConAviso(x, cobro, pago) {
    var b = borrador(), c = { medio: cobro.medio, monto: r2(cobro.monto), fecha: C.ahora(), aviso: pago.id || 'aviso', avisoDe: { nombre: pago.nombre || '', fecha: pago.fecha || C.ahora() } };
    if (C.medio(c.medio).comision) c.comision = C.medio(c.medio).comision;
    var r = { cobros: [c], vence: null, vuelto: 0 };
    pararCelular(x); enCobro = null;
    C.cerrarTodo();
    cargoTarjeta(r); revisarLimite(b, r, confirmar);
  }
  // El QR con el monto, el nombre del negocio y el celular de su billetera (D.lugaresDinero, «detalle»)
  function qrCobro(m, monto) {
    var l = C.lugar(m.lugar), neg = (C.E.negocioDatos || {}).nombre || C.negocio().nombre;
    return '<div class="pv-qr">' +
      '<div class="pdv-qr pv-qr__codigo">' + qrEjemplo('QR de ejemplo de ' + neg + ' para pagar ' + C.soles(monto) + ' con ' + m.nombre) + '</div>' +
      '<div class="pv-qr__texto">' +
        '<span class="medio chico">Que lo escanee con ' + e(m.nombre) + ' y pague</span>' +
        '<b class="pv-qr__monto num">' + C.soles(monto) + '</b>' +
        '<b class="pv-qr__neg">' + e(neg) + '</b>' +
        (l.detalle ? '<span class="medio chico">' + C.ic('smartphone', 'ic-16') + e(l.detalle) + '</span>' : '') +
        '<span class="etiqueta">QR de ejemplo</span>' +
      '</div></div>';
  }
  // Un QR de muestra: el dibujo no se puede leer y dice EJEMPLO en el centro. El real lo da la billetera del negocio.
  function qrEjemplo(etiqueta) {
    var n = 29, s = 4122026, r = function () { s = (s * 16807) % 2147483647; return s / 2147483647; }, celdas = '';
    function ojo(x, y) { return '<rect x="' + (x + 0.5) + '" y="' + (y + 0.5) + '" width="6" height="6" fill="none" stroke="currentColor" stroke-width="1"/><rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="3" height="3" fill="currentColor"/>'; }
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      var esq = (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9);
      if (!esq && r() < 0.46) celdas += '<rect x="' + x + '" y="' + y + '" width="1" height="1"/>';
    }
    return '<svg class="qr pv-qr__svg" viewBox="-2 -2 ' + (n + 4) + ' ' + (n + 4) + '" role="img" aria-label="' + e(etiqueta) + '" shape-rendering="crispEdges">' +
      '<rect x="-2" y="-2" width="' + (n + 4) + '" height="' + (n + 4) + '" class="qr__fondo"/><g fill="currentColor">' + celdas + '</g>' + ojo(0, 0) + ojo(n - 7, 0) + ojo(0, n - 7) +
      '<rect x="1.5" y="11" width="' + (n - 3) + '" height="7" rx="1" class="qr__fondo"/>' +
      '<text x="' + (n / 2) + '" y="15.9" text-anchor="middle" font-size="3.9" font-weight="700" fill="currentColor" letter-spacing="0.25">EJEMPLO</text></svg>';
  }
  // Propuesta: al confirmar, el cobro con tarjeta suma la comisión (D.medios, «comision») y la venta la lleva en una
  // línea aparte (vea «confirmar»). Así el cliente paga lo que cobra el banco.
  function cargoTarjeta(r) {
    if (!C.regla('comision-tarjeta-cliente') || r.vence) return;
    var suma = 0, pcts = [];
    r.cobros.forEach(function (c) {
      var pct = C.medio(c.medio).comision;
      if (!pct || !(c.monto > 0)) return;
      var x = r2(c.monto * pct);
      c.monto = r2(c.monto + x); c.cargo = x; suma = r2(suma + x);
      if (pcts.indexOf(pct) < 0) pcts.push(pct);
    });
    if (suma > 0) r.cargo = { monto: suma, pct: pcts.length === 1 ? pcts[0] : null, medios: r.cobros.filter(function (c) { return c.cargo; }).map(function (c) { return c.medio; }) };
  }
  // El servicio de la comisión vive entre los productos (desactivado y sin stock) para que la venta y su comprobante
  // lo nombren como a cualquier línea. Se crea la primera vez que hace falta.
  function servicioCargo() {
    var d = D.pdvCargoTarjeta, p = C.producto(d.id);
    if (!p) { p = { id: d.id, nombre: d.nombre, codigo: d.codigo, cat: d.cat, precio: 0, costo: 0, ejes: [], datos: {}, stock: {}, precios: {}, activo: false, servicio: true, creado: C.ahora() }; C.E.productos.push(p); }
    return p;
  }
  // Propuesta: los puntos se canjean recién al confirmar (C.canjearPuntos, fidelidad.js) y el vale que sale se usa en
  // esta venta. Si el canje no se puede, la venta no se cierra: vuelve a la caja con el total, sin los puntos.
  // Una operación ocurre entera o no ocurre: si algo falla antes de guardar la venta, el canje se deshace
  // («deshacer» de fidelidad.js) y los puntos vuelven al cliente.
  function confirmar(r) {
    var b = borrador(), cp = null;
    if (b.puntos) {
      cp = C.canjearPuntos ? C.canjearPuntos(b.cliente, b.puntos.n) : null;
      if (!cp) { delete b.puntos; C.guardar(); pintarVenta(); C.aviso('No se pudieron canjear los puntos y la venta no se cerró. Cobre el total otra vez.', { icono: 'alert', ms: 6000 }); return; }
    }
    try { guardarVenta(r, cp); } catch (err) {
      if (cp && devolverPuntos(cp)) C.aviso('La venta no se guardó y los puntos siguen con el cliente. Cobre otra vez.', { icono: 'alert', ms: 6000 });
      throw err;
    }
  }
  function devolverPuntos(cp) {
    var guardada = C.E.ventas.some(function (v) { return (v.cobros || []).some(function (c) { return c.vale === cp.valeId; }); });
    if (guardada) return false;
    var vp = C.vale(cp.valeId);
    // Sin venta guardada, el uso del vale se anula (tienda.js) y así el canje se puede deshacer
    if (vp && C.anularUsoVale) vp.usos.filter(function (u) { return !u.anulado; }).forEach(function (u) { C.anularUsoVale(cp.valeId, u.venta); });
    return cp.deshacer ? cp.deshacer() !== false : false;
  }
  function guardarVenta(r, cp) {
    var E = C.E, b = borrador(), sede = E.sesion.sede, P = pdv(), comp = compDe(b), turno = cajaAbierta(), vale = valeDe(b), mv = montoVale(b);
    var mp = cp ? r2(Math.min(cp.soles, total(b) - mv)) : 0;
    // El descuento de «lleva y paga menos» entra al descuento de la línea; la línea guarda qué promoción usó
    var v = C.nuevaVentaBase({ comp: comp, fecha: C.ahora(), cliente: b.cliente, vendedor: b.vendedor, sede: sede,
      lineas: b.lineas.map(function (l) {
        var x = { p: l.p, v: l.v, cant: l.cant, precio: l.precio, costo: l.costo, desc: r2((l.desc || 0) + (l.descPromo || 0)), autorizo: l.autorizo };
        if (l.promo) x.promo = { id: l.promo.id, t: l.promo.t, mayor: l.promo.mayor, antes: l.base, desc: r2(l.descPromo || (l.base - l.precio) * l.cant) };
        // Propuesta: qué se autorizó en la línea y la prenda de regalo, con su motivo y su valor
        if (l.autorizoPor) x.autorizoPor = l.autorizoPor.slice();
        if (l.regalo) x.regalo = C.copia(l.regalo);
        // Regla «El vendedor cambia el precio», «Sí, queda anotado»: el precio de la caja que se cambió. La prenda que
        // viene de una cotización trae su precio cotizado: cuenta como cambiado solo si allá lo cambiaron a mano
        if (l.manual && !l.regalo && !(l.cotizada && !l.cotizada.aMano)) x.precioAntes = l.auto != null ? l.auto : C.precioVar(C.producto(l.p), l.v);
        return x;
      }) });
    // Propuesta, regla «Cobrar la comisión de tarjeta al cliente»: la comisión va en su propia línea
    if (r.cargo) { v.lineas.push({ p: servicioCargo().id, v: '', cant: 1, precio: r.cargo.monto, costo: 0, desc: 0, cargo: true }); v.cargoTarjeta = r.cargo; }
    if (mv > 0) r.cobros = [{ medio: 'vale', monto: mv, fecha: v.fecha, vale: vale.id }].concat(r.cobros);
    // El vale de los puntos va después del otro vale, con cuántos puntos se canjearon
    if (cp && mp > 0) r.cobros.splice(mv > 0 ? 1 : 0, 0, { medio: 'vale', monto: mp, fecha: v.fecha, vale: cp.valeId, puntos: cp.puntos });
    if (E.contadores[comp] == null) E.contadores[comp] = 1;
    v.numero = E.contadores[comp]++;
    v.id = C.numeroVenta(v);
    if (comp === 'talonario' && b.talonario) v.talonario = b.talonario.trim();
    // Quién atendió y quién cobró (RF-VEN-02): cobra quien tiene el turno de la caja
    v.cobro = enPiso() ? b.vendedor : (turno && turno.quien) || b.vendedor;
    v.cobros = r.cobros; v.vence = r.vence; v.nota = b.nota; v.caja = cajaId();
    if (mv > 0) { C.usarVale(vale.id, mv, v.id, v.cobro); r.vale = { id: vale.id, codigo: vale.codigo, monto: mv, queda: C.saldoVale(vale) }; }
    if (cp) {
      if (mp > 0) C.usarVale(cp.valeId, mp, v.id, v.cobro);
      var vp = C.vale(cp.valeId);
      r.puntos = { n: cp.puntos, soles: mp, codigo: cp.vale, queda: vp ? C.saldoVale(vp) : 0 };
      v.historial.push({ fecha: v.fecha, texto: 'Usó ' + C.cuenta(cp.puntos, 'punto', 'puntos') + ' del cliente: ' + C.soles(mp) + ', con el vale ' + cp.vale, quien: v.cobro });
    }
    if (r.cobros.length) v.historial.push({ fecha: v.fecha, texto: 'Cobrada con ' + yLista(r.cobros.map(function (c) { return (c.puntos ? 'puntos' : C.medio(c.medio).nombre.toLowerCase()) + (c.operacion ? ', operación ' + c.operacion : ''); })), quien: v.cobro });
    // Propuesta: el pago que avisó el celular del negocio es la prueba del cobro
    r.cobros.forEach(function (c) {
      if (!c.aviso) return;
      v.historial.push({ fecha: v.fecha, texto: pagoDe(c) + ' llegó al celular del negocio: ' + C.soles(c.monto) + '. La venta se cerró con ese aviso', quien: v.cobro });
    });
    if (r.vence) v.historial.push({ fecha: v.fecha, texto: 'Con saldo por cobrar, sin interés, se paga el ' + C.fecha(r.vence) + (r.autorizo ? '. Autorizó ' + C.persona(r.autorizo).nombre : ''), quien: b.vendedor });
    // RF-VEN-07: queda anotado que pasó su límite, con las cifras y quién lo autorizó
    if (r.limite) { v.pasoLimite = r.limite; v.historial.push({ fecha: v.fecha, texto: 'Pasó su límite de saldo de ' + C.soles(r.limite.limite) + ': ahora debe ' + C.soles(r.limite.queda) + (r.limite.autorizo ? '. Autorizó ' + C.persona(r.limite.autorizo).nombre : ''), quien: b.vendedor }); }
    v.lineas.forEach(function (l) {
      if (!l.autorizo) return;
      // Sin «autorizoPor», lo autorizado es el descuento sobre el tope (como antes de esta propuesta)
      var por = l.autorizoPor || ['tope'], solo = por.length === 1 && por[0] === 'tope';
      var que = por.map(function (x) { return x === 'precio' ? 'Cambio de precio' : x === 'minimo' ? 'Precio debajo del mínimo' : 'Descuento sobre el tope'; });
      v.historial.push({ fecha: v.fecha, texto: que.join(' y ') + (solo ? '' : ' en ' + C.producto(l.p).nombre) + ', autorizado por ' + C.persona(l.autorizo).nombre, quien: b.vendedor });
    });
    // «Queda anotado a su nombre» (EX-27): si una prenda pasa el tope de quien vende y nadie lo autorizó, porque la regla
    // «Pasar el tope de descuento» no lo pide, el historial lo dice con las dos cifras. Cuenta lo que se puso a mano y se
    // mide como en el panel de la línea: contra el precio de la lista, con la venta como se cobra. Lo que la caja baja
    // sola (una promoción, el precio por mayor) no cuenta. La prenda que viene de una cotización y nadie cambió aquí
    // trae el descuento que le cotizaron: no se le anota a quien vende. Si al cotizar alguien pasó su tope, se dice
    // una sola vez, con el nombre y el tope de esa persona, la venda quien la venda
    var mt = C.miembro(b.vendedor), tope = mt ? C.topeDescuento(mt.rol) : null, dichos = [];
    b.lineas.forEach(function (l) {
      if (l.regalo || (l.autorizo && (l.autorizoPor || ['tope']).indexOf('tope') >= 0)) return;
      var paso = l.cotizada ? l.cotizada.paso : { quien: b.vendedor, tope: tope };
      if (!paso || paso.tope == null) return;
      var baja = l.cotizada ? l.cotizada.desc : l.manual || l.desc > 0 ? 1 - (l.precio * l.cant - (l.desc || 0)) / (C.precioVar(C.producto(l.p), l.v) * l.cant) : 0;
      if (!(baja > paso.tope + 0.0005)) return;
      var texto = 'Pasó su tope de ' + fPct2.format(paso.tope) + ': descuento de ' + fPct2.format(baja) + ' en ' + (l.cotizada && b.cotizacion ? 'la cotización ' + b.cotizacion : C.producto(l.p).nombre);
      if (dichos.indexOf(texto) >= 0) return;
      dichos.push(texto);
      v.historial.push({ fecha: v.fecha, texto: texto, quien: paso.quien });
    });
    // Un precio cambiado sin PIN queda anotado con las dos cifras y a nombre de quien vendió
    v.lineas.forEach(function (l) {
      if (l.precioAntes == null || (l.autorizo && (l.autorizoPor || []).indexOf('precio') >= 0)) return;
      v.historial.push({ fecha: v.fecha, texto: 'Cambió el precio de ' + C.producto(l.p).nombre + ': de ' + C.soles(l.precioAntes) + ' a ' + C.soles(l.precio), quien: b.vendedor });
    });
    v.lineas.forEach(function (l) {
      if (!l.regalo) return;
      v.historial.push({ fecha: v.fecha, texto: 'De regalo: ' + C.cuenta(l.cant, 'prenda', 'prendas') + ' de ' + C.producto(l.p).nombre + ', ' + l.regalo.motivo.charAt(0).toLowerCase() + l.regalo.motivo.slice(1) +
        '. Vale ' + C.soles(l.regalo.valor * l.cant) + (l.regalo.autorizo ? '. Autorizó ' + C.persona(l.regalo.autorizo).nombre : ''), quien: b.vendedor });
    });
    if (r.cargo) v.historial.push({ fecha: v.fecha, texto: 'Se sumó la comisión de la tarjeta' + (r.cargo.pct ? ', ' + fPct2.format(r.cargo.pct) : '') + ': ' + C.soles(r.cargo.monto), quien: v.cobro });
    // Propuesta, regla «Vender solo con la caja abierta» apagada: queda dicho que no entró a un turno
    if (!turno && !enPiso()) v.historial.push({ fecha: v.fecha, texto: 'Vendida con la caja cerrada', quien: b.vendedor });
    // Propuesta, regla «Comprobante que sale por defecto»: el que usó esta caja, para la próxima venta
    (P.ultimoComp = P.ultimoComp || {})[cajaId()] = b.comp;
    var promos = []; v.lineas.forEach(function (l) { if (l.promo && promos.indexOf(l.promo.t) < 0) promos.push(l.promo.t); });
    if (promos.length) v.historial.push({ fecha: v.fecha, texto: 'La caja aplicó ' + promos.join(' y '), quien: b.vendedor });
    if (!P.red) { v.sinSubir = true; P.porSubir++; }
    E.porResolver = E.porResolver || [];
    v.lineas.forEach(function (l) {
      if (l.cargo) return;
      var p = C.producto(l.p), hay = C.stockVar(p, l.v, sede);
      if (l.cant > hay) {
        E.porResolver.push({ id: 'pr-' + Date.now() + '-' + l.v, tipo: 'sin-stock', fecha: v.fecha, venta: v.id, p: l.p, v: l.v, sede: sede, quien: b.vendedor, texto: p.nombre + (l.v ? ', ' + C.etiquetaVariante(p, l.v) : '') });
        v.historial.push({ fecha: v.fecha, texto: 'Se vendió ' + p.nombre + ' cuando el sistema decía que no había. Quedó un aviso', quien: b.vendedor });
      }
      if (p.stock[l.v]) p.stock[l.v][sede] = (p.stock[l.v][sede] || 0) - l.cant;
    });
    r.cobros.forEach(function (c) { if (c.porConfirmar) E.porResolver.push({ id: 'pr-' + Date.now() + '-c', tipo: 'por-confirmar', fecha: v.fecha, venta: v.id, monto: c.monto, quien: b.vendedor }); });
    E.ventas.push(v);
    var vendedor = b.vendedor;
    E.borradores.venta = null; borrador().vendedor = vendedor;
    C.guardar(); vista.verVenta = false; pintarTodo();
    lista(v, r);
  }
  // Lo que se entrega al cliente depende de cómo vende el negocio (RF-TRI-03)
  function entrega(v, tipo, P) {
    if (v.comp === 'anotada') return '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Su negocio no tiene RUC: la venta queda anotada y no se entrega nada al cliente, ni impreso ni por mensaje.</span></p>';
    if (v.comp === 'talonario') return '<p class="aviso info">' + C.ic('file-text', 'ic-16') + '<span>Entregue su boleta de talonario' + (v.talonario ? ' <span class="mono">' + e(v.talonario) + '</span>' : '') + '. Aquí la venta quedó anotada.</span></p>';
    return (P.red ? C.estadoHTML({ t: 'Se envía sola a SUNAT', tono: 'ok', ic: 'cloud-check' }) : C.estadoHTML({ t: 'Guardada en esta caja. Se envía a SUNAT al volver el internet', tono: 'aviso', ic: 'wifi-off' })) +
      '<div class="pdv-lista__botones">' +
        '<button class="btn btn-2" data-pdv-lista="imprimir">' + C.ic('printer') + 'Imprimir</button>' +
        '<button class="btn btn-2" data-pdv-lista="whatsapp">' + C.ic('whatsapp') + 'Por WhatsApp</button>' +
      '</div>';
  }
  function lista(v, r) {
    var tipo = C.tipoComp(v.comp), cli = C.cliente(v.cliente), P = pdv(), t = C.totalVenta(v);
    // Propuesta, regla «Recordar el vuelto en efectivo»: el vuelto va en el título y se repite grande, con lo que pagaron
    var recuerda = r.vuelto > 0 && !r.vence && !!C.regla('recordar-vuelto');
    var pagaron = r2(r.cobros.filter(function (c) { return C.medio(c.medio).lugar === 'caja'; }).reduce(function (a, c) { return a + c.monto; }, 0) + (r.vuelto || 0));
    var regalos = v.lineas.filter(function (l) { return l.regalo; });
    var el = C.dialogo('<div class="dialogo__cuerpo pdv-lista">' +
      '<span class="sello-ok">' + C.ic('circle-check', 'ic-28') + '</span>' +
      '<h2 tabindex="-1">' + (r.vence ? 'Venta con saldo por cobrar' : recuerda ? 'Entregue ' + C.soles(r.vuelto) + ' de vuelto' : 'Cobró ' + C.soles(t)) + '</h2>' +
      (recuerda ? '<div class="pdv-vuelto pv-vuelto"><span>Su vuelto</span><b class="num">' + C.soles(r.vuelto) + '</b><span>Le pagaron con ' + C.soles(pagaron) + ' una venta de ' + C.soles(t) + '</span></div>'
        : r.vuelto > 0 ? '<div class="pdv-vuelto"><span>Su vuelto</span><b class="num">' + C.soles(r.vuelto) + '</b></div>' : '') +
      (r.cargo ? '<p class="medio pv-nota">' + C.ic('credit-card', 'ic-16') + '<span>Incluye ' + C.soles(r.cargo.monto) + ' de comisión por pagar con tarjeta, en una línea aparte.</span></p>' : '') +
      (regalos.length ? '<p class="medio pv-nota">' + C.ic('package', 'ic-16') + '<span>De regalo: ' + e(regalos.map(function (l) { return C.cuenta(l.cant, 'prenda', 'prendas') + ' de ' + C.producto(l.p).nombre; }).join(', ')) +
        ', que vale' + (regalos.length > 1 || regalos[0].cant > 1 ? 'n ' : ' ') + C.soles(regalos.reduce(function (a, l) { return a + l.regalo.valor * l.cant; }, 0)) + '. En el comprobante sale a ' + C.soles(0) + '.</span></p>' : '') +
      // El ícono va al lado del texto, como en la comisión y el regalo («pv-nota»)
      (r.vale ? '<p class="medio pv-nota">' + C.ic('ticket', 'ic-16') + '<span>Usó ' + C.soles(r.vale.monto) + ' del vale <span class="mono">' + e(r.vale.codigo || r.vale.id) + '</span>.' + (r.vale.queda > 0 ? ' Le quedan ' + C.soles(r.vale.queda) + ' para otra compra.' : '') + '</span></p>' : '') +
      // Propuesta: el pago llegó al celular del negocio
      (function () { var c = r.cobros.find(function (x) { return x.aviso; });
        return c ? '<p class="medio pv-nota">' + C.ic('smartphone', 'ic-16') + '<span>' + e(pagoDe(c)) + ' llegó al celular del negocio. No hizo falta el número de operación.</span></p>' : ''; })() +
      // Propuesta: los puntos que usó y, si sobró algo, lo que queda en su vale
      (r.puntos ? '<p class="medio pv-nota">' + C.ic('ticket', 'ic-16') + '<span>Usó ' + e(C.cuenta(r.puntos.n, 'punto', 'puntos')) + ': ' + C.soles(r.puntos.soles) + '.' +
        (r.puntos.queda > 0 ? ' Le quedan ' + C.soles(r.puntos.queda) + ' en el vale <span class="mono">' + e(r.puntos.codigo) + '</span>.' : '') + '</span></p>' : '') +
      '<p class="medio">' + e(tipo.nombre) + ' <span class="mono">' + e(v.id) + '</span>' + (v.cliente !== 'publico' ? ' para ' + e(cli.nombre) : '') + '. Atendió ' + e(C.persona(v.vendedor).corto) + ', cobró ' + e(C.persona(v.cobro).corto) + '.</p>' +
      (r.cobros.some(function (c) { return c.porConfirmar; }) ? '<p class="aviso">' + C.ic('clock', 'ic-16') + '<span>El cobro por ' + e(C.medio(r.cobros.find(function (c) { return c.porConfirmar; }).medio).nombre) + ' queda por confirmar hasta que alguien vea que llegó. Está en «Por resolver», en el inicio.</span></p>' : '') +
      entrega(v, tipo, P) +
      '<button class="btn btn-principal btn-ancho" data-pdv-lista="nueva">' + C.ic('plus') + 'Nueva venta<kbd class="solo-compu">Enter</kbd></button>' +
      '<a class="enlace" href="#venta-' + e(v.id) + '" style="align-self:center">Ver la venta</a>' +
    '</div>', 'dialogo-chico pdv-dialogo');
    var nueva = el.querySelector('[data-pdv-lista="nueva"]');
    nueva.focus();
    el.addEventListener('click', function (ev) {
      var bt = ev.target.closest('[data-pdv-lista]'); if (!bt) return;
      var que = bt.dataset.pdvLista;
      if (que === 'nueva') { C.cerrar(); var q = document.getElementById('pdv-q'); if (q) q.focus(); }
      if (que === 'imprimir') C.aviso('Se mandó ' + tipo.nombre.toLowerCase() + ' ' + v.id + ' a la tiquetera.', { icono: 'printer' });
      if (que === 'whatsapp') C.aviso(cli.celular ? 'Se abre WhatsApp con el comprobante para ' + cli.celular + '.' : 'Se abre WhatsApp: escriba el número del cliente y le llega el comprobante.', { icono: 'whatsapp' });
    });
  }

  /* ---------- Propuesta: usar los puntos del cliente ----------
     No está en las olas 0 a 4. «Usar puntos» dice cuántos tiene el cliente y cuántos caben en esta venta, y anota
     cuántos usa. Si fidelidad.js todavía no trae C.canjearPuntos, el panel muestra cómo se vería y no anota nada. */
  function usarPuntos() {
    var b = borrador(), x = puntosCli(b), cli = C.cliente(b.cliente);
    if (!x || !x.canjea) return;
    var mx = maxPuntos(b, x), real = !!C.canjearPuntos, n0 = b.puntos ? b.puntos.n : mx, nombre = cli.nombre.split(' ')[0], alcanza = mx >= x.minimo;
    C.panel({
      titulo: 'Usar puntos de ' + nombre,
      html: '<div class="pv-puntos-saldo"><span class="medio">Tiene</span><b class="num">' + e(C.cuenta(x.puntos, 'punto', 'puntos')) + '</b>' +
          '<span class="medio">Valen ' + C.soles(x.valen) + (x.vence ? '. Vencen el ' + C.fecha(x.vence) : '') + '.</span></div>' +
        (alcanza
          ? '<div class="campo"><label for="pt-n">¿Cuántos puntos usa en esta venta?</label><input class="control control-monto" id="pt-n" inputmode="numeric" autocomplete="off" value="' + n0 + '">' +
              '<p class="campo__nota">Desde ' + e(C.numero(x.minimo)) + ' hasta ' + e(C.numero(mx)) + '. Cada punto vale ' + C.soles(x.valor) + '.</p></div>' +
            '<div class="vuelto" aria-live="polite"><span class="medio">Se descuenta</span><b id="pt-soles">' + C.soles(r2(n0 * x.valor)) + '</b></div>' +
            '<div id="pt-error"></div>'
          : '<p class="aviso">' + C.ic('info', 'ic-16') + '<span>Para canjear hacen falta ' + e(C.cuenta(x.minimo, 'punto', 'puntos')) + ' y lo que falta cobrar no llega a ' + C.soles(r2(x.minimo * x.valor)) + '.</span></p>') +
        '<p class="suave chico">Al confirmar el cobro, los puntos se vuelven un vale a nombre de ' + e(nombre) + ' y se usa en esta venta. Si la venta no se cobra, los puntos no se tocan.</p>' +
        (real ? '' : '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Así se vería. El canje en la caja todavía no está listo: por ahora, canjéelos en «Programa de puntos».</span></p>'),
      pie: alcanza && real ? '<button class="btn btn-principal" id="pt-ok">' + C.ic('check') + 'Usar en esta venta</button>' : '',
      alMontar: function (el) {
        var inp = el.querySelector('#pt-n'), ok = el.querySelector('#pt-ok');
        if (!inp) return;
        function leer() { var t = inp.value.replace(/\D/g, ''); return t === '' ? NaN : +t; }
        inp.addEventListener('input', function () { var n = leer(); el.querySelector('#pt-soles').textContent = C.soles(isNaN(n) ? 0 : r2(Math.min(n, mx) * x.valor)); });
        if (!ok) return;
        ok.addEventListener('click', function () {
          var n = leer(), err = isNaN(n) || n < x.minimo ? 'Escriba ' + C.numero(x.minimo) + ' puntos o más.' : n > mx ? 'En esta venta puede usar hasta ' + C.numero(mx) + '.' : '';
          el.querySelector('#pt-error').innerHTML = err ? '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(err) + '</span></p>' : '';
          inp.setAttribute('aria-invalid', String(!!err));
          if (err) { inp.focus(); return; }
          var antes = b.puntos ? C.copia(b.puntos) : null;
          b.puntos = { n: n, soles: r2(n * x.valor), cliente: b.cliente };
          C.guardar(); C.cerrarTodo(); pintarVenta();
          // «Deshacer» deja la venta como estaba: sin puntos, o con los que tenía antes
          C.aviso('Usará ' + C.cuenta(n, 'punto', 'puntos') + ' en esta venta: ' + C.soles(b.puntos.soles) + ' menos.', { icono: 'ticket', boton: 'Deshacer', fn: function () {
            if (antes) b.puntos = antes; else delete b.puntos;
            C.guardar(); pintarVenta();
          } });
        });
      }
    });
  }

  /* ---------- Las acciones ---------- */
  Object.assign(C.acciones, {
    'pdv-q': function (el) {
      var q = el.value.trim();
      if (/^\d+$/.test(q) && (D.largosBarras || [13]).indexOf(q.length) >= 0) {
        var hallado = porCodigo(q);
        if (hallado) { if (agregar(hallado.p, hallado.clave)) C.aviso('Agregó ' + hallado.p.nombre + (hallado.clave ? ', ' + C.etiquetaVariante(hallado.p, hallado.clave) : '') + '.', { icono: 'scan', ms: 2200 }); return; }
      }
      vista.q = q; pintarCats(); pintarGrilla();
    },
    'pdv-cat': function (el) {
      vista.cat = el.dataset.valor; vista.q = '';
      var q = document.getElementById('pdv-q'); if (q) q.value = '';
      pintarCats(); pintarGrilla();
    },
    'pdv-prod': function (el) {
      if (!puedeArmar()) { avisoCerrada(); return; }
      elegirVariante(C.producto(el.dataset.id));
    },
    'pdv-camara': function () {
      // En la maqueta, «leer» un código es tomar una talla y color con stock
      var sede = C.E.sesion.sede, opciones = [];
      C.E.productos.forEach(function (p) { C.variantes(p).forEach(function (v) { if (C.stockVar(p, v.clave, sede) > 3) opciones.push({ p: p, clave: v.clave }); }); });
      var o = opciones[Math.floor(Math.random() * opciones.length)];
      if (!o || !puedeArmar()) return;
      if (!agregar(o.p, o.clave)) return;
      C.aviso('Leímos el código de ' + o.p.nombre + (o.clave ? ', ' + C.etiquetaVariante(o.p, o.clave) : '') + '.', { icono: 'barcode', ms: 2600 });
    },
    'pdv-mas': function (el) {
      var l = borrador().lineas[+el.dataset.i], p = C.producto(l.p), sep = separadaPara(p, l.v, l.cant + 1);
      if (sep) { avisoSeparada(p, l.v, sep); return; }
      l.cant++; C.guardar(); pintarGrilla(); pintarVenta();
    },
    'pdv-separar': function () {
      var b = borrador();
      if (!b.lineas.length || !puedeArmar()) return;
      precios(b);
      C.abrirSeparar({ lineas: b.lineas, cliente: b.cliente, vendedor: b.vendedor, sede: C.E.sesion.sede, alListo: function (s, r) {
        var vendedor = b.vendedor;
        C.E.borradores.venta = null; borrador().vendedor = vendedor;
        C.guardar(); vista.verVenta = false; pintarTodo();
        C.separacionLista(s, r, function () { var q = document.getElementById('pdv-q'); if (q) q.focus(); });
      } });
    },
    'pdv-vale': function () {
      var b = borrador();
      C.elegirVale({ cliente: b.cliente, total: total(b), alOk: function (v) {
        b.vale = { id: v.id };
        if (b.cliente === 'publico') b.cliente = v.cliente;
        C.guardar(); pintarVenta();
        C.aviso('Se usa el vale ' + v.codigo + ': ' + C.soles(Math.min(C.saldoVale(v), total(b))) + '.', { icono: 'ticket' });
      } });
    },
    'pdv-sin-vale': function () { var b = borrador(), id = b.vale.id, vq = C.vale(id); delete b.vale; C.guardar(); pintarVenta(); C.aviso('Quitó el vale ' + (vq ? vq.codigo : id) + ' de esta venta.', { icono: 'ticket', boton: 'Deshacer', fn: function () { b.vale = { id: id }; C.guardar(); pintarVenta(); } }); },
    // Propuesta: usar los puntos del cliente, y quitarlos con «Deshacer»
    'pdv-puntos': function () { usarPuntos(); },
    'pdv-sin-puntos': function () {
      var b = borrador(), antes = b.puntos; if (!antes) return;
      delete b.puntos; C.guardar(); pintarVenta();
      C.aviso('Quitó ' + C.cuenta(antes.n, 'punto', 'puntos') + ' de esta venta.', { icono: 'ticket', boton: 'Deshacer', fn: function () { b.puntos = antes; C.guardar(); pintarVenta(); } });
    },
    'pdv-menos': function (el) {
      var i = +el.dataset.i, l = borrador().lineas[i];
      if (l.cant > 1) { l.cant--; C.guardar(); pintarGrilla(); pintarVenta(); } else quitar(i);
    },
    'pdv-linea': function (el) { editarLinea(+el.dataset.i); },
    'pdv-comp': function (el) { borrador().comp = el.dataset.valor; C.guardar(); pintarVenta(); },
    'pdv-talonario': function (el) { borrador().talonario = el.value; C.guardar(); var pos = el.selectionStart; pintarVenta(); var x = document.getElementById('pdv-talonario'); if (x) { x.focus(); x.setSelectionRange(pos, pos); } },
    'pdv-enviar': function () { enviarACaja(); },
    'pdv-cliente': function () { elegirCliente(); },
    'pdv-quien': function () { cambiarQuien(); },
    'pdv-notas': function () { verNotas(); },
    'pdv-cobrar': function () { cobrar(); },
    'pdv-poner-espera': function () { ponerEnEspera(); },
    'pdv-ver-venta': function (el) { vista.verVenta = el.dataset.valor === '1'; pintarVenta(); document.getElementById('pdv').scrollTop = 0; },
    'pdv-su-caja': function () { suCaja(); },
    'pdv-espera': function (el) {
      var P = pdv();
      if (!P.espera.length) return;
      C.menu(el, [{ titulo: 'Toque una para retomarla' }].concat(P.espera.map(function (x) {
        var t = total(x.venta);
        return { t: x.nombre + ', ' + C.cuenta(unidades(x.venta), 'producto', 'productos') + ', ' + C.soles(t), icono: x.piso ? 'store' : 'clock', fn: function () { retomar(x.id); } };
      })), 'der');
    },
    'pdv-menu': function (el) {
      var P = pdv(), b = borrador();
      var notas = C.notasDeCaja(cajaId());
      C.menu(el, (P.red ? [] : [{ t: 'Anotar para después', icono: 'wifi-off', fn: function () { C.anotarParaDespues({ quien: b.vendedor }); } }])
        .concat(notas.length ? [{ t: 'Notas por completar (' + notas.length + ')', icono: 'pencil', fn: verNotas }] : []).concat([
        { t: b.nota ? 'Cambiar la nota para el cliente' : 'Agregar una nota para el cliente', icono: 'pencil', fn: notaCliente },
        { t: 'Ventas hechas hoy', icono: 'receipt', fn: function () { C.E.filtros.ventas.guardado = 'hoy'; C.guardar(); C.ir('ventas'); } },
        // Propuesta (ola 1): tapar los montos y la ayuda de la pantalla, también aquí. Alt M tapa y muestra
        C.montosOcultos && C.taparMontos ? { t: C.montosOcultos() ? 'Mostrar montos' : 'Ocultar montos', icono: C.iconoMontos ? C.iconoMontos() : 'eye', fn: function () { C.taparMontos(); } } : null,
        C.ayudaDe && C.ayudaPantalla && C.ayudaDe('venta-nueva') ? { t: 'Cómo se usa', icono: 'help', fn: function () { C.ayudaPantalla('venta-nueva'); } } : null].filter(Boolean)).concat(C.abrirSeparar ? [
        b.lineas.length && enPlan('vales') ? { t: 'Usar un vale', icono: 'ticket', fn: C.acciones['pdv-vale'] } : null,
        // Propuesta: los puntos del cliente, si tiene para canjear y la venta llega a lo mínimo
        (function () { var x = puntosCli(b); return b.lineas.length && !b.puntos && cobraAqui() && x && x.canjea && maxPuntos(b, x) >= x.minimo ? { t: 'Usar puntos', icono: 'ticket', accion: 'pdv-puntos', fn: usarPuntos } : null; })(),
        // Llevan a otra pantalla: salen si quien cobra la puede abrir con su plan, su módulo y su rol
        C.abre('separaciones') ? { t: 'Separaciones', icono: 'hand-coins', fn: function () { C.ir('separaciones'); } } : null,
        C.abre('promociones') ? { t: 'Promociones de hoy', icono: 'tag', fn: function () { C.ir('promociones'); } } : null].filter(Boolean) : []).concat([
        // Propuesta (8-dic-2026): «Su caja» junta lo que entró y salió en el turno. «Cerrar la caja» sale a quien lleva caja
        // mientras está abierta. Si está a nombre de otra persona, la cierra esa persona con su PIN, ahí mismo (EX-24)
        { t: 'Su caja', icono: 'banknote', fn: suCaja },
        { t: 'Anotar un gasto de la caja', icono: 'arrow-up-right', fn: function () { C.anotarGasto(); } }]).concat(cerrarAqui() ? [
        { t: 'Cerrar la caja', icono: 'lock', fn: function () { C.cerrarCaja(cajaId(), { quien: b.vendedor }); } }] : []).concat([
        '-',
        { titulo: 'Para probar en la maqueta' },
        { t: P.red ? 'Probar cómo vende sin internet' : 'Volver a tener internet', icono: 'wifi-off', marca: !P.red, fn: function () {
          P.red = !P.red;
          // Al volver la red, las notas suben y quedan listas para completarse como reverso real
          var enAparato = P.red ? (C.E.porResolver || []).filter(function (x) { return x.tipo === 'nota' && x.subida === false; }) : [];
          enAparato.forEach(function (x) { x.subida = true; });
          if (P.red && (P.porSubir || enAparato.length)) {
            var n = P.porSubir; P.porSubir = 0; C.E.ventas.forEach(function (v) { delete v.sinSubir; });
            var partes = (n ? [C.cuenta(n, 'venta', 'ventas')] : []).concat(enAparato.length ? [C.cuenta(enAparato.length, 'nota por completar', 'notas por completar')] : []);
            C.aviso('Volvió el internet. Subimos ' + partes.join(' y ') + '.', enAparato.length ? { icono: 'cloud-check', boton: 'Ver las notas', fn: verNotas } : { icono: 'cloud-check' });
          }
          else if (!P.red) C.aviso('Se fue el internet. Siga vendiendo: todo se guarda en esta caja. Un cambio o una devolución se anota para después.', { icono: 'wifi-off', ms: 4200 });
          C.guardar(); pintarBarra(); pintarVenta();
        } },
        { t: 'Probar el celular de un vendedor en el piso', icono: 'smartphone', marca: !!P.piso, fn: function () {
          P.piso = !P.piso; C.guardar(); pintarTodo();
          C.aviso(P.piso ? 'Ahora es el celular de ' + C.persona(b.vendedor).corto + ': arma la venta y la envía a la caja.' : 'Volvió a la ' + nombreCaja() + '. Las ventas del piso están en «En espera».', { icono: 'smartphone' });
        } }
      ]).concat(b.lineas.length ? [{ t: 'Probar un corte de luz', icono: 'refresh', fn: corteDeLuz }] : []).concat([
        { titulo: 'Cómo vende el negocio' }
      ]).concat(D.modosVenta.map(function (mo) {
        return { t: mo.t, icono: 'file-text', marca: C.modoVenta() === mo.id, fn: function () {
          // Pasar a «todavía no vende», o salir de ahí, cambia la pantalla entera
          var antes = C.todaviaNoVende();
          P.modo = mo.id; C.guardar();
          if (antes !== C.todaviaNoVende()) C.resolver(); else pintarTodo();
          C.aviso(mo.d, { icono: 'file-text', ms: 4200 });
        } };
      })), 'der');
    }
  });

  /* ---------- Propuesta (8-dic-2026): «Su caja» ----------
     Lo pidió la fundadora el 8-dic-2026. Al tocar el nombre de la caja, arriba, o «Su caja» en «…», se ve solo esa
     caja: desde cuándo está abierta, a nombre de quién y con cuánto empezó; las ventas del turno, por medio de pago; lo
     que entró y salió aparte de las ventas, y tres botones: «Entrada de dinero», «Salida de dinero» y «Cerrar la caja». Lo
     anotado queda a nombre de quien vende ahora, que entró con su PIN, aunque la caja esté abierta a nombre de otra
     persona. Cerrarla es de quien la abrió o de quien tiene «Ver y cerrar todas las cajas» (C.puedeCerrarCaja, dinero.js).
     Quien lleva caja igual ve «Cerrar la caja»: si está a nombre de otra persona, la cierra esa persona, o quien puede
     cerrar todas, con su PIN aquí mismo, y el cierre queda a su nombre (EX-24, lo preguntó la fundadora el 8-dic-2026).
     Quien cuenta a ciegas (C.veEsperado) ve lo suyo: sus ventas, con su total, y lo que anotó; nunca lo que debería haber
     ni lo de otras personas en esa caja. Una salida nunca saca más de lo que hay y,
     desde el monto de la regla «Desde cuánto una salida de dinero es grande», pide lo que diga la regla «Sacar
     dinero de la caja», que viene apagada (EX-27). Los motivos
     son datos (D.motivosCaja). Viene con cualquier plan: solo los tipos de gasto dependen de que el plan traiga Gastos
     (C.gastosDeCaja, gastos.js). El libro solo se anexa: «Deshacer», en el aviso, quita lo recién anotado, como en
     «Pasar dinero»; después, un error se corrige con el movimiento contrario. */
  var MOV_TURNO = ['entrada', 'salida', 'retiro', 'gasto', 'pago', 'pase'];
  function nombreDe(id) { return C.persona(id).corto; }
  // Quien vende ahora: si ve lo esperado y si lleva caja (abre, cierra y anota lo que entra o sale)
  function actorCaja() {
    var yo = borrador().vendedor, m = C.miembro(yo);
    return { id: yo, ve: C.veEsperado(yo), lleva: !!m && C.puede(m.rol, 'caja') };
  }
  function puedeCerrar() { return !C.puedeCerrarCaja || C.puedeCerrarCaja(cajaId(), borrador().vendedor); }
  // EX-24: «Cerrar la caja» sale a quien lleva caja mientras está abierta, aunque esté a nombre de otra persona. Entonces la
  // cierra esa persona, o quien puede cerrar todas las cajas, con su PIN en esta caja (C.cerrarCaja, dinero.js)
  function cerrarAqui() { return !!cajaAbierta() && actorCaja().lleva; }
  // Lo que entró y salió de la caja en el turno, aparte de las ventas. A ciegas, solo lo que anotó quien vende
  function movsTurno(id, a) {
    return C.movimientosDinero(C.inicioTurno ? C.inicioTurno(id) : C.HOY).filter(function (x) {
      return x.lugar === id && MOV_TURNO.indexOf(x.tipo) >= 0 && (a.ve || (x.quien === a.id && x.tipo !== 'pago'));
    });
  }
  // Lo que debería haber, partido como en el cierre (C.cerrarCaja): desde que empezó el día
  function cuentasDelDia(id) {
    var hoy = C.movimientosDinero(C.HOY).filter(function (m) { return m.lugar === id; });
    var g = function (tipos) { return r2(hoy.filter(function (m) { return tipos.indexOf(m.tipo) >= 0; }).reduce(function (s, m) { return s + m.monto; }, 0)); };
    return { cobros: g(['cobro']), entradas: g(['entrada']), salidas: g(['salida', 'retiro']), devol: g(['devolucion']), gastos: g(['gasto', 'pago']), pases: g(['pase', 'ajuste']) };
  }
  /* Propuesta (8-dic-2026), lo pidió la fundadora al ver el panel como Lucía: las ventas del turno de esta caja, por
     medio de pago. Quien ve lo esperado ve las de todos; quien cuenta a ciegas, solo las suyas, con sus montos (los
     mismos que ya ve en «Su turno», RF-REP-02). Una venta pagada con dos medios cuenta en los dos, cada uno con su
     parte; un cobro corregido cuenta en el medio con que de verdad pagaron. Lo que quedó por cobrar y lo devuelto de
     esas ventas van en su fila, y las filas suman el total. Lo cobrado o devuelto hoy de una venta de antes no es
     venta del turno: lo cuentan «Debería haber» y el cierre */
  function ventasTurno(id, a) {
    var desde = C.inicioTurno ? C.inicioTurno(id) : C.HOY, por = {}, pc = { n: 0, monto: 0 }, dev = { n: 0, monto: 0 }, vale = (D.medioVale || {}).id;
    var vs = C.E.ventas.filter(function (v) { return (v.caja || C.sede(v.sede).caja) === id && v.fecha >= desde && !v.anulada && (a.ve || v.vendedor === a.id); });
    vs.forEach(function (v) {
      var usa = {}, f = C.porCobrar(v);
      (v.cobros || []).forEach(function (c) {
        if (c.tipo === 'devolucion') { dev.n++; dev.monto += c.monto; return; }
        if (c.corregido || c.monto <= 0) return;
        var x = por[c.medio] || (por[c.medio] = { medio: c.medio, n: 0, monto: 0 });
        if (!usa[c.medio]) { usa[c.medio] = true; x.n++; }
        x.monto += c.monto;
      });
      if (f > 0) { pc.n++; pc.monto += f; }
    });
    // En el orden de los medios (también uno apagado, si cobró), lo que no esté en esa lista después y el vale al final
    var ids = (C.mediosTodos ? C.mediosTodos() : D.medios).map(function (m) { return m.id; }).filter(function (k) { return por[k] && k !== vale; });
    Object.keys(por).forEach(function (k) { if (ids.indexOf(k) < 0 && k !== vale) ids.push(k); });
    if (vale && por[vale]) ids.push(vale);
    var medios = ids.map(function (k) { por[k].monto = r2(por[k].monto); return por[k]; });
    pc.monto = r2(pc.monto); dev.monto = r2(dev.monto);
    return { n: vs.length, medios: medios, porCobrar: pc, devol: dev, total: r2(medios.reduce(function (s, x) { return s + x.monto; }, 0) + pc.monto + dev.monto) };
  }
  function ventasHTML(vt, a) {
    var fila = function (t, sub, monto) { return '<dt>' + e(t) + '<span>' + e(sub) + '</span></dt><dd class="num">' + monto + '</dd>'; };
    return '<section class="bloque" aria-labelledby="sc-t-ventas"><div class="bloque__enc"><h3 id="sc-t-ventas">' + (a.ve ? 'Ventas del turno' : 'Sus ventas del turno') + '</h3>' +
        (vt.n ? '<span class="suave chico">' + C.cuenta(vt.n, 'venta', 'ventas') + '</span>' : '') + '</div>' +
      (!vt.n ? '<p class="medio chico">' + (a.ve ? 'Todavía no hay ventas en este turno.' : 'Todavía no tiene ventas en este turno.') + '</p>'
        : '<dl class="resumen-filas sc-ventas">' + vt.medios.map(function (x) { return fila(C.medio(x.medio).nombre, C.cuenta(x.n, 'venta', 'ventas'), C.soles(x.monto)); }).join('') +
          (vt.porCobrar.n ? fila('Por cobrar', C.cuenta(vt.porCobrar.n, 'venta', 'ventas'), C.soles(vt.porCobrar.monto)) : '') +
          (vt.devol.n ? fila('Devoluciones', C.cuenta(vt.devol.n, 'devolución', 'devoluciones'), '−' + C.soles(Math.abs(vt.devol.monto))) : '') +
          '<dt class="grande">Total</dt><dd class="num grande">' + C.soles(vt.total) + '</dd></dl>') + '</section>';
  }
  function filaMov(x) {
    var mas = x.monto > 0, au = x.mov && x.mov.autorizo;
    var meta = [C.hora(x.fecha) + (x.quien ? ', ' + nombreDe(x.quien) : '')].concat(au ? ['Lo autorizó ' + nombreDe(au)] : [], x.sub ? [x.sub] : []).join('. ');
    return '<div class="fila-ajuste"><span class="fila-ajuste__texto"><b>' + e(x.texto) + '</b><span class="suave chico">' + e(meta) + '</span></span>' +
      '<span class="fila-ajuste__fin num peso' + (mas ? ' texto-ok' : '') + '">' + (mas ? '+' : '−') + C.soles(Math.abs(x.monto)) + '</span></div>';
  }
  function suCaja() {
    var id = cajaId(), c = caja(), l = C.lugar(id), ab = cajaAbierta(), a = actorCaja(), movs = ab ? movsTurno(id, a) : [], k = cuentasDelDia(id);
    var linea = function (t, n) { return n ? '<dt>' + t + '</dt><dd class="num">' + (n < 0 ? '−' : '+') + C.soles(Math.abs(n)) + '</dd>' : ''; };
    var cierra = !!ab && a.lleva, suya = cierra && puedeCerrar(), pc = C.permisoDef('caja'), pt = C.permisoDef('cajas-todas');
    // De arriba abajo: qué caja es, desde cuándo y de quién; lo que debería haber (si lo ve); los dos botones; las ventas
    // del turno; las entradas y salidas
    var cab = '<div class="fila-ajuste"><span class="fila-ajuste__texto"><b>' + e(c.nombre) + '</b><span class="suave chico">Sede ' + e(C.sede(c.sede).nombre) +
        (c.aparato ? ', ' + e(c.aparato.charAt(0).toLowerCase() + c.aparato.slice(1)) : '') + '</span></span>' +
        '<span class="fila-ajuste__fin">' + C.estadoHTML(ab ? { t: 'Abierta', tono: 'ok', ic: 'circle-check' } : { t: 'Cerrada', tono: 'neutro', ic: 'lock' }) + '</span></div>';
    var datos = ab ? '<dl class="resumen-filas">' +
        '<dt>Abierta desde</dt><dd class="num">' + C.hora(ab.abierta) + '</dd>' +
        '<dt>A nombre de</dt><dd>' + e(C.persona(ab.quien).nombre) + '</dd>' +
        // Quien vende ahora puede no ser quien la abrió: el panel muestra lo que le toca a quien vende (lo cambia «Vende», arriba)
        (a.id !== ab.quien ? '<dt>Vende ahora</dt><dd>' + e(C.persona(a.id).nombre) + '</dd>' : '') +
        (ab.fondo != null ? '<dt>Empezó con</dt><dd class="num">' + C.soles(ab.fondo) + '</dd>' : '') + '</dl>'
      : '<p class="medio">La ' + e(nombreCaja()) + ' está cerrada. ' + (a.lleva ? 'Ábrala para vender y anotar el dinero que entra o sale.' : 'La abre quien tiene el permiso «' + e(pc ? pc.t : '') + '».') + '</p>';
    // Lo esperado y su cuenta, igual que al cerrar. A ciegas no sale
    var debe = ab && a.ve ? '<section class="bloque" aria-label="Lo que debería haber"><div class="vuelto"><span class="medio">Debería haber</span><b class="num">' + C.soles(C.saldoLugar(id)) + '</b></div>' +
        '<dl class="resumen-filas"><dt>Empezó el día con</dt><dd class="num">' + C.soles(l.saldo || 0) + '</dd>' +
          '<dt>Cobros en efectivo</dt><dd class="num">+' + C.soles(k.cobros) + '</dd>' + linea('Entradas', k.entradas) + linea('Salidas', k.salidas) +
          linea('Devoluciones', k.devol) + linea('Gastos y pagos', k.gastos) + linea('Pasó a otro lugar o recibió', k.pases) + '</dl></section>' : '';
    var botones = !ab ? '' : a.lleva ? '<div class="botones sc-botones"><button type="button" class="btn btn-2" id="sc-entrada">' + C.ic('arrow-down-left') + 'Entrada de dinero</button>' +
        '<button type="button" class="btn btn-2" id="sc-salida">' + C.ic('arrow-up-right') + 'Salida de dinero</button></div>'
      : '<p class="aviso info">' + C.ic('lock', 'ic-16') + '<span>El dinero que entra o sale lo anota quien tiene el permiso «' + e(pc ? pc.t : '') + '».</span></p>';
    var ventas = ab ? ventasHTML(ventasTurno(id, a), a) : '';
    // Con un nombre que no se confunde con las ventas, y la frase que lo aclara
    var turno = !ab ? '' : '<section class="bloque" aria-labelledby="sc-t-movs"><div class="bloque__enc"><h3 id="sc-t-movs">Entradas y salidas de dinero</h3></div>' +
        '<p class="suave chico">Aparte de las ventas.</p>' +
        (movs.length ? '<div class="lista-simple">' + movs.map(filaMov).join('') + '</div>'
          : '<p class="medio chico">' + (a.ve ? 'Todavía no entró ni salió dinero en este turno.' : 'Usted no anotó entradas ni salidas en este turno.') + '</p>') + '</section>';
    var ciego = ab && !a.ve ? '<p class="campo__nota">Aquí ve lo suyo: sus ventas y lo que anotó usted. Lo que debería haber lo revisa el encargado al cerrar.</p>' : '';
    // A nombre de otra persona: «Cerrar la caja» sigue abajo, y aquí se dice quién la cierra (EX-24)
    var quienCierra = cierra && !suya ? '<p class="campo__nota">La cierra ' + e(nombreDe(ab.quien)) + ', que la abrió, o quien tiene el permiso «' + e(pt ? pt.t : '') + '». ' + (C.conPin('autoriza') ? 'Pone su PIN' : 'Lo hace') + ' aquí mismo, al tocar «Cerrar la caja».</p>' : '';
    C.panel({
      titulo: 'Su caja',
      html: '<div id="sc-panel" class="bloque">' + cab + datos + debe + botones + ventas + turno + ciego + quienCierra + '</div>',
      pie: cierra ? '<button class="btn btn-principal" id="sc-cerrar">' + C.ic('lock') + 'Cerrar la caja</button>'
        : !ab && a.lleva ? '<button class="btn btn-principal" data-accion="abrir-caja" data-id="' + e(id) + '">' + C.ic('banknote') + 'Abrir la caja</button>' : '',
      alMontar: function (el) {
        // «Entrada de dinero», «Salida de dinero» y el cierre se abren encima de este panel: su título lleva otro id,
        // para que el lector de pantalla nombre bien el panel de arriba
        var tit = el.querySelector('#panel-titulo');
        if (tit) { tit.id = 'sc-titulo'; el.setAttribute('aria-labelledby', 'sc-titulo'); }
        var en = el.querySelector('#sc-entrada'), sa = el.querySelector('#sc-salida'), ce = el.querySelector('#sc-cerrar');
        if (en) en.addEventListener('click', function () { moverDinero('entrada'); });
        if (sa) sa.addEventListener('click', function () { moverDinero('salida'); });
        if (ce) ce.addEventListener('click', function () { C.cerrarCaja(id, { quien: a.id }); });
      }
    });
  }
  // Las personas que pudieron poner o llevarse el dinero: las activas con el permiso del motivo, la principal primero
  function gentePara(permiso) {
    return C.E.equipo.filter(function (m) { return m.situacion === 'activa' && C.puede(m.rol, permiso); })
      .sort(function (x, y) { return (y.principal ? 1 : 0) - (x.principal ? 1 : 0); });
  }
  // Los otros lugares del dinero, sin esta caja. «tipo»: solo los de ese tipo (D.lugaresDinero)
  function otrosLugares(id, tipo) { return D.lugaresDinero.filter(function (l) { return l.id !== id && (!tipo || l.tipo === tipo); }); }
  // Cuánto hay en cada lugar sale solo para quien ve lo esperado
  function opcionesDe(lista, ve) {
    return lista.map(function (l) { return '<option value="' + e(l.id) + '">' + e(l.nombre) + (ve ? ', hay ' + e(C.soles(C.saldoLugar(l.id))) : '') + '</option>'; }).join('');
  }
  function chipsHTML(rot, attr, lista, sel) {
    return '<div class="chips" role="radiogroup" aria-labelledby="' + rot + '">' + lista.map(function (x) {
      return '<button type="button" class="chip" role="radio" aria-checked="' + (x.id === sel) + '" aria-pressed="' + (x.id === sel) + '" data-' + attr + '="' + e(x.id) + '">' + e(x.t) + '</button>';
    }).join('') + '</div>';
  }
  function errorEn(el, sel, txt) {
    var m = el.querySelector(sel);
    if (m) m.innerHTML = txt ? '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(txt) + '</span></p>' : '';
    return !!txt;
  }
  function lugarTxt(id) { return id === cajaId() ? 'la ' + nombreCaja() : C.lugar(id).nombre; }
  // Lo que dice el aviso al anotar. Quien ve lo esperado lee también cuánto queda en la caja
  function hechoTxt(m, a) {
    var t = m.tipo === 'pase' ? 'Pasó ' + C.soles(m.monto) + ' de ' + lugarTxt(m.de) + ' a ' + lugarTxt(m.a) + '.'
      : m.tipo === 'gasto' ? 'Anotó un gasto de ' + C.soles(m.monto) + ' en ' + m.cat.toLowerCase() + '.' + (m.tipoId && C.abre && C.abre('gastos') ? ' Ya sale en Gastos.' : '')
      : 'Anotó ' + (m.tipo === 'entrada' ? 'una entrada' : 'una salida') + ' de ' + C.soles(m.monto) + ': ' + C.fraseMovCaja(m).replace(/^[^:]*: ?/, '') + '.';
    if (m.autorizo) t += ' Lo autorizó ' + nombreDe(m.autorizo) + '.';
    if (a.ve) t += ' En la caja quedan ' + C.soles(C.saldoLugar(cajaId())) + '.';
    return t;
  }
  // «Entrada de dinero» y «Salida de dinero»: cuánto, por qué (D.motivosCaja) y, según el motivo, quién, en qué o adónde
  function moverDinero(lado) {
    var id = cajaId(), a = actorCaja(), entra = lado === 'entrada', est = { motivo: '', persona: '', gasto: '' };
    var gas = !entra && C.gastosDeCaja ? C.gastosDeCaja() : null;
    // Los tipos de gasto: los de Gastos si el plan los trae; si no, la lista de siempre (D.gastos)
    var tiposGasto = gas ? gas.tipos.map(function (t) { return { id: t.id, t: t.nombre }; }) : D.gastos.map(function (g) { return { id: g, t: g }; });
    // Un motivo que lleva a un lugar que el negocio no tiene (otra caja, un banco) no se ofrece
    var motivos = D.motivosCaja[lado].filter(function (mo) { return !mo.a || otrosLugares(id, mo.a).length; });
    var motivoDe = function (x) { return motivos.find(function (mo) { return mo.id === x; }) || null; };
    var desde = +C.regla('salida-desde'), vs = C.regla('salida-autoriza'), pv = C.permisoDef(vs);
    var notaPin = !entra && pv && pidePin(vs, a.id) ? '<span class="campo__nota">Desde ' + C.soles(desde) + ' pide ' + C.elPin() + ' ' + e(pv.quien.replace(/^el /, 'del ').replace(/^(?!del )/, 'de ')) + '.</span>' : '';
    C.panel({
      titulo: entra ? 'Entrada de dinero' : 'Salida de dinero',
      html: '<p class="medio chico">' + (entra ? 'Entra a la ' : 'Sale de la ') + e(nombreCaja()) + '. Queda a nombre de ' + e(C.persona(a.id).nombre) + ', con la hora.</p>' +
        '<div class="campo"><label for="sc-monto">' + (entra ? '¿Cuánto entra?' : '¿Cuánto sale?') + '</label><input class="control control-monto" id="sc-monto" inputmode="decimal" autocomplete="off" data-foco placeholder="0.00">' + notaPin + '<div id="sc-monto-msg"></div></div>' +
        '<div class="campo"><span class="campo__rotulo" id="r-sc-motivo">' + (entra ? '¿Por qué entra?' : '¿Para qué sale?') + '</span>' + chipsHTML('r-sc-motivo', 'motivo', motivos, '') + '<div id="sc-motivo-msg"></div></div>' +
        (entra ? '' : '<div class="campo" id="sc-gasto-campo" hidden><span class="campo__rotulo" id="r-sc-gasto">¿En qué gastó?</span>' + chipsHTML('r-sc-gasto', 'gasto', tiposGasto, '') +
          (gas ? '<span class="campo__nota">Queda en Gastos, con su tipo.</span>' : '') + '<div id="sc-gasto-msg"></div></div>') +
        '<div class="campo" id="sc-persona-campo" hidden><span class="campo__rotulo" id="r-sc-persona">' + (entra ? '¿Quién lo puso?' : '¿Quién se lo llevó?') + '</span><div id="sc-persona"></div><div id="sc-persona-msg"></div></div>' +
        (entra ? '<div class="campo" id="sc-lugar-campo"><label for="sc-lugar">¿De dónde viene?</label><select class="control" id="sc-lugar"><option value="">De afuera del negocio</option>' + opcionesDe(otrosLugares(id), a.ve) + '</select>' +
            '<span class="campo__nota">Si viene de otro lugar del negocio, sale de ahí y entra aquí.</span><div id="sc-lugar-msg"></div></div>'
          : '<div class="campo" id="sc-lugar-campo" hidden><label for="sc-lugar">¿Adónde va?</label><select class="control" id="sc-lugar"></select><div id="sc-lugar-msg"></div></div>') +
        '<div class="campo"><label for="sc-nota" id="sc-nota-rot">Nota (si quiere)</label><input class="control" id="sc-nota" autocomplete="off" placeholder="' + (entra ? 'Por ejemplo: monedas de S/ 1' : 'Por ejemplo: pago del cerrajero') + '"><div id="sc-nota-msg"></div></div>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="sc-ok">' + C.ic(entra ? 'arrow-down-left' : 'arrow-up-right') + (entra ? 'Anotar la entrada' : 'Anotar la salida') + '</button>',
      alMontar: function (el) {
        var marcar = function (attr, b) { el.querySelectorAll('[data-' + attr + ']').forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); x.setAttribute('aria-pressed', String(x === b)); }); };
        function pintarMotivo() {
          var mo = motivoDe(est.motivo), lc = el.querySelector('#sc-lugar-campo'), gc = el.querySelector('#sc-gasto-campo');
          // Quién lo puso o se lo llevó: si hay una sola persona, ya queda elegida
          var gente = mo && mo.persona ? gentePara(mo.persona) : [];
          if (!gente.some(function (m) { return m.id === est.persona; })) est.persona = gente.length === 1 ? gente[0].id : '';
          el.querySelector('#sc-persona-campo').hidden = !gente.length;
          el.querySelector('#sc-persona').innerHTML = gente.length ? chipsHTML('r-sc-persona', 'persona', gente.map(function (m) { return { id: m.id, t: C.persona(m.id).nombre }; }), est.persona) : '';
          if (gc) gc.hidden = !(mo && mo.tipo === 'gasto');
          if (entra) lc.hidden = !!(mo && mo.afuera);
          else {
            lc.hidden = !(mo && mo.tipo === 'pase');
            if (!lc.hidden) el.querySelector('#sc-lugar').innerHTML = opcionesDe(otrosLugares(id, mo.a), a.ve);
          }
          el.querySelector('#sc-nota-rot').textContent = mo && mo.nota ? (entra ? '¿Qué es?' : '¿Para qué salió?') : 'Nota (si quiere)';
          ['#sc-persona-msg', '#sc-gasto-msg', '#sc-lugar-msg', '#sc-nota-msg'].forEach(function (s) { errorEn(el, s, ''); });
        }
        el.querySelector('.panel__cuerpo').addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-motivo]'), g = ev.target.closest('[data-gasto]'), p = ev.target.closest('[data-persona]');
          if (b) { est.motivo = b.dataset.motivo; marcar('motivo', b); errorEn(el, '#sc-motivo-msg', ''); pintarMotivo(); }
          if (g) { est.gasto = g.dataset.gasto; marcar('gasto', g); errorEn(el, '#sc-gasto-msg', ''); }
          if (p) { est.persona = p.dataset.persona; marcar('persona', p); errorEn(el, '#sc-persona-msg', ''); }
        });
        el.querySelector('#sc-ok').addEventListener('click', function () {
          var n = C.leerMonto(el.querySelector('#sc-monto').value), mo = motivoDe(est.motivo), nota = el.querySelector('#sc-nota').value.trim();
          var lugar = mo && !el.querySelector('#sc-lugar-campo').hidden ? el.querySelector('#sc-lugar').value : '';
          var hay = C.saldoLugar(id), deLugar = entra && lugar ? C.saldoLugar(lugar) : 0;
          // Nunca sale más de lo que hay. A ciegas no se dice cuánto hay, como al pasar dinero
          var malMonto = isNaN(n) || n <= 0 ? (entra ? 'Escriba cuánto entra.' : 'Escriba cuánto sale.')
            : !entra && n > hay + 0.005 ? (a.ve ? 'En la ' + nombreCaja() + ' hay ' + C.soles(hay) + '. No alcanza.' : 'En la ' + nombreCaja() + ' no alcanza para sacar eso.')
            : entra && lugar && n > deLugar + 0.005 ? (a.ve ? 'En ' + C.lugar(lugar).nombre + ' hay ' + C.soles(deLugar) + '. No alcanza.' : 'En ' + C.lugar(lugar).nombre + ' no alcanza para pasar eso.') : '';
          var malos = [
            errorEn(el, '#sc-monto-msg', malMonto) ? '#sc-monto' : '',
            errorEn(el, '#sc-motivo-msg', mo ? '' : entra ? 'Elija por qué entra.' : 'Elija para qué sale.') ? '[data-motivo]' : '',
            errorEn(el, '#sc-gasto-msg', mo && mo.tipo === 'gasto' && !est.gasto ? 'Elija en qué gastó.' : '') ? '[data-gasto]' : '',
            errorEn(el, '#sc-persona-msg', mo && mo.persona && !est.persona && gentePara(mo.persona).length ? (entra ? 'Elija quién lo puso.' : 'Elija quién se lo llevó.') : '') ? '[data-persona]' : '',
            errorEn(el, '#sc-lugar-msg', !entra && mo && mo.tipo === 'pase' && !lugar ? 'Elija adónde va.' : '') ? '#sc-lugar' : '',
            errorEn(el, '#sc-nota-msg', mo && mo.nota && !nota ? (entra ? 'Escriba qué es: con «Otro», la nota es obligatoria.' : 'Escriba para qué salió: con «Otro», la nota es obligatoria.') : '') ? '#sc-nota' : ''
          ].filter(Boolean);
          if (malos.length) { var f = el.querySelector(malos[0]); if (f) f.focus(); return; }
          var cuanto = r2(n);
          var hacer = function (autorizo) {
            var ahora = C.ahora(), m;
            if (entra) m = lugar ? { tipo: 'pase', fecha: ahora, de: lugar, a: id, monto: cuanto, nota: nota || mo.t, motivo: mo.id, quien: a.id }
              : { tipo: 'entrada', fecha: ahora, lugar: id, monto: cuanto, motivo: mo.id, persona: est.persona || null, cuenta: mo.cuenta || null, nota: nota, quien: a.id };
            else if (mo.tipo === 'gasto') m = gas ? gas.nuevo({ tipo: est.gasto, fecha: ahora, lugar: id, monto: cuanto, nota: nota, quien: a.id })
              : { tipo: 'gasto', fecha: ahora, lugar: id, monto: cuanto, cat: est.gasto, nota: nota, quien: a.id };
            else if (mo.tipo === 'pase') m = { tipo: 'pase', fecha: ahora, de: id, a: lugar, monto: cuanto, nota: nota || mo.t, motivo: mo.id, quien: a.id };
            else m = { tipo: mo.tipo, fecha: ahora, lugar: id, monto: cuanto, motivo: mo.id, persona: est.persona || null, cuenta: mo.cuenta || null, nota: nota, quien: a.id };
            if (autorizo) m.autorizo = autorizo;
            C.E.dinero.mov.push(m); C.guardar();
            C.cerrarTodo(); suCaja();
            C.aviso(hechoTxt(m, a), { icono: entra ? 'arrow-down-left' : 'arrow-up-right', boton: 'Deshacer', fn: function () {
              var i = C.E.dinero.mov.indexOf(m);
              if (i >= 0) C.E.dinero.mov.splice(i, 1);
              C.guardar();
              if (document.getElementById('sc-panel')) { C.cerrarTodo(); suCaja(); }
            } });
          };
          if (entra) { hacer(null); return; }
          // Desde el monto de la regla, y un gasto de más del monto de Gastos, piden la autorización de otra persona
          // si su regla está prendida (de fábrica ninguna lo está: EX-27). Si piden las dos, se autoriza una sola vez
          var pedir = [];
          if (cuanto >= desde && pidePin(vs, a.id)) pedir.push({ valor: vs, porque: 'Una salida desde ' + C.soles(desde) + ' pide una autorización: lo dice la regla «' + C.reglaDef('salida-autoriza').t + '». La cambia el dueño en Ajustes.' });
          var vg = gas ? C.regla(gas.regla) : 'no';
          if (mo.tipo === 'gasto' && gas && cuanto > gas.tope && pidePin(vg, a.id)) pedir.push({ valor: vg, porque: 'Un gasto de más de ' + C.soles(gas.tope) + ' pide una autorización: lo dice la regla «' + C.reglaDef(gas.regla).t + '». El dueño cambia la regla en Ajustes y el monto en Gastos.' });
          if (!pedir.length) { hacer(null); return; }
          C.autorizar({ accion: 'sacar ' + C.soles(cuanto) + ' de la ' + nombreCaja(), regla: 'salida-autoriza', quien: a.id, alOk: hacer,
            valor: pedir.some(function (x) { return x.valor === 'autorizar-reservado'; }) ? 'autorizar-reservado' : 'autorizar',
            porque: pedir.map(function (x) { return x.porque; }).join(' ') });
        });
      }
    });
  }

  /* ---------- Anotar para después (RF-VEN-10) ----------
     Sin internet, un cambio, una devolución, una anulación, un ingreso o un
     ajuste no se hacen: se anotan en la caja. La nota no mueve stock ni caja
     hasta que alguien la completa con internet, porque así el servidor revisa
     que no se devuelva más de lo cobrado. */
  C.anotarParaDespues = function (o) {
    o = o || {};
    var E = C.E, est = { tipo: o.tipo || 'cambio' }, caja = o.caja || cajaId(), sede = C.sedeDeCaja(caja) || E.sesion.sede;
    var quien = o.quien || E.sesion.persona;
    function campos() {
      var t = C.tipoNota(est.tipo);
      return (t.venta ? '<div class="campo"><label for="an-venta">De qué venta es' + (t.pideVenta ? '' : ' (si lo sabe)') + '</label><input class="control mono" id="an-venta" autocomplete="off" value="' + e(o.venta || '') + '" placeholder="Por ejemplo, B001-00312"><div class="campo__msg" id="an-venta-msg" aria-live="polite"></div></div>' : '') +
        t.pide.map(function (x) {
          return '<div class="campo"><label for="an-' + x[0] + '">' + e(x[1]) + '</label><input class="control" id="an-' + x[0] + '" data-dato="' + x[0] + '"' + (x[3] ? ' data-opcional' : '') + ' placeholder="Por ejemplo, ' + e(x[2]) + '"><div class="campo__msg" id="an-' + x[0] + '-msg" aria-live="polite"></div></div>';
        }).join('');
    }
    C.panel({
      titulo: 'Anotar para después',
      html: '<p class="aviso">' + C.ic('wifi-off', 'ic-16') + '<span>Sin internet esto no se hace todavía: se anota en la ' + e(C.lugar(caja).nombre.charAt(0).toLowerCase() + C.lugar(caja).nombre.slice(1)) + '. No mueve el stock ni la caja hasta que alguien lo complete con internet.</span></p>' +
        '<div class="campo"><span class="campo__rotulo" id="r-an">¿Qué pasó?</span><div class="chips" role="radiogroup" aria-labelledby="r-an">' + D.tiposNota.map(function (t) {
          return '<button type="button" class="chip" role="radio" aria-checked="' + (t.id === est.tipo) + '" aria-pressed="' + (t.id === est.tipo) + '" data-tipo="' + t.id + '">' + C.ic(t.icono, 'ic-16') + e(t.t) + '</button>';
        }).join('') + '</div></div>' +
        '<div id="an-campos" class="bloque">' + campos() + '</div>' +
        '<p class="campo__nota">Queda a nombre de ' + e(C.persona(quien).nombre) + ', con la hora.</p>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="ok-anotar">' + C.ic('pencil') + 'Anotar</button>',
      alMontar: function (el) {
        el.querySelector('[aria-labelledby="r-an"]').addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-tipo]'); if (!b) return;
          var venta = el.querySelector('#an-venta'); if (venta) o.venta = venta.value.trim();
          est.tipo = b.dataset.tipo;
          el.querySelectorAll('[data-tipo]').forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); x.setAttribute('aria-pressed', String(x === b)); });
          el.querySelector('#an-campos').innerHTML = campos();
        });
        el.querySelector('#ok-anotar').addEventListener('click', function () {
          var t = C.tipoNota(est.tipo), datos = {}, primero = null;
          var falta = function (id, txt) {
            var i = el.querySelector('#an-' + id), m = el.querySelector('#an-' + id + '-msg');
            i.setAttribute('aria-invalid', String(!!txt));
            m.innerHTML = txt ? '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(txt) + '</span></p>' : '';
            if (txt && !primero) primero = i;
          };
          var vTxt = el.querySelector('#an-venta') ? el.querySelector('#an-venta').value.trim().toUpperCase() : '';
          var v = vTxt ? C.E.ventas.find(function (x) { return x.id === vTxt; }) : null;
          if (t.venta) falta('venta', t.pideVenta && !vTxt ? 'Escriba de qué venta es: sin eso no se puede anular.' : '');
          if (vTxt && !v) datos.ventaDicha = vTxt;
          el.querySelectorAll('[data-dato]').forEach(function (i) {
            datos[i.dataset.dato] = i.value.trim();
            falta(i.dataset.dato, !i.value.trim() && !i.hasAttribute('data-opcional') ? 'Escriba lo que pasó: así se completa después.' : '');
          });
          if (primero) { primero.focus(); return; }
          var x = { id: 'pr-nota-' + Date.now(), tipo: 'nota', fecha: C.ahora(), quien: quien, sede: sede, caja: caja, nota: est.tipo, venta: v ? v.id : null, datos: datos, subida: !C.sinRed() };
          (E.porResolver = E.porResolver || []).push(x);
          C.guardar(); C.cerrarTodo(); C.resolver();
          C.aviso('Anotado en esta caja. ' + (x.subida ? 'Ya se puede completar.' : 'Se completa al volver el internet.'), { icono: 'pencil', boton: 'Deshacer', fn: function () {
            E.porResolver = E.porResolver.filter(function (k) { return k !== x; }); C.guardar(); C.resolver();
          } });
        });
      }
    });
  };
  // Las notas de esta caja: las guardadas sin internet y las que ya se pueden completar
  function verNotas() {
    var lista = C.notasDeCaja(cajaId());
    C.panel({
      titulo: 'Notas por completar',
      html: (lista.length ? '<p class="medio">Lo que se anotó en esta caja y todavía no movió el stock ni la caja.</p>' +
        '<div class="tarjeta-plana lista-simple">' + lista.map(function (x) {
          var t = C.tipoNota(x.nota), completa = x.subida !== false && C.sePuedeCompletar(x);
          return '<div class="fila-ajuste"><span class="tarea__ico">' + C.ic(t.icono) + '</span><span class="fila-ajuste__texto"><b>' + e(t.t) + (x.venta ? ', venta <span class="mono">' + e(x.venta) + '</span>' : '') + '</b>' +
            '<span class="medio chico">' + e(C.resumenNota(x)) + '.</span>' +
            '<span class="suave chico">' + e(C.persona(x.quien).corto) + ', ' + C.diaHora(x.fecha).toLowerCase() + '</span>' +
            (x.subida === false ? C.estadoHTML({ t: 'Guardada en esta caja: se sube al volver el internet', tono: 'aviso', ic: 'wifi-off' })
              : completa ? '' : '<span class="suave chico">La completa el encargado en «Por resolver».</span>') + '</span>' +
            (completa ? '<span class="fila-ajuste__fin"><button class="btn btn-principal" data-accion="completar-nota" data-id="' + e(x.id) + '">Completar</button></span>' : '') + '</div>';
        }).join('') + '</div>'
        : C.vacio({ icono: 'circle-check', titulo: 'No hay notas por completar', texto: 'Sin internet, un cambio o una devolución se anota aquí y se completa después.' }))
    });
  }

  function notaCliente() {
    var b = borrador();
    C.panel({
      titulo: 'Nota para el cliente',
      html: '<div class="campo"><label for="pdv-nota">Sale impresa en su comprobante</label><textarea class="control" id="pdv-nota" data-foco placeholder="Por ejemplo: cambio hasta 7 días con su boleta.">' + e(b.nota || '') + '</textarea></div>',
      pie: '<button class="btn btn-principal" id="nota-ok">' + C.ic('check') + 'Guardar la nota</button>',
      alMontar: function (el) {
        el.querySelector('#nota-ok').addEventListener('click', function () { b.nota = el.querySelector('#pdv-nota').value.trim(); C.guardar(); C.cerrarTodo(); C.aviso(b.nota ? 'Guardó la nota.' : 'Quitó la nota.', { icono: 'pencil' }); });
      }
    });
  }
})();
