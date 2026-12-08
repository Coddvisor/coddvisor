/* Coddvisor ERP, maqueta: el punto de venta.
   La pantalla del mostrador. Ocupa todo el aparato: a la izquierda los
   productos en cuadrícula (se tocan, se buscan o se escanean), a la derecha
   la venta que se va armando, y abajo un solo botón ámbar para cobrar.
   Quién vende entra con su PIN, una venta puede quedar en espera mientras se
   atiende a otro cliente y, sin internet, la caja sigue vendiendo: guarda en
   el aparato y sube sola al volver (arquitectura, D12 y D13).
   Sigue los requerimientos de la ola 1 (arquitectura/requerimientos): el tope
   de descuento y la anulación piden el PIN de otra persona (RF-VEN-03 y 04),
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
  // Propuesta: reglas que se tomaron de la referencia (el molde de la cuarta tanda, para varios grupos)
  var misReglas = [];
  function sumarReglas(grupo, items) {
    var g = D.reglas.find(function (x) { return x.grupo === grupo; });
    if (!g) { g = { grupo: grupo, items: [] }; D.reglas.push(g); }
    items.forEach(function (it) { misReglas.push(it.id); if (!g.items.some(function (y) { return y.id === it.id; })) g.items.push(it); });
  }
  var PIN_O_NO = [['autorizar', 'Con el PIN del encargado'], ['autorizar-reservado', 'Con el PIN del dueño'], ['no', 'No se pide, queda anotado']];
  sumarReglas('Cobros', [
    { id: 'qr-yape', t: 'Mostrar el QR de Yape al cobrar', d: 'Con Yape o Plin, la caja muestra el QR del negocio con el monto para que el cliente lo escanee.', tipo: 'si-no', fabrica: true, propuesto: true },
    { id: 'comision-tarjeta-cliente', t: 'Cobrar la comisión de tarjeta al cliente', d: 'Lo que cobra el banco va en una línea aparte. Avíseselo al cliente antes de cobrar.', tipo: 'si-no', fabrica: false, propuesto: true },
    { id: 'recordar-vuelto', t: 'Recordar el vuelto en efectivo', d: 'Al terminar, el vuelto sale grande y se repite en el aviso de la venta.', tipo: 'si-no', fabrica: true, propuesto: true }
  ]);
  sumarReglas('Descuentos y permisos', [
    { id: 'vendedor-precio', t: 'El vendedor cambia el precio en el punto de venta', d: 'Quien no puede autorizar pide un PIN para cambiar el precio de una prenda.', tipo: 'opcion', fabrica: 'autorizar', propuesto: true,
      opciones: [['autorizar', 'No, pide el PIN del encargado'], ['autorizar-reservado', 'No, pide el PIN del dueño'], ['libre', 'Sí, queda anotado']] },
    { id: 'precio-minimo', t: 'Precio mínimo por producto', d: 'Debajo del mínimo de cada producto no se vende sin un PIN.', tipo: 'opcion', fabrica: 'no', propuesto: true,
      opciones: [['no', 'Apagado'], ['autorizar', 'Con el PIN del encargado'], ['autorizar-reservado', 'Con el PIN del dueño']] },
    { id: 'regalo', t: 'Dar una prenda de regalo', d: 'Sale a precio 0, descuenta el stock y queda con su motivo.', tipo: 'opcion', fabrica: 'autorizar', propuesto: true, opciones: PIN_O_NO }
  ]);
  sumarReglas('Stock', [
    { id: 'stock-otras-sedes', t: 'Ver el stock de otras sedes al vender', d: 'Al elegir la talla y el color, la caja dice cuántas hay en sus otras sedes.', tipo: 'si-no', fabrica: true, propuesto: true }
  ]);
  sumarReglas('La caja', [
    { id: 'solo-caja-abierta', t: 'Vender solo con la caja abierta', d: 'Si está cerrada, la caja ofrece abrirla. Si no, se vende igual y el efectivo no entra a un turno.', tipo: 'si-no', fabrica: true, propuesto: true }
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
  // Si los datos se guardaron antes de que existieran estas reglas, se suman con su valor de fábrica, como al sembrar.
  // Así «Deshacer» en Ajustes siempre encuentra el valor de antes.
  document.addEventListener('DOMContentLoaded', function () {
    var E = C.E, n = 0;
    if (!E || !E.reglas) return;
    misReglas.forEach(function (id) { if (!E.reglas[id]) { E.reglas[id] = { valor: C.reglaDef(id).fabrica, desde: C.dia(-400, '09:00'), quien: 'fabrica' }; n++; } });
    if (n) C.guardar();
  });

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
      (s.cant === 1 ? ' espera' : ' esperan') + ' su pago. No se vende aquí hasta que el pedido se pague o se libere.', { icono: 'lock', boton: 'Ver los pedidos', ms: 6000, fn: function () { C.ir('pedidos'); } });
    C.aviso('Lo que queda de ' + p.nombre + (clave ? ', ' + C.etiquetaVariante(p, clave) : '') + ' está separado para ' + C.cliente(s.cliente).nombre + ' (' + s.id + '). No se vende a otro cliente.',
      { icono: 'lock', boton: 'Ver la separación', ms: 6000, fn: function () { C.ir('separacion-' + s.id); } });
  }
  // El vale que se usa en esta venta y cuánto cubre. Uno que se anuló o venció después de ponerlo ya no cuenta.
  function valeDe(b) {
    var v = b.vale && C.vale ? C.vale(b.vale.id) : null;
    var k = v ? C.estadoVale(v).clave : '';
    return k === 'vigente' || k === 'pronto' ? v : null;
  }
  function montoVale(b) { var v = valeDe(b); return v ? r2(Math.min(C.saldoVale(v), total(b))) : 0; }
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
        '<div class="pdv-caja"><b id="pdv-caja-nombre"></b><span id="pdv-caja-estado"></span></div>' +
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
    var cli = C.cliente(b.cliente), tipo = C.tipoComp(compDe(b)), t = total(b), P = pdv(), modo = C.modoVenta();
    var vale = valeDe(b), mv = montoVale(b), falta = r2(t - mv);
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
        (vale ? '<dt>Total</dt><dd class="num">' + C.soles(t) + '</dd>' +
          '<dt><span class="pdv-vale">' + C.ic('ticket', 'ic-16') + 'Vale <span class="mono">' + e(vale.codigo) + '</span><button class="enlace chico" data-accion="pdv-sin-vale">Quitar</button></span></dt><dd class="num">−' + C.soles(mv) + '</dd>' +
          '<dt class="pdv-total">Falta cobrar</dt><dd class="pdv-total num">' + C.soles(falta) + '</dd>'
        : '<dt class="pdv-total">Total</dt><dd class="pdv-total num">' + C.soles(t) + '</dd>') +
      '</dl>' +
      (b.lineas.length && !vale && cobraAqui() && C.elegirVale ? '<button class="enlace chico pdv-usar-vale" data-accion="pdv-vale">' + C.ic('ticket', 'ic-16') + 'Usar un vale</button>' : '') +
      (problema && b.lineas.length ? '<p class="estado neutro" id="pdv-porque">' + C.ic('info') + '<span>' + e(problema) + '</span></p>' : '<span id="pdv-porque" class="oculto">' + e(problema) + '</span>') +
      '<div class="pdv-botones' + (cobraAqui() && C.abrirSeparar ? ' pdv-botones--tres' : '') + '">' +
        '<button class="btn btn-2" data-accion="pdv-poner-espera"' + (b.lineas.length ? '' : ' disabled') + '>' + C.ic('clock') + 'En espera</button>' +
        (cobraAqui() && C.abrirSeparar ? '<button class="btn btn-2" data-accion="pdv-separar"' + (b.lineas.length ? '' : ' disabled') + '>' + C.ic('hand-coins') + 'Separar</button>' : '') +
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
          (tope != null ? ' ' + e(C.persona(b.vendedor).corto) + ' puede descontar hasta ' + C.pct(tope) + ' sin pedir nada; más que eso, ' + e(C.textoRegla(C.reglaDef('pasar-tope'), C.regla('pasar-tope')).charAt(0).toLowerCase() + C.textoRegla(C.reglaDef('pasar-tope'), C.regla('pasar-tope')).slice(1)) + '.' : '') +
          // Propuesta: lo que piden las reglas «El vendedor cambia el precio…» y «Precio mínimo por producto»
          (pidePin(vp, b.vendedor) ? ' Para cambiar el precio, ' + e(C.permisoDef(vp).quien) + ' pone su PIN.' : '') +
          (min != null ? ' No baja de ' + C.soles(min) + (pidePin(pm, b.vendedor) ? ' sin un PIN' : '') + '.' : '') + '</p>' +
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
        '<p class="suave chico">' + (pin ? 'Para darla, ' + e(C.permisoDef(regla).quien) + ' pone su PIN. Lo pide la regla «' + e(C.reglaDef('regalo').t) + '».'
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
  C.autorizar = function (o) {
    var valor = o.valor || C.regla(o.regla), sede = C.E.sesion.sede;
    if (valor === 'no') { o.alOk(null); return; }
    var gente = C.autorizadores(sede, o.quien, valor).filter(function (m) { return C.puede(m.rol, valor) && (!o.excluir || o.excluir.indexOf(m.id) < 0); });
    var dlg = C.dialogo('<div class="dialogo__cuerpo" id="pin-autoriza"></div>', 'dialogo-chico pdv-dialogo'), caja = dlg.querySelector('#pin-autoriza'), t = null;
    function lista() {
      if (t) t.parar(); t = null;
      caja.innerHTML = '<div class="bloque__enc"><h2 tabindex="-1">Hace falta una autorización</h2><button class="btn-ico" data-accion="cerrar-capa" aria-label="Cerrar">' + C.ic('x') + '</button></div>' +
        '<p class="medio">Para ' + e(o.accion) + ', ' + e(C.permisoDef(valor).quien) + ' pone su PIN en esta caja. Queda a nombre de los dos.</p>' +
        (gente.length ? '<div class="pdv-gente">' + gente.map(function (m) {
          var p = C.persona(m.id);
          return '<button class="pdv-persona" data-id="' + e(m.id) + '"><span class="avatar">' + e(p.iniciales) + '</span><span class="prod__texto"><b>' + e(p.nombre) + '</b><span>' + e(C.nombreRol(m.rol, m.id)) + '</span></span></button>';
        }).join('') + '</div>' : '<p class="aviso">' + C.ic('info', 'ic-16') + '<span>No hay nadie más en esta sede que pueda autorizar. El dueño puede cambiar esta regla en Ajustes, «Reglas de su tienda».</span></p>') +
        '<p class="suave chico">' + (o.porque ? e(o.porque) : 'Lo pide la regla «' + e(C.reglaDef(o.regla).t) + '». La cambia el dueño en Ajustes.') + '</p>';
      caja.querySelector('h2').focus();
    }
    caja.addEventListener('click', function (ev) {
      var per = ev.target.closest('.pdv-persona');
      if (per) {
        var m = C.miembro(per.dataset.id), p = C.persona(m.id);
        t = tecladoPin(caja, m, { volver: true, titulo: p.corto + ', ponga su PIN', texto: 'Autoriza ' + o.accion + '.', alOk: function (id) { C.cerrar(); o.alOk(id); } });
        return;
      }
      if (ev.target.closest('[data-volver]')) lista();
    });
    enlazarTeclado(dlg, function () { return t; });
    lista();
  };

  /* ---------- Quién vende: entra con su PIN ---------- */
  function cambiarQuien() {
    var gente = C.E.equipo.filter(puedeVenderAqui);
    var el = C.dialogo('<div class="dialogo__cuerpo" id="pin-caja"></div>', 'dialogo-chico pdv-dialogo'), caja = el.querySelector('#pin-caja'), t = null;
    function lista() {
      if (t) t.parar(); t = null;
      caja.innerHTML = '<div class="bloque__enc"><h2 tabindex="-1">¿Quién vende ahora?</h2><button class="btn-ico" data-accion="cerrar-capa" aria-label="Cerrar">' + C.ic('x') + '</button></div>' +
        '<p class="medio chico">Cada venta queda con el nombre de quien atendió y de quien cobró. Quien vende entra con su PIN de esta caja; la caja sigue abierta a nombre de quien la abrió.</p>' +
        '<div class="pdv-gente">' + gente.map(function (m) {
          var p = C.persona(m.id), bloq = m.pin && m.pin[cajaId()] === 'bloqueado';
          return '<button class="pdv-persona" data-id="' + e(m.id) + '"' + (m.id === borrador().vendedor ? ' aria-current="true"' : '') + '><span class="avatar">' + e(p.iniciales) + '</span>' +
            '<span class="prod__texto"><b>' + e(p.nombre) + '</b><span>' + (bloq ? C.estadoHTML({ t: 'PIN en pausa', tono: 'error', ic: 'lock' }) : m.id === borrador().vendedor ? 'Vende ahora' : e(C.nombreRol(m.rol, m.id))) + '</span></span></button>';
        }).join('') + '</div>';
      caja.querySelector('h2').focus();
    }
    caja.addEventListener('click', function (ev) {
      var per = ev.target.closest('.pdv-persona');
      if (per) {
        var m = C.miembro(per.dataset.id), p = C.persona(m.id);
        t = tecladoPin(caja, m, { volver: true, alOk: function (id) {
          var b = borrador(); b.vendedor = id; pdv().vende = id; C.guardar();
          C.cerrar(); pintarBarra(); C.aviso('Ahora vende ' + p.corto + '. Sus ventas quedan con su nombre.', { icono: 'user' });
        } });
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
    var P = pdv(), item = { id: 'desc-' + Date.now(), hora: C.ahora(), caja: cajaId(), quien: C.E.sesion.persona, por: 'corte', venta: C.copia(b) };
    (P.descartadas = P.descartadas || []).push(item);
    C.E.borradores.venta = null; borrador().vendedor = b.vendedor;
    C.guardar(); vista.verVenta = false; pintarTodo();
    C.aviso('Descartó la venta a medias. Quedó anotada en la caja.', { icono: 'x', boton: 'Deshacer', fn: function () {
      P.descartadas = P.descartadas.filter(function (x) { return x.id !== item.id; });
      var otra = borrador().lineas.length ? ponerEnEspera(true) : null;
      C.E.borradores.venta = item.venta;
      C.guardar(); pintarTodo();
      C.aviso('Volvió la venta a medias.' + (otra ? ' La que armaba quedó en espera.' : ''), { icono: 'history' });
    } });
  }
  // Las ventas a medias que se descartaron, para quien las muestre (por ejemplo, el cierre de la caja).
  // Cada una: { id, hora, caja, quien, por: 'corte', venta } y «venta» es la venta a medio armar, tal como estaba.
  C.ventasDescartadas = function (idCaja, desde) {
    return (pdv().descartadas || []).filter(function (x) { return (!idCaja || x.caja === idCaja) && (!desde || x.hora >= desde); });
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
    var saldo = r2(total(b) - montoVale(b) - r.cobros.reduce(function (a, c) { return a + c.monto; }, 0));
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
        (modo === 'permiso' ? 'Para dejarle el saldo, alguien que puede autorizarlo pone su PIN.' : 'Puede dejarle el saldo igual o cobrarle una parte ahora.') + '</span></p>' +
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
    var falta = r2(total(b) - montoVale(b));
    if (falta <= 0.004) { confirmar({ cobros: [], vence: null, vuelto: 0 }); return; }
    C.abrirCobro({ total: falta, titulo: 'Cobrar ' + C.soles(falta), cliente: b.cliente, quien: b.vendedor, alConfirmar: function (r) { cargoTarjeta(r); revisarLimite(b, r, confirmar); } });
    extrasCobro(falta);
  }

  /* ---------- Propuesta: el QR de Yape y Plin, y la comisión de la tarjeta, al cobrar en la caja ----------
     No está en las olas 0 a 4. El cobro es de ventas.js (C.abrirCobro) y también lo usan las separaciones: aquí solo
     se le suma algo al cobro que abre la caja. Cada vez que el cobro pinta el detalle del medio, se pone arriba el QR
     (regla «Mostrar el QR de Yape al cobrar») o el aviso de la comisión (regla «Cobrar la comisión de tarjeta al
     cliente»), y el botón dice el total con la comisión. */
  var fPct2 = new Intl.NumberFormat(D.idioma, { style: 'percent', maximumFractionDigits: 2 });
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
      var partes = [], cargo = 0, pcts = [];
      leer().forEach(function (x) {
        if (!x[0] || x[0] === 'credito' || x[1] <= 0) return;
        var m = C.medio(x[0]);
        if (C.regla('qr-yape') && C.lugar(m.lugar).tipo === D.pdvQrLugar) partes.push(qrCobro(m, x[1]));
        if (C.regla('comision-tarjeta-cliente') && m.comision) { cargo += r2(x[1] * m.comision); if (pcts.indexOf(m.comision) < 0) pcts.push(m.comision); }
      });
      if (cargo > 0) partes.push('<p class="aviso pv-cargo">' + C.ic('credit-card', 'ic-16') + '<span>Se suma la comisión de la tarjeta, ' + pcts.map(function (x) { return fPct2.format(x); }).join(' y ') +
        ': <b class="num">' + C.soles(cargo) + '</b>. Va en una línea aparte. Avísele al cliente antes de cobrar. <span class="etiqueta">Propuesta</span></span></p>');
      var firma = partes.join(''), ya = d.querySelector('[data-pv-extra]');
      var btn = panel.querySelector('#confirmar-cobro');
      if (btn && cargo > 0) btn.innerHTML = C.ic('check') + 'Confirmar cobro de ' + C.soles(falta + cargo);
      // Lo que se pone aquí también cambia el detalle: si ya está igual, no se vuelve a poner
      if (ya && ya.pvFirma === firma) return;
      if (ya) ya.remove();
      if (firma) { d.insertAdjacentHTML('afterbegin', '<div class="pv-cobro-extra" data-pv-extra>' + firma + '</div>'); d.firstElementChild.pvFirma = firma; }
    }
    var obs = new MutationObserver(pintar);
    obs.observe(d, { childList: true });
    pintar();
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
  function confirmar(r) {
    var E = C.E, b = borrador(), sede = E.sesion.sede, P = pdv(), comp = compDe(b), turno = cajaAbierta(), vale = valeDe(b), mv = montoVale(b);
    // El descuento de «lleva y paga menos» entra al descuento de la línea; la línea guarda qué promoción usó
    var v = C.nuevaVentaBase({ comp: comp, fecha: C.ahora(), cliente: b.cliente, vendedor: b.vendedor, sede: sede,
      lineas: b.lineas.map(function (l) {
        var x = { p: l.p, v: l.v, cant: l.cant, precio: l.precio, costo: l.costo, desc: r2((l.desc || 0) + (l.descPromo || 0)), autorizo: l.autorizo };
        if (l.promo) x.promo = { id: l.promo.id, t: l.promo.t, mayor: l.promo.mayor, antes: l.base, desc: r2(l.descPromo || (l.base - l.precio) * l.cant) };
        // Propuesta: qué se autorizó en la línea y la prenda de regalo, con su motivo y su valor
        if (l.autorizoPor) x.autorizoPor = l.autorizoPor.slice();
        if (l.regalo) x.regalo = C.copia(l.regalo);
        return x;
      }) });
    // Propuesta, regla «Cobrar la comisión de tarjeta al cliente»: la comisión va en su propia línea
    if (r.cargo) { v.lineas.push({ p: servicioCargo().id, v: '', cant: 1, precio: r.cargo.monto, costo: 0, desc: 0, cargo: true }); v.cargoTarjeta = r.cargo; }
    if (mv > 0) r.cobros = [{ medio: 'vale', monto: mv, fecha: v.fecha, vale: vale.id }].concat(r.cobros);
    if (E.contadores[comp] == null) E.contadores[comp] = 1;
    v.numero = E.contadores[comp]++;
    v.id = C.numeroVenta(v);
    if (comp === 'talonario' && b.talonario) v.talonario = b.talonario.trim();
    // Quién atendió y quién cobró (RF-VEN-02): cobra quien tiene el turno de la caja
    v.cobro = enPiso() ? b.vendedor : (turno && turno.quien) || b.vendedor;
    v.cobros = r.cobros; v.vence = r.vence; v.nota = b.nota; v.caja = cajaId();
    if (mv > 0) { C.usarVale(vale.id, mv, v.id, v.cobro); r.vale = { id: vale.id, codigo: vale.codigo, monto: mv, queda: C.saldoVale(vale) }; }
    if (r.cobros.length) v.historial.push({ fecha: v.fecha, texto: 'Cobrada con ' + r.cobros.map(function (c) { return C.medio(c.medio).nombre.toLowerCase() + (c.operacion ? ', operación ' + c.operacion : ''); }).join(' y '), quien: v.cobro });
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
      (r.vale ? '<p class="medio">' + C.ic('ticket', 'ic-16') + ' Usó ' + C.soles(r.vale.monto) + ' del vale <span class="mono">' + e(r.vale.codigo || r.vale.id) + '</span>.' + (r.vale.queda > 0 ? ' Le quedan ' + C.soles(r.vale.queda) + ' para otra compra.' : '') + '</p>' : '') +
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
        { t: 'Ventas hechas hoy', icono: 'receipt', fn: function () { C.E.filtros.ventas.guardado = 'hoy'; C.guardar(); C.ir('ventas'); } }]).concat(C.abrirSeparar ? [
        b.lineas.length ? { t: 'Usar un vale', icono: 'ticket', fn: C.acciones['pdv-vale'] } : null,
        { t: 'Separaciones', icono: 'hand-coins', fn: function () { C.ir('separaciones'); } },
        { t: 'Promociones de hoy', icono: 'tag', fn: function () { C.ir('promociones'); } }].filter(Boolean) : []).concat([
        { t: 'Anotar un gasto de la caja', icono: 'arrow-up-right', fn: function () { C.anotarGasto(); } },
        { t: 'Cerrar la caja', icono: 'lock', fn: function () { C.cerrarCaja(cajaId(), { quien: b.vendedor }); } },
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
