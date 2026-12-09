/* Coddvisor ERP, maqueta: ventas.
   La lista (filtros guardados, acciones sobre varias filas, el resumen del
   periodo), el cobro que comparte con el punto de venta y la ficha
   de cada venta (cobros, devoluciones e historial). */

(function () {
  'use strict';
  var C = window.C, e = C.e, D = window.MAQUETA;
  var POR_PAGINA = 25;
  var sel = {};
  /* Propuesta: no está en las olas 0 a 4. «Por entregar»: una venta pagada que el cliente
     recoge después, y la comisión de la tarjeta al cobrar. Se tomaron de la referencia. */
  Object.assign(window.MAQUETA, {
    // En cuántos días vuelve el cliente: los botones rápidos al dejarla por entregar (0 es hoy),
    // el que viene elegido y hasta cuántos días adelante se puede poner
    porEntregarPlazos: [0, 1, 3, 7],
    porEntregarDefecto: 1,
    porEntregarMaxDias: 60,
    // Las de ejemplo: en qué sede, entre qué días se vendió (desde hoy), cuándo viene y su nota.
    // La venta se elige por regla entre las pagadas de un cliente con nombre
    porEntregarEjemplos: [
      { sede: 'gam', desde: -6, hasta: -3, vuelve: [-1, '17:00'], nota: 'Viene su hermana a recogerlo.' },
      { sede: 'oli', desde: -2, hasta: -1, vuelve: [2, '11:00'], nota: 'Lo recoge al salir del trabajo.' }
    ]
  });
  // El canal por el que llegó el pedido de una venta (D.canalesPedido es de canales.js); si no está, nada
  function canalDe(v) { return v && v.canal ? (D.canalesPedido || []).find(function (c) { return c.id === v.canal; }) || null : null; }
  function icCanal(v) { var c = canalDe(v); return c ? '<span class="suave o2-canal" title="Llegó por' + e(c.nombre) + '" aria-label="Llegó por ' + e(c.nombre) + '">' + C.ic(c.icono, 'ic-16') + '</span>' : ''; }

  /* ======================== La lista ======================== */
  // «Por entregar» es propuesta: lo pagado que el cliente recoge después (abajo, «Por entregar»)
  var GUARDADOS = [
    ['hoy', 'Hoy'], ['semana', 'Esta semana'], ['porcobrar', 'Por cobrar'], ['porentregar', 'Por entregar'], ['anuladas', 'Anuladas'], ['todas', 'Todas']
  ];
  // Quién le debe es un dato sensible (RNF-PRI-05). Sin el permiso no hay filtro «Por cobrar» ni cifra «Falta cobrar»,
  // y la fila dice que falta cobrar sin el monto ni la fecha: eso se ve al abrir la venta, y queda anotado.
  function veDeben() { return !C.veSensible || C.veSensible('deuda'); }
  function sanearFiltros() {
    var f = C.E.filtros.ventas;
    if (veDeben()) return;
    if (f.guardado === 'porcobrar') f.guardado = 'todas';
    if (f.estado === 'porcobrar' || f.estado === 'vencida') f.estado = 'todos';
  }
  function estadoFila(v) {
    var est = C.estadoVenta(v);
    return veDeben() || v.anulada || !(C.porCobrar(v) > 0.005) ? est : { t: 'Por cobrar', tono: 'neutro', ic: 'clock' };
  }
  function pasaGuardado(v, g) {
    var d = C.diasHasta(v.fecha);
    if (g === 'hoy') return d === 0;
    if (g === 'semana') return d >= -6;
    if (g === 'porcobrar') return C.porCobrar(v) > 0;
    if (g === 'porentregar') return pendiente(v);
    if (g === 'anuladas') return v.anulada;
    return true;
  }
  function filtradas() {
    var f = C.E.filtros.ventas;
    sembrarPE();
    // Lo que falta entregar se lee por el día en que viene el cliente: primero lo atrasado
    var orden = f.guardado === 'porentregar' ? function (a, b) { return a.porEntregar.vuelve - b.porEntregar.vuelve; } : function (a, b) { return b.fecha - a.fecha; };
    return C.E.ventas.filter(function (v) {
      if (!pasaGuardado(v, f.guardado)) return false;
      if (f.estado !== 'todos') {
        var est = C.estadoVenta(v);
        if (f.estado === 'pagada' && est.tono !== 'ok') return false;
        if (f.estado === 'porcobrar' && !(C.porCobrar(v) > 0)) return false;
        if (f.estado === 'vencida' && !est.vencida) return false;
        if (f.estado === 'anulada' && !v.anulada) return false;
      }
      if (f.medio !== 'todos') {
        if (f.medio === 'credito') { if (!v.vence) return false; }
        else if (!v.cobros.some(function (c) { return c.medio === f.medio && c.monto > 0; })) return false;
      }
      if (f.vendedor !== 'todos' && v.vendedor !== f.vendedor) return false;
      if (f.q) {
        var texto = v.id + ' ' + C.cliente(v.cliente).nombre + ' ' + v.lineas.map(function (l) { return C.producto(l.p).nombre; }).join(' ');
        if (!C.coincide(texto, f.q)) return false;
      }
      return true;
    }).sort(orden);
  }
  // Ola 2, propuesta en la lista: el estado ante SUNAT, el mismo de la ficha (C.sunatVenta, emitir.js),
  // con su marca para que cambie solo cuando SUNAT responde. { html, ok }, o null si no va a SUNAT
  var molde = document.createElement('template');
  function sunatDe(v) {
    var h = C.sunatVenta ? C.sunatVenta(v) : '';
    if (!h) return null;
    molde.innerHTML = h;
    var n = C.sunatNumero ? C.sunatNumero(v) : v.id, todos = [].slice.call(molde.content.querySelectorAll('[data-o2-doc]'));
    var x = todos.filter(function (k) { return k.dataset.o2Doc === n; })[0] || todos[0];
    return x ? { html: x.outerHTML, ok: !!x.querySelector('.estado.ok') } : null;
  }
  function textoMedio(v) {
    if (v.vence && C.porCobrar(v) > 0 && !v.cobros.length) return { t: 'Crédito', i: 'hand-coins' };
    var ms = [];
    v.cobros.forEach(function (c) { if (c.monto > 0 && ms.indexOf(c.medio) < 0) ms.push(c.medio); });
    if (!ms.length) return { t: v.vence ? 'Crédito' : '—', i: v.vence ? 'hand-coins' : 'minus' };
    var m = C.medio(ms[0]);
    return { t: ms.map(function (x) { return C.medio(x).nombre; }).join(' y '), i: m.icono };
  }

  C.ruta('ventas', function () {
    var f = C.E.filtros.ventas;
    sel = {};
    sanearFiltros();
    var opt = function (val, txt, act) { return '<option value="' + val + '"' + (act === val ? ' selected' : '') + '>' + e(txt) + '</option>'; };
    var html = '<div class="pagina">' +
      C.encabezado({ titulo: 'Ventas hechas', acciones:
        '<button class="btn btn-2" data-accion="exportar-ventas">' + C.ic('download') + 'Exportar</button>' +
        (C.yoPuedo('vender') ? '<a class="btn btn-principal" href="#venta-nueva">' + C.ic('store') + 'Vender</a>' : '') }) +
      '<div class="chips chips-desliza" id="ventas-chips" role="group" aria-label="Filtros guardados"></div>' +
      '<div class="filtros">' +
        '<div class="campo"><label for="f-q">Buscar en ventas</label><div class="control-ico">' + C.ic('search') +
          '<input class="control" id="f-q" data-entrada="f-ventas" data-campo="q" value="' + e(f.q) + '" placeholder="Cliente, número o producto"></div></div>' +
        '<div class="campo"><label for="f-estado">Estado</label><select class="control" id="f-estado" data-cambio="f-ventas" data-campo="estado">' +
          opt('todos', 'Todos', f.estado) + opt('pagada', 'Pagadas', f.estado) + (veDeben() ? opt('porcobrar', 'Por cobrar', f.estado) + opt('vencida', 'Vencidas', f.estado) : '') + opt('anulada', 'Anuladas', f.estado) + '</select></div>' +
        '<div class="campo"><label for="f-medio">Medio de pago</label><select class="control" id="f-medio" data-cambio="f-ventas" data-campo="medio">' +
          opt('todos', 'Todos', f.medio) + (C.mediosTodos ? C.mediosTodos() : D.medios).map(function (m) { return opt(m.id, m.nombre, f.medio); }).join('') + opt('credito', 'Crédito', f.medio) + '</select></div>' +
        '<div class="campo"><label for="f-vend">Vendió</label><select class="control" id="f-vend" data-cambio="f-ventas" data-campo="vendedor">' +
          opt('todos', 'Todos', f.vendedor) + D.personas.map(function (p) { return opt(p.id, p.nombre, f.vendedor); }).join('') + '</select></div>' +
      '</div>' +
      '<div id="ventas-res" class="bloque"></div>' +
    '</div>';
    C.pantalla({ titulo: 'Ventas hechas', activo: 'ventas', html: html });
    pintarLista();
  });

  function pintarChips() {
    var f = C.E.filtros.ventas;
    var cuenta = C.E.ventas.filter(function (v) { return C.porCobrar(v) > 0; }).length;
    var cuentas = { porcobrar: cuenta, porentregar: porEntregar().length };
    var propios = C.E.filtrosVentas || [];
    document.getElementById('ventas-chips').innerHTML =
      GUARDADOS.filter(function (g) { return g[0] !== 'porcobrar' || veDeben(); }).map(function (g) {
        return '<button class="chip" aria-pressed="' + (f.guardado === g[0]) + '" data-accion="guardado-ventas" data-valor="' + g[0] + '">' + e(g[1]) +
          (g[0] in cuentas ? '<span class="cuenta">' + cuentas[g[0]] + '</span>' : '') + '</button>';
      }).join('') +
      propios.map(function (p, i) {
        return '<button class="chip" aria-pressed="' + (f.guardado === 'propio-' + i) + '" data-accion="guardado-ventas" data-valor="propio-' + i + '">' + C.ic('sliders', 'ic-16') + e(p.nombre) + '</button>';
      }).join('') +
      '<button class="enlace" data-accion="guardar-filtro" style="margin-left:4px">' + C.ic('plus', 'ic-16') + 'Guardar este filtro</button>';
    // En el celular la fila se desliza: el filtro elegido queda a la vista (al llegar desde el Inicio, por ejemplo)
    var fila = document.getElementById('ventas-chips'), on = fila.querySelector('[aria-pressed="true"]');
    if (on) {
      var r = on.getBoundingClientRect(), rf = fila.getBoundingClientRect();
      if (r.right > rf.right || r.left < rf.left) fila.scrollLeft += r.left - rf.left - 16;
    }
  }

  function pintarLista() {
    sanearFiltros();
    pintarChips();
    var f = C.E.filtros.ventas, lista = filtradas();
    var paginas = Math.max(1, Math.ceil(lista.length / POR_PAGINA));
    if (f.pagina > paginas) f.pagina = paginas;
    var desde = (f.pagina - 1) * POR_PAGINA, pag = lista.slice(desde, desde + POR_PAGINA);
    var vivas = lista.filter(function (v) { return !v.anulada; });
    // Lo vendido por toda la tienda es un reporte: sin ese permiso, el resumen cuenta solo lo que vendió la persona
    var todo = C.yoPuedo('reportes'), yo = C.E.sesion.persona, mias = todo ? vivas : vivas.filter(function (v) { return v.vendedor === yo; });
    var total = mias.reduce(function (a, v) { return a + C.totalVenta(v) - C.devuelto(v); }, 0);
    var gana = vivas.reduce(function (a, v) { return a + C.gananciaVenta(v); }, 0);
    var porCob = vivas.reduce(function (a, v) { return a + C.porCobrar(v); }, 0);
    if (veDeben() && C.anotarConsulta && pag.some(function (v) { return !v.anulada && C.porCobrar(v) > 0.005; })) C.anotarConsulta('deuda', null, 'Ventas hechas');
    var nSel = Object.keys(sel).length;
    var todasSel = pag.length && pag.every(function (v) { return sel[v.id]; });

    var html = '<section class="cifras" aria-label="Resumen del periodo">' +
      '<div class="cifra"><span class="rotulo">' + (todo ? 'Total vendido' : 'Usted vendió') + '</span><b>' + C.soles(total) + '</b></div>' +
      '<div class="cifra"><span class="rotulo">' + (todo ? 'Ventas' : 'Sus ventas') + '</span><b>' + C.numero(todo ? lista.length : mias.length) + '</b></div>' +
      (todo && C.veCosto() ? '<div class="cifra"><span class="rotulo">Usted ganó</span><b>' + C.soles(gana) + '</b></div>' : '') +
      (veDeben() ? '<div class="cifra"><span class="rotulo">Falta cobrar</span><b>' + C.soles(porCob) + '</b></div>' : '') +
      '</section>';

    if (!lista.length) {
      html += '<div class="tabla-caja">' + C.vacio({ icono: 'search', titulo: 'No hay ventas con estos filtros', texto: 'Pruebe con otras fechas o quite los filtros para ver todas.',
        boton: '<button class="btn btn-2" data-accion="quitar-filtros-ventas">' + C.ic('x') + 'Quitar filtros</button>' }) + '</div>';
      document.getElementById('ventas-res').innerHTML = html;
      return;
    }
    html += '<div class="tabla-caja lista-cel">' +
      (nSel ? '<div class="barra-lote" role="region" aria-label="Acciones sobre las ventas elegidas"><b>' + nSel + (nSel === 1 ? ' venta elegida' : ' ventas elegidas') + '</b>' +
        '<button class="btn btn-2" style="height:40px" data-accion="lote-imprimir">' + C.ic('printer') + 'Imprimir</button>' +
        '<button class="btn btn-2" style="height:40px" data-accion="lote-exportar">' + C.ic('download') + 'Exportar</button>' +
        '<button class="enlace" data-accion="lote-quitar">Quitar selección</button></div>' : '') +
      '<div class="tabla-scroll"><table class="tabla dv-tabla-ventas"><thead><tr>' +
        '<th class="angosta">' + C.casilla('data-cambio="sel-todas-ventas"' + (todasSel ? ' checked' : ''), 'Elegir todas las de esta página') + '</th>' +
        '<th>Número</th><th>Fecha</th><th>Cliente</th><th class="col-ancha">Vendió</th><th>Medio de pago</th><th class="der">Total</th><th class="dv-col-sunat">Ante SUNAT</th><th>Estado</th></tr></thead><tbody>' +
      pag.map(function (v) {
        var m = textoMedio(v), est = estadoFila(v), tipo = C.tipoComp(v.comp), sun = sunatDe(v);
        return '<tr class="clic' + (sel[v.id] ? ' elegida' : '') + '" data-accion="abrir-venta" data-id="' + e(v.id) + '">' +
          '<td class="angosta">' + C.casilla('data-cambio="sel-venta" data-id="' + e(v.id) + '"' + (sel[v.id] ? ' checked' : ''), 'Elegir ' + v.id) + '</td>' +
          '<td><div class="doble"><a class="fila-enlace mono" href="#venta-' + e(v.id) + '">' + e(v.id) + '</a><span>' + e(tipo.nombre) + (canalDe(v) ? ' ' + icCanal(v) : '') + '</span></div></td>' +
          '<td><div class="doble"><span class="num" style="color:var(--tinta);font-size:var(--t-small)">' + C.diaCorto(v.fecha) + '</span><span class="num">' + C.hora(v.fecha) + '</span></div></td>' +
          '<td>' + e(C.cliente(v.cliente).nombre) + '</td>' +
          '<td class="col-ancha">' + e(C.persona(v.vendedor).corto) + '</td>' +
          '<td><span class="estado neutro">' + C.ic(m.i) + '<span>' + e(m.t) + '</span></span></td>' +
          '<td class="der num peso">' + C.soles(C.totalVenta(v)) + '</td>' +
          '<td class="dv-col-sunat">' + (sun ? sun.html : '<span class="suave" aria-hidden="true">—</span><span class="oculto">No va a SUNAT</span>') + '</td>' +
          '<td class="celda-estado">' + C.estadoHTML(est) + entregaEstado(v) + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      // En el celular, el estado ante SUNAT sale solo cuando pide algo
      '<div class="filas">' + pag.map(function (v) {
        var sun = sunatDe(v);
        return '<a class="fila-movil" href="#venta-' + e(v.id) + '"><b class="fila-movil__titulo">' + e(C.cliente(v.cliente).nombre) + '</b><b class="fila-movil__monto num">' + C.soles(C.totalVenta(v)) + '</b>' +
          '<span class="fila-movil__estado">' + C.estadoHTML(estadoFila(v)) + '</span>' +
          (pendiente(v) ? '<span class="fila-movil__estado">' + entregaEstado(v) + '</span>' : '') + (sun && !sun.ok ? '<span class="fila-movil__estado">' + sun.html + '</span>' : '') +
          '<span class="fila-movil__meta suave chico"><span class="mono">' + e(v.id) + '</span>' + (canalDe(v) ? ' ' + icCanal(v) : '') + ', ' + C.diaHora(v.fecha) + '</span></a>';
      }).join('') + '</div>' +
      '<div class="paginas"><span>' + C.numero(desde + 1) + ' a ' + C.numero(desde + pag.length) + ' de ' + C.numero(lista.length) + '</span>' +
        '<span style="display:flex;gap:4px">' +
        '<button class="btn-ico" data-accion="pagina-ventas" data-valor="-1" aria-label="Página anterior"' + (f.pagina <= 1 ? ' disabled' : '') + '>' + C.ic('chevron-left') + '</button>' +
        '<button class="btn-ico" data-accion="pagina-ventas" data-valor="1" aria-label="Página siguiente"' + (f.pagina >= paginas ? ' disabled' : '') + '>' + C.ic('chevron-right') + '</button></span></div>' +
      '</div>';
    document.getElementById('ventas-res').innerHTML = html;
  }

  Object.assign(C.acciones, {
    'guardado-ventas': function (el) {
      var f = C.E.filtros.ventas, v = el.dataset.valor;
      f.guardado = v; f.pagina = 1;
      if (v.indexOf('propio-') === 0) {
        var p = C.E.filtrosVentas[+v.slice(7)];
        Object.assign(f, p.filtros); f.guardado = v;
        ['q', 'estado', 'medio', 'vendedor'].forEach(function (k) {
          var c = document.querySelector('[data-campo="' + k + '"]'); if (c) c.value = f[k];
        });
      }
      C.guardar(); sel = {}; pintarLista();
    },
    'f-ventas': function (el) {
      var f = C.E.filtros.ventas;
      f[el.dataset.campo] = el.value; f.pagina = 1;
      if (f.guardado.indexOf('propio-') === 0) f.guardado = 'todas';
      C.guardar(); pintarLista();
    },
    'quitar-filtros-ventas': function () {
      Object.assign(C.E.filtros.ventas, { guardado: 'todas', q: '', estado: 'todos', medio: 'todos', vendedor: 'todos', pagina: 1 });
      C.guardar(); C.resolver();
    },
    'pagina-ventas': function (el) { C.E.filtros.ventas.pagina += +el.dataset.valor; sel = {}; pintarLista(); document.getElementById('contenido').scrollTo({ top: 0 }); },
    'abrir-venta': function (el, ev) {
      if (ev.target.closest('.casilla, a, button')) return;
      C.ir('venta-' + el.dataset.id);
    },
    'sel-venta': function (el) { if (el.checked) sel[el.dataset.id] = 1; else delete sel[el.dataset.id]; pintarLista(); },
    'sel-todas-ventas': function (el) {
      var f = C.E.filtros.ventas, lista = filtradas(), desde = (f.pagina - 1) * POR_PAGINA;
      lista.slice(desde, desde + POR_PAGINA).forEach(function (v) { if (el.checked) sel[v.id] = 1; else delete sel[v.id]; });
      pintarLista();
    },
    'lote-quitar': function () { sel = {}; pintarLista(); },
    'lote-imprimir': function () { var n = Object.keys(sel).length, que = n === 1 ? 'el comprobante' : 'los ' + n + ' comprobantes'; if (C.avisoImprimir) C.avisoImprimir(que, n > 1); else C.aviso('Se mandaron ' + n + ' comprobantes a la tiquetera.', { icono: 'printer' }); },
    'lote-exportar': function () { C.aviso('Se armó la hoja con ' + C.cuenta(Object.keys(sel).length, 'venta', 'ventas') + '. En el sistema real se descarga.', { icono: 'download' }); },
    'exportar-ventas': function () { C.aviso('Se armó la hoja con ' + C.cuenta(filtradas().length, 'venta', 'ventas') + '. En el sistema real se descarga.', { icono: 'download' }); },
    'guardar-filtro': function () {
      var f = C.E.filtros.ventas;
      var partes = [];
      if (f.estado !== 'todos') partes.push(document.querySelector('#f-estado option:checked').textContent);
      if (f.medio !== 'todos') partes.push(document.querySelector('#f-medio option:checked').textContent);
      if (f.vendedor !== 'todos') partes.push(C.persona(f.vendedor).corto);
      if (f.q) partes.push('«' + f.q + '»');
      C.panel({
        titulo: 'Guardar este filtro',
        html: '<p class="medio">Lo encuentra después con un toque, arriba de la lista.</p>' +
          '<div class="campo"><label for="nombre-filtro">Nombre</label><input class="control" id="nombre-filtro" data-foco value="' + e(partes.join(', ') || 'Mi filtro') + '"></div>' +
          '<p class="suave chico">Guarda: ' + e(partes.length ? partes.join(', ') : 'todas las ventas') + '.</p>',
        pie: '<button class="btn btn-principal" data-accion="guardar-filtro-ok">Guardar filtro</button>'
      });
    },
    'guardar-filtro-ok': function () {
      var f = C.E.filtros.ventas, nombre = document.getElementById('nombre-filtro').value.trim() || 'Mi filtro';
      C.E.filtrosVentas = C.E.filtrosVentas || [];
      C.E.filtrosVentas.push({ nombre: nombre, filtros: { q: f.q, estado: f.estado, medio: f.medio, vendedor: f.vendedor } });
      f.guardado = 'propio-' + (C.E.filtrosVentas.length - 1);
      C.guardar(); C.cerrarTodo(); pintarLista();
      C.aviso('Guardó el filtro «' + nombre + '».', { boton: 'Deshacer', fn: function () { C.E.filtrosVentas.pop(); f.guardado = 'todas'; C.guardar(); pintarLista(); } });
    }
  });

  /* ======================== La nueva venta ========================
     La venta se arma en el punto de venta (pdv.js). Aquí queda lo que
     comparten otras pantallas: el aviso de borrador guardado, la vista del
     comprobante y el cobro. */
  var tGuardado;
  function marcarGuardado() {
    var g = document.getElementById('guardado');
    if (!g) return;
    g.innerHTML = C.ic('refresh', 'ic-16') + 'Guardando…';
    clearTimeout(tGuardado);
    tGuardado = setTimeout(function () { if (document.getElementById('guardado')) g.innerHTML = C.ic('cloud-check', 'ic-16') + 'Borrador guardado en este equipo'; }, 500);
    C.guardar();
  }
  C.marcarGuardado = marcarGuardado;

  // Propuesta (pdv.js): la prenda de regalo sale a 0 y guarda su valor por unidad y su motivo. Lo que vale la línea
  function valorRegalo(l) { var g = l.regalo || {}; return Math.round((g.valor != null ? g.valor : l.base || 0) * l.cant * 100) / 100; }

  function papel(o) {
    var neg = C.negocio(), tipo = C.tipoComp(o.comp), sede = C.sede(o.sede || C.E.sesion.sede);
    var total = o.lineas.reduce(function (a, l) { return a + l.cant * l.precio - (l.desc || 0); }, 0) - (o.devuelto || 0);
    var base = total / (1 + D.igv);
    return '<div class="papel" aria-label="Vista previa del comprobante"><div class="franja" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="papel__cuerpo">' +
      '<div class="papel__neg"><div><b>' + e(neg.nombre) + '</b><span class="suave chico" style="display:block">RUC ' + e(neg.ruc || '—') + '<br>' + e(sede.direccion || 'Sede ' + sede.nombre) + '</span></div>' +
        '<div class="papel__tipo"><b class="peso">' + e(tipo.nombre) + '</b><span class="mono suave" style="display:block">' + e(o.numero) + '</span></div></div>' +
      '<div class="chico medio">' + e(C.cliente(o.cliente).nombre) + (C.cliente(o.cliente).ruc ? '<br>RUC ' + e(C.cliente(o.cliente).ruc) : '') + '<br>' + C.fecha(o.fecha) + ', ' + C.hora(o.fecha) + '</div>' +
      '<div class="papel__lineas">' + (o.lineas.length ? o.lineas.map(function (l) {
        var p = C.producto(l.p);
        // La prenda de regalo va a 0 y dice cuánto vale, para que el 0 no quede sin explicar (propuesta)
        return '<div class="papel__linea"><div>' + l.cant + ' × ' + e(p.nombre) + (l.v ? '<span>' + e(C.etiquetaVariante(p, l.v)) + '</span>' : '') +
          (l.regalo ? '<span>Regalo, valor ' + C.soles(valorRegalo(l)) + '</span>' : '') + '</div><span class="num" style="color:var(--tinta);font-size:var(--t-small)">' + C.soles(l.cant * l.precio - (l.desc || 0)) + '</span></div>';
      }).join('') : '<span class="suave">Aquí aparecen los productos.</span>') + '</div>' +
      '<div class="papel__tot">' +
        (o.devuelto ? '<span class="medio">Devuelto</span><span class="num">−' + C.soles(o.devuelto) + '</span>' : '') +
        (tipo.impuesto ? '<span class="medio">Valor de venta</span><span class="num">' + C.soles(base) + '</span><span class="medio">IGV (' + C.pct(D.igv) + ')</span><span class="num">' + C.soles(total - base) + '</span>' : '') +
        '<span class="grande">Total</span><span class="grande num">' + C.soles(total) + '</span></div>' +
      (o.nota ? '<p class="chico medio">' + e(o.nota) + '</p>' : '') +
    '</div></div>';
  }
  C.papel = papel;

  /* Propuesta: el cobro con un medio que tiene comisión (la tarjeta) guarda el porcentaje de ese
     momento. Así un cambio en Ajustes no toca lo ya cobrado. Si el cliente la pagó, el punto de venta
     lo deja en el cobro («cargo», pdv.js). La comisión como gasto la arma dinero.js con C.comisionDeCobro */
  function sellarComision(c) {
    var tasa = C.medio(c.medio).comision;
    if (tasa) c.comision = tasa;
    return c;
  }
  var fPct2 = new Intl.NumberFormat(D.idioma, { style: 'percent', maximumFractionDigits: 2 });
  // Al cobrar: cuánto se queda el banco y cuánto le llega. Es un gasto: lo ve quien ve cuánto hay en cada lugar.
  // En el punto de venta, con la regla de cobrarla al cliente, el aviso lo pone pdv.js. Lo demás
  // (una deuda, un adelanto) no le suma nada al cliente: el banco se la queda igual
  function comisionTxt(medio, monto, o) {
    var tasa = C.medio(medio).comision;
    if (!tasa || !(monto > 0) || !C.veSaldos() || (!o.sinCredito && C.reglaComisionCliente && C.reglaComisionCliente())) return '';
    var x = Math.round(monto * tasa * 100) / 100;
    return ' El banco se queda con ' + fPct2.format(tasa) + ': ' + C.soles(x) + '. Le llega ' + C.soles(monto - x) + '. <span class="etiqueta">Propuesta</span>';
  }
  // En la ficha: lo que se quedó el banco por un cobro. Va a sus gastos aunque el cliente haya pagado un
  // recargo: el banco cobra su porcentaje sobre todo lo que entró (dinero.js). El recargo se dice aparte
  function comisionFicha(c) {
    var k = C.comisionDeCobro && C.veSaldos() ? C.comisionDeCobro(c) : null;
    if (!k || Math.abs(k.monto) < 0.005) return '';
    return '<br><span class="suave chico">' + (k.monto < 0 ? 'Devuelve la comisión del banco: ' + C.soles(-k.monto) + '.'
      : 'Comisión del banco, ' + fPct2.format(k.tasa) + ': ' + C.soles(k.monto) + '. Va a sus gastos.' + (c.cargo > 0 ? ' El cliente pagó ' + C.soles(c.cargo) + ' de recargo.' : '')) + '</span>';
  }

  /* ---------- Lo que otro módulo suma a la ventana de cobro (propuesta) ----------
     C.alPintarCobro(fn) guarda fn y la llama como fn(el, cobro) cada vez que se dibuja la ventana: al abrirla
     y cada vez que cambia el medio o el monto. «el» es la ventana; lo que fn ponga dentro de #detalle-medio
     se vuelve a dibujar cada vez. «cobro» es lo que hay a mano: { total, medio, monto, medio2, monto2, cliente,
     quien, sinCredito, titulo }. «monto» es lo que se cobra ahora con «medio» (con «Lo paga después», 0);
     «medio2» y «monto2», el otro medio si paga con dos (si no, null y 0). «sinCredito»: cobra algo que ya existe
     (una deuda, un adelanto, una separación); el punto de venta no lo pone. Devuelve la función que deja de
     llamarla. No cambia nada de lo que hace la ventana: si fn falla, el cobro sigue. La usa pdv.js. */
  var alPintar = [];
  C.alPintarCobro = function (fn) {
    if (typeof fn !== 'function') return function () {};
    if (alPintar.indexOf(fn) < 0) alPintar.push(fn);
    return function () { var i = alPintar.indexOf(fn); if (i >= 0) alPintar.splice(i, 1); };
  };

  /* ---------- El cobro: el único momento que pide confirmar (EX-11) ---------- */
  function abrirCobro(o) {
    var estado = { medio: 'efectivo', recibido: o.total, dos: false, medio2: 'yape', monto2: 0, plazo: 15, aCuenta: 0, operacion: '', operacion2: '' };
    var redondeos = [o.total, Math.ceil(o.total / 10) * 10, Math.ceil(o.total / 50) * 50, Math.ceil(o.total / 100) * 100]
      .filter(function (x, i, arr) { return arr.indexOf(x) === i; }).slice(0, 4);
    var medios = D.medios.concat(o.sinCredito ? [] : [{ id: 'credito', nombre: 'Lo paga después', icono: 'hand-coins' }]);
    var raiz;
    C.panel({
      titulo: o.titulo,
      html: '<div class="campo"><span class="campo__rotulo" id="r-medio">¿Cómo le pagan?</span><div class="opciones" role="radiogroup" aria-labelledby="r-medio">' +
        medios.map(function (m) { return '<button class="opcion" role="radio" aria-checked="' + (m.id === estado.medio) + '" data-medio="' + m.id + '">' + C.ic(m.icono) + e(m.nombre) + '</button>'; }).join('') +
        '</div></div><div id="detalle-medio" class="bloque"></div>',
      pie: '<button class="btn btn-principal" id="confirmar-cobro"></button>',
      alMontar: function (el) {
        raiz = el;
        el.querySelector('.opciones').addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-medio]'); if (!b) return;
          estado.medio = b.dataset.medio;
          el.querySelectorAll('[data-medio]').forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); });
          detalle();
        });
        el.querySelector('#confirmar-cobro').addEventListener('click', function () {
          if (this.getAttribute('aria-disabled') === 'true') return;
          if (faltaOperacion()) return;
          var r = resultado(), regla = C.regla('saldo');
          if (estado.medio === 'credito' && regla !== 'libre') {
            C.autorizar({ accion: 'dejar saldo por cobrar', regla: 'saldo', quien: o.quien || C.E.sesion.persona, alOk: function (id) { r.autorizo = id; C.cerrarTodo(); o.alConfirmar(r); } });
            return;
          }
          C.cerrarTodo();
          o.alConfirmar(r);
        });
        detalle();
      }
    });
    // El número de operación (RF-VEN-06): se pide en Yape, Plin y transferencia, y no se repite en el negocio
    function usadoEn(medio, num) {
      var v = C.E.ventas.find(function (x) { return x.cobros.some(function (c) { return c.medio === medio && c.operacion === num; }); });
      return v ? v.id : null;
    }
    function errorOperacion(id, medio, num) {
      if (!C.medio(medio).operacion) return '';
      if (!/^\d{4,12}$/.test(num)) return 'Escriba el número de operación que sale en el aviso de ' + C.medio(medio).nombre + '.';
      var otra = usadoEn(medio, num);
      return otra ? 'Ese número ya se usó en la venta ' + otra + '. Revíselo con el cliente.' : '';
    }
    function faltaOperacion() {
      if (estado.medio === 'credito') return false;
      var pares = [['operacion', estado.medio, 'operacion']].concat(estado.dos && estado.monto2 > 0 ? [['operacion2', estado.medio2, 'operacion2']] : []), mal = false;
      pares.forEach(function (x) {
        var inp = raiz.querySelector('#' + x[0]), msg = errorOperacion(x[0], x[1], (estado[x[2]] || '').trim());
        if (!inp) return;
        inp.setAttribute('aria-invalid', String(!!msg));
        raiz.querySelector('#' + x[0] + '-msg').innerHTML = msg ? '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + C.sinCorte(e(msg)) + '</span></p>' : '';
        if (msg && !mal) { inp.focus(); mal = true; }
      });
      return mal;
    }
    // Desde cuánto queda por confirmar es una regla de la tienda, ligada al medio
    function quedaPorConfirmar(medio, monto) { var m = C.medio(medio); return !!m.porConfirmar && monto >= C.regla(m.porConfirmar); }
    function cobro(medio, monto, f, op) {
      var c = { medio: medio, monto: monto, fecha: f };
      if (C.medio(medio).operacion) { c.operacion = (op || '').trim(); if (quedaPorConfirmar(medio, monto)) c.porConfirmar = true; }
      sellarComision(c);
      return c;
    }
    function resultado() {
      var cobros = [];
      var f = C.ahora();
      if (estado.medio === 'credito') {
        if (estado.aCuenta > 0) cobros.push({ medio: 'efectivo', monto: Math.min(estado.aCuenta, o.total), fecha: f });
        return { cobros: cobros, vence: C.dia(estado.plazo, '23:59') };
      }
      var m2 = estado.dos ? Math.min(Math.max(0, estado.monto2), o.total) : 0;
      if (o.total - m2 > 0) cobros.push(cobro(estado.medio, Math.round((o.total - m2) * 100) / 100, f, estado.operacion));
      if (m2 > 0) cobros.push(cobro(estado.medio2, m2, f, estado.operacion2));
      return { cobros: cobros, vence: null, vuelto: estado.medio === 'efectivo' ? Math.max(0, estado.recibido - (o.total - m2)) : 0 };
    }
    function campoOperacion(id, valor) {
      return '<div class="campo"><label for="' + id + '">Número de operación</label><input class="control mono" id="' + id + '" inputmode="numeric" autocomplete="off" maxlength="12" value="' + e(valor || '') + '">' +
        '<p class="campo__nota">Sale en el aviso del pago. Un número se usa una sola vez.</p><div class="campo__msg" id="' + id + '-msg" aria-live="polite"></div></div>';
    }
    function detalle() {
      var d = raiz.querySelector('#detalle-medio'), html = '';
      var cli = C.cliente(o.cliente);
      var btn = raiz.querySelector('#confirmar-cobro');
      btn.removeAttribute('aria-disabled');
      if (estado.medio === 'credito') {
        // Para dejar saldo, el cliente se registra con su nombre y su celular (RF-DAT-01)
        if (o.cliente === 'publico' || !cli.celular) {
          html = '<p class="aviso">' + C.ic('info', 'ic-16') + '<span>' + (o.cliente === 'publico' ? 'Para dejar saldo por cobrar, elija primero quién le debe: cierre esto y toque «Cliente».'
            : 'Para dejar saldo por cobrar, ' + e(cli.nombre.split(' ')[0]) + ' necesita su celular. Agréguelo en su ficha y vuelva a cobrar.') + '</span></p>';
          btn.setAttribute('aria-disabled', 'true');
        } else {
          html = '<div class="campo"><span class="campo__rotulo">¿Cuándo le paga ' + e(cli.nombre.split(' ')[0]) + '?</span><div class="chips">' +
            D.plazos.map(function (n) { return '<button class="chip" aria-pressed="' + (estado.plazo === n) + '" data-plazo="' + n + '">En ' + n + ' días</button>'; }).join('') + '</div>' +
            '<span class="campo__nota">Vence el ' + C.fecha(C.dia(estado.plazo)) + ', sin interés. Le recordamos un día antes.</span></div>' +
            (C.regla('saldo') !== 'libre' ? '<p class="aviso info">' + C.ic('key-round', 'ic-16') + '<span>En esta tienda, dejar saldo se hace ' + e(comoRegla('saldo')) + '.</span></p>' : '') +
            '<div class="campo"><label for="a-cuenta">¿Le deja algo a cuenta? (opcional)</label><input class="control control-monto" id="a-cuenta" inputmode="decimal" placeholder="' + e(C.soles(0)) + '" value="' + (estado.aCuenta ? e(C.soles(estado.aCuenta)) : '') + '"></div>';
        }
      } else {
        if (estado.medio === 'efectivo') {
          var paga = o.total - (estado.dos ? estado.monto2 : 0);
          html += '<div class="campo"><label for="recibido">¿Con cuánto le pagan?</label><input class="control control-monto" id="recibido" inputmode="decimal" value="' + e(C.soles(estado.recibido)) + '"></div>' +
            '<div class="montos">' + redondeos.map(function (x) { return '<button class="chip" data-recibido="' + x + '">' + C.soles(x) + '</button>'; }).join('') + '</div>' +
            '<div class="vuelto" aria-live="polite"><span class="medio">Vuelto</span><b id="vuelto">' + C.soles(Math.max(0, estado.recibido - paga)) + '</b></div>' +
            (estado.recibido < paga - 0.005 ? '<p class="estado error">' + C.ic('alert') + '<span>Le faltan ' + C.soles(paga - estado.recibido) + '. Revise el monto o cobre el resto con otro medio.</span></p>' : '');
          if (estado.recibido < paga - 0.005) btn.setAttribute('aria-disabled', 'true');
        } else if (C.medio(estado.medio).operacion) {
          var monto1 = o.total - (estado.dos ? estado.monto2 : 0), mm = C.medio(estado.medio);
          html += '<p class="aviso info">' + C.ic(mm.icono, 'ic-16') + '<span>' + (mm.lugar === 'banco' ? 'Revise en su banco que llegó ' : 'Pídale que pague al celular del negocio y revise que el aviso diga ') + C.soles(monto1) + '.</span></p>' +
            campoOperacion('operacion', estado.operacion) +
            (quedaPorConfirmar(estado.medio, monto1)
              ? '<p class="estado aviso">' + C.ic('clock') + '<span>Desde ' + C.soles(C.regla(mm.porConfirmar)) + ' queda por confirmar hasta que alguien vea que llegó. Puede entregar la prenda.</span></p>'
              : mm.porConfirmar ? '<p class="estado ok">' + C.ic('circle-check') + '<span>Queda cobrado al registrar.</span></p>' : '');
        } else if (estado.medio === 'tarjeta') {
          html += '<p class="aviso info">' + C.ic('credit-card', 'ic-16') + '<span>Cobre con su equipo de tarjetas. Aquí solo anota el cobro.' + comisionTxt(estado.medio, o.total - (estado.dos ? estado.monto2 : 0), o) + '</span></p>';
        }
        html += estado.dos
          ? '<div class="tarjeta bloque" style="padding:16px;gap:12px"><div class="bloque__enc"><b class="peso">Otro medio</b><button class="enlace" data-dos="0">Quitar</button></div><div class="fila-campos">' +
            '<div class="campo"><label for="medio2">Medio</label><select class="control" id="medio2">' + D.medios.filter(function (m) { return m.id !== estado.medio; }).map(function (m) {
              return '<option value="' + m.id + '"' + (m.id === estado.medio2 ? ' selected' : '') + '>' + e(m.nombre) + '</option>'; }).join('') + '</select></div>' +
            '<div class="campo"><label for="monto2">Monto</label><input class="control" id="monto2" inputmode="decimal" value="' + (estado.monto2 ? e(C.soles(estado.monto2)) : '') + '" placeholder="' + e(C.soles(0)) + '"></div></div>' +
            (C.medio(estado.medio2).operacion ? campoOperacion('operacion2', estado.operacion2) : '') +
            '<span class="campo__nota">Con ' + e(C.medio(estado.medio).nombre.toLowerCase()) + ' paga ' + C.soles(o.total - estado.monto2) + '.</span></div>'
          : '<button class="enlace" data-dos="1">' + C.ic('plus', 'ic-16') + 'Pagar con dos medios</button>';
      }
      d.innerHTML = html;
      var r = resultado();
      btn.innerHTML = estado.medio === 'credito' ? C.ic('hand-coins') + 'Confirmar: lo paga después' : C.ic('check') + 'Confirmar cobro de ' + C.soles(o.total);
      d.querySelectorAll('[data-plazo]').forEach(function (b) { b.addEventListener('click', function () { estado.plazo = +b.dataset.plazo; detalle(); }); });
      d.querySelectorAll('[data-recibido]').forEach(function (b) { b.addEventListener('click', function () { estado.recibido = +b.dataset.recibido; detalle(); }); });
      d.querySelectorAll('[data-dos]').forEach(function (b) { b.addEventListener('click', function () { estado.dos = b.dataset.dos === '1'; if (!estado.dos) estado.monto2 = 0; if (estado.medio2 === estado.medio) estado.medio2 = estado.medio === 'yape' ? 'efectivo' : 'yape'; detalle(); }); });
      var rec = d.querySelector('#recibido');
      if (rec) rec.addEventListener('change', function () { var n = C.leerMonto(rec.value); estado.recibido = isNaN(n) ? 0 : n; detalle(); });
      var ac = d.querySelector('#a-cuenta');
      if (ac) ac.addEventListener('change', function () { var n = C.leerMonto(ac.value); estado.aCuenta = isNaN(n) ? 0 : n; detalle(); });
      var m2 = d.querySelector('#medio2');
      if (m2) m2.addEventListener('change', function () { estado.medio2 = m2.value; detalle(); });
      ['operacion', 'operacion2'].forEach(function (k) {
        var inp = d.querySelector('#' + k);
        if (inp) inp.addEventListener('input', function () { estado[k] = inp.value.replace(/\D/g, ''); if (inp.value !== estado[k]) inp.value = estado[k]; inp.removeAttribute('aria-invalid'); d.querySelector('#' + k + '-msg').innerHTML = ''; });
      });
      var mo2 = d.querySelector('#monto2');
      if (mo2) mo2.addEventListener('change', function () { var n = C.leerMonto(mo2.value); estado.monto2 = isNaN(n) ? 0 : Math.min(n, o.total); detalle(); });
      // Lo que suman otros módulos (C.alPintarCobro), con lo que se eligió hasta ahora
      if (alPintar.length) {
        var credito = estado.medio === 'credito', dos = !credito && estado.dos, mm2 = dos ? Math.min(Math.max(0, estado.monto2), o.total) : 0;
        var cobro = { total: o.total, medio: estado.medio, monto: credito ? 0 : Math.round((o.total - mm2) * 100) / 100, medio2: dos ? estado.medio2 : null, monto2: mm2,
          cliente: o.cliente, quien: o.quien || C.E.sesion.persona, sinCredito: !!o.sinCredito, titulo: o.titulo };
        alPintar.slice().forEach(function (fn) { try { fn(raiz, cobro); } catch (ex) { console.error(ex); } });
      }
      return r;
    }
  }
  C.abrirCobro = abrirCobro;

  // Sin comprobante electrónico no hay papel que dibujar: se dice qué se entregó
  function sinPapel(v, tipo) {
    var tal = v.comp === 'talonario';
    return '<section class="tarjeta bloque sin-papel">' + C.ic(tal ? 'receipt' : 'file-text') + '<h2>' + e(tipo.nombre) + '</h2>' +
      (tal ? (v.talonario ? '<p>Se entregó la boleta de papel <b class="mono">' + e(v.talonario) + '</b>.</p>' : '<p class="medio">Se entregó una boleta de papel. El número no se anotó.</p>')
        : '<p class="medio">Sin RUC no se entrega nada al cliente. La venta queda anotada para sus cuentas y su stock.</p>') +
      '<p class="suave chico">Coddvisor no la envía a SUNAT.</p></section>';
  }

  /* ======================== La ficha de una venta ======================== */
  C.ruta(/^venta-(.+)$/, function (id) {
    var v = C.venta(id);
    if (!v) { C.rutas['no-existe'](); return; }
    sembrarPE();
    var est = C.estadoVenta(v), cli = C.cliente(v.cliente), tipo = C.tipoComp(v.comp), falta = C.porCobrar(v);
    // RNF-PRI-05: lo que falta cobrar de una venta es la deuda de ese cliente. Quien la abre queda anotado
    if (falta > 0.005 && !v.anulada && v.cliente !== 'publico' && C.anotarConsulta) C.anotarConsulta('deuda', v.cliente, 'Venta ' + v.id);
    var devPorLinea = {}, cambioPorLinea = {};
    (v.devoluciones || []).forEach(function (d) { devPorLinea[d.linea] = (devPorLinea[d.linea] || 0) + d.cant; });
    (v.cambios || []).forEach(function (x) { (cambioPorLinea[x.linea] = cambioPorLinea[x.linea] || []).push(x); });
    // Los datos propios del negocio («Campos a su medida», personalizar.js): los escribe quien vende; los demás,
    // y todos en una venta anulada, solo los ven
    var propios = (C.camposFichaHTML ? C.camposFichaHTML('venta', v.id, { soloVer: !C.yoPuedo('vender') || !!v.anulada }) : '');
    // Imprimir y enviar solo tienen sentido con un comprobante electrónico
    var acciones = (tipo.electronico ? '<button class="btn btn-2" data-accion="imprimir-venta">' + C.ic('printer') + 'Imprimir</button>' +
      '<button class="btn btn-2" data-accion="whatsapp-venta" data-id="' + e(v.id) + '">' + C.ic('whatsapp') + 'Enviar</button>' : '') +
      '<button class="btn-ico btn-mas" data-accion="menu-venta" data-id="' + e(v.id) + '" aria-haspopup="menu" aria-label="Más acciones">' + C.ic('ellipsis') + '</button>' +
      (falta > 0 && C.yoPuedo('vender') ? '<button class="btn btn-principal" data-accion="registrar-cobro" data-id="' + e(v.id) + '">' + C.ic('hand-coins') + 'Registrar cobro</button>' : '');
    var html = '<div class="pagina">' +
      C.encabezado({ volver: ['ventas', 'Ventas hechas'], tituloHTML: '<span class="mono" style="font-size:.9em">' + e(v.id) + '</span>',
        bajada: C.estadoHTML(est).replace('class="estado', 'style="font-size:16px;margin-right:8px" class="estado') + '<span class="medio">' + e(tipo.nombre) + ' a ' + e(cli.nombre) + ', ' + C.fecha(v.fecha) + ' a las ' + C.hora(v.fecha) + '. Atendió ' + e(C.persona(v.vendedor).nombre) +
          (v.cobro && v.cobro !== v.vendedor ? ', cobró ' + e(C.persona(v.cobro).nombre) : '') + '.' +
          // De dónde vino: el canal del pedido (canales.js) y su enlace, si su plan trae los pedidos; si no, el número solo
          (canalDe(v) ? ' Llegó por ' + e(canalDe(v).nombre) + (v.pedido ? ', pedido ' + (C.abre('pedido-' + v.pedido) ? '<a class="enlace mono" href="#pedido-' + e(v.pedido) + '">' + e(v.pedido) + '</a>' : '<span class="mono">' + e(v.pedido) + '</span>') : '') + '.' : '') + '</span>',
        acciones: acciones }) +
      '<div class="dos-col">' +
        '<div class="bloque">' +
          // Propuesta: lo que el cliente recoge otro día va arriba, mientras espera
          (pendiente(v) ? entregaHTML(v) : '') +
          '<div class="tabla-caja"><div class="tabla-scroll"><table class="tabla tabla-doc"><thead><tr><th>Producto</th><th class="der">Cantidad</th><th class="der">Precio</th><th class="der">Importe</th></tr></thead><tbody>' +
          v.lineas.map(function (l, i) {
            var p = C.producto(l.p);
            // Propuesta (pdv.js): el recargo que pagó el cliente por la tarjeta es un servicio escondido, no una
            // prenda: no lleva a una ficha de producto
            if (l.cargo || (p && p.servicio)) {
              var pc = v.cargoTarjeta && v.cargoTarjeta.pct;
              return '<tr class="dv-cargo"><td><span class="prod"><span class="mini">' + C.ic('credit-card') + '</span><span class="prod__texto"><b>' + e(p ? p.nombre : 'Comisión por pagar con tarjeta') + '</b>' +
                  '<span>' + (pc ? fPct2.format(pc) + ' de lo que pagó con tarjeta' : 'Lo pagó el cliente por usar tarjeta') + '</span><span class="solo-cel num">' + l.cant + ' × ' + C.soles(l.precio) + '</span></span></span></td>' +
                '<td class="der num">' + l.cant + '</td><td class="der num">' + C.soles(l.precio) + '</td><td class="der num peso">' + C.soles(l.cant * l.precio) + '</td></tr>';
            }
            return '<tr><td><a class="prod" href="#producto-' + p.id + '" style="text-decoration:none">' + C.mini(p) + '<span class="prod__texto"><b>' + e(p.nombre) + '</b><span>' + (l.v ? e(C.etiquetaVariante(p, l.v)) + ', ' : '') + '<span class="mono">' + e(C.codigoVariante(p, l.v)) + '</span></span><span class="solo-cel num">' + l.cant + ' × ' + C.soles(l.precio) + '</span>' +
              // Ola 3: la promoción con que se vendió y el precio de antes
              (l.promo && l.promo.t ? '<span class="estado neutro" style="font-size:13px">' + C.ic('tag') + '<span>' + e(l.promo.t) + (l.promo.antes > l.precio + 0.004 ? ', antes <span class="num">' + C.soles(l.promo.antes) + '</span>' : '') + '</span></span>' : '') +
              // Propuesta (pdv.js): la prenda de regalo, con su motivo y lo que vale
              (l.regalo ? '<span class="estado neutro" style="font-size:13px">' + C.ic('package') + '<span>De regalo: ' + (l.regalo.motivo ? e(l.regalo.motivo) + ', vale ' : 'vale ') + '<span class="num">' + C.soles(valorRegalo(l)) + '</span></span></span>' : '') +
              (devPorLinea[i] ? '<span class="estado neutro" style="font-size:13px">' + C.ic('undo') + '<span>Devolvieron ' + devPorLinea[i] + '</span></span>' : '') +
              (cambioPorLinea[i] || []).map(function (x) { return '<span class="estado neutro" style="font-size:13px">' + C.ic('arrow-down-up') + '<span>Cambiaron ' + x.cant + ' por ' + e(C.etiquetaVariante(p, x.a)) + '</span></span>'; }).join('') + '</span></a></td>' +
              '<td class="der num">' + l.cant + '</td><td class="der num">' + C.soles(l.precio) + '</td><td class="der num peso">' + C.soles(l.cant * l.precio) + '</td></tr>';
          }).join('') + '</tbody><tfoot>' +
          // Lo devuelto y los descuentos con nota de crédito (ola 2), cada uno en su renglón
          (function () {
            var conNota = (v.devoluciones || []).reduce(function (a, d) { return a + (d.tipo === 'nota' ? d.monto : 0); }, 0), dev = C.devuelto(v) - conNota;
            return (dev > 0.005 ? '<tr><td colspan="3" class="der medio">Devuelto</td><td class="der num">−' + C.soles(dev) + '</td></tr>' : '') +
              (conNota > 0.005 ? '<tr><td colspan="3" class="der medio">Descuento con nota de crédito</td><td class="der num">−' + C.soles(conNota) + '</td></tr>' : '');
          })() +
          '<tr><td colspan="3" class="der">Total</td><td class="der num" style="font-size:18px">' + C.soles(C.totalVenta(v) - C.devuelto(v)) + '</td></tr></tfoot></table></div></div>' +
          '<section class="tarjeta bloque" aria-labelledby="t-cobros"><div class="bloque__enc"><h2 id="t-cobros">Cobros</h2>' +
            (falta > 0 ? '<span class="num peso">Falta ' + C.soles(falta) + '</span>' : '') + '</div>' +
            (v.cobros.length ? '<div class="lista-simple">' + v.cobros.map(function (c) {
              var m = C.medio(c.medio);
              // Ola 3: el vale que se dio o con que pagó, con su enlace
              var vl = c.vale && C.vale ? C.vale(c.vale) : null, enlaceVale = vl ? '<a class="enlace mono" href="#vale-' + e(vl.id) + '">' + e(vl.codigo) + '</a>' : '';
              var t = c.tipo === 'reemplazo' ? (c.monto < 0 ? 'Corregido: no fue ' + e(m.nombre.toLowerCase()) : e(m.nombre) + ', por la corrección')
                : vl ? (c.monto < 0 ? 'Devolvió con el vale ' : c.puntos ? C.cuenta(c.puntos, 'punto', 'puntos') + ', con el vale ' : 'Vale ') + enlaceVale
                : c.monto < 0 ? 'Devolvió en ' + e(m.nombre.toLowerCase()) : e(m.nombre);
              var extra = (c.operacion ? 'Operación <span class="mono">' + e(c.operacion) + '</span>, ' : c.aviso ? 'Aviso del celular' + (c.avisoDe && c.avisoDe.nombre ? ' de ' + e(c.avisoDe.nombre) : '') + ', ' : '') + C.fecha(c.fecha) + ', ' + C.hora(c.fecha);
              return '<div style="display:flex;gap:12px;align-items:center;padding:12px 0">' + C.ic(c.tipo === 'reemplazo' ? 'refresh' : vl ? 'ticket' : c.monto < 0 ? 'undo' : m.icono) + '<span style="flex:1">' + t + '<br><span class="suave chico">' + extra + '</span>' +
                (c.porConfirmar ? '<br>' + C.estadoHTML({ t: 'Por confirmar', tono: 'aviso', ic: 'clock' }) : '') + comisionFicha(c) + '</span><b class="num peso">' + (c.monto < 0 ? '−' + C.soles(-c.monto) : C.soles(c.monto)) + '</b></div>';
            }).join('') + '</div>' : '<p class="medio">Todavía no le pagan. ' + (v.vence ? e(C.cuando(v.vence, 'Vence', 'Venció')) + '.' : '') + '</p>') +
          '</section>' +
          (pendiente(v) ? '' : entregaHTML(v)) +
          (propios ? '<section class="tarjeta bloque" aria-labelledby="t-vpropios"><h2 id="t-vpropios">Más datos</h2>' + propios + '</section>' : '') +
          '<section class="tarjeta bloque" aria-labelledby="t-hist"><h2 id="t-hist">Historial</h2><ol class="lista-simple" style="list-style:none;margin:0;padding:0">' +
            v.historial.slice().reverse().map(function (h) {
              return '<li style="display:flex;gap:12px;padding:10px 0">' + C.ic('history', 'ic-16') + '<span style="flex:1">' + e(h.texto) + '<br><span class="suave chico">' + e(C.persona(h.quien).nombre) + ', ' + C.fecha(h.fecha) + ' a las ' + C.hora(h.fecha) + '</span></span></li>';
            }).join('') + '</ol></section>' +
        '</div>' +
        '<aside class="pegado">' + (tipo.electronico ? papel({ comp: v.comp, numero: C.sunatNumero ? C.sunatNumero(v) : v.id, cliente: v.cliente, fecha: v.fecha, lineas: v.lineas, nota: v.nota, sede: v.sede, devuelto: C.sunatVenta ? 0 : C.devuelto(v) }) : sinPapel(v, tipo)) +
          (C.sunatVenta ? C.sunatVenta(v) : '') +
          (!v.anulada && C.veCosto() ? '<div class="ganancia">' + C.ic('trending-up') + '<span>Ganó <b class="num">' + C.soles(C.gananciaVenta(v)) + '</b> en esta venta.<br><span class="medio">Le costó <span class="num">' + C.soles(C.costoVenta(v)) + '</span>.</span></span></div>' : '') +
        '</aside>' +
      '</div></div>';
    C.pantalla({ titulo: v.id, activo: 'ventas', html: html });
  });

  Object.assign(C.acciones, {
    'imprimir-venta': function () { if (C.avisoImprimir) C.avisoImprimir('el comprobante'); else C.aviso('Se mandó el comprobante a la tiquetera.', { icono: 'printer' }); },
    'whatsapp-venta': function (el) {
      var v = C.venta(el.dataset.id), cli = C.cliente(v.cliente);
      C.panel({ titulo: 'Enviar el comprobante', html: '<div class="campo"><label for="cel-envio">Celular</label><input class="control" id="cel-envio" inputmode="tel" value="' + e(cli.celular || '') + '" placeholder="987 654 321"></div>' +
        '<p class="medio">Le llega un enlace a su comprobante en PDF, que puede abrir sin instalar nada.</p>',
        pie: '<button class="btn btn-principal" data-accion="enviar-comprobante" data-id="' + e(v.id) + '">' + C.ic('whatsapp') + 'Enviar por WhatsApp</button>' });
    },
    'enviar-comprobante': function (el) {
      var v = C.venta(el.dataset.id);
      v.historial.push({ fecha: C.ahora(), texto: 'Comprobante enviado por WhatsApp', quien: C.E.sesion.persona });
      C.guardar(); C.cerrarTodo(); C.resolver();
      C.aviso('En el sistema real se abre WhatsApp con el enlace al comprobante. Quedó anotado.', { icono: 'whatsapp' });
    },
    'menu-venta': function (el) {
      var v = C.venta(el.dataset.id);
      var items = [];
      // Sin internet no se devuelve ni se anula: se anota para después (RF-VEN-10)
      if (C.sinRed() && !v.anulada) {
        items.push({ titulo: 'Sin internet: se anota y se completa después' },
          { t: 'Anotar un cambio o una devolución', icono: 'pencil', fn: function () { C.anotarParaDespues({ venta: v.id, tipo: 'cambio' }); } },
          { t: 'Anotar la anulación', icono: 'ban', fn: function () { C.anotarParaDespues({ venta: v.id, tipo: 'anulacion' }); } }, '-');
      } else if (!v.anulada) items.push({ t: 'Devolver o cambiar', icono: 'undo', fn: function () { abrirDevolucion(v); } });
      items.push({ t: 'Copiar como nueva venta', icono: 'copy', fn: function () {
        C.E.borradores.venta = { cliente: v.cliente, comp: v.comp, vendedor: C.E.sesion.persona, nota: '', lineas: v.lineas.map(function (l) { return { p: l.p, v: l.v, cant: l.cant, precio: l.precio, costo: l.costo }; }) };
        C.guardar(); C.ir('venta-nueva');
      } });
      if (!v.anulada && v.cobros.some(function (c) { return c.monto > 0 && !c.corregido && !c.tipo; })) items.push({ t: 'Corregir cómo le pagaron', icono: 'refresh', fn: function () { abrirCorregirCobro(v); } });
      // Propuesta: lo pagado que el cliente recoge otro día. Con internet, como los demás cambios a la venta
      if (!C.sinRed() && puedeDejar(v)) items.push({ t: 'Queda por entregar', icono: 'package', accion: 'pe-fecha', fn: function () { abrirPorEntregar(v); } });
      // Ola 2: un descuento después de vender, con su nota de crédito, y la guía para despacharla
      if (!v.anulada && !C.sinRed() && C.necesitaNota && C.necesitaNota(v) && C.totalVenta(v) - C.devuelto(v) > 0.005) items.push({ t: 'Corregir una venta (nota de crédito)', icono: 'file-minus', fn: function () { C.notaAMano(v.id); } });
      // La guía de remisión sale solo de una venta con comprobante electrónico, y si su plan trae las guías
      if (!v.anulada && C.rutas['guia-nueva'] && C.abre('guia-nueva') && C.tipoComp(v.comp) && C.tipoComp(v.comp).electronico) items.push({ t: 'Emitir guía de remisión', icono: 'truck', fn: function () { C.ir('guia-nueva-venta-' + v.id); } });
      if (!v.anulada && !C.sinRed()) items.push('-', { t: 'Anular la venta', icono: 'ban', fn: function () { abrirAnular(v); } });
      C.menu(el, items, 'der');
    },
    'registrar-cobro': function (el) {
      var v = C.venta(el.dataset.id), falta = C.porCobrar(v);
      abrirCobro({ total: falta, titulo: 'Registrar cobro de ' + C.soles(falta), cliente: v.cliente, sinCredito: true, alConfirmar: function (r) {
        r.cobros.forEach(function (c) { v.cobros.push(c); });
        v.historial.push({ fecha: C.ahora(), texto: 'Cobró ' + C.soles(falta) + ' con ' + r.cobros.map(function (c) { return C.medio(c.medio).nombre.toLowerCase(); }).join(' y '), quien: C.E.sesion.persona });
        C.guardar(); C.resolver();
        C.aviso('Cobro anotado. La venta quedó pagada.');
      } });
    }
  });

  // «con el PIN del encargado», tal como lo dice la regla, para ponerlo dentro de una frase
  function comoRegla(id) { var t = C.textoRegla(C.reglaDef(id), C.regla(id)); return t.charAt(0).toLowerCase() + t.slice(1); }

  /* ---------- Completar una nota anotada sin internet (RF-VEN-10) ----------
     Con internet, la nota se completa con el reverso de verdad: el mismo
     cambio, devolución o anulación de siempre, con su autorización si la regla
     la pide. Recién ahí se mueven el stock y la caja. */
  C.sePuedeCompletar = function (x) { var v = x.venta && C.venta(x.venta); return !!v && !v.anulada && ['cambio', 'devolucion', 'anulacion'].indexOf(x.nota) >= 0; };
  C.completarNota = function (id) {
    var x = (C.E.porResolver || []).find(function (k) { return k.id === id; });
    if (!x || !C.sePuedeCompletar(x)) return;
    if (C.sinRed()) { C.aviso('Todavía no hay internet. La nota se completa cuando vuelva.', { icono: 'wifi-off' }); return; }
    C.cerrarTodo();
    var v = C.venta(x.venta);
    if (x.nota === 'anulacion') abrirAnular(v, x); else abrirDevolucion(v, x);
  };
  C.acciones['completar-nota'] = function (el) { C.completarNota(el.dataset.id); };
  function bandaNota(x) {
    return '<p class="aviso info">' + C.ic('pencil', 'ic-16') + '<span>Nota de ' + e(C.persona(x.quien).corto) + ', sin internet, ' + C.diaHora(x.fecha).toLowerCase() + ': ' + e(C.resumenNota(x).charAt(0).toLowerCase() + C.resumenNota(x).slice(1)) + '. Revise y complete: recién ahora se mueve el stock' + (x.nota === 'cambio' ? '' : ' y la caja') + '.</span></p>';
  }
  // La nota pasa a lo resuelto con quién la completó y quién autorizó
  function cerrarNota(x, como, autorizo) {
    var E = C.E, f = C.ahora();
    E.porResolver = (E.porResolver || []).filter(function (k) { return k.id !== x.id; });
    (E.resueltos = E.resueltos || []).unshift(Object.assign({}, x, { titulo: 'Nota sin internet de ' + C.persona(x.quien).corto + ': ' + C.tipoNota(x.nota).t.toLowerCase(),
      resuelto: { como: como, motivo: C.resumenNota(x), quien: E.sesion.persona, fecha: f, autorizo: autorizo || null } }));
  }

  /* ---------- Autorizar solo si hace falta ----------
     Quien ya puede autorizar no se pide permiso a sí mismo; con la regla en «no»
     tampoco se pide. Si no, lo autoriza otra persona: toca su nombre o, si la tienda pide el PIN de quien
     autoriza, pone su PIN (RF-VEN-04). */
  function basta(valor) {
    var m = C.miembro(C.E.sesion.persona);
    return valor === 'no' || !!(m && C.puede(m.rol, valor));
  }
  // La nota «se hace con el PIN de…» sale solo si a quien atiende se lo van a pedir
  function pidePermiso(id) { return C.regla(id) !== 'nunca' && !basta(C.regla(id)); }
  function autorizarSiHace(o) {
    if (basta(o.valor || C.regla(o.regla))) { o.alOk(null); return; }
    C.autorizar(Object.assign({ quien: C.E.sesion.persona }, o));
  }
  // Varias autorizaciones seguidas, cada una con su persona: «por» dice quién autorizó cada regla, y un paso que no
  // pidió nada no nombra a nadie. «quien» es la última persona que autorizó, para lo que guarda un solo nombre
  function enCadena(pasos, alFin, quien, por) {
    por = por || {};
    if (!pasos.length) { alFin(quien || null, por); return; }
    autorizarSiHace(Object.assign({}, pasos[0], { alOk: function (id) {
      if (id) por[pasos[0].regla] = id;
      enCadena(pasos.slice(1), alFin, id || quien, por);
    } }));
  }
  C.enCadena = enCadena;

  /* ---------- Devolver o cambiar: un solo reverso (RF-REV-01 a 04) ----------
     Se liquida con otra prenda o con dinero (ola 1), con su nota de crédito
     (ola 2) o con un vale por lo que pagó (ola 3, RF-REV-02). El vale sale
     solo si la tienda trabaja con vales (C.crearVale), si su plan los trae
     (8-dic-2026: lo que el plan no trae no aparece) y no pide PIN: tiene
     una devolución detrás, como dice la regla «vale-a-mano». Fuera de plazo
     pide lo que diga la regla «Aceptar un cambio fuera de plazo», igual que
     el cambio o el dinero: de fábrica, nada (EX-27). */
  function abrirDevolucion(v, nota) {
    var devPorLinea = {};
    (v.devoluciones || []).forEach(function (d) { devPorLinea[d.linea] = (devPorLinea[d.linea] || 0) + d.cant; });
    (v.cambios || []).forEach(function (x) { devPorLinea[x.linea] = (devPorLinea[x.linea] || 0) + x.cant; });
    var cant = v.lineas.map(function () { return 0; }), nueva = {};
    var cobrado = Math.max(0, C.cobrado(v)), pagado = cobrado > 0.005;
    var plazo = C.regla('plazo-cambios'), dias = -C.diasHasta(v.fecha), fuera = dias > plazo;
    // Fuera de plazo, si a quien atiende le piden una autorización: lo dice la regla «Aceptar un cambio fuera de
    // plazo», que viene apagada de fábrica (EX-27). Apagada, el aviso no la promete
    var pideFuera = fuera && pidePermiso('cambio-fuera-plazo');
    var sinDinero = C.regla('devolver-dinero') === 'nunca';
    // Ola 3: un vale por lo que pagó, también en la tienda que no devuelve dinero
    var conVale = pagado && typeof C.crearVale === 'function' && !C.rutaSinPlan('vales');
    var modo = !(nota && nota.nota === 'devolucion') ? 'cambio' : !(pagado && sinDinero) ? 'dinero' : conVale ? 'vale' : 'cambio';
    // Lo que dice la nota ya viene elegido: qué trajo y qué se llevó
    if (nota && nota.linea != null && v.lineas[nota.linea] && v.lineas[nota.linea].cant - (devPorLinea[nota.linea] || 0) > 0) {
      cant[nota.linea] = 1;
      if (nota.a) nueva[nota.linea] = nota.a;
    }
    // Los medios con que puede devolver: efectivo y los que usó el cliente
    var mediosDev = ['efectivo'].concat(v.cobros.filter(function (c) { return c.monto > 0 && c.medio !== 'efectivo'; }).map(function (c) { return c.medio; }))
      .filter(function (x, i, arr) { return arr.indexOf(x) === i; });
    // Otra talla o color del mismo producto, al mismo precio y con stock en la sede
    function otras(l) {
      var p = C.producto(l.p);
      return C.variantes(p).filter(function (x) { return x.clave !== l.v && C.stockVar(p, x.clave, v.sede) > 0 && C.precioVar(p, x.clave) === C.precioVar(p, l.v); });
    }
    // Lo que vale lo devuelto: el precio menos la parte del descuento de la línea (RF-REV-03)
    function neto(l, c) { return Math.round((c * l.precio - (l.desc || 0) * c / l.cant) * 100) / 100; }
    function monto() { return cant.reduce(function (a, c, k) { return a + neto(v.lineas[k], c); }, 0); }
    function aDevolver() { return Math.min(monto(), cobrado); }
    // Ola 2: al devolver, la nota de crédito sale sola a SUNAT
    function notaSunat(si) { return si && C.necesitaNota && C.necesitaNota(v) ? '<p class="campo__nota o2-con">' + C.ic('file-minus', 'ic-16') + '<span>Se emite una nota de crédito por ' + C.soles(monto()) + ' y se envía sola a SUNAT.</span></p>' : ''; }
    var panel = C.panel({
      titulo: nota ? 'Completar la nota' : 'Devolver o cambiar',
      html: (nota ? bandaNota(nota) : '') + (fuera ? '<p class="aviso">' + C.ic('clock', 'ic-16') + '<span>Esta venta es del ' + C.fecha(v.fecha) + ': pasó el plazo de ' + C.cuenta(plazo, 'día', 'días') + ' para cambios. ' +
          (pideFuera ? 'Puede seguir ' + e(comoRegla('cambio-fuera-plazo')) + '.' : 'Puede seguir: queda anotado en la venta.') + '</span></p>' : '') +
        '<p class="medio">Elija qué trae el cliente. Vuelve al stock de la sede ' + e(C.sede(v.sede).nombre) + '.</p>' +
        '<div class="tarjeta-plana lista-simple">' + v.lineas.map(function (l, i) {
          var p = C.producto(l.p), max = l.cant - (devPorLinea[i] || 0);
          // Propuesta: el recargo por la tarjeta (pdv.js) no es algo que el cliente traiga: no sale aquí
          if (l.cargo || (p && p.servicio)) return '';
          return '<div style="display:flex;gap:12px;align-items:center;padding:12px 16px">' + C.mini(p) + '<span class="prod__texto" style="flex:1"><b>' + e(p.nombre) + '</b><span>' + e(C.etiquetaVariante(p, l.v)) + (max < l.cant ? ', ya trajeron ' + (l.cant - max) : '') + '</span></span>' +
            (max > 0 ? '<div class="paso"><button data-d="-1" data-i="' + i + '" aria-label="Uno menos">' + C.ic('minus', 'ic-16') + '</button><input readonly value="' + cant[i] + '" data-ci="' + i + '" aria-label="Cuántos trae"><button data-d="1" data-i="' + i + '" aria-label="Uno más">' + C.ic('plus', 'ic-16') + '</button></div>' : '<span class="suave chico">Ya volvió</span>') + '</div>';
        }).join('') + '</div>' +
        '<div class="campo"><span class="campo__rotulo" id="r-dev">¿Qué se lleva el cliente?</span><div class="segmento segmento-ancho" role="radiogroup" aria-labelledby="r-dev">' +
          '<button type="button" role="radio" aria-checked="' + (modo === 'cambio') + '" data-modo="cambio">Otra talla o color</button>' +
          (pagado && sinDinero ? '' : '<button type="button" role="radio" aria-checked="' + (modo === 'dinero') + '" data-modo="dinero">' + (pagado ? 'Su dinero' : 'Nada: baja lo que debe') + '</button>') +
          (conVale ? '<button type="button" role="radio" aria-checked="' + (modo === 'vale') + '" data-modo="vale">Un vale</button>' : '') + '</div>' +
          (pagado && sinDinero ? '<p class="campo__nota">Su tienda no devuelve dinero: el cliente se lleva otra prenda' + (conVale ? ' o un vale' : '') + '. Lo cambia el dueño en «Reglas de su tienda».</p>' : '') + '</div>' +
        '<div id="dev-modo" class="bloque"></div>' +
        '<div class="campo"><label for="motivo-dev">Motivo</label><select class="control" id="motivo-dev">' + D.motivosDevolucion.map(function (m) { return '<option>' + e(m) + '</option>'; }).join('') + '</select></div>',
      pie: '<button class="btn btn-principal" id="ok-dev" aria-disabled="true">Elija qué trae</button>',
      alMontar: function (el) {
        function pintar() {
          var m = monto(), elegidas = cant.some(function (c) { return c > 0; }), ok = el.querySelector('#ok-dev'), html = '', listo = elegidas;
          if (modo === 'cambio') {
            html = cant.map(function (c, i) {
              if (!c) return '';
              var l = v.lineas[i], p = C.producto(l.p), ops = otras(l);
              if (!ops.length) { listo = false; return '<p class="estado aviso">' + C.ic('alert') + '<span>No hay otra talla o color de ' + e(p.nombre) + ' en esta sede.</span></p>'; }
              if (!nueva[i] || !ops.some(function (x) { return x.clave === nueva[i]; })) nueva[i] = ops[0].clave;
              return '<div class="campo"><label for="nv-' + i + '">' + e(p.nombre) + ': se lleva</label><select class="control" id="nv-' + i + '" data-nv="' + i + '">' + ops.map(function (x) {
                return '<option value="' + e(x.clave) + '"' + (x.clave === nueva[i] ? ' selected' : '') + '>' + e(C.etiquetaVariante(p, x.clave)) + ', quedan ' + C.stockVar(p, x.clave, v.sede) + '</option>';
              }).join('') + '</select></div>';
            }).join('') + (elegidas ? '<p class="campo__nota">Mismo precio: no se cobra ni se devuelve nada. Si quiere otra prenda de distinto precio, ' + (conVale ? 'dele un vale por esta y úselo al venderle la otra.' : 'devuelva aquí y véndala aparte.') + '</p>' : '');
            ok.innerHTML = listo ? C.ic('arrow-down-up') + 'Hacer el cambio' : 'Elija qué trae';
          } else if (modo === 'vale') {
            var vl = aDevolver();
            html = elegidas ? '<p class="medio">Le da un vale por ' + C.soles(vl) + '. No sale dinero de la caja: lo usa en otra compra hasta el ' + C.fecha(C.dia(C.regla('vale-vigencia'))) + '.</p>' +
              (m > cobrado + 0.005 ? '<p class="campo__nota">El vale es por ' + C.soles(vl) + ', lo que le pagó. El resto, ' + C.soles(m - vl) + ', baja de lo que debe.</p>' : '') + notaSunat(true) : '';
            ok.innerHTML = elegidas ? C.ic('ticket') + 'Darle un vale de ' + C.soles(vl) : 'Elija qué trae';
          } else if (pagado) {
            var dev = aDevolver();
            html = '<div class="campo"><label for="medio-dev">¿Cómo le devuelve el dinero?</label><select class="control" id="medio-dev">' + mediosDev.map(function (x) {
              return '<option value="' + x + '">' + (x === 'efectivo' ? 'En efectivo, de la caja' : 'Por ' + e(C.medio(x).nombre)) + '</option>'; }).join('') + '</select>' +
              (m > cobrado + 0.005 ? '<p class="campo__nota">Le devuelve ' + C.soles(dev) + ', lo que le pagó. El resto, ' + C.soles(m - dev) + ', baja de lo que debe.</p>' : '') + '</div>' +
              (pidePermiso('devolver-dinero') ? '<p class="aviso info">' + C.ic('key-round', 'ic-16') + '<span>Devolver dinero se hace ' + e(comoRegla('devolver-dinero')) + '.</span></p>' : '') + notaSunat(elegidas);
            ok.innerHTML = elegidas ? C.ic('undo') + 'Devolver ' + C.soles(dev) : 'Elija qué trae';
          } else {
            html = elegidas ? '<p class="medio">Lo que debe baja ' + C.soles(m) + '.</p>' + notaSunat(true) : '';
            ok.innerHTML = elegidas ? C.ic('undo') + 'Devolver ' + C.cuenta(cant.reduce(function (a, c) { return a + c; }, 0), 'prenda', 'prendas') : 'Elija qué trae';
          }
          el.querySelector('#dev-modo').innerHTML = html;
          ok.setAttribute('aria-disabled', String(!listo));
          el.querySelectorAll('[data-nv]').forEach(function (s) { s.addEventListener('change', function () { nueva[+s.dataset.nv] = s.value; }); });
        }
        el.addEventListener('click', function (ev) {
          var r = ev.target.closest('[data-modo]');
          if (r) {
            modo = r.dataset.modo;
            el.querySelectorAll('[data-modo]').forEach(function (x) { x.setAttribute('aria-checked', String(x === r)); });
            var mot = el.querySelector('#motivo-dev'); if (modo === 'cambio') mot.selectedIndex = 0; else if (mot.selectedIndex === 0) mot.selectedIndex = 2;
            pintar(); return;
          }
          var b = ev.target.closest('[data-d]'); if (!b) return;
          var i = +b.dataset.i, max = v.lineas[i].cant - (devPorLinea[i] || 0);
          cant[i] = Math.max(0, Math.min(max, cant[i] + +b.dataset.d));
          el.querySelector('[data-ci="' + i + '"]').value = cant[i];
          pintar();
        });
        el.querySelector('#ok-dev').addEventListener('click', function () {
          if (this.getAttribute('aria-disabled') === 'true') return;
          var motivo = el.querySelector('#motivo-dev').value, medio = el.querySelector('#medio-dev') ? el.querySelector('#medio-dev').value : 'efectivo';
          var pasos = [];
          if (fuera) pasos.push({ accion: 'aceptar un cambio fuera de plazo', regla: 'cambio-fuera-plazo' });
          if (modo === 'dinero' && pagado && aDevolver() > 0) pasos.push({ accion: 'devolver ' + C.soles(aDevolver()), regla: 'devolver-dinero' });
          enCadena(pasos, function (autorizo, por) { aplicar(motivo, medio, autorizo, por); });
        });
        if (modo === 'dinero') el.querySelector('#motivo-dev').selectedIndex = 2;
        pintar();
      }
    });
    // «autorizo» es la última persona que autorizó, para lo que guarda un solo nombre (el vale, la nota sin internet y
    // la nota de crédito). «por» dice quién autorizó cada cosa, para el historial de la venta
    function aplicar(motivo, medio, autorizo, por) {
      var antes = C.copia(v), stockAntes = {}, prendas = 0, total = 0, f = C.ahora();
      var resolverAntes = C.copia(C.E.porResolver || []), resueltosAntes = C.copia(C.E.resueltos || []);
      var guardarStock = function (p, clave) { var k = p.id + '#' + clave; if (!(k in stockAntes)) stockAntes[k] = C.copia(p.stock[clave] || {}); };
      cant.forEach(function (c, i) {
        if (!c) return;
        var l = v.lineas[i], p = C.producto(l.p);
        guardarStock(p, l.v);
        if (p.stock[l.v]) p.stock[l.v][v.sede] = (p.stock[l.v][v.sede] || 0) + c;
        if (modo === 'cambio') {
          guardarStock(p, nueva[i]);
          if (p.stock[nueva[i]]) p.stock[nueva[i]][v.sede] = (p.stock[nueva[i]][v.sede] || 0) - c;
          (v.cambios = v.cambios || []).push({ linea: i, cant: c, a: nueva[i], motivo: motivo, fecha: f });
          v.historial.push({ fecha: f, texto: 'Cambió ' + c + ' ' + p.nombre + ' de ' + C.etiquetaVariante(p, l.v) + ' por ' + C.etiquetaVariante(p, nueva[i]), quien: C.E.sesion.persona });
        } else {
          v.devoluciones.push({ linea: i, cant: c, monto: neto(l, c), motivo: motivo, fecha: f });
          total += neto(l, c);
        }
        prendas += c;
      });
      // Nunca se devuelve más de lo cobrado (RF-REV-03): el resto baja el saldo
      var dinero = modo === 'dinero' ? Math.min(total, cobrado) : 0;
      if (dinero > 0) v.cobros.push({ medio: medio, monto: -dinero, fecha: f, tipo: 'devolucion' });
      // Con vale (RF-REV-02): lo pagado queda como saldo del cliente, el vale se enlaza en el cobro
      var vale = modo === 'vale' && C.crearVale && Math.min(total, cobrado) > 0.004
        ? C.crearVale({ cliente: v.cliente, monto: Math.min(total, cobrado), origen: { tipo: 'devolucion', ref: v.id, motivo: motivo, autorizo: autorizo || null } }) : null;
      if (vale) v.cobros.push({ medio: 'vale', monto: -vale.monto, fecha: f, tipo: 'devolucion', vale: vale.id });
      if (modo !== 'cambio') v.historial.push({ fecha: f, texto: 'Devolvieron ' + C.cuenta(prendas, 'prenda', 'prendas') + ': ' + motivo.toLowerCase() + (dinero ? '. Se devolvió ' + C.soles(dinero) + (medio === 'efectivo' ? ' en efectivo' : ' por ' + C.medio(medio).nombre) : '') +
        (vale ? '. Se dio el vale ' + vale.codigo + ' por ' + C.soles(vale.monto) : ''), quien: C.E.sesion.persona });
      // Cada autorización con su persona: quién aceptó el cambio fuera de plazo y quién autorizó devolver el dinero. Lo
      // que no pidió nada (EX-27) no nombra a nadie
      var autPlazo = por['cambio-fuera-plazo'], autDinero = por['devolver-dinero'];
      if (fuera) v.historial.push({ fecha: f, texto: 'Fuera del plazo de ' + C.cuenta(plazo, 'día', 'días') + (autPlazo ? ', autorizado por ' + C.persona(autPlazo).nombre : ''), quien: C.E.sesion.persona });
      if (autDinero) v.historial.push({ fecha: f, texto: 'La devolución de dinero la autorizó ' + C.persona(autDinero).nombre, quien: C.E.sesion.persona });
      if (nota) {
        v.historial.push({ fecha: f, texto: 'Completó la nota que anotó ' + C.persona(nota.quien).nombre + ' sin internet, ' + C.diaHora(nota.fecha).toLowerCase(), quien: C.E.sesion.persona });
        cerrarNota(nota, modo === 'cambio' ? 'Completada como cambio' : 'Completada como devolución', autorizo);
      }
      // Ola 2: lo devuelto de un comprobante electrónico sale con su nota de crédito
      var nc = null;
      if (modo !== 'cambio' && total > 0 && C.emitirNota && C.necesitaNota(antes)) {
        var todo = v.lineas.every(function (l, i) { return (v.devoluciones || []).filter(function (d) { return d.linea === i; }).reduce(function (a, d) { return a + d.cant; }, 0) >= l.cant; });
        nc = C.emitirNota({ venta: v, uso: todo ? 'devolucion-total' : 'devolucion', monto: total, detalle: motivo, autorizo: autorizo,
          lineas: cant.map(function (c, i) { return c ? { linea: i, cant: c, monto: neto(v.lineas[i], c) } : null; }).filter(Boolean),
          dinero: dinero > 0 ? { medio: medio, monto: dinero } : vale ? { medio: 'vale', monto: vale.monto, vale: vale.id } : null, deuda: total - dinero - (vale ? vale.monto : 0) });
      }
      C.guardar(); C.cerrarTodo(); C.resolver();
      C.aviso((nota ? 'Nota completada. ' : '') + (modo === 'cambio' ? 'Cambio hecho. El stock ya se movió.' : dinero ? 'Devolución de ' + C.soles(dinero) + ' anotada. El stock ya volvió.' : vale ? 'Se dio el vale ' + vale.codigo + ' por ' + C.soles(vale.monto) + '. El stock ya volvió.' : 'Devolución anotada. El stock ya volvió.') +
        (nc ? ' Se emitió la nota de crédito ' + nc.id + '.' : ''), { icono: vale ? 'ticket' : 'undo', boton: 'Deshacer', fn: function () {
        // Ola 2: si la nota de crédito ya salió a SUNAT, la devolución ya no se deshace
        if (nc && !C.quitarNota(nc.id)) { if (C.yaSalioASunat) C.yaSalioASunat(); return; }
        Object.keys(stockAntes).forEach(function (k) { var parts = k.split('#'); C.producto(parts[0]).stock[parts[1]] = stockAntes[k]; });
        var idx = C.E.ventas.indexOf(v); C.E.ventas[idx] = antes;
        if (nota) { C.E.porResolver = resolverAntes; C.E.resueltos = resueltosAntes; }
        // El vale no se borra: queda anulado, con el porqué en su historial
        var vx = vale && C.vale && C.vale(vale.id);
        if (vx) { vx.situacion = 'anulado'; vx.historial.push({ fecha: C.ahora(), texto: 'Se anuló: deshicieron la devolución de la venta ' + v.id, quien: C.E.sesion.persona }); }
        C.guardar(); C.resolver();
      } });
    }
    return panel;
  }

  /* ---------- Corregir cómo le pagaron (RF-REV-05) ----------
     El cobro mal anotado no se borra: queda su reemplazo enlazado, y la caja
     muestra el dinero donde de verdad entró. */
  function abrirCorregirCobro(v) {
    var lista = v.cobros.map(function (c, i) { return { c: c, i: i }; }).filter(function (x) { return x.c.monto > 0 && !x.c.corregido && !x.c.tipo; });
    var elegido = lista.length ? lista[0].i : null, medio = null, op = '';
    C.panel({
      titulo: 'Corregir cómo le pagaron',
      html: '<p class="medio">Por ejemplo, un pago por Yape que se anotó como efectivo. La venta no cambia: queda el cobro corregido, con su nombre y su hora.</p>' +
        '<div class="campo"><span class="campo__rotulo" id="r-cc">¿Qué cobro corrige?</span><div class="opciones" role="radiogroup" aria-labelledby="r-cc">' + lista.map(function (x) {
          return '<button type="button" class="opcion opcion-alta" role="radio" aria-checked="' + (x.i === elegido) + '" data-cc="' + x.i + '">' + C.ic(C.medio(x.c.medio).icono) + '<span>' + e(C.medio(x.c.medio).nombre) + '<br><b class="num">' + C.soles(x.c.monto) + '</b></span></button>';
        }).join('') + '</div></div>' +
        '<div id="cc-medio" class="bloque"></div>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="ok-cc">Corregir el cobro</button>',
      alMontar: function (el) {
        function pintar() {
          var c = v.cobros[elegido], ops = D.medios.filter(function (m) { return m.id !== c.medio; });
          if (!medio || medio === c.medio) medio = ops[0].id;
          el.querySelector('#cc-medio').innerHTML = '<div class="campo"><label for="cc-nuevo">¿Con qué le pagaron de verdad?</label><select class="control" id="cc-nuevo">' + ops.map(function (m) {
              return '<option value="' + m.id + '"' + (m.id === medio ? ' selected' : '') + '>' + e(m.nombre) + '</option>'; }).join('') + '</select></div>' +
            (C.medio(medio).operacion ? '<div class="campo"><label for="cc-op">Número de operación</label><input class="control mono" id="cc-op" inputmode="numeric" maxlength="12" value="' + e(op) + '"><div class="campo__msg" id="cc-op-msg" aria-live="polite"></div></div>' : '') +
            '<p class="campo__nota">' + C.soles(c.monto) + ' salen de ' + e(C.lugar(C.lugarDe(c.medio, v.sede)).nombre) + ' y entran a ' + e(C.lugar(C.lugarDe(medio, v.sede)).nombre) + '. Si la caja ya se cerró, el cambio cae en la caja abierta y se explica en su cierre.</p>';
          el.querySelector('#cc-nuevo').addEventListener('change', function () { medio = this.value; pintar(); });
          var o = el.querySelector('#cc-op'); if (o) o.addEventListener('input', function () { op = o.value.replace(/\D/g, ''); o.value = op; });
        }
        el.addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-cc]'); if (!b) return;
          elegido = +b.dataset.cc;
          el.querySelectorAll('[data-cc]').forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); });
          pintar();
        });
        el.querySelector('#ok-cc').addEventListener('click', function () {
          var c = v.cobros[elegido], f = C.ahora();
          if (C.medio(medio).operacion) {
            var usada = C.E.ventas.find(function (x) { return x.cobros.some(function (k) { return k.medio === medio && k.operacion === op; }); });
            var msg = !/^\d{4,12}$/.test(op) ? 'Escriba el número de operación que sale en el aviso del pago.' : usada ? 'Ese número ya se usó en la venta ' + usada.id + '.' : '';
            var inp = el.querySelector('#cc-op'); inp.setAttribute('aria-invalid', String(!!msg));
            el.querySelector('#cc-op-msg').innerHTML = msg ? '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(msg) + '</span></p>' : '';
            if (msg) { inp.focus(); return; }
          }
          var antes = C.copia(v);
          // Propuesta: si el cobro corregido llevaba comisión de tarjeta, el que lo corrige la devuelve; si no, nada
          var kc = C.comisionDeCobro ? C.comisionDeCobro(c) : null, quita = { medio: c.medio, monto: -c.monto, fecha: f, tipo: 'reemplazo' };
          if (kc) { quita.comision = kc.tasa; if (kc.cliente) quita.comisionCliente = true; } else if (C.medio(c.medio).comision) quita.comision = 0;
          c.corregido = true;
          v.cobros.push(quita);
          v.cobros.push(sellarComision(Object.assign({ medio: medio, monto: c.monto, fecha: f, tipo: 'reemplazo' }, C.medio(medio).operacion ? { operacion: op } : {})));
          v.historial.push({ fecha: f, texto: 'Corrigió un cobro de ' + C.soles(c.monto) + ': no fue ' + C.medio(c.medio).nombre.toLowerCase() + ', fue ' + C.medio(medio).nombre.toLowerCase() + (op ? ', operación ' + op : ''), quien: C.E.sesion.persona });
          C.guardar(); C.cerrarTodo(); C.resolver();
          C.aviso('Cobro corregido. Su dinero ya figura donde entró.', { icono: 'refresh', boton: 'Deshacer', fn: function () { var idx = C.E.ventas.indexOf(v); C.E.ventas[idx] = antes; C.guardar(); C.resolver(); } });
        });
        if (elegido != null) pintar();
      }
    });
  }

  /* Ola 2: si el comprobante electrónico vale ante SUNAT, se pregunta si el
     cliente se lo llevó. Si no se lo llevó y está en plazo, se da de baja; si
     se lo llevó, sale una nota de crédito por lo que queda. */
  function abrirAnular(v, nota, o) {
    o = o || {};
    // Si ya se devolvió todo, no queda nada que corregir ante SUNAT
    var sunat = !!C.necesitaNota && C.necesitaNota(v) && C.totalVenta(v) - C.devuelto(v) > 0.005, baja = sunat && C.puedeDarDeBaja(v), entrego = o.entrego === 'no' && baja ? 'no' : 'si';
    var tipo = C.tipoComp(v.comp).nombre.toLowerCase();
    // Ola 3: lo pagado con un vale vuelve a su saldo; solo el resto se devuelve en dinero
    var conVale = C.anularUsoVale ? v.cobros.reduce(function (a, c) { return a + (c.vale && c.monto > 0 ? c.monto : 0); }, 0) : 0, enDinero = C.cobrado(v) - conVale;
    function textoSunat() {
      if (entrego === 'no' && baja) return 'Se da de baja la ' + tipo + ' ante SUNAT' + ((D.bajaPorLista || []).indexOf(v.comp) >= 0 ? ', en la lista del día que sale a las ' + D.resumenHora : ', en unos segundos') + '. Así no queda como venta.';
      return 'Se emite una nota de crédito por ' + C.soles(C.totalVenta(v) - C.devuelto(v)) + ' y se envía sola a SUNAT.' + (entrego === 'no' ? ' La ' + tipo + ' ya no se puede dar de baja: pasó el plazo o ya tiene una nota.' : '');
    }
    C.panel({
      titulo: 'Anular la venta ' + v.id,
      html: (nota ? bandaNota(nota) : '') + '<p class="medio">La venta queda en la lista como anulada y no cuenta en sus reportes. El stock vuelve a la sede ' + e(C.sede(v.sede).nombre) + '.</p>' +
        (enDinero > 0.005 ? '<p class="aviso">' + C.ic('alert', 'ic-16') + '<span>Ya le pagaron ' + C.soles(enDinero) + '. Devuelva el dinero al cliente.</span></p>' : '') +
        (conVale > 0.005 ? '<p class="aviso info">' + C.ic('ticket', 'ic-16') + '<span>Lo que pagó con vale, ' + C.soles(conVale) + ', vuelve al saldo del vale.</span></p>' : '') +
        (sunat ? '<div class="campo"><span class="campo__rotulo" id="r-entrego">¿El cliente se llevó la ' + e(tipo) + '?</span><div class="segmento segmento-ancho" role="radiogroup" aria-labelledby="r-entrego">' +
            '<button type="button" role="radio" aria-checked="' + (entrego === 'si') + '" data-entrego="si">Sí, se la llevó</button>' +
            '<button type="button" role="radio" aria-checked="' + (entrego === 'no') + '" data-entrego="no">No, no se la llevó</button></div>' +
            '<p class="campo__nota" id="anular-sunat">' + e(textoSunat()) + '</p></div>'
          : C.tipoComp(v.comp).electronico ? ''
          : v.comp === 'talonario' ? '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Anote también la anulación en su talonario' + (v.talonario ? ', en la boleta ' + e(v.talonario) : '') + '.</span></p>' : '') +
        (pidePermiso('anular') ? '<p class="suave chico">Anular se hace ' + e(comoRegla('anular')) + ', según las reglas de su tienda.</p>' : '') +
        '<div class="campo"><label for="motivo-anular">Motivo</label><input class="control" id="motivo-anular" data-foco placeholder="Por ejemplo: se cobró dos veces" value="' + e(nota ? nota.datos.motivo || '' : '') + '"></div>',
      pie: '<button class="btn btn-principal" data-accion="anular-ok" data-id="' + e(v.id) + '"' + (nota ? ' data-nota="' + e(nota.id) + '"' : '') + ' data-entrego="' + entrego + '">' + C.ic('ban') + 'Anular la venta</button>',
      alMontar: function (el) {
        el.addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-entrego][role="radio"]'); if (!b) return;
          entrego = b.dataset.entrego;
          el.querySelectorAll('[data-entrego][role="radio"]').forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); });
          el.querySelector('#anular-sunat').textContent = textoSunat();
          el.querySelector('[data-accion="anular-ok"]').dataset.entrego = entrego;
        });
      }
    });
  }
  C.abrirAnular = abrirAnular;
  C.acciones['anular-ok'] = function (el) {
    var v = C.venta(el.dataset.id), motivo = document.getElementById('motivo-anular').value.trim(), entrego = el.dataset.entrego;
    if (!motivo) { var i = document.getElementById('motivo-anular'); i.setAttribute('aria-invalid', 'true'); i.focus(); i.placeholder = 'Escriba por qué la anula'; return; }
    var nota = el.dataset.nota ? (C.E.porResolver || []).find(function (k) { return k.id === el.dataset.nota; }) : null;
    autorizarSiHace({ accion: 'anular la venta ' + v.id, regla: 'anular', alOk: function (autorizo) {
      var antes = C.copia(v), stockAntes = {}, resolverAntes = C.copia(C.E.porResolver || []), resueltosAntes = C.copia(C.E.resueltos || []);
      v.anulada = true; v.anuladaEl = C.ahora();
      v.lineas.forEach(function (l) { var p = C.producto(l.p); stockAntes[l.p + '#' + l.v] = C.copia(p.stock[l.v] || {}); if (p.stock[l.v]) p.stock[l.v][v.sede] = (p.stock[l.v][v.sede] || 0) + l.cant; });
      v.historial.push({ fecha: C.ahora(), texto: 'Anulada: ' + motivo + (autorizo ? '. Autorizó ' + C.persona(autorizo).nombre : ''), quien: C.E.sesion.persona });
      if (nota) cerrarNota(nota, 'Completada como anulación', autorizo);
      // Ola 2: la nota de crédito o la baja ante SUNAT, según si el cliente se llevó el comprobante
      var sunat = C.sunatAlAnular ? C.sunatAlAnular(v, entrego, motivo, autorizo) : null;
      // Ola 3: lo que se pagó con un vale vuelve a su saldo (las funciones son de tienda.js)
      var conVale = v.cobros.filter(function (c) { return c.vale && c.monto > 0; }).map(function (c) { return c.vale; }).filter(function (x, i, a) { return a.indexOf(x) === i; });
      if (C.anularUsoVale) conVale.forEach(function (id) { C.anularUsoVale(id, v.id); });
      C.guardar(); C.cerrarTodo(); C.resolver();
      C.aviso((nota ? 'Nota completada. ' : '') + 'La venta ' + v.id + ' quedó anulada.' + (sunat ? ' ' + sunat.texto : '') +
        (conVale.length && C.anularUsoVale ? (conVale.length === 1 ? ' El saldo del vale volvió.' : ' El saldo de los vales volvió.') : ''), { icono: 'ban', boton: 'Deshacer', fn: function () {
        // Ola 2: si la nota o la baja ya salieron a SUNAT, la anulación ya no se deshace
        if (sunat && sunat.deshacer() === false) { if (C.yaSalioASunat) C.yaSalioASunat(); return; }
        Object.keys(stockAntes).forEach(function (k) { var parts = k.split('#'); C.producto(parts[0]).stock[parts[1]] = stockAntes[k]; });
        var idx = C.E.ventas.indexOf(v); C.E.ventas[idx] = antes;
        if (nota) { C.E.porResolver = resolverAntes; C.E.resueltos = resueltosAntes; }
        if (C.reponerUsoVale) conVale.forEach(function (id) { C.reponerUsoVale(id, v.id); });
        C.guardar(); C.resolver();
      } });
    } });
  };

  /* ======================== Por entregar (propuesta) ========================
     Una venta pagada que el cliente recoge otro día. La prenda ya salió del
     stock al vender, así que el punto de venta no la ofrece; queda guardada en
     la sede hasta que la recojan. La ficha dice cuándo viene, con una nota, y al
     entregarla, quién la entregó. «Ventas hechas» las junta en «Por entregar» y
     el Inicio avisa de las que pasaron su día. Las separaciones con adelanto
     (tienda.js) son otra cosa: la prenda sigue en el stock y se aparta con
     C.reservado. Esa función no sirve aquí: contaría otra vez lo que ya salió. */
  var PE_V = 1;
  function pendiente(v) { return !!(v && v.porEntregar && v.porEntregar.situacion === 'pendiente' && !v.anulada && unidades(v) > 0); }
  function porEntregar() { sembrarPE(); return C.E.ventas.filter(pendiente); }
  // «hoy», «mañana», «ayer» o «el 7 de diciembre»
  function diaTxt(ms) { var n = C.diasHasta(ms); return n === 0 ? 'hoy' : n === 1 ? 'mañana' : n === -1 ? 'ayer' : 'el ' + C.diaMes(ms); }
  // Las prendas que quedan por entregar: lo devuelto ya no se entrega, y la línea de la comisión (pdv.js) no es una prenda
  function unidades(v, pid, clave) {
    var dev = {};
    (v.devoluciones || []).forEach(function (d) { dev[d.linea] = (dev[d.linea] || 0) + d.cant; });
    return v.lineas.reduce(function (a, l, i) {
      var cuenta = !l.cargo && (pid == null || (l.p === pid && (clave == null || l.v === clave)));
      return a + (cuenta ? Math.max(0, l.cant - (dev[i] || 0)) : 0);
    }, 0);
  }
  // Las de ejemplo se eligen por regla entre las ventas pagadas de un cliente con nombre, una sola vez
  function sembrarPE() {
    var E = C.E;
    if (!E || E.porEntregarV === PE_V) return;
    var sirve = function (v, x) {
      var d = C.diasHasta(v.fecha);
      return !v.anulada && !v.porEntregar && v.sede === x.sede && v.cliente !== 'publico' && d >= x.desde && d <= x.hasta &&
        !(v.devoluciones || []).length && C.cobrado(v) > 0.005 && !(C.porCobrar(v) > 0.005);
    };
    var recientes = E.ventas.slice().sort(function (a, b) { return b.fecha - a.fecha; }), usados = [];
    // Cada ejemplo con otro cliente, si lo hay
    D.porEntregarEjemplos.forEach(function (x) {
      var v = recientes.find(function (k) { return sirve(k, x) && usados.indexOf(k.cliente) < 0; }) || recientes.find(function (k) { return sirve(k, x); });
      if (!v) return;
      usados.push(v.cliente);
      var desde = v.fecha + 240000;
      v.porEntregar = { situacion: 'pendiente', desde: desde, quien: v.vendedor, vuelve: C.dia(x.vuelve[0], x.vuelve[1]), nota: x.nota };
      v.historial.push({ fecha: desde, texto: 'Queda por entregar: viene el ' + C.diaMes(v.porEntregar.vuelve) + '. ' + x.nota, quien: v.vendedor });
    });
    E.porEntregarV = PE_V;
    C.guardar();
  }
  // Cuántas prendas de un producto (y de una talla y color, si se dice) están vendidas y esperan en
  // una sede. Para el conteo y el punto de venta: no son para vender ni se cuentan como stock
  C.porEntregarDe = function (p, clave, sede) {
    var pid = typeof p === 'string' ? p : p.id;
    return porEntregar().reduce(function (a, v) { return sede && sede !== 'todas' && v.sede !== sede ? a : a + unidades(v, pid, clave); }, 0);
  };
  // Para el Inicio: lo que ya pasó su día, en las sedes de quien entrega. Mismo molde que los demás módulos
  C.avisosPorEntregar = function () {
    if (!C.yoPuedo('vender')) return [];
    var m = C.miembro(C.E.sesion.persona);
    var tarde = porEntregar().filter(function (v) { return (!m || m.sedes === 'todas' || m.sedes.indexOf(v.sede) >= 0) && C.diasHasta(v.porEntregar.vuelve) < 0; })
      .sort(function (a, b) { return a.porEntregar.vuelve - b.porEntregar.vuelve; });
    if (!tarde.length) return [];
    var v = tarde[0], cli = C.cliente(v.cliente).nombre;
    if (tarde.length === 1) return [{ id: 'por-entregar-' + v.id, tono: 'aviso', icono: 'package', titulo: 'Falta entregar la compra de ' + cli,
      texto: 'Debía venir ' + diaTxt(v.porEntregar.vuelve) + '. Está pagada y guardada en ' + C.sede(v.sede).nombre + '.', ruta: 'venta-' + v.id, boton: 'Ver la venta' }];
    return [{ id: 'por-entregar', tono: 'aviso', icono: 'package', titulo: C.numero(tarde.length) + ' compras pagadas siguen sin recoger',
      texto: 'Ya pasó el día en que iban a venir. La primera es de ' + cli + '.', ruta: 'ventas-por-entregar', boton: 'Ver cuáles' }];
  };
  // En la lista: debajo del estado de la venta
  function entregaEstado(v) {
    if (!pendiente(v)) return '';
    var tarde = C.diasHasta(v.porEntregar.vuelve) < 0;
    return '<span class="dv-pe">' + C.estadoHTML(tarde ? { t: 'Por entregar: debía venir ' + diaTxt(v.porEntregar.vuelve), tono: 'aviso', ic: 'package' }
      : { t: 'Por entregar: viene ' + diaTxt(v.porEntregar.vuelve), tono: 'neutro', ic: 'package' }) + '</span>';
  }
  // En la ficha: lo que falta entregar, arriba; lo ya entregado, después de los cobros
  function entregaHTML(v) {
    var pe = v.porEntregar;
    if (!pe) return '';
    if (pe.situacion === 'entregada') {
      return '<section class="tarjeta bloque dv-entrega" aria-labelledby="t-entrega"><h2 id="t-entrega">Entrega</h2>' +
        '<p>' + C.estadoHTML({ t: 'Lo recogió ' + (pe.recogio || C.cliente(v.cliente).nombre) + ', ' + C.diaHora(pe.fecha).toLowerCase(), tono: 'ok', ic: 'package-check' }) + '</p>' +
        '<p class="suave chico">Entregó ' + e(C.persona(pe.entrego).nombre) + '. Quedó por entregar desde el ' + C.diaMes(pe.desde) + '.</p></section>';
    }
    if (!pendiente(v)) return '';
    var u = unidades(v), tarde = C.diasHasta(pe.vuelve) < 0, sede = C.sede(v.sede).nombre;
    return '<section class="tarjeta bloque dv-entrega" aria-labelledby="t-entrega"><div class="bloque__enc"><h2 id="t-entrega">Por entregar</h2><span class="etiqueta">Propuesta</span></div>' +
      '<p>' + C.estadoHTML(tarde ? { t: 'Debía venir ' + diaTxt(pe.vuelve), tono: 'aviso', ic: 'alert' } : { t: 'Viene ' + diaTxt(pe.vuelve), tono: 'neutro', ic: 'calendar' }) + '</p>' +
      '<p class="medio chico">' + (u === 1 ? 'Está pagada. La prenda ya salió del stock y queda guardada en ' + e(sede) + '.' : 'Está pagada. Las ' + C.numero(u) + ' prendas ya salieron del stock y quedan guardadas en ' + e(sede) + '.') +
        ' Lo dejó ' + e(C.persona(pe.quien).corto) + ' ' + diaTxt(pe.desde) + '.</p>' +
      (pe.nota ? '<p class="chico dv-entrega__nota">' + C.ic('message', 'ic-16') + '<span>' + e(pe.nota) + '</span></p>' : '') +
      '<div class="botones"><button class="btn btn-principal" data-accion="pe-recogio" data-id="' + e(v.id) + '">' + C.ic('package-check') + 'Ya lo recogió</button>' +
        '<button class="btn btn-2" data-accion="pe-fecha" data-id="' + e(v.id) + '">' + C.ic('calendar') + 'Cambiar el día</button></div></section>';
  }
  // Se puede dejar por entregar lo pagado que todavía tiene prendas y no se entregó antes
  function puedeDejar(v) { return !v.anulada && !v.porEntregar && unidades(v) > 0 && C.cobrado(v) > 0.005 && !(C.porCobrar(v) > 0.005); }
  function iso(ms) { var d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function deIso(s, hh) { var p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2], hh || 12, 0).getTime(); }
  // Dejarla por entregar o cambiar el día: el mismo panel. Lo que cambia queda en el historial
  function abrirPorEntregar(v) {
    var pe = v.porEntregar, cambia = pendiente(v), vuelve = cambia ? pe.vuelve : C.dia(D.porEntregarDefecto);
    var min = iso(C.dia(0)), max = iso(C.dia(D.porEntregarMaxDias));
    var plazo = function (n) { return n === 0 ? 'Hoy' : n === 1 ? 'Mañana' : 'En ' + n + ' días'; };
    C.panel({
      titulo: cambia ? 'Cambiar el día en que viene' : 'Queda por entregar',
      html: (cambia ? '' : '<p class="medio">La venta ya está pagada y la prenda salió del stock. Queda guardada en ' + e(C.sede(v.sede).nombre) + ' hasta que la recojan. <span class="etiqueta">Propuesta</span></p>') +
        '<div class="campo"><span class="campo__rotulo" id="pe-r-dia">¿Cuándo viene ' + e(v.cliente === 'publico' ? 'el cliente' : C.cliente(v.cliente).nombre.split(' ')[0]) + '?</span>' +
          '<div class="chips" role="group" aria-labelledby="pe-r-dia">' + D.porEntregarPlazos.map(function (n) {
            return '<button type="button" class="chip" aria-pressed="' + (iso(C.dia(n)) === iso(vuelve)) + '" data-pe-dias="' + n + '">' + plazo(n) + '</button>';
          }).join('') + '</div>' +
          '<label class="oculto" for="pe-dia">Otro día</label><input class="control control-auto" type="date" id="pe-dia" min="' + min + '" max="' + max + '" value="' + iso(vuelve) + '"><div id="pe-error"></div></div>' +
        '<div class="campo"><label for="pe-nota">Nota (si quiere)</label><input class="control" id="pe-nota" autocomplete="off" value="' + e(cambia ? pe.nota || '' : '') + '" placeholder="Por ejemplo: lo recoge su hermana"></div>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="pe-ok">' + C.ic('package') + (cambia ? 'Guardar el día' : 'Dejar por entregar') + '</button>',
      alMontar: function (el) {
        var dia = el.querySelector('#pe-dia');
        function marcar() { el.querySelectorAll('[data-pe-dias]').forEach(function (b) { b.setAttribute('aria-pressed', String(iso(C.dia(+b.dataset.peDias)) === dia.value)); }); }
        el.addEventListener('click', function (ev) { var b = ev.target.closest('[data-pe-dias]'); if (b) { dia.value = iso(C.dia(+b.dataset.peDias)); marcar(); } });
        dia.addEventListener('input', marcar);
        el.querySelector('#pe-ok').addEventListener('click', function () {
          var s = dia.value, nota = el.querySelector('#pe-nota').value.trim(), malo = !/^\d{4}-\d{2}-\d{2}$/.test(s) || s < min || s > max;
          if (malo) {
            el.querySelector('#pe-error').innerHTML = '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>Elija un día de hoy a ' + C.cuenta(D.porEntregarMaxDias, 'día', 'días') + ' más.</span></p>';
            dia.setAttribute('aria-invalid', 'true'); dia.focus(); return;
          }
          var yo = C.E.sesion.persona, f = C.ahora(), antes = pe ? C.copia(pe) : null, n = v.historial.length, cuando = deIso(s, 12);
          v.porEntregar = cambia ? Object.assign({}, pe, { vuelve: cuando, nota: nota }) : { situacion: 'pendiente', desde: f, quien: yo, vuelve: cuando, nota: nota };
          v.historial.push({ fecha: f, texto: (cambia ? 'Cambió el día en que viene a recoger: el ' : 'Queda por entregar: viene el ') + C.diaMes(cuando) + (nota ? '. ' + nota : ''), quien: yo });
          C.guardar(); C.cerrarTodo(); C.resolver();
          C.aviso((cambia ? 'Guardó el día: viene ' : 'Queda por entregar. Viene ') + diaTxt(cuando) + '.', { icono: 'package', boton: 'Deshacer', fn: function () {
            if (antes) v.porEntregar = antes; else delete v.porEntregar;
            v.historial.length = n; C.guardar(); C.resolver();
          } });
        });
      }
    });
  }
  // «Ya lo recogió»: quién la entregó (alguien que vende en esa sede) y, si no fue el cliente, quién vino
  function abrirRecogio(v) {
    var gente = C.E.equipo.filter(function (m) { return m.situacion === 'activa' && C.puede(m.rol, 'vender') && (m.sedes === 'todas' || m.sedes.indexOf(v.sede) >= 0); });
    var yo = gente.some(function (m) { return m.id === C.E.sesion.persona; }) ? C.E.sesion.persona : (gente[0] || {}).id, u = unidades(v);
    C.panel({
      titulo: 'Ya lo recogió',
      html: '<p class="medio">Entregue ' + (u === 1 ? 'la prenda' : 'las ' + C.numero(u) + ' prendas') + ' de la venta <span class="mono">' + e(v.id) + '</span>. La venta ya está pagada: no se cobra nada.</p>' +
        '<div class="campo"><label for="pe-entrego">¿Quién lo entregó?</label><select class="control" id="pe-entrego">' + gente.map(function (m) {
          return '<option value="' + e(m.id) + '"' + (m.id === yo ? ' selected' : '') + '>' + e(C.persona(m.id).nombre) + '</option>'; }).join('') + '</select></div>' +
        '<div class="campo"><label for="pe-quien">¿Quién vino? (si no fue ' + e(v.cliente === 'publico' ? 'el cliente' : C.cliente(v.cliente).nombre.split(' ')[0]) + ')</label><input class="control" id="pe-quien" autocomplete="off" placeholder="Por ejemplo: su hermana Ana"></div>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="pe-entregar">' + C.ic('package-check') + 'Ya lo recogió</button>',
      alMontar: function (el) {
        el.querySelector('#pe-entregar').addEventListener('click', function () {
          var q = el.querySelector('#pe-entrego').value, vino = el.querySelector('#pe-quien').value.trim(), f = C.ahora(), antes = C.copia(v.porEntregar), n = v.historial.length;
          v.porEntregar = Object.assign({}, v.porEntregar, { situacion: 'entregada', fecha: f, entrego: q, recogio: vino });
          v.historial.push({ fecha: f, texto: 'Lo recogió ' + (vino || C.cliente(v.cliente).nombre) + '. Entregó ' + C.persona(q).nombre, quien: C.E.sesion.persona });
          C.guardar(); C.cerrarTodo(); C.resolver();
          C.aviso('Quedó entregada. Lo anotamos en la venta.', { icono: 'package-check', boton: 'Deshacer', fn: function () { v.porEntregar = antes; v.historial.length = n; C.guardar(); C.resolver(); } });
        });
      }
    });
  }
  Object.assign(C.acciones, {
    'pe-fecha': function (el) { var v = C.venta(el.dataset.id); if (v) abrirPorEntregar(v); },
    'pe-recogio': function (el) { var v = C.venta(el.dataset.id); if (v) abrirRecogio(v); }
  });
  // Lo entrega quien vende: el núcleo quita el botón a quien no puede
  Object.assign(D.permisosAcciones, { 'pe-fecha': 'vender', 'pe-recogio': 'vender' });
  // Lo demás de la venta que cambia algo también es de quien vende: enviar el comprobante, anular y completar
  // lo anotado sin internet. El contador solo lee. Imprimir no cambia nada y no pide permiso
  Object.assign(D.permisosAcciones, { 'whatsapp-venta': 'vender', 'enviar-comprobante': 'vender', 'anular-ok': 'vender', 'completar-nota': 'vender' });
  // Para el punto de venta: al terminar una venta pagada, dejarla por entregar. Dice si abrió el panel
  C.abrirPorEntregar = function (id) {
    var v = C.venta(id);
    if (!v || !puedeDejar(v) || !C.puedeAccion('pe-fecha')) return false;
    if (C.sinRed()) { C.aviso('Sin internet no se deja por entregar. Hágalo desde la venta cuando vuelva.', { icono: 'wifi-off' }); return false; }
    abrirPorEntregar(v);
    return true;
  };
  // «#ventas-por-entregar»: la lista con ese filtro, para el Inicio y el buscador
  C.ruta('ventas-por-entregar', function () {
    Object.assign(C.E.filtros.ventas, { guardado: 'porentregar', q: '', estado: 'todos', medio: 'todos', vendedor: 'todos', pagina: 1 });
    C.guardar();
    C.rutas['ventas']();
  });
})();
