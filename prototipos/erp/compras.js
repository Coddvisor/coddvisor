/* Coddvisor ERP, maqueta: compras.
   La lista, la compra nueva (la cuadrícula de tallas por colores, el costo y lo
   que gana con cada prenda) y la ficha de cada compra: pagar y confirmar lo que
   llegó. Aquí vive también la cuadrícula, que usa productos.
   Ola 1, RF-CAT-09: el costo se escribe por prenda o por el total del lote, y antes
   de sumar al stock se ve cómo queda el costo de cada prenda.
   Ola 4: la pestaña de importaciones, la importación y los pagos a proveedores. */

(function () {
  'use strict';
  var C = window.C, e = C.e, D = window.MAQUETA;
  var DIA = 86400000;

  /* ======================== La cuadrícula de talla por color ======================== */
  // El color va en las filas y la talla en las columnas: así se lee una guía de remisión.
  function ejesMatriz(p) {
    var ejes = p.ejes || [];
    if (!ejes.length) return { filas: null, cols: null };
    if (ejes.length === 1) return C.atributo(ejes[0].a).tipo === 'color' ? { filas: 0, cols: null } : { filas: null, cols: 0 };
    var iColor = ejes.findIndex(function (x) { return C.atributo(x.a).tipo === 'color'; });
    var f = iColor >= 0 ? iColor : 1;
    return { filas: f, cols: f === 0 ? 1 : 0 };
  }
  // o: { p, valor(clave), entrada, attrs, leer, celda(clave, n, etiqueta, fila, columna), totales, decimal, placeholder, formato(n) }
  C.matriz = function (o) {
    var p = o.p, ax = ejesMatriz(p), nEjes = (p.ejes || []).length;
    var ver = function (v) { return v ? e(o.formato ? o.formato(v) : v) : ''; };
    var modo = o.decimal ? 'decimal' : 'numeric', marca = e(o.placeholder != null ? o.placeholder : '0');
    if (!nEjes) {
      var v0 = o.valor('') || 0;
      if (o.celda) return '<div class="matriz-unica">' + o.celda('', v0, p.nombre, 0, 0) + '</div>';
      if (o.leer) return '<p class="medio">Cantidad: <b class="num peso" style="color:var(--tinta)">' + C.numero(v0) + '</b></p>';
      return '<div class="campo matriz-unica"><label>' + e(o.etiqueta || 'Cantidad') + '</label><input class="celda-input' + (v0 ? ' lleno' : '') + '" inputmode="' + modo + '" autocomplete="off" value="' + ver(v0) + '" placeholder="' + marca + '" aria-label="Cantidad de ' + e(p.nombre) + '" data-entrada="' + o.entrada + '" data-clave="" data-f="0" data-c="0" ' + (o.attrs || '') + '></div>';
    }
    var filas = ax.filas == null ? [null] : p.ejes[ax.filas].v;
    var cols = ax.cols == null ? [null] : p.ejes[ax.cols].v;
    var aF = ax.filas == null ? null : p.ejes[ax.filas].a, aC = ax.cols == null ? null : p.ejes[ax.cols].a;
    function clave(fv, cv) {
      var vals = [];
      if (ax.filas != null) vals[ax.filas] = fv;
      if (ax.cols != null) vals[ax.cols] = cv;
      return vals.join('|');
    }
    var conTotF = o.totales !== false && cols.length > 1, conTotC = o.totales !== false && filas.length > 1;
    var sumF = filas.map(function () { return 0; }), sumC = cols.map(function () { return 0; }), sumT = 0;
    var cuerpo = filas.map(function (fv, i) {
      return '<tr><th scope="row">' + (fv == null ? 'Cantidad' : '<span class="color-fila">' + C.valorHTML(aF, fv) + '</span>') + '</th>' + cols.map(function (cv, j) {
        var k = clave(fv, cv), v = o.valor(k) || 0;
        sumF[i] += v; sumC[j] += v; sumT += v;
        var etq = [fv != null ? C.valor(aF, fv).nombre : null, cv != null ? (C.atributo(aC).tipo === 'color' ? '' : 'talla ') + C.valor(aC, cv).nombre : null].filter(Boolean).join(', ');
        var dentro;
        if (o.celda) dentro = o.celda(k, v, etq, i, j);
        else if (o.leer) dentro = v ? '<span class="num">' + (o.formato ? ver(v) : C.numero(v)) + '</span>' : '<span class="celda-off">' + (o.formato ? marca : '0') + '</span>';
        else dentro = '<input class="celda-input' + (v ? ' lleno' : '') + '" inputmode="' + modo + '" autocomplete="off" value="' + ver(v) + '" placeholder="' + marca + '" aria-label="' + e(etq) + '" data-entrada="' + o.entrada + '" data-clave="' + e(k) + '" data-f="' + i + '" data-c="' + j + '" ' + (o.attrs || '') + '>';
        return '<td>' + dentro + '</td>';
      }).join('') + (conTotF ? '<td class="total num" data-tf="' + i + '">' + C.numero(sumF[i]) + '</td>' : '') + '</tr>';
    }).join('');
    var esquina = [aF ? C.atributo(aF).nombre : null, aC ? C.atributo(aC).nombre : null].filter(Boolean).map(function (t, i) { return i ? t.charAt(0).toLowerCase() + t.slice(1) : t; }).join(' y ');
    var cabeza = '<thead><tr><th scope="col">' + e(esquina) + '</th>' +
      cols.map(function (cv) { return '<th scope="col">' + (cv == null ? 'Cantidad' : e(C.valor(aC, cv).nombre)) + '</th>'; }).join('') +
      (conTotF ? '<th scope="col" class="total">Total</th>' : '') + '</tr></thead>';
    var pie = conTotC ? '<tfoot><tr><th scope="row">Total</th>' + cols.map(function (cv, j) {
      return '<td class="total num" data-tc="' + j + '">' + C.numero(sumC[j]) + '</td>';
    }).join('') + (conTotF ? '<td class="total num" data-tt>' + C.numero(sumT) + '</td>' : '') + '</tr></tfoot>' : '';
    return '<div class="matriz-caja"><table class="matriz">' + cabeza + '<tbody>' + cuerpo + '</tbody>' + pie + '</table></div>';
  };
  // Los totales se rehacen al escribir, sin volver a pintar la tabla (no se pierde el foco)
  C.sumarMatriz = function (tabla) {
    if (!tabla) return;
    var f = {}, c = {}, t = 0;
    tabla.querySelectorAll('.celda-input').forEach(function (i) {
      var n = parseInt(i.value, 10) || 0;
      f[i.dataset.f] = (f[i.dataset.f] || 0) + n; c[i.dataset.c] = (c[i.dataset.c] || 0) + n; t += n;
    });
    tabla.querySelectorAll('[data-tf]').forEach(function (x) { x.textContent = C.numero(f[x.dataset.tf] || 0); });
    tabla.querySelectorAll('[data-tc]').forEach(function (x) { x.textContent = C.numero(c[x.dataset.tc] || 0); });
    tabla.querySelectorAll('[data-tt]').forEach(function (x) { x.textContent = C.numero(t); });
  };
  C.leerCelda = function (el) {
    var v = el.value.replace(/\D/g, '').slice(0, 4);
    if (v !== el.value) el.value = v;
    var n = parseInt(v, 10) || 0;
    el.classList.toggle('lleno', n > 0);
    return n;
  };
  // Flechas y Enter para moverse entre casillas, como en una hoja de cálculo
  document.addEventListener('keydown', function (ev) {
    var el = ev.target;
    if (!el.classList || !el.classList.contains('celda-input') || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    var t = el.closest('table');
    if (!t) return;
    var f = +el.dataset.f, c = +el.dataset.c, df = 0, dc = 0;
    if (ev.key === 'ArrowDown' || ev.key === 'Enter') df = 1;
    else if (ev.key === 'ArrowUp') df = -1;
    else if (ev.key === 'ArrowRight' && el.selectionEnd === el.value.length) dc = 1;
    else if (ev.key === 'ArrowLeft' && el.selectionStart === 0) dc = -1;
    else return;
    var sig = t.querySelector('.celda-input[data-f="' + (f + df) + '"][data-c="' + (c + dc) + '"]');
    if (sig) { ev.preventDefault(); sig.focus(); sig.select(); }
  });

  C.costoPromedio = function (p, nuevas, costo) {
    var hay = C.stockTotal(p);
    if (hay <= 0 || !(p.costo > 0)) return costo;
    return Math.round((hay * p.costo + nuevas * costo) / (hay + nuevas) * 100) / 100;
  };

  /* ======================== La lista ======================== */
  var GUARDADOS = [['todas', 'Todas'], ['porpagar', 'Por pagar'], ['porrecibir', 'Por recibir'], ['mes', 'Últimos 30 días'], ['pagadas', 'Pagadas']];
  function pasa(c, g) {
    if (g === 'porpagar') return C.porPagar(c) > 0;
    if (g === 'porrecibir') return c.ingreso === 'pendiente' && !c.anulada;
    if (g === 'mes') return C.diasHasta(c.fecha) >= -30;
    if (g === 'pagadas') return !c.anulada && C.porPagar(c) <= 0;
    return true;
  }
  function filtradas() {
    var f = C.E.filtros.compras;
    return C.E.compras.filter(function (c) {
      if (!pasa(c, f.guardado)) return false;
      if (f.q) {
        var t = C.proveedor(c.prov).nombre + ' ' + c.serie + ' ' + c.lineas.map(function (l) { return C.producto(l.p).nombre; }).join(' ');
        if (!C.coincide(t, f.q)) return false;
      }
      return true;
    }).sort(function (a, b) { return b.fecha - a.fecha; });
  }
  function textoProductos(c) {
    var n = c.lineas.length;
    return C.producto(c.lineas[0].p).nombre + (n > 1 ? ' y ' + (n - 1) + ' más' : '');
  }
  // Una importación tiene su propia ficha
  function rutaCompra(c) { return (c && c.importada ? 'importacion-' : 'compra-') + (c ? c.id : ''); }
  function comprobante(c) {
    return e(c.comp) + (c.serie ? ' <span class="mono">' + e(c.serie) + '</span>' : '');
  }

  /* Las importaciones tienen su pestaña dentro de Compras (ola 4), con su lista y su botón.
     Qué función del plan la abre lo dice D.funcionesPlan para «importacion-». Lo que el plan de hoy
     no trae no aparece (cambio del 8-dic-2026): sin esa función, o con su módulo apagado, Compras
     queda sin pestañas y las importaciones que ya registró siguen en su lista, como filas sin
     enlace. Los planes se comparan solo en Ajustes, «Su plan». */
  var vistaLista = 'compras';
  function abreImportar() { return C.abre('importacion-nueva'); }
  /* Cada fila lleva a la ficha de su compra o de su importación. La importación que el plan de hoy no
     trae queda como dato: se ve con lo que costó y cómo va, sin enlace, sin clic y sin aspecto de enlace */
  function abreCompra(c) { return C.abre(rutaCompra(c)); }
  function filaCompra(c) { return abreCompra(c) ? '<tr class="clic" data-accion="abrir-compra" data-id="' + e(c.id) + '">' : '<tr>'; }
  function nombreCompra(c, nombre) { return abreCompra(c) ? '<a class="fila-enlace" href="#' + rutaCompra(c) + '">' + nombre + '</a>' : '<b class="peso">' + nombre + '</b>'; }
  function filaMovil(c, dentro) { return abreCompra(c) ? '<a class="fila-movil" href="#' + rutaCompra(c) + '">' + dentro + '</a>' : '<div class="fila-movil">' + dentro + '</div>'; }
  // Registrar, copiar o anular una compra lo hace quien ingresa mercadería. Los demás ven la lista
  function puedeComprar() { return C.puedeComprar(); }
  function sinPermisoComprar(titulo) {
    var d = C.permisoDef(D.permisoComprar);
    C.pantalla({ titulo: titulo, activo: 'compras', html: '<div class="pagina">' + C.encabezado({ volver: ['compras', 'Compras'], titulo: titulo }) +
      '<div class="tarjeta-plana">' + C.vacio({ icono: 'lock', titulo: 'Esto no está en su rol', texto: 'Lo hace quien tiene el permiso «' + (d ? d.t : '') + '». Si ve que algo se está acabando, avíselo a quien hace las compras.',
        boton: !C.rutaSinPermiso('compras') ? '<a class="btn btn-2" href="#compras">Ver compras</a>'
          : C.puedePedirMercaderia() ? '<a class="btn btn-2" href="#pedidos-internos">Pedidos de su equipo</a>' : '' }) + '</div></div>' });
  }
  function guardados() { return GUARDADOS.filter(function (g) { return C.vePagos() || (g[0] !== 'porpagar' && g[0] !== 'pagadas'); }); }
  // Sin importaciones no hay pestañas: una sola no se elige
  function pestanasLista() {
    return abreImportar() ? C.pestanas('compras', [['compras', 'Compras'], ['importaciones', 'Importaciones']], vistaLista) : '';
  }
  /* Compras hechas no lleva «…» (EX-22): Confección y Consignación ya son filas de Compras en el menú, al lado,
     y «Registrar importación» es el botón ámbar de la pestaña Importaciones */
  // «Ver vencimientos» lleva a «Usted debe» solo si el plan la trae y el rol la abre. Lo que debe se ve igual
  function verVencimientos() { return C.abre('pagos-proveedores') ? '<a class="enlace cifra__enlace" href="#pagos-proveedores">Ver vencimientos</a>' : ''; }
  function importaciones() {
    var q = C.E.filtros.compras.q;
    return C.E.compras.filter(function (c) {
      return c.importada && (!q || C.coincide(C.proveedor(c.prov).nombre + ' ' + c.serie + ' ' + c.lineas.map(function (l) { return C.producto(l.p).nombre; }).join(' '), q));
    }).sort(function (a, b) { return b.fecha - a.fecha; });
  }
  // Dónde está la mercadería de una importación, con las etapas de D.importacion
  function estadoImportacion(c) {
    if (c.anulada) return { t: 'Anulada', tono: 'neutro', ic: 'ban' };
    var I = D.importacion, et = I.etapas.find(function (x) { return x.id === c.etapa; }) || I.etapas[0], pend = c.ingreso === 'pendiente';
    return { t: et.t + (pend && c.llega ? ', ' + minus(C.cuando(c.llega, 'Llega', 'Debió llegar')) : ''), tono: pend ? 'neutro' : 'ok', ic: et.ic };
  }
  function pintar() { if (vistaLista === 'importaciones') pintarImportaciones(); else pintarLista(); }

  C.ruta('compras', function () {
    var f = C.E.filtros.compras, conImp = abreImportar();
    if (!C.vePagos() && (f.guardado === 'porpagar' || f.guardado === 'pagadas')) f.guardado = 'todas';
    // La pestaña que quedó elegida vuelve a «Compras» si hoy no hay importaciones (por ejemplo, terminó la prueba gratis)
    if (!conImp && vistaLista === 'importaciones') vistaLista = 'compras';
    var imp = vistaLista === 'importaciones';
    var html = '<div class="pagina">' +
      // El título es el nombre de su fila del menú, «Compras hechas» (EX-22). Lo que debe se paga en Dinero, «Usted debe»
      C.encabezado({ titulo: 'Compras hechas', acciones:
        '<button class="btn btn-2" data-accion="exportar-compras">' + C.ic('download') + 'Exportar</button>' +
        (C.abre('pagos-proveedores') ? '<a class="btn btn-2" href="#pagos-proveedores">' + C.ic('wallet') + 'Ver lo que debe</a>' : '') +
        (!puedeComprar() ? '' : imp ? '<a class="btn btn-principal" href="#importacion-nueva">' + C.ic('plus') + 'Registrar importación</a>'
          : '<a class="btn btn-principal" href="#compra-nueva">' + C.ic('plus') + 'Registrar compra</a>') }) +
      pestanasLista() +
      (imp ? '' : '<div class="chips chips-desliza" id="compras-chips" role="group" aria-label="Filtros guardados"></div>') +
      '<div class="filtros"><div class="campo"><label for="fc-q">' + (imp ? 'Buscar en importaciones' : 'Buscar en compras') + '</label><div class="control-ico">' + C.ic('search') +
        '<input class="control" id="fc-q" data-entrada="f-compras" value="' + e(f.q) + '" placeholder="' + (imp ? 'Proveedor, factura o producto' : 'Proveedor, comprobante o producto') + '"></div></div></div>' +
      '<div id="compras-res" class="bloque"' + (conImp ? ' role="tabpanel"' : '') + '></div>' +
    '</div>';
    C.pantalla({ titulo: imp ? 'Compras hechas: importaciones' : 'Compras hechas', activo: 'compras', html: html });
    pintar();
  });

  function pintarImportaciones() {
    var lista = importaciones(), q = C.E.filtros.compras.q, ver = C.yoPuedo('ver-ganancia');
    var vivas = C.E.compras.filter(function (c) { return c.importada && !c.anulada; }), ids = vivas.map(function (c) { return c.id; });
    var camino = vivas.filter(function (c) { return c.ingreso === 'pendiente'; });
    // Lo que falta pagar de una importación: al proveedor, el flete, los impuestos y los gastos
    var debe = sumar(C.deudasProveedores().filter(function (d) { var p = d.clave.split(':'); return (p[0] === 'compra' || p[0] === 'cargo') && ids.indexOf(p[1]) >= 0; }), function (d) { return d.monto; });
    var cont = document.getElementById('compras-res');
    if (!vivas.length && !lista.length && !q) {
      cont.innerHTML = '<div class="tabla-caja">' + C.vacio({ icono: 'globe', titulo: 'Todavía no registra importaciones',
        texto: 'Registre lo que compra fuera del país con su flete, sus impuestos y sus gastos, y vea cuánto le cuesta cada prenda puesta en su tienda.',
        boton: puedeComprar() ? '<a class="btn btn-2" href="#importacion-nueva">' + C.ic('plus') + 'Registrar importación</a>' : '' }) + '</div>';
      return;
    }
    var html = '<section class="cifras" aria-label="Resumen">' +
      '<div class="cifra"><span class="rotulo">En camino</span><b>' + C.cuenta(camino.length, 'importación', 'importaciones') + '</b></div>' +
      '<div class="cifra"><span class="rotulo">Por recibir</span><b>' + C.prendas(sumar(camino, C.prendasCompra)) + '</b></div>' +
      (C.vePagos() ? '<div class="cifra"><span class="rotulo">Falta pagar</span><b>' + C.soles(debe) + '</b>' + verVencimientos() + '</div>' : '') +
      (ver ? '<div class="cifra"><span class="rotulo">Puesto en su tienda</span><b>' + C.soles(sumar(vivas, function (c) { return C.costoImportacion(c).total; })) + '</b></div>' : '') +
    '</section>';
    if (!lista.length) {
      cont.innerHTML = html + '<div class="tabla-caja">' + C.vacio({ icono: 'search', titulo: 'No hay importaciones con «' + q + '»', texto: 'Revise cómo lo escribió.',
        boton: '<button class="btn btn-2" data-accion="quitar-filtros-compras">' + C.ic('x') + 'Quitar la búsqueda</button>' }) + '</div>';
      return;
    }
    // Quien ve costos ve lo que cuesta puesta en su tienda; quien no, lo que dice la factura
    var monto = function (c) { var k = C.costoImportacion(c); return ver ? C.soles(k.total) : e(usd(k.fobUsd)); };
    html += '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr>' +
      '<th>Proveedor</th><th>Fecha</th><th>Productos</th><th class="der">Prendas</th><th class="der">' + (ver ? 'Puesto en su tienda' : 'En fábrica') + '</th><th>Dónde está</th></tr></thead><tbody>' +
      lista.map(function (c) {
        var prov = C.proveedor(c.prov);
        return filaCompra(c) +
          '<td><div class="doble">' + nombreCompra(c, e(prov.nombre)) + '<span>' + comprobante(c) + (prov.pais ? ', ' + e(prov.pais) : '') + '</span></div></td>' +
          '<td class="num" style="font-size:var(--t-small)">' + C.fecha(c.fecha) + '</td>' +
          '<td>' + e(textoProductos(c)) + '</td>' +
          '<td class="der num">' + C.numero(C.prendasCompra(c)) + '</td>' +
          '<td class="der num peso">' + monto(c) + '</td>' +
          '<td style="min-width:200px">' + C.estadoHTML(estadoImportacion(c)) + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="filas">' + lista.map(function (c) {
        return filaMovil(c, '<b class="fila-movil__titulo">' + e(C.proveedor(c.prov).nombre) + '</b><b class="fila-movil__monto num">' + monto(c) + '</b>' +
          '<span class="fila-movil__estado">' + C.estadoHTML(estadoImportacion(c)) + '</span><span class="fila-movil__meta suave chico">' + C.fecha(c.fecha) + ', ' + C.prendas(C.prendasCompra(c)) + '</span>');
      }).join('') + '</div>' +
      '<div class="paginas"><span>' + C.cuenta(lista.length, 'importación', 'importaciones') + '</span></div>' +
    '</div>';
    cont.innerHTML = html;
  }

  function pintarLista() {
    var f = C.E.filtros.compras, lista = filtradas();
    var cuenta = function (g) { return C.E.compras.filter(function (c) { return pasa(c, g); }).length; };
    document.getElementById('compras-chips').innerHTML =
      guardados().map(function (g) {
        var n = g[0] === 'porpagar' || g[0] === 'porrecibir' ? cuenta(g[0]) : 0;
        return '<button class="chip" aria-pressed="' + (f.guardado === g[0]) + '" data-accion="guardado-compras" data-valor="' + g[0] + '">' + e(g[1]) +
          (n ? '<span class="cuenta">' + n + '</span>' : '') + '</button>';
      }).join('');
    var vivas = lista.filter(function (c) { return !c.anulada; });
    var suma = function (fn, arr) { return (arr || vivas).reduce(function (a, c) { return a + fn(c); }, 0); };
    var recibir = suma(C.prendasCompra, vivas.filter(function (c) { return c.ingreso === 'pendiente'; }));
    var html = '<section class="cifras" aria-label="Resumen">' +
      '<div class="cifra"><span class="rotulo">Total comprado</span><b>' + C.soles(suma(C.totalCompra)) + '</b></div>' +
      '<div class="cifra"><span class="rotulo">Prendas</span><b>' + C.numero(suma(C.prendasCompra)) + '</b></div>' +
      (C.vePagos() ? '<div class="cifra"><span class="rotulo">Falta pagar</span><b>' + C.soles(suma(C.porPagar)) + '</b>' + verVencimientos() + '</div>' : '') +
      '<div class="cifra"><span class="rotulo">Por recibir</span><b>' + C.numero(recibir) + (recibir === 1 ? ' prenda' : ' prendas') + '</b></div>' +
    '</section>';
    if (!lista.length) {
      html += '<div class="tabla-caja">' + C.vacio({ icono: 'search', titulo: 'No hay compras con estos filtros', texto: 'Quite el filtro para ver todas sus compras.',
        boton: '<button class="btn btn-2" data-accion="quitar-filtros-compras">' + C.ic('x') + 'Quitar filtros</button>' }) + '</div>';
      document.getElementById('compras-res').innerHTML = html;
      return;
    }
    html += '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr>' +
      '<th>Proveedor</th><th>Fecha</th><th>Productos</th><th class="der">Prendas</th><th class="der">Total</th><th>Estado</th></tr></thead><tbody>' +
      lista.map(function (c) {
        return filaCompra(c) +
          '<td><div class="doble">' + nombreCompra(c, e(C.proveedor(c.prov).nombre)) + '<span>' + comprobante(c) + (c.importada ? ', importada' : '') + '</span></div></td>' +
          '<td class="num" style="font-size:var(--t-small)">' + C.fecha(c.fecha) + '</td>' +
          '<td>' + e(textoProductos(c)) + '</td>' +
          '<td class="der num">' + C.numero(C.prendasCompra(c)) + '</td>' +
          '<td class="der num peso">' + C.soles(C.totalCompra(c)) + '</td>' +
          '<td style="min-width:200px">' + C.estadoHTML(C.estadoCompra(c)) + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="filas">' + lista.map(function (c) {
        return filaMovil(c, '<b class="fila-movil__titulo">' + e(C.proveedor(c.prov).nombre) + '</b><b class="fila-movil__monto num">' + C.soles(C.totalCompra(c)) + '</b>' +
          '<span class="fila-movil__estado">' + C.estadoHTML(C.estadoCompra(c)) + '</span><span class="fila-movil__meta suave chico">' + C.fecha(c.fecha) + ', ' + C.prendas(C.prendasCompra(c)) + (c.importada ? ', importada' : '') + '</span>');
      }).join('') + '</div>' +
      '<div class="paginas"><span>' + C.numero(lista.length) + (lista.length === 1 ? ' compra' : ' compras') + '</span></div>' +
    '</div>';
    document.getElementById('compras-res').innerHTML = html;
  }

  Object.assign(C.acciones, {
    'guardado-compras': function (el) { C.E.filtros.compras.guardado = el.dataset.valor; C.guardar(); pintarLista(); },
    'f-compras': function (el) { C.E.filtros.compras.q = el.value; C.guardar(); pintar(); },
    // Sin importaciones la pestaña no sale; si algo la pide igual, queda la lista de compras
    'pestana-compras': function (v) {
      vistaLista = v === 'importaciones' && !abreImportar() ? 'compras' : v;
      C.resolver();
    },
    'quitar-filtros-compras': function () { C.E.filtros.compras.guardado = 'todas'; C.E.filtros.compras.q = ''; C.guardar(); C.resolver(); },
    'abrir-compra': function (el, ev) {
      var c = C.compra(el.dataset.id);
      if (ev.target.closest('a, button') || !c || !abreCompra(c)) return;
      C.ir(rutaCompra(c));
    },
    'exportar-compras': function () {
      C.aviso('Se armó la hoja con ' + (vistaLista === 'importaciones' ? C.cuenta(importaciones().length, 'importación', 'importaciones') : C.cuenta(filtradas().length, 'compra', 'compras')) + '. En el sistema real se descarga.', { icono: 'download' });
    }
  });

  /* ======================== La compra nueva ======================== */
  function aISO(ms) { var d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function deISO(s) { var p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 10, 30).getTime(); }
  function borrador() {
    var E = C.E;
    if (!E.borradores.compra) E.borradores.compra = { prov: E.borradores.compraProv || '', comp: 'Factura', serie: '', fecha: aISO(C.HOY), pago: 'credito', plazo: 30, medio: 'transferencia', desde: 'banco', lineas: [], llego: 'si', llega: 1, sede: E.sesion.sede };
    delete E.borradores.compraProv;
    return E.borradores.compra;
  }
  // El pedido de reposición se arma sobre este mismo borrador, desde otro archivo
  C.borradorCompra = borrador;
  function prendasB(b) { return b.lineas.reduce(function (a, l) { return a + C.prendasLinea(l); }, 0); }
  function totalB(b) { return b.lineas.reduce(function (a, l) { return a + importeLinea(l); }, 0); }
  function guardado() { if (C.marcarGuardado) C.marcarGuardado(); else C.guardar(); }

  /* ---------- El costo del ingreso (RF-CAT-09) ----------
     El costo se escribe por prenda o por el total del lote. Con el total, el sistema lo reparte
     entre las prendas con los decimales de un costo y la suma da el total exacto: lo que no
     entra parejo se lo llevan las últimas prendas (RNF-INT-03). Antes de sumar al stock, la
     pantalla muestra cómo queda el costo de cada prenda: antes y después. */
  Object.assign(D, {
    // Con cuántos decimales se guarda un costo: un polo de un lote de 30 por S/ 450 cuesta S/ 15.0000
    decimalesCosto: 4
  });
  var fCosto = null;
  function solesCosto(n) {
    if (!fCosto) fCosto = new Intl.NumberFormat(D.idioma, { style: 'currency', currency: D.moneda, minimumFractionDigits: D.decimalesCosto, maximumFractionDigits: D.decimalesCosto });
    return fCosto.format(n || 0);
  }
  // Un costo se muestra con céntimos, y con todos sus decimales solo cuando los céntimos no alcanzan
  function costoTxt(n) { n = n || 0; return Math.abs(n * 100 - Math.round(n * 100)) < 1e-6 ? C.soles(n) : solesCosto(n); }
  // Reparte un total entre n prendas: «bajas» prendas a «base» y «altas» prendas a un paso más
  function repartirLote(total, n) {
    var paso = Math.pow(10, D.decimalesCosto), T = Math.round(total * paso), u = Math.floor(T / n), resto = T - u * n;
    return { base: u / paso, alta: (u + 1) / paso, bajas: n - resto, altas: resto };
  }
  // Lo que suma una línea: el total del lote, si se escribió así, o las prendas por su costo
  function importeLinea(l) { var n = C.prendasLinea(l); return !n ? 0 : l.total != null ? l.total : n * (l.costo || 0); }
  // Si el costo se escribió por el total del lote, el de cada prenda sigue a la cantidad
  function costoAlDia(l) { var n = C.prendasLinea(l); if (l.total != null && n) l.costo = l.total / n; }
  function unidadTxt(l) { return l.total != null && !C.prendasLinea(l) ? '' : costoTxt(l.costo); }
  function loteTxt(l) { var n = C.prendasLinea(l); return l.total != null ? C.soles(l.total) : n && l.costo > 0 ? C.soles(n * l.costo) : ''; }
  function costosAlDia(i) {
    var l = borrador().lineas[i], u = document.getElementById('costo-' + i), t = document.getElementById('lote-' + i);
    if (u) u.value = unidadTxt(l);
    if (t) t.value = loteTxt(l);
  }
  // Cómo cambia el costo de cada producto con lo que entra. filas: [{ p, entran, costo }]
  function cambioCostoHTML(filas) {
    var hay = filas.filter(function (f) { return f.entran > 0 && f.costo > 0; });
    if (!hay.length || !C.yoPuedo('ver-ganancia')) return '';
    return '<div class="bloque c3-apretado"><span class="rotulo">Cómo queda el costo de cada prenda</span>' +
      '<table class="c3-cambio"><thead><tr><th scope="col">Producto</th><th scope="col" class="der">Antes</th><th scope="col" class="der">Después</th></tr></thead><tbody>' +
      hay.map(function (f) {
        var tiene = C.stockTotal(f.p), antes = f.p.costo > 0 ? f.p.costo : null, despues = C.costoPromedio(f.p, f.entran, f.costo), d = antes == null ? 0 : despues - antes;
        var nota = antes == null ? 'Es su primer costo: el de esta compra'
          : Math.abs(d) < 0.005 ? 'Queda igual'
          : (d > 0 ? 'Sube ' : 'Baja ') + C.soles(Math.abs(d)) + (tiene > 0 ? ': se promedia con ' + (tiene === 1 ? 'la prenda' : 'las ' + C.numero(tiene)) + ' que ya tiene' : ': no le queda stock, vale el de esta compra');
        return '<tr><td>' + e(f.p.nombre) + '<span class="suave chico">' + e(nota) + '</span></td>' +
          '<td class="der num">' + (antes == null ? '<span class="suave">Sin costo</span>' : costoTxt(antes)) + '</td><td class="der num peso">' + costoTxt(despues) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }

  // Desde la ficha de un producto: «Comprar más» deja la cuadrícula llena con lo que falta
  C.comprarMas = function (pid) {
    if (!puedeComprar()) { C.ir('compra-nueva'); return; }
    var b = borrador(), p = C.producto(pid);
    var prov = C.proveedores().find(function (x) { return !x.extranjero && !x.taller && (x.vende || []).indexOf(pid) >= 0; });
    if (!b.lineas.length && prov) b.prov = prov.id;
    var l = b.lineas.find(function (x) { return x.p === pid; });
    if (!l) { l = { p: pid, cant: {}, costo: p.costo }; b.lineas.push(l); }
    var n = completar(l, D.reponerHasta, b.sede);
    C.guardar();
    C.ir('compra-nueva');
    setTimeout(function () {
      C.aviso(n ? 'Llenamos lo que falta para tener ' + D.reponerHasta + ' de cada talla y color en ' + C.sede(b.sede).nombre + ': ' + C.prendas(n) + '. Cámbielo si quiere.' : 'Ya tiene ' + D.reponerHasta + ' o más de cada talla y color. Escriba cuántas compró.', { icono: 'grid', ms: 9000 });
    }, 30);
  };
  function completar(l, hasta, sede) {
    var p = C.producto(l.p), n = 0;
    C.variantes(p).forEach(function (v) {
      var falta = Math.max(0, hasta - C.stockVar(p, v.clave, sede));
      if (falta) { l.cant[v.clave] = falta; n += falta; } else delete l.cant[v.clave];
    });
    return n;
  }

  C.ruta('compra-nueva', function () {
    if (!puedeComprar()) { sinPermisoComprar('Registrar compra'); return; }
    var b = borrador();
    var html = '<div class="pagina">' +
      C.encabezado({ volver: ['compras', 'Compras'], titulo: 'Registrar compra',
        bajada: '<span class="guardado" id="guardado">' + C.ic('cloud-check', 'ic-16') + 'Borrador guardado en este equipo</span>' }) +
      '<div class="dos-col"><div class="bloque">' +
        // Propuesta: la compra desde el XML de la factura (más abajo, en este archivo). Sin la función en el plan, no sale
        (tieneXml() ? '<div id="c-xml">' + xmlTiraHTML() + '</div>' : '') +
        '<section class="tarjeta bloque" aria-labelledby="t-prov"><h2 id="t-prov">Proveedor y comprobante</h2>' +
          '<div class="fila-campos">' +
            '<div class="campo"><label for="c-prov">Proveedor</label><select class="control" id="c-prov" data-cambio="compra-campo" data-campo="prov"' + (b.prov ? '' : ' data-foco') + '>' +
              '<option value="">Elija el proveedor</option>' + C.proveedores().filter(function (p) { return !p.extranjero && !p.taller; }).map(function (p) { return '<option value="' + p.id + '"' + (b.prov === p.id ? ' selected' : '') + '>' + e(p.nombre) + '</option>'; }).join('') + '</select></div>' +
            '<div class="campo"><label for="c-fecha">Fecha del comprobante</label><input class="control" type="date" id="c-fecha" data-cambio="compra-campo" data-campo="fecha" value="' + e(b.fecha) + '" max="' + aISO(C.HOY) + '"></div>' +
          '</div>' +
          '<div class="campo"><span class="campo__rotulo" id="r-ccomp">Comprobante</span><div class="segmento segmento-ancho" role="radiogroup" aria-labelledby="r-ccomp" id="seg-ccomp">' +
            D.comprobantesCompra.map(function (c) { return '<button role="radio" aria-checked="' + (b.comp === c) + '" data-accion="compra-comp" data-valor="' + e(c) + '">' + e(c) + '</button>'; }).join('') + '</div>' +
            '<span class="campo__nota">Si le dieron una nota de venta, elija «Sin comprobante»: ante SUNAT no vale. Pídale boleta o factura.</span></div>' +
          '<div class="campo" id="campo-serie"' + (b.comp === 'Sin comprobante' ? ' hidden' : '') + '><label for="c-serie">Serie y número</label>' +
            '<input class="control mono" id="c-serie" data-entrada="compra-campo" data-campo="serie" value="' + e(b.serie) + '" placeholder="F001-000123" autocomplete="off">' +
            '<span class="campo__nota">Tal como aparece arriba, a la derecha del comprobante.</span></div>' +
        '</section>' +
        '<section class="tarjeta bloque" aria-labelledby="t-cprod"><div class="bloque__enc"><h2 id="t-cprod">Qué compró</h2><span class="suave chico solo-compu">Pase de una casilla a otra con las flechas o Enter</span></div>' +
          '<div class="buscador"><div class="control-ico">' + C.ic('search') + '<label class="oculto" for="c-buscar">Busque un producto</label>' +
            '<input class="control" id="c-buscar" autocomplete="off" placeholder="Busque por nombre o código" role="combobox" aria-expanded="false" aria-controls="c-sug"></div><div id="c-sug"></div></div>' +
          '<div id="c-sugeridos"></div>' +
          '<div id="c-lineas" class="bloque" style="gap:24px"></div>' +
        '</section>' +
        '<section class="tarjeta bloque" aria-labelledby="t-cpago"><h2 id="t-cpago">Pago</h2><div id="c-pago" class="bloque"></div></section>' +
        '<section class="tarjeta bloque" aria-labelledby="t-cmerc"><h2 id="t-cmerc">¿Ya tiene la mercadería?</h2><div id="c-llego" class="bloque"></div></section>' +
      '</div><aside class="pegado" id="c-resumen" aria-label="Resumen de la compra"></aside></div>' +
    '</div>' +
    '<div class="pie-doc solo-cel" id="c-pie"></div>';
    C.pantalla({ titulo: 'Registrar compra', activo: 'compras', html: html });
    pintarSugeridos(); pintarLineas(); pintarPago(); pintarLlego(); pintarResumen();
    montarBuscador();
    C.tecla = function (ev) { if ((ev.ctrlKey || ev.metaKey) && ev.key === 'Enter') { ev.preventDefault(); C.acciones['guardar-compra'](); } };
  });

  function pintarSugeridos() {
    var b = borrador(), cont = document.getElementById('c-sugeridos');
    if (!cont) return;
    if (!b.prov) { cont.innerHTML = ''; return; }
    var prov = C.proveedor(b.prov);
    var faltan = prov.vende.filter(function (id) { return !b.lineas.some(function (l) { return l.p === id; }); }).map(C.producto);
    cont.innerHTML = faltan.length ? '<div class="campo"><span class="rotulo">Le suele comprar</span><div class="chips chips-desliza">' + faltan.map(function (p) {
      return '<button class="chip" data-accion="c-agregar" data-id="' + p.id + '">' + C.ic('plus', 'ic-16') + e(p.nombre.split(',')[0]) + '</button>';
    }).join('') + '</div></div>' : '';
  }

  function pintarLineas() {
    var b = borrador(), cont = document.getElementById('c-lineas');
    if (!cont) return;
    if (!b.lineas.length) {
      cont.innerHTML = '<div class="vacio-lineas">' + C.ic('package', 'ic-28') + '<b class="peso" style="color:var(--tinta)">Todavía no hay productos</b><span>Busque el producto y escriba cuántos llegaron de cada talla y color.</span></div>';
      return;
    }
    cont.innerHTML = b.lineas.map(lineaHTML).join('');
  }
  function lineaHTML(l, i) {
    var p = C.producto(l.p);
    return '<article class="compra-linea" data-l="' + i + '">' +
      '<div class="compra-linea__enc c3-enc">' +
        '<div class="prod">' + C.mini(p) + '<span class="prod__texto"><b>' + e(p.nombre) + '</b><span>' + e(C.textoEjes(p)) + ', <span class="mono">' + e(p.codigo) + '</span></span></span></div>' +
        // RF-CAT-09: el costo por prenda o el total del lote. Se escribe uno y el otro se calcula
        '<div class="compra-linea__costo c3-costos">' +
          '<div class="campo"><label for="costo-' + i + '">Costo por prenda</label><input class="control control-monto" id="costo-' + i + '" inputmode="decimal" value="' + e(unidadTxt(l)) + '" placeholder="Se calcula" data-cambio="c-costo" data-l="' + i + '"></div>' +
          '<div class="campo"><label for="lote-' + i + '">O el total del lote</label><input class="control control-monto" id="lote-' + i + '" inputmode="decimal" value="' + e(loteTxt(l)) + '" placeholder="' + e(C.soles(0)) + '" data-cambio="c-lote" data-l="' + i + '"></div>' +
        '</div>' +
        '<button class="btn-ico" data-accion="c-quitar" data-l="' + i + '" aria-label="Quitar ' + e(p.nombre) + '">' + C.ic('x') + '</button>' +
      '</div>' +
      C.matriz({ p: p, valor: function (k) { return l.cant[k]; }, entrada: 'c-cant', attrs: 'data-l="' + i + '"' }) +
      '<div class="compra-linea__pie" id="pie-l-' + i + '">' + pieLinea(l, i) + '</div>' +
    '</article>';
  }
  function pieLinea(l, i) {
    var p = C.producto(l.p), n = C.prendasLinea(l), g = C.ganancia(p.precio, l.costo);
    var cambio = Math.abs((l.costo || 0) - (p.costo || 0)) > 0.005;
    var prom = n && cambio ? C.costoPromedio(p, n, l.costo) : null;
    // Con el total del lote, cómo se reparte cuando no entra parejo (RF-CAT-09)
    var rep = l.total != null && n ? repartirLote(l.total, n) : null;
    return (C.variantes(p).length > 1 ? '<button class="enlace" data-accion="c-llenar" data-l="' + i + '" aria-haspopup="dialog">' + C.ic('grid', 'ic-16') + 'Llenar la cuadrícula</button>' : '') +
      '<span class="compra-linea__datos"><span><span class="suave">Prendas</span> <b class="num">' + C.numero(n) + '</b></span>' +
        '<span><span class="suave">Importe</span> <b class="num">' + C.soles(importeLinea(l)) + '</b></span></span>' +
      (rep && rep.altas ? '<p class="campo__nota compra-linea__gana">El lote se reparte así: ' + C.prendas(rep.bajas) + ' a ' + solesCosto(rep.base) + ' y ' + C.numero(rep.altas) + ' a ' + solesCosto(rep.alta) + '. Suman ' + C.soles(l.total) + ' exactos.</p>' : '') +
      (g ? '<p class="ganancia compra-linea__gana">' + C.ic(g.monto > 0 ? 'trending-up' : 'alert') + '<span>La vende a ' + C.soles(p.precio) + ': ' +
        (g.monto > 0 ? 'gana <b class="num">' + C.soles(g.monto) + '</b> por prenda (' + C.pct(g.pct) + ').' : '<b>le cuesta más de lo que la vende.</b> Revise el precio.') +
        (cambio ? ' Antes le costaba ' + C.soles(p.costo) + (prom != null ? '; con esta compra su costo promedio queda en ' + C.soles(prom) : '') + '.' : '') + '</span></p>' : '');
  }

  function pintarPago() {
    var b = borrador(), cont = document.getElementById('c-pago');
    if (!cont) return;
    var vence = deISO(b.fecha) + b.plazo * DIA;
    cont.innerHTML = '<div class="segmento" role="radiogroup" aria-label="Forma de pago">' +
        '<button role="radio" aria-checked="' + (b.pago === 'credito') + '" data-accion="c-pago" data-valor="credito">Al crédito</button>' +
        '<button role="radio" aria-checked="' + (b.pago === 'contado') + '" data-accion="c-pago" data-valor="contado">Al contado</button></div>' +
      (b.pago === 'credito'
        ? '<div class="campo"><span class="campo__rotulo">¿En cuántos días le paga?</span><div class="chips chips-parejos">' + D.plazos.map(function (n) {
            return '<button class="chip" aria-pressed="' + (b.plazo === n) + '" data-accion="c-plazo" data-valor="' + n + '">' + n + ' días</button>';
          }).join('') + '</div><span class="campo__nota">Vence el ' + C.fecha(vence) + '. Una semana antes aparece en su inicio.</span></div>'
        : '<div class="fila-campos"><div class="campo"><label for="c-medio">¿Cómo pagó?</label><select class="control" id="c-medio" data-cambio="compra-campo" data-campo="medio">' +
            D.medios.map(function (m) { return '<option value="' + m.id + '"' + (b.medio === m.id ? ' selected' : '') + '>' + e(m.nombre) + '</option>'; }).join('') + '</select></div>' +
          '<div class="campo"><label for="c-desde">¿De dónde salió el dinero?</label><select class="control" id="c-desde" data-cambio="compra-campo" data-campo="desde">' +
            D.lugaresDinero.map(function (x) { return '<option value="' + x.id + '"' + (b.desde === x.id ? ' selected' : '') + '>' + e(x.nombre) + ', hay ' + e(C.soles(C.saldoLugar(x.id))) + '</option>'; }).join('') + '</select></div></div>');
  }

  function pintarLlego() {
    var b = borrador(), cont = document.getElementById('c-llego');
    if (!cont) return;
    var op = function (v, i, t, d) {
      return '<button class="opcion opcion-alta" role="radio" aria-checked="' + (b.llego === v) + '" data-accion="c-llego" data-valor="' + v + '">' + C.ic(i) + '<span><b class="peso">' + e(t) + '</b><br><span class="suave chico">' + e(d) + '</span></span></button>';
    };
    cont.innerHTML = '<div class="opciones" role="radiogroup" aria-label="¿Ya tiene la mercadería?" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr))">' +
        op('si', 'package', 'Sí, ya la tengo', 'Se suma al stock al guardar') + op('no', 'truck', 'Todavía no llega', 'La confirma cuando llegue') + '</div>' +
      (b.llego === 'si'
        ? '<div class="campo"><label for="c-sede">¿A qué sede entra?</label><select class="control" id="c-sede" data-cambio="compra-campo" data-campo="sede">' +
            D.sedes.map(function (s) { return '<option value="' + s.id + '"' + (b.sede === s.id ? ' selected' : '') + '>' + e(s.nombre) + '</option>'; }).join('') + '</select></div>'
        : '<div class="campo"><span class="campo__rotulo">¿Cuándo llega?</span><div class="chips">' + [[0, 'Hoy'], [1, 'Mañana'], [3, 'En 3 días'], [7, 'En una semana']].map(function (x) {
            return '<button class="chip" aria-pressed="' + (b.llega === x[0]) + '" data-accion="c-llega" data-valor="' + x[0] + '">' + e(x[1]) + '</button>';
          }).join('') + '</div><span class="campo__nota">El día que llegue, abra la compra, cuente y confirme. Recién ahí se suma al stock.</span></div>');
  }

  function problemaB(b) {
    if (!b.prov) return ['Elija el proveedor.', 'c-prov'];
    if (!b.lineas.length) return ['Agregue lo que compró.', 'c-buscar'];
    if (!prendasB(b)) return ['Escriba cuántas prendas compró.', null];
    var sinCosto = b.lineas.findIndex(function (l) { return C.prendasLinea(l) > 0 && !(l.costo > 0); });
    if (sinCosto >= 0) return ['Escriba el costo por prenda.', 'costo-' + sinCosto];
    if (b.comp !== 'Sin comprobante' && !b.serie.trim()) return ['Escriba la serie y el número del comprobante.', 'c-serie'];
    return null;
  }

  function pintarResumen() {
    var b = borrador(), cont = document.getElementById('c-resumen');
    if (!cont) return;
    var total = totalB(b), n = prendasB(b), prov = b.prov ? C.proveedor(b.prov) : null, prob = problemaB(b);
    // Propuesta: si la compra se llenó con el XML y suma lo mismo, el IGV es el de la factura, al céntimo
    var difXml = b.xml ? Math.abs(total - b.xml.total) >= 0.005 : false, igvXml = b.xml && !difXml && b.comp === 'Factura';
    var igv = igvXml ? b.xml.igv : b.comp === 'Factura' ? total - total / (1 + D.igv) : 0;
    var boton = '<button class="btn btn-principal btn-ancho" data-accion="guardar-compra"' + (prob ? ' aria-disabled="true"' : '') + ' aria-describedby="c-porque">' + C.ic('check') + 'Guardar compra</button>';
    var porque = prob ? '<p class="estado neutro" id="c-porque">' + C.ic('info') + '<span>' + e(prob[0]) + '</span></p>' : '<p class="suave chico solo-compu" id="c-porque">Atajo: <kbd>Ctrl</kbd> <kbd>Enter</kbd></p>';
    var stock = b.lineas.filter(function (l) { return C.prendasLinea(l); }).map(function (l) {
      return '<li><span>' + e(C.producto(l.p).nombre) + '</span><b class="num">+' + C.numero(C.prendasLinea(l)) + '</b></li>';
    }).join('');
    var pago = b.pago === 'credito'
      ? 'Al crédito, vence el ' + C.fecha(deISO(b.fecha) + b.plazo * DIA) + '.'
      : 'Al contado, con ' + C.medio(b.medio).nombre.toLowerCase() + '. Sale de ' + (D.lugaresDinero.find(function (x) { return x.id === b.desde; }) || D.lugaresDinero[0]).nombre.toLowerCase().replace(/^caja/, 'la caja').replace(/^cuenta/, 'la cuenta') + '.';
    cont.innerHTML = '<section class="tarjeta bloque"><h2>Resumen</h2>' +
      '<dl class="resumen-filas">' +
        '<dt>Proveedor</dt><dd>' + (prov ? e(prov.nombre) : C.falta) + '</dd>' +
        '<dt>Comprobante</dt><dd>' + e(b.comp) + (b.serie && b.comp !== 'Sin comprobante' ? '<br><span class="mono">' + e(b.serie.toUpperCase()) + '</span>' : '') + '</dd>' +
        '<dt>Prendas</dt><dd class="num">' + C.numero(n) + '</dd>' +
        (igv ? '<dt>' + (igvXml ? 'IGV de la factura' : 'IGV incluido') + '</dt><dd class="num">' + C.soles(igv) + '</dd>' : '') +
        '<dt class="grande">Total</dt><dd class="grande num">' + C.soles(total) + '</dd>' +
      '</dl>' +
      (difXml ? '<p class="aviso" style="margin:0">' + C.ic('alert', 'ic-16') + '<span>La factura dice ' + C.soles(b.xml.total) + ' y esta compra suma ' + C.soles(total) + '. Revise las cantidades y los costos.</span></p>' : '') +
      '<p class="chico medio" style="margin:0">' + e(pago) + '</p>' +
      (stock ? '<div class="bloque" style="gap:8px"><span class="rotulo">' + (b.llego === 'si' ? 'Entra al stock de ' + e(C.sede(b.sede).nombre) : 'Entra al stock cuando llegue') + '</span><ul class="lista-stock">' + stock + '</ul></div>' : '') +
      // RF-CAT-09: si entra al stock al guardar, cómo cambia el costo de cada prenda. Si llega después, se ve al confirmar la llegada
      (b.llego === 'si' ? cambioCostoHTML(b.lineas.map(function (l) { return { p: C.producto(l.p), entran: C.prendasLinea(l), costo: l.costo }; })) : '') +
      '<div class="bloque solo-compu" style="gap:8px">' + boton + porque + '</div>' +
    '</section>';
    var pie = document.getElementById('c-pie');
    if (pie) pie.innerHTML = '<div class="fin">' + boton.replace(' aria-describedby="c-porque"', '') + '</div>' + (prob ? '<div class="guardado">' + C.ic('info', 'ic-16') + e(prob[0]) + '</div>' : '');
  }

  function montarBuscador() {
    var inp = document.getElementById('c-buscar'), sug = document.getElementById('c-sug'), res = [], i = 0;
    function cerrar() { sug.innerHTML = ''; inp.setAttribute('aria-expanded', 'false'); }
    function pintar() {
      var q = inp.value.trim();
      if (!q) { cerrar(); return; }
      res = C.E.productos.filter(function (p) { return p.activo && C.coincide(p.nombre + ' ' + p.codigo + ' ' + C.categoria(p.cat).nombre, q); }).slice(0, 7);
      i = Math.min(i, Math.max(0, res.length - 1));
      inp.setAttribute('aria-expanded', 'true');
      sug.innerHTML = '<div class="sugerencias" role="listbox">' + (res.length ? res.map(function (p, k) {
        return '<button class="sugerencia" role="option" aria-selected="' + (k === i) + '" data-accion="c-agregar" data-id="' + p.id + '">' + C.mini(p) +
          '<span class="prod__texto"><b>' + e(p.nombre) + '</b><span>' + e(C.textoEjes(p)) + '</span></span>' +
          '<span class="fin"><span class="suave">Costo</span><b class="num peso">' + C.soles(p.costo) + '</b></span></button>';
      }).join('') : '<div class="paleta__vacio">No tiene un producto con «' + e(q) + '».<div style="margin-top:12px"><button class="btn btn-2" data-accion="c-crear-rapido">' + C.ic('plus') + 'Crearlo aquí</button></div></div>') + '</div>';
    }
    inp.addEventListener('input', function () { i = 0; pintar(); });
    inp.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowDown') { ev.preventDefault(); i = Math.min(res.length - 1, i + 1); pintar(); }
      if (ev.key === 'ArrowUp') { ev.preventDefault(); i = Math.max(0, i - 1); pintar(); }
      if (ev.key === 'Enter' && res[i] && sug.innerHTML) { ev.preventDefault(); var p = res[i]; cerrar(); agregar(p); }
      else if (ev.key === 'Enter' && !res.length && inp.value.trim()) { ev.preventDefault(); cerrar(); crearRapido(inp.value.trim()); }
      if (ev.key === 'Escape' && sug.innerHTML) { ev.stopPropagation(); cerrar(); }
    });
    inp.addEventListener('blur', function () { setTimeout(function () { if (!sug.contains(document.activeElement)) cerrar(); }, 150); });
  }

  /* Producto nuevo sin salir de la compra: nombre, precio, categoría y sus tallas y colores de un toque */
  function listaY(n) { return n.length > 1 ? n.slice(0, -1).join(', ') + ' y ' + n[n.length - 1] : (n[0] || ''); }
  function textoValores(p) {
    return p.ejes.map(function (x) {
      var n = x.v.map(function (v) { return C.valor(x.a, v).nombre; });
      return n.length > 5 ? n.slice(0, 4).join(', ') + ' y ' + (n.length - 4) + ' más' : listaY(n);
    }).join(' en ');
  }
  // o (si viene del XML de la factura): { prov, boton, alCrear(p) }. Sin «o», agrega el producto a la compra
  function crearRapido(texto, o) {
    o = o || {};
    var b = borrador(), prov = o.prov ? C.proveedor(o.prov) : b.prov ? C.proveedor(b.prov) : null;
    var activos = C.E.productos.filter(function (p) { return p.activo; });
    var delProv = prov && prov.vende ? prov.vende.map(C.producto).filter(function (p) { return p && p.activo; }) : [];
    // La categoría que más le compra a este proveedor
    var cuenta = {};
    (delProv.length ? delProv : activos).forEach(function (p) { cuenta[p.cat] = (cuenta[p.cat] || 0) + 1; });
    var cat = Object.keys(cuenta).sort(function (a, z) { return cuenta[z] - cuenta[a]; })[0] || '';
    // Hasta dos moldes de tallas y colores, primero los de este proveedor y de esa categoría
    var vistos = {}, moldes = delProv.concat(activos).filter(function (p) {
      if (!p.ejes.length) return false;
      var firma = JSON.stringify(p.ejes);
      if (vistos[firma]) return false;
      vistos[firma] = 1; return true;
    }).sort(function (a, z) { return (z.cat === cat) - (a.cat === cat); }).slice(0, 2);
    var molde = moldes.length ? 0 : -1;
    C.panel({
      titulo: 'Producto nuevo',
      html: '<div class="campo"><label for="pr-nombre">Nombre</label><input class="control" id="pr-nombre" value="' + e(texto) + '" autocomplete="off"></div>' +
        '<div class="fila-campos">' +
          '<div class="campo"><label for="pr-precio">Precio de venta</label><input class="control num" id="pr-precio" inputmode="decimal" placeholder="S/ 0.00" style="text-align:right" data-foco><span class="campo__nota">Con IGV incluido.</span></div>' +
          '<div class="campo"><label for="pr-cat">Categoría</label><select class="control" id="pr-cat">' + (cat ? '' : '<option value="">Elija la categoría</option>') +
            D.categorias.map(function (c) { return '<option value="' + c.id + '"' + (c.id === cat ? ' selected' : '') + '>' + e(c.nombre) + '</option>'; }).join('') + '</select></div>' +
        '</div>' +
        '<div class="campo"><span class="campo__rotulo" id="r-pr-ejes">Tallas y colores</span><div class="bloque" role="radiogroup" aria-labelledby="r-pr-ejes" style="gap:8px">' +
          moldes.map(function (m, k) {
            return '<button class="opcion opcion-alta" role="radio" aria-checked="' + (k === molde) + '" data-molde="' + k + '">' + C.mini(m) +
              '<span class="prod__texto"><b>Igual que ' + e(m.nombre) + '</b><span>' + e(textoValores(m)) + '</span></span></button>';
          }).join('') +
          '<button class="opcion opcion-alta" role="radio" aria-checked="' + (molde === -1) + '" data-molde="-1"><span class="mini">' + C.ic('package') + '</span>' +
            '<span class="prod__texto"><b>Es uno solo</b><span>Sin tallas ni colores</span></span></button>' +
        '</div></div>' +
        '<p class="suave chico" style="margin:0">La foto, el código y lo demás los completa después en su ficha.</p>',
      pie: '<button class="btn btn-principal" id="pr-crear">' + C.ic('plus') + e(o.boton || 'Crear y agregar a la compra') + '</button>',
      alMontar: function (el) {
        el.querySelectorAll('[data-molde]').forEach(function (bt) {
          bt.addEventListener('click', function () {
            molde = +bt.dataset.molde;
            el.querySelectorAll('[data-molde]').forEach(function (x) { x.setAttribute('aria-checked', String(x === bt)); });
          });
        });
        var precio = el.querySelector('#pr-precio');
        precio.addEventListener('blur', function () { var n = C.leerMonto(precio.value); if (n > 0) precio.value = C.soles(n); });
        function crear() {
          var nombre = el.querySelector('#pr-nombre').value.trim(), cat = el.querySelector('#pr-cat').value, n = C.leerMonto(precio.value);
          var falta = !nombre ? ['Escriba el nombre del producto.', 'pr-nombre'] : !(n > 0) ? ['Escriba a cuánto lo va a vender.', 'pr-precio'] : !cat ? ['Elija la categoría.', 'pr-cat'] : null;
          el.querySelectorAll('[data-falta]').forEach(function (x) { x.remove(); });
          el.querySelectorAll('[aria-invalid]').forEach(function (x) { x.removeAttribute('aria-invalid'); });
          if (falta) {
            // El aviso va debajo del dato que falta, donde la persona está mirando
            var campo = el.querySelector('#' + falta[1]);
            campo.setAttribute('aria-invalid', 'true');
            campo.closest('.campo').insertAdjacentHTML('beforeend', '<p class="aviso error" data-falta role="alert">' + C.ic('alert', 'ic-16') + '<span>' + falta[0] + '</span></p>');
            campo.focus({ preventScroll: true });
            campo.scrollIntoView({ block: 'center', behavior: 'smooth' });
            return;
          }
          var p = C.crearProductoRapido({ nombre: nombre, cat: cat, precio: Math.round(n * 100) / 100, ejes: molde >= 0 ? moldes[molde].ejes : [] });
          C.guardar();
          // Desde el XML se cierra solo este panel: el de la factura sigue abierto debajo
          if (o.alCrear) { C.cerrar(); o.alCrear(p); return; }
          C.cerrarTodo();
          agregar(p);
          C.aviso('Creó ' + p.nombre + ' y lo agregó a la compra. Escriba cuánto le costó y cuántas llegan.');
        }
        el.querySelector('#pr-crear').addEventListener('click', crear);
        el.querySelectorAll('#pr-nombre, #pr-precio').forEach(function (i) { i.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); crear(); } }); });
      }
    });
  }
  function agregar(p) {
    var b = borrador(), i = b.lineas.findIndex(function (l) { return l.p === p.id; });
    if (i < 0) { b.lineas.push({ p: p.id, cant: {}, costo: p.costo }); i = b.lineas.length - 1; }
    var inp = document.getElementById('c-buscar');
    inp.value = ''; document.getElementById('c-sug').innerHTML = '';
    pintarLineas(); pintarSugeridos(); pintarResumen(); guardado();
    var celda = document.querySelector('.compra-linea[data-l="' + i + '"] .celda-input');
    if (celda) { celda.focus({ preventScroll: true }); celda.closest('.compra-linea').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  }
  function repintarLinea(i) {
    var b = borrador(), art = document.querySelector('.compra-linea[data-l="' + i + '"]');
    if (!art) return;
    var t = document.createElement('template');
    t.innerHTML = lineaHTML(b.lineas[i], i);
    art.replaceWith(t.content.firstChild);
  }

  Object.assign(C.acciones, {
    'compra-campo': function (el) {
      var b = borrador(), campo = el.dataset.campo;
      b[campo] = el.value;
      if (campo === 'prov') { pintarSugeridos(); if (el.value) document.getElementById('c-serie').focus(); }
      if (campo === 'fecha') { if (!el.value) { b.fecha = aISO(C.HOY); el.value = b.fecha; } pintarPago(); }
      if (campo === 'sede') pintarLineas();
      pintarResumen(); guardado();
    },
    'compra-comp': function (el) {
      var b = borrador(); b.comp = el.dataset.valor;
      document.querySelectorAll('#seg-ccomp button').forEach(function (x) { x.setAttribute('aria-checked', String(x === el)); });
      document.getElementById('campo-serie').hidden = b.comp === 'Sin comprobante';
      pintarResumen(); guardado();
    },
    'c-agregar': function (el) { agregar(C.producto(el.dataset.id)); },
    'c-crear-rapido': function () { var q = document.getElementById('c-buscar').value.trim(); document.getElementById('c-sug').innerHTML = ''; crearRapido(q); },
    'c-cant': function (el) {
      var l = borrador().lineas[+el.dataset.l], n = C.leerCelda(el);
      if (n) l.cant[el.dataset.clave] = n; else delete l.cant[el.dataset.clave];
      C.sumarMatriz(el.closest('table'));
      costoAlDia(l); costosAlDia(+el.dataset.l);
      document.getElementById('pie-l-' + el.dataset.l).innerHTML = pieLinea(l, +el.dataset.l);
      pintarResumen(); guardado();
    },
    'c-costo': function (el) {
      var i = +el.dataset.l, l = borrador().lineas[i], n = C.leerMonto(el.value);
      // Al escribir el costo por prenda, el total del lote deja de mandar
      if (!isNaN(n) && n >= 0) { l.costo = Math.round(n * 100) / 100; delete l.total; }
      costosAlDia(i);
      document.getElementById('pie-l-' + i).innerHTML = pieLinea(l, i);
      pintarResumen(); guardado();
    },
    // RF-CAT-09: el total del lote. El costo de cada prenda sale de repartirlo
    'c-lote': function (el) {
      var i = +el.dataset.l, l = borrador().lineas[i], n = C.leerMonto(el.value);
      if (!isNaN(n) && n > 0) { l.total = Math.round(n * 100) / 100; costoAlDia(l); }
      else delete l.total;
      costosAlDia(i);
      document.getElementById('pie-l-' + i).innerHTML = pieLinea(l, i);
      pintarResumen(); guardado();
    },
    'c-quitar': function (el) {
      var b = borrador(), i = +el.dataset.l, quitada = b.lineas.splice(i, 1)[0];
      pintarLineas(); pintarSugeridos(); pintarResumen(); guardado();
      C.aviso('Quitó ' + C.producto(quitada.p).nombre + '.', { icono: 'x', boton: 'Deshacer', fn: function () {
        b.lineas.splice(i, 0, quitada); pintarLineas(); pintarSugeridos(); pintarResumen(); guardado();
      } });
    },
    'c-llenar': function (el) {
      var i = +el.dataset.l, sede = C.sede(borrador().sede).nombre;
      C.burbuja(el, '<div class="bloque" style="gap:12px"><b class="peso">Llenar la cuadrícula</b>' +
        '<div class="campo"><label for="llenar-n">Cantidad</label><input class="control" id="llenar-n" inputmode="numeric" value="' + D.reponerHasta + '"></div>' +
        '<button class="btn btn-2" data-accion="c-llenar-todas" data-l="' + i + '">Poner esa cantidad en todas</button>' +
        '<button class="btn btn-2" data-accion="c-llenar-completar" data-l="' + i + '" style="height:auto;min-height:48px;padding-block:8px;white-space:normal;text-align:left">Completar hasta esa cantidad, según el stock de ' + e(sede) + '</button>' +
        '<button class="enlace" data-accion="c-llenar-vaciar" data-l="' + i + '" style="align-self:flex-start">Vaciar la cuadrícula</button></div>');
      var n = document.getElementById('llenar-n'); n.focus(); n.select();
    },
    'c-llenar-todas': function (el) { llenar(el, 'todas'); },
    'c-llenar-completar': function (el) { llenar(el, 'completar'); },
    'c-llenar-vaciar': function (el) { llenar(el, 'vaciar'); },
    'c-pago': function (el) { borrador().pago = el.dataset.valor; pintarPago(); pintarResumen(); guardado(); },
    'c-plazo': function (el) { borrador().plazo = +el.dataset.valor; pintarPago(); pintarResumen(); guardado(); },
    'c-llego': function (el) { borrador().llego = el.dataset.valor; pintarLlego(); pintarResumen(); guardado(); },
    'c-llega': function (el) { borrador().llega = +el.dataset.valor; pintarLlego(); guardado(); },
    'guardar-compra': function () {
      var b = borrador(), prob = problemaB(b);
      if (prob) {
        var f = prob[1] && document.getElementById(prob[1]);
        if (!f && !prendasB(b)) f = document.querySelector('.celda-input');
        if (f) { f.focus(); f.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
        return;
      }
      var E = C.E, fecha = deISO(b.fecha), total = totalB(b), quien = E.sesion.persona, ahora = C.ahora();
      // Lo que ya se avisaba del régimen, para decir solo lo que esta compra suma (RF-TRI-05)
      var avisados = C.avisosRegimen().map(function (a) { return a.id; });
      var c = {
        id: 'c' + E.siguienteCompra++, prov: b.prov, comp: b.comp, serie: b.comp === 'Sin comprobante' ? '' : b.serie.trim().toUpperCase(), fecha: fecha,
        vence: b.pago === 'credito' ? fecha + b.plazo * DIA : fecha, credito: b.pago === 'credito' ? b.plazo : 0,
        // «total»: el costo se escribió por el total del lote y se repartió entre las prendas (RF-CAT-09)
        lineas: b.lineas.filter(function (l) { return C.prendasLinea(l) > 0; }).map(function (l) { costoAlDia(l); return { p: l.p, cant: C.copia(l.cant), costo: l.costo, total: l.total }; }),
        pagos: [], ingreso: 'pendiente', llega: b.llego === 'no' ? C.dia(b.llega) : null, sede: b.sede,
        historial: [{ fecha: ahora, texto: 'Registrada', quien: quien }]
      };
      if (b.pago === 'contado') {
        c.pagos.push({ medio: b.medio, monto: total, fecha: ahora, desde: b.desde });
        c.historial.push({ fecha: ahora, texto: 'Pagada al contado con ' + C.medio(b.medio).nombre.toLowerCase(), quien: quien });
      } else c.historial.push({ fecha: ahora, texto: 'Al crédito, vence el ' + C.fecha(c.vence), quien: quien });
      var n = 0;
      if (b.llego === 'si') {
        n = ingresar(c, null, b.sede);
        c.historial.push({ fecha: ahora, texto: (n === 1 ? 'Se sumó 1 prenda' : 'Se sumaron ' + n + ' prendas') + ' al stock de ' + C.sede(b.sede).nombre, quien: quien });
      }
      E.compras.unshift(c);
      E.borradores.compra = null;
      C.guardar();
      C.ir('compra-' + c.id);
      // La compra se guarda igual; si con ella las compras llegan o pasan un tope del régimen, quien
      // recibe ese aviso lo ve también aquí. Nada se bloquea (RF-TRI-05)
      var tope = C.meLlegaRegimen() ? C.avisosRegimen().filter(function (a) { return avisados.indexOf(a.id) < 0 && a.id.indexOf('compras-') === 0; })[0] : null;
      setTimeout(function () {
        C.aviso((n ? 'Compra guardada. Sumó ' + C.prendas(n) + ' al stock de ' + C.sede(c.sede).nombre + '.' : 'Compra guardada. Confírmela cuando llegue la mercadería.') +
          (tope ? ' ' + tope.titulo + ': le dejamos el aviso en Inicio.' : ''),
          { boton: 'Registrar otra', fn: function () { C.ir('compra-nueva'); }, ms: 9000 });
      }, 30);
    }
  });

  function llenar(el, modo) {
    var b = borrador(), i = +el.dataset.l, l = b.lineas[i], antes = C.copia(l.cant);
    var n = parseInt((document.getElementById('llenar-n') || {}).value, 10) || 0, txt;
    if (modo === 'vaciar') { l.cant = {}; txt = 'Vació la cuadrícula.'; }
    else if (modo === 'todas') {
      C.variantes(C.producto(l.p)).forEach(function (v) { if (n) l.cant[v.clave] = n; else delete l.cant[v.clave]; });
      txt = 'Puso ' + n + ' en cada talla y color.';
    } else {
      var suma = completar(l, n, b.sede);
      txt = suma ? 'Completó hasta ' + n + ' de cada una: ' + C.prendas(suma) + '.' : 'Ya tiene ' + n + ' o más de cada talla y color.';
    }
    C.cerrarTodo();
    costoAlDia(l);
    repintarLinea(i); pintarResumen(); guardado();
    C.aviso(txt, { icono: 'grid', boton: 'Deshacer', fn: function () { l.cant = antes; costoAlDia(l); repintarLinea(i); pintarResumen(); guardado(); } });
  }

  /* ======================================================================
     Propuesta: no está en las olas 0 a 4. La compra desde el XML de la factura.
     Con la función «xml-compras» del plan, el XML de la factura electrónica
     llena la compra: el proveedor por su RUC, la serie y el número, la fecha,
     el pago y cada prenda con su costo. Cada línea se enlaza con una prenda por
     su código de barras, por el código del proveedor (si ya se enlazó antes) o
     por el nombre; las que no reconoce piden «Enlazar con…» o «Crear producto».
     Si la factura ya se registró, lo dice antes de crear nada. Sin la función,
     la opción no aparece y la compra se registra a mano (cambio del 8-dic-2026:
     los planes se comparan solo en Ajustes, «Su plan»).
     ====================================================================== */
  Object.assign(D, {
    // La función del plan que trae esta opción (D.funcionesPlan, en datos.js)
    funcionXmlCompras: 'xml-compras',
    // El comprobante de la compra según el tipo de documento del XML (catálogo 01 de SUNAT)
    xmlTiposComprobante: { '01': 'Factura', '03': 'Boleta' },
    // Palabras que no cuentan al comparar el nombre de una prenda con lo que escribió el proveedor
    xmlPalabrasVacias: ['de', 'del', 'la', 'el', 'los', 'las', 'con', 'y', 'para', 'en', 'pack', 'talla', 't'],
    /* La factura de ejemplo: en la maqueta, cualquier archivo la carga. Se arma como el XML de una
       factura electrónica (UBL 2.1) y se lee como se leería el de verdad. «dia»: cuántos días antes de
       hoy se emitió; «credito»: a cuántos días vence. Cada línea: el código del proveedor, el código de
       barras (si lo trae), la descripción como la escribe el proveedor, la cantidad y el precio con IGV. */
    xmlCompraEjemplo: {
      archivo: '20000000013-01-F002-004657.xml',
      emisor: { ruc: '20000000013', nombre: 'CALZADOS DEL NORTE E.I.R.L.' },
      tipo: '01', serie: 'F002-004657', dia: -1, credito: 15,
      lineas: [
        { codigo: 'ZU-40-BL', barras: '7750001340010', descripcion: 'ZAPATILLA URBANA BLANCA T40', cantidad: 6, precio: 80 },
        { codigo: 'ZU-41-BL', barras: '7750001341017', descripcion: 'ZAPATILLA URBANA BLANCA T41', cantidad: 6, precio: 80 },
        { codigo: 'ZU-41-NG', barras: '7750001341024', descripcion: 'ZAPATILLA URBANA NEGRA T41', cantidad: 4, precio: 80 },
        { codigo: 'BCH-41-NG', descripcion: 'BOTIN CHELSEA CUERO NEGRO T41', cantidad: 3, precio: 94.9 },
        { codigo: 'BCH-42-MR', descripcion: 'BOTIN CHELSEA CUERO MARRON T42', cantidad: 2, precio: 94.9 },
        { codigo: 'MOC-40-NG', descripcion: 'MOCASIN CUERO NEGRO T40', cantidad: 4, precio: 69.9 },
        { codigo: 'SAN-PLA-38', descripcion: 'SANDALIA PLATAFORMA CAMEL T38', cantidad: 3, precio: 49.9 }
      ]
    },
    // Una línea de este proveedor que ya se enlazó en una factura anterior: la reconoce por su código
    xmlEnlacesEjemplo: [{ ruc: '20000000013', codigo: 'BCH-42-MR', p: 'botin-chelsea', clave: '42|marron' }]
  });
  var XML_V = 1;
  // Lo que se enlazó a mano se recuerda por proveedor y código: la próxima factura la reconoce sola
  function memoriaXml() {
    var E = C.E;
    if (!E.xmlCompras || E.xmlCompras.v !== XML_V) {
      E.xmlCompras = { v: XML_V, enlaces: {} };
      D.xmlEnlacesEjemplo.forEach(function (x) { E.xmlCompras.enlaces[x.ruc + '|' + x.codigo] = { p: x.p, clave: x.clave }; });
    }
    return E.xmlCompras;
  }
  function r2c(n) { return Math.round(n * 100) / 100; }
  function xmlEsc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  // Arma el XML de la factura de ejemplo, con las fechas de la maqueta
  function xmlDeEjemplo() {
    var f = D.xmlCompraEjemplo, m = D.moneda, cur = ' currencyID="' + m + '"', valor = 0, igv = 0;
    var dos = function (n) { return n.toFixed(2); };
    var lineas = f.lineas.map(function (l, i) {
      // El IGV de cada línea es lo que va del valor de venta al precio con IGV: así la línea suma justo cantidad por precio
      var v = r2c(l.cantidad * l.precio / (1 + D.igv)), t = r2c(l.cantidad * l.precio - v);
      valor = r2c(valor + v); igv = r2c(igv + t);
      return '<cac:InvoiceLine><cbc:ID>' + (i + 1) + '</cbc:ID><cbc:InvoicedQuantity unitCode="NIU">' + l.cantidad + '</cbc:InvoicedQuantity>' +
        '<cbc:LineExtensionAmount' + cur + '>' + dos(v) + '</cbc:LineExtensionAmount>' +
        '<cac:PricingReference><cac:AlternativeConditionPrice><cbc:PriceAmount' + cur + '>' + dos(l.precio) + '</cbc:PriceAmount><cbc:PriceTypeCode>01</cbc:PriceTypeCode></cac:AlternativeConditionPrice></cac:PricingReference>' +
        '<cac:TaxTotal><cbc:TaxAmount' + cur + '>' + dos(t) + '</cbc:TaxAmount></cac:TaxTotal>' +
        '<cac:Item><cbc:Description>' + xmlEsc(l.descripcion) + '</cbc:Description><cac:SellersItemIdentification><cbc:ID>' + xmlEsc(l.codigo) + '</cbc:ID></cac:SellersItemIdentification>' +
          (l.barras ? '<cac:StandardItemIdentification><cbc:ID schemeID="GTIN">' + xmlEsc(l.barras) + '</cbc:ID></cac:StandardItemIdentification>' : '') + '</cac:Item>' +
        '<cac:Price><cbc:PriceAmount' + cur + '>' + (v / l.cantidad).toFixed(10) + '</cbc:PriceAmount></cac:Price></cac:InvoiceLine>';
    }).join('');
    var total = r2c(valor + igv), vence = aISO(C.dia(f.dia + f.credito));
    var pago = f.credito
      ? '<cac:PaymentTerms><cbc:ID>FormaPago</cbc:ID><cbc:PaymentMeansID>Credito</cbc:PaymentMeansID><cbc:Amount' + cur + '>' + dos(total) + '</cbc:Amount></cac:PaymentTerms>' +
        '<cac:PaymentTerms><cbc:ID>FormaPago</cbc:ID><cbc:PaymentMeansID>Cuota001</cbc:PaymentMeansID><cbc:Amount' + cur + '>' + dos(total) + '</cbc:Amount><cbc:PaymentDueDate>' + vence + '</cbc:PaymentDueDate></cac:PaymentTerms>'
      : '<cac:PaymentTerms><cbc:ID>FormaPago</cbc:ID><cbc:PaymentMeansID>Contado</cbc:PaymentMeansID></cac:PaymentTerms>';
    return '<?xml version="1.0" encoding="UTF-8"?><Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">' +
      '<cbc:UBLVersionID>2.1</cbc:UBLVersionID><cbc:ID>' + xmlEsc(f.serie) + '</cbc:ID><cbc:IssueDate>' + aISO(C.dia(f.dia)) + '</cbc:IssueDate><cbc:InvoiceTypeCode>' + f.tipo + '</cbc:InvoiceTypeCode><cbc:DocumentCurrencyCode>' + m + '</cbc:DocumentCurrencyCode>' +
      '<cac:AccountingSupplierParty><cac:Party><cac:PartyIdentification><cbc:ID schemeID="6">' + f.emisor.ruc + '</cbc:ID></cac:PartyIdentification><cac:PartyLegalEntity><cbc:RegistrationName>' + xmlEsc(f.emisor.nombre) + '</cbc:RegistrationName></cac:PartyLegalEntity></cac:Party></cac:AccountingSupplierParty>' +
      '<cac:AccountingCustomerParty><cac:Party><cac:PartyIdentification><cbc:ID schemeID="6">' + xmlEsc(C.negocio().ruc || '') + '</cbc:ID></cac:PartyIdentification></cac:Party></cac:AccountingCustomerParty>' +
      pago + '<cac:TaxTotal><cbc:TaxAmount' + cur + '>' + dos(igv) + '</cbc:TaxAmount></cac:TaxTotal>' +
      '<cac:LegalMonetaryTotal><cbc:LineExtensionAmount' + cur + '>' + dos(valor) + '</cbc:LineExtensionAmount><cbc:PayableAmount' + cur + '>' + dos(total) + '</cbc:PayableAmount></cac:LegalMonetaryTotal>' +
      lineas + '</Invoice>';
  }
  // Lee el XML de una factura (UBL 2.1). Si no es una factura, devuelve null
  function leerFactura(texto) {
    var doc = null;
    try { doc = new DOMParser().parseFromString(texto, 'application/xml'); } catch (err) { return null; }
    var raiz = doc && doc.documentElement;
    if (!raiz || doc.getElementsByTagName('parsererror').length || raiz.localName !== 'Invoice') return null;
    function hijos(n, nombre) { return Array.prototype.filter.call(n.children, function (x) { return x.localName === nombre; }); }
    function uno(n, ruta) { ruta.split('/').forEach(function (k) { n = n ? hijos(n, k)[0] : null; }); return n ? n.textContent.trim() : ''; }
    function num(n, ruta) { return parseFloat(uno(n, ruta)) || 0; }
    var terminos = hijos(raiz, 'PaymentTerms');
    return {
      tipo: uno(raiz, 'InvoiceTypeCode'), serie: uno(raiz, 'ID').toUpperCase(), fecha: uno(raiz, 'IssueDate'), moneda: uno(raiz, 'DocumentCurrencyCode'),
      ruc: uno(raiz, 'AccountingSupplierParty/Party/PartyIdentification/ID'), nombre: uno(raiz, 'AccountingSupplierParty/Party/PartyLegalEntity/RegistrationName'),
      cliente: uno(raiz, 'AccountingCustomerParty/Party/PartyIdentification/ID'),
      credito: terminos.some(function (t) { return /^credito$/i.test(uno(t, 'PaymentMeansID')); }),
      vence: terminos.map(function (t) { return uno(t, 'PaymentDueDate'); }).filter(Boolean).sort().pop() || '',
      valor: num(raiz, 'LegalMonetaryTotal/LineExtensionAmount'), igv: num(raiz, 'TaxTotal/TaxAmount'), total: num(raiz, 'LegalMonetaryTotal/PayableAmount'),
      lineas: hijos(raiz, 'InvoiceLine').map(function (l) {
        var cant = num(l, 'InvoicedQuantity'), valor = num(l, 'LineExtensionAmount'), igv = num(l, 'TaxTotal/TaxAmount');
        return { codigo: uno(l, 'Item/SellersItemIdentification/ID'), barras: uno(l, 'Item/StandardItemIdentification/ID'), descripcion: uno(l, 'Item/Description'),
          cantidad: cant, valor: valor, igv: igv, total: r2c(valor + igv), precio: num(l, 'PricingReference/AlternativeConditionPrice/PriceAmount') || (cant ? r2c((valor + igv) / cant) : 0) };
      })
    };
  }
  /* ---------- Reconocer cada línea ---------- */
  // «T40» es la talla 40; «negra» y «negro» cuentan igual, y «zapatillas» igual que «zapatilla»
  function raizPalabra(x) { return x.length <= 3 || /^\d+$/.test(x) ? x : x.replace(/(es|s)$/, '').replace(/[ao]$/, ''); }
  function palabras(t) {
    var r = [];
    C.norm(t).split(/[^a-z0-9]+/).forEach(function (x) {
      if (!x || D.xmlPalabrasVacias.indexOf(x) >= 0) return;
      var m = /^t(\d+)$/.exec(x);
      r.push(raizPalabra(m ? m[1] : x));
    });
    return r;
  }
  function estaEn(lista, en) { return lista.length > 0 && lista.every(function (x) { return en.indexOf(x) >= 0; }); }
  // De qué prenda es un código de barras: el de fábrica o el de la tienda (productos.js lo dice si está)
  function porBarras(q) {
    if (!q) return null;
    if (C.varianteDeBarras) return C.varianteDeBarras(q);
    var r = null;
    C.E.productos.some(function (p) { var v = C.variantes(p).find(function (x) { return C.barras(p, x.clave) === q || (p.barrasFabrica || {})[x.clave] === q; }); if (v) r = { p: p, clave: v.clave }; return !!r; });
    return r;
  }
  // La prenda cuyo nombre entero está en la descripción; si calzan varias, la de nombre más largo
  function productoPorNombre(desc) {
    var tk = palabras(desc), mejor = null, n = 0;
    C.E.productos.forEach(function (p) {
      var pt = palabras(p.nombre).filter(function (x) { return !/^\d+$/.test(x); });
      if (p.activo && estaEn(pt, tk) && pt.length > n) { mejor = p; n = pt.length; }
    });
    return mejor;
  }
  // El valor de un eje (una talla, un color) que nombra la descripción. null si no nombra ninguno o calza más de uno
  function valorEn(eje, tk) {
    var cand = eje.v.filter(function (v) { return estaEn(palabras(C.valor(eje.a, v).nombre), tk) || estaEn(palabras(v), tk); });
    return cand.length === 1 ? cand[0] : null;
  }
  // La talla y el color que nombra la descripción. null si falta alguno o calza más de uno
  function varianteEn(p, desc) {
    var tk = palabras(desc), vals = (p.ejes || []).map(function (eje) { return valorEn(eje, tk); });
    return vals.indexOf(null) >= 0 ? null : vals.join('|');
  }
  function claveSerie(s) { return String(s || '').toUpperCase().replace(/\s/g, '').replace(/^([A-Z0-9]+)-0*(\d+)$/, '$1-$2'); }
  function provDeRuc(ruc) { return ruc ? C.proveedores().find(function (x) { return x.ruc === ruc; }) || null : null; }
  // Si esa factura ya está en una compra (que no se anuló), cuál es
  function facturaRegistrada(f) {
    return C.E.compras.find(function (c) { return !c.anulada && claveSerie(c.serie) === claveSerie(f.serie) && (C.proveedor(c.prov).ruc || '') === f.ruc; }) || null;
  }
  // Cómo se enlazó cada línea: por su código de barras, como la vez pasada, por el nombre, o nada
  function reconocer(f) {
    var M = memoriaXml();
    return f.lineas.map(function (l) {
      var b = porBarras(l.barras);
      if (b) return { p: b.p.id, clave: b.clave, modo: 'barras' };
      var m = l.codigo ? M.enlaces[f.ruc + '|' + l.codigo] : null;
      if (m && C.producto(m.p)) return { p: m.p, clave: m.clave, modo: 'antes' };
      var p = productoPorNombre(l.descripcion);
      return p ? { p: p.id, clave: varianteEn(p, l.descripcion), modo: 'nombre' } : null;
    });
  }

  /* ---------- La opción en «Registrar compra» y el panel de la factura ---------- */
  var PROP_XML = ' <span class="etiqueta">Propuesta</span>';
  var MODOS_XML = {
    barras: { t: 'Por su código de barras', tono: 'ok', ic: 'barcode' },
    antes: { t: 'Como la vez pasada', tono: 'ok', ic: 'history' },
    nombre: { t: 'Por el nombre: revíselo', tono: 'neutro', ic: 'search' },
    usted: { t: 'La enlazó usted', tono: 'ok', ic: 'link' },
    nuevo: { t: 'Producto nuevo', tono: 'ok', ic: 'plus' }
  };
  var xmlVista = null, xmlPanel = null;
  function tieneXml() { return C.tieneFuncion(D.funcionXmlCompras); }
  // La tira sale solo con la función en el plan. Sin ella no hay tira ni candado: la compra se llena a mano
  function xmlTiraHTML() {
    var b = borrador();
    if (!tieneXml()) return '';
    if (b.xml) return '<section class="tarjeta cx-tira cx-tira--lista" aria-label="La factura de esta compra"><span class="tarea__ico">' + C.ic('file-code') + '</span>' +
      '<span class="cx-tira__texto"><b>Se llenó con el XML de la factura <span class="mono">' + e(b.xml.serie) + '</span></b><span class="suave chico">Revise lo que llegó y guarde la compra.</span></span>' +
      '<button class="btn btn-2" data-accion="c-xml">' + C.ic('upload') + 'Subir otro XML</button></section>';
    return '<section class="tarjeta cx-tira" aria-label="Subir el XML de su factura"><span class="tarea__ico">' + C.ic('file-code') + '</span>' +
      '<span class="cx-tira__texto"><b>¿Le llegó la factura electrónica?</b><span class="suave chico">Con su XML llenamos el proveedor, la serie y cada prenda con su costo.</span></span>' +
      '<button class="btn btn-2" data-accion="c-xml">' + C.ic('upload') + 'Subir el XML de su factura</button></section>';
  }
  // Sin la función no se abre nada: la tira no sale, y si algo pide subir el XML igual, no pasa nada
  function abrirXml() {
    if (!tieneXml()) return;
    xmlVista = null;
    xmlPanel = C.panel({ titulo: 'La factura de su proveedor', html: '<div id="cx-cuerpo" class="bloque"></div>', pie: '<div id="cx-pie" class="cx-pie"></div>',
      alMontar: function (el) {
        el.addEventListener('click', function (ev) {
          var b = ev.target.closest('#cx-ejemplo, #cx-otro, #cx-llenar');
          if (!b) return;
          if (b.id === 'cx-ejemplo') cargarXml(null);
          else if (b.id === 'cx-otro') { xmlVista = null; pintarXml(el); }
          else llenarConXml(el);
        });
        el.addEventListener('change', function (ev) { if (ev.target.id === 'cx-archivo' && ev.target.files && ev.target.files[0]) cargarXml(ev.target.files[0].name); });
        el.addEventListener('dragover', function (ev) { var z = ev.target.closest('#cx-soltar'); if (z) { ev.preventDefault(); z.classList.add('encima'); } });
        el.addEventListener('dragleave', function (ev) { var z = ev.target.closest('#cx-soltar'); if (z) z.classList.remove('encima'); });
        el.addEventListener('drop', function (ev) {
          var z = ev.target.closest('#cx-soltar'), f = ev.dataTransfer && ev.dataTransfer.files[0];
          if (!z) return;
          ev.preventDefault(); z.classList.remove('encima');
          if (f) cargarXml(f.name);
        });
        pintarXml(el);
      } });
  }
  // En la maqueta, cualquier archivo carga la factura de ejemplo. Si ya se registró, se dice antes de crear nada
  function cargarXml(nombre) {
    var f = leerFactura(xmlDeEjemplo());
    if (!f) { xmlVista = { error: true, subido: nombre }; pintarXml(); return; }
    var rep = facturaRegistrada(f);
    xmlVista = { archivo: D.xmlCompraEjemplo.archivo, subido: nombre, f: f, repetida: rep ? rep.id : null, enlaces: rep ? [] : reconocer(f) };
    pintarXml();
  }
  function pintarXml(el) {
    el = el || xmlPanel;
    if (!el || !el.isConnected) return;
    var cuerpo = el.querySelector('#cx-cuerpo'), pie = el.querySelector('#cx-pie'), x = xmlVista;
    if (!x || x.error) {
      cuerpo.innerHTML = (x ? '<p class="aviso error" role="alert" style="margin:0">' + C.ic('alert', 'ic-16') + '<span>Ese archivo no es el XML de una factura. Pídale a su proveedor el XML, no el PDF.</span></p>' : '') +
        '<label class="soltar" id="cx-soltar" for="cx-archivo"><span class="vacio__ico">' + C.ic('file-code', 'ic-28') + '</span>' +
          '<b class="peso" style="font-size:var(--t-card)"><span class="solo-compu">Suelte aquí el XML o haga clic para elegirlo</span><span class="solo-cel">Toque para elegir el XML</span></b>' +
          '<span class="medio">Es el archivo que su proveedor le manda con el PDF de la factura. En esta maqueta, cualquier archivo carga una factura de ejemplo.</span>' +
          '<input type="file" id="cx-archivo" accept=".xml,text/xml,application/xml"></label>' +
        '<p class="suave chico" style="margin:0">Leemos el RUC del proveedor, la serie, la fecha, el pago y cada prenda con su costo. Usted revisa todo antes de guardar.</p>';
      pie.innerHTML = '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="cx-ejemplo">' + C.ic('file-code') + 'Usar la factura de ejemplo</button>';
      return;
    }
    var f = x.f, comp = D.xmlTiposComprobante[f.tipo] || 'Factura';
    if (x.repetida) {
      var c = C.compra(x.repetida), quien = (c.historial[0] || {}).quien;
      cuerpo.innerHTML = '<section class="bloque" aria-labelledby="cx-t-rep"><div class="bloque__enc"><h3 id="cx-t-rep">Esta factura ya se registró</h3><span class="etiqueta">' + C.ic('file-code', 'ic-16') + e(x.archivo) + '</span></div>' +
        '<p class="aviso" style="margin:0">' + C.ic('alert', 'ic-16') + '<span><b>No se registra otra vez: así su stock y lo que debe no se duplican.</b> La ' + e(comp.toLowerCase()) + ' <span class="mono">' + e(f.serie) + '</span> de ' + e(C.proveedor(c.prov).nombre) +
          ' está en la compra del ' + C.fecha(c.fecha) + (quien ? ', que registró ' + e(C.persona(quien).nombre) : '') + '.</span></p>' +
        '<dl class="resumen-filas"><dt>Prendas</dt><dd class="num">' + C.numero(C.prendasCompra(c)) + '</dd><dt>Total</dt><dd class="num">' + C.soles(C.totalCompra(c)) + '</dd><dt>Cómo va</dt><dd>' + C.estadoHTML(C.estadoCompra(c)) + '</dd></dl>' +
        '<p class="medio" style="margin:0">No se creó nada. Si es otra factura, revise que el XML sea el correcto.</p></section>';
      pie.innerHTML = '<button class="btn btn-2" id="cx-otro">' + C.ic('arrow-left') + 'Elegir otro archivo</button><a class="btn btn-principal" href="#compra-' + e(c.id) + '">' + C.ic('shopping-bag') + 'Ver la compra</a>';
      return;
    }
    var prov = provDeRuc(f.ruc), faltan = x.enlaces.filter(function (en) { return !en || en.clave == null; }).length;
    var n = f.lineas.reduce(function (a, l) { return a + l.cantidad; }, 0), suma = r2c(f.lineas.reduce(function (a, l) { return a + l.total; }, 0));
    var otro = f.cliente && C.negocio().ruc && f.cliente !== C.negocio().ruc;
    var pago = f.credito ? 'Al crédito' + (f.vence ? ', vence el ' + C.fecha(deISO(f.vence)) : '') : 'Al contado';
    cuerpo.innerHTML = '<section class="cx-fact" aria-label="La factura">' +
        '<div class="cx-fact__enc"><span class="tarea__ico">' + C.ic('file-code') + '</span><span class="cx-fact__prov"><b>' + e(prov ? prov.nombre : nombreProv(f.nombre)) + '</b><span class="suave chico">RUC ' + e(f.ruc) + '</span></span>' +
          C.estadoHTML(prov ? { t: 'Es su proveedor', tono: 'ok', ic: 'circle-check' } : { t: 'Proveedor nuevo', tono: 'neutro', ic: 'user-plus' }) + '</div>' +
        '<dl class="resumen-filas"><dt>Comprobante</dt><dd>' + e(comp) + ' <span class="mono">' + e(f.serie) + '</span></dd><dt>Emitida el</dt><dd>' + C.fecha(deISO(f.fecha)) + '</dd><dt>Pago</dt><dd>' + e(pago) + '</dd></dl>' +
        (prov ? '' : '<p class="aviso info" style="margin:0">' + C.ic('user-plus', 'ic-16') + '<span>Lo agregamos a sus proveedores, con su RUC, al llenar la compra.' + PROP_XML + '</span></p>') +
        (otro ? '<p class="aviso" style="margin:0">' + C.ic('alert', 'ic-16') + '<span>Esta factura está a nombre del RUC ' + e(f.cliente) + ', no del suyo. Revise que sea su compra.</span></p>' : '') +
      '</section>' +
      '<section class="bloque" aria-labelledby="cx-t-lin" style="gap:12px"><div class="bloque__enc"><h3 id="cx-t-lin">' + e(C.cuenta(f.lineas.length, 'línea', 'líneas')) + ', ' + e(C.prendas(n)) + '</h3>' +
        '<span class="chico ' + (faltan ? 'peso' : 'suave') + '">' + (faltan ? (faltan === 1 ? 'Falta enlazar 1' : 'Faltan enlazar ' + faltan) : 'Todas enlazadas') + '</span></div>' +
        '<ol class="cx-lineas">' + f.lineas.map(lineaXmlHTML).join('') + '</ol></section>' +
      '<section class="cx-fact" aria-label="Totales de la factura"><dl class="resumen-filas"><dt>Valor de venta</dt><dd class="num">' + C.soles(f.valor) + '</dd><dt>IGV</dt><dd class="num">' + C.soles(f.igv) + '</dd>' +
        '<dt class="grande">Total</dt><dd class="grande num">' + C.soles(f.total) + '</dd></dl>' +
        (Math.abs(suma - f.total) > 0.005 ? '<p class="aviso" style="margin:0">' + C.ic('alert', 'ic-16') + '<span>Las líneas suman ' + C.soles(suma) + ' y la factura dice ' + C.soles(f.total) + ': puede traer descuentos o cargos que no son prendas.</span></p>' : '') +
        '<p class="suave chico" style="margin:0">El costo de cada prenda lleva el IGV, como en sus otras compras, y las líneas suman justo el total de la factura.' + PROP_XML + '</p></section>';
    pie.innerHTML = '<button class="btn btn-2" id="cx-otro">' + C.ic('arrow-left') + 'Otro archivo</button>' +
      '<button class="btn btn-principal" id="cx-llenar"' + (faltan ? ' aria-disabled="true"' : '') + '>' + C.ic('check') + 'Llenar la compra</button>';
  }
  function lineaXmlHTML(l, i) {
    var en = xmlVista.enlaces[i], p = en && en.p ? C.producto(en.p) : null, listo = !!p && en.clave != null;
    var fac = '<div class="cx-linea__fac"><span class="cx-linea__dice"><b>' + e(l.descripcion) + '</b><span class="suave chico">' + (l.codigo ? '<span class="mono">' + e(l.codigo) + '</span>, ' : '') +
      C.numero(l.cantidad) + ' a ' + C.soles(l.precio) + '</span></span><b class="num">' + C.soles(l.total) + '</b></div>';
    var es = listo
      ? '<div class="cx-linea__es"><span class="prod">' + C.mini(p) + '<span class="prod__texto"><b>' + e(p.nombre) + '</b><span>' + e(C.etiquetaVariante(p, en.clave) || 'Sin tallas ni colores') + '</span></span></span>' +
        '<span class="cx-linea__como">' + C.estadoHTML(MODOS_XML[en.modo] || MODOS_XML.usted) + '<button class="enlace chico" data-accion="c-xml-enlazar" data-i="' + i + '">Cambiar</button></span></div>'
      : '<div class="cx-linea__es">' + C.estadoHTML(p ? { t: 'Parece ' + p.nombre + ': falta la talla o el color', tono: 'aviso', ic: 'alert' } : { t: 'No la reconocemos', tono: 'aviso', ic: 'alert' }) +
        '<span class="botones"><button class="btn btn-2" data-accion="c-xml-enlazar" data-i="' + i + '">' + C.ic('link') + 'Enlazar con…</button>' +
        '<button class="btn btn-2" data-accion="c-xml-crear" data-i="' + i + '">' + C.ic('plus') + 'Crear producto</button></span></div>';
    return '<li class="cx-linea' + (listo ? '' : ' cx-linea--falta') + '" id="cx-l-' + i + '">' + fac + es + '</li>';
  }
  // «CALZADOS DEL NORTE E.I.R.L.» se escribe «Calzados del Norte E.I.R.L.»
  function nombreProv(t) {
    return String(t || '').split(/\s+/).map(function (w, i) {
      if (/\./.test(w)) return w;
      var m = w.toLowerCase();
      return i > 0 && D.xmlPalabrasVacias.indexOf(C.norm(m)) >= 0 ? m : m.charAt(0).toUpperCase() + m.slice(1);
    }).join(' ');
  }
  // El nombre que se propone para un producto nuevo: la descripción sin la talla ni el color
  function nombreDeLinea(desc) {
    var colores = [];
    C.E.atributos.filter(function (a) { return a.tipo === 'color'; }).forEach(function (a) {
      a.valores.forEach(function (v) { colores.push(raizPalabra(C.norm(v.id))); colores = colores.concat(palabras(v.nombre)); });
    });
    var t = String(desc).split(/\s+/).filter(function (w) {
      var x = C.norm(w);
      return x && !/^t?\d+$/.test(x) && colores.indexOf(raizPalabra(x)) < 0;
    }).join(' ').toLowerCase();
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  /* Pasa la factura a la compra: una línea por producto, con la cantidad de cada talla y color y lo que
     cuesta el lote con IGV, así la compra suma justo el total de la factura. Lo enlazado se recuerda.
     «Deshacer» devuelve la compra que había, los enlaces y el proveedor que se agregó. */
  function llenarConXml(el) {
    var x = xmlVista;
    if (!x || !x.f || x.repetida) return;
    var i0 = x.enlaces.findIndex(function (en) { return !en || en.clave == null; });
    if (i0 >= 0) {
      var li = el.querySelector('#cx-l-' + i0), bt = li && li.querySelector('.btn');
      if (li) li.scrollIntoView({ block: 'center', behavior: 'smooth' });
      if (bt) bt.focus({ preventScroll: true });
      C.aviso('Enlace cada línea con una prenda: así el stock sube en la talla y el color que llegaron.', { icono: 'link' });
      return;
    }
    var f = x.f, rep = facturaRegistrada(f);
    if (rep) { x.repetida = rep.id; pintarXml(el); return; }
    var E = C.E, previo = E.borradores.compra, M = memoriaXml(), memoAntes = C.copia(M.enlaces), barrasPuestas = [];
    var prov = provDeRuc(f.ruc), nuevo = null;
    if (!prov) {
      var nom = nombreProv(f.nombre);
      nuevo = { id: C.norm(nom).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Date.now().toString(36).slice(-4), nombre: nom, ruc: f.ruc, celular: '', vende: [], plazo: 0 };
      E.proveedoresNuevos.push(nuevo);
      prov = nuevo;
    }
    var lineas = [];
    f.lineas.forEach(function (l, i) {
      var en = x.enlaces[i], p = C.producto(en.p), y = lineas.find(function (z) { return z.p === en.p; });
      if (!y) { y = { p: en.p, cant: {}, total: 0 }; lineas.push(y); }
      y.cant[en.clave] = (y.cant[en.clave] || 0) + l.cantidad;
      y.total = r2c(y.total + l.total);
      if (l.codigo) M.enlaces[f.ruc + '|' + l.codigo] = { p: en.p, clave: en.clave };
      // El código de barras de fábrica queda en la prenda, si no lo tiene otra
      if (l.barras && !porBarras(l.barras) && !(p.barrasFabrica || {})[en.clave]) {
        p.barrasFabrica = p.barrasFabrica || {};
        p.barrasFabrica[en.clave] = l.barras;
        barrasPuestas.push([p.id, en.clave]);
      }
    });
    lineas.forEach(costoAlDia);
    E.borradores.compra = null;
    var b = borrador();
    // La sede y si ya llegó se quedan como estaban; también la orden de compra, si es del mismo proveedor
    if (previo) { b.sede = previo.sede; b.llego = previo.llego; b.llega = previo.llega; if (previo.oc && previo.prov === prov.id) b.oc = previo.oc; }
    b.prov = prov.id; b.comp = D.xmlTiposComprobante[f.tipo] || 'Factura'; b.serie = f.serie; b.fecha = f.fecha || aISO(C.HOY);
    if (f.credito) { b.pago = 'credito'; b.plazo = f.vence ? Math.max(0, Math.round((deISO(f.vence) - deISO(b.fecha)) / DIA)) : (prov.plazo || b.plazo); }
    else b.pago = 'contado';
    b.lineas = lineas;
    b.xml = { archivo: x.archivo, ruc: f.ruc, serie: f.serie, fecha: f.fecha, valor: f.valor, igv: f.igv, total: f.total, lineas: f.lineas.length };
    var habia = previo && previo.lineas.some(function (l) { return C.prendasLinea(l) > 0; }) && !previo.xml;
    C.guardar();
    C.cerrarTodo();
    if (C.actual() === 'compra-nueva') C.resolver(); else C.ir('compra-nueva');
    setTimeout(function () {
      C.aviso('Llenamos la compra con la ' + b.comp.toLowerCase() + ' ' + f.serie + ': ' + C.prendas(prendasB(b)) + ' por ' + C.soles(totalB(b)) + '. Revísela y guárdela.' +
        (habia ? ' Lo que tenía antes vuelve con Deshacer.' : ''), { icono: 'file-code', ms: 9000, boton: 'Deshacer', fn: function () {
        E.borradores.compra = previo;
        M.enlaces = memoAntes;
        barrasPuestas.forEach(function (k) { var p = C.producto(k[0]); if (p && p.barrasFabrica) delete p.barrasFabrica[k[1]]; });
        if (nuevo) E.proveedoresNuevos = E.proveedoresNuevos.filter(function (z) { return z.id !== nuevo.id; });
        C.guardar();
        if (C.actual() === 'compra-nueva') C.resolver();
      } });
    }, 40);
  }

  // Enlazar una línea de la factura con una prenda: el producto y, si tiene, la talla y el color
  function enlazarXml(i) {
    var x = xmlVista, l = x && x.f ? x.f.lineas[i] : null;
    if (!l) return;
    var en = x.enlaces[i], prov = provDeRuc(x.f.ruc), tk = palabras(l.descripcion), sel = { p: null, vals: [] };
    var deProv = prov && prov.vende ? prov.vende.map(C.producto).filter(function (p) { return p && p.activo; }) : [];
    // Lo que la descripción deja claro queda marcado
    function elegir(p) {
      sel.p = p ? p.id : null;
      sel.vals = p ? p.ejes.map(function (eje) { return valorEn(eje, tk); }) : [];
    }
    if (en && en.p && C.producto(en.p)) {
      elegir(C.producto(en.p));
      if (en.clave != null && C.producto(en.p).ejes.length) sel.vals = String(en.clave).split('|');
    }
    function resultados(q) {
      if (q) return C.E.productos.filter(function (p) { return p.activo && C.coincide(p.nombre + ' ' + p.codigo + ' ' + C.categoria(p.cat).nombre, q); }).slice(0, 6);
      return (deProv.length ? deProv : C.E.productos.filter(function (p) { return p.activo; })).slice(0, 6);
    }
    function pintarVar(el) {
      var p = sel.p ? C.producto(sel.p) : null, cont = el.querySelector('#cx-var');
      cont.innerHTML = !p || !p.ejes.length ? '' : '<div class="elegir-variante">' + p.ejes.map(function (eje, k) {
        return '<div class="elegir-variante__fila" data-fila="' + k + '"><span class="rotulo" id="cx-r-' + k + '">' + e(C.atributo(eje.a).nombre) + '</span><div class="chips" role="group" aria-labelledby="cx-r-' + k + '">' +
          eje.v.map(function (v) { return '<button type="button" class="chip vchip" aria-pressed="' + (sel.vals[k] === v) + '" data-eje="' + k + '" data-v="' + e(v) + '">' + C.valorHTML(eje.a, v) + '</button>'; }).join('') + '</div></div>';
      }).join('') + '</div>';
    }
    function pintar(el) {
      var q = el.querySelector('#cx-q').value.trim(), lista = resultados(q), p = sel.p ? C.producto(sel.p) : null;
      if (p && !q && lista.indexOf(p) < 0) lista = [p].concat(lista.slice(0, 5));
      el.querySelector('#cx-res').innerHTML = (q ? '' : '<span class="rotulo">' + (deProv.length ? 'Lo que le compra a ' + e(prov.nombre) : 'Sus productos') + '</span>') +
        '<div class="cx-res" role="listbox" aria-label="Productos">' + (lista.length ? lista.map(function (z) {
          return '<button type="button" class="sugerencia" role="option" aria-selected="' + (z.id === sel.p) + '" data-p="' + e(z.id) + '">' + C.mini(z) +
            '<span class="prod__texto"><b>' + e(z.nombre) + '</b><span>' + e(C.textoEjes(z) || 'Sin tallas ni colores') + '</span></span>' +
            (z.id === sel.p ? '<span class="fin">' + C.ic('check') + '</span>' : '') + '</button>';
        }).join('') : '<p class="suave" style="margin:0;padding:8px">No tiene un producto con «' + e(q) + '». Créelo desde la factura, con «Crear producto».</p>') + '</div>';
      pintarVar(el);
    }
    C.panel({
      titulo: 'Enlazar con una prenda',
      html: '<div class="cx-dice"><span class="rotulo">La factura dice</span><b>' + e(l.descripcion) + '</b><span class="suave chico">' + (l.codigo ? '<span class="mono">' + e(l.codigo) + '</span>, ' : '') +
          C.numero(l.cantidad) + ' a ' + C.soles(l.precio) + '</span></div>' +
        '<div class="campo"><label for="cx-q">Producto</label><div class="control-ico">' + C.ic('search') + '<input class="control" id="cx-q" autocomplete="off" placeholder="Busque por nombre o código"></div></div>' +
        '<div id="cx-res" class="bloque" style="gap:8px"></div><div id="cx-var"></div><div id="cx-error"></div>' +
        (l.codigo ? '<p class="suave chico" style="margin:0">' + C.ic('history', 'ic-16') + ' La próxima factura de este proveedor la reconoce sola.</p>' : ''),
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="cx-enlazar">' + C.ic('link') + 'Enlazar</button>',
      alMontar: function (el) {
        var q = el.querySelector('#cx-q');
        function error(t, fila) {
          el.querySelector('#cx-error').innerHTML = t ? '<p class="aviso error" role="alert" style="margin:0">' + C.ic('alert', 'ic-16') + '<span>' + e(t) + '</span></p>' : '';
          if (fila) fila.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }
        function enlazar() {
          var p = sel.p ? C.producto(sel.p) : null;
          if (!p) { error('Elija el producto.'); q.focus(); return; }
          var k = p.ejes.findIndex(function (eje, j) { return sel.vals[j] == null; });
          if (k >= 0) { error('Elija una opción en cada fila.', el.querySelector('[data-fila="' + k + '"]')); return; }
          x.enlaces[i] = { p: p.id, clave: p.ejes.map(function (eje, j) { return sel.vals[j]; }).join('|'), modo: 'usted' };
          C.cerrar();
          pintarXml();
        }
        q.addEventListener('input', function () { pintar(el); });
        q.addEventListener('keydown', function (ev) {
          if (ev.key !== 'Enter') return;
          ev.preventDefault();
          var r = resultados(q.value.trim());
          if (r.length === 1 || (r.length && q.value.trim())) { elegir(r[0]); pintar(el); }
        });
        el.addEventListener('click', function (ev) {
          var bp = ev.target.closest('[data-p]'), bv = ev.target.closest('[data-eje]');
          if (bp) { if (bp.dataset.p !== sel.p) elegir(C.producto(bp.dataset.p)); error(''); pintar(el); return; }
          if (bv) {
            sel.vals[+bv.dataset.eje] = bv.dataset.v; error('');
            bv.parentNode.querySelectorAll('[data-eje]').forEach(function (z) { z.setAttribute('aria-pressed', String(z === bv)); });
            return;
          }
          if (ev.target.closest('#cx-enlazar')) enlazar();
        });
        pintar(el);
        (sel.p ? el.querySelector('#cx-enlazar') : q).focus({ preventScroll: true });
      }
    });
  }

  // «Crear producto» reúsa «Crearlo aquí»: el nombre sale de la descripción, sin la talla ni el color
  function crearXml(i) {
    var x = xmlVista, l = x && x.f ? x.f.lineas[i] : null;
    if (!l) return;
    var prov = provDeRuc(x.f.ruc);
    crearRapido(nombreDeLinea(l.descripcion), { prov: prov ? prov.id : '', boton: 'Crear y enlazar', alCrear: function (p) {
      var clave = varianteEn(p, l.descripcion);
      x.enlaces[i] = { p: p.id, clave: clave, modo: 'nuevo' };
      pintarXml();
      if (clave == null) { enlazarXml(i); C.aviso('Creó ' + p.nombre + '. Marque la talla y el color de esta línea.', { icono: 'plus' }); }
      else C.aviso('Creó ' + p.nombre + ' y lo enlazamos con la línea de la factura.', { icono: 'plus' });
    } });
  }

  Object.assign(C.acciones, {
    'c-xml': function () { abrirXml(); },
    'c-xml-enlazar': function (el) { enlazarXml(+el.dataset.i); },
    'c-xml-crear': function (el) { crearXml(+el.dataset.i); }
  });
  // Piden lo mismo que guardar la compra (D.permisoComprar se define más abajo, en este archivo)
  ['c-xml', 'c-xml-enlazar', 'c-xml-crear'].forEach(function (a) { D.permisosAcciones[a] = { accion: 'guardar-compra' }; });

  // La compra que se llenó con el XML guarda de qué factura vino. Envuelve «guardar-compra» sin cambiarla
  var guardarSinXml = C.acciones['guardar-compra'];
  C.acciones['guardar-compra'] = function () {
    var E = C.E, b = E.borradores.compra, xml = b && b.xml ? C.copia(b.xml) : null, antes = E.compras.length;
    var res = guardarSinXml.apply(this, arguments), c = E.compras[0];
    if (xml && c && E.compras.length > antes) {
      c.xml = xml;
      c.historial.splice(1, 0, { fecha: c.historial[0].fecha, texto: 'Se llenó con el XML de la ' + (c.comp || 'factura').toLowerCase() + ' ' + xml.serie, quien: c.historial[0].quien });
      C.guardar();
    }
    return res;
  };

  // Suma lo que llegó al stock de la sede y rehace el costo promedio de cada producto
  function ingresar(c, recibido, sede) {
    var n = 0, imp = c.importada ? C.costoImportacion(c) : null;
    c.lineas.forEach(function (l, i) {
      var p = C.producto(l.p), llega = recibido ? recibido[i] : l.cant, cuantas = 0;
      Object.keys(llega).forEach(function (k) { cuantas += +llega[k] || 0; });
      // Lo importado entra con lo que cuesta cada prenda puesta en su tienda
      if (cuantas) p.costo = C.costoPromedio(p, cuantas, imp ? imp.lineas[i].unit : l.costo);
      Object.keys(llega).forEach(function (k) {
        var q = +llega[k] || 0;
        if (!q) return;
        if (!p.stock[k]) p.stock[k] = {};
        p.stock[k][sede] = (p.stock[k][sede] || 0) + q;
        n += q;
      });
    });
    c.ingreso = 'hecho'; c.sede = sede; c.fechaIngreso = C.ahora();
    if (c.importada) { c.etapa = D.importacion.etapas[D.importacion.etapas.length - 1].id; (c.pasos = c.pasos || {})[c.etapa] = c.fechaIngreso; }
    if (recibido) c.recibido = recibido;
    return n;
  }
  function fotoProductos(c) { return c.lineas.map(function (l) { var p = C.producto(l.p); return { id: p.id, stock: C.copia(p.stock), costo: p.costo }; }); }
  function volverFoto(foto) { foto.forEach(function (f) { var p = C.producto(f.id); p.stock = f.stock; p.costo = f.costo; }); }
  function reemplazar(c, antes) { var i = C.E.compras.indexOf(c); if (i >= 0) C.E.compras[i] = antes; }

  /* ======================== La ficha de una compra ======================== */
  C.ruta(/^compra-(.+)$/, function (id) {
    var c = C.compra(id);
    if (!c) { C.rutas['no-existe'](); return; }
    if (c.importada) { location.replace('#importacion-' + c.id); return; }
    var prov = C.proveedor(c.prov), est = C.estadoCompra(c), falta = C.porPagar(c), pend = c.ingreso === 'pendiente' && !c.anulada;
    var total = C.totalCompra(c), igv = c.comp === 'Factura' ? total - total / (1 + D.igv) : 0, prendas = C.prendasCompra(c);
    // Propuesta: la compra que se llenó con el XML muestra el IGV de la factura, si suma lo mismo
    var igvXml = !!c.xml && c.comp === 'Factura' && Math.abs(total - c.xml.total) < 0.005;
    if (igvXml) igv = c.xml.igv;
    var entraron = prendasEntraron(c);
    // Los datos propios del negocio («Campos a su medida», personalizar.js): los escribe quien compra; los demás, solo los ven
    var propios = (C.camposFichaHTML ? C.camposFichaHTML('compra', c.id, { soloVer: !C.yoPuedo(D.permisoComprar) }) : '');
    // «Imprimir etiquetas»: de lo que ya entró al stock, una etiqueta por prenda (tienda.js)
    var acciones = (c.ingreso === 'hecho' && !c.anulada && C.etiquetasDe ? '<button class="btn btn-2" data-accion="compra-etiquetas" data-id="' + c.id + '">' + C.ic('barcode') + 'Imprimir etiquetas</button>' : '') +
      (falta > 0 && puedePagar() ? '<button class="btn ' + (pend ? 'btn-2' : 'btn-principal') + '" data-accion="pagar-compra" data-id="' + c.id + '">' + C.ic('banknote') + 'Pagar</button>' : '') +
      (puedeComprar() ? '<button class="btn-ico btn-mas" data-accion="menu-compra" data-id="' + c.id + '" aria-haspopup="menu" aria-label="Más acciones">' + C.ic('ellipsis') + '</button>' : '') +
      (pend ? '<button class="btn btn-principal" data-accion="confirmar-llegada" data-id="' + c.id + '">' + C.ic('package') + 'Confirmar lo que llegó</button>' : '');
    var pedidoVsLlego = function (l, i) {
      if (!c.recibido) return '';
      var r = c.recibido[i] || {}, llego = Object.keys(r).reduce(function (a, k) { return a + (+r[k] || 0); }, 0), pidio = C.prendasLinea(l);
      if (llego === pidio) return '';
      return '<p class="estado aviso">' + C.ic('alert') + '<span>Llegaron ' + llego + ' de ' + pidio + '. ' + (pidio - llego === 1 ? 'Faltó 1: reclámela' : 'Faltaron ' + (pidio - llego) + ': reclámelas') + ' al proveedor.</span></p>';
    };
    var html = '<div class="pagina">' +
      C.encabezado({ volver: ['compras', 'Compras'], titulo: prov.nombre,
        bajada: C.estadoHTML(est).replace('class="estado', 'style="font-size:16px;margin-right:8px" class="estado') +
          '<span class="medio">' + comprobante(c) + ' del ' + C.fecha(c.fecha) + '. ' + C.prendas(prendas) + '.</span>',
        acciones: acciones }) +
      (pend ? '<p class="aviso info">' + C.ic('truck', 'ic-16') + '<span>Esta mercadería ' + (c.llega ? C.cuando(c.llega, 'llega', 'debió llegar') : 'todavía no llega') + '. Cuando la tenga, cuente las prendas y toque «Confirmar lo que llegó». Recién ahí se suman al stock.</span></p>' : '') +
      '<div class="dos-col"><div class="bloque">' +
        c.lineas.map(function (l, i) {
          var p = C.producto(l.p), n = C.prendasLinea(l);
          return '<section class="tarjeta bloque" aria-label="' + e(p.nombre) + '">' +
            '<div class="bloque__enc"><a class="prod" href="#producto-' + p.id + '" style="text-decoration:none;color:inherit">' + C.mini(p) + '<span class="prod__texto"><b>' + e(p.nombre) + '</b><span>' + C.prendas(n) + ' a ' + costoTxt(l.costo) + (n === 1 ? '' : ' cada una' + (l.total != null ? ', repartido del lote' : '')) + '</span></span></a>' +
              '<b class="num peso">' + C.soles(l.total != null ? l.total : n * l.costo) + '</b></div>' +
            C.matriz({ p: p, valor: function (k) { return l.cant[k]; }, leer: true }) + pedidoVsLlego(l, i) +
          '</section>';
        }).join('') +
        '<section class="tarjeta bloque" aria-labelledby="t-pagos"><div class="bloque__enc"><h2 id="t-pagos">Pagos</h2>' + (falta > 0 ? '<span class="num peso">Falta ' + C.soles(falta) + '</span>' : '') + '</div>' +
          (c.cuotas && c.cuotas.length > 1 ? '<ol class="lista-simple o4-cuotas" aria-label="Cuotas">' + restaCuotas(c).map(function (q) {
            var pagada = q.resta <= 0.004, venc = !pagada && C.diasHasta(q.vence) < 0;
            return '<li class="fila-ajuste"><span class="fila-ajuste__texto"><b>' + e(q.t) + '</b><span class="suave chico">' + (q.resta > 0.004 && q.resta < q.monto ? 'Faltan ' + C.soles(q.resta) + ' de ' + C.soles(q.monto) + ', vence el ' + C.fecha(q.vence) : 'Vence el ' + C.fecha(q.vence)) + '</span></span>' +
              '<span class="fila-ajuste__fin">' + C.estadoHTML(pagada ? { t: 'Pagada', tono: 'ok', ic: 'circle-check' } : venc ? { t: 'Vencida', tono: 'error', ic: 'alert' } : { t: 'Por pagar', tono: 'neutro', ic: 'clock' }) + '<b class="num">' + C.soles(q.monto) + '</b></span></li>';
          }).join('') + '</ol>' : '') +
          (c.pagos.length ? '<div class="lista-simple">' + c.pagos.map(function (pg) {
            var m = C.medio(pg.medio);
            return '<div style="display:flex;gap:12px;align-items:center;padding:12px 0">' + C.ic(m.icono) + '<span style="flex:1">' + e(m.nombre) + '<br><span class="suave chico">' + C.fecha(pg.fecha) + ', ' + C.hora(pg.fecha) + '</span>' +
              (pg.constancia ? ' <button class="enlace chico" data-accion="pp-constancia" data-id="' + e(pg.constancia) + '">Constancia ' + e(pg.constancia) + '</button>' : '') + '</span><b class="num peso">' + C.soles(pg.monto) + '</b></div>';
          }).join('') + '</div>' : '<p class="medio" style="margin:0">Todavía no le paga.' + (c.anulada || (c.cuotas && c.cuotas.length > 1) ? '' : ' ' + e(C.cuando(c.vence, 'Vence', 'Venció')) + '.') + '</p>') +
        '</section>' +
        '<section class="tarjeta bloque" aria-labelledby="t-chist"><h2 id="t-chist">Historial</h2><ol class="lista-simple" style="list-style:none;margin:0;padding:0">' +
          c.historial.slice().reverse().map(function (h) {
            return '<li style="display:flex;gap:12px;padding:10px 0">' + C.ic('history', 'ic-16') + '<span style="flex:1">' + e(h.texto) + '<br><span class="suave chico">' + e(C.persona(h.quien).nombre) + ', ' + C.fecha(h.fecha) + ' a las ' + C.hora(h.fecha) + '</span></span></li>';
          }).join('') + '</ol></section>' +
      '</div>' +
      '<aside class="pegado">' +
        '<section class="tarjeta bloque"><h2>Cuentas</h2><dl class="resumen-filas">' +
          (igv ? '<dt>' + (igvXml ? 'IGV de la factura' : 'IGV incluido') + '</dt><dd class="num">' + C.soles(igv) + '</dd>' : '') +
          '<dt>Total</dt><dd class="num">' + C.soles(total) + '</dd>' +
          '<dt>Pagado</dt><dd class="num">' + C.soles(C.pagado(c)) + '</dd>' +
          '<dt class="grande">Falta pagar</dt><dd class="grande num">' + C.soles(falta) + '</dd></dl>' +
          (falta > 0 ? '<p class="chico medio" style="margin:0">' + e(C.cuando(c.vence, 'Vence', 'Venció')) + (C.diasHasta(c.vence) >= 7 ? '' : ', el ' + C.fecha(c.vence)) + '.</p>' : '') +
        '</section>' +
        '<section class="tarjeta bloque"><h2>Proveedor</h2><p style="margin:0">' + e(prov.nombre) + '<br><span class="suave chico">RUC ' + e(prov.ruc) + '</span></p>' +
          '<button class="enlace" data-accion="compras-de" data-prov="' + c.prov + '" style="align-self:flex-start">Ver todas sus compras</button></section>' +
        (propios ? '<section class="tarjeta bloque" aria-labelledby="t-cpropios"><h2 id="t-cpropios">Más datos</h2>' +
          (C.yoPuedo(D.permisoComprar) ? '' : '<p class="suave chico" style="margin:0">' + e(C.textoSinPermiso(D.permisoComprar)) + '</p>') + propios + '</section>' : '') +
        (c.ingreso === 'hecho' && !c.anulada ? '<div class="ganancia">' + C.ic('package') + '<span>' + (entraron === 1 ? '1 prenda entró' : C.numero(entraron) + ' prendas entraron') + ' al stock de ' + e(C.sede(c.sede).nombre) + (c.fechaIngreso ? ' el ' + C.fecha(c.fechaIngreso) : '') + '.</span></div>' : '') +
      '</aside></div></div>';
    C.pantalla({ titulo: prov.nombre, activo: 'compras', html: html });
  });

  Object.assign(C.acciones, {
    'compras-de': function (el) { C.E.filtros.compras.guardado = 'todas'; C.E.filtros.compras.q = C.proveedor(el.dataset.prov).nombre; C.guardar(); C.ir('compras'); },
    'menu-compra': function (el) {
      var c = C.compra(el.dataset.id), items = [];
      items.push({ t: 'Copiar como nueva compra', icono: 'copy', fn: function () {
        C.E.borradores.compra = null;
        var b = borrador();
        b.prov = c.prov; b.comp = c.comp;
        b.lineas = c.lineas.map(function (l) { return { p: l.p, cant: C.copia(l.cant), costo: C.producto(l.p).costo }; });
        C.guardar(); C.ir('compra-nueva');
      } });
      if (!c.anulada) items.push('-', { t: 'Anular la compra', icono: 'ban', fn: function () { abrirAnular(c); } });
      C.menu(el, items, 'der');
    },
    'pagar-compra': function (el) { abrirPago(C.compra(el.dataset.id)); },
    'confirmar-llegada': function (el) { abrirLlegada(C.compra(el.dataset.id)); },
    // Lleva a «Etiquetas» con una etiqueta por cada prenda de la compra
    'compra-etiquetas': function (el) {
      var c = C.compra(el.dataset.id);
      if (!c || !C.etiquetasDe) return;
      C.etiquetasDe({ compra: c.id });
      setTimeout(function () { C.aviso('Cargamos ' + C.cuenta(C.prendasCompra(c), 'etiqueta', 'etiquetas') + ': una por cada prenda de la compra.', { icono: 'barcode' }); }, 30);
    }
  });

  C.abrirPago = function (c) { abrirPago(c); };
  // La compra en cuotas vence con la primera cuota que falta. La usa bancos.js al anotar un pago desde el extracto
  C.venceAlDia = function (c) { return venceAlDia(c); };
  function abrirPago(c) {
    // Paga quien tiene el permiso, igual que en «Pagos a proveedores»
    if (!puedePagar()) { C.aviso('No tiene permiso para pagar a proveedores. Pídaselo a quien lleva los pagos.', { icono: 'lock' }); return; }
    var falta = C.porPagar(c), prov = C.proveedor(c.prov);
    // En una compra en cuotas se propone pagar la primera cuota que falta
    var cuota = c.cuotas ? restaCuotas(c).find(function (q) { return q.resta > 0.004; }) : null, sug = cuota ? Math.min(cuota.resta, falta) : falta;
    var est = { medio: 'transferencia', monto: sug };
    C.panel({
      titulo: 'Pagar a ' + prov.nombre,
      html: '<div class="vuelto"><span class="medio">Falta pagar</span><b>' + C.soles(falta) + '</b></div>' +
        (cuota ? '<p class="medio chico" style="margin:0">Toca la ' + e(minus(cuota.t)) + ': ' + C.soles(cuota.resta) + ', ' + e(minus(C.cuando(cuota.vence, 'Vence', 'Venció'))) + '.</p>' : '') +
        '<div class="campo"><label for="p-monto">¿Cuánto paga ahora?</label><input class="control control-monto" id="p-monto" inputmode="decimal" value="' + e(C.soles(sug)) + '">' +
          '<span class="campo__nota">' + (cuota ? 'Si paga más, se aplica a las cuotas que siguen.' : 'Si paga una parte, el resto queda por pagar con la misma fecha.') + '</span><div id="p-error"></div></div>' +
        '<div class="campo"><span class="campo__rotulo" id="r-pmedio">¿Cómo le paga?</span><div class="opciones" role="radiogroup" aria-labelledby="r-pmedio">' +
          D.medios.map(function (m) { return '<button class="opcion" role="radio" aria-checked="' + (m.id === est.medio) + '" data-medio="' + m.id + '">' + C.ic(m.icono) + e(m.nombre) + '</button>'; }).join('') + '</div></div>' +
        '<div class="campo"><label for="p-desde">¿De dónde sale el dinero?</label><select class="control" id="p-desde">' +
          D.lugaresDinero.map(function (x) { return '<option value="' + x.id + '"' + (x.id === 'banco' ? ' selected' : '') + '>' + e(x.nombre) + ', hay ' + e(C.soles(C.saldoLugar(x.id))) + '</option>'; }).join('') + '</select></div>',
      pie: '<button class="btn btn-principal" id="ok-pago">' + C.ic('check') + 'Pagar ' + C.soles(sug) + '</button>',
      alMontar: function (el) {
        var ok = el.querySelector('#ok-pago'), monto = el.querySelector('#p-monto');
        el.querySelector('.opciones').addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-medio]'); if (!b) return;
          est.medio = b.dataset.medio;
          el.querySelectorAll('[data-medio]').forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); });
        });
        function revisar() {
          var n = C.leerMonto(monto.value), error = '';
          if (isNaN(n) || n <= 0) error = 'Escriba cuánto paga.';
          else if (n > falta + 0.005) error = 'Es más de lo que falta pagar (' + C.soles(falta) + ').';
          el.querySelector('#p-error').innerHTML = error ? '<p class="campo__error">' + C.ic('alert', 'ic-16') + '<span>' + e(error) + '</span></p>' : '';
          monto.setAttribute('aria-invalid', String(!!error));
          ok.setAttribute('aria-disabled', String(!!error));
          if (!error) { est.monto = Math.round(n * 100) / 100; ok.innerHTML = C.ic('check') + 'Pagar ' + C.soles(est.monto); }
          return !error;
        }
        monto.addEventListener('input', revisar);
        monto.addEventListener('change', function () { if (revisar()) monto.value = C.soles(est.monto); });
        ok.addEventListener('click', function () {
          if (!revisar()) { monto.focus(); return; }
          // Sacar dinero del negocio pide el código que llega al correo de quien paga
          C.dosPasos({ texto: 'Para pagar ' + C.soles(est.monto) + ', escriba el código que le enviamos a su correo.', boton: 'Pagar ' + C.soles(est.monto), fn: function () {
            var antes = C.copia(c), foto = C.o4 ? C.o4.foto() : null, quien = C.E.sesion.persona, desde = el.querySelector('#p-desde').value, ahora = C.ahora();
            var pago = { medio: est.medio, monto: est.monto, fecha: ahora, desde: desde };
            // Cada pago deja su constancia (ola 4)
            if (x4()) pago.constancia = nuevaConstancia([{ nombre: prov.nombre, ref: (c.serie || c.comp) + (cuota ? ', ' + minus(cuota.t) : ''), monto: est.monto }], pago).id;
            c.pagos.push(pago);
            venceAlDia(c);
            var queda = C.porPagar(c);
            c.historial.push({ fecha: ahora, texto: 'Pagó ' + C.soles(est.monto) + ' con ' + C.medio(est.medio).nombre.toLowerCase() + (queda > 0 ? '. Faltan ' + C.soles(queda) : '. Quedó pagada'), quien: quien });
            if (x4()) cerrarProgramados(pago.constancia);
            C.guardar(); C.cerrarTodo(); C.resolver();
            C.aviso(queda > 0 ? 'Pago anotado. Faltan ' + C.soles(queda) + '.' : 'Pago anotado. La compra quedó pagada.', { boton: 'Deshacer', fn: function () {
              if (foto) { C.o4.volver(foto); return; }
              reemplazar(c, antes); C.guardar(); C.resolver();
            } });
          } });
        });
      }
    });
  }

  function abrirLlegada(c) {
    var recibido = c.lineas.map(function (l) { return C.copia(l.cant); });
    var pedido = C.prendasCompra(c);
    C.panel({
      titulo: 'Confirmar lo que llegó',
      html: '<p class="medio" style="margin:0">Cuente las prendas. Ya escribimos lo que pidió: cambie solo lo que no cuadre.</p>' +
        '<div class="campo"><label for="l-sede">Entra al stock de</label><select class="control" id="l-sede">' +
          D.sedes.map(function (s) { return '<option value="' + s.id + '"' + (s.id === (c.sede || C.E.sesion.sede) ? ' selected' : '') + '>Sede ' + e(s.nombre) + '</option>'; }).join('') + '</select></div>' +
        // Propuesta: no está en las olas 0 a 4. Escanear al recibir, como en Conteos: cada código suma una prenda
        '<div class="bloque cx-escaneo" style="gap:8px"><div class="ct-busca">' +
          '<div class="campo"><label for="l-lector">O escanee cada prenda</label><div class="control-ico">' + C.ic('scan') +
            '<input class="control" id="l-lector" autocomplete="off" inputmode="numeric" placeholder="Con el lector, suma una"></div></div>' +
          '<button type="button" class="btn btn-2" id="l-camara">' + C.ic('camera') + 'Escanear con la cámara</button></div>' +
          '<div id="l-modo" class="chico" aria-live="polite"></div></div>' +
        c.lineas.map(function (l, i) {
          var p = C.producto(l.p);
          return '<div class="bloque" style="gap:8px"><div class="prod">' + C.mini(p) + '<span class="prod__texto"><b>' + e(p.nombre) + '</b><span>Pidió ' + C.numero(C.prendasLinea(l)) + '</span></span></div>' +
            C.matriz({ p: p, valor: function (k) { return recibido[i][k]; }, entrada: 'l-cant', attrs: 'data-l="' + i + '"' }) + '</div>';
        }).join('') + '<div id="l-dif" aria-live="polite"></div><div id="l-costos"></div>',
      pie: '<button class="btn btn-principal" id="ok-llegada"></button>',
      alMontar: function (el) {
        var ok = el.querySelector('#ok-llegada');
        // Lo importado entra con lo que cuesta cada prenda puesta en su tienda
        var imp = c.importada ? C.costoImportacion(c) : null;
        function sumaDe(r) { return Object.keys(r).reduce(function (b, k) { return b + (+r[k] || 0); }, 0); }
        function suma() { return recibido.reduce(function (a, r) { return a + Object.keys(r).reduce(function (b, k) { return b + (+r[k] || 0); }, 0); }, 0); }
        function actualizar() {
          var llego = suma(), sede = C.sede(el.querySelector('#l-sede').value).nombre;
          // RF-CAT-09: antes de confirmar, cómo queda el costo de cada prenda con lo que llegó
          el.querySelector('#l-costos').innerHTML = cambioCostoHTML(c.lineas.map(function (l, i) { return { p: C.producto(l.p), entran: sumaDe(recibido[i]), costo: imp ? imp.lineas[i].unit : l.costo }; }));
          el.querySelector('#l-dif').innerHTML = llego < pedido
            ? '<p class="aviso">' + C.ic('alert', 'ic-16') + '<span>' + (pedido - llego === 1 ? 'Llegó 1 prenda' : 'Llegaron ' + (pedido - llego) + ' prendas') + ' menos de lo pedido. Queda anotado en el historial para reclamarlas.</span></p>'
            : llego > pedido ? '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>' + (llego - pedido === 1 ? 'Llegó 1 prenda' : 'Llegaron ' + (llego - pedido) + ' prendas') + ' más de lo pedido.</span></p>' : '';
          ok.setAttribute('aria-disabled', String(!llego));
          ok.innerHTML = C.ic('package') + (llego ? 'Sumar ' + C.prendas(llego) + ' al stock de ' + e(sede) : 'Escriba lo que llegó');
        }
        el.addEventListener('input', function (ev) {
          var t = ev.target;
          if (!t.classList.contains('celda-input')) return;
          var n = C.leerCelda(t), r = recibido[+t.dataset.l];
          if (n) r[t.dataset.clave] = n; else delete r[t.dataset.clave];
          C.sumarMatriz(t.closest('table'));
          actualizar();
        });
        el.querySelector('#l-sede').addEventListener('change', actualizar);
        /* Propuesta: escanear al recibir. La primera lectura deja la cuadrícula en cero y cada código suma
           una prenda, como en Conteos. «Volver a lo que pidió» deja la cuadrícula como estaba. */
        var lector = el.querySelector('#l-lector'), modo = el.querySelector('#l-modo'), pidio = null;
        function pintarCeldas() {
          el.querySelectorAll('.celda-input[data-l]').forEach(function (x) {
            var n = recibido[+x.dataset.l][x.dataset.clave] || 0;
            x.value = n ? n : ''; x.classList.toggle('lleno', n > 0);
          });
          el.querySelectorAll('table.matriz').forEach(C.sumarMatriz);
        }
        function pintarModo() {
          modo.innerHTML = pidio
            ? C.estadoHTML({ t: (suma() === 1 ? 'Va 1 leída' : 'Van ' + C.numero(suma()) + ' leídas') + ' de ' + C.numero(pedido) + '.', tono: 'ok', ic: 'scan' }) + ' <button type="button" class="enlace chico" id="l-volver">Volver a lo que pidió</button>'
            : '<span class="suave">Al leer la primera, la cuadrícula empieza en cero y cada código suma una.</span>';
        }
        function buscar(q) { var r = C.varianteDeBarras ? C.varianteDeBarras(q) : porBarras(q); return r && r.p ? r : null; }
        function leer(r, como) {
          var i = r ? c.lineas.findIndex(function (l) { return l.p === r.p.id; }) : -1;
          if (i < 0) { C.aviso('Esa prenda no es parte de esta compra. Déjela aparte.', { icono: 'alert' }); lector.focus(); return; }
          if (!pidio) { pidio = C.copia(recibido); recibido.forEach(function (x, j) { recibido[j] = {}; }); }
          var k = r.clave, n = (recibido[i][k] || 0) + 1, quiso = c.lineas[i].cant[k] || 0;
          recibido[i][k] = n;
          pintarCeldas(); actualizar(); pintarModo();
          var cel = Array.prototype.find.call(el.querySelectorAll('.celda-input[data-l="' + i + '"]'), function (x) { return x.dataset.clave === k; });
          if (cel) { cel.classList.add('cx-recien'); setTimeout(function () { cel.classList.remove('cx-recien'); }, 900); }
          C.aviso(como + ' ' + r.p.nombre + (k ? ', ' + C.etiquetaVariante(r.p, k) : '') + '. ' + (quiso ? 'Van ' + n + ' de ' + quiso + '.' : 'Van ' + n + ': no estaba en lo que pidió.'), { icono: 'scan', ms: 2600 });
          lector.focus({ preventScroll: true });
        }
        // El lector escribe el código de golpe: si ya es uno conocido, suma. Si no, espera al Enter
        lector.addEventListener('input', function () {
          var q = lector.value.trim();
          if (!/^\d+$/.test(q) || (D.largosBarras || [13]).indexOf(q.length) < 0) return;
          var r = buscar(q);
          if (r) { lector.value = ''; leer(r, 'Leímos'); }
        });
        lector.addEventListener('keydown', function (ev) {
          if (ev.key !== 'Enter') return;
          ev.preventDefault();
          var q = lector.value.trim(), r = q ? buscar(q) : null;
          if (!q) return;
          lector.value = '';
          if (r) leer(r, 'Leímos');
          else C.aviso('No conocemos ese código. Revise la etiqueta o escriba la cantidad en la cuadrícula.', { icono: 'alert' });
        });
        // En la maqueta, la cámara lee la siguiente prenda que falta
        el.querySelector('#l-camara').addEventListener('click', function () {
          var sig = null;
          c.lineas.some(function (l, i) {
            return Object.keys(l.cant).some(function (k) {
              if ((l.cant[k] || 0) > (pidio ? recibido[i][k] || 0 : 0)) { sig = { p: C.producto(l.p), clave: k }; return true; }
              return false;
            });
          });
          if (sig) leer(sig, 'La cámara leyó');
          else C.aviso('Ya leyó todo lo que pidió. Si llegó más, escanéelo con el lector.', { icono: 'circle-check' });
        });
        el.addEventListener('click', function (ev) {
          if (!ev.target.closest('#l-volver') || !pidio) return;
          pidio.forEach(function (x, j) { recibido[j] = x; });
          pidio = null;
          pintarCeldas(); actualizar(); pintarModo();
          lector.focus({ preventScroll: true });
        });
        el.addEventListener('input', function (ev) { if (pidio && ev.target.classList.contains('celda-input')) pintarModo(); });
        pintarModo();
        actualizar();
        ok.addEventListener('click', function () {
          if (ok.getAttribute('aria-disabled') === 'true') return;
          var sede = el.querySelector('#l-sede').value, antes = C.copia(c), foto = fotoProductos(c), quien = C.E.sesion.persona;
          var n = ingresar(c, recibido, sede);
          c.historial.push({ fecha: C.ahora(), texto: 'Llegó la mercadería: ' + (n === 1 ? 'se sumó 1 prenda' : 'se sumaron ' + n + ' prendas') + ' al stock de ' + C.sede(sede).nombre + (n < pedido ? (pedido - n === 1 ? '. Faltó 1' : '. Faltaron ' + (pedido - n)) : ''), quien: quien });
          C.guardar(); C.cerrarTodo(); C.resolver();
          C.aviso((n === 1 ? 'Se sumó 1 prenda' : 'Se sumaron ' + n + ' prendas') + ' al stock de ' + C.sede(sede).nombre + '.', { icono: 'package', boton: 'Deshacer', fn: function () {
            volverFoto(foto); reemplazar(c, antes); C.guardar(); C.resolver();
          } });
        });
      }
    });
  }

  // Lo que de verdad entró al stock: lo contado al llegar, o lo pedido si no se contó aparte
  function prendasEntraron(c) {
    return c.recibido ? c.recibido.reduce(function (a, r) { return a + Object.keys(r).reduce(function (b, k) { return b + (+r[k] || 0); }, 0); }, 0) : C.prendasCompra(c);
  }
  function abrirAnular(c) {
    var hecho = c.ingreso === 'hecho', prendas = prendasEntraron(c);
    C.panel({
      titulo: 'Anular la compra',
      html: '<p class="medio" style="margin:0">La compra queda en la lista como anulada y no cuenta en sus reportes.</p>' +
        (hecho ? '<p class="aviso">' + C.ic('alert', 'ic-16') + '<span>' + (prendas === 1 ? 'La prenda sale' : 'Las ' + prendas + ' prendas salen') + ' del stock de ' + e(C.sede(c.sede).nombre) + '. Hágalo solo si las devolvió al proveedor.</span></p>' : '') +
        (C.pagado(c) > 0 ? '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Ya le pagó ' + C.soles(C.pagado(c)) + '. Pídale al proveedor que se lo devuelva.</span></p>' : '') +
        '<div class="campo"><label for="motivo-canular">Motivo</label><input class="control" id="motivo-canular" data-foco placeholder="Por ejemplo: la registré dos veces"></div>',
      pie: '<button class="btn btn-principal" data-accion="anular-compra-ok" data-id="' + c.id + '">' + C.ic('ban') + 'Anular la compra</button>'
    });
  }
  C.acciones['anular-compra-ok'] = function (el) {
    var c = C.compra(el.dataset.id), inp = document.getElementById('motivo-canular'), motivo = inp.value.trim();
    if (!motivo) { inp.setAttribute('aria-invalid', 'true'); inp.placeholder = 'Escriba por qué la anula'; inp.focus(); return; }
    var antes = C.copia(c), foto = fotoProductos(c);
    if (c.ingreso === 'hecho') {
      c.lineas.forEach(function (l, i) {
        var p = C.producto(l.p), salio = c.recibido ? c.recibido[i] : l.cant;
        Object.keys(salio).forEach(function (k) { if (p.stock[k]) p.stock[k][c.sede] = Math.max(0, (p.stock[k][c.sede] || 0) - (+salio[k] || 0)); });
      });
    }
    c.anulada = true;
    c.historial.push({ fecha: C.ahora(), texto: 'Anulada: ' + motivo, quien: C.E.sesion.persona });
    C.guardar(); C.cerrarTodo(); C.resolver();
    C.aviso('La compra quedó anulada.', { icono: 'ban', boton: 'Deshacer', fn: function () { volverFoto(foto); reemplazar(c, antes); C.guardar(); C.resolver(); } });
  };
  /* ======================================================================
     Ola 4, «Canales y abastecimiento»: la importación y los pagos a proveedores.
     La importación: proveedor del extranjero, dólares, tipo de cambio, flete,
     seguro, impuestos y gastos de aduana, y cuánto le cuesta cada prenda puesta
     en su tienda. Los pagos: lo que vence en el tiempo, las cuotas, pagar varios
     a la vez desde un lugar de dinero, la constancia y los pagos programados.
     Los datos de la importación (tasas, etapas, adelantos) están en canales.js.
     ====================================================================== */
  Object.assign(D, {
    // Quién ve lo que debe a sus proveedores y quién les paga: los dos permisos están en el
    // catálogo de datos.js («Compras y pagos»). Qué rol trae «pagar-proveedores» es una propuesta.
    permisosPagos: { ver: 'ver-ganancia', pagar: 'pagar-proveedores' },
    // Registrar una compra o una importación es ingresar mercadería: pide ese mismo permiso, el que ya pide
    // «Reposición». Propuesta: por decidir si quien registra sin ver costos ve el costo anterior ya escrito.
    permisoComprar: 'stock',
    // Una importación nueva: el adelanto que se propone y a cuántos días vence el saldo y llega la
    // mercadería, si usted no dice otra cosa. Propuesta.
    importacionNueva: { adelanto: 0.3, saldoDias: 30, llegaDias: 45 },
    // El nombre de la moneda en que se importa, en plural y en singular, para los textos
    monedaImportacion: { nombre: 'dólares', unidad: 'dólar' }
  });
  /* Compras hechas y la ficha de cada compra llevan el costo de cada prenda: las abre quien ve costos o quien
     compra (propuesta). Quien solo vende no ve costos, como dice su rol, y sigue lo que pidió en «Pedidos de su
     equipo». Registrar una compra o una importación lo dice su propia pantalla. Las rutas exactas van primero */
  var VER_COMPRAS = { alguno: ['ver-ganancia', D.permisoComprar] };
  C.puedePedirMercaderia = function () {
    var h = 'pedidos-internos';
    return C.existeRuta(h) && !C.rutaSinPlan(h) && !C.moduloApagado(h) && !C.rutaSinPermiso(h);
  };
  function sinVerCompras(titulo, pide, activo) {
    return { pide: pide || VER_COMPRAS, titulo: titulo, activo: activo || 'compras',
      get texto() { return C.puedePedirMercaderia() ? 'Lo que necesite para su sede, pídalo en «Pedidos de su equipo».' : 'Si ve que algo se está acabando, avíselo a quien hace las compras.'; },
      get boton() { return C.puedePedirMercaderia() ? ['pedidos-internos', 'Pedidos de su equipo'] : null; } };
  }
  Object.assign(D.permisosRutas, {
    'compra-nueva': { pide: null },
    'importacion-nueva': { pide: null },
    'compras': sinVerCompras('Compras hechas'),
    'compra-': sinVerCompras('Una compra'),
    'importacion-': sinVerCompras('Una importación'),
    // Las dos ya se cerraban en su pantalla; así tampoco salen en el menú de quien no las abre
    'reposicion': sinVerCompras('Reposición', D.permisoComprar, 'reposicion'),
    'pagos-proveedores': { pide: D.permisosPagos.ver, titulo: 'Usted debe', activo: 'pagos-proveedores', texto: 'Muestra lo que el negocio debe a sus proveedores.' }
  });
  // Las acciones de comprar y de pagar piden esos mismos permisos (D.permisosAcciones, en datos.js)
  ['nuevo-proveedor', 'comprar-a', 'importar-a', 'comprar-mas', 'guardar-compra', 'imp-guardar'].forEach(function (a) { D.permisosAcciones[a] = D.permisoComprar; });
  ['pagar-compra', 'pp-pagar', 'pp-pagar-elegidas', 'pp-prog-pagar', 'pp-programar-elegidas', 'imp-pagar'].forEach(function (a) { D.permisosAcciones[a] = D.permisosPagos.pagar; });
  function r2(n) { return Math.round(n * 100) / 100; }
  function sumar(l, fn) { return l.reduce(function (a, x) { return a + fn(x); }, 0); }
  function x4() { return C.ola4 ? C.ola4() : null; }
  function prop() { return C.o4 ? C.o4.PROP : '<span class="etiqueta">Propuesta</span>'; }
  // La primera letra en minúscula, salvo que el texto empiece con una sigla («IGV de la importación»)
  function minus(t) { return /^[A-ZÁÉÍÓÚÑ]{2}/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1); }
  // Cómo se llama la moneda de la importación («dólares», «dólar»): es un dato. Vale el de
  // D.importacion (canales.js) si lo trae; si no, el de D.monedaImportacion, aquí arriba
  function moneda(cual) { return D.importacion[cual] || D.monedaImportacion[cual]; }
  function numero4(n) { return String(n).padStart(4, '0'); }
  function puedePagar() { return C.yoPuedo(D.permisosPagos.pagar); }
  var fMoneda = {};
  function usd(n) {
    // El símbolo de la moneda es un dato de la importación; el número lo escribe el formateador del idioma
    if (!fMoneda.n) fMoneda.n = new Intl.NumberFormat(D.idioma, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return D.importacion.simbolo + ' ' + fMoneda.n.format(r2(n || 0));
  }
  function tasaTexto(t) { return new Intl.NumberFormat(D.idioma, { style: 'percent', maximumFractionDigits: 1 }).format(t); }
  function nombreLugar(id) { return C.lugar(id).nombre; }

  // Lo que ya pagó se aplica a las cuotas en orden: la primera se paga primero
  function restaCuotas(c) {
    var pag = C.pagado(c);
    return (c.cuotas || []).map(function (q) { var usa = Math.min(pag, q.monto); pag = r2(pag - usa); return { t: q.t, monto: q.monto, vence: q.vence, resta: r2(q.monto - usa) }; });
  }
  // La compra vence cuando vence la primera cuota que falta pagar
  function venceAlDia(c) {
    if (!c.cuotas) return;
    var q = restaCuotas(c).find(function (x) { return x.resta > 0.004; });
    if (q) c.vence = q.vence;
  }

  /* ---------- El costo de una importación, repartido entre las prendas ---------- */
  // Cada impuesto se calcula sobre su «base» (D.importacion.impuestos). El flete, el seguro, los
  // impuestos que suman al costo y los gastos se reparten según D.importacion.reparto.
  C.costoImportacion = function (c, regimen) {
    var I = D.importacion, tc = +c.tc || I.tipoCambio;
    regimen = regimen || ((C.E && C.E.negocioDatos) || {}).regimen;
    var descuenta = I.descuentanIgv.indexOf(regimen) >= 0;
    var ls = c.lineas.map(function (l) { var n = C.prendasLinea(l); return { p: l.p, n: n, fobUsd: n * (+l.fob || 0), fob: r2(n * r2((+l.fob || 0) * tc)) }; });
    var prendas = sumar(ls, function (l) { return l.n; }), fobUsd = sumar(ls, function (l) { return l.fobUsd; }), fob = r2(sumar(ls, function (l) { return l.fob; }));
    var flete = r2((+c.flete || 0) * tc), seguro = r2((+c.seguro || 0) * tc), cif = r2(fob + flete + seguro), val = { cif: cif };
    var imps = I.impuestos.map(function (t) {
      var base = r2(t.base.reduce(function (a, b) { return a + (val[b] || 0); }, 0)), m = r2(base * t.tasa);
      val[t.id] = m;
      return { id: t.id, t: t.t, d: t.d, tasa: t.tasa, base: base, monto: m, alCosto: !(t.seDescuenta && descuenta) };
    });
    var impCosto = r2(sumar(imps, function (t) { return t.alCosto ? t.monto : 0; })), impPagar = r2(sumar(imps, function (t) { return t.monto; }));
    var gastos = r2(sumar(c.gastos || [], function (g) { return +g.monto || 0; }));
    ls.forEach(function (l) {
      var parte = I.reparto === 'valor' ? (fob ? l.fob / fob : 0) : (prendas ? l.n / prendas : 0);
      var u = function (m) { return l.n ? m * parte / l.n : 0; };
      l.uFob = l.n ? l.fob / l.n : 0; l.uFlete = u(flete + seguro); l.uImp = u(impCosto); l.uGastos = u(gastos);
      // Sin redondear: así las prendas suman justo lo que cuesta la importación. C.soles redondea al mostrar
      l.unit = l.uFob + l.uFlete + l.uImp + l.uGastos;
    });
    return { tc: tc, descuenta: descuenta, regimen: regimen, prendas: prendas, fobUsd: fobUsd, fob: fob, flete: flete, seguro: seguro, cif: cif, impuestos: imps,
      impCosto: impCosto, impPagar: impPagar, sinCosto: r2(impPagar - impCosto), gastos: gastos, total: r2(fob + flete + seguro + impCosto + gastos), lineas: ls };
  };
  // Lo que falta pagar de flete e impuestos sigue a la cuenta de hoy
  function cargosAlDia(c) {
    if (!c.importada || !c.cargos) return;
    var k = C.costoImportacion(c);
    c.cargos.forEach(function (g) {
      if (g.pagado) return;
      if (g.id === 'flete') g.monto = r2(k.flete + k.seguro);
      if (g.id === 'impuestos') g.monto = k.impPagar;
    });
  }

  /* ---------- Todo lo que usted debe a sus proveedores, con su clave y su fecha ---------- */
  // Claves: «compra:id» o «compra:id:cuota», «cargo:compra:cargo», «orden:id» y «consigna:id»
  C.deudasProveedores = function () {
    var r = [], x = x4();
    C.E.compras.forEach(function (c) {
      if (c.anulada) return;
      cargosAlDia(c);
      var prov = C.proveedor(c.prov), ref = c.serie || c.comp, ruta = rutaCompra(c), ic = c.importada ? 'globe' : 'shopping-bag';
      if (C.porPagar(c) > 0) {
        if (c.cuotas && c.cuotas.length) restaCuotas(c).forEach(function (q, i) {
          if (q.resta > 0.004) r.push({ clave: 'compra:' + c.id + ':' + i, tipo: 'compra', nombre: prov.nombre, prov: c.prov, ref: ref + ', ' + minus(q.t), monto: q.resta, vence: q.vence, ruta: ruta, icono: ic });
        });
        else r.push({ clave: 'compra:' + c.id, tipo: 'compra', nombre: prov.nombre, prov: c.prov, ref: ref, monto: C.porPagar(c), vence: c.vence, ruta: ruta, icono: ic });
      }
      (c.cargos || []).forEach(function (g) {
        if (!g.pagado && g.monto > 0) r.push({ clave: 'cargo:' + c.id + ':' + g.id, tipo: 'cargo', nombre: g.a || g.t, ref: ref + ', ' + (g.a && g.a !== g.t ? minus(g.t) : 'gasto de la importación'), monto: g.monto, vence: g.vence, ruta: ruta, icono: g.id === 'impuestos' ? 'landmark' : g.id === 'flete' ? 'truck' : 'receipt' });
      });
    });
    if (x && C.o4) {
      x.ordenes.forEach(function (o) {
        var d = C.o4.deudaOrden(o);
        if (d <= 0) return;
        var tal = C.proveedor(o.taller), ult = o.entregas.length ? o.entregas[o.entregas.length - 1].fecha : o.fecha;
        r.push({ clave: 'orden:' + o.id, tipo: 'orden', nombre: tal.nombre, prov: o.taller, ref: 'Orden ' + o.id + ', confección de lo entregado', monto: d, vence: ult + (tal.plazo || 0) * DIA, ruta: 'orden-' + o.id, icono: 'scissors' });
      });
      x.recibidas.forEach(function (q) {
        var d = C.o4.deudaRecibida(q);
        if (d > 0) r.push({ clave: 'consigna:' + q.id, tipo: 'consigna', nombre: C.proveedor(q.prov).nombre, prov: q.prov, ref: 'Consignación ' + q.id + ', lo que vendió', monto: d, vence: C.o4.venceRecibida(q), ruta: 'consignaciones', icono: 'handshake' });
      });
    }
    return r.sort(function (a, b) { return a.vence - b.vence; });
  };
  function tramo(ms) {
    var d = C.diasHasta(ms), hoy = new Date(C.HOY), v = new Date(ms), sem = D.tramosPago.find(function (t) { return t.dias; });
    if (d < 0) return 'vencido';
    if (sem && d < sem.dias) return 'semana';
    var mh = hoy.getFullYear() * 12 + hoy.getMonth(), mv = v.getFullYear() * 12 + v.getMonth();
    return mv === mh ? 'mes' : mv === mh + 1 ? 'proximo' : 'despues';
  }
  function esActivo(p) { return !p.estado || p.estado === 'activo'; }
  function programadoDe(clave) { var x = x4(); return x ? x.programados.find(function (p) { return p.estado !== 'cancelado' && p.estado !== 'hecho' && p.claves.indexOf(clave) >= 0; }) : null; }
  // Un pago programado queda hecho cuando ya no falta pagar nada de lo que tenía
  function cerrarProgramados(constancia) {
    var x = x4(), quedan = C.deudasProveedores().map(function (d) { return d.clave; });
    x.programados.forEach(function (p) {
      if (p.estado === 'cancelado' || p.estado === 'hecho') return;
      if (!p.claves.some(function (k) { return quedan.indexOf(k) >= 0; })) { p.estado = 'hecho'; p.hecho = { fecha: C.ahora(), constancia: constancia }; }
    });
  }
  // Anota el pago de una deuda donde corresponde: la compra, el cargo, la orden o la consignación
  function aplicarPago(d, pg) {
    var p = d.clave.split(':'), quien = C.E.sesion.persona, x = x4(), medio = C.medio(pg.medio).nombre.toLowerCase();
    if (p[0] === 'compra') {
      var c = C.compra(p[1]), cu = p[2] != null && c.cuotas ? c.cuotas[+p[2]] : null;
      c.pagos.push({ medio: pg.medio, monto: d.monto, fecha: pg.fecha, desde: pg.desde, constancia: pg.constancia });
      c.historial.push({ fecha: pg.fecha, texto: 'Pagó ' + C.soles(d.monto) + (cu ? ', ' + minus(cu.t) : '') + ', con ' + medio, quien: quien });
      venceAlDia(c);
    } else if (p[0] === 'cargo') {
      var c2 = C.compra(p[1]), g = c2.cargos.find(function (y) { return y.id === p[2]; });
      g.pagado = { fecha: pg.fecha, desde: pg.desde, medio: pg.medio, constancia: pg.constancia, quien: quien };
      c2.historial.push({ fecha: pg.fecha, texto: 'Pagó ' + minus(g.t) + ': ' + C.soles(g.monto), quien: quien });
    } else if (p[0] === 'orden') {
      var o = x.ordenes.find(function (y) { return y.id === p[1]; });
      o.pagos.push({ fecha: pg.fecha, monto: d.monto, medio: pg.medio, desde: pg.desde, quien: quien });
      o.historial.push({ fecha: pg.fecha, texto: 'Le pagó ' + C.soles(d.monto) + ' al taller', quien: quien });
    } else if (p[0] === 'consigna') {
      var q = x.recibidas.find(function (y) { return y.id === p[1]; });
      q.liquidaciones.push({ fecha: pg.fecha, cant: C.o4.porLiquidar(q), monto: d.monto, desde: pg.desde, medio: pg.medio, quien: quien });
    }
  }
  function nuevaConstancia(items, pg) {
    var x = x4(), k = { id: 'CP-' + numero4(x.sigConstancia++), fecha: pg.fecha, quien: C.E.sesion.persona, desde: pg.desde, medio: pg.medio, operacion: pg.operacion || '',
      items: items.map(function (d) { return { nombre: d.nombre, ref: d.ref, monto: d.monto }; }) };
    x.constancias.unshift(k);
    return k;
  }

  /* ---------- Pagar una o varias deudas, ahora u otro día ---------- */
  C.o4pagar = function (claves, opc) {
    opc = opc || {};
    if (!puedePagar()) { C.aviso('No tiene permiso para pagar a proveedores. Pídaselo a quien lleva los pagos.', { icono: 'lock' }); return; }
    var items = C.deudasProveedores().filter(function (d) { return claves.indexOf(d.clave) >= 0; });
    if (!items.length) { C.aviso('Eso ya está pagado.', { icono: 'circle-check' }); return; }
    var total = r2(sumar(items, function (d) { return d.monto; })), est = { medio: 'transferencia', cuando: opc.programar ? 'otro' : 'hoy' };
    var primera = Math.max(C.HOY + DIA, items[0].vence);
    C.panel({
      titulo: items.length === 1 ? 'Pagar a ' + items[0].nombre : 'Pagar ' + items.length + ' deudas',
      html: '<div class="lista-simple o4-lote">' + items.map(function (d) {
          return '<div class="o4-lote__fila"><span class="o4-lote__texto"><b>' + e(d.nombre) + '</b><span class="suave chico">' + C.sinCorte(e(d.ref)) + '. ' + e(C.cuando(d.vence, 'Vence', 'Venció')) + '</span></span><b class="num">' + C.soles(d.monto) + '</b></div>';
        }).join('') + '</div>' +
        '<div class="vuelto"><span class="medio">Total</span><b>' + C.soles(total) + '</b></div>' +
        '<div class="campo"><span class="campo__rotulo" id="r-ppcuando">¿Cuándo paga?</span><div class="segmento segmento-ancho" role="radiogroup" aria-labelledby="r-ppcuando">' +
          [['hoy', 'Ahora'], ['otro', 'Otro día']].map(function (o) { return '<button role="radio" aria-checked="' + (est.cuando === o[0]) + '" data-cuando="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div></div>' +
        '<div class="campo" id="pp-fecha-c"' + (est.cuando === 'otro' ? '' : ' hidden') + '><label for="pp-fecha">Día del pago</label><input class="control" type="date" id="pp-fecha" min="' + aISO(C.HOY + DIA) + '" value="' + aISO(primera) + '">' +
          '<span class="campo__nota">Ese día le avisamos para que lo confirme. El pago no sale solo. ' + prop() + '</span></div>' +
        '<div class="campo"><span class="campo__rotulo" id="r-ppmedio">¿Cómo paga?</span><div class="opciones" role="radiogroup" aria-labelledby="r-ppmedio">' +
          D.medios.map(function (m) { return '<button class="opcion" role="radio" aria-checked="' + (m.id === est.medio) + '" data-medio="' + m.id + '">' + C.ic(m.icono) + e(m.nombre) + '</button>'; }).join('') + '</div></div>' +
        '<div class="campo"><label for="pp-desde">¿De dónde sale el dinero?</label><select class="control" id="pp-desde">' +
          D.lugaresDinero.map(function (l) { return '<option value="' + l.id + '"' + (l.id === C.lugarDe(est.medio, C.E.sesion.sede) ? ' selected' : '') + '>' + e(l.nombre) + ', hay ' + e(C.soles(C.saldoLugar(l.id))) + '</option>'; }).join('') + '</select><div id="pp-saldo" aria-live="polite"></div></div>' +
        '<div class="campo" id="pp-op-c"><label for="pp-op">Número de operación</label><input class="control mono" id="pp-op" inputmode="numeric" autocomplete="off" placeholder="Opcional"><span class="campo__nota">Queda en la constancia.</span></div>',
      pie: '<button class="btn btn-principal" id="pp-ok"></button>',
      alMontar: function (pn) {
        var ok = pn.querySelector('#pp-ok'), desde = pn.querySelector('#pp-desde'), fecha = pn.querySelector('#pp-fecha');
        function act() {
          var saldo = C.saldoLugar(desde.value), falta = r2(total - saldo), otro = est.cuando === 'otro';
          pn.querySelector('#pp-fecha-c').hidden = !otro;
          pn.querySelector('#pp-op-c').hidden = otro || !C.medio(est.medio).operacion;
          pn.querySelector('#pp-saldo').innerHTML = !otro && falta > 0 ? '<p class="aviso">' + C.ic('alert', 'ic-16') + '<span>En ' + e(nombreLugar(desde.value)) + ' hay ' + C.soles(saldo) + '. Le faltan ' + C.soles(falta) + ' para este pago.</span></p>' : '';
          var dia = fecha.value ? deISO(fecha.value) : 0;
          ok.innerHTML = otro ? C.ic('calendar') + (dia ? 'Programar para el ' + e(C.diaMes(dia)) : 'Elija el día') : C.ic('check') + 'Pagar ' + C.soles(total);
          ok.setAttribute('aria-disabled', String(otro && (!dia || C.diasHasta(dia) < 1)));
        }
        pn.querySelector('.segmento').addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-cuando]'); if (!b) return;
          est.cuando = b.dataset.cuando;
          pn.querySelectorAll('[data-cuando]').forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); });
          act();
        });
        pn.querySelector('.opciones').addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-medio]'); if (!b) return;
          est.medio = b.dataset.medio;
          pn.querySelectorAll('[data-medio]').forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); });
          desde.value = C.lugarDe(est.medio, C.E.sesion.sede);
          act();
        });
        desde.addEventListener('change', act);
        fecha.addEventListener('change', act);
        act();
        ok.addEventListener('click', function () {
          if (ok.getAttribute('aria-disabled') === 'true') { fecha.focus(); return; }
          var x = x4(), antes = C.o4.foto(), ahora = C.ahora();
          if (est.cuando === 'otro') {
            var pp = { id: 'PP-' + numero4(x.sigProgramado++), claves: items.map(function (d) { return d.clave; }), fecha: deISO(fecha.value), desde: desde.value, medio: est.medio, quien: C.E.sesion.persona, creado: ahora, estado: 'activo' };
            x.programados.push(pp);
            C.o4.listo('Programó ' + C.soles(total) + ' para el ' + C.diaMes(pp.fecha) + '. Ese día le avisamos.', antes, 'calendar');
            return;
          }
          // Sacar dinero del negocio pide el código que llega al correo de quien paga
          C.dosPasos({ texto: 'Para pagar ' + C.soles(total) + ', escriba el código que le enviamos a su correo.', boton: 'Pagar ' + C.soles(total), fn: function () {
            var pg = { medio: est.medio, desde: desde.value, fecha: ahora, operacion: pn.querySelector('#pp-op').value.trim() };
            var k = nuevaConstancia(items, pg);
            pg.constancia = k.id;
            items.forEach(function (d) { aplicarPago(d, pg); });
            cerrarProgramados(k.id);
            C.guardar(); C.cerrarTodo(); C.resolver();
            verConstancia(k.id);
            C.aviso('Pagó ' + C.soles(total) + '. Su constancia es la ' + k.id + '.', { boton: 'Deshacer', ms: 9000, fn: function () { C.o4.volver(antes); } });
            avisoSobrePie();
          } });
        });
      }
    });
  };

  // El aviso con «Deshacer» sube para no tapar los botones de la constancia abierta
  function avisoSobrePie() {
    var t = document.querySelector('.toast'), pie = document.querySelector('.panel .panel__pie');
    if (!t || !pie) return;
    var tapa = t.getBoundingClientRect().bottom - pie.getBoundingClientRect().top;
    if (tapa > 0) t.style.bottom = Math.round((parseFloat(getComputedStyle(t).bottom) || 0) + tapa + 12) + 'px';
  }

  /* ---------- La constancia de un pago ---------- */
  function verConstancia(id) {
    var k = x4().constancias.find(function (y) { return y.id === id; });
    if (!k) return;
    var neg = C.E.negocioDatos || {}, total = sumar(k.items, function (i) { return i.monto; });
    C.panel({
      titulo: 'Constancia de pago',
      html: '<div class="papel" aria-label="Constancia ' + e(k.id) + '"><div class="franja" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="papel__cuerpo">' +
          '<div class="papel__neg"><div><b>' + e(neg.nombre || '') + '</b><span class="suave chico" style="display:block">RUC ' + e(neg.ruc || '') + '</span></div>' +
            '<div class="papel__tipo"><b class="peso">Constancia de pago</b><span class="mono suave" style="display:block">' + e(k.id) + '</span></div></div>' +
          '<p class="medio" style="margin:0">' + e(C.fechaLarga(k.fecha)) + ', ' + C.hora(k.fecha) + '. Pagó ' + e(C.persona(k.quien).nombre) + ' con ' + e(C.medio(k.medio).nombre.toLowerCase()) +
            ', desde ' + e(nombreLugar(k.desde)) + (k.operacion ? '. Operación <span class="mono">' + e(k.operacion) + '</span>' : '') + '.</p>' +
          '<div class="papel__lineas">' + k.items.map(function (i) {
            return '<div class="papel__linea"><div>' + e(i.nombre) + '<span>' + C.sinCorte(e(i.ref)) + '</span></div><span class="num" style="color:var(--tinta);font-size:var(--t-small)">' + C.soles(i.monto) + '</span></div>';
          }).join('') + '</div>' +
          '<div class="papel__tot"><span class="grande">Total</span><span class="grande num">' + C.soles(total) + '</span></div>' +
        '</div></div>' +
        '<p class="suave chico" style="margin:0">Es su registro de lo que pagó. No reemplaza el comprobante que le da el proveedor.</p>',
      pie: '<button class="btn btn-2" data-accion="pp-compartir" data-id="' + e(k.id) + '">' + C.ic('whatsapp') + 'Enviar por WhatsApp</button>' +
        '<button class="btn btn-principal" data-accion="pp-descargar" data-id="' + e(k.id) + '">' + C.ic('download') + 'Descargar</button>'
    });
  }
  C.verConstancia = verConstancia;

  /* ======================== Pagos a proveedores (ola 4) ======================== */
  // Lo que vence agrupado en el tiempo, las cuotas, pagar varios a la vez, los pagos programados y las constancias.
  // En el menú es «Usted debe», en Dinero: la versión completa de esa misma pantalla, que toma su lugar cuando el plan
  // la trae. Un lugar, un nombre (EX-22, 8-dic-2026): antes también salía en Compras y repetía lo que debe
  var vistaPagos = 'debe', elegidas = {};
  C.ruta('pagos-proveedores', function () {
    if (!C.yoPuedo(D.permisosPagos.ver)) {
      C.pantalla({ titulo: 'Usted debe', activo: 'pagos-proveedores', html: '<div class="pagina">' + C.encabezado({ titulo: 'Usted debe' }) +
        '<div class="tarjeta-plana">' + C.vacio({ icono: 'lock', titulo: 'No tiene permiso para ver esta pantalla', texto: 'Muestra lo que el negocio debe. La ve quien tiene permiso de ver costos y ganancia.' }) + '</div></div>' });
      return;
    }
    var x = x4(), ds = C.deudasProveedores(), total = sumar(ds, function (d) { return d.monto; });
    var vencido = sumar(ds.filter(function (d) { return tramo(d.vence) === 'vencido'; }), function (d) { return d.monto; });
    var semana = sumar(ds.filter(function (d) { return tramo(d.vence) === 'semana'; }), function (d) { return d.monto; });
    var prog = x.programados.filter(function (p) { return esActivo(p); });
    var html = '<div class="pagina">' +
      C.encabezado({ titulo: 'Usted debe', bajada: '<span class="medio">Lo que debe, cuándo vence y desde dónde lo paga.</span>',
        acciones: '<button class="btn btn-2" data-accion="pp-exportar">' + C.ic('download') + 'Exportar</button>' }) +
      '<section class="cifras" aria-label="Resumen">' +
        '<div class="cifra"><span class="rotulo">En total</span><b>' + C.soles(total) + '</b><span class="suave chico">' + C.cuenta(ds.length, 'pago', 'pagos') + '</span></div>' +
        '<div class="cifra"><span class="rotulo">Ya venció</span><b' + (vencido > 0 ? ' class="texto-error"' : '') + '>' + C.soles(vencido) + '</b></div>' +
        '<div class="cifra"><span class="rotulo">Vence esta semana</span><b>' + C.soles(semana) + '</b></div>' +
        '<div class="cifra"><span class="rotulo">Programado</span><b>' + C.cuenta(prog.length, 'pago', 'pagos') + '</b></div></section>' +
      C.pestanas('pagos', [['debe', 'Por pagar'], ['programados', 'Programados'], ['constancias', 'Constancias']], vistaPagos) +
      '<div id="pp-res" class="bloque" role="tabpanel"></div></div>';
    C.pantalla({ titulo: 'Usted debe', activo: 'pagos-proveedores', html: html });
    pintarPagos();
  });

  /* Lo que debe se ve siempre, porque es su dinero. El nombre lleva a la compra, la importación, la orden o la
     consignación solo si el plan de hoy trae esa pantalla y el rol la abre; si no, queda como dato, sin enlace */
  function filaDeuda(d, pagar) {
    var pp = programadoDe(d.clave), venc = C.diasHasta(d.vence) < 0, ref = '<span class="suave chico">' + C.sinCorte(e(d.ref)) + '</span>';
    return '<div class="o4-fila-pago' + (elegidas[d.clave] ? ' elegida' : '') + '">' +
      (pagar ? C.casilla('data-cambio="pp-elegir" data-clave="' + e(d.clave) + '"' + (elegidas[d.clave] ? ' checked' : ''), 'Elegir ' + d.nombre + ', ' + d.ref) : '') +
      '<span class="tarea__ico' + (venc ? ' tono-error' : '') + '">' + C.ic(d.icono) + '</span>' +
      (C.abre(d.ruta) ? '<a class="o4-fila-pago__texto" href="#' + e(d.ruta) + '"><b>' + e(d.nombre) + '</b>' + ref + '</a>'
        : '<span class="o4-fila-pago__texto"><span class="peso">' + e(d.nombre) + '</span>' + ref + '</span>') +
      '<b class="num o4-fila-pago__monto">' + C.soles(d.monto) + '</b>' +
      '<span class="o4-fila-pago__pie"><span class="o4-fila-pago__cuando">' + C.estadoHTML({ t: C.cuando(d.vence, 'Vence', 'Venció'), tono: venc ? 'error' : 'neutro', ic: venc ? 'alert' : 'clock' }) +
        (pp ? '<span class="etiqueta">' + C.ic('calendar', 'ic-16') + 'Programado: ' + e(C.diaMes(pp.fecha)) + '</span>' : '') + '</span>' +
      (pagar ? '<button class="btn btn-2 o4-fila-pago__btn" data-accion="pp-pagar" data-clave="' + e(d.clave) + '">' + C.ic('wallet') + 'Pagar</button>' : '') +
    '</span></div>';
  }

  function pintarPagos() {
    var cont = document.getElementById('pp-res');
    if (!cont) return;
    var x = x4(), pagar = puedePagar(), html = '';
    if (vistaPagos === 'debe') {
      var ds = C.deudasProveedores(), claves = ds.map(function (d) { return d.clave; });
      Object.keys(elegidas).forEach(function (k) { if (claves.indexOf(k) < 0) delete elegidas[k]; });
      var sel = ds.filter(function (d) { return elegidas[d.clave]; }), tSel = sumar(sel, function (d) { return d.monto; });
      if (!ds.length) {
        cont.innerHTML = '<div class="tarjeta-plana">' + C.vacio({ icono: 'circle-check', titulo: 'No le debe nada a sus proveedores', texto: 'Cuando compre al crédito, en cuotas o importe, aquí verá qué pagar primero.' }) + '</div>';
        return;
      }
      if (!pagar) html += '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Usted ve lo que se debe. Paga quien tiene permiso para pagar a proveedores.</span></p>';
      if (sel.length) html += '<div class="barra-lote o4-barra-pago" role="region" aria-label="Pagos elegidos"><b>' + C.cuenta(sel.length, 'pago elegido', 'pagos elegidos') + ', ' + C.soles(tSel) + '</b>' +
        '<button class="btn btn-2" data-accion="pp-programar-elegidas">' + C.ic('calendar') + 'Programar</button>' +
        '<button class="btn btn-principal" data-accion="pp-pagar-elegidas">' + C.ic('wallet') + 'Pagar ' + C.soles(tSel) + '</button>' +
        '<button class="enlace" data-accion="pp-soltar">Quitar la elección</button></div>';
      D.tramosPago.forEach(function (t) {
        var de = ds.filter(function (d) { return tramo(d.vence) === t.id; });
        if (!de.length) return;
        var todas = de.every(function (d) { return elegidas[d.clave]; });
        html += '<section class="bloque" aria-labelledby="pp-t-' + t.id + '"><div class="bloque__enc"><h2 id="pp-t-' + t.id + '"' + (t.id === 'vencido' ? ' class="texto-error"' : '') + '>' + e(t.t) + '</h2>' +
          '<span class="o4-enc-acc"><b class="num peso">' + C.soles(sumar(de, function (d) { return d.monto; })) + '</b>' +
          (pagar ? '<button class="enlace chico" data-accion="pp-elegir-tramo" data-tramo="' + t.id + '">' + (todas ? 'Quitar estos' : 'Elegir estos') + '</button>' : '') + '</span></div>' +
          '<div class="tabla-caja lista-simple">' + de.map(function (d) { return filaDeuda(d, pagar); }).join('') + '</div></section>';
      });
      html += '<p class="campo__nota">Primero lo que ya venció. Elija varios para pagarlos juntos con una sola constancia.</p>';
    } else if (vistaPagos === 'programados') {
      var activos = x.programados.filter(function (p) { return esActivo(p); }).sort(function (a, b) { return a.fecha - b.fecha; });
      var otros = x.programados.filter(function (p) { return !esActivo(p); }).sort(function (a, b) { return b.fecha - a.fecha; });
      var ds2 = C.deudasProveedores();
      var fila = function (p) {
        var its = ds2.filter(function (d) { return p.claves.indexOf(d.clave) >= 0; }), monto = sumar(its, function (d) { return d.monto; });
        var nombres = its.length ? its.map(function (d) { return d.nombre; }).filter(function (n, i, a) { return a.indexOf(n) === i; }) : [];
        var est = p.estado === 'hecho' ? { t: 'Pagado' + (p.hecho ? ' el ' + C.diaMes(p.hecho.fecha) : ''), tono: 'ok', ic: 'circle-check' }
          : p.estado === 'cancelado' ? { t: 'Cancelado', tono: 'neutro', ic: 'ban' }
          : C.diasHasta(p.fecha) < 0 ? { t: 'Era para el ' + C.diaMes(p.fecha) + ': no se pagó', tono: 'error', ic: 'alert' }
          : { t: C.cuando(p.fecha, 'Se paga', 'Se pagaba'), tono: 'neutro', ic: 'calendar' };
        return '<div class="fila-ajuste"><span class="tarea__ico">' + C.ic('calendar') + '</span><span class="fila-ajuste__texto"><b>' + (nombres.length ? e(C.o4.listaY(nombres)) : 'Pago <span class="mono">' + e(p.id) + '</span>') + '</b>' +
          '<span class="suave chico">' + C.cuenta(p.claves.length, 'pago', 'pagos') + ', desde ' + e(nombreLugar(p.desde)) + ' con ' + e(C.medio(p.medio).nombre.toLowerCase()) + '. Lo programó ' + e(C.persona(p.quien).corto) + '.</span></span>' +
          '<span class="fila-ajuste__fin">' + C.estadoHTML(est) + (its.length ? '<b class="num">' + C.soles(monto) + '</b>' : '') +
            (esActivo(p) && pagar ? '<button class="btn btn-2" data-accion="pp-prog-pagar" data-id="' + e(p.id) + '">' + C.ic('wallet') + 'Pagar ahora</button>' + C.o4.mas('pp-prog-menu', p.id) : '') +
            (p.estado === 'hecho' && p.hecho && p.hecho.constancia ? '<button class="enlace chico" data-accion="pp-constancia" data-id="' + e(p.hecho.constancia) + '">Ver constancia</button>' : '') + '</span></div>';
      };
      html += '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Un pago programado no sale solo: ese día le avisamos para que lo haga y lo confirme. ' + prop() + '</span></p>';
      html += activos.length ? '<div class="tabla-caja lista-simple">' + activos.map(fila).join('') + '</div>'
        : '<div class="tarjeta-plana">' + C.vacio({ icono: 'calendar', titulo: 'No tiene pagos programados', texto: 'En «Por pagar», elija lo que va a pagar otro día y toque «Programar».' }) + '</div>';
      if (otros.length) html += '<section class="bloque"><h2>Anteriores</h2><div class="tabla-caja lista-simple">' + otros.map(fila).join('') + '</div></section>';
    } else {
      var ks = x.constancias.slice().sort(function (a, b) { return b.fecha - a.fecha; });
      html += ks.length ? '<div class="tabla-caja lista-simple">' + ks.map(function (k) {
        var nombres = k.items.map(function (i) { return i.nombre; }).filter(function (n, i, a) { return a.indexOf(n) === i; });
        return '<button class="o4-fila-boton" data-accion="pp-constancia" data-id="' + e(k.id) + '"><span class="tarea__ico">' + C.ic('file-text') + '</span><span class="fila-ajuste__texto"><b><span class="mono">' + e(k.id) + '</span>, ' + e(C.o4.listaY(nombres)) + '</b>' +
          '<span class="suave chico">' + C.diaHora(k.fecha) + ', desde ' + e(nombreLugar(k.desde)) + ', ' + e(C.persona(k.quien).corto) + '</span></span><b class="num">' + C.soles(sumar(k.items, function (i) { return i.monto; })) + '</b></button>';
      }).join('') + '</div>' : '<div class="tarjeta-plana">' + C.vacio({ icono: 'file-text', titulo: 'Todavía no tiene constancias', texto: 'Cada vez que paga a un proveedor queda una constancia aquí.' }) + '</div>';
    }
    cont.innerHTML = html;
  }

  Object.assign(C.acciones, {
    'pestana-pagos': function (v) { vistaPagos = v; pintarPagos(); },
    'pp-elegir': function (el) { if (el.checked) elegidas[el.dataset.clave] = true; else delete elegidas[el.dataset.clave]; pintarPagos(); },
    'pp-elegir-tramo': function (el) {
      var de = C.deudasProveedores().filter(function (d) { return tramo(d.vence) === el.dataset.tramo; }), todas = de.every(function (d) { return elegidas[d.clave]; });
      de.forEach(function (d) { if (todas) delete elegidas[d.clave]; else elegidas[d.clave] = true; });
      pintarPagos();
    },
    'pp-soltar': function () { elegidas = {}; pintarPagos(); },
    'pp-pagar': function (el) { C.o4pagar([el.dataset.clave]); },
    'pp-pagar-elegidas': function () { C.o4pagar(Object.keys(elegidas)); },
    'pp-programar-elegidas': function () { C.o4pagar(Object.keys(elegidas), { programar: true }); },
    'pp-constancia': function (el) { verConstancia(el.dataset.id); },
    'pp-compartir': function (el) { C.aviso('En su celular se abre WhatsApp con la constancia ' + el.dataset.id + ' lista para enviar.', { icono: 'whatsapp' }); },
    'pp-descargar': function (el) { C.aviso('Se armó la constancia ' + el.dataset.id + '. En el sistema real se descarga.', { icono: 'download' }); },
    'pp-exportar': function () { C.aviso('Se armó la hoja con ' + C.cuenta(C.deudasProveedores().length, 'pago', 'pagos') + ' por hacer. En el sistema real se descarga.', { icono: 'download' }); },
    'pp-prog-pagar': function (el) { var p = x4().programados.find(function (y) { return y.id === el.dataset.id; }); C.o4pagar(p.claves); },
    'pp-prog-menu': function (el) {
      var p = x4().programados.find(function (y) { return y.id === el.dataset.id; });
      C.menu(el, [{ t: 'Cancelar el pago programado', icono: 'ban', fn: function () {
        var antes = C.o4.foto();
        p.estado = 'cancelado'; p.cancelado = { fecha: C.ahora(), quien: C.E.sesion.persona };
        C.o4.listo('Canceló el pago programado. Lo que debía sigue por pagar.', antes, 'ban');
      } }], 'der');
    }
  });

  /* ======================== Registrar una importación (ola 4) ======================== */
  function borradorImp() {
    var E = C.E, I = D.importacion, N = D.importacionNueva;
    if (!E.borradores.importacion) E.borradores.importacion = { prov: '', serie: '', fecha: aISO(C.HOY), tc: I.tipoCambio, lineas: [], flete: 0, seguro: 0,
      gastos: I.gastos.map(function (t) { return { t: t, monto: 0 }; }), adelanto: N.adelanto, saldo: aISO(C.HOY + N.saldoDias * DIA), llega: aISO(C.HOY + N.llegaDias * DIA), sede: E.sesion.sede };
    // Desde la ficha de un proveedor del extranjero: «Registrar importación» lo deja elegido
    if (E.borradores.importacionProv) { E.borradores.importacion.prov = E.borradores.importacionProv; delete E.borradores.importacionProv; }
    return E.borradores.importacion;
  }
  function problemaImp(b) {
    if (!b.prov) return ['Elija el proveedor.', 'i-prov'];
    if (!(+b.tc > 0)) return ['Escriba el tipo de cambio.', 'i-tc'];
    var conPrendas = b.lineas.filter(function (l) { return C.prendasLinea(l); });
    if (!conPrendas.length) return ['Agregue los productos y cuántas prendas de cada talla y color.', null];
    var sinPrecio = b.lineas.findIndex(function (l) { return C.prendasLinea(l) && !(l.fob > 0); });
    if (sinPrecio >= 0) return ['Escriba el precio en fábrica de ' + C.producto(b.lineas[sinPrecio].p).nombre + '.', 'fob-' + sinPrecio];
    return null;
  }
  function textoAdelanto(a) { return a <= 0 ? 'Nada' : a >= 1 ? 'Todo' : tasaTexto(a); }

  C.ruta('importacion-nueva', function () {
    if (!puedeComprar()) { sinPermisoComprar('Registrar importación'); return; }
    var b = borradorImp(), I = D.importacion;
    // Al volver a Compras se ve la pestaña de importaciones
    vistaLista = 'importaciones';
    var provs = C.proveedores().filter(function (p) { return p.extranjero; });
    var html = '<div class="pagina">' +
      C.encabezado({ volver: ['compras', 'Compras'], titulo: 'Registrar importación',
        bajada: '<span class="guardado" id="guardado">' + C.ic('cloud-check', 'ic-16') + 'Borrador guardado en este equipo</span>' }) +
      '<div class="dos-col"><div class="bloque">' +
        '<section class="tarjeta bloque" aria-labelledby="t-iprov"><h2 id="t-iprov">Proveedor y factura</h2>' +
          (provs.length ? '' : '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Todavía no tiene proveedores del extranjero. Créelo en <a href="#proveedores">Proveedores</a>.</span></p>') +
          '<div class="fila-campos"><div class="campo"><label for="i-prov">Proveedor del extranjero</label><select class="control" id="i-prov" data-cambio="imp-campo" data-campo="prov"' + (b.prov ? '' : ' data-foco') + '>' +
            '<option value="">Elija el proveedor</option>' + provs.map(function (p) { return '<option value="' + e(p.id) + '"' + (b.prov === p.id ? ' selected' : '') + '>' + e(p.nombre) + (p.pais ? ', ' + e(p.pais) : '') + '</option>'; }).join('') + '</select></div>' +
            '<div class="campo"><label for="i-fecha">Fecha de la factura</label><input class="control" type="date" id="i-fecha" data-cambio="imp-campo" data-campo="fecha" value="' + e(b.fecha) + '" max="' + aISO(C.HOY) + '"></div></div>' +
          '<div class="fila-campos"><div class="campo"><label for="i-serie">Número de la factura comercial</label><input class="control mono" id="i-serie" data-entrada="imp-campo" data-campo="serie" value="' + e(b.serie) + '" placeholder="Como aparece en la factura" autocomplete="off"></div>' +
            '<div class="campo"><label for="i-tc">Tipo de cambio</label><input class="control control-monto" id="i-tc" inputmode="decimal" data-cambio="imp-tc" value="' + e(String(b.tc)) + '">' +
            '<span class="campo__nota">Soles por cada ' + e(moneda('unidad')) + '. Su agencia de aduana le dice cuál usar.</span></div></div>' +
        '</section>' +
        '<section class="tarjeta bloque" aria-labelledby="t-iprod"><h2 id="t-iprod">Qué compró</h2>' +
          '<div class="campo"><label for="i-agregar">Agregue un producto</label><select class="control" id="i-agregar" data-cambio="imp-agregar"></select></div>' +
          '<div id="i-lineas" class="bloque" style="gap:24px"></div></section>' +
        '<section class="tarjeta bloque" aria-labelledby="t-igast"><h2 id="t-igast">Flete, seguro y gastos</h2>' +
          '<div class="fila-campos"><div class="campo"><label for="i-flete">Flete, en ' + e(moneda('nombre')) + '</label><input class="control control-monto" id="i-flete" inputmode="decimal" data-cambio="imp-usd" data-campo="flete" value="' + e(usd(b.flete)) + '"></div>' +
            '<div class="campo"><label for="i-seguro">Seguro, en ' + e(moneda('nombre')) + '</label><input class="control control-monto" id="i-seguro" inputmode="decimal" data-cambio="imp-usd" data-campo="seguro" value="' + e(usd(b.seguro)) + '"></div></div>' +
          '<div class="fila-campos o4-gastos">' + b.gastos.map(function (g, i) {
            return '<div class="campo"><label for="i-g' + i + '">' + e(g.t) + '</label><input class="control control-monto" id="i-g' + i + '" inputmode="decimal" data-cambio="imp-gasto" data-g="' + i + '" value="' + e(C.soles(g.monto)) + '"></div>';
          }).join('') + '</div>' +
          '<div class="bloque o4-apretado"><span class="rotulo">Los impuestos se calculan solos ' + prop() + '</span><ul class="lista-stock o4-tasas">' + I.impuestos.map(function (t) {
            return '<li><span>' + e(t.t) + '<span class="suave chico">. ' + e(t.d) + '</span></span><b class="num">' + tasaTexto(t.tasa) + '</b></li>';
          }).join('') + '</ul><span class="campo__nota">Son tasas de ejemplo. Su agencia de aduana le confirma las de su mercadería.</span></div>' +
        '</section>' +
        '<section class="tarjeta bloque" aria-labelledby="t-ipago"><h2 id="t-ipago">Pago y llegada</h2>' +
          '<div class="campo"><span class="campo__rotulo" id="r-iad">¿Cuánto le adelanta al proveedor? ' + prop() + '</span><div class="segmento segmento-ancho" role="radiogroup" aria-labelledby="r-iad" id="i-adelanto">' +
            I.adelantos.map(function (a) { return '<button role="radio" aria-checked="' + (b.adelanto === a) + '" data-accion="imp-adelanto" data-valor="' + a + '">' + e(textoAdelanto(a)) + '</button>'; }).join('') + '</div>' +
            '<span class="campo__nota" id="i-ad-nota"></span></div>' +
          '<div class="fila-campos"><div class="campo" id="i-saldo-c"><label for="i-saldo">El saldo vence el</label><input class="control" type="date" id="i-saldo" data-cambio="imp-campo" data-campo="saldo" value="' + e(b.saldo) + '"></div>' +
            '<div class="campo"><label for="i-llega">Llega a su tienda, más o menos, el</label><input class="control" type="date" id="i-llega" data-cambio="imp-campo" data-campo="llega" value="' + e(b.llega) + '" min="' + aISO(C.HOY) + '"></div></div>' +
          '<div class="campo"><label for="i-sede">Entra al stock de</label><select class="control" id="i-sede" data-cambio="imp-campo" data-campo="sede">' +
            D.sedes.map(function (s) { return '<option value="' + s.id + '"' + (s.id === b.sede ? ' selected' : '') + '>Sede ' + e(s.nombre) + '</option>'; }).join('') + '</select>' +
            '<span class="campo__nota">Recién entra cuando llegue y usted cuente las prendas.</span></div>' +
        '</section>' +
      '</div><aside class="pegado" id="i-resumen" aria-label="Resumen de la importación"></aside></div>' +
    '</div><div class="pie-doc solo-cel" id="i-pie"></div>';
    C.pantalla({ titulo: 'Registrar importación', activo: 'compras', html: html });
    pintarImpAgregar(); pintarImpLineas(); pintarImpResumen();
    C.tecla = function (ev) { if ((ev.ctrlKey || ev.metaKey) && ev.key === 'Enter') { ev.preventDefault(); C.acciones['imp-guardar'](); } };
  });

  function pintarImpAgregar() {
    var b = borradorImp(), sel = document.getElementById('i-agregar');
    if (!sel) return;
    var ya = b.lineas.map(function (l) { return l.p; }), prov = b.prov ? C.proveedor(b.prov) : null, suyos = prov ? (prov.vende || []) : [];
    var op = function (p) { return '<option value="' + e(p.id) + '">' + e(p.nombre) + '</option>'; };
    var libres = C.E.productos.filter(function (p) { return p.activo !== false && ya.indexOf(p.id) < 0; });
    var deEl = libres.filter(function (p) { return suyos.indexOf(p.id) >= 0; }), otros = libres.filter(function (p) { return suyos.indexOf(p.id) < 0; });
    sel.innerHTML = '<option value="">Elija el producto</option>' + (deEl.length ? '<optgroup label="Le suele comprar">' + deEl.map(op).join('') + '</optgroup><optgroup label="Otros">' : '') + otros.map(op).join('') + (deEl.length ? '</optgroup>' : '');
  }
  function costoBorrador(b) { return C.costoImportacion({ lineas: b.lineas, tc: b.tc, flete: b.flete, seguro: b.seguro, gastos: b.gastos }); }
  function pieImp(l, i) {
    var b = borradorImp(), n = C.prendasLinea(l), k = costoBorrador(b), u = k.lineas[i];
    return '<span class="medio chico">' + C.prendas(n) + (l.fob > 0 ? ', ' + e(usd(n * l.fob)) + ' en fábrica' : '') + '</span>' +
      (n && l.fob > 0 && C.yoPuedo('ver-ganancia') ? '<span class="compra-linea__datos"><span>Cada una le cuesta <b class="num">' + C.soles(u.unit) + '</b> puesta en su tienda</span></span>' : '');
  }
  function pintarImpLineas() {
    var b = borradorImp(), cont = document.getElementById('i-lineas');
    if (!cont) return;
    if (!b.lineas.length) {
      cont.innerHTML = '<div class="vacio-lineas">' + C.ic('package', 'ic-28') + '<b class="peso" style="color:var(--tinta)">Todavía no hay productos</b><span>Elija el producto, el precio en fábrica y cuántas prendas de cada talla y color.</span></div>';
      return;
    }
    cont.innerHTML = b.lineas.map(function (l, i) {
      var p = C.producto(l.p);
      return '<article class="compra-linea" data-l="' + i + '"><div class="compra-linea__enc">' +
        '<div class="prod">' + C.mini(p) + '<span class="prod__texto"><b>' + e(p.nombre) + '</b><span>' + e(C.textoEjes(p)) + ', <span class="mono">' + e(p.codigo) + '</span></span></span></div>' +
        '<div class="campo compra-linea__costo"><label for="fob-' + i + '">En fábrica, cada una</label><input class="control control-monto" id="fob-' + i + '" inputmode="decimal" value="' + e(usd(l.fob)) + '" data-cambio="imp-fob" data-l="' + i + '"></div>' +
        '<button class="btn-ico" data-accion="imp-quitar" data-l="' + i + '" aria-label="Quitar ' + e(p.nombre) + '">' + C.ic('x') + '</button></div>' +
        C.matriz({ p: p, valor: function (k) { return l.cant[k]; }, entrada: 'imp-cant', attrs: 'data-l="' + i + '"' }) +
        '<div class="compra-linea__pie" id="i-pie-' + i + '">' + pieImp(l, i) + '</div></article>';
    }).join('');
  }
  function repintarPiesImp() { borradorImp().lineas.forEach(function (l, i) { var el = document.getElementById('i-pie-' + i); if (el) el.innerHTML = pieImp(l, i); }); }
  function pintarImpResumen() {
    var b = borradorImp(), cont = document.getElementById('i-resumen');
    if (!cont) return;
    var k = costoBorrador(b), prob = problemaImp(b), prov = b.prov ? C.proveedor(b.prov) : null, ver = C.yoPuedo('ver-ganancia');
    var ad = r2(k.fob * b.adelanto), saldo = r2(k.fob - ad);
    var nota = document.getElementById('i-ad-nota');
    if (nota) nota.textContent = !k.fob ? '' : ad <= 0 ? 'Le paga ' + C.soles(k.fob) + ' el día que vence el saldo.' : saldo <= 0 ? 'Le paga ' + C.soles(ad) + ' hoy.' : 'Hoy ' + C.soles(ad) + '. El saldo, ' + C.soles(saldo) + ', después.';
    var sc = document.getElementById('i-saldo-c');
    if (sc) sc.hidden = b.adelanto >= 1;
    var boton = '<button class="btn btn-principal btn-ancho" data-accion="imp-guardar"' + (prob ? ' aria-disabled="true"' : '') + ' aria-describedby="i-porque">' + C.ic('check') + 'Guardar importación</button>';
    var porque = prob ? '<p class="estado neutro" id="i-porque">' + C.ic('info') + '<span>' + e(prob[0]) + '</span></p>' : '<p class="suave chico solo-compu" id="i-porque">Atajo: <kbd>Ctrl</kbd> <kbd>Enter</kbd></p>';
    var cada = ver ? k.lineas.filter(function (l) { return l.n; }).map(function (l) { return '<li><span>' + e(C.producto(l.p).nombre) + '</span><b class="num">' + C.soles(l.unit) + '</b></li>'; }).join('') : '';
    cont.innerHTML = '<section class="tarjeta bloque"><h2>Cuánto le cuesta</h2><dl class="resumen-filas">' +
        '<dt>Proveedor</dt><dd>' + (prov ? e(prov.nombre) : C.falta) + '</dd>' +
        '<dt>Prendas</dt><dd class="num">' + C.numero(k.prendas) + '</dd>' +
        '<dt>En fábrica</dt><dd class="num">' + e(usd(k.fobUsd)) + '<br><span class="suave chico">' + C.soles(k.fob) + '</span></dd>' +
        '<dt>Flete y seguro</dt><dd class="num">' + C.soles(k.flete + k.seguro) + '</dd>' +
        '<dt>Impuestos que suman al costo</dt><dd class="num">' + C.soles(k.impCosto) + '</dd>' +
        '<dt>Gastos</dt><dd class="num">' + C.soles(k.gastos) + '</dd>' +
        '<dt class="grande">Puesto en su tienda</dt><dd class="grande num">' + C.soles(k.total) + '</dd></dl>' +
      (k.sinCosto > 0 ? '<p class="chico medio" style="margin:0">Además paga ' + C.soles(k.sinCosto) + ' de ' + e(listaY(k.impuestos.filter(function (t) { return !t.alCosto; }).map(function (t) { return minus(t.t); }))) + ' en la aduana. ' + (k.descuenta ? 'No suman al costo: los descuenta del IGV de sus ventas.' : 'En su régimen suman al costo.') + '</p>' : '') +
      (cada ? '<div class="bloque" style="gap:8px"><span class="rotulo">Cada prenda le cuesta</span><ul class="lista-stock o4-cada">' + cada + '</ul></div>' : '') +
      '<div class="bloque solo-compu" style="gap:8px">' + boton + porque + '</div></section>';
    var pie = document.getElementById('i-pie');
    if (pie) pie.innerHTML = '<div class="fin">' + boton.replace(' aria-describedby="i-porque"', '') + '</div>' + (prob ? '<div class="guardado">' + C.ic('info', 'ic-16') + e(prob[0]) + '</div>' : '');
  }
  function guardadoImp() { guardado(); }

  Object.assign(C.acciones, {
    'imp-campo': function (el) {
      var b = borradorImp(), campo = el.dataset.campo;
      b[campo] = el.value;
      if (campo === 'prov') pintarImpAgregar();
      pintarImpResumen(); guardadoImp();
    },
    'imp-tc': function (el) {
      var b = borradorImp(), n = C.leerMonto(el.value);
      if (!isNaN(n) && n > 0) b.tc = Math.round(n * 1000) / 1000;
      el.value = String(b.tc);
      repintarPiesImp(); pintarImpResumen(); guardadoImp();
    },
    'imp-usd': function (el) {
      var b = borradorImp(), n = C.leerMonto(el.value);
      b[el.dataset.campo] = !isNaN(n) && n >= 0 ? r2(n) : 0;
      el.value = usd(b[el.dataset.campo]);
      repintarPiesImp(); pintarImpResumen(); guardadoImp();
    },
    'imp-gasto': function (el) {
      var b = borradorImp(), g = b.gastos[+el.dataset.g], n = C.leerMonto(el.value);
      g.monto = !isNaN(n) && n >= 0 ? r2(n) : 0;
      el.value = C.soles(g.monto);
      repintarPiesImp(); pintarImpResumen(); guardadoImp();
    },
    'imp-agregar': function (el) {
      if (!el.value) return;
      var b = borradorImp();
      b.lineas.push({ p: el.value, cant: {}, fob: 0 });
      pintarImpAgregar(); pintarImpLineas(); pintarImpResumen(); guardadoImp();
      var f = document.getElementById('fob-' + (b.lineas.length - 1));
      if (f) f.focus();
    },
    'imp-fob': function (el) {
      var b = borradorImp(), l = b.lineas[+el.dataset.l], n = C.leerMonto(el.value);
      l.fob = !isNaN(n) && n >= 0 ? r2(n) : 0;
      el.value = usd(l.fob);
      repintarPiesImp(); pintarImpResumen(); guardadoImp();
    },
    'imp-cant': function (el) {
      var b = borradorImp(), l = b.lineas[+el.dataset.l], n = C.leerCelda(el);
      if (n) l.cant[el.dataset.clave] = n; else delete l.cant[el.dataset.clave];
      C.sumarMatriz(el.closest('table'));
      repintarPiesImp(); pintarImpResumen(); guardadoImp();
    },
    'imp-quitar': function (el) {
      var b = borradorImp(), i = +el.dataset.l, quitada = b.lineas.splice(i, 1)[0];
      pintarImpAgregar(); pintarImpLineas(); pintarImpResumen(); guardadoImp();
      C.aviso('Quitó ' + C.producto(quitada.p).nombre + '.', { icono: 'x', boton: 'Deshacer', fn: function () { b.lineas.splice(i, 0, quitada); pintarImpAgregar(); pintarImpLineas(); pintarImpResumen(); guardadoImp(); } });
    },
    'imp-adelanto': function (el) {
      var b = borradorImp();
      b.adelanto = +el.dataset.valor;
      document.querySelectorAll('#i-adelanto [role="radio"]').forEach(function (x) { x.setAttribute('aria-checked', String(x === el)); });
      pintarImpResumen(); guardadoImp();
    },
    'imp-guardar': function () {
      var b = borradorImp(), prob = problemaImp(b);
      if (prob) {
        var f = prob[1] && document.getElementById(prob[1]);
        if (!f) f = document.querySelector('#i-lineas .celda-input') || document.getElementById('i-agregar');
        if (f) { f.focus(); f.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
        return;
      }
      var E = C.E, x = x4(), I = D.importacion, quien = E.sesion.persona, ahora = C.ahora();
      var c = { id: 'i' + x.sigImportacion++, prov: b.prov, comp: 'Factura comercial', serie: b.serie.trim().toUpperCase(), fecha: deISO(b.fecha), importada: true, moneda: I.moneda, tc: +b.tc,
        lineas: b.lineas.filter(function (l) { return C.prendasLinea(l) > 0; }).map(function (l) { return { p: l.p, cant: C.copia(l.cant), fob: l.fob, costo: r2(l.fob * b.tc) }; }),
        flete: +b.flete || 0, seguro: +b.seguro || 0, gastos: b.gastos.filter(function (g) { return g.monto > 0; }).map(function (g) { return { t: g.t, monto: g.monto }; }),
        etapa: I.etapas[0].id, pasos: {}, llega: deISO(b.llega), ingreso: 'pendiente', sede: b.sede, pagos: [], credito: 0,
        historial: [{ fecha: ahora, texto: 'Registró la importación', quien: quien }] };
      c.pasos[c.etapa] = ahora;
      var fob = r2(C.totalCompra(c)), ad = r2(fob * b.adelanto), hoy = C.dia(0, '23:59');
      c.cuotas = ad > 0 && ad < fob ? [{ t: 'Adelanto', monto: ad, vence: hoy }, { t: 'Saldo', monto: r2(fob - ad), vence: deISO(b.saldo) }]
        : [{ t: ad >= fob ? 'Todo, por adelantado' : 'Pago al proveedor', monto: fob, vence: ad >= fob ? hoy : deISO(b.saldo) }];
      c.vence = c.cuotas[0].vence;
      var k = C.costoImportacion(c);
      c.cargos = [{ id: 'flete', t: 'Flete y seguro', monto: r2(k.flete + k.seguro), vence: c.llega, a: 'Agente de carga', pagado: null },
        { id: 'impuestos', t: 'Impuestos de aduana', monto: k.impPagar, vence: c.llega, a: 'SUNAT, por su agencia de aduana', pagado: null }]
        .concat(c.gastos.map(function (g, i) { return { id: 'g' + i, t: g.t, monto: g.monto, vence: c.llega, a: g.t, pagado: null }; }))
        .filter(function (g) { return g.monto > 0; });
      E.compras.unshift(c);
      E.borradores.importacion = null;
      C.guardar();
      C.ir('importacion-' + c.id);
      setTimeout(function () { C.aviso('Importación guardada. Puesta en su tienda le cuesta ' + C.soles(k.total) + '.', { icono: 'globe', ms: 9000 }); }, 30);
    }
  });

  /* ======================== La ficha de una importación (ola 4) ======================== */
  C.ruta(/^importacion-(.+)$/, function (id) {
    var c = C.compra(id);
    if (!c || !c.importada) { C.rutas['no-existe'](); return; }
    cargosAlDia(c);
    var I = D.importacion, prov = C.proveedor(c.prov), k = C.costoImportacion(c), ver = C.yoPuedo('ver-ganancia'), pagar = puedePagar() && C.yoPuedo(D.permisosPagos.ver);
    var iEtapa = Math.max(0, I.etapas.findIndex(function (x) { return x.id === c.etapa; })), sig = I.etapas[iEtapa + 1], pend = c.ingreso === 'pendiente' && !c.anulada;
    var deudas = C.deudasProveedores().filter(function (d) { return d.clave.split(':')[1] === c.id; }), debe = sumar(deudas, function (d) { return d.monto; });
    var etapa = I.etapas[iEtapa], est = c.anulada ? { t: 'Anulada', tono: 'neutro', ic: 'ban' } : { t: etapa.t, tono: etapa.id === 'llego' ? 'ok' : 'neutro', ic: etapa.ic };
    // Al volver a Compras se ve la pestaña de importaciones
    vistaLista = 'importaciones';
    var acc = (c.ingreso === 'hecho' && !c.anulada && C.etiquetasDe ? '<button class="btn btn-2" data-accion="compra-etiquetas" data-id="' + e(c.id) + '">' + C.ic('barcode') + 'Imprimir etiquetas</button>' : '') +
      (pagar && debe > 0 ? '<button class="btn ' + (pend ? 'btn-2' : 'btn-principal') + '" data-accion="imp-pagar" data-id="' + e(c.id) + '">' + C.ic('wallet') + 'Pagar</button>' : '') +
      (pend && sig && sig.id !== I.etapas[I.etapas.length - 1].id ? '<button class="btn btn-2" data-accion="imp-etapa" data-id="' + e(c.id) + '">' + C.ic(sig.ic) + e(sig.accion || sig.t) + '</button>' : '') +
      C.o4.mas('imp-menu', c.id) +
      (pend ? '<button class="btn btn-principal" data-accion="confirmar-llegada" data-id="' + e(c.id) + '">' + C.ic('package') + 'Confirmar lo que llegó</button>' : '');
    var pasos = c.pasos || {};
    var html = '<div class="pagina">' +
      C.encabezado({ volver: ['compras', 'Compras'], titulo: prov.nombre,
        bajada: C.estadoHTML(est) + ' <span class="medio">' + e(c.comp) + (c.serie ? ' <span class="mono">' + e(c.serie) + '</span>' : '') + ' del ' + C.fecha(c.fecha) + (prov.pais ? ', desde ' + e(prov.pais) : '') + '. ' + C.prendas(C.prendasCompra(c)) + '.</span>',
        acciones: acc }) +
      (c.anulada ? '' : '<ol class="o4-tiempo" aria-label="Dónde está la mercadería">' + I.etapas.map(function (x, i) {
        var hecho = i <= iEtapa && (i < iEtapa || !pend || x.id !== 'llego');
        return '<li class="' + (hecho ? 'hecho' : '') + '"><span class="n">' + (hecho ? C.ic('check', 'ic-16') : i + 1) + '</span><span><b>' + e(x.t) + '</b><span class="suave chico">' +
          (pasos[x.id] ? C.diaHora(pasos[x.id]).toLowerCase() : hecho ? 'Hecho' : x.id === 'llego' && c.llega ? e(C.cuando(c.llega, 'Llega', 'Debió llegar')) : 'Todavía no') + '</span></span></li>';
      }).join('') + '</ol>') +
      (pend ? '<p class="aviso info">' + C.ic('globe', 'ic-16') + '<span>Cuando llegue, cuente las prendas y toque «Confirmar lo que llegó». Entran al stock con el costo de cada prenda puesta en su tienda.</span></p>' : '') +
      '<div class="dos-col"><div class="bloque">' +
        c.lineas.map(function (l, i) {
          var p = C.producto(l.p), n = C.prendasLinea(l);
          return '<section class="tarjeta bloque" aria-label="' + e(p.nombre) + '"><div class="bloque__enc"><a class="prod o4-prod-enlace" href="#producto-' + e(p.id) + '">' + C.mini(p) + '<span class="prod__texto"><b>' + e(p.nombre) + '</b><span>' + C.prendas(n) + ' a ' + e(usd(l.fob)) + (n === 1 ? '' : ' cada una') + '</span></span></a>' +
            '<b class="num peso">' + e(usd(n * l.fob)) + '</b></div>' + C.matriz({ p: p, valor: function (q) { return l.cant[q]; }, leer: true }) + '</section>';
        }).join('') +
        (ver ? '<section class="tarjeta bloque" aria-labelledby="t-icada"><div class="bloque__enc"><h2 id="t-icada">Cuánto le cuesta cada prenda</h2><span class="suave chico">Repartido según lo que vale cada producto ' + prop() + '</span></div>' +
          '<div class="o4-desglose">' + k.lineas.map(function (l) {
            var p = C.producto(l.p);
            return '<div class="o4-desglose__item"><b>' + e(p.nombre) + '</b><dl class="resumen-filas"><dt>En fábrica</dt><dd class="num">' + C.soles(l.uFob) + '</dd><dt>Flete y seguro</dt><dd class="num">' + C.soles(l.uFlete) + '</dd>' +
              '<dt>Impuestos</dt><dd class="num">' + C.soles(l.uImp) + '</dd><dt>Gastos</dt><dd class="num">' + C.soles(l.uGastos) + '</dd><dt class="grande">Cada una</dt><dd class="grande num">' + C.soles(l.unit) + '</dd></dl>' +
              '<span class="suave chico">La vende a ' + C.soles(p.precio) + ': gana ' + C.soles(p.precio - l.unit) + ' por prenda.</span></div>';
          }).join('') + '</div></section>' : '') +
        '<section class="tarjeta bloque" aria-labelledby="t-ipagos"><div class="bloque__enc"><h2 id="t-ipagos">Pagos</h2>' + (debe > 0 ? '<span class="num peso">Falta ' + C.soles(debe) + '</span>' : '') + '</div>' +
          '<div class="lista-simple">' +
            restaCuotas(c).map(function (q, i) {
              var pagada = q.resta <= 0.004, venc = !pagada && C.diasHasta(q.vence) < 0;
              return '<div class="fila-ajuste"><span class="tarea__ico">' + C.ic('globe') + '</span><span class="fila-ajuste__texto"><b>' + e(q.t) + ' al proveedor</b><span class="suave chico">' + e(prov.nombre) + '</span></span>' +
                '<span class="fila-ajuste__fin">' + C.estadoHTML(pagada ? { t: 'Pagado', tono: 'ok', ic: 'circle-check' } : { t: C.cuando(q.vence, 'Vence', 'Venció'), tono: venc ? 'error' : 'neutro', ic: venc ? 'alert' : 'clock' }) +
                '<b class="num">' + C.soles(pagada ? q.monto : q.resta) + '</b>' + (!pagada && pagar && !c.anulada ? '<button class="btn btn-2" data-accion="pp-pagar" data-clave="compra:' + e(c.id) + ':' + i + '">Pagar</button>' : '') + '</span></div>';
            }).join('') +
            (c.cargos || []).filter(function (g) { return g.monto > 0; }).map(function (g) {
              var venc = !g.pagado && C.diasHasta(g.vence) < 0;
              return '<div class="fila-ajuste"><span class="tarea__ico">' + C.ic(g.id === 'impuestos' ? 'landmark' : g.id === 'flete' ? 'truck' : 'receipt') + '</span><span class="fila-ajuste__texto"><b>' + e(g.t) + '</b><span class="suave chico">' + e(g.a && g.a !== g.t ? g.a : 'Gasto de la importación') + '</span></span>' +
                '<span class="fila-ajuste__fin">' + C.estadoHTML(g.pagado ? { t: 'Pagado el ' + C.diaMes(g.pagado.fecha), tono: 'ok', ic: 'circle-check' } : { t: C.cuando(g.vence, 'Vence', 'Venció'), tono: venc ? 'error' : 'neutro', ic: venc ? 'alert' : 'clock' }) +
                '<b class="num">' + C.soles(g.monto) + '</b>' +
                (g.pagado && g.pagado.constancia ? '<button class="enlace chico" data-accion="pp-constancia" data-id="' + e(g.pagado.constancia) + '">Constancia</button>' : '') +
                (!g.pagado && pagar && !c.anulada ? '<button class="btn btn-2" data-accion="pp-pagar" data-clave="cargo:' + e(c.id) + ':' + e(g.id) + '">Pagar</button>' : '') + '</span></div>';
            }).join('') +
          '</div>' +
          (deudas.length > 1 && pagar && !c.anulada ? '<button class="btn btn-2" data-accion="imp-pagar" data-id="' + e(c.id) + '" style="align-self:flex-start">' + C.ic('wallet') + 'Pagar todo lo que falta, ' + C.soles(debe) + '</button>' : '') +
        '</section>' +
        '<section class="tarjeta bloque" aria-labelledby="t-ihist"><h2 id="t-ihist">Historial</h2><ol class="lista-simple o4-historia">' + c.historial.slice().reverse().map(function (h) {
          return '<li>' + C.ic('history', 'ic-16') + '<span>' + e(h.texto) + '<br><span class="suave chico">' + e(C.persona(h.quien).nombre) + ', ' + C.diaHora(h.fecha).toLowerCase() + '</span></span></li>';
        }).join('') + '</ol></section>' +
      '</div><aside class="pegado bloque">' +
        '<section class="tarjeta bloque"><h2>Cuentas</h2><dl class="resumen-filas">' +
          '<dt>En fábrica</dt><dd class="num">' + e(usd(k.fobUsd)) + '</dd>' +
          '<dt>Tipo de cambio</dt><dd class="num">' + e(String(k.tc)) + '</dd>' +
          '<dt>En soles</dt><dd class="num">' + C.soles(k.fob) + '</dd>' +
          '<dt>Flete y seguro</dt><dd class="num">' + C.soles(k.flete + k.seguro) + '</dd>' +
          k.impuestos.filter(function (t) { return t.alCosto; }).map(function (t) { return '<dt>' + e(t.t) + ', ' + tasaTexto(t.tasa) + '</dt><dd class="num">' + C.soles(t.monto) + '</dd>'; }).join('') +
          '<dt>Gastos</dt><dd class="num">' + C.soles(k.gastos) + '</dd>' +
          '<dt class="grande">Puesto en su tienda</dt><dd class="grande num">' + C.soles(k.total) + '</dd>' +
          (k.prendas ? '<dt>Cada prenda, en promedio</dt><dd class="num">' + C.soles(k.total / k.prendas) + '</dd>' : '') + '</dl></section>' +
        (k.sinCosto > 0 ? '<div class="ganancia">' + C.ic('landmark') + '<span>En la aduana también paga ' + k.impuestos.filter(function (t) { return !t.alCosto; }).map(function (t) { return minus(t.t) + ' (' + C.soles(t.monto) + ')'; }).join(' y ') +
          '. No suman al costo: en el ' + e(k.regimen) + ' se descuentan del IGV de sus ventas. ' + prop() + '</span></div>' : '') +
        '<section class="tarjeta bloque"><h2>Proveedor</h2><p style="margin:0"><a href="#proveedor-' + e(prov.id) + '">' + e(prov.nombre) + '</a><br><span class="suave chico">' + (prov.pais ? e(prov.pais) : '') + (prov.contacto ? ', le atiende ' + e(prov.contacto) : '') + '</span></p></section>' +
      '</aside></div></div>';
    C.pantalla({ titulo: prov.nombre, activo: 'compras', html: html });
  });

  Object.assign(C.acciones, {
    'imp-pagar': function (el) { C.o4pagar(C.deudasProveedores().filter(function (d) { return d.clave.split(':')[1] === el.dataset.id; }).map(function (d) { return d.clave; })); },
    'imp-etapa': function (el) {
      var c = C.compra(el.dataset.id), I = D.importacion, i = I.etapas.findIndex(function (x) { return x.id === c.etapa; }), sig = I.etapas[i + 1];
      if (!sig) return;
      var antes = C.o4.foto();
      c.etapa = sig.id; (c.pasos = c.pasos || {})[sig.id] = C.ahora();
      c.historial.push({ fecha: C.ahora(), texto: sig.hecho || sig.t, quien: C.E.sesion.persona });
      C.o4.listo((sig.hecho || sig.t) + '. Lo anotamos en la importación.', antes, sig.ic);
    },
    'imp-menu': function (el) {
      var c = C.compra(el.dataset.id), prov = C.proveedor(c.prov), items = [];
      if (prov.celular) items.push({ t: 'Escribirle al proveedor', icono: 'whatsapp', fn: function () { C.aviso('En su celular se abre WhatsApp con ' + prov.nombre + '.', { icono: 'whatsapp' }); } });
      items.push({ t: 'Cambiar cuándo llega', icono: 'calendar', fn: function () { abrirLlega(c); } });
      if (!c.anulada) items.push('-', { t: 'Anular la importación', icono: 'ban', fn: function () { abrirAnular(c); } });
      C.menu(el, items, 'der');
    }
  });
  function abrirLlega(c) {
    C.panel({
      titulo: 'Cuándo llega',
      html: '<div class="campo"><label for="il-fecha">Llega a su tienda, más o menos, el</label><input class="control" type="date" id="il-fecha" data-foco value="' + aISO(c.llega || C.HOY) + '" min="' + aISO(C.HOY) + '"></div>',
      pie: '<button class="btn btn-principal" id="il-ok">' + C.ic('check') + 'Guardar</button>',
      alMontar: function (pn) {
        pn.querySelector('#il-ok').addEventListener('click', function () {
          var v = pn.querySelector('#il-fecha').value; if (!v) return;
          var antes = C.o4.foto();
          c.llega = deISO(v);
          c.historial.push({ fecha: C.ahora(), texto: 'Ahora llega el ' + C.fecha(c.llega), quien: C.E.sesion.persona });
          C.o4.listo('Anotó que llega el ' + C.diaMes(c.llega) + '.', antes, 'calendar');
        });
      }
    });
  }
})();
