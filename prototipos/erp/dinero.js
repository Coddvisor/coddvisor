/* Coddvisor ERP, maqueta: cobros y pagos, y su dinero.
   Tres pestañas: lo que le deben (por cliente y por antigüedad, con recordatorio
   por WhatsApp), lo que usted debe (por compra, con «Pagar») y su dinero (cuánto
   hay en cada lugar, lo de hoy, lo que viene en 7 días y el cierre de caja). */

(function () {
  'use strict';
  var C = window.C, D = window.MAQUETA, e = C.e;
  var vista = { lugar: 'todos' };
  var SEMANA = 7;

  // Qué se puede hacer, al cerrar la caja, con una venta armada que nadie cobró (RF-NEG-09).
  // Es una propuesta: el requerimiento solo pide que el cierre la muestre como no cobrada.
  // «quita»: sale de «En espera» y queda anotada en el cierre. «hecho»: cómo lo cuenta el cierre, una o varias.
  Object.assign(window.MAQUETA, {
    decisionesEspera: [
      { id: 'queda', t: 'Queda para mañana', hecho: ['quedó para mañana', 'quedaron para mañana'] },
      { id: 'descarta', t: 'Descartarla', quita: true, hecho: ['se descartó', 'se descartaron'] }
    ]
  });

  /* Propuesta: no está en las olas 0 a 4. Yape y Plin en el cierre de la caja, y la comisión
     de la tarjeta como gasto. Se tomaron de la referencia y se hicieron más simples. */
  Object.assign(window.MAQUETA, {
    // Lo que responde quien cierra sobre lo cobrado con cada billetera. «hecho»: cómo lo cuenta el cierre
    respuestasBilletera: [
      { id: 'si', t: 'Sí, lo veo', hecho: 'lo vio en su aplicativo', tono: 'ok', ic: 'circle-check' },
      { id: 'no', t: 'No cuadra', hecho: 'no cuadró con su aplicativo', tono: 'error', ic: 'alert' }
    ],
    // El tipo de gasto donde cae la comisión de la tarjeta: el mismo de las comisiones del banco (gastos.js).
    // «catComision» es su nombre si Gastos no está cargado
    tipoComision: 'comisiones-banco',
    catComision: 'Comisiones del banco y la tarjeta',
    // Desde qué día (0 es hoy) los cobros sin su porcentaje guardado llevan la comisión de su medio.
    // Lo de antes de esta propuesta no la trae; lo que se cobra desde ahora guarda su porcentaje
    comisionDesdeDia: 0
  });
  // Propuesta: reglas que se tomaron de la referencia
  (function (grupo, items) {
    var g = D.reglas.find(function (x) { return x.grupo === grupo; });
    if (!g) { g = { grupo: grupo, items: [] }; D.reglas.push(g); }
    items.forEach(function (it) { if (!g.items.some(function (y) { return y.id === it.id; })) g.items.push(it); });
  })('La caja', [{ id: 'caja-billeteras', t: 'Llevar el saldo de Yape y Plin en la caja', d: 'Al cerrar, quien cierra ve lo que se cobró por Yape y Plin en su turno y confirma que lo ve en su aplicativo. No cuenta billetes.', tipo: 'si-no', fabrica: true, propuesto: true }]);

  function suma(lista, fn) { return lista.reduce(function (a, x) { return a + fn(x); }, 0); }
  function redondo(n) { return Math.round(n * 100) / 100; }

  /* ---------- La comisión de la tarjeta como gasto (propuesta) ----------
     El banco se queda con un porcentaje de cada cobro con tarjeta: es el dato
     del medio, que se cambia en Ajustes. Cada cobro anota solo su comisión como
     un gasto, en el lugar donde entró el cobro: lo que queda en el banco es el
     neto. Nadie la escribe a mano, sale del cobro. El cobro guarda el porcentaje
     de ese momento (ventas.js), así un cambio después no toca lo ya cobrado.
     Si el cliente pagó un recargo por la tarjeta (el punto de venta se lo sumó en
     una línea aparte y lo dejó en el cobro, «cargo»), la comisión igual es un
     gasto: el banco cobra su porcentaje sobre todo lo que entró, recargo incluido,
     y el libro del dinero dice lo que de verdad llega al banco. El recargo es una
     línea más de la venta; cómo se trata lo confirma el contador. Lo dice el
     cobro, no la regla: una deuda o un adelanto no le suman nada al cliente.
     Una devolución no la devuelve: el banco no la reintegra. Un
     cobro corregido, que no fue con tarjeta, sí: sale otro movimiento que la
     devuelve, y el primero queda a la vista. */
  var fPct2 = new Intl.NumberFormat(D.idioma, { style: 'percent', maximumFractionDigits: 2 });
  function pct2(n) { return fPct2.format(n || 0); }
  C.reglaComisionCliente = function () { return !!(C.reglaDef('comision-tarjeta-cliente') && C.regla('comision-tarjeta-cliente')); };
  // ¿La pagó el cliente? Lo dice el cobro: el recargo del punto de venta, o el cobro que corrige uno así
  function pagaCliente(c) { return c.cargo > 0 || !!c.comisionCliente; }
  // { tasa, monto, cliente } o null. «monto» es negativo en el cobro que corrige uno con tarjeta
  C.comisionDeCobro = function (c) {
    if (!c || c.tipo === 'devolucion' || !c.monto) return null;
    var tasa = c.comision != null ? c.comision : c.fecha >= C.dia(D.comisionDesdeDia, '00:00') ? C.medio(c.medio).comision : null;
    if (!tasa) return null;
    return { tasa: tasa, monto: redondo(c.monto * tasa), cliente: pagaCliente(c) };
  };
  // El tipo de gasto de la comisión: el de Gastos (gastos.js carga después que este archivo), o su nombre
  function tipoComision() {
    var t = (D.tiposGasto || []).find(function (x) { return x.id === D.tipoComision; });
    return { id: D.tipoComision, nombre: t ? t.nombre : D.catComision };
  }
  // Las comisiones como gastos, para quien las sume (Gastos, los reportes). Cada una:
  // { id, tipo: 'gasto', fecha, lugar, monto (positivo), cat, tipoId, nota, quien, sede, venta, medio, tasa, recargo, auto: true, devuelta, anulado }
  // «recargo»: lo que pagó el cliente por la tarjeta en ese cobro (0 si no pagó nada); la comisión va igual.
  // «devuelta»: la que vuelve porque se corrigió el cobro. «anulado»: la del cobro corregido (su devuelta la compensa)
  C.comisionesTarjeta = function (desde, hasta) {
    var r = [], tc = tipoComision();
    C.E.ventas.forEach(function (v) {
      (v.cobros || []).forEach(function (c, i) {
        if (c.fecha < (desde || 0) || (hasta != null && c.fecha > hasta)) return;
        var k = C.comisionDeCobro(c);
        if (!k || Math.abs(k.monto) < 0.005) return;
        r.push({ id: 'com-' + v.id + '-' + i, tipo: 'gasto', fecha: c.fecha + 1, lugar: c.lugar || C.lugarDe(c.medio, v.sede), monto: Math.abs(k.monto),
          cat: tc.nombre, tipoId: tc.id, nota: 'Venta ' + v.id + (k.monto < 0 ? ': se corrigió el cobro' : ': ' + pct2(k.tasa) + ' de ' + C.soles(c.monto)),
          quien: c.quien || v.cobro || v.vendedor, sede: v.sede, venta: v.id, medio: c.medio, tasa: k.tasa, recargo: c.cargo > 0 ? c.cargo : 0,
          auto: true, devuelta: k.monto < 0, anulado: !!c.corregido });
      });
    });
    return r;
  };
  // En el libro del dinero: un gasto por cada comisión, y la que vuelve como un ajuste que lo revierte.
  // Como «Cobró B001-…», el número va en el texto; el detalle va en minúsculas en los asientos (reportes.js)
  var movs0 = C.movimientosDinero;
  C.movimientosDinero = function (desde) {
    var r = movs0(desde);
    C.comisionesTarjeta(desde).forEach(function (g) {
      var t = 'Comisión de ' + C.medio(g.medio).nombre.toLowerCase();
      r.push(g.devuelta
        ? { fecha: g.fecha, lugar: g.lugar, monto: g.monto, tipo: 'ajuste', texto: t + ' devuelta, ' + g.venta, sub: 'se corrigió el cobro', ruta: 'venta-' + g.venta, quien: g.quien, comision: true, mov: Object.assign({}, g, { gasto: g.id }) }
        : { fecha: g.fecha, lugar: g.lugar, monto: -g.monto, tipo: 'gasto', texto: t + ' de ' + g.venta, sub: pct2(g.tasa) + ' del cobro', ruta: 'venta-' + g.venta, quien: g.quien, comision: true, cat: g.cat, mov: g });
    });
    return r.sort(function (a, b) { return b.fecha - a.fecha; });
  };
  // Lo que pagó hoy de comisión en un lugar, para la tarjeta de ese lugar en «Cajas y su dinero»
  function comisionHoyHTML(lugar) {
    var l = C.comisionesTarjeta(C.HOY).filter(function (g) { return g.lugar === lugar; });
    if (!l.length) return '';
    var t = redondo(suma(l, function (g) { return g.devuelta ? -g.monto : g.monto; }));
    return '<span class="dv-comision chico">' + C.ic('credit-card', 'ic-16') + '<span>Hoy pagó <span class="num">' + C.soles(t) + '</span> de comisión. <span class="etiqueta">Propuesta</span></span></span>';
  }

  /* Tres pantallas, una por cada fila del menú: «Le deben», «Usted debe» y «Cajas y su dinero». Antes eran
     pestañas de una sola pantalla, «Cobros y pagos», y repetían el menú: dos caminos y tres nombres para el mismo
     lugar. Una pestaña nunca lleva a otra fila del menú, y el título dice el nombre de su fila (EX-22, 8-dic-2026,
     a pedido de la fundadora). Las rutas no cambian. [título, fila del menú que se marca] */
  var PANTALLAS_DINERO = { deben: ['Le deben', 'cobros'], debe: ['Usted debe', 'cobros-debe'], dinero: ['Cajas y su dinero', 'cobros-dinero'] };
  C.ruta('cobros', function () { pintar('deben'); });
  C.ruta(/^cobros-(deben|debe|dinero)$/, function (t) { pintar(t); });

  function pintar(tab) {
    // «Usted debe» es una sola: si el plan trae la completa (pagos-proveedores), se abre esa en su lugar
    if (tab === 'debe' && C.abre('pagos-proveedores')) { location.replace('#pagos-proveedores'); return; }
    // Mover dinero y anotar un gasto es de quien lleva una caja. Quien solo lee (el contador) no los tiene.
    // Exportar una lista que su rol no deja ver tampoco se ofrece.
    var veLista = tab === 'debe' ? C.vePagos() : !C.veSensible || C.veSensible('deuda');
    var acciones = tab === 'dinero'
      ? (C.yoPuedo('caja') ? '<button class="btn btn-2" data-accion="pasar-dinero">' + C.ic('arrow-down-up') + 'Pasar dinero</button><button class="btn btn-2" data-accion="anotar-gasto">' + C.ic('arrow-up-right') + 'Anotar un gasto</button>' : '')
      : (veLista ? '<button class="btn btn-2" data-accion="exportar-cobros">' + C.ic('download') + 'Exportar</button>' : '');
    var p = PANTALLAS_DINERO[tab];
    var html = '<div class="pagina">' + C.encabezado({ titulo: p[0], acciones: acciones }) +
      '<div class="bloque">' + (tab === 'deben' ? leDeben() : tab === 'debe' ? ustedDebe() : suDinero()) + '</div></div>';
    C.pantalla({ titulo: p[0], activo: p[1], html: html });
  }
  C.acciones['exportar-cobros'] = function () { C.aviso('Descargamos la lista en una hoja de cálculo.', { icono: 'download' }); };

  /* ---------- Le deben ---------- */
  function leDeben() {
    // RNF-PRI-05: esta lista dice cuánto debe cada cliente. La ve quien tiene el permiso y queda anotado quién la abrió
    if (C.veSensible && !C.veSensible('deuda')) {
      var sd = D.datosSensibles.find(function (t) { return t.id === 'deuda'; }), pd = sd && C.permisoDef(sd.permiso);
      return '<div class="tabla-caja">' + C.vacio({ icono: 'lock', titulo: 'Esta lista no está en su rol', texto: 'Cuánto debe cada cliente lo ve quien tiene el permiso «' + (pd ? pd.t : '') + '».' }) + '</div>';
    }
    if (C.anotarConsulta) C.anotarConsulta('deuda', null, 'Le deben');
    var quienVio = C.quienVioHTML ? C.quienVioHTML('deuda', 'todos', 'Quién vio estas deudas') : '';
    var ventas = C.E.ventas.filter(function (v) { return C.porCobrar(v) > 0; });
    var tramo = function (v) { var d = v.vence ? -C.diasHasta(v.vence) : -1; return d < 0 ? 'aldia' : d <= 7 ? 'poco' : 'mucho'; };
    var por = { aldia: 0, poco: 0, mucho: 0 };
    ventas.forEach(function (v) { por[tramo(v)] += C.porCobrar(v); });
    var clientes = {};
    ventas.forEach(function (v) { (clientes[v.cliente] = clientes[v.cliente] || []).push(v); });
    var filas = Object.keys(clientes).map(function (id) { return { id: id, cu: C.cuentaCliente(id) }; })
      .sort(function (a, b) { return (b.cu.vencido - a.cu.vencido) || (b.cu.debe - a.cu.debe); });
    var html = '<section class="cifras" aria-label="Lo que le deben, por antigüedad">' +
      '<div class="cifra"><span class="rotulo">En total</span><b>' + C.soles(por.aldia + por.poco + por.mucho) + '</b><span class="suave chico">' + C.cuenta(filas.length, 'cliente', 'clientes') + '</span>' + (quienVio ? '<span class="cifra__enlace">' + quienVio + '</span>' : '') + '</div>' +
      '<div class="cifra"><span class="rotulo">Todavía no vence</span><b>' + C.soles(por.aldia) + '</b></div>' +
      '<div class="cifra"><span class="rotulo">Venció hace 1 a 7 días</span><b>' + C.soles(por.poco) + '</b></div>' +
      '<div class="cifra"><span class="rotulo">Venció hace más de 7 días</span><b' + (por.mucho > 0 ? ' class="texto-error"' : '') + '>' + C.soles(por.mucho) + '</b></div></section>';
    if (!filas.length) return html + '<div class="tabla-caja">' + C.vacio({ icono: 'hand-coins', titulo: 'Nadie le debe', texto: 'Cuando venda al crédito, aquí verá a quién cobrar primero.' }) + '</div>';
    return html + '<div class="tabla-caja lista-simple">' + filas.map(function (f) {
      var c = C.cliente(f.id), rec = (C.E.recordatorios || {})[f.id], primera = f.cu.deben[0];
      return '<div class="fila-cobro"><a class="fila-cobro__quien" href="#cliente-' + e(f.id) + '"><b>' + e(c.nombre) + '</b>' +
          '<span class="suave chico">' + C.cuenta(f.cu.deben.length, 'venta', 'ventas') + ', la primera del ' + C.fecha(primera.fecha) + (rec ? '. Le recordó ' + C.diaHora(rec).toLowerCase() : '') + '</span></a>' +
        '<span class="fila-cobro__estado">' + C.estadoHTML(C.estadoDeuda(f.cu.debe, primera, 'Le debe')) + '</span>' +
        '<span class="fila-cobro__botones">' + (c.celular ? '<button class="btn btn-2" data-accion="recordar-cobro" data-id="' + e(f.id) + '">' + C.ic('whatsapp') + 'Recordar</button>' : '') +
          '<button class="btn btn-2" data-accion="registrar-cobro" data-id="' + e(primera.id) + '">' + C.ic('hand-coins') + 'Cobrar</button></span></div>';
    }).join('') + '</div>' +
    '<p class="campo__nota">Primero los que ya vencieron y, entre ellos, los que más le deben. «Cobrar» anota el pago de la venta más antigua.</p>';
  }

  /* ---------- Usted debe ---------- */
  function ustedDebe() {
    if (!C.vePagos()) {
      var pp = C.permisoDef(D.permisosPagos.ver);
      return '<div class="tabla-caja">' + C.vacio({ icono: 'lock', titulo: 'Esta lista no está en su rol', texto: 'Lo que el negocio debe a sus proveedores lo ve quien tiene el permiso «' + (pp ? pp.t : '') + '».' }) + '</div>';
    }
    var compras = C.E.compras.filter(function (c) { return C.porPagar(c) > 0; }).sort(function (a, b) { return a.vence - b.vence; });
    var vencido = suma(compras.filter(function (c) { return C.diasHasta(c.vence) < 0; }), C.porPagar);
    var semana = suma(compras.filter(function (c) { var d = C.diasHasta(c.vence); return d >= 0 && d < SEMANA; }), C.porPagar);
    var total = suma(compras, C.porPagar);
    // Esta es la «Usted debe» sencilla, con las compras. Cuando el plan trae la completa (pagos-proveedores, con la
    // aduana, los talleres y la consignación), esa toma su lugar: pintar() la abre y esta no se dibuja (EX-22)
    var html = '<section class="cifras" aria-label="Lo que usted debe">' +
      '<div class="cifra"><span class="rotulo">En total</span><b>' + C.soles(total) + '</b><span class="suave chico">' + C.cuenta(compras.length, 'compra', 'compras') + '</span></div>' +
      '<div class="cifra"><span class="rotulo">Ya venció</span><b' + (vencido > 0 ? ' class="texto-error"' : '') + '>' + C.soles(vencido) + '</b></div>' +
      '<div class="cifra"><span class="rotulo">Vence esta semana</span><b>' + C.soles(semana) + '</b></div>' +
      '<div class="cifra"><span class="rotulo">Vence después</span><b>' + C.soles(total - vencido - semana) + '</b></div></section>';
    if (!compras.length) return html + '<div class="tabla-caja">' + C.vacio({ icono: 'wallet', titulo: 'No debe nada', texto: 'Cuando compre al crédito, aquí verá qué pagar primero.' }) + '</div>';
    return html + '<div class="tabla-caja lista-simple">' + compras.map(function (c) {
      var p = C.proveedor(c.prov);
      return '<div class="fila-cobro"><a class="fila-cobro__quien" href="#compra-' + e(c.id) + '"><b>' + e(p.nombre) + '</b><span class="suave chico"><span class="mono">' + e(c.serie) + '</span>, compró el ' + C.fecha(c.fecha) + ' por ' + C.soles(C.totalCompra(c)) + '</span></a>' +
        '<span class="fila-cobro__estado">' + C.estadoHTML(C.estadoDeuda(C.porPagar(c), c, 'Falta pagar')) + '</span>' +
        '<span class="fila-cobro__botones"><button class="btn btn-2" data-accion="pagar-compra" data-id="' + e(c.id) + '">' + C.ic('wallet') + 'Pagar</button></span></div>';
    }).join('') + '</div>';
  }

  /* ---------- Su dinero ---------- */
  // Un movimiento lleva a su ficha solo si quien mira la abre (C.abre). Si el plan de hoy no trae esa pantalla,
  // como la de una feria o un pedido, el movimiento sigue en «Lo de hoy» como dato, sin enlace
  function rutaQueAbre(m) { return m.ruta && C.abre(m.ruta) ? m.ruta : ''; }
  function suDinero() {
    var E = C.E, total = C.cuantoTiene(), miCaja = C.sede(E.sesion.sede).caja;
    var entra = suma(E.ventas.filter(function (v) { var d = v.vence && C.diasHasta(v.vence); return C.porCobrar(v) > 0 && d >= 0 && d < SEMANA; }), C.porCobrar);
    var sale = suma(E.compras.filter(function (c) { var d = C.diasHasta(c.vence); return C.porPagar(c) > 0 && d >= 0 && d < SEMANA; }), C.porPagar);
    var vencidoSale = suma(E.compras.filter(function (c) { return C.porPagar(c) > 0 && C.diasHasta(c.vence) < 0; }), C.porPagar);
    // Propuesta (8-dic-2026): sin «Ver y cerrar todas las cajas», la caja abierta a nombre de otra persona no sale (C.veoCaja)
    var movs = C.movimientosDinero(C.HOY), lista = movs.filter(function (m) { return (vista.lugar === 'todos' || m.lugar === vista.lugar) && C.veoCaja(m.lugar); });
    // Quien cuenta su caja a ciegas no ve saldos ni movimientos: abre y cierra su caja, y nada más
    var llevaCaja = C.yoPuedo('caja');
    // «Lo que viene en 7 días» parte del total: también sale solo a quien ve todas las cajas
    var ve = C.veSaldos(), veSemana = ve && C.vePagos() && (!C.veSensible || C.veSensible('deuda')) && C.veTodasLasCajas(), pe = C.permisoDef('ver-esperado');
    // El total es todo el dinero del negocio: sale solo a quien ve todas las cajas (C.veTodasLasCajas)
    var html = (ve ? (C.veTodasLasCajas() ? '<div class="total-dinero"><span class="rotulo">Cuánto tiene ahora</span><b class="num">' + C.soles(total) + '</b><span class="suave chico">Sumando sus cajas, Yape y el banco. Se mueve con cada cobro, pago y gasto.</span></div>' : '')
      : '<p class="aviso info">' + C.ic('lock', 'ic-16') + '<span>' + (C.yoPuedo('caja') ? 'Usted abre y cierra su caja, y la cuenta sin ver lo esperado. ' : '') + 'Cuánto hay en cada lugar lo ve quien tiene el permiso «' + e(pe ? pe.t : '') + '».</span></p>') +
      '<div class="lugares">' + D.lugaresDinero.filter(function (l) { return C.veoCaja(l.id); }).map(function (l) {
        var caja = l.tipo === 'caja' ? E.dinero.cajas[l.id] || {} : null, extra = '';
        if (caja) {
          var ultimo = E.dinero.cierres.filter(function (x) { return x.caja === l.id; }).sort(function (a, b) { return b.fecha - a.fecha; })[0];
          // Abre y cierra quien tiene ese permiso. Cómo cuadró el último cierre no lo ve quien cuenta a ciegas
          extra = caja.abierta
            ? '<span class="suave chico">Abierta desde las ' + C.hora(caja.abierta) + ', a nombre de ' + e(C.persona(caja.quien).corto) + '</span>' +
              (llevaCaja && C.puedeCerrarCaja(l.id) ? '<button class="btn ' + (l.id === miCaja ? 'btn-principal' : 'btn-2') + '" data-accion="cerrar-caja" data-id="' + l.id + '">' + C.ic('calculator') + 'Cerrar la caja</button>' : '')
            : C.estadoHTML(ve ? estadoCierre(ultimo) : estadoCierre(null)) + (llevaCaja ? '<button class="btn btn-2" data-accion="abrir-caja" data-id="' + l.id + '">' + C.ic('banknote') + 'Abrir la caja</button>' : '');
        } else if (l.tipo === 'banco') {
          // Propuesta: lo que entró con tarjeta ya llega sin la comisión del banco. «Cuadrar con el banco» lleva a
          // «Bancos y conciliación» y sale solo si quien mira abre esa pantalla: si el plan no la trae, no se ofrece
          extra = '<span class="suave chico">' + e(l.detalle) + '</span>' + (ve ? comisionHoyHTML(l.id) + (C.abre('bancos') ? '<button class="enlace chico" data-accion="cuadrar-banco">Cuadrar con el banco</button>' : '') : '');
        } else extra = '<span class="suave chico">' + e(l.detalle || '') + '</span>' + (ve ? comisionHoyHTML(l.id) : '');
        return '<section class="tarjeta lugar"><div class="lugar__cab"><span class="tarea__ico">' + C.ic(l.icono) + '</span><span class="lugar__nombre">' + e(l.nombre) + '</span></div>' +
          (ve ? '<b class="lugar__saldo num">' + C.soles(C.saldoLugar(l.id)) + '</b>' : '') + extra + '</section>';
      }).join('') + '</div>' +
      (C.yoPuedo('ver-esperado') ? '<section class="bloque" aria-labelledby="t-dia-sedes"><div class="bloque__enc"><h2 id="t-dia-sedes">El día de cada sede</h2><span class="suave chico">Todas sus cajas, lo esperado y lo contado</span></div><div class="tabla-caja lista-simple">' + sedesQueVeo().map(function (s) {
        var d = diaDe(s.id, 0);
        return '<a class="fila-ajuste fila-enlace-bloque" href="#dia-0-' + e(s.id) + '"><span class="fila-ajuste__texto"><b>Sede ' + e(s.nombre) + '</b><span class="suave chico">' + C.cuenta(d.cajas.length, 'caja', 'cajas') + ': ' + ((d.abiertas ? [C.cuenta(d.abiertas, 'abierta', 'abiertas')] : []).concat(d.cerradas ? [C.cuenta(d.cerradas, 'cerrada', 'cerradas')] : []).join(' y ') || 'ninguna abierta') + ' hoy</span></span>' +
          '<span class="fila-ajuste__fin">' + C.estadoHTML(d.estado) + C.ic('chevron-right', 'ic-16') + '</span></a>';
      }).join('') + '</div></section>' : '') +
      (!veSemana ? '' : '<section class="tarjeta bloque"><h2>Lo que viene en 7 días</h2><dl class="resumen-filas">' +
        '<dt>Tiene ahora</dt><dd class="num">' + C.soles(total) + '</dd>' +
        '<dt>Le van a pagar, de ventas al crédito que vencen</dt><dd class="num texto-ok">+' + C.soles(entra) + '</dd>' +
        '<dt>Tiene que pagar a proveedores</dt><dd class="num">−' + C.soles(sale) + '</dd>' +
        (vencidoSale > 0 ? '<dt>Ya venció y falta pagar</dt><dd class="num texto-error">−' + C.soles(vencidoSale) + '</dd>' : '') +
        '<dt class="grande">Le quedaría</dt><dd class="grande num">' + C.soles(total + entra - sale - vencidoSale) + '</dd></dl>' +
        '<p class="campo__nota">No cuenta lo que venda en estos días ni sus gastos. Es lo que ya está anotado.</p></section>') +
      (!ve ? '' : '<section class="bloque"><div class="bloque__enc"><h2>Lo de hoy</h2></div>' +
        '<div class="chips chips-desliza" role="group" aria-label="Lugar">' + [['todos', 'Todos']].concat(D.lugaresDinero.filter(function (l) { return C.veoCaja(l.id); }).map(function (l) { return [l.id, l.nombre]; })).map(function (x) {
          return '<button class="chip" aria-pressed="' + (vista.lugar === x[0]) + '" data-accion="filtro-lugar" data-valor="' + x[0] + '">' + e(x[1]) + '</button>';
        }).join('') + '</div>' +
        (lista.length ? '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Hora</th><th>Qué pasó</th><th class="col-ancha">Dónde</th><th class="der">Monto</th></tr></thead><tbody>' +
          lista.slice(0, 40).map(function (m) {
            var ruta = rutaQueAbre(m);
            return '<tr><td class="num">' + C.hora(m.fecha) + '</td><td><div class="doble">' + (ruta ? '<a class="fila-enlace" href="#' + e(ruta) + '">' + e(m.texto) + '</a>' : '<span class="peso" style="color:var(--tinta)">' + e(m.texto) + '</span>') + '<span>' + e(m.sub || '') + '</span></div></td>' +
              '<td class="col-ancha">' + e(C.lugar(m.lugar).nombre) + '</td><td class="der num peso ' + (m.monto < 0 ? '' : 'texto-ok') + '">' + (m.monto < 0 ? '−' : '+') + C.soles(Math.abs(m.monto)) + '</td></tr>';
          }).join('') + '</tbody></table></div>' +
          '<div class="filas">' + lista.slice(0, 40).map(function (m) {
            var ruta = rutaQueAbre(m);
            return '<' + (ruta ? 'a href="#' + e(ruta) + '"' : 'div') + ' class="fila-movil"><b class="fila-movil__titulo">' + e(m.texto) + '</b><b class="fila-movil__monto num ' + (m.monto < 0 ? '' : 'texto-ok') + '">' + (m.monto < 0 ? '−' : '+') + C.soles(Math.abs(m.monto)) + '</b>' +
              '<span class="fila-movil__meta suave chico">' + C.hora(m.fecha) + ', ' + e(C.lugar(m.lugar).nombre) + (m.sub ? ', ' + e(m.sub) : '') + '</span></' + (ruta ? 'a' : 'div') + '>';
          }).join('') + '</div>' + (lista.length > 40 ? '<div class="paginas"><span>Los últimos 40 de ' + lista.length + '</span></div>' : '') + '</div>'
          : '<div class="tabla-caja">' + C.vacio({ icono: 'wallet', titulo: 'Hoy no se movió nada aquí', texto: 'Los cobros, pagos y gastos de hoy aparecen en esta lista.' }) + '</div>') +
      '</section>' +
      '<section class="bloque"><h2>Cierres de caja</h2><div class="tabla-caja lista-simple">' + E.dinero.cierres.slice().sort(function (a, b) { return b.fecha - a.fecha; }).slice(0, 6).map(function (x) {
        return '<div class="fila-ajuste"><span><b>' + e(C.lugar(x.caja).nombre) + '</b><span class="suave chico">' + C.diaHora(x.fecha) + ', cerró ' + e(C.persona(x.quien).corto) + '. Contó ' + C.soles(x.contado) + (x.aCiegas ? ' sin ver lo esperado' : '') + (x.nota ? '. ' + e(x.nota) : '') + (x.notas ? '. Quedó ' + C.cuenta(x.notas, 'nota sin completar', 'notas sin completar') : '') +
          // Lo que se armó y nadie cobró (RF-NEG-09) y lo que quedó por enviar a SUNAT al cerrar (ola 2)
          (x.sinCobrar && x.sinCobrar.length ? '. ' + decididoTxt(x.sinCobrar) : '') + (sunatCierreTxt(x.sunat) ? '. ' + sunatCierreTxt(x.sunat) : '') +
          // Propuesta: qué respondió sobre Yape y Plin. Un cierre de antes de esto no lo trae
          (billeterasTxt(x.billeteras) ? '. ' + e(billeterasTxt(x.billeteras)) : '') +
          // Propuesta: las ventas a medias que se descartaron en el turno
          (descartadasTxt(x.descartadas) ? '. ' + e(descartadasTxt(x.descartadas)) : '') + '</span></span>' + C.estadoHTML(estadoCierre(x)) + '</div>';
      }).join('') + '</div></section>');
    return html;
  }
  function estadoCierre(x) {
    if (!x) return { t: 'Cerrada', tono: 'neutro', ic: 'lock' };
    var d = redondo(x.contado - x.esperado);
    if (Math.abs(d) < 0.005) return { t: 'Cuadró al céntimo', tono: 'ok', ic: 'circle-check' };
    return d < 0 ? { t: 'Faltaron ' + C.soles(-d), tono: 'error', ic: 'alert' } : { t: 'Sobraron ' + C.soles(d), tono: 'aviso', ic: 'alert' };
  }

  /* ---------- El día de una sede con todas sus cajas (RF-CAJ-05) ----------
     Lo esperado, lo contado y la diferencia de cada caja, y el total de la
     sede. Si una caja sigue abierta, el día está incompleto. Lo revisa quien
     ve lo esperado, en las sedes donde trabaja. */
  function sedesQueVeo() {
    var m = C.miembro(C.E.sesion.persona);
    return D.sedes.filter(function (s) { return !m || m.sedes === 'todas' || m.sedes.indexOf(s.id) >= 0; });
  }
  function diaDe(sede, n) {
    var E = C.E, filas = C.cajasDe(sede).map(function (c) {
      var ab = n === 0 ? (E.dinero.cajas[c.id] || {}) : {};
      var cierre = E.dinero.cierres.filter(function (x) { return x.caja === c.id && C.diasHasta(x.fecha) === -n; }).sort(function (a, b) { return b.fecha - a.fecha; })[0];
      var notas = n === 0 ? C.notasDeCaja(c.id).length : (cierre && cierre.notas) || 0;
      // RF-NEG-09: lo armado que nadie cobró y cuánto cobró cada persona. Con la caja abierta, lo de ahora;
      // cerrada, lo que guardó su cierre (un cierre de antes de esto no lo trae)
      if (ab.abierta) return { caja: c, abierta: ab, esperado: C.saldoLugar(c.id), notas: notas, sinCobrar: sinCobrarDe(c.id), cobraron: cobraronEn(c.id, C.HOY) };
      if (cierre) return { caja: c, cierre: cierre, esperado: cierre.esperado, contado: cierre.contado, dif: redondo(cierre.contado - cierre.esperado), notas: notas, sinCobrar: cierre.sinCobrar || [], cobraron: cierre.cobraron || null };
      return { caja: c, nada: true, notas: notas, sinCobrar: [], cobraron: null };
    });
    var abiertas = filas.filter(function (f) { return f.abierta; }), cerradas = filas.filter(function (f) { return f.cierre; });
    var estado = abiertas.length ? { t: 'Incompleto: falta cerrar ' + (abiertas.length === 1 ? 'la ' + abiertas[0].caja.nombre.charAt(0).toLowerCase() + abiertas[0].caja.nombre.slice(1) : C.cuenta(abiertas.length, 'caja', 'cajas')), tono: 'aviso', ic: 'clock' }
      : !cerradas.length ? { t: 'No se abrió ninguna caja', tono: 'neutro', ic: 'lock' }
      : { t: cerradas.length === 1 ? 'Completo: se cerró su caja' : 'Completo: se cerraron las ' + cerradas.length + ' cajas', tono: 'ok', ic: 'circle-check' };
    return {
      cajas: filas, abiertas: abiertas.length, cerradas: cerradas.length, estado: estado, completo: !abiertas.length && !!cerradas.length,
      esperado: redondo(suma(cerradas, function (f) { return f.esperado; })), contado: redondo(suma(cerradas, function (f) { return f.contado; }))
    };
  }
  // El reporte del día usa lo mismo: qué sedes ve cada uno y cómo quedó la caja de cada sede
  C.sedesQueVeo = sedesQueVeo; C.diaDeSede = diaDe;
  function nombreDia(n) { return n === 0 ? 'Hoy' : n === 1 ? 'Ayer' : 'Antes de ayer'; }
  function claveDia(sede, n) { return sede + '|' + C.fecha(C.dia(-n)); }
  // «#dia-1-gam»: ayer en Gamarra. El enrutador pasa un solo grupo: se separa aquí
  C.ruta(/^dia-(\d-.+)$/, function (arg) {
    var E = C.E, n = Math.min(2, +arg.split('-')[0]), s = C.sede(arg.slice(arg.indexOf('-') + 1)), veo = sedesQueVeo();
    if (!C.yoPuedo('ver-esperado') || !veo.some(function (x) { return x.id === s.id; })) {
      C.pantalla({ titulo: 'El día', activo: 'cobros', html: '<div class="pagina">' + C.vacio({ icono: 'lock', titulo: 'El día lo revisa el encargado', texto: 'Para ver lo esperado de cada caja necesita ese permiso. Pídaselo al dueño del negocio.',
        boton: '<a class="btn btn-2" href="#cobros-dinero">' + C.ic('arrow-left') + 'Volver a su dinero</a>' }) + '</div>' });
      return;
    }
    var d = diaDe(s.id, n), dif = redondo(d.contado - d.esperado), rev = (E.diasRevisados || {})[claveDia(s.id, n)];
    var difTxt = function (x) { return Math.abs(x) < 0.005 ? 'Cuadró' : (x < 0 ? 'Faltaron ' : 'Sobraron ') + C.soles(Math.abs(x)); };
    var difCls = function (x) { return Math.abs(x) < 0.005 ? 'texto-ok' : x < 0 ? 'texto-error' : ''; };
    var quienTxt = function (f) {
      return f.abierta ? 'Abierta desde las ' + C.hora(f.abierta.abierta) + ', a nombre de ' + C.persona(f.abierta.quien).corto
        : f.cierre ? 'Cerró ' + C.persona(f.cierre.quien).corto + ' a las ' + C.hora(f.cierre.fecha) + (f.cierre.aCiegas ? ', sin ver lo esperado' : '') : 'No se abrió este día';
    };
    var notaTxt = function (f) {
      var p = f.notas ? [(n === 0 ? 'Tiene ' : 'Quedó ') + C.cuenta(f.notas, 'nota sin completar', 'notas sin completar')] : [];
      // Lo armado que nadie cobró: con la caja abierta, que está ahí; cerrada, qué se decidió (RF-NEG-09)
      if (f.sinCobrar.length) p.push(f.abierta ? (f.sinCobrar.length === 1 ? 'Hay 1 venta armada sin cobrar' : 'Hay ' + f.sinCobrar.length + ' ventas armadas sin cobrar') : decididoTxt(f.sinCobrar));
      // Propuesta: lo que respondió quien cerró sobre Yape y Plin
      if (f.cierre && billeterasTxt(f.cierre.billeteras)) p.push(billeterasTxt(f.cierre.billeteras));
      // Propuesta: las ventas a medias que se descartaron. Abierta, las de ahora; cerrada, las que guardó su cierre
      var desc = f.abierta ? descartadasDe(f.caja.id) : f.cierre ? f.cierre.descartadas : null;
      if (descartadasTxt(desc)) p.push(descartadasTxt(desc));
      // Propuesta (8-dic-2026): lo que entró y salió por «Su caja». Abierta, lo de hoy; cerrada, lo que guardó su cierre
      var es = C.textoEntradasSalidas(f.abierta ? C.entradasYSalidas(f.caja.id, C.HOY) : f.cierre);
      if (es) p.push(es);
      return p.join('. ');
    };
    var conReparto = d.cajas.filter(function (f) { return f.cobraron; });
    var html = '<div class="pagina">' +
      C.encabezado({ volver: ['cobros-dinero', 'Cajas y su dinero'], titulo: 'El día en ' + s.nombre, bajada: e(C.fechaLarga(C.dia(-n))) + '. ' + C.cuenta(d.cajas.length, 'caja', 'cajas') + ' en esta sede.' }) +
      '<div class="chips" role="group" aria-label="Qué día">' + [0, 1, 2].map(function (k) {
        return '<a class="chip" href="#dia-' + k + '-' + e(s.id) + '" aria-pressed="' + (k === n) + '"' + (k === n ? ' aria-current="page"' : '') + '>' + nombreDia(k) + '</a>';
      }).join('') + (veo.length > 1 ? '<span class="chips__sep" aria-hidden="true"></span>' + veo.map(function (x) {
        return '<a class="chip" href="#dia-' + n + '-' + e(x.id) + '" aria-pressed="' + (x.id === s.id) + '">' + e(x.nombre) + '</a>';
      }).join('') : '') + '</div>' +
      '<p>' + C.estadoHTML(d.estado) + '</p>' +
      '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Caja</th><th class="der">Debería haber</th><th class="der">Contó</th><th class="der">Diferencia</th></tr></thead><tbody>' +
        d.cajas.map(function (f) {
          return '<tr><td><div class="doble"><span class="peso" style="color:var(--tinta)">' + e(f.caja.nombre) + '</span><span>' + e(quienTxt(f)) + (notaTxt(f) ? '. ' + e(notaTxt(f)) : '') + '</span></div></td>' +
            '<td class="der num">' + (f.nada ? '—' : C.soles(f.esperado) + (f.abierta ? '<br><span class="suave chico">hasta ahora</span>' : '')) + '</td>' +
            '<td class="der num">' + (f.cierre ? C.soles(f.contado) : f.abierta ? '<span class="suave">Sin contar</span>' : '—') + '</td>' +
            '<td class="der num peso ' + (f.cierre ? difCls(f.dif) : '') + '">' + (f.cierre ? difTxt(f.dif) : '—') + '</td></tr>';
        }).join('') + '</tbody>' +
        (d.cerradas ? '<tfoot><tr><td>' + (d.abiertas ? 'Total de lo cerrado' : 'Total de la sede') + '</td><td class="der num">' + C.soles(d.esperado) + '</td><td class="der num">' + C.soles(d.contado) + '</td><td class="der num ' + difCls(dif) + '">' + difTxt(dif) + '</td></tr></tfoot>' : '') +
      '</table></div>' +
      '<div class="filas">' + d.cajas.map(function (f) {
        return '<div class="fila-movil"><b class="fila-movil__titulo">' + e(f.caja.nombre) + '</b><b class="fila-movil__monto num ' + (f.cierre ? difCls(f.dif) : '') + '">' + (f.cierre ? difTxt(f.dif) : f.abierta ? 'Abierta' : '—') + '</b>' +
          (f.nada ? '' : '<span class="fila-movil__estado chico">Debería haber <span class="num">' + C.soles(f.esperado) + '</span>' + (f.abierta ? ' hasta ahora' : ', contó <span class="num">' + C.soles(f.contado) + '</span>') + '</span>') +
          '<span class="fila-movil__meta suave chico">' + e(quienTxt(f)) + (notaTxt(f) ? '. ' + e(notaTxt(f)) : '') + '</span></div>';
      }).join('') +
      (d.cerradas ? '<div class="fila-movil"><b class="fila-movil__titulo">' + (d.abiertas ? 'Total de lo cerrado' : 'Total de la sede') + '</b><b class="fila-movil__monto num ' + difCls(dif) + '">' + difTxt(dif) + '</b>' +
        '<span class="fila-movil__estado chico">Debería haber <span class="num">' + C.soles(d.esperado) + '</span>, contaron <span class="num">' + C.soles(d.contado) + '</span></span></div>' : '') + '</div></div>' +
      (d.abiertas ? '<p class="campo__nota">El total cuenta solo las cajas cerradas. Cuando se cierre la que falta, el día queda completo.</p>' : '') +
      // RF-NEG-09: cuánto cobró cada persona en cada caja. Quien cerró a ciegas no lo vio; aquí lo revisa quien ve lo esperado
      (conReparto.length ? '<section class="bloque" aria-labelledby="t-reparto"><div class="bloque__enc"><h2 id="t-reparto">Cuánto cobró cada persona</h2><span class="suave chico">El monto es lo que cobró en efectivo</span></div>' +
        '<div class="tabla-caja lista-simple">' + conReparto.map(function (f) {
          return '<div class="fila-ajuste b1-caja"><span class="fila-ajuste__texto"><b>' + e(f.caja.nombre) + '</b><span class="suave chico">' + (f.abierta ? 'Hasta ahora: sigue abierta' : 'Al cerrar, a las ' + C.hora(f.cierre.fecha)) + '</span></span>' + repartoHTML(f.cobraron, !f.abierta) + '</div>';
        }).join('') + '</div></section>' : '') +
      '<section class="tarjeta-plana bloque revision-dia" aria-labelledby="t-revisado"><h2 id="t-revisado">Revisión del día</h2>' +
        (rev ? '<p>' + C.estadoHTML({ t: 'Revisado por ' + C.persona(rev.quien).nombre + ', ' + C.diaHora(rev.fecha).toLowerCase(), tono: 'ok', ic: 'circle-check' }) + '</p>' + (rev.nota ? '<p class="medio chico">' + e(rev.nota) + '</p>' : '')
          : d.completo ? (C.yoPuedo('autorizar') ? '<p class="medio chico">Revise las diferencias y las notas. Al darlo por revisado queda con su nombre y la hora.</p><div class="botones"><button class="btn btn-principal" data-accion="dia-revisado" data-sede="' + e(s.id) + '" data-n="' + n + '">' + C.ic('check') + 'Dar el día por revisado</button></div>'
              : '<p class="medio chico">Lo da por revisado el encargado o el dueño.</p>')
          : '<p class="medio chico">' + (d.abiertas ? 'Cuando se cierren todas las cajas, el encargado lo da por revisado.' : 'No hay nada que revisar este día.') + '</p>') +
      '</section></div>';
    C.pantalla({ titulo: 'El día en ' + s.nombre, activo: 'cobros', html: html });
  });
  C.acciones['dia-revisado'] = function (el) {
    var E = C.E, sede = el.dataset.sede, n = +el.dataset.n, d = diaDe(sede, n), dif = redondo(d.contado - d.esperado), k = claveDia(sede, n);
    var hecho = function (nota) {
      (E.diasRevisados = E.diasRevisados || {})[k] = { quien: E.sesion.persona, fecha: C.ahora(), nota: nota || '' };
      C.guardar(); C.cerrarTodo(); C.resolver();
      C.aviso('Dio el día por revisado.', { icono: 'circle-check', boton: 'Deshacer', fn: function () { delete E.diasRevisados[k]; C.guardar(); C.resolver(); } });
    };
    if (Math.abs(dif) < 0.005) { hecho(''); return; }
    C.panel({
      titulo: 'Dar el día por revisado',
      html: '<p class="medio">En ' + e(C.sede(sede).nombre) + ' ' + (dif < 0 ? 'faltaron ' : 'sobraron ') + C.soles(Math.abs(dif)) + ' entre todas las cajas. Cada diferencia ya quedó anotada en su cierre.</p>' +
        '<div class="campo"><label for="rev-nota">Lo que revisó (si quiere)</label><input class="control" id="rev-nota" data-foco placeholder="Por ejemplo: eran monedas de vuelto"></div>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="ok-rev">' + C.ic('check') + 'Dar por revisado</button>',
      alMontar: function (p) { p.querySelector('#ok-rev').addEventListener('click', function () { hecho(p.querySelector('#rev-nota').value.trim()); }); }
    });
  };

  /* ---------- El cierre con equipo de piso (RF-NEG-09) ----------
     Lo que el equipo armó y nadie cobró sigue en «En espera» del punto de
     venta: no movió stock ni caja, y el cierre lo muestra como no cobrado.
     Antes de cerrar se decide qué pasa con cada venta. Y el cierre dice cuánto
     cobró cada persona en la caja, solo a quien ve lo esperado. */
  // El punto de venta trabaja en la caja de la sede: lo que dejó en espera es de esa caja
  function sinCobrarDe(caja) {
    var P = C.E.pdv, deLaSede = C.sede(C.E.sesion.sede).caja;
    return ((P && P.espera) || []).filter(function (x) { return x.venta && (x.caja || deLaSede) === caja; }).map(function (x) {
      var ls = x.venta.lineas || [];
      return { id: x.id, nombre: x.nombre, piso: !!x.piso, hora: x.hora, quien: x.venta.vendedor, cliente: x.venta.cliente,
        unidades: suma(ls, function (l) { return l.cant; }),
        total: redondo(suma(ls, function (l) { return l.cant * l.precio - (l.desc || 0) - (l.descPromo || 0); })) };
    });
  }
  // «1 venta sin cobrar quedó para mañana y 1 se descartó»
  function decididoTxt(lista) {
    return D.decisionesEspera.map(function (d) { return { d: d, n: lista.filter(function (x) { return x.decision === d.id; }).length }; })
      .filter(function (x) { return x.n; })
      .map(function (x, i) { return (i ? C.numero(x.n) : C.cuenta(x.n, 'venta sin cobrar', 'ventas sin cobrar')) + ' ' + x.d.hecho[x.n === 1 ? 0 : 1]; }).join(' y ');
  }
  function sinCobrarHTML(lista) {
    if (!lista.length) return '';
    var una = lista.length === 1;
    return '<section class="b1-bloque" aria-labelledby="k-sincobrar">' +
      '<div class="aviso">' + C.ic('clock', 'ic-16') + '<span><b id="k-sincobrar">' + (una ? 'Queda 1 venta armada sin cobrar' : 'Quedan ' + lista.length + ' ventas armadas sin cobrar') + '.</b> ' +
        (una ? 'No movió' : 'No movieron') + ' el stock ni la caja. Diga qué hace con ' + (una ? 'ella' : 'cada una') + ' antes de cerrar. <span class="etiqueta">Propuesta</span></span></div>' +
      '<div class="tabla-caja lista-simple">' + lista.map(function (x, i) {
        return '<div class="fila-ajuste b1-espera" data-espera="' + e(x.id) + '"><span class="fila-ajuste__texto"><b>' + e(x.nombre) + '</b>' +
          '<span class="suave chico">' + C.cuenta(x.unidades, 'producto', 'productos') + ', ' + C.soles(x.total) + '. Atendió ' + e(C.persona(x.quien).corto) + '.</span></span>' +
          // El cursor del panel empieza en la primera decisión, que es lo primero que se hace
          '<div class="segmento" role="radiogroup" aria-label="Qué hace con ' + e(x.nombre) + '">' + D.decisionesEspera.map(function (d, j) {
            return '<button type="button" role="radio" aria-checked="false" data-decide="' + e(d.id) + '"' + (!i && !j ? ' data-foco' : '') + '>' + e(d.t) + '</button>';
          }).join('') + '</div></div>';
      }).join('') + '</div>' +
      '<div id="k-espera-error" aria-live="polite"></div>' +
      '<button type="button" class="enlace chico" id="k-ir-pdv">' + C.ic('store', 'ic-16') + (una ? 'Ir al punto de venta a cobrarla' : 'Ir al punto de venta a cobrarlas') + '</button>' +
    '</section>';
  }
  // Cuánto cobró cada persona en una caja desde un momento. El efectivo es el que entró a esa
  // caja, el mismo que suma «Cobros en efectivo»; lo demás, lo que se cobró en ella por otros medios.
  function cobraronEn(caja, desde) {
    var por = {};
    C.E.ventas.forEach(function (v) {
      var aqui = (v.caja || C.sede(v.sede).caja) === caja;
      (v.cobros || []).forEach(function (c) {
        if (c.fecha < desde || c.tipo === 'devolucion') return;
        var donde = c.lugar || C.lugarDe(c.medio, v.sede), l = D.lugaresDinero.find(function (x) { return x.id === donde; });
        if (!l || (l.tipo === 'caja' ? l.id !== caja : !aqui)) return;
        var q = c.quien || v.cobro || v.vendedor, x = por[q] || (por[q] = { quien: q, cobros: 0, efectivo: 0, otros: 0 });
        if (c.monto > 0 && c.tipo !== 'reemplazo') x.cobros++;
        if (l.tipo === 'caja') x.efectivo += c.monto; else x.otros += c.monto;
      });
    });
    return Object.keys(por).map(function (q) { var x = por[q]; x.efectivo = redondo(x.efectivo); x.otros = redondo(x.otros); return x; })
      .filter(function (x) { return x.cobros || x.efectivo || x.otros; })
      .sort(function (a, b) { return (b.efectivo + b.otros) - (a.efectivo + a.otros); });
  }
  function repartoHTML(lista, cerrada) {
    if (!lista.length) return '<p class="suave chico">' + (cerrada ? 'Nadie cobró en esta caja.' : 'Nadie cobró todavía en esta caja.') + '</p>';
    return '<dl class="resumen-filas b1-reparto">' + lista.map(function (x) {
      return '<dt>' + e(C.persona(x.quien).corto) + '<span>' + C.cuenta(x.cobros, 'cobro', 'cobros') + (x.otros ? '. Por otros medios, ' + C.soles(x.otros) : '') + '</span></dt>' +
        '<dd class="num">' + C.soles(x.efectivo) + '</dd>';
    }).join('') + '</dl>';
  }

  /* ---------- Cada día cierra en cero (ola 2, propuesta) ----------
     Si al cerrar la caja queda algo por enviar a SUNAT o rechazado, el cierre
     lo dice con cuántos son y lleva a Comprobantes. No bloquea: avisa. Lo
     cuenta C.resumenSunat (emitir.js); si no está, no se muestra nada. Hoy
     cuenta lo de todo el negocio; si un día responde por caja, el aviso lo dice. */
  function sunatAlCierre(caja) {
    // Tampoco se avisa si el plan no trae Comprobantes: el enlace no llevaría a ningún lado (igual que Inicio)
    if (typeof C.resumenSunat !== 'function' || (C.rutaSinPlan && C.rutaSinPlan('comprobantes'))) return null;
    // «Por enviar» es lo hecho sin internet y lo que espera en cola al servicio de emisión, como lo cuenta Comprobantes
    var r = C.resumenSunat({ caja: caja }) || {}, p = (r.pendientes || 0) + (r.enCola || 0), x = r.rechazados || 0;
    return p || x ? { pendientes: p, rechazados: x, deCaja: r.caja === caja } : null;
  }
  function sunatHTML(s) {
    if (!s) return '';
    var p = s.pendientes, x = s.rechazados;
    var que = p ? (p === 1 ? 'queda ' : 'quedan ') + C.cuenta(p, 'comprobante por enviar', 'comprobantes por enviar') + ' a SUNAT' + (x ? ' y ' + C.cuenta(x, 'rechazado', 'rechazados') : '')
      : 'hay ' + C.cuenta(x, 'comprobante rechazado', 'comprobantes rechazados') + ' por SUNAT';
    // Qué hacer con cada uno lo dice Comprobantes: aquí solo se avisa, en pocas palabras
    return '<div class="aviso b1-sunat">' + C.ic('file-text', 'ic-16') + '<span><b>' + (s.deCaja ? 'En esta caja ' : 'En su negocio ') + que + '.</b> ' +
      'Puede cerrar igual. <a href="#comprobantes">Ver comprobantes</a> <span class="etiqueta">Propuesta</span></span></div>';
  }
  // Cómo lo cuenta el cierre ya hecho: «Cerró con 3 comprobantes por enviar y 1 rechazado»
  function sunatCierreTxt(s) {
    if (!s || !(s.pendientes || s.rechazados)) return '';
    return 'Cerró con ' + (s.pendientes ? C.cuenta(s.pendientes, 'comprobante por enviar', 'comprobantes por enviar') + (s.rechazados ? ' y ' + C.cuenta(s.rechazados, 'rechazado', 'rechazados') : '')
      : C.cuenta(s.rechazados, 'comprobante rechazado', 'comprobantes rechazados'));
  }

  /* ---------- Yape y Plin de esta caja (propuesta) ----------
     Con la regla «Llevar el saldo de Yape y Plin en la caja», el cierre muestra lo
     que se cobró con cada billetera en el turno de esta caja, y quien cierra
     confirma que lo ve en su aplicativo. No cuenta billetes ni frena el cierre:
     lo que no responde queda «sin revisar». Uno por uno se compara en «Compare
     con su aplicativo» (reportes.js); esa pantalla no expone una función, así
     que aquí se suma lo mismo y se enlaza a ella. */
  function listaY(n) { return n.length > 1 ? n.slice(0, -1).join(', ') + ' y ' + n[n.length - 1] : (n[0] || ''); }
  function mediosBilletera() {
    return (C.mediosTodos ? C.mediosTodos() : D.medios).filter(function (m) { return C.lugar(m.lugar).tipo === 'billetera'; });
  }
  // El turno empieza al cerrar esta caja por última vez hoy; si hoy no se cerró, al empezar el día
  function inicioTurno(caja) {
    var ult = C.E.dinero.cierres.filter(function (x) { return x.caja === caja && x.fecha >= C.HOY; }).sort(function (a, b) { return b.fecha - a.fecha; })[0];
    return ult ? ult.fecha + 1 : C.HOY;
  }
  // «Su caja» del punto de venta (pdv.js) lista lo que entró y salió desde aquí
  C.inicioTurno = inicioTurno;
  // Lo cobrado con cada billetera en las ventas de esta caja, desde un momento. Un cobro corregido no
  // cuenta: no fue de ese medio. Lo devuelto por la billetera se dice aparte. Un medio apagado sale si cobró
  function billeterasDe(caja, desde) {
    var por = {};
    mediosBilletera().forEach(function (m) { por[m.id] = { medio: m.id, monto: 0, cobros: 0, porConfirmar: 0, devuelto: 0, activo: m.estado !== 'inactivo' }; });
    C.E.ventas.forEach(function (v) {
      if ((v.caja || C.sede(v.sede).caja) !== caja) return;
      (v.cobros || []).forEach(function (c) {
        var x = por[c.medio];
        if (!x || c.fecha < desde || c.corregido) return;
        if (c.tipo === 'devolucion') { x.devuelto -= c.monto; return; }
        if (c.monto <= 0) return;
        x.monto += c.monto; x.cobros++;
        if (c.porConfirmar) x.porConfirmar++;
      });
    });
    return Object.keys(por).map(function (k) { var x = por[k]; x.monto = redondo(x.monto); x.devuelto = redondo(x.devuelto); return x; })
      .filter(function (x) { return x.activo || x.cobros || x.devuelto; });
  }
  function billeterasHTML(lista) {
    var nombres = lista.map(function (x) { return C.medio(x.medio).nombre; }), con = lista.filter(function (x) { return x.cobros || x.devuelto; });
    var cab = '<section class="b1-bloque dv-billeteras" aria-labelledby="k-bil"><div class="campo__fila"><span class="campo__rotulo" id="k-bil">' + e(listaY(nombres)) + ' de esta caja</span><span class="etiqueta">Propuesta</span></div>';
    if (!con.length) return cab + '<p class="medio chico">En este turno no se cobró nada con ' + e(listaY(nombres).replace(/ y ([^ ]+)$/, ' ni $1')) + '.</p></section>';
    return cab + '<p class="medio chico">Mire su aplicativo y confirme que ve lo mismo. No tiene que contar nada.</p>' +
      '<div class="lista-simple">' + con.map(function (x) {
        var m = C.medio(x.medio), id = 'k-bil-' + x.medio;
        return '<div class="fila-ajuste dv-bil" data-bil="' + e(x.medio) + '"><span class="fila-ajuste__texto"><b>' + e(m.nombre) + ': <span class="num">' + C.soles(x.monto) + '</span></b>' +
            '<span class="suave chico">' + C.cuenta(x.cobros, 'cobro', 'cobros') + (x.porConfirmar ? ', ' + C.numero(x.porConfirmar) + ' por confirmar' : '') + (x.devuelto ? '. Devolvió ' + C.soles(x.devuelto) : '') + '</span></span>' +
          (x.cobros ? '<div class="segmento" role="radiogroup" aria-label="¿Ve ' + e(C.soles(x.monto)) + ' de ' + e(m.nombre) + ' en su aplicativo?">' + D.respuestasBilletera.map(function (r) {
            return '<button type="button" role="radio" aria-checked="false" data-bil-r="' + e(r.id) + '">' + e(r.t) + '</button>';
          }).join('') + '</div>' : '') +
          '<div class="campo dv-bil-nota" hidden><label for="' + id + '">¿Qué ve en su aplicativo?</label><input class="control" id="' + id + '" autocomplete="off" placeholder="Por ejemplo: falta un pago de S/ 35"></div></div>';
      }).join('') + '</div>' +
      (con.length < lista.length ? '<p class="suave chico">Con ' + e(listaY(lista.filter(function (x) { return con.indexOf(x) < 0; }).map(function (x) { return C.medio(x.medio).nombre; })).replace(/ y ([^ ]+)$/, ' ni $1')) + ' no se cobró nada en este turno.</p>' : '') +
      (C.yoPuedo('reportes') && !(C.rutaSinPlan && C.rutaSinPlan('reportes-dia')) ? '<p class="campo__nota">Para revisar cobro por cobro: <a href="#reportes-dia">Compare con su aplicativo</a>, en el reporte del día.</p>' : '') +
    '</section>';
  }
  // Cómo lo cuenta el cierre ya hecho: «Yape: lo vio en su aplicativo. Plin: sin revisar»
  function billeterasTxt(lista) {
    var por = {}, p = [];
    (lista || []).filter(function (x) { return x.cobros; }).forEach(function (x) { var k = x.respuesta || 'sin'; (por[k] = por[k] || []).push(x); });
    D.respuestasBilletera.forEach(function (r) {
      if (!por[r.id]) return;
      var notas = por[r.id].filter(function (x) { return x.nota; }).map(function (x) { return '«' + x.nota + '»'; });
      p.push(listaY(por[r.id].map(function (x) { return C.medio(x.medio).nombre; })) + ': ' + r.hecho + (notas.length ? ' (' + notas.join(', ') + ')' : ''));
    });
    if (por.sin) p.push(listaY(por.sin.map(function (x) { return C.medio(x.medio).nombre; })) + ': sin revisar');
    return p.join('. ');
  }

  /* ---------- Propuesta: las ventas a medias que se descartaron en el turno ----------
     El punto de venta (pdv.js) recupera la venta que quedó a medias tras un corte; si se descarta, no se
     borra: queda en C.ventasDescartadas. El cierre dice cuántas hubo y de quién eran, y las guarda para
     quien lo revisa. No movieron el stock ni la caja, así que no frenan el cierre. */
  function descartadasDe(caja) {
    if (typeof C.ventasDescartadas !== 'function') return [];
    return C.ventasDescartadas(caja, inicioTurno(caja)).map(function (x) {
      var v = x.venta || {}, ls = v.lineas || [], ar = v.armando || {};
      return { id: x.id, hora: x.hora, quien: x.quien, armaba: ar.quien || v.vendedor || x.quien, desde: ar.hora || null, corte: x.por === 'corte',
        unidades: suma(ls, function (l) { return l.cant; }),
        total: redondo(suma(ls, function (l) { return l.cant * l.precio - (l.desc || 0) - (l.descPromo || 0); })),
        lineas: ls.slice(0, 2).map(function (l) { var p = C.producto(l.p); return l.cant + ' × ' + (p ? p.nombre : 'un producto'); }).join(', ') +
          (ls.length > 2 ? ' y ' + C.cuenta(ls.length - 2, 'línea más', 'líneas más') : '') };
    }).sort(function (a, b) { return a.hora - b.hora; });
  }
  // «Rosa la armaba a las 15:10 y la descartó a las 15:20, después de un corte.»
  function descartadaTxt(x) {
    var a = C.persona(x.armaba).corto, desde = x.desde ? ' a las ' + C.hora(x.desde) : '';
    return (x.armaba === x.quien ? a + ' la armaba' + desde + ' y la descartó' : 'La armaba ' + a + desde + '. La descartó ' + C.persona(x.quien).corto) +
      ' a las ' + C.hora(x.hora) + (x.corte ? ', después de un corte.' : '.');
  }
  function descartadasHTML(lista) {
    if (!lista.length) return '';
    var una = lista.length === 1;
    return '<section class="b1-bloque dv-descartadas" aria-labelledby="k-desc">' +
      '<p class="aviso info">' + C.ic('history', 'ic-16') + '<span><b id="k-desc">' + (una ? 'Se descartó 1 venta que quedó a medias' : 'Se descartaron ' + C.numero(lista.length) + ' ventas que quedaron a medias') + '.</b> ' +
        (una ? 'No movió el stock ni la caja. Queda anotada' : 'No movieron el stock ni la caja. Quedan anotadas') + ' en el cierre para quien lo revisa. <span class="etiqueta">Propuesta</span></span></p>' +
      '<div class="lista-simple">' + lista.map(function (x) {
        return '<div class="fila-ajuste dv-desc"><span class="fila-ajuste__texto"><b>' + C.cuenta(x.unidades, 'producto', 'productos') + ', <span class="num">' + C.soles(x.total) + '</span></b>' +
          '<span class="suave chico">' + e(descartadaTxt(x)) + '</span>' + (x.lineas ? '<span class="suave chico">' + e(x.lineas) + '</span>' : '') + '</span></div>';
      }).join('') + '</div></section>';
  }
  // Cómo lo cuenta el cierre ya hecho: «Se descartó 1 venta a medias, de S/ 120.00»
  function descartadasTxt(lista) {
    if (!lista || !lista.length) return '';
    var t = redondo(suma(lista, function (x) { return x.total; }));
    return (lista.length === 1 ? 'Se descartó 1 venta a medias, de ' : 'Se descartaron ' + C.numero(lista.length) + ' ventas a medias, de ') + C.soles(t) + (lista.length === 1 ? '' : ' en total');
  }

  /* ---------- Cerrar la caja: contar y cuadrar (RF-CAJ-04) ----------
     Quien no ve lo esperado cuenta a ciegas: así no ajusta la cuenta a lo que
     dice el sistema. La diferencia siempre queda anotada; hasta la tolerancia de
     la tienda se cierra sin pedir explicación, y más allá se pide y se avisa. */
  function veEsperado(quien) {
    return C.veEsperado(quien);
  }
  /* Propuesta (8-dic-2026), permiso «Ver y cerrar todas las cajas» («cajas-todas»). Sin él, quien lleva caja ve la
     abierta a su nombre y las cerradas de sus sedes, que puede abrir: una caja abierta a nombre de otra persona no sale
     en su lista. Sí vende en ella y anota lo que entra o sale, con su PIN («Su caja», pdv.js). Si la quiere cerrar, la
     cierra ahí mismo quien la abrió, o quien puede cerrar todas, con su PIN (EX-24, quienCierra) */
  function cajasTodas(m) { return !!m && C.puede(m.rol, 'cajas-todas'); }
  C.puedeCerrarCaja = function (id, quien) {
    var m = C.miembro(quien || C.E.sesion.persona), c = (C.E.dinero.cajas || {})[id] || {};
    return !!m && C.puede(m.rol, 'caja') && (!c.abierta || c.quien === m.id || cajasTodas(m));
  };
  // Quien no lleva caja (el contador) o tiene el permiso ve todas. Solo a quien las ve todas le sale el total del dinero
  // del negocio: lo que no ve no puede contar en lo que se le muestra (suDinero)
  C.veTodasLasCajas = function (quien) {
    var m = C.miembro(quien || C.E.sesion.persona);
    return !m || !C.puede(m.rol, 'caja') || cajasTodas(m);
  };
  C.veoCaja = function (id, quien) {
    var m = C.miembro(quien || C.E.sesion.persona), c = (C.E.dinero.cajas || {})[id] || {}, sede = C.sedeDeCaja(id);
    if (!sede || C.veTodasLasCajas(quien)) return true;
    return c.abierta ? c.quien === m.id : m.sedes === 'todas' || m.sedes.indexOf(sede) >= 0;
  };
  /* EX-24 (8-dic-2026): cerrar una caja abierta a nombre de otra persona. La cierra quien la abrió, que va primero, o
     quien tiene «Ver y cerrar todas las cajas» en esa sede, con su PIN en esta caja. Nadie la cierra por otra persona:
     el cierre queda a nombre de quien puso su PIN, y lo ve como esa persona (a ciegas o no) */
  function quienCierra(id, quien) {
    var ab = C.E.dinero.cajas[id], sede = C.sedeDeCaja(id), n = C.lugar(id).nombre, nombre = n.charAt(0).toLowerCase() + n.slice(1);
    var suyo = C.persona(ab.quien).corto, pt = C.permisoDef('cajas-todas');
    var gente = C.E.equipo.filter(function (m) {
      return m.situacion === 'activa' && m.id !== quien && C.puedeCerrarCaja(id, m.id) && (!sede || m.sedes === 'todas' || m.sedes.indexOf(sede) >= 0);
    }).sort(function (x, y) { return (y.id === ab.quien ? 1 : 0) - (x.id === ab.quien ? 1 : 0); });
    C.autorizar({ quien: quien, gente: gente, accion: 'cerrar la ' + nombre, titulo: 'Cerrar la ' + nombre,
      // Sin PIN (EX-27), quien la cierra toca su nombre y basta
      texto: 'Está a nombre de ' + suyo + ' desde las ' + C.hora(ab.abierta) + '. La cierra ' + suyo + ', o quien tiene el permiso «' + (pt ? pt.t : '') + '», ' + (C.conPin('autoriza') ? 'con su PIN' : 'tocando su nombre') + ' aquí mismo.',
      textoPin: 'Cierra la ' + nombre + '. El cierre queda a su nombre.',
      nadie: 'Nadie más puede cerrarla ahora. La cierra ' + suyo + ' cuando vuelva.',
      porque: 'Al cerrarla termina el turno de ' + suyo + '. Quien siga vendiendo la abre a su nombre.',
      alOk: function (x) { C.cerrarCaja(id, { quien: x }); } });
  }
  C.cerrarCaja = function (id, opts) {
    var E = C.E, l = C.lugar(id), quien = (opts && opts.quien) || E.sesion.persona, ve = veEsperado(quien);
    if (!C.puedeCerrarCaja(id, quien)) {
      var ab = E.dinero.cajas[id] || {}, otro = ab.abierta && ab.quien ? C.persona(ab.quien).corto : '', pt = C.permisoDef(otro ? 'cajas-todas' : 'caja');
      // EX-24: quien lleva caja y la encuentra a nombre de otra persona no se queda sin salida: la cierra ahí esa persona
      var mq = C.miembro(quien);
      if (otro && mq && C.puede(mq.rol, 'caja') && C.autorizar) { quienCierra(id, quien); return; }
      C.aviso(otro ? 'La ' + l.nombre.charAt(0).toLowerCase() + l.nombre.slice(1) + ' está abierta a nombre de ' + otro + '. La cierra ' + otro + ' o quien tiene el permiso «' + (pt ? pt.t : '') + '».'
        : 'Cerrar la caja lo hace quien tiene el permiso «' + (pt ? pt.t : '') + '».', { icono: 'lock', ms: 5000 });
      return;
    }
    var hoy = C.movimientosDinero(C.HOY).filter(function (m) { return m.lugar === id; });
    var esperado = C.saldoLugar(id), tol = C.regla('tolerancia'), intentos = 0;
    var grupo = function (fn) { return redondo(suma(hoy.filter(fn), function (m) { return m.monto; })); };
    var cobros = grupo(function (m) { return m.tipo === 'cobro'; }), devol = grupo(function (m) { return m.tipo === 'devolucion'; });
    var gastos = grupo(function (m) { return m.tipo === 'gasto' || m.tipo === 'pago'; }), pases = grupo(function (m) { return m.tipo === 'pase' || m.tipo === 'ajuste'; });
    // Propuesta (8-dic-2026): lo que entró o salió desde «Su caja», sin ser venta, gasto ni pase
    var entradas = grupo(function (m) { return m.tipo === 'entrada'; }), salidas = grupo(function (m) { return m.tipo === 'salida' || m.tipo === 'retiro'; });
    var est = { contado: NaN, billetes: {}, decide: {}, bil: {} };
    // Lo anotado sin internet y sin completar no movió la caja: el cierre lo muestra pendiente (RF-VEN-10)
    var notas = C.notasDeCaja(id);
    // Lo que se armó y nadie cobró, y cuánto cobró cada persona (RF-NEG-09); lo que falta enviar a SUNAT (ola 2)
    var sinCobrar = sinCobrarDe(id), reparto = cobraronEn(id, C.HOY), sunat = sunatAlCierre(id);
    // Propuesta: lo cobrado con Yape y Plin en este turno, si la tienda lo lleva en la caja
    var bil = C.regla('caja-billeteras') ? billeterasDe(id, inicioTurno(id)) : null;
    if (bil && !bil.length) bil = null; // la tienda no tiene billeteras prendidas: no hay nada que mirar
    // Propuesta: las ventas a medias que se descartaron en este turno (si el punto de venta las anota)
    var descartadas = descartadasDe(id);
    var panel = C.panel({
      titulo: 'Cerrar la ' + l.nombre.charAt(0).toLowerCase() + l.nombre.slice(1),
      html: (notas.length ? '<div class="aviso">' + C.ic('pencil', 'ic-16') + '<span><b>' + (notas.length === 1 ? 'Queda 1 nota sin completar' : 'Quedan ' + notas.length + ' notas sin completar') + '.</b> ' +
          notas.map(function (x) { return e(C.tipoNota(x.nota).t) + ': ' + e(C.resumenNota(x).charAt(0).toLowerCase() + C.resumenNota(x).slice(1)) + '.'; }).join(' ') +
          ' No movió la caja: si entregó o devolvió dinero, la cuenta puede no cuadrar. Puede cerrar igual; la nota queda pendiente.</span></div>' : '') +
        sunatHTML(sunat) + sinCobrarHTML(sinCobrar) + descartadasHTML(descartadas) +
        (ve
        ? '<div class="vuelto"><span class="medio">Debería haber</span><b class="num">' + C.soles(esperado) + '</b></div>' +
          '<dl class="resumen-filas">' +
            '<dt>Empezó el día con</dt><dd class="num">' + C.soles(l.saldo) + '</dd>' +
            '<dt>Cobros en efectivo</dt><dd class="num">+' + C.soles(cobros) + '</dd>' +
            (entradas ? '<dt>Entradas</dt><dd class="num">+' + C.soles(entradas) + '</dd>' : '') +
            (salidas ? '<dt>Salidas</dt><dd class="num">−' + C.soles(-salidas) + '</dd>' : '') +
            (devol ? '<dt>Devoluciones</dt><dd class="num">−' + C.soles(-devol) + '</dd>' : '') +
            (gastos ? '<dt>Gastos y pagos</dt><dd class="num">−' + C.soles(-gastos) + '</dd>' : '') +
            (pases ? '<dt>Pasó a otro lugar o recibió</dt><dd class="num">' + (pases < 0 ? '−' : '+') + C.soles(Math.abs(pases)) + '</dd>' : '') + '</dl>' +
          // A ciegas no se muestra: con el efectivo de cada uno se sacaría lo esperado. Queda en el cierre para quien lo revisa
          '<section class="b1-bloque" aria-labelledby="k-reparto"><div class="campo__fila"><span class="campo__rotulo" id="k-reparto">Cuánto cobró cada persona</span>' +
            (reparto.length ? '<span class="rotulo">En efectivo</span>' : '') + '</div>' + repartoHTML(reparto) + '</section>'
        : '<p class="aviso info">' + C.ic('eye', 'ic-16') + '<span>' + e(C.persona(quien).corto) + ', cuente el efectivo de la caja y escriba cuánto hay. Lo que debería haber lo revisa después el encargado.</span></p>') +
        '<div class="campo"><label for="k-contado">¿Cuánto contó?</label><input class="control control-monto" id="k-contado" inputmode="decimal"' + (sinCobrar.length ? '' : ' data-foco') + ' placeholder="0.00"></div>' +
        '<details class="desplegable" id="k-billetes"><summary>' + C.ic('banknote', 'ic-16') + 'Contar billete por billete' + C.ic('chevron-down', 'ic-16 chev') + '</summary>' +
          '<div class="billetes">' + D.billetes.map(function (b) {
            return '<label class="billete"><span class="num">' + (b >= 1 ? 'S/ ' + b : (b * 100) + ' céntimos') + '</span><input class="control num" type="number" min="0" inputmode="numeric" data-billete="' + b + '" placeholder="0" aria-label="Cuántos de ' + (b >= 1 ? b + ' soles' : (b * 100) + ' céntimos') + '"></label>';
          }).join('') + '</div></details>' +
        '<div id="k-diferencia" aria-live="polite"></div>' +
        '<div class="campo" id="k-nota-campo" hidden><label for="k-nota">¿Qué pasó?</label><input class="control" id="k-nota" placeholder="Por ejemplo: di vuelto de más"><span class="campo__nota">Queda anotado con su nombre y le avisamos al dueño.</span></div>' +
        (bil ? billeterasHTML(bil) : ''),
      pie: '<button class="btn btn-principal" id="ok-cierre" aria-disabled="true">' + C.ic('lock') + 'Cerrar la caja</button>',
      alMontar: function (el) {
        var inp = el.querySelector('#k-contado'), ok = el.querySelector('#ok-cierre'), caja = el.querySelector('#k-diferencia'), notaCampo = el.querySelector('#k-nota-campo');
        function fueraDe(d) { return Math.abs(d) > tol + 0.0001; }
        function revisar() {
          var n = est.contado;
          ok.setAttribute('aria-disabled', String(isNaN(n)));
          if (isNaN(n)) { caja.innerHTML = ''; notaCampo.hidden = true; return; }
          if (!ve) return; // a ciegas no se muestra la diferencia
          var d = redondo(n - esperado), x = estadoCierre({ contado: n, esperado: esperado });
          caja.innerHTML = '<p class="aviso ' + (x.tono === 'ok' ? 'ok' : fueraDe(d) ? (x.tono === 'error' ? 'error' : '') : 'info') + '">' + C.ic(Math.abs(d) >= 0.005 && !fueraDe(d) ? 'info' : x.ic, 'ic-16') + '<span><b>' + e(x.t) + '</b>' +
            (Math.abs(d) < 0.005 ? '. Todo en orden.' : fueraDe(d) ? '. Revise otra vez antes de cerrar.' : '. Está dentro de lo que acepta su tienda (' + C.soles(tol) + '): cierra sin explicar y queda anotada.') + '</span></p>';
          notaCampo.hidden = !fueraDe(d);
        }
        inp.addEventListener('input', function () { est.contado = C.leerMonto(inp.value); revisar(); });
        el.querySelector('.billetes').addEventListener('input', function () {
          var t = 0;
          el.querySelectorAll('[data-billete]').forEach(function (b) { t += (+b.value || 0) * +b.dataset.billete; });
          est.contado = redondo(t); inp.value = C.soles(est.contado); revisar();
        });
        // Qué pasa con cada venta sin cobrar: se elige una por una (RF-NEG-09)
        el.addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-decide]');
          if (b) {
            var fila = b.closest('[data-espera]');
            est.decide[fila.dataset.espera] = b.dataset.decide;
            fila.querySelectorAll('[data-decide]').forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); });
            el.querySelector('#k-espera-error').innerHTML = '';
          }
          // Yape y Plin: si no cuadra, se pide qué ve en el aplicativo (no frena el cierre)
          var rb = ev.target.closest('[data-bil-r]');
          if (rb) {
            var filaB = rb.closest('[data-bil]'), notaB = filaB.querySelector('.dv-bil-nota');
            est.bil[filaB.dataset.bil] = rb.dataset.bilR;
            filaB.querySelectorAll('[data-bil-r]').forEach(function (x) { x.setAttribute('aria-checked', String(x === rb)); });
            notaB.hidden = rb.dataset.bilR !== 'no';
            if (!notaB.hidden) notaB.querySelector('input').focus();
          }
          if (ev.target.closest('#k-ir-pdv')) {
            C.cerrarTodo(); C.ir('venta-nueva');
            C.aviso((sinCobrar.length === 1 ? 'Búsquela en «En espera» y cóbrela.' : 'Búsquelas en «En espera» y cóbrelas.') + ' Después cierre la caja.', { icono: 'clock' });
          }
        });
        ok.addEventListener('click', function () {
          if (isNaN(est.contado)) { inp.focus(); return; }
          var sinDecidir = sinCobrar.filter(function (x) { return !est.decide[x.id]; });
          if (sinDecidir.length) {
            errorEn(el, '#k-espera-error', sinCobrar.length === 1 ? 'Diga qué hace con la venta sin cobrar.' : 'Diga qué hace con cada venta sin cobrar.');
            var primera = el.querySelector('[data-espera="' + sinDecidir[0].id + '"]');
            primera.scrollIntoView({ block: 'center' }); primera.querySelector('[data-decide]').focus({ preventScroll: true });
            return;
          }
          var d = redondo(est.contado - esperado), nota = el.querySelector('#k-nota').value.trim();
          // A ciegas, si no cuadra, se pide contar otra vez una sola vez, sin decir cuánto falta
          if (!ve && fueraDe(d) && !intentos++) {
            caja.innerHTML = '<p class="aviso">' + C.ic('alert', 'ic-16') + '<span>Su cuenta no coincide con lo que anotó el sistema. Cuente otra vez con calma y corrija el monto.</span></p>';
            inp.focus(); inp.select(); return;
          }
          if (fueraDe(d) && !nota && !ve) caja.innerHTML = '<p class="aviso">' + C.ic('alert', 'ic-16') + '<span>Sigue sin coincidir. Escriba qué pasó y cierre: el encargado lo revisa.</span></p>';
          if (fueraDe(d) && !nota) { notaCampo.hidden = false; el.querySelector('#k-nota').focus(); el.querySelector('#k-nota').setAttribute('aria-invalid', 'true'); return; }
          var antes = C.copia(E.dinero), resolverAntes = (E.porResolver || []).slice(), ahora = C.ahora();
          // Lo que no se cobró queda en el cierre con lo que se decidió. Lo descartado sale de «En espera»
          // y no se borra: el cierre guarda la venta armada. Nunca movió stock ni caja (RF-NEG-09)
          var esperaAntes = E.pdv && E.pdv.espera ? E.pdv.espera.slice() : null, quita = {};
          D.decisionesEspera.forEach(function (x) { if (x.quita) quita[x.id] = true; });
          var noCobradas = sinCobrar.map(function (x) {
            var item = esperaAntes.find(function (y) { return y.id === x.id; });
            return Object.assign({}, x, { decision: est.decide[x.id], venta: item ? C.copia(item.venta) : null });
          });
          if (noCobradas.length) E.pdv.espera = esperaAntes.filter(function (y) { return !quita[est.decide[y.id]]; });
          if (Math.abs(d) >= 0.005) E.dinero.mov.push({ tipo: 'ajuste', fecha: ahora, lugar: id, monto: d, nota: nota || 'Dentro de la tolerancia', quien: quien });
          // Propuesta: lo cobrado con cada billetera y lo que respondió quien cerró. Sin la regla, nada
          var billeteras = bil ? bil.map(function (x) {
            var r = x.cobros ? est.bil[x.medio] || null : null, inp = el.querySelector('#k-bil-' + x.medio);
            return { medio: x.medio, monto: x.monto, cobros: x.cobros, porConfirmar: x.porConfirmar, devuelto: x.devuelto, respuesta: r, nota: r === 'no' && inp ? inp.value.trim() : '' };
          }) : null;
          E.dinero.cierres.push({ caja: id, fecha: ahora, abrio: (E.dinero.cajas[id] || {}).abierta, esperado: esperado, contado: est.contado, nota: nota, quien: quien, aCiegas: !ve, notas: notas.length,
            sinCobrar: noCobradas, cobraron: reparto, sunat: sunat ? { pendientes: sunat.pendientes, rechazados: sunat.rechazados } : null, billeteras: billeteras,
            // Propuesta (8-dic-2026): lo que entró y salió por «Su caja», para el día de la sede
            entradas: entradas, salidas: redondo(-salidas),
            // Propuesta: la venta descartada sigue entera en el punto de venta; aquí basta con saber cuál fue
            descartadas: descartadas.map(function (x) { return { id: x.id, hora: x.hora, quien: x.quien, armaba: x.armaba, unidades: x.unidades, total: x.total }; }) });
          E.dinero.cajas[id] = { abierta: null, cerrada: ahora, quien: quien };
          if (fueraDe(d)) (E.porResolver = E.porResolver || []).push({ id: 'pr-' + ahora + '-cierre', tipo: 'cierre', fecha: ahora, caja: id, monto: d, quien: quien, texto: nota });
          C.guardar(); C.cerrarTodo(); C.resolver();
          var txt = !ve ? 'Cerró la caja. El encargado revisa la cuenta.'
            : Math.abs(d) < 0.005 ? 'Cerró la caja. Cuadró al céntimo.'
            : fueraDe(d) ? 'Cerró la caja con una diferencia de ' + C.soles(Math.abs(d)) + '. Quedó anotada y le avisamos al dueño.'
            : 'Cerró la caja. La diferencia de ' + C.soles(Math.abs(d)) + ' quedó anotada.';
          if (notas.length) txt += ' ' + (notas.length === 1 ? 'La nota sigue pendiente.' : 'Las notas siguen pendientes.');
          if (noCobradas.length) txt += ' ' + decididoTxt(noCobradas) + '.';
          var noCuadra = (billeteras || []).filter(function (x) { return x.respuesta === 'no'; });
          if (noCuadra.length) txt += ' ' + listaY(noCuadra.map(function (x) { return C.medio(x.medio).nombre; })) + (noCuadra.length === 1 ? ' no cuadró: quedó anotado.' : ' no cuadraron: quedó anotado.');
          C.aviso(txt, { icono: 'lock', boton: 'Deshacer', fn: function () { E.dinero = antes; E.porResolver = resolverAntes; if (noCobradas.length) E.pdv.espera = esperaAntes; C.guardar(); C.resolver(); } });
        });
      }
    });
    // Al poner el cursor, el panel baja hasta ese campo. Con avisos arriba, vuelve arriba para que se lean primero
    panel.querySelector('.panel__cuerpo').scrollTop = 0;
  };

  /* ---------- Abrir la caja: con cuánto empieza y a nombre de quién ---------- */
  // RF-TRI-06: con RUC en otro régimen, antes de la emisión electrónica, todavía no se vende.
  // Se explica y se deja seguir cargando el catálogo. Lo decide un dato del modo, no su nombre.
  C.todaviaNoVende = function () { var m = D.modosVenta.find(function (x) { return x.id === C.modoVenta(); }); return !!(m && m.noVende); };
  C.avisoNoVende = function () {
    var d = C.dialogo('<div class="dialogo__cuerpo"><span class="sello-ok sello-neutro">' + C.ic('clock', 'ic-28') + '</span>' +
      '<h2 tabindex="-1">Todavía no puede vender con Coddvisor</h2>' +
      '<p class="medio">Su negocio tiene RUC en el ' + e(C.E.negocioDatos.regimen) + ', así que tiene que entregar boleta o factura electrónica. Esa parte llega pronto: le avisamos el mismo día.</p>' +
      '<p class="medio">Mientras tanto, deje todo listo: cargue su catálogo, su stock y sus compras. Cuando llegue, vende sin volver a cargar nada.</p>' +
      '<div class="botones"><button class="btn btn-2" data-accion="cerrar-capa">Entendido</button><button class="btn btn-principal" id="ir-catalogo" style="flex:1">' + C.ic('package') + 'Ir a mi catálogo</button></div></div>', 'dialogo-chico');
    d.querySelector('#ir-catalogo').addEventListener('click', function () { C.cerrarTodo(); C.ir('productos'); });
  };
  C.abrirCaja = function (id) {
    if (C.todaviaNoVende()) { C.avisoNoVende(); return; }
    var E = C.E, l = C.lugar(id), sede = C.sede(C.sedeDeCaja(id)), hay = C.saldoLugar(id);
    // Más cajas a la vez de las que incluye el plan: se deja abrir y se avisa al dueño (RF-PLA-02)
    var cupo = C.derecho('cajas'), pasa = C.cajasAbiertas().length + 1 > cupo;
    var gente = E.equipo.filter(function (m) { return m.situacion === 'activa' && C.puede(m.rol, 'caja') && (m.sedes === 'todas' || m.sedes.indexOf(sede.id) >= 0); });
    var yo = gente.some(function (m) { return m.id === E.sesion.persona; }) ? E.sesion.persona : (gente[0] || {}).id;
    C.panel({
      titulo: 'Abrir la ' + l.nombre.charAt(0).toLowerCase() + l.nombre.slice(1),
      html: '<div class="campo"><label for="ab-fondo">¿Con cuánto empieza?</label><input class="control control-monto" id="ab-fondo" inputmode="decimal" data-foco value="' + e(C.soles(hay)) + '">' +
          '<span class="campo__nota">Cuente el efectivo antes de empezar. El último cierre dejó ' + C.soles(hay) + '; si cuenta otra cosa, queda anotado.</span><div id="ab-error"></div></div>' +
        '<div class="campo"><label for="ab-quien">¿A nombre de quién?</label><select class="control" id="ab-quien">' + gente.map(function (m) {
          return '<option value="' + m.id + '"' + (m.id === yo ? ' selected' : '') + '>' + e(C.persona(m.id).nombre) + ', ' + e(C.nombreRol(m.rol, m.id).toLowerCase()) + '</option>'; }).join('') + '</select>' +
          '<span class="campo__nota">La caja queda a su nombre hasta que la cierre. Los demás venden ' + (C.conPin('vende') ? 'con su PIN' : 'a su nombre') + '.</span></div>' +
        (pasa ? '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Su plan incluye ' + C.cuenta(cupo, 'caja', 'cajas') + ' a la vez y ya ' + (C.cajasAbiertas().length === 1 ? 'hay 1 abierta' : 'hay ' + C.cajasAbiertas().length + ' abiertas') + '. Puede abrirla igual: ' + (C.yoPuedo('ajustes') ? 'lo verá en su plan' : 'le avisamos al dueño') + ' y no se corta nada.</span></p>' : ''),
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="ok-abrir">' + C.ic('banknote') + 'Abrir la caja</button>',
      alMontar: function (el) {
        el.querySelector('#ok-abrir').addEventListener('click', function () {
          var n = C.leerMonto(el.querySelector('#ab-fondo').value), q = el.querySelector('#ab-quien').value;
          if (errorEn(el, '#ab-error', isNaN(n) || n < 0 ? 'Escriba con cuánto empieza, aunque sea 0.' : '')) return;
          var antes = C.copia(E.dinero), ahora = C.ahora(), d = redondo(n - hay);
          if (Math.abs(d) >= 0.005) E.dinero.mov.push({ tipo: 'ajuste', fecha: ahora, lugar: id, monto: d, nota: 'Al abrir contó distinto que al cerrar', quien: q });
          E.dinero.cajas[id] = { abierta: ahora, fondo: redondo(n), quien: q };
          var avisosAntes = C.copia(E.cupoAvisos || []);
          if (pasa) (E.cupoAvisos = E.cupoAvisos || []).push({ fecha: ahora, abiertas: C.cajasAbiertas().length, cupo: cupo, caja: id, quien: E.sesion.persona });
          C.guardar(); C.cerrarTodo(); C.resolver();
          C.aviso('Abrió la caja a nombre de ' + C.persona(q).corto + ' con ' + C.soles(n) + '.' + (pasa ? (C.yoPuedo('ajustes') ? ' Pasó el cupo de su plan: le dejamos un aviso en Inicio.' : ' Pasó el cupo del plan: le avisamos al dueño.') : ''),
            { icono: 'banknote', ms: pasa ? 4200 : undefined, boton: 'Deshacer', fn: function () { E.dinero = antes; E.cupoAvisos = avisosAntes; C.guardar(); C.resolver(); } });
        });
      }
    });
  };

  /* ---------- Pasar dinero y anotar un gasto ---------- */
  function opcionesLugar(sel) {
    var ve = C.veSaldos();
    return D.lugaresDinero.map(function (l) { return '<option value="' + l.id + '"' + (l.id === sel ? ' selected' : '') + '>' + e(l.nombre) + (ve ? ', hay ' + e(C.soles(C.saldoLugar(l.id))) : '') + '</option>'; }).join('');
  }
  function errorEn(el, sel, txt) { el.querySelector(sel).innerHTML = txt ? '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(txt) + '</span></p>' : ''; return !!txt; }

  C.pasarDinero = function () {
    var de = C.sede(C.E.sesion.sede).caja;
    C.panel({
      titulo: 'Pasar dinero',
      html: '<p class="medio chico">Por ejemplo, de la caja al banco cuando deposita, o de Yape a la cuenta.</p>' +
        '<div class="campo"><label for="t-de">Sale de</label><select class="control" id="t-de">' + opcionesLugar(de) + '</select></div>' +
        '<div class="campo"><label for="t-a">Entra a</label><select class="control" id="t-a">' + opcionesLugar('banco') + '</select></div>' +
        '<div class="campo"><label for="t-monto">¿Cuánto?</label><input class="control control-monto" id="t-monto" inputmode="decimal" data-foco placeholder="0.00"><div id="t-error"></div></div>' +
        '<div class="campo"><label for="t-nota">Nota (si quiere)</label><input class="control" id="t-nota" placeholder="Por ejemplo: depósito del día"></div>',
      pie: '<button class="btn btn-principal" id="ok-pase">' + C.ic('arrow-down-up') + 'Pasar el dinero</button>',
      alMontar: function (el) {
        el.querySelector('#ok-pase').addEventListener('click', function () {
          var a = el.querySelector('#t-de').value, b = el.querySelector('#t-a').value, n = C.leerMonto(el.querySelector('#t-monto').value);
          if (errorEn(el, '#t-error', a === b ? 'Elija dos lugares distintos.' : isNaN(n) || n <= 0 ? 'Escriba cuánto pasa.' : n > C.saldoLugar(a) + 0.005 ? (C.veSaldos() ? 'En ' + C.lugar(a).nombre + ' hay ' + C.soles(C.saldoLugar(a)) + '. No alcanza.' : 'En ' + C.lugar(a).nombre + ' no alcanza para pasar eso.') : '')) return;
          var m = { tipo: 'pase', fecha: C.ahora(), de: a, a: b, monto: redondo(n), nota: el.querySelector('#t-nota').value.trim(), quien: C.E.sesion.persona };
          C.E.dinero.mov.push(m); C.guardar(); C.cerrarTodo(); C.resolver();
          C.aviso('Pasó ' + C.soles(m.monto) + ' de ' + C.lugar(a).nombre + ' a ' + C.lugar(b).nombre + '.', { icono: 'arrow-down-up', boton: 'Deshacer', fn: function () { C.E.dinero.mov.splice(C.E.dinero.mov.indexOf(m), 1); C.guardar(); C.resolver(); } });
        });
      }
    });
  };

  C.anotarGasto = function () {
    var est = { cat: D.gastos[0] };
    C.panel({
      titulo: 'Anotar un gasto',
      html: '<div class="campo"><label for="g-monto">¿Cuánto gastó?</label><input class="control control-monto" id="g-monto" inputmode="decimal" data-foco placeholder="0.00"><div id="g-error"></div></div>' +
        '<div class="campo"><span class="campo__rotulo" id="r-cat">¿En qué?</span><div class="chips" role="radiogroup" aria-labelledby="r-cat">' +
          D.gastos.map(function (g) { return '<button type="button" class="chip" role="radio" aria-pressed="' + (g === est.cat) + '" aria-checked="' + (g === est.cat) + '" data-cat="' + e(g) + '">' + e(g) + '</button>'; }).join('') + '</div></div>' +
        '<div class="campo"><label for="g-de">¿De dónde salió?</label><select class="control" id="g-de">' + opcionesLugar(C.sede(C.E.sesion.sede).caja) + '</select></div>' +
        '<div class="campo"><label for="g-nota">Nota (si quiere)</label><input class="control" id="g-nota" placeholder="Por ejemplo: taxi para traer la mercadería"></div>',
      pie: '<button class="btn btn-principal" id="ok-gasto">' + C.ic('check') + 'Anotar el gasto</button>',
      alMontar: function (el) {
        el.querySelector('[aria-labelledby="r-cat"]').addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-cat]'); if (!b) return;
          est.cat = b.dataset.cat;
          el.querySelectorAll('[data-cat]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); x.setAttribute('aria-checked', String(x === b)); });
        });
        el.querySelector('#ok-gasto').addEventListener('click', function () {
          var n = C.leerMonto(el.querySelector('#g-monto').value), de = el.querySelector('#g-de').value;
          if (errorEn(el, '#g-error', isNaN(n) || n <= 0 ? 'Escriba cuánto gastó.' : n > C.saldoLugar(de) + 0.005 ? (C.veSaldos() ? 'En ' + C.lugar(de).nombre + ' hay ' + C.soles(C.saldoLugar(de)) + '. Elija otro lugar.' : 'En ' + C.lugar(de).nombre + ' no alcanza para ese gasto. Elija otro lugar.') : '')) { el.querySelector('#g-monto').focus(); return; }
          var m = { tipo: 'gasto', fecha: C.ahora(), lugar: de, monto: redondo(n), cat: est.cat, nota: el.querySelector('#g-nota').value.trim(), quien: C.E.sesion.persona };
          C.E.dinero.mov.push(m); C.guardar(); C.cerrarTodo(); C.resolver();
          C.aviso('Anotó un gasto de ' + C.soles(m.monto) + ' en ' + m.cat.toLowerCase() + '.', { boton: 'Deshacer', fn: function () { C.E.dinero.mov.splice(C.E.dinero.mov.indexOf(m), 1); C.guardar(); C.resolver(); } });
        });
      }
    });
  };

  Object.assign(C.acciones, {
    'cerrar-caja': function (el) { C.cerrarCaja(el.dataset.id); },
    'abrir-caja': function (el) { C.abrirCaja(el.dataset.id); },
    'pasar-dinero': function () { C.pasarDinero(); },
    'anotar-gasto': function () { C.anotarGasto(); },
    'filtro-lugar': function (el) {
      vista.lugar = el.dataset.valor;
      var y = document.getElementById('contenido').scrollTop;
      C.resolver();
      document.getElementById('contenido').scrollTop = y;
      var b = document.querySelector('[data-accion="filtro-lugar"][data-valor="' + vista.lugar + '"]'); if (b) b.focus({ preventScroll: true });
    },
    // Lleva a «Bancos y conciliación». El botón se dibuja solo si quien mira abre esa pantalla (C.abre); si quedó
    // a la vista de un dibujo anterior y el plan ya no la trae, no hace nada: lo que el plan no trae no se ofrece
    'cuadrar-banco': function () { if (C.abre('bancos')) C.ir('bancos'); }
  });
  // Abre, cierra y pasa dinero quien lleva la caja; da el día por revisado quien autoriza. Son las mismas
  // condiciones con que se dibujan los botones: así tampoco se ejecutan si un botón quedó a la vista
  Object.assign(D.permisosAcciones, { 'abrir-caja': 'caja', 'cerrar-caja': 'caja', 'pasar-dinero': 'caja', 'dia-revisado': 'autorizar' });
})();
