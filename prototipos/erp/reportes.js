/* Coddvisor ERP, maqueta: reportes.
   Una sola tinta para los gráficos (--grafico) y el ámbar (--grafico-hoy) solo
   para hoy. Un eje por gráfico: lo vendido y lo ganado se ven por turno, nunca
   con dos escalas. Cada gráfico tiene su tabla, y el valor de hoy va escrito.
   La ganancia y el costo los ve quien tiene ese permiso; si una prenda se vendió
   sin costo, la ganancia se dice incompleta y no se inventa (RF-REP-01). */

(function () {
  'use strict';
  var C = window.C, D = window.MAQUETA, e = C.e;
  var vista = { periodo: 30, sede: 'todas', medida: 'vendido', ranking: 'vendido' };

  function suma(lista, fn) { return lista.reduce(function (a, x) { return a + fn(x); }, 0); }
  function ventasDe(desdeDia, hastaDia) {
    var desde = C.dia(desdeDia, '00:00'), hasta = C.dia(hastaDia, '23:59') + 60000;
    return C.E.ventas.filter(function (v) { return !v.anulada && v.fecha >= desde && v.fecha < hasta && (vista.sede === 'todas' || v.sede === vista.sede); });
  }
  function vendido(v) { return C.totalVenta(v) - C.devuelto(v); }
  // Un número redondo para el tope del eje: 1, 2 o 5 por una potencia de 10
  function tope(max, partes) {
    var paso = max / partes, p = Math.pow(10, Math.floor(Math.log10(paso || 1))), n = paso / p;
    paso = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
    return { paso: paso, max: paso * partes };
  }
  function corto(n) { return n >= 10000 ? C.numero(Math.round(n / 1000)) + ' mil' : C.numero(Math.round(n)); }
  function listaY(n) { return n.length > 1 ? n.slice(0, -1).join(', ') + ' y ' + n[n.length - 1] : (n[0] || ''); }

  /* ---------- La ganancia no se inventa (RF-REP-01 y RF-CAT-03, ola 1) ----------
     Una prenda vendida sin costo cargado no suma ganancia: se cuenta aparte. El reporte
     dice que la ganancia está incompleta, cuántas prendas son y lleva a completar el costo. */
  // El recargo por pagar con tarjeta (l.cargo) es una línea de la venta, no una prenda: no le falta costo ni se cuenta
  function sinCosto(l) { return !(l.costo > 0) && !l.cargo; }
  function devueltas(v) { var d = {}; (v.devoluciones || []).forEach(function (x) { if (v.lineas[x.linea]) d[x.linea] = (d[x.linea] || 0) + x.cant; }); return d; }
  function prendasDe(v) { var dev = devueltas(v); return v.lineas.reduce(function (a, l, i) { return a + (l.cargo ? 0 : l.cant - (dev[i] || 0)); }, 0); }
  // «gano»: lo ganado con las prendas que tienen costo. «prendas» y «vendido»: lo que quedó sin costo
  function gananciaDe(v) {
    var r = { gano: 0, prendas: 0, vendido: 0 };
    if (v.anulada) return r;
    var dev = devueltas(v);
    (v.devoluciones || []).forEach(function (d) { if (!v.lineas[d.linea] && d.tipo === 'nota') r.gano -= d.monto; });
    v.lineas.forEach(function (l, i) {
      var cant = l.cant - (dev[i] || 0);
      if (sinCosto(l)) { r.prendas += cant; r.vendido += cant * l.precio - (l.desc || 0); }
      else r.gano += cant * (l.precio - l.costo) - (l.desc || 0);
    });
    return r;
  }
  function ganancias(ventas) {
    return ventas.reduce(function (t, v) { var g = gananciaDe(v); t.gano += g.gano; t.prendas += g.prendas; t.vendido += g.vendido; return t; }, { gano: 0, prendas: 0, vendido: 0 });
  }
  function faltaCosto(n) { return 'falta el costo de ' + C.prendas(n); }
  // El costo lo completa quien ve la ganancia y lleva los productos
  function puedeCostos() { return C.yoPuedo('ver-ganancia') && C.yoPuedo('productos'); }
  function botonCostos(clase) { return puedeCostos() ? '<button class="' + clase + '" data-accion="rep-costos">' + (clase === 'btn btn-2' ? C.ic('pencil') : '') + 'Completar el costo</button>' : ''; }

  C.ruta('reportes', function () {
    // Sin el permiso de reportes se ve solo su turno (RF-NEG-05, RF-REP-02), en su lugar: «Su turno» es una sola pantalla
    if (!C.yoPuedo('reportes')) { location.replace('#reportes-dia'); return; }
    // El costo y la ganancia los ve solo quien tiene ese permiso (RF-NEG-05)
    var verGan = C.yoPuedo('ver-ganancia');
    if (!verGan) { vista.medida = 'vendido'; vista.ranking = 'vendido'; }
    var dias = vista.periodo, ventas = ventasDe(-(dias - 1), 0);
    var G = ganancias(ventas), total = suma(ventas, vendido), gana = G.gano, conCosto = total - G.vendido;
    var antes = dias === 7 ? suma(ventasDe(-13, -7), vendido) : null;
    var delta = antes ? (total - antes) / antes * 100 : null;

    var html = '<div class="pagina">' +
      // Cada reporte es su fila del menú y lleva su nombre; no hay pestañas que lleven a los otros (EX-22, 8-dic-2026)
      C.encabezado({ titulo: 'Ventas y ganancia', acciones: '<button class="btn btn-2" data-accion="exportar-reporte">' + C.ic('download') + 'Exportar</button>' }) +
      '<div class="filtros-fila" role="group" aria-label="Qué ver">' +
        '<div class="segmento" role="radiogroup" aria-label="Periodo">' + [[7, 'Últimos 7 días'], [30, 'Últimos 30 días']].map(function (p) {
          return '<button role="radio" aria-checked="' + (vista.periodo === p[0]) + '" data-accion="rep-periodo" data-valor="' + p[0] + '">' + p[1] + '</button>'; }).join('') + '</div>' +
        '<label class="oculto" for="rep-sede">Sede</label><select class="control control-auto" id="rep-sede" data-cambio="rep-sede">' +
          '<option value="todas">Todas las sedes</option>' + D.sedes.map(function (s) { return '<option value="' + s.id + '"' + (vista.sede === s.id ? ' selected' : '') + '>Sede ' + e(s.nombre) + '</option>'; }).join('') + '</select>' +
      '</div>' +
      // RF-REP-01: con prendas vendidas sin costo, la ganancia se dice incompleta y se lleva a completarla
      (verGan && G.prendas ? '<div class="aviso aviso-fila">' + C.ic('alert', 'ic-16') + '<span><b>La ganancia está incompleta.</b> Vendió ' + C.prendas(G.prendas) + ' por ' + C.soles(G.vendido) + ' sin costo cargado. Hasta que lo complete, no ' + (G.prendas === 1 ? 'suma' : 'suman') + ' a lo que ganó.' +
        (puedeCostos() ? '' : ' El costo lo completa quien lleva los productos.') + '</span>' + botonCostos('btn btn-2') + '</div>' : '') +
      '<section class="cifras" aria-label="Resumen del periodo">' +
        '<div class="cifra"><span class="rotulo">Vendió</span><b>' + C.soles(total) + '</b>' +
          (delta != null ? C.estadoHTML({ t: (delta >= 0 ? 'Subió ' : 'Bajó ') + Math.abs(Math.round(delta)) + '% frente a los 7 días anteriores', tono: delta >= 0 ? 'ok' : 'aviso', ic: delta >= 0 ? 'trending-up' : 'arrow-down-left' }) : '<span class="suave chico">' + C.cuenta(ventas.length, 'venta', 'ventas') + '</span>') + '</div>' +
        (verGan
          ? '<div class="cifra"><span class="rotulo">Ganó</span><b>' + C.soles(gana) + '</b>' + (G.prendas ? C.estadoHTML({ t: 'Incompleta: ' + faltaCosto(G.prendas), tono: 'aviso', ic: 'alert' }) : '<span class="suave chico">Lo vendido menos lo que le costó</span>') + '</div>' +
            '<div class="cifra"><span class="rotulo">De cada S/ 100 que vende</span><b>le quedan S/ ' + (conCosto > 0 ? Math.round(gana / conCosto * 100) : 0) + '</b>' + (G.prendas ? '<span class="suave chico">Sin contar lo que no tiene costo</span>' : '') + '</div>'
          : '<div class="cifra"><span class="rotulo">Prendas vendidas</span><b>' + C.numero(suma(ventas, prendasDe)) + '</b></div>') +
        '<div class="cifra"><span class="rotulo">Cada venta, en promedio</span><b>' + C.soles(ventas.length ? total / ventas.length : 0) + '</b></div>' +
      '</section>' +
      '<section class="tarjeta bloque"><div class="bloque__enc"><h2 id="t-dias">' + (vista.medida === 'vendido' ? 'Lo que vendió' : 'Lo que ganó') + ' cada día</h2>' +
        (verGan ? '<div class="segmento" role="radiogroup" aria-label="Qué medir">' + [['vendido', 'Vendió'], ['gano', 'Ganó']].map(function (m) {
          return '<button role="radio" aria-checked="' + (vista.medida === m[0]) + '" data-accion="rep-medida" data-valor="' + m[0] + '">' + m[1] + '</button>'; }).join('') + '</div>' : '') + '</div>' +
        '<p class="medio chico" id="g-dias-nota"></p><div class="grafico" id="g-dias" role="img" aria-labelledby="t-dias"></div>' +
        '<details class="desplegable"><summary>' + C.ic('list', 'ic-16') + 'Ver como tabla' + C.ic('chevron-down', 'ic-16 chev') + '</summary><div id="tabla-dias"></div></details></section>' +
      '<div class="dos-col dos-col-par">' +
        '<section class="tarjeta bloque"><div class="bloque__enc"><h2>' + (vista.ranking === 'vendido' ? 'Lo que más vende' : 'Lo que más le deja') + '</h2>' +
          (verGan ? '<div class="segmento" role="radiogroup" aria-label="Ordenar por">' + [['vendido', 'Vende'], ['gano', 'Le deja']].map(function (m) {
            return '<button role="radio" aria-checked="' + (vista.ranking === m[0]) + '" data-accion="rep-ranking" data-valor="' + m[0] + '">' + m[1] + '</button>'; }).join('') + '</div>' : '') + '</div>' +
          '<div id="g-productos"></div></section>' +
        '<div class="bloque">' +
          '<section class="tarjeta bloque"><h2>Quién vendió</h2><div id="g-vendedores"></div></section>' +
          '<section class="tarjeta bloque"><h2>Cómo le pagaron</h2><div id="g-medios"></div></section>' +
        '</div></div>' +
      '<div class="dos-col dos-col-par">' +
        '<section class="tarjeta bloque" id="mercaderia"></section>' +
        // Las compras y los gastos del mes dejan ver el costo: con el mismo permiso
        (verGan ? '<section class="tarjeta bloque"><div class="rol-cab"><span class="tarea__ico">' + C.ic('calculator') + '</span><div><span class="rotulo">Para su contador</span><h2>Noviembre, listo para declarar</h2></div></div>' +
          '<p class="medio chico">Sus ventas, compras y gastos del mes en una hoja de cálculo, con los comprobantes en orden.</p>' +
          '<div class="botones"><button class="btn btn-2" data-accion="descargar-mes">' + C.ic('download') + 'Descargar noviembre</button>' + contadorBoton() + '</div></section>' : '') +
      '</div></div>';
    C.pantalla({ titulo: 'Ventas y ganancia', activo: 'reportes', html: html, alMontar: function () {
      dibujarTodo(ventas);
      var t;
      var alCambiar = function () { clearTimeout(t); t = setTimeout(function () { dibujarDias(ventas); }, 120); };
      window.addEventListener('resize', alCambiar);
      C.alSalir = function () { window.removeEventListener('resize', alCambiar); };
    } });
  });

  function contadorBoton() {
    var c = C.E.equipo.find(function (m) { return m.rol === D.rolDelContador && m.situacion !== 'baja'; });
    if (!c) return '<button class="btn btn-2" data-accion="invitar-contador">' + C.ic('user-plus') + 'Invitar a su contador</button>';
    return '<a class="enlace chico" href="#persona-' + e(c.id) + '">' + (c.situacion === 'pendiente' ? 'Ya invitó a su contador. La invitación ' + C.cuando(c.vence, 'vence', 'venció') : 'Su contador ya entra a su negocio') + '</a>';
  }

  function dibujarTodo(ventas) {
    dibujarDias(ventas);
    var verGan = C.yoPuedo('ver-ganancia');
    // Productos. «sin»: las unidades vendidas sin costo, que no suman a lo que le dejó (RF-REP-01)
    var porProd = {};
    ventas.forEach(function (v) {
      v.lineas.forEach(function (l) {
        var x = porProd[l.p] = porProd[l.p] || { id: l.p, u: 0, vendido: 0, gano: 0, sin: 0 };
        x.u += l.cant; x.vendido += l.cant * l.precio - (l.desc || 0);
        if (sinCosto(l)) x.sin += l.cant; else x.gano += l.cant * (l.precio - l.costo) - (l.desc || 0);
      });
    });
    // De un producto sin ningún costo no se sabe cuánto deja: no entra en ese orden
    var todos = Object.keys(porProd).map(function (k) { return porProd[k]; });
    var fuera = vista.ranking === 'gano' ? todos.filter(function (x) { return x.sin >= x.u; }) : [];
    var prods = todos.filter(function (x) { return fuera.indexOf(x) < 0; }).sort(function (a, b) { return b[vista.ranking] - a[vista.ranking]; }).slice(0, 6);
    var cajaProd = document.getElementById('g-productos');
    barras(cajaProd, prods.map(function (x) {
      var p = C.producto(x.id);
      var deja = !verGan ? '' : x.sin >= x.u ? ', sin costo: falta saber cuánto le dejó' : ', le dejó ' + C.soles(x.gano) + (x.sin ? ', sin contar ' + C.numero(x.sin) + ' sin costo' : '');
      return { nombre: p.nombre, ruta: 'producto-' + p.id, v: x[vista.ranking], texto: C.soles(x[vista.ranking]),
        detalle: C.cuenta(x.u, 'unidad', 'unidades') + (vista.ranking === 'vendido' ? deja : ', vendió ' + C.soles(x.vendido) + (x.sin ? ', sin contar ' + C.numero(x.sin) + ' sin costo' : '')) };
    }), 'Ningún producto vendido en este periodo.');
    if (fuera.length) cajaProd.insertAdjacentHTML('beforeend', '<p class="medio chico">No cuenta ' + C.cuenta(fuera.length, 'producto', 'productos') + ' sin costo. ' + botonCostos('enlace chico') + '</p>');
    // Vendedores
    var porVend = {};
    ventas.forEach(function (v) { porVend[v.vendedor] = (porVend[v.vendedor] || 0) + vendido(v); });
    var total = suma(ventas, vendido);
    barras(document.getElementById('g-vendedores'), Object.keys(porVend).sort(function (a, b) { return porVend[b] - porVend[a]; }).map(function (id) {
      return { nombre: C.persona(id).nombre, ruta: 'persona-' + id, v: porVend[id], texto: C.soles(porVend[id]), detalle: Math.round(porVend[id] / (total || 1) * 100) + '% de lo vendido' };
    }), 'Nadie vendió en este periodo.');
    // Medios de pago: lo cobrado, y lo que quedó al crédito
    var porMedio = {}, credito = 0;
    ventas.forEach(function (v) { v.cobros.forEach(function (c) { if (c.monto > 0) porMedio[c.medio] = (porMedio[c.medio] || 0) + c.monto; }); credito += C.porCobrar(v); });
    var medios = Object.keys(porMedio).sort(function (a, b) { return porMedio[b] - porMedio[a]; }).map(function (id) { return { nombre: C.medio(id).nombre, v: porMedio[id] }; });
    if (credito > 0) medios.push({ nombre: 'Al crédito, falta cobrar', v: credito, ruta: 'cobros-deben' });
    var tm = suma(medios, function (m) { return m.v; });
    barras(document.getElementById('g-medios'), medios.map(function (m) { return Object.assign(m, { texto: Math.round(m.v / (tm || 1) * 100) + '%', detalle: C.soles(m.v) }); }), 'No hubo cobros en este periodo.');
    // Mercadería
    var costo = 0, precio = 0, lentos = [], unidades = 0, sinC = 0;
    C.E.productos.filter(function (p) { return p.activo !== false; }).forEach(function (p) {
      var st = C.stockTotal(p, vista.sede);
      costo += st * (p.costo || 0); precio += st * p.precio; unidades += st;
      if (st > 0 && !(p.costo > 0)) sinC++;
      var u = (porProd[p.id] || {}).u || 0, porDia = u / vista.periodo;
      if (st > 0) lentos.push({ p: p, st: st, dias: porDia ? st / porDia : Infinity, u: u });
    });
    lentos.sort(function (a, b) { return b.dias - a.dias; });
    // Lo que vale a costo lo ve quien ve el costo; un producto sin costo no se cuenta como si valiera cero
    document.getElementById('mercaderia').innerHTML =
      '<div class="rol-cab"><span class="tarea__ico">' + C.ic('package') + '</span><div><span class="rotulo">Su mercadería</span><h2>' + (verGan ? C.soles(costo) + ' a costo' : C.prendas(unidades) + ' en stock') + '</h2></div></div>' +
      (verGan && sinC ? '<p class="b5-estado">' + C.estadoHTML({ t: 'Incompleto: no cuenta ' + C.cuenta(sinC, 'producto', 'productos') + ' sin costo', tono: 'aviso', ic: 'alert' }) + botonCostos('enlace chico') + '</p>' : '') +
      '<p class="medio chico">Si la vende toda a su precio, entran ' + C.soles(precio) + '.</p>' +
      '<h3 class="rotulo">Lo que se mueve lento</h3><ul class="lentos">' + lentos.slice(0, 3).map(function (x) {
        return '<li><a href="#producto-' + e(x.p.id) + '">' + e(x.p.nombre) + '</a><span class="suave chico">Tiene ' + C.numero(x.st) + ' y vendió ' + C.numero(x.u) + ' en ' + vista.periodo + ' días. ' +
          (x.dias === Infinity ? 'No se vendió.' : 'Le alcanza para unos ' + C.numero(Math.round(x.dias)) + ' días.') + '</span></li>';
      }).join('') + '</ul>';
  }

  /* ---------- Barras horizontales, de mayor a menor, una sola tinta ---------- */
  function barras(caja, filas, vacio) {
    if (!filas.length) { caja.innerHTML = '<p class="medio chico">' + e(vacio) + '</p>'; return; }
    var max = Math.max.apply(null, filas.map(function (f) { return f.v; }));
    caja.innerHTML = '<ul class="barras">' + filas.map(function (f) {
      var nombre = f.ruta ? '<a href="#' + e(f.ruta) + '">' + e(f.nombre) + '</a>' : '<span>' + e(f.nombre) + '</span>';
      return '<li class="barra-fila"><span class="barra-fila__nombre">' + nombre + '<span class="suave chico">' + e(f.detalle || '') + '</span></span>' +
        '<span class="barra-fila__pista" aria-hidden="true"><i style="width:' + Math.max(1, f.v / (max || 1) * 100) + '%"></i></span>' +
        '<b class="barra-fila__valor num">' + e(f.texto) + '</b></li>';
    }).join('') + '</ul>';
  }

  /* ---------- Columnas por día, un eje, hoy en ámbar ---------- */
  function dibujarDias(ventas) {
    var caja = document.getElementById('g-dias');
    if (!caja) return;
    var dias = vista.periodo, datos = [], verGan = C.yoPuedo('ver-ganancia'), sinDia = 0;
    for (var d = -(dias - 1); d <= 0; d++) {
      var del = ventas.filter(function (v) { return C.diasHasta(v.fecha) === d; }), g = ganancias(del);
      // «falta»: las prendas de ese día sin costo, que no suman a lo ganado (RF-REP-01)
      datos.push({ fecha: C.dia(d), d: d, vendido: suma(del, vendido), gano: g.gano, falta: g.prendas, n: del.length });
      sinDia += g.prendas;
    }
    var med = vista.medida, W = Math.max(280, caja.clientWidth), H = W < 500 ? 200 : 240;
    var m = { t: 24, r: 4, b: 28, l: W < 500 ? 40 : 52 }, aw = W - m.l - m.r, ah = H - m.t - m.b;
    var max = Math.max.apply(null, datos.map(function (x) { return x[med]; }).concat([1]));
    var esc = tope(max, 4), y = function (v) { return m.t + ah - Math.max(0, v) / esc.max * ah; };
    var banda = aw / datos.length, ancho = Math.max(3, Math.min(24, banda - 2));
    var svg = '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">';
    for (var i = 0; i <= 4; i++) {
      var yy = Math.round(y(esc.paso * i)) + 0.5;
      svg += '<line x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + yy + '" y2="' + yy + '" class="g-reja"/>' +
        '<text x="' + (m.l - 8) + '" y="' + (yy + 4) + '" class="g-eje" text-anchor="end" data-monto>' + corto(esc.paso * i) + '</text>';
    }
    // Etiquetas de fecha sin chocar: una cada tanto, y siempre «Hoy»
    var cada = Math.ceil(44 / banda);
    datos.forEach(function (x, k) {
      var cx = m.l + banda * k + banda / 2, h = Math.max(0, m.t + ah - y(x[med])), r = Math.min(4, ancho / 2, h);
      var x0 = cx - ancho / 2, top = m.t + ah - h;
      if (h > 0) svg += '<path class="g-col' + (x.d === 0 ? ' g-hoy' : '') + '" data-k="' + k + '" d="M' + x0 + ',' + (m.t + ah) + 'V' + (top + r) + 'Q' + x0 + ',' + top + ' ' + (x0 + r) + ',' + top + 'H' + (x0 + ancho - r) + 'Q' + (x0 + ancho) + ',' + top + ' ' + (x0 + ancho) + ',' + (top + r) + 'V' + (m.t + ah) + 'Z"/>';
      var ultimo = k === datos.length - 1;
      if (ultimo || ((datos.length - 1 - k) % cada === 0 && datos.length - 1 - k >= cada))
        svg += '<text x="' + cx + '" y="' + (H - 8) + '" class="g-eje" text-anchor="' + (ultimo ? 'end' : 'middle') + '"' + (ultimo ? ' dx="' + (banda / 2) + '"' : '') + '>' + (ultimo ? 'Hoy' : C.fecha(x.fecha).slice(0, 5)) + '</text>';
      svg += '<rect class="g-toque" x="' + (m.l + banda * k) + '" y="' + m.t + '" width="' + banda + '" height="' + ah + '" data-k="' + k + '"/>';
    });
    svg += '</svg>';
    caja.innerHTML = svg + '<div class="g-globo" hidden></div>';
    caja.setAttribute('aria-label', (med === 'vendido' ? 'Lo que vendió' : 'Lo que ganó') + ' cada día. Hoy: ' + C.soles(datos[datos.length - 1][med]) + '. El día más alto: ' + C.soles(max) + '.');
    var mejor = datos.reduce(function (a, x) { return x[med] > a[med] ? x : a; }, datos[0]);
    var nota = document.getElementById('g-dias-nota');
    if (nota) nota.innerHTML = 'Hoy: <b class="num peso">' + C.soles(datos[datos.length - 1][med]) + '</b>. El mejor día: <b class="num peso">' + C.soles(mejor[med]) + '</b>, ' + (mejor.d === 0 ? 'hoy' : 'el ' + C.fecha(mejor.fecha)) + '.' +
      (med === 'gano' && sinDia ? ' Incompleta: ' + faltaCosto(sinDia) + '.' : '');
    var globo = caja.querySelector('.g-globo');
    caja.querySelector('svg').addEventListener('pointermove', function (ev) {
      var r = ev.target.closest('.g-toque');
      caja.querySelectorAll('.g-col.activa').forEach(function (c) { c.classList.remove('activa'); });
      if (!r) { globo.hidden = true; return; }
      var x = datos[+r.dataset.k], col = caja.querySelector('.g-col[data-k="' + r.dataset.k + '"]');
      globo.innerHTML = '';
      var t = document.createElement('b'); t.textContent = C.soles(x[med]); globo.appendChild(t);
      var s = document.createElement('span'); s.textContent = (x.d === 0 ? 'Hoy' : C.fecha(x.fecha)) + ', ' + C.cuenta(x.n, 'venta', 'ventas'); globo.appendChild(s);
      if (verGan) { var s2 = document.createElement('span'); s2.textContent = med === 'vendido' ? 'Ganó ' + C.soles(x.gano) + (x.falta ? ', incompleta' : '') : 'Vendió ' + C.soles(x.vendido) + (x.falta ? '. ' + C.prendas(x.falta) + ' sin costo' : ''); globo.appendChild(s2); }
      globo.hidden = false;
      var bx = +r.getAttribute('x') + banda / 2, gw = globo.offsetWidth;
      globo.style.left = Math.min(W - gw, Math.max(0, bx - gw / 2)) + 'px';
      globo.style.top = Math.max(0, y(x[med]) - globo.offsetHeight - 12) + 'px';
      if (col) col.classList.add('activa');
    });
    caja.querySelector('svg').addEventListener('pointerleave', function () { globo.hidden = true; caja.querySelectorAll('.g-col.activa').forEach(function (c) { c.classList.remove('activa'); }); });
    // La misma información, en tabla
    document.getElementById('tabla-dias').innerHTML = '<div class="tabla-scroll"><table class="tabla"><thead><tr><th>Día</th><th class="der">Ventas</th><th class="der">Vendió</th>' + (verGan ? '<th class="der">Ganó</th>' : '') + '</tr></thead><tbody>' +
      datos.slice().reverse().map(function (x) { return '<tr><td>' + (x.d === 0 ? 'Hoy' : C.fecha(x.fecha)) + '</td><td class="der num">' + x.n + '</td><td class="der num">' + C.soles(x.vendido) + '</td>' +
        (verGan ? '<td class="der num">' + C.soles(x.gano) + (x.falta ? '<span class="suave chico"><br>Incompleta: ' + faltaCosto(x.falta) + '</span>' : '') + '</td>' : '') + '</tr>'; }).join('') +
      '</tbody></table></div>';
  }

  /* ---------- El día (RF-REP-02) ----------
     Ventas, cobros por medio, caja, reversos y lo que quedó pendiente de un día.
     El dueño ve todas sus sedes en una pantalla; el encargado, las suyas. Quien
     no tiene el permiso de reportes ve solo su turno: lo que vendió y cobró. No
     muestra costos ni ganancia: eso va en «Ventas y ganancia», con su permiso. Al final,
     los cobros de cada billetera para compararlos con el aplicativo (RF-VEN-06).
     En el menú es «El día, caja por caja», o «Su turno» para quien ve solo lo suyo (nucleo.js, NAV) */
  var dia = { n: 0, sede: 'todas' };
  C.ruta('reportes-dia', function () { pintarDia(); });
  function enDia(f, n) { var d = C.dia(-n, '00:00'); return f >= d && f < d + 86400000; }
  /* ---------- Para su contador: el asiento básico de cada operación (RF-CON-01) ----------
     Cada venta, cobro, costo de lo vendido y movimiento de caja deja su asiento, aunque
     el dueño no lo mire. Ninguno se edita: un reverso es otro asiento, enlazado al primero.
     Cada día el debe y el haber cuadran al céntimo. Qué cuenta usa cada operación es un dato. */
  var asi = { n: 0 };
  function r2(x) { return Math.round(x * 100) / 100; }
  // La cuenta de una entrada o una salida de «Su caja»: la que guardó el movimiento o, si ya no está, la de su tipo
  function cuentaDe(m, porTipo) { var K = D.cuentas; return (m.mov && K[m.mov.cuenta]) || K[porTipo] || K.caja; }
  function asientosDelDia(n) {
    var E = C.E, K = D.cuentas, lista = [];
    var partir = function (v, total) { var grava = (C.tipoComp(v.comp) || {}).impuesto; var base = grava ? r2(total / (1 + D.igv)) : total; return { base: base, igv: r2(total - base) }; };
    E.ventas.forEach(function (v) {
      var total = C.totalVenta(v), costo = C.costoVenta ? r2(v.lineas.reduce(function (a, l) { return a + l.cant * (l.costo || 0); }, 0)) : 0, p;
      if (enDia(v.fecha, n)) {
        p = partir(v, total);
        lista.push({ fecha: v.fecha, t: 'Venta ' + v.id, ruta: 'venta-' + v.id, lineas: [[K.cobrar, total, 0], [K.ventas, 0, p.base]].concat(p.igv ? [[K.igv, 0, p.igv]] : []) });
        if (costo) lista.push({ fecha: v.fecha + 1, t: 'Costo de la venta ' + v.id, ruta: 'venta-' + v.id, lineas: [[K.costo, costo, 0], [K.mercaderia, 0, costo]] });
      }
      (v.cobros || []).forEach(function (c) {
        if (!enDia(c.fecha, n)) return;
        var m = Math.abs(c.monto), dev = c.monto < 0;
        lista.push({ fecha: c.fecha + 2, t: (dev ? 'Devolución de dinero, ' : 'Cobro con ' + C.medio(c.medio).nombre.toLowerCase() + ', ') + v.id, ruta: 'venta-' + v.id,
          lineas: dev ? [[K.cobrar, m, 0], [K.caja, 0, m]] : [[K.caja, m, 0], [K.cobrar, 0, m]], revierte: dev ? 'el cobro de ' + v.id : '' });
      });
      (v.devoluciones || []).forEach(function (d) {
        if (!enDia(d.fecha, n)) return;
        p = partir(v, d.monto); var l = v.lineas[d.linea] || {}, cd = r2(d.cant * (l.costo || 0));
        // Una nota de crédito hecha a mano (ola 2) no lleva prendas: se nombra como nota, no como «0 prendas»
        lista.push({ fecha: d.fecha, t: (d.tipo === 'nota' ? 'Nota de crédito' : 'Devolución de ' + C.cuenta(d.cant, 'prenda', 'prendas')) + ', ' + v.id, ruta: 'venta-' + v.id, revierte: 'la venta ' + v.id,
          lineas: [[K.ventas, p.base, 0]].concat(p.igv ? [[K.igv, p.igv, 0]] : [], [[K.cobrar, 0, d.monto]]) });
        if (cd) lista.push({ fecha: d.fecha + 1, t: 'La prenda vuelve al stock, ' + v.id, ruta: 'venta-' + v.id, revierte: 'el costo de ' + v.id, lineas: [[K.mercaderia, cd, 0], [K.costo, 0, cd]] });
      });
      if (v.anulada && v.anuladaEl && enDia(v.anuladaEl, n)) {
        p = partir(v, total);
        lista.push({ fecha: v.anuladaEl, t: 'Anulación de ' + v.id, ruta: 'venta-' + v.id, revierte: 'la venta ' + v.id, lineas: [[K.ventas, p.base, 0]].concat(p.igv ? [[K.igv, p.igv, 0]] : [], [[K.cobrar, 0, total]]) });
        if (costo) lista.push({ fecha: v.anuladaEl + 1, t: 'Las prendas vuelven al stock, ' + v.id, ruta: 'venta-' + v.id, revierte: 'el costo de ' + v.id, lineas: [[K.mercaderia, costo, 0], [K.costo, 0, costo]] });
      }
    });
    // Los gastos que salieron de una caja. Anular un gasto no borra su asiento: el dinero que vuelve
    // a su lugar es otro asiento, que lo revierte
    C.movimientosDinero(C.dia(-n, '00:00')).forEach(function (m) {
      if (!enDia(m.fecha, n)) return;
      var x = Math.abs(m.monto), t = m.texto + (m.sub ? ', ' + m.sub.toLowerCase() : '');
      if (m.tipo === 'gasto') lista.push({ fecha: m.fecha, t: t, ruta: '', lineas: [[K.gastos, x, 0], [K.caja, 0, x]] });
      else if (m.tipo === 'ajuste' && m.mov && m.mov.gasto) lista.push({ fecha: m.fecha, t: t, ruta: '', revierte: 'el gasto de ' + C.soles(x), lineas: [[K.caja, x, 0], [K.gastos, 0, x]] });
      // Propuesta (8-dic-2026), «Su caja» del punto de venta: el dinero que entra de afuera del negocio o se va de él. La
      // cuenta la guarda el movimiento, según su motivo (D.motivosCaja). Un pase entre la caja, Yape y el banco no deja
      // asiento: el dinero no sale de su cuenta
      else if (m.tipo === 'entrada') lista.push({ fecha: m.fecha, t: t, ruta: '', lineas: [[K.caja, x, 0], [cuentaDe(m, 'otrasEntradas'), 0, x]] });
      else if (m.tipo === 'salida' || m.tipo === 'retiro') lista.push({ fecha: m.fecha, t: t, ruta: '', lineas: [[cuentaDe(m, m.tipo === 'retiro' ? 'retiro' : 'otrasSalidas'), x, 0], [K.caja, 0, x]] });
    });
    // Propuesta: la merma y el consumo interno salen del stock a su costo y van a su cuenta (productos.js)
    if (C.asientosStock) { var d0 = C.dia(-n, '00:00'); Array.prototype.push.apply(lista, C.asientosStock(d0, d0 + 86400000)); }
    lista.sort(function (a, b) { return a.fecha - b.fecha; });
    lista.forEach(function (a, i) { a.num = i + 1; });
    return lista;
  }
  C.ruta('reportes-asientos', function () {
    if (!C.yoPuedo('reportes') || !C.yoPuedo('ver-ganancia')) { location.replace('#reportes'); return; }
    var n = asi.n, lista = asientosDelDia(n);
    var debe = r2(suma(lista, function (a) { return suma(a.lineas, function (l) { return l[1]; }); })), haber = r2(suma(lista, function (a) { return suma(a.lineas, function (l) { return l[2]; }); }));
    var porCuenta = {};
    lista.forEach(function (a) { a.lineas.forEach(function (l) { var k = porCuenta[l[0].n] = porCuenta[l[0].n] || { c: l[0], d: 0, h: 0 }; k.d += l[1]; k.h += l[2]; }); });
    var cuentas = Object.keys(porCuenta).sort().map(function (k) { return porCuenta[k]; });
    var html = '<div class="pagina">' +
      C.encabezado({ titulo: 'Asientos para su contador', acciones: '<button class="btn btn-2" data-accion="exportar-asientos">' + C.ic('download') + 'Exportar</button>' }) +
      '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Usted no tiene que hacer nada aquí. Cada venta, cobro y movimiento de caja deja su asiento solo, para que su contador lo tenga listo. Ninguno se edita: si algo se revierte, queda otro asiento enlazado. <span class="etiqueta">Propuesta</span></span></p>' +
      '<div class="filtros-fila" role="group" aria-label="Qué día"><div class="segmento" role="radiogroup" aria-label="Día">' + [0, 1, 2].map(function (k) {
        return '<button role="radio" aria-checked="' + (n === k) + '" data-accion="rep-asiento-dia" data-valor="' + k + '">' + (k === 0 ? 'Hoy' : k === 1 ? 'Ayer' : 'Anteayer') + '</button>'; }).join('') + '</div>' +
        '<span class="suave chico">' + e(C.fechaLarga(C.dia(-n))) + '</span></div>' +
      '<section class="cifras" aria-label="Resumen de los asientos">' +
        '<div class="cifra"><span class="rotulo">Asientos</span><b>' + lista.length + '</b><span class="suave chico">' + C.cuenta(lista.filter(function (a) { return a.revierte; }).length, 'reverso', 'reversos') + '</span></div>' +
        '<div class="cifra"><span class="rotulo">Debe</span><b>' + C.soles(debe) + '</b><span class="suave chico">Todo lo que entró a una cuenta</span></div>' +
        '<div class="cifra"><span class="rotulo">Haber</span><b>' + C.soles(haber) + '</b><span class="suave chico">Todo lo que salió de una cuenta</span></div>' +
        '<div class="cifra"><span class="rotulo">Cuadre</span><b>' + (Math.abs(debe - haber) < 0.005 ? 'Cuadra' : 'No cuadra') + '</b>' + C.estadoHTML(Math.abs(debe - haber) < 0.005 ? { t: 'Al céntimo', tono: 'ok', ic: 'circle-check' } : { t: 'Diferencia de ' + C.soles(Math.abs(debe - haber)), tono: 'error', ic: 'alert' }) + '</div>' +
      '</section>' +
      '<section class="bloque" aria-labelledby="t-cuentas"><h2 id="t-cuentas">Por cuenta</h2><div class="tabla-caja"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Cuenta</th><th class="der">Debe</th><th class="der">Haber</th></tr></thead><tbody>' +
        cuentas.map(function (k) { return '<tr><td><span class="mono suave">' + e(k.c.n) + '</span> ' + e(k.c.t) + (k.c.propuesto ? ' <span class="etiqueta">Propuesta</span>' : '') + '</td><td class="der num">' + (k.d ? C.soles(k.d) : '') + '</td><td class="der num">' + (k.h ? C.soles(k.h) : '') + '</td></tr>'; }).join('') +
        '</tbody><tfoot><tr><th>Total</th><td class="der num peso">' + C.soles(debe) + '</td><td class="der num peso">' + C.soles(haber) + '</td></tr></tfoot></table></div></div></section>' +
      '<section class="bloque" aria-labelledby="t-asientos"><h2 id="t-asientos">Cada asiento</h2>' + (lista.length ? '<div class="tabla-caja"><div class="tabla-scroll"><table class="tabla tabla-asientos"><thead><tr><th>N.°</th><th>Hora</th><th>Operación y cuenta</th><th class="der">Debe</th><th class="der">Haber</th></tr></thead><tbody>' +
        lista.map(function (a) {
          return '<tr class="asiento__cab"><td class="num">' + a.num + '</td><td class="num">' + C.hora(a.fecha) + '</td><td colspan="3">' + (a.ruta ? '<a class="enlace" href="#' + e(a.ruta) + '">' + e(a.t) + '</a>' : e(a.t)) +
            (a.revierte ? ' <span class="etiqueta">' + C.ic('undo', 'ic-16') + 'Revierte ' + e(a.revierte) + '</span>' : '') + '</td></tr>' +
            a.lineas.map(function (l) { return '<tr class="asiento__linea"><td></td><td></td><td' + (l[2] ? ' class="asiento__haber"' : '') + '><span class="mono suave">' + e(l[0].n) + '</span> ' + e(l[0].t) + '</td><td class="der num">' + (l[1] ? C.soles(l[1]) : '') + '</td><td class="der num">' + (l[2] ? C.soles(l[2]) : '') + '</td></tr>'; }).join('');
        }).join('') + '</tbody></table></div></div>' : C.vacio({ icono: 'file-text', titulo: 'Sin asientos ' + cuandoDia(n), texto: 'Cuando haya una venta, un cobro o un gasto, su asiento aparece aquí.' })) + '</section>' +
      '</div>';
    C.pantalla({ titulo: 'Asientos para su contador', activo: 'reportes-asientos', html: html });
  });

  function cuandoDia(n) { return n === 0 ? 'hoy' : n === 1 ? 'ayer' : 'anteayer'; }
  function sedeDe(x) { return x.sede || (x.caja && C.sedeDeCaja(x.caja)) || null; }

  /* ---------- Compare con su aplicativo (RF-VEN-06, ola 1) ----------
     Al final del día, los cobros de cada billetera o transferencia, uno por uno, con su hora,
     su monto, su número de operación y su venta, para compararlos con el aplicativo. El que no
     aparece se marca: queda por confirmar y llega a «Por resolver» (RF-VEN-11). Quien compara
     lo deja dicho, con su nombre y la hora. La lista la ve quien ve el día de la tienda, en sus
     sedes; marca quien puede confirmar un cobro. Qué medios se comparan es un dato del medio. */
  var comp = { medio: null };
  function billeteras() { return (C.mediosTodos ? C.mediosTodos() : D.medios).filter(function (m) { return m.operacion; }); }
  function claveComp(medio, sede, n) { return medio + '|' + sede + '|' + C.fecha(C.dia(-n)); }
  function sedesDelDia() { return C.sedesQueVeo().filter(function (s) { return dia.sede === 'todas' || s.id === dia.sede; }).map(function (s) { return s.id; }); }
  // Un cobro corregido (RF-REV-05) no fue de ese medio: no entra en la lista
  function cobrosBilletera(medio, n, ids) {
    var lista = [];
    C.E.ventas.forEach(function (v) {
      if (ids.indexOf(v.sede) < 0) return;
      (v.cobros || []).forEach(function (c, i) { if (c.medio === medio && c.monto > 0 && !c.corregido && enDia(c.fecha, n)) lista.push({ c: c, v: v, i: i }); });
    });
    return lista.sort(function (a, b) { return a.c.fecha - b.c.fecha; });
  }
  /* Lo de ejemplo que le toca a esta pantalla, una sola vez. Las ventas de ejemplo nacen sin
     número de operación: reciben uno, que no se repite. Y los días pasados ya se compararon:
     queda por comparar el de hoy. «Empezar de cero» lo borra y se vuelve a sembrar. */
  function sembrarComparar() {
    var E = C.E;
    if (E.operacionesDeEjemplo && E.billeterasComparadas) return;
    if (!E.operacionesDeEjemplo) {
      var usados = {}, faltan = [];
      E.ventas.forEach(function (v) { (v.cobros || []).forEach(function (c, i) {
        if (!C.medio(c.medio).operacion || c.monto <= 0) return;
        if (c.operacion) usados[c.medio + '|' + c.operacion] = true; else faltan.push({ c: c, base: v.numero * 7919 + i * 3571 });
      }); });
      faltan.forEach(function (x) {
        var num = 10000000 + x.base % 89999999;
        while (usados[x.c.medio + '|' + num]) num++;
        usados[x.c.medio + '|' + num] = true; x.c.operacion = String(num);
      });
      E.operacionesDeEjemplo = true;
    }
    if (!E.billeterasComparadas) {
      var r = E.billeterasComparadas = {}, pr = C.principal();
      [1, 2].forEach(function (n) { D.sedes.forEach(function (s) { billeteras().forEach(function (m) {
        if (cobrosBilletera(m.id, n, [s.id]).length) r[claveComp(m.id, s.id, n)] = { quien: pr ? pr.id : E.sesion.persona, fecha: C.dia(-n, '20:40') };
      }); }); });
    }
    C.guardar();
  }
  // Quedó comparado si lo está en cada sede que cobró con ese medio ese día
  function comparado(medio, n, lista) {
    var reg = C.E.billeterasComparadas || {}, ult = null, falta = false;
    lista.forEach(function (k) { var x = reg[claveComp(medio, k.v.sede, n)]; if (!x) falta = true; else if (!ult || x.fecha > ult.fecha) ult = x; });
    return falta ? null : ult;
  }
  // Lo que «Por resolver» ya sabe de un cobro (RF-VEN-11): su número está repetido, o ya se dio por perdido
  function repetido(k) {
    return (C.E.porResolver || []).some(function (x) { return x.tipo === 'operacion' && x.medio === k.c.medio && x.operacion === k.c.operacion && (x.cobros || []).some(function (o) { return o.venta === k.v.id; }); });
  }
  function perdido(k) {
    return !k.c.confirmo && !k.c.porConfirmar && (k.c.noEncontrado || (C.E.resueltos || []).some(function (x) { return x.tipo === 'por-confirmar' && x.venta === k.v.id; }));
  }
  function estadoCobro(k, marca, resuelve) {
    var c = k.c, ir = resuelve ? '<a class="enlace chico" href="#inicio">Resolver</a>' : '';
    if (repetido(k)) return '<span class="b5-estado">' + C.estadoHTML({ t: 'Número repetido en otra venta', tono: 'error', ic: 'copy' }) + ir + '</span>';
    if (c.porConfirmar) return '<span class="b5-estado">' + C.estadoHTML(c.noEncontrado ? { t: 'No apareció: queda por confirmar', tono: 'aviso', ic: 'alert' } : { t: 'Por confirmar', tono: 'aviso', ic: 'clock' }) + ir + '</span>';
    if (c.confirmo) return C.estadoHTML({ t: 'Llegó: lo confirmó ' + C.persona(c.confirmo).corto, tono: 'ok', ic: 'circle-check' });
    if (perdido(k)) return C.estadoHTML({ t: 'No llegó: se dio por perdido', tono: 'error', ic: 'ban' });
    return marca ? '<button class="chip" data-accion="rep-no-esta" data-id="' + e(k.v.id) + '" data-i="' + k.i + '">' + C.ic('search', 'ic-16') + 'No lo encuentro</button>' : '';
  }
  // Devuelve la sección y los medios que todavía no se compararon, para «Lo que quedó pendiente»
  function compararHTML(n, ids) {
    sembrarComparar();
    var marca = C.yoPuedo('confirmar-cobro'), resuelve = C.yoPuedo('autorizar'), varias = ids.length > 1;
    var con = billeteras().map(function (m) { return { m: m, lista: cobrosBilletera(m.id, n, ids) }; }).filter(function (x) { return x.lista.length; });
    var cab = '<section class="bloque" id="comparar" aria-labelledby="t-comparar"><div class="bloque__enc"><h2 id="t-comparar">Compare con su aplicativo</h2>';
    if (!con.length) return { falta: [], html: cab + '</div><p class="medio chico">' + cuandoDia(n).charAt(0).toUpperCase() + cuandoDia(n).slice(1) + ' no hubo cobros por ' + e(listaY(billeteras().map(function (m) { return m.nombre; })).replace(/ y ([^ ]+)$/, ' ni $1')) + '.</p></section>' };
    var x = con.find(function (k) { return k.m.id === comp.medio; }) || con[0], m = x.m, hecho = comparado(m.id, n, x.lista);
    var total = suma(x.lista, function (k) { return k.c.monto; }), devs = [];
    C.E.ventas.forEach(function (v) { if (ids.indexOf(v.sede) >= 0) (v.cobros || []).forEach(function (c) { if (c.medio === m.id && c.monto < 0 && c.tipo === 'devolucion' && enDia(c.fecha, n)) devs.push({ c: c, v: v }); }); });
    var quien = function (k) { return 'cobró ' + C.persona(k.v.cobro || k.v.vendedor).corto + (varias ? ' en ' + C.sede(k.v.sede).nombre : ''); };
    var html = cab +
      (con.length > 1 ? '<div class="chips chips-desliza" role="group" aria-label="Medio de cobro">' + con.map(function (k) {
        return '<button class="chip" aria-pressed="' + (k === x) + '" data-accion="rep-billetera" data-valor="' + e(k.m.id) + '">' + e(k.m.nombre) + '<span class="cuenta">' + k.lista.length + '</span></button>'; }).join('') + '</div>' : '') + '</div>' +
      '<p class="medio chico">' + C.cuenta(x.lista.length, 'cobro', 'cobros') + ' por ' + e(m.nombre) + ' ' + cuandoDia(n) + ', ' + C.soles(total) + ' en total. ' +
        (m.lugar === 'banco' ? 'Entre a su banco' : 'Abra ' + e(m.nombre) + ' en el celular del negocio') + ' y busque cada uno por su hora, su monto y su número de operación.</p>' +
      '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Hora</th><th class="der">Monto</th><th>Número de operación</th><th>Venta</th><th>Cobró</th><th>¿Está en su aplicativo?</th></tr></thead><tbody>' +
        x.lista.map(function (k) {
          return '<tr><td class="num">' + C.hora(k.c.fecha) + '</td><td class="der num peso">' + C.soles(k.c.monto) + '</td><td>' + (k.c.operacion ? '<span class="mono">' + e(k.c.operacion) + '</span>' : C.falta) + '</td>' +
            '<td><a class="fila-enlace nw" href="#venta-' + e(k.v.id) + '">' + e(k.v.id) + '</a></td><td>' + e(C.persona(k.v.cobro || k.v.vendedor).corto) + (varias ? '<span class="suave chico"><br>' + e(C.sede(k.v.sede).nombre) + '</span>' : '') + '</td>' +
            '<td>' + estadoCobro(k, marca, resuelve) + '</td></tr>';
        }).join('') + '</tbody><tfoot><tr><th>Total</th><td class="der num">' + C.soles(total) + '</td><td colspan="4">' + C.cuenta(x.lista.length, 'cobro', 'cobros') + '</td></tr></tfoot></table></div>' +
        '<div class="filas">' + x.lista.map(function (k) {
          var est = estadoCobro(k, marca, resuelve);
          return '<div class="fila-movil"><b class="fila-movil__titulo"><span class="num">' + C.hora(k.c.fecha) + '</span>' + (k.c.operacion ? ', operación <span class="mono">' + e(k.c.operacion) + '</span>' : '') + '</b><b class="fila-movil__monto num">' + C.soles(k.c.monto) + '</b>' +
            '<span class="fila-movil__meta suave chico">Venta <a class="enlace chico" href="#venta-' + e(k.v.id) + '">' + e(k.v.id) + '</a>, ' + e(quien(k)) + '</span>' +
            (est ? '<span class="fila-movil__estado">' + est + '</span>' : '') + '</div>';
        }).join('') + '</div>' +
        '<div class="b5-pie">' + (hecho ? C.estadoHTML({ t: 'Comparado por ' + C.persona(hecho.quien).nombre + ', ' + C.diaHora(hecho.fecha).toLowerCase(), tono: 'ok', ic: 'circle-check' })
          : marca ? '<span>Cuando termine de revisar la lista, déjelo dicho. <span class="etiqueta">Propuesta</span></span><button class="btn btn-2" data-accion="rep-comparado" data-valor="' + e(m.id) + '">' + C.ic('check') + 'Ya comparé</button>'
          : C.estadoHTML({ t: 'Falta comparar', tono: 'neutro', ic: 'clock' })) + '</div></div>' +
      (devs.length ? '<p class="medio chico">Además devolvió ' + C.soles(-suma(devs, function (d) { return d.c.monto; })) + ' por ' + e(m.nombre) + ': ' + devs.map(function (d) {
        return 'a las ' + C.hora(d.c.fecha) + ', ' + C.soles(-d.c.monto) + ' de la venta <a class="enlace chico" href="#venta-' + e(d.v.id) + '">' + e(d.v.id) + '</a>'; }).join('; ') + '. En su aplicativo sale como un pago que usted envió.</p>' : '') +
      '</section>';
    return { html: html, falta: con.filter(function (k) { return !comparado(k.m.id, n, k.lista); }) };
  }

  function pintarDia() {
    var E = C.E, yo = E.sesion.persona, todo = C.yoPuedo('reportes'), n = dia.n;
    var veo = todo ? C.sedesQueVeo() : [];
    if (dia.sede !== 'todas' && !veo.some(function (s) { return s.id === dia.sede; })) dia.sede = 'todas';
    var sedes = veo.filter(function (s) { return dia.sede === 'todas' || s.id === dia.sede; }), ids = sedes.map(function (s) { return s.id; });
    // Lo que entra en el reporte: sus sedes, o su turno
    var vendio = function (v) { return todo ? ids.indexOf(v.sede) >= 0 : v.vendedor === yo; };
    var cobro = function (v) { return todo ? ids.indexOf(v.sede) >= 0 : (v.cobro || v.vendedor) === yo; };
    var delDia = E.ventas.filter(function (v) { return vendio(v) && !v.anulada && enDia(v.fecha, n); });
    var cobros = [], porConf = [], reversos = [];
    E.ventas.forEach(function (v) {
      if (cobro(v)) (v.cobros || []).forEach(function (c) { if (c.monto > 0 && enDia(c.fecha, n)) { cobros.push(c); if (c.porConfirmar) porConf.push(c); } });
      if (!vendio(v)) return;
      // Una nota de crédito hecha a mano (ola 2) no lleva prendas: sale con su motivo
      (v.devoluciones || []).forEach(function (d) { if (enDia(d.fecha, n)) reversos.push({ fecha: d.fecha, t: d.tipo === 'nota' ? 'Nota de crédito' : 'Devolución', v: v, monto: d.monto, txt: d.tipo === 'nota' ? (d.motivo || '') : C.cuenta(d.cant, 'prenda', 'prendas') + ': ' + (d.motivo || '').toLowerCase() }); });
      (v.cambios || []).forEach(function (d) { if (enDia(d.fecha, n)) reversos.push({ fecha: d.fecha, t: 'Cambio', v: v, monto: 0, txt: C.cuenta(d.cant, 'prenda', 'prendas') + ' por otra talla o color' }); });
      if (v.anulada && v.anuladaEl && enDia(v.anuladaEl, n)) reversos.push({ fecha: v.anuladaEl, t: 'Anulación', v: v, monto: C.totalVenta(v), txt: 'La venta completa' });
    });
    reversos.sort(function (a, b) { return a.fecha - b.fecha; });
    var vendido = suma(delDia, C.totalVenta), cobrado = suma(cobros, function (c) { return c.monto; });
    var fiado = delDia.filter(function (v) { return C.porCobrar(v) > 0; }), saldo = suma(fiado, C.porCobrar);
    // En su turno: ventas que atendió usted y cobró otra persona en la caja
    var otros = todo ? [] : delDia.filter(function (v) { return v.cobro && v.cobro !== yo; });
    var otrosTxt = !otros.length ? '' : otros.length === 1 ? '. Una venta suya la cobró ' + C.persona(otros[0].cobro).corto + ' en caja'
      : '. ' + otros.length + ' ventas suyas las cobró otra persona en caja';

    // La caja de cada sede, o la de su turno
    var filasCaja = [];
    if (todo) sedes.forEach(function (s) { C.diaDeSede(s.id, n).cajas.forEach(function (f) { filasCaja.push(f); }); });
    else D.cajas.forEach(function (c) {
      var ab = n === 0 && E.dinero.cajas[c.id] && E.dinero.cajas[c.id].quien === yo ? E.dinero.cajas[c.id] : null;
      var ci = E.dinero.cierres.filter(function (x) { return x.caja === c.id && x.quien === yo && enDia(x.fecha, n); })[0];
      if (ab && ab.abierta) filasCaja.push({ caja: c, abierta: ab });
      else if (ci) filasCaja.push({ caja: c, cierre: ci, contado: ci.contado });
    });
    var verEsperado = C.yoPuedo('ver-esperado');
    var cajaTxt = function (f) {
      if (f.abierta) return { t: 'Abierta desde las ' + C.hora(f.abierta.abierta), d: 'A nombre de ' + C.persona(f.abierta.quien).corto + '. Falta cerrarla.', tono: 'aviso', ic: 'clock' };
      if (f.cierre) {
        var dif = Math.round((f.cierre.contado - f.cierre.esperado) * 100) / 100;
        return { t: 'Cerró ' + C.persona(f.cierre.quien).corto + ' a las ' + C.hora(f.cierre.fecha), d: 'Contó ' + C.soles(f.cierre.contado) + (verEsperado ? ' y debía haber ' + C.soles(f.cierre.esperado) : '') + '.',
          tono: !verEsperado ? 'neutro' : Math.abs(dif) < 0.005 ? 'ok' : dif < 0 ? 'error' : 'aviso', ic: 'calculator',
          est: verEsperado ? (Math.abs(dif) < 0.005 ? 'Cuadró' : (dif < 0 ? 'Faltaron ' : 'Sobraron ') + C.soles(Math.abs(dif))) : '' };
      }
      return { t: 'No se abrió', d: '', tono: 'neutro', ic: 'lock' };
    };

    // Lo que quedó pendiente de ese día
    var pend = [];
    if (porConf.length) pend.push({ ic: 'clock', t: C.cuenta(porConf.length, 'cobro por confirmar', 'cobros por confirmar'), d: C.soles(suma(porConf, function (c) { return c.monto; })) + ' esperan que alguien vea que llegaron.', ruta: C.yoPuedo('autorizar') ? 'inicio' : '' });
    if (fiado.length) pend.push({ ic: 'hand-coins', t: C.cuenta(fiado.length, 'venta con saldo por cobrar', 'ventas con saldo por cobrar'), d: C.soles(saldo) + ' que todavía le deben.', ruta: todo ? 'cobros-deben' : '' });
    var casos = (E.porResolver || []).filter(function (x) {
      if (x.tipo === 'por-confirmar' || (x.tipo === 'nota' && x.subida === false) || !enDia(x.fecha, n)) return false;
      return todo ? ids.indexOf(sedeDe(x)) >= 0 : x.quien === yo;
    });
    if (casos.length) pend.push({ ic: 'inbox', t: C.cuenta(casos.length, 'caso por resolver', 'casos por resolver'), d: 'Ventas sin stock, notas o cierres que alguien tiene que mirar.', ruta: C.yoPuedo('autorizar') ? 'inicio' : '' });
    var abiertas = filasCaja.filter(function (f) { return f.abierta; });
    if (abiertas.length) pend.push({ ic: 'calculator', t: C.cuenta(abiertas.length, 'caja sin cerrar', 'cajas sin cerrar'), d: abiertas.map(function (f) { return f.caja.nombre; }).join(' y ') + '.', ruta: 'cobros-dinero' });
    // Lo que nadie comparó todavía con el aplicativo (RF-VEN-06). En su turno, el vendedor no ve esa lista
    var cmp = todo ? compararHTML(n, ids) : null;
    if (cmp && cmp.falta.length) pend.push({ ic: 'smartphone', t: 'Falta comparar ' + listaY(cmp.falta.map(function (k) { return k.m.nombre; })) + ' con su aplicativo',
      d: C.cuenta(suma(cmp.falta, function (k) { return k.lista.length; }), 'cobro', 'cobros') + ' para revisar uno por uno.', ruta: '',
      fin: '<button class="enlace chico" data-accion="rep-billetera-ir" data-valor="' + e(cmp.falta[0].m.id) + '">Comparar</button>' });

    var medios = {};
    cobros.forEach(function (c) { var x = medios[c.medio] = medios[c.medio] || { n: 0, monto: 0, conf: 0 }; x.n++; x.monto += c.monto; if (c.porConfirmar) x.conf += c.monto; });
    var lista = (C.mediosTodos ? C.mediosTodos() : D.medios).filter(function (m) { return medios[m.id]; });
    var fila = function (ic, t, d, fin, ruta) {
      return '<' + (ruta ? 'a href="#' + e(ruta) + '" class="fila-ajuste fila-enlace-bloque"' : 'div class="fila-ajuste"') + '><span class="tarea__ico">' + C.ic(ic) + '</span><span class="fila-ajuste__texto"><b>' + e(t) + '</b>' + (d ? '<span class="suave chico">' + e(d) + '</span>' : '') + '</span>' +
        (fin || ruta ? '<span class="fila-ajuste__fin">' + (fin || '') + (ruta ? C.ic('chevron-right', 'ic-16') : '') + '</span>' : '') + '</' + (ruta ? 'a' : 'div') + '>';
    };

    var html = '<div class="pagina">' +
      C.encabezado({ titulo: todo ? 'El día, caja por caja' : 'Su turno', acciones: todo ? '<button class="btn btn-2" data-accion="exportar-reporte">' + C.ic('download') + 'Exportar</button>' : '',
        bajada: todo ? '' : 'Lo que vendió y cobró usted ' + cuandoDia(n) + '. El día de toda la tienda lo ve el encargado.' }) +
      '<div class="filtros-fila" role="group" aria-label="Qué día">' +
        '<div class="segmento" role="radiogroup" aria-label="Día">' + [0, 1, 2].map(function (k) {
          return '<button role="radio" aria-checked="' + (n === k) + '" data-accion="rep-dia" data-valor="' + k + '">' + (k === 0 ? 'Hoy' : k === 1 ? 'Ayer' : 'Anteayer') + '</button>'; }).join('') + '</div>' +
        (todo && veo.length > 1 ? '<label class="oculto" for="rep-dia-sede">Sede</label><select class="control control-auto" id="rep-dia-sede" data-cambio="rep-dia-sede"><option value="todas">Todas las sedes</option>' +
          veo.map(function (s) { return '<option value="' + s.id + '"' + (dia.sede === s.id ? ' selected' : '') + '>Sede ' + e(s.nombre) + '</option>'; }).join('') + '</select>' : '') +
        '<span class="suave chico">' + e(C.fechaLarga(C.dia(-n))) + '</span>' +
      '</div>' +
      '<section class="cifras" aria-label="Resumen del día">' +
        '<div class="cifra"><span class="rotulo">Vendió</span><b>' + C.soles(vendido) + '</b><span class="suave chico">' + C.cuenta(delDia.length, 'venta', 'ventas') + '</span></div>' +
        '<div class="cifra"><span class="rotulo">Cobró</span><b>' + C.soles(cobrado) + '</b><span class="suave chico">' + C.cuenta(cobros.length, 'cobro', 'cobros') + (porConf.length ? ', ' + porConf.length + ' por confirmar' : '') + otrosTxt + '</span></div>' +
        '<div class="cifra"><span class="rotulo">Quedó por cobrar</span><b>' + C.soles(saldo) + '</b><span class="suave chico">De las ventas de ' + cuandoDia(n) + '</span></div>' +
        '<div class="cifra"><span class="rotulo">Cambios y devoluciones</span><b>' + reversos.length + '</b><span class="suave chico">' + (reversos.length ? C.soles(suma(reversos, function (r) { return r.monto; })) + ' devueltos o anulados' : 'Ninguno') + '</span></div>' +
      '</section>' +
      (todo && sedes.length > 1 ? '<section class="bloque" aria-labelledby="t-sedes-dia"><h2 id="t-sedes-dia">Cada sede</h2><div class="tabla-caja"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Sede</th><th class="der">Ventas</th><th class="der">Vendió</th><th class="der">Cobró</th><th>La caja</th></tr></thead><tbody>' +
        sedes.map(function (s) {
          var vs = delDia.filter(function (v) { return v.sede === s.id; }), cs = 0;
          E.ventas.forEach(function (v) { if (v.sede === s.id) (v.cobros || []).forEach(function (c) { if (c.monto > 0 && enDia(c.fecha, n)) cs += c.monto; }); });
          return '<tr><td><button class="enlace" data-accion="rep-dia-sede-ir" data-valor="' + s.id + '">Sede ' + e(s.nombre) + '</button></td><td class="der num">' + vs.length + '</td><td class="der num">' + C.soles(suma(vs, C.totalVenta)) + '</td><td class="der num">' + C.soles(cs) + '</td>' +
            '<td>' + C.estadoHTML(C.diaDeSede(s.id, n).estado) + '</td></tr>';
        }).join('') + '</tbody></table></div></div></section>' : '') +
      '<div class="dos-col dos-col-par">' +
        '<div class="bloque">' +
          '<section class="tarjeta bloque" aria-labelledby="t-medios"><h2 id="t-medios">Cobros por medio</h2>' + (lista.length ? '<div class="tabla-scroll"><table class="tabla"><thead><tr><th>Medio</th><th class="der">Cobros</th><th class="der">Monto</th></tr></thead><tbody>' +
            lista.map(function (m) { var x = medios[m.id]; return '<tr><td>' + (cmp && m.operacion ? '<button class="enlace" data-accion="rep-billetera-ir" data-valor="' + e(m.id) + '">' + e(m.nombre) + '</button>' : e(m.nombre)) + (x.conf ? '<span class="suave chico"><br>' + C.soles(x.conf) + ' por confirmar</span>' : '') + '</td><td class="der num">' + x.n + '</td><td class="der num">' + C.soles(x.monto) + '</td></tr>'; }).join('') +
            '</tbody><tfoot><tr><th>Total</th><td class="der num">' + cobros.length + '</td><td class="der num peso">' + C.soles(cobrado) + '</td></tr></tfoot></table></div>'
            : C.vacio({ icono: 'wallet', titulo: 'Sin cobros ' + cuandoDia(n), texto: 'Los cobros de ese día aparecen aquí, por medio.' })) + '</section>' +
          '<section class="tarjeta bloque" aria-labelledby="t-reversos"><h2 id="t-reversos">Cambios, devoluciones y anulaciones</h2>' + (reversos.length ? '<div class="lista-simple">' + reversos.map(function (r) {
            return fila(r.t === 'Cambio' ? 'refresh' : r.t === 'Anulación' ? 'ban' : 'undo', r.t + ', ' + r.v.id, C.hora(r.fecha) + '. ' + r.txt + '.', r.monto ? '<span class="num">' + C.soles(r.monto) + '</span>' : '', 'venta-' + r.v.id);
          }).join('') + '</div>' : '<p class="medio chico">Ninguno ' + cuandoDia(n) + '.</p>') + '</section>' +
        '</div>' +
        '<div class="bloque">' +
          '<section class="tarjeta bloque" aria-labelledby="t-caja-dia"><h2 id="t-caja-dia">' + (todo ? 'La caja' : 'Su caja') + '</h2>' + (filasCaja.length ? '<div class="lista-simple">' + filasCaja.map(function (f) {
            var c = cajaTxt(f);
            return fila(c.ic, f.caja.nombre, c.t + '. ' + c.d, c.est ? C.estadoHTML({ t: c.est, tono: c.tono, ic: c.tono === 'ok' ? 'circle-check' : 'alert' }) : '', todo && verEsperado ? 'dia-' + n + '-' + f.caja.sede : '');
          }).join('') + '</div>' : '<p class="medio chico">' + (todo ? 'No hay cajas en esta sede.' : 'No abrió ni cerró una caja ' + cuandoDia(n) + '.') + '</p>') + '</section>' +
          '<section class="tarjeta bloque" aria-labelledby="t-pend-dia"><h2 id="t-pend-dia">Lo que quedó pendiente</h2>' + (pend.length ? '<div class="lista-simple">' + pend.map(function (p) {
            return fila(p.ic, p.t, p.d, p.fin || '', p.ruta);
          }).join('') + '</div>' : '<p class="medio chico">' + C.ic('circle-check', 'ic-16') + ' Nada pendiente de ese día.</p>') + '</section>' +
        '</div>' +
      '</div>' + (cmp ? cmp.html : '') + '</div>';
    C.pantalla({ titulo: todo ? 'El día, caja por caja' : 'Su turno', activo: 'reportes-dia', html: html });
  }

  /* ---------- Completar el costo (RF-REP-01, RF-CAT-03 y RF-CAT-09, ola 1) ----------
     Los productos que se vendieron sin costo en el periodo y los que tienen stock sin costo.
     El costo que se escribe completa las prendas ya vendidas, con quién lo completó y cuándo. */
  function porCompletar(ventas) {
    var por = {};
    ventas.forEach(function (v) {
      var dev = devueltas(v);
      v.lineas.forEach(function (l, i) {
        if (!sinCosto(l)) return;
        var x = por[l.p] = por[l.p] || { p: C.producto(l.p), prendas: 0, vendido: 0, stock: 0 }, cant = l.cant - (dev[i] || 0);
        x.prendas += cant; x.vendido += cant * l.precio - (l.desc || 0);
      });
    });
    C.E.productos.forEach(function (p) {
      var st = p.activo !== false && !(p.costo > 0) ? C.stockTotal(p, vista.sede) : 0;
      if (st > 0) (por[p.id] = por[p.id] || { p: p, prendas: 0, vendido: 0, stock: 0 }).stock = st;
    });
    return Object.keys(por).map(function (k) { return por[k]; }).filter(function (x) { return x.p && (x.prendas > 0 || x.stock > 0); }).sort(function (a, b) { return b.vendido - a.vendido; });
  }
  function abrirCostos() {
    if (!puedeCostos()) return;
    var lista = porCompletar(ventasDe(-(vista.periodo - 1), 0));
    C.panel({
      titulo: 'Completar el costo',
      html: lista.length ? '<p class="medio">Escriba cuánto le costó cada prenda. Con eso se calcula la ganancia de lo que ya vendió.</p>' +
        '<div class="lista-simple">' + lista.map(function (x) {
          var p = x.p, que = (x.prendas ? ['Vendió ' + C.prendas(x.prendas) + ' por ' + C.soles(x.vendido) + ' sin costo'] : []).concat(x.stock ? [(x.prendas ? 'tiene ' : 'Tiene ') + C.numero(x.stock) + ' en stock'] : []).join(' y ');
          return '<div class="fila-ajuste">' + C.mini(p) + '<span class="fila-ajuste__texto"><b>' + e(p.nombre) + '</b><span class="suave chico">' + e(que) + '. La vende a ' + C.soles(p.precio) + '.</span></span>' +
            '<span class="fila-ajuste__fin"><label class="oculto" for="b5-costo-' + e(p.id) + '">Cuánto le cuesta ' + e(p.nombre) + '</label>' +
            '<input class="control control-monto b5-costo" id="b5-costo-' + e(p.id) + '" data-p="' + e(p.id) + '" inputmode="decimal" autocomplete="off" placeholder="' + e(C.soles(0)) + '" value="' + (p.costo > 0 ? e(C.soles(p.costo)) : '') + '"></span></div>';
        }).join('') + '</div><div class="campo__msg" id="b5-costos-msg" aria-live="polite"></div>' +
        '<p class="campo__nota b5-nota">Queda anotado quién completó el costo y cuándo. El costo de las próximas compras se sigue promediando solo. <span class="etiqueta">Propuesta</span></p>'
        : C.vacio({ icono: 'circle-check', titulo: 'No falta ningún costo', texto: 'Todo lo que vendió en este periodo tiene su costo.' }),
      pie: lista.length ? '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="b5-ok-costos">' + C.ic('check') + 'Guardar</button>' : '',
      alMontar: function (el) { var ok = el.querySelector('#b5-ok-costos'); if (ok) ok.addEventListener('click', function () { guardarCostos(el); }); }
    });
  }
  function guardarCostos(el) {
    var E = C.E, f = C.ahora(), yo = E.sesion.persona, hechos = [], malo = null;
    el.querySelectorAll('input[data-p]').forEach(function (inp) {
      var t = inp.value.trim(), n = C.leerMonto(t);
      inp.removeAttribute('aria-invalid');
      if (!t) return;
      if (isNaN(n) || n <= 0) { inp.setAttribute('aria-invalid', 'true'); malo = malo || inp; return; }
      hechos.push({ p: C.producto(inp.dataset.p), costo: Math.round(n * 100) / 100 });
    });
    if (malo || !hechos.length) {
      el.querySelector('#b5-costos-msg').innerHTML = '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + (malo ? 'Escriba un costo mayor que cero.' : 'Escriba el costo de al menos un producto.') + '</span></p>';
      (malo || el.querySelector('input[data-p]')).focus();
      return;
    }
    // El producto sin costo lo recibe, y cada prenda ya vendida sin costo queda con el suyo
    var vuelta = [], prendas = 0;
    hechos.forEach(function (h) {
      var p = h.p, antes = p.costo, lineas = [];
      if (!(p.costo > 0)) p.costo = h.costo;
      E.ventas.forEach(function (v) {
        var dev = devueltas(v);
        v.lineas.forEach(function (l, i) {
          if (l.p !== p.id || !sinCosto(l)) return;
          lineas.push([l, l.costo]); l.costo = h.costo; l.costoDespues = { fecha: f, quien: yo };
          if (!v.anulada) prendas += l.cant - (dev[i] || 0);
        });
      });
      vuelta.push(function () { p.costo = antes; lineas.forEach(function (x) { x[0].costo = x[1]; delete x[0].costoDespues; }); });
    });
    C.guardar(); C.cerrarTodo(); mantener();
    C.aviso('Completó el costo de ' + C.cuenta(hechos.length, 'producto', 'productos') + '.' + (prendas ? ' La ganancia ya cuenta ' + C.prendas(prendas) + ' más.' : ''), { icono: 'circle-check', boton: 'Deshacer',
      fn: function () { vuelta.forEach(function (d) { d(); }); C.guardar(); mantener(); } });
  }

  Object.assign(C.acciones, {
    'rep-costos': function () { abrirCostos(); },
    // RF-VEN-06: elegir el medio que se compara, ir a la lista, marcar el cobro que no aparece y dejar dicho que se comparó
    'rep-billetera': function (el) { comp.medio = el.dataset.valor; mantener(); },
    'rep-billetera-ir': function (el) {
      comp.medio = el.dataset.valor; C.resolver();
      var s = document.getElementById('comparar');
      if (s) s.scrollIntoView({ block: 'start' });
    },
    'rep-no-esta': function (el) {
      if (!C.yoPuedo('confirmar-cobro')) return;
      var E = C.E, v = C.venta(el.dataset.id), c = v && v.cobros[+el.dataset.i], f = C.ahora(), yo = E.sesion.persona;
      if (!c || c.porConfirmar) return;
      var caso = { id: 'pr-' + v.id + '-' + el.dataset.i, tipo: 'por-confirmar', fecha: c.fecha, venta: v.id, monto: c.monto, quien: v.cobro || v.vendedor };
      var hecho = { fecha: f, texto: 'No encontró en el aplicativo el cobro de ' + C.soles(c.monto) + ' con ' + C.medio(c.medio).nombre + (c.operacion ? ', operación ' + c.operacion : '') + '. Queda por confirmar', quien: yo };
      c.porConfirmar = true; c.noEncontrado = { fecha: f, quien: yo };
      (E.porResolver = E.porResolver || []).push(caso);
      v.historial.push(hecho);
      C.guardar(); mantener();
      C.aviso('Quedó por confirmar y pasó a «Por resolver».', { icono: 'clock', boton: 'Deshacer', fn: function () {
        delete c.porConfirmar; delete c.noEncontrado; v.historial = v.historial.filter(function (h) { return h !== hecho; });
        E.porResolver = (E.porResolver || []).filter(function (k) { return k.id !== caso.id; });
        C.guardar(); mantener();
      } });
    },
    'rep-comparado': function (el) {
      if (!C.yoPuedo('confirmar-cobro')) return;
      var E = C.E, n = dia.n, m = C.medio(el.dataset.valor), lista = cobrosBilletera(m.id, n, sedesDelDia()), antes = C.copia(E.billeterasComparadas || {});
      var reg = E.billeterasComparadas = E.billeterasComparadas || {}, marca = { quien: E.sesion.persona, fecha: C.ahora() };
      lista.forEach(function (k) { reg[claveComp(m.id, k.v.sede, n)] = marca; });
      var sin = lista.filter(function (k) { return k.c.porConfirmar; }).length;
      C.guardar(); mantener();
      C.aviso('Dejó dicho que comparó ' + m.nombre + ' de ' + cuandoDia(n) + '.' + (sin ? ' ' + (sin === 1 ? 'Sigue 1 cobro' : 'Siguen ' + sin + ' cobros') + ' por confirmar.' : ''), { icono: 'circle-check', boton: 'Deshacer',
        fn: function () { E.billeterasComparadas = antes; C.guardar(); mantener(); } });
    },
    'rep-asiento-dia': function (el) { asi.n = +el.dataset.valor; mantener(); },
    'exportar-asientos': function () { C.aviso('Descargamos los asientos del día en una hoja de cálculo. En la maqueta no se baja ningún archivo.', { icono: 'download' }); },
    'rep-dia': function (el) { dia.n = +el.dataset.valor; mantener(); },
    'rep-dia-sede': function (el) { dia.sede = el.value; mantener(); },
    'rep-dia-sede-ir': function (el) { dia.sede = el.dataset.valor; mantener(); },
    'rep-periodo': function (el) { vista.periodo = +el.dataset.valor; mantener(); },
    'rep-sede': function (el) { vista.sede = el.value; mantener(); },
    'rep-medida': function (el) { vista.medida = el.dataset.valor; mantener(); },
    'rep-ranking': function (el) { vista.ranking = el.dataset.valor; mantener(); },
    'exportar-reporte': function () { C.aviso('Descargamos el reporte en una hoja de cálculo.', { icono: 'download' }); },
    'descargar-mes': function () { C.aviso('Descargamos noviembre: ventas, compras y gastos, en una hoja de cálculo.', { icono: 'download' }); },
    'invitar-contador': function () { C.invitar({ rol: D.rolDelContador }); }
  });
  // Cambiar un filtro no salta arriba de la página
  function mantener() {
    var c = document.getElementById('contenido'), y = c ? c.scrollTop : 0, foco = document.activeElement && document.activeElement.dataset;
    C.resolver();
    var c2 = document.getElementById('contenido'); if (c2) c2.scrollTop = y;
    if (foco && foco.accion) { var b = document.querySelector('[data-accion="' + foco.accion + '"][data-valor="' + foco.valor + '"]'); if (b) b.focus({ preventScroll: true }); }
  }
})();
