/* Coddvisor ERP, maqueta: reportes ampliados y metas de venta.
   Propuesta: no está en las olas 0 a 4 ni tiene requerimiento escrito.
   Cuatro pantallas del grupo «Reportes»: inventario (cuánto vale lo que tiene,
   qué no se mueve y los movimientos de cada producto), compras (cuánto compró,
   a quién y qué costo subió), clientes (quién compra más, quién vuelve y quién
   dejó de venir) y metas de venta (por sede y por vendedor).
   No guardan cifras propias: leen las ventas, las compras, el stock y los
   ajustes que el sistema ya anota. Aquí solo se guardan las metas y a quién se
   le escribió. Cada plazo o decisión de negocio sale marcado «Propuesta» en
   pantalla y vive abajo, en MAQUETA. */

(function () {
  'use strict';
  var C = window.C, D = window.MAQUETA, e = C.e;
  var VERSION = 1;
  var PROPUESTA = ' <span class="etiqueta inf-propuesta">Propuesta</span>';

  /* ======================== Lo que puede variar ======================== */
  Object.assign(D, {
    // Reportes de inventario, compras y clientes. Propuesta: el dueño podrá cambiar todo esto desde Ajustes
    informes: {
      filas: 6,                              // cuántas filas muestra cada lista antes de «Ver todo»
      // Inventario
      diasVenta: 30,                         // los días de venta que se miran para saber qué rota
      diasParado: 20,                        // sin venderse desde hace tantos días, una talla o color «no se mueve»
      diasParadoOpciones: [10, 20, 30],      // lo que ofrece el filtro
      vendeDesde: 15,                        // un modelo «sí se vende» si vendió tantas prendas en esos días
      variantesEnFila: 3,                    // cuántas tallas y colores nombra cada fila antes de «y N más»
      movimientosPorVez: 25,                 // cuántos movimientos trae cada «Ver más»
      /* Los motivos de un movimiento de stock. Las ventas, las devoluciones y las compras se leen de su
         propio registro. Los demás movimientos el sistema los anota con un texto: los que empiezan como
         dice «empieza» son de ese motivo (la entrega de un taller cuenta como compra), y lo que no calza
         con ninguno es un ajuste: conteos, prendas dañadas, stock inicial */
      motivos: [
        { id: 'compra', t: 'Compra', ic: 'shopping-bag', empieza: ['Entrega del '] },
        { id: 'venta', t: 'Venta', ic: 'receipt', empieza: [] },
        { id: 'devolucion', t: 'Devolución', ic: 'undo', empieza: [] },
        { id: 'traslado', t: 'Traslado', ic: 'truck', empieza: ['Traslado ', 'Diferencia del traslado', 'Pasó a ', 'Llegó de '] },
        { id: 'consignacion', t: 'Consignación', ic: 'handshake', empieza: ['Dejó en consignación', 'Recibió en consignación', 'Devolvió a ', 'Recogió de '] },
        { id: 'ajuste', t: 'Ajuste', ic: 'sliders', empieza: [] }
      ],
      motivoSiNoCalza: 'ajuste',
      // Compras
      comprasPeriodos: [{ id: 'mes', t: 'Este mes', frase: 'Este mes', meses: 1 }, { id: 'tres', t: 'Últimos 3 meses', frase: 'En los últimos 3 meses', meses: 3 }],
      comprasPeriodo: 'tres',                // el periodo con el que abre la pantalla
      comprasMeses: 3,                       // los meses que dibuja el gráfico: desde que hay compras anotadas
      subidaMinima: 0.01,                    // un costo «subió» si pasó de esta parte: 1%
      deudasEnLista: 5,                      // cuántos vencimientos muestra antes de mandar a «Pagos a proveedores»
      // Clientes
      clientesPeriodos: [[7, 'Últimos 7 días'], [30, 'Últimos 30 días']],
      clientesPeriodo: 30,
      diasSinVenir: 45,                      // sin comprar desde hace tantos días, un cliente «dejó de venir»
      diasSinVenirOpciones: [30, 45, 60, 90],
      fueronEnLista: 8,                      // cuántos de los que dejaron de venir muestra antes de «Ver todos»
      noRepetirDias: 7,                      // después de escribirle, el botón no vuelve a salir hasta que pasen estos días
      permisoEscribir: 'vender',             // el mismo permiso con el que hoy se le recuerda un cobro a un cliente
      // El mensaje para quien dejó de venir. Lo que va entre llaves se llena solo
      mensajeVolver: 'Hola {cliente}, le saluda {negocio}. Hace tiempo que no nos visita y nos llegó mercadería nueva. Cuando guste, le separamos lo que le interese.',
      // RNF-PRI-05: con qué nombre queda anotado que alguien vio lo que deben los clientes desde aquí
      consultaDesde: 'Reporte de clientes',
      /* Desde cuándo es cliente cada uno de los de ejemplo, en días desde hoy. Las ventas de ejemplo
         cubren solo 30 días: sin este dato, todos parecerían nuevos. En el sistema real sale de su primera venta */
      clienteDesde: { carmen: -340, juana: -210, luis: -95, milagros: -150 },
      /* Clientes de ejemplo que compraron hace meses y no volvieron, para que «Dejaron de venir» tenga
         qué mostrar. Cada uno entra a la lista de clientes con sus ventas de entonces, ya cobradas.
         «permiso»: lo que dijo sobre recibir novedades (RF-DAT-02): [acepta, origen, día, hora, quién lo anotó].
         «compras»: [día, hora, sede, vendedor, medio, [[producto, talla y color, cantidad]]]. Cada boleta
         lleva el número que le toca por su fecha, entre las que ya hay. Con la lista vacía no se siembra nada */
      clientesDeAntes: [
        { id: 'gladys', nombre: 'Gladys Zevallos', dni: '40000005', celular: '987 000 801',
          permiso: [[true, 'En la tienda, al comprar', -131, '17:20', 'rq']],
          compras: [[-131, '17:10', 'gam', 'rq', 'efectivo', [['vestido-floral', 'M|vino', 1], ['blusa-lino', 'M|blanco', 1]]],
            [-96, '12:40', 'gam', 'dr', 'tarjeta', [['jean-slim', '28|azul', 1]]],
            [-75, '16:05', 'gam', 'dr', 'efectivo', [['polo-basico', 'M|negro', 2], ['vestido-floral', 'S|vino', 1]]]] },
        { id: 'edgar', nombre: 'Edgar Pinedo', dni: '40000006', celular: '987 000 802',
          permiso: [[true, 'Por WhatsApp', -110, '11:35', 'dr']],
          compras: [[-110, '11:20', 'gam', 'dr', 'tarjeta', [['zapatilla-urbana', '41|negro', 1]]],
            [-66, '18:30', 'gam', 'rq', 'efectivo', [['casaca-denim', 'L|azul', 1], ['polo-basico', 'L|blanco', 1]]]] },
        { id: 'flor', nombre: 'Flor Cárdenas', dni: '40000007', celular: '987 000 803',
          compras: [[-103, '15:15', 'oli', 'pv', 'efectivo', [['sandalia-cuero', '37|negro', 1]]],
            [-88, '13:50', 'oli', 'pv', 'efectivo', [['blusa-lino', 'S|blanco', 2]]]] },
        { id: 'nelly', nombre: 'Nelly Benavides', dni: '40000008', celular: '987 000 804',
          permiso: [[true, 'En la tienda, al comprar', -150, '10:25', 'pv'], [false, 'Por WhatsApp', -118, '09:40', 'rq']],
          compras: [[-150, '10:15', 'oli', 'pv', 'tarjeta', [['botin-chelsea', '37|negro', 1]]],
            [-124, '17:45', 'oli', 'pv', 'efectivo', [['polera-capucha', 'M|gris', 1], ['medias-pack', 'negro', 2]]]] }
      ],
      // Cómo se nombra cada descarga a una hoja de cálculo
      descargas: { inventario: 'el reporte de inventario', movimientos: 'los movimientos del producto', compras: 'el reporte de compras', clientes: 'el reporte de clientes', metas: 'las metas y su avance' }
    },
    // Metas de venta. Propuesta
    metas: {
      permiso: 'equipo',                     // quien lo tiene pone y cambia metas: el dueño en todo el negocio y el encargado en su sede
      justo: 0.85,                           // si al ritmo de hoy cierra el mes entre esta parte de la meta y la meta, «va justo»; con menos, «va por debajo»
      avisarDesdeDia: 4,                     // Inicio avisa de una meta que va por debajo desde este día del mes
      mesesAtras: 6,                         // cuántos meses anteriores se muestran
      estados: {
        sin: { t: 'Sin meta', tono: 'neutro', ic: 'minus' },
        llego: { t: 'Ya llegó a la meta', tono: 'ok', ic: 'circle-check' },
        llega: { t: 'A este ritmo llega', tono: 'ok', ic: 'trending-up' },
        justo: { t: 'Va justo', tono: 'aviso', ic: 'clock' },
        debajo: { t: 'Va por debajo', tono: 'error', ic: 'alert' }
      },
      /* Las metas de ejemplo. «mes»: 0 es el mes de hoy y -1, el anterior. «cuando»: el día y la hora
         en que se puso, y «quien» la puso */
      deEjemplo: [
        { mes: 0, tipo: 'sede', id: 'gam', monto: 24000, cuando: [-4, '20:15'], quien: 'rq' },
        { mes: 0, tipo: 'sede', id: 'oli', monto: 22000, cuando: [-4, '20:17'], quien: 'rq' },
        { mes: 0, tipo: 'persona', id: 'dr', monto: 18000, cuando: [-4, '20:20'], quien: 'rq' },
        { mes: 0, tipo: 'persona', id: 'lc', monto: 17000, cuando: [-4, '20:21'], quien: 'rq' },
        { mes: -1, tipo: 'sede', id: 'gam', monto: 16500, cuando: [-34, '21:05'], quien: 'rq' },
        { mes: -1, tipo: 'sede', id: 'oli', monto: 14500, cuando: [-34, '21:06'], quien: 'rq' },
        { mes: -1, tipo: 'persona', id: 'dr', monto: 13000, cuando: [-34, '21:08'], quien: 'rq' },
        { mes: -1, tipo: 'persona', id: 'lc', monto: 10500, cuando: [-34, '21:09'], quien: 'rq' }
      ],
      /* Las ventas de ejemplo empiezan el día 4 del mes pasado. Esto es lo que se vendió ese mes antes
         de ese día, para que el mes pasado salga completo. En el sistema real no hace falta */
      antesDeLaMuestra: { mes: -1, sede: { gam: 1676.3, oli: 1353.6 }, persona: { dr: 1390.2, lc: 1010.4, rq: 629.3 } },
      /* Los meses de antes de las ventas de ejemplo: por sede y por vendedor, [meta, vendido].
         Sin meta va null. Son de ejemplo y no se cambian: en el sistema real salen de las ventas */
      anteriores: [
        { mes: -2, sede: { gam: [17000, 16820], oli: [14500, 14930] }, persona: { dr: [13000, 12560], lc: [8500, 8890], pv: [7500, 6050], rq: [null, 4250] } },
        { mes: -3, sede: { gam: [17000, 17590], oli: [14000, 14210] }, persona: { dr: [12500, 12830], lc: [6000, 6420], pv: [9000, 8160], rq: [null, 4390] } },
        { mes: -4, sede: { gam: [17500, 16480], oli: [14000, 13920] }, persona: { dr: [13000, 12240], pv: [10500, 10310], rq: [null, 7850] } },
        { mes: -5, sede: { gam: [20000, 20650], oli: [15500, 16250] }, persona: { dr: [14500, 15120], pv: [12000, 12380], rq: [null, 9400] } },
        { mes: -6, sede: { gam: [17000, 17480], oli: [13500, 13720] }, persona: { dr: [12500, 12910], pv: [10000, 10240], rq: [null, 8050] } }
      ]
    }
  });

  /* ---------- Quién abre cada pantalla y quién hace cada cosa ---------- */
  Object.assign(D.permisosRutas, {
    'reportes-inventario': { pide: 'reportes', titulo: 'Reporte de inventario', activo: 'reportes-inventario', texto: 'Muestra cuánto vale la mercadería y qué no se mueve.', boton: ['inicio', 'Ir al inicio'] },
    'reportes-compras': { pide: 'reportes', titulo: 'Reporte de compras', activo: 'reportes-compras', texto: 'Muestra cuánto compra el negocio y a quién.', boton: ['inicio', 'Ir al inicio'] },
    'reportes-clientes': { pide: 'reportes', titulo: 'Reporte de clientes', activo: 'reportes-clientes', texto: 'Muestra cuánto compra cada cliente.', boton: ['inicio', 'Ir al inicio'] },
    'metas': { pide: { alguno: ['vender', 'reportes'] }, titulo: 'Metas de venta', activo: 'metas', texto: 'La ve quien vende o quien ve los reportes.', boton: ['inicio', 'Ir al inicio'] }
  });
  ['meta-poner', 'meta-guardar', 'meta-quitar'].forEach(function (a) { D.permisosAcciones[a] = D.metas.permiso; });
  ['inf-escribir', 'inf-escribir-ok'].forEach(function (a) { D.permisosAcciones[a] = D.informes.permisoEscribir; });

  /* ======================== Lo común ======================== */
  function suma(lista, fn) { return lista.reduce(function (a, x) { return a + fn(x); }, 0); }
  function r2(n) { return Math.round(n * 100) / 100; }
  function vendido(v) { return C.totalVenta(v) - C.devuelto(v); }
  function yo() { return C.E.sesion.persona; }
  function mayus(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function listaY(n) { return n.length > 1 ? n.slice(0, -1).join(', ') + ' y ' + n[n.length - 1] : (n[0] || ''); }
  // Un número redondo para el tope del eje, como en reportes.js: 1, 2 o 5 por una potencia de 10
  function tope(max, partes) {
    var paso = max / partes, p = Math.pow(10, Math.floor(Math.log10(paso || 1))), n = paso / p;
    paso = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
    return { paso: paso, max: paso * partes };
  }
  function corto(n) { return n >= 10000 ? C.numero(Math.round(n / 1000)) + ' mil' : C.numero(Math.round(n)); }
  // Una pantalla a la que quien usa la sesión puede entrar: existe, su módulo está prendido, su plan la trae y su rol también
  function abre(ruta) { return C.existeRuta(ruta) && !C.moduloApagado(ruta) && !C.rutaSinPlan(ruta) && !C.rutaSinPermiso(ruta); }

  // Los meses: «2026-12»
  var fMes = new Intl.DateTimeFormat(D.idioma, { month: 'long' });
  function mesDe(ms) { var d = new Date(ms); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2); }
  function partesMes(m) { var x = m.split('-'); return { a: +x[0], m: +x[1] - 1 }; }
  function inicioMes(m) { var x = partesMes(m); return new Date(x.a, x.m, 1).getTime(); }
  function finMes(m) { var x = partesMes(m); return new Date(x.a, x.m + 1, 1).getTime(); }
  function diasDelMes(m) { var x = partesMes(m); return new Date(x.a, x.m + 1, 0).getDate(); }
  // En una frase el mes va en minúscula: «su meta de diciembre»
  function nombreMes(m) { return fMes.format(new Date(inicioMes(m))).toLowerCase(); }
  function mesMas(m, n) { var x = partesMes(m); return mesDe(new Date(x.a, x.m + n, 1).getTime()); }
  function mesHoy() { return mesDe(C.HOY); }

  // Las sedes: cada quien ve las suyas (el dueño y el contador, todas)
  function veo() { return C.sedesQueVeo(); }
  function alcance(elegida) {
    var v = veo(), l = v.filter(function (s) { return elegida === 'todas' || s.id === elegida; });
    return (l.length ? l : v).map(function (s) { return s.id; });
  }
  function sedeValida(est) { if (est.sede !== 'todas' && !veo().some(function (s) { return s.id === est.sede; })) est.sede = 'todas'; }
  function selectSede(id, accion, valor) {
    var v = veo();
    if (v.length < 2) return '';
    return '<label class="oculto" for="' + id + '">Sede</label><select class="control control-auto" id="' + id + '" data-cambio="' + accion + '">' +
      '<option value="todas">Todas las sedes</option>' + v.map(function (s) { return '<option value="' + e(s.id) + '"' + (valor === s.id ? ' selected' : '') + '>Sede ' + e(s.nombre) + '</option>'; }).join('') + '</select>';
  }
  function enSede(est) { return est.sede === 'todas' ? '' : ' en ' + e(C.sede(est.sede).nombre); }
  function segmento(rotulo, accion, opciones, valor) {
    return '<div class="segmento" role="radiogroup" aria-label="' + e(rotulo) + '">' + opciones.map(function (o) {
      return '<button role="radio" aria-checked="' + (String(valor) === String(o[0])) + '" data-accion="' + accion + '" data-valor="' + e(o[0]) + '">' + e(o[1]) + '</button>'; }).join('') + '</div>';
  }
  function respuesta(html) { return '<span class="inf-respuesta">' + html + '</span>'; }
  function cifra(rotulo, valor, abajo) { return '<div class="cifra"><span class="rotulo">' + e(rotulo) + '</span><b>' + valor + '</b>' + (abajo || '') + '</div>'; }
  function nota(t) { return '<span class="suave chico">' + t + '</span>'; }
  function descargar(cual) { return '<button class="btn btn-2" data-accion="inf-descargar" data-valor="' + cual + '">' + C.ic('download') + 'Descargar</button>'; }
  // Las tarjetas van de a dos; la que queda sola ocupa todo el ancho
  function deADos(tarjetas) {
    var html = '';
    for (var i = 0; i < tarjetas.length; i += 2) html += i + 1 < tarjetas.length ? '<div class="dos-col dos-col-par">' + tarjetas[i] + tarjetas[i + 1] + '</div>' : tarjetas[i];
    return html;
  }
  // Barras horizontales, de mayor a menor, una sola tinta: las mismas de reportes.js
  function barras(filas, vacio) {
    if (!filas.length) return '<p class="medio chico">' + e(vacio) + '</p>';
    var max = Math.max.apply(null, filas.map(function (f) { return f.v; }));
    return '<ul class="barras">' + filas.map(function (f) {
      var nombre = f.ruta && abre(f.ruta) ? '<a href="#' + e(f.ruta) + '">' + e(f.nombre) + '</a>' : '<span class="peso">' + e(f.nombre) + '</span>';
      return '<li class="barra-fila"><span class="barra-fila__nombre">' + nombre + '<span class="suave chico">' + e(f.detalle || '') + '</span></span>' +
        '<span class="barra-fila__pista" aria-hidden="true"><i style="width:' + Math.max(1, f.v / (max || 1) * 100) + '%"></i></span>' +
        '<b class="barra-fila__valor num">' + e(f.texto) + '</b></li>';
    }).join('') + '</ul>';
  }
  // Cambiar un filtro no salta arriba de la página
  function mantener() {
    var c = document.getElementById('contenido'), y = c ? c.scrollTop : 0, foco = document.activeElement && document.activeElement.dataset;
    C.resolver();
    var c2 = document.getElementById('contenido'); if (c2) c2.scrollTop = y;
    if (foco && foco.accion) { var b = document.querySelector('[data-accion="' + foco.accion + '"][data-valor="' + foco.valor + '"]'); if (b) b.focus({ preventScroll: true }); }
  }
  // Un gráfico se vuelve a dibujar si cambia el ancho, y deja de escuchar al salir de la pantalla
  function alCambiarAncho(fn) {
    var t, f = function () { clearTimeout(t); t = setTimeout(fn, 120); };
    window.addEventListener('resize', f);
    C.alSalir = function () { window.removeEventListener('resize', f); };
  }

  /* ---------- Columnas por mes: un eje, una tinta, el mes de hoy en ámbar ----------
     datos: [{ t: 'nov', largo: 'Noviembre', v, meta, hoy, sub }]. La meta es una raya sobre su columna. */
  function columnas(caja, datos, queEs) {
    if (!caja) return;
    var W = Math.max(280, caja.clientWidth), H = W < 500 ? 200 : 240;
    var m = { t: 28, r: 4, b: 28, l: W < 500 ? 40 : 52 }, aw = W - m.l - m.r, ah = H - m.t - m.b;
    var max = Math.max.apply(null, datos.map(function (x) { return Math.max(x.v, x.meta || 0); }).concat([100]));
    var esc = tope(max, 4), y = function (v) { return m.t + ah - Math.max(0, v) / esc.max * ah; };
    var banda = aw / datos.length, ancho = Math.max(6, Math.min(48, banda * 0.56));
    var svg = '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">';
    for (var i = 0; i <= 4; i++) {
      var yy = Math.round(y(esc.paso * i)) + 0.5;
      svg += '<line x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + yy + '" y2="' + yy + '" class="g-reja"/>' +
        '<text x="' + (m.l - 8) + '" y="' + (yy + 4) + '" class="g-eje" text-anchor="end" data-monto>' + corto(esc.paso * i) + '</text>';
    }
    datos.forEach(function (x, k) {
      var cx = m.l + banda * k + banda / 2, h = Math.max(0, m.t + ah - y(x.v)), r = Math.min(4, ancho / 2, h), x0 = cx - ancho / 2, arriba = m.t + ah - h;
      if (h > 0) svg += '<path class="g-col' + (x.hoy ? ' g-hoy' : '') + '" data-k="' + k + '" d="M' + x0 + ',' + (m.t + ah) + 'V' + (arriba + r) + 'Q' + x0 + ',' + arriba + ' ' + (x0 + r) + ',' + arriba + 'H' + (x0 + ancho - r) + 'Q' + (x0 + ancho) + ',' + arriba + ' ' + (x0 + ancho) + ',' + (arriba + r) + 'V' + (m.t + ah) + 'Z"/>';
      var ym = x.meta ? Math.round(y(x.meta)) + 0.5 : null;
      if (ym != null) svg += '<line class="inf-g-meta" x1="' + (x0 - 5) + '" x2="' + (x0 + ancho + 5) + '" y1="' + ym + '" y2="' + ym + '"/>';
      if (banda >= 52) svg += '<text class="g-valor" x="' + cx + '" y="' + (Math.min(arriba, ym != null ? ym : arriba) - 6) + '" text-anchor="middle">' + corto(x.v) + '</text>';
      svg += '<text class="g-eje" x="' + cx + '" y="' + (H - 8) + '" text-anchor="middle">' + e(banda >= 92 ? x.largo : x.t) + '</text>' +
        '<rect class="g-toque" x="' + (m.l + banda * k) + '" y="' + m.t + '" width="' + banda + '" height="' + ah + '" data-k="' + k + '"/>';
    });
    caja.innerHTML = svg + '</svg><div class="g-globo" hidden></div>';
    caja.setAttribute('aria-label', queEs + ' ' + datos.map(function (x) { return x.largo + ': ' + C.soles(x.v) + (x.meta ? ', meta ' + C.soles(x.meta) : ''); }).join('. ') + '.');
    var globo = caja.querySelector('.g-globo'), quitar = function () { caja.querySelectorAll('.g-col.activa').forEach(function (c) { c.classList.remove('activa'); }); };
    caja.querySelector('svg').addEventListener('pointermove', function (ev) {
      var r = ev.target.closest('.g-toque');
      quitar();
      if (!r) { globo.hidden = true; return; }
      var x = datos[+r.dataset.k], col = caja.querySelector('.g-col[data-k="' + r.dataset.k + '"]');
      globo.innerHTML = '';
      [['b', C.soles(x.v)], ['span', x.largo + (x.sub ? ', ' + x.sub : '')], ['span', x.meta ? 'Meta: ' + C.soles(x.meta) : '']].forEach(function (p) {
        if (!p[1]) return;
        var n = document.createElement(p[0]); n.textContent = p[1]; globo.appendChild(n);
      });
      globo.hidden = false;
      var bx = +r.getAttribute('x') + banda / 2, gw = globo.offsetWidth;
      globo.style.left = Math.min(W - gw, Math.max(0, bx - gw / 2)) + 'px';
      globo.style.top = Math.max(0, y(Math.max(x.v, x.meta || 0)) - globo.offsetHeight - 12) + 'px';
      if (col) col.classList.add('activa');
    });
    caja.querySelector('svg').addEventListener('pointerleave', function () { globo.hidden = true; quitar(); });
  }

  /* ---------- Lo que se guarda aquí: las metas, sus cambios y a quién se le escribió ---------- */
  function sembrar() {
    var mes = mesHoy(), metas = {}, cambios = [];
    D.metas.deEjemplo.forEach(function (x) {
      var m = mesMas(mes, x.mes), k = metas[m] = metas[m] || { sede: {}, persona: {} };
      k[x.tipo][x.id] = x.monto;
      cambios.push({ mes: m, tipo: x.tipo, id: x.id, antes: null, despues: x.monto, fecha: C.dia(x.cuando[0], x.cuando[1]), quien: x.quien });
    });
    return { v: VERSION, metas: metas, cambios: cambios, escritos: {} };
  }
  function S() {
    var E = C.E;
    if (!E.informes || E.informes.v !== VERSION) { E.informes = sembrar(); C.guardar(); }
    return E.informes;
  }

  /* ---------- Los clientes de ejemplo que dejaron de venir ----------
     Entran a la lista de clientes y sus ventas de entonces, a las ventas, una sola vez y con los
     demás datos: «Empezar de cero» los vuelve a sembrar. Son de antes de los meses que miran las
     comisiones y los reportes de ventas, así que no cambian ninguna cifra de esas pantallas. */
  D.informes.clientesDeAntes.forEach(function (c) {
    if (!D.clientes.some(function (x) { return x.id === c.id; })) D.clientes.push({ id: c.id, nombre: c.nombre, doc: 'DNI', dni: c.dni, celular: c.celular });
  });
  /* El número de boleta de cada venta de ejemplo sigue el orden de las fechas, como en fidelidad.js:
     cae entre el número de la boleta de antes y el de la de después, y las que caen en el mismo hueco
     se reparten en él, dejando sitio a las que siembran otros módulos. null si no hay sitio. */
  function numerosEnOrden(ventas, fechas) {
    var bol = ventas.filter(function (v) { return v.comp === 'boleta'; }), huecos = {}, r = [];
    fechas.forEach(function (f, i) {
      var antes = 0, despues = Infinity;
      bol.forEach(function (v) { if (v.fecha <= f) antes = Math.max(antes, v.numero); else despues = Math.min(despues, v.numero); });
      var k = antes + '-' + despues;
      (huecos[k] = huecos[k] || { antes: antes, despues: despues, i: [] }).i.push(i);
    });
    Object.keys(huecos).forEach(function (k) {
      var h = huecos[k], n = h.i.length, ancho = (isFinite(h.despues) ? h.despues : h.antes + n + 1) - h.antes;
      h.i.forEach(function (i, j) { r[i] = ancho > n ? h.antes + Math.round((j + 1) * ancho / (n + 1)) : null; });
    });
    return r;
  }
  function sembrarDeAntes() {
    var E = C.E;
    if (!E || !E.ventas || E.informesDeAntes === VERSION) return;
    E.informesDeAntes = VERSION;
    var compras = [];
    D.informes.clientesDeAntes.forEach(function (c) {
      c.compras.forEach(function (x) { compras.push({ c: c, x: x, fecha: C.dia(x[0], x[1]) }); });
      if (c.permiso && !(E.permisosMensajes || {})[c.id]) {
        (E.permisosMensajes = E.permisosMensajes || {})[c.id] = c.permiso.map(function (k) { return { acepta: k[0], origen: k[1], fecha: C.dia(k[2], k[3]), quien: k[4] }; });
      }
    });
    if (E.ventas.some(function (v) { return v.ejemplo === 'informes'; })) { C.guardar(); return; }
    compras.sort(function (a, b) { return a.fecha - b.fecha; });
    var nums = numerosEnOrden(E.ventas, compras.map(function (k) { return k.fecha; })), nuevas = [];
    compras.forEach(function (k, i) {
      var x = k.x, lineas = x[5].map(function (l) {
        var p = C.producto(l[0]);
        if (!p) return null;
        var vs = C.variantes(p), v = vs.find(function (q) { return q.clave === l[1]; }) || vs[0];
        return { p: p.id, v: v.clave, cant: l[2], precio: p.precio, costo: p.costo };
      }).filter(Boolean);
      if (!lineas.length || nums[i] == null) return;
      var v = C.nuevaVentaBase({ comp: 'boleta', fecha: k.fecha, cliente: k.c.id, vendedor: x[3], sede: x[2], lineas: lineas });
      v.numero = nums[i]; v.id = C.numeroVenta(v); v.cobro = x[3]; v.ejemplo = 'informes';
      v.cobros.push({ medio: x[4], monto: C.totalVenta(v), fecha: k.fecha });
      nuevas.push(v);
    });
    Array.prototype.unshift.apply(E.ventas, nuevas);
    E.ventas.sort(function (a, b) { return a.fecha - b.fecha; });
    C.guardar();
  }
  var cargar0 = C.cargar;
  C.cargar = function () { var r = cargar0.apply(this, arguments); sembrarDeAntes(); return r; };
  var reiniciar0 = C.reiniciar;
  C.reiniciar = function () { var antes = reiniciar0.apply(this, arguments); sembrarDeAntes(); return antes; };

  /* ======================== Inventario ========================
     Propuesta: no está en las olas 0 a 4. «¿Cuánto vale lo que tengo y qué no se mueve?»
     El costo y lo que ganaría los ve quien tiene el permiso de ver costo y ganancia; los demás
     ven las prendas y su valor a precio de venta. Cada quien, en sus sedes. */
  var inv = { vista: 'resumen', sede: 'todas', dias: null, todo: {}, prod: null, clave: 'todas', motivo: 'todos', ver: 0 };
  function activos() { return C.E.productos.filter(function (p) { return p.activo !== false; }); }
  function stockEn(p, clave, ids) { return ids.reduce(function (a, s) { return a + C.stockVar(p, clave, s); }, 0); }
  function devueltasDe(v) { var d = {}; (v.devoluciones || []).forEach(function (x) { if (v.lineas[x.linea]) d[x.linea] = (d[x.linea] || 0) + x.cant; }); return d; }
  // De cada talla y color: cuántas vendió en los días que se miran y cuándo se vendió la última en cada sede
  function ventasPorVariante(ids) {
    var desde = C.dia(-(D.informes.diasVenta - 1), '00:00'), r = {};
    C.E.ventas.forEach(function (v) {
      if (v.anulada || ids.indexOf(v.sede) < 0) return;
      var dev = devueltasDe(v);
      v.lineas.forEach(function (l, i) {
        var n = l.cant - (dev[i] || 0);
        if (n <= 0) return;
        var x = r[l.p + '#' + l.v] = r[l.p + '#' + l.v] || { u: 0, ultima: {} };
        if (v.fecha >= desde) x.u += n;
        if (!(x.ultima[v.sede] >= v.fecha)) x.ultima[v.sede] = v.fecha;
      });
    });
    return r;
  }
  // Lo que entró a cada sede desde una fecha («producto#talla y color#sede»): compras ingresadas, traslados
  // que llegaron, entregas de un taller, el stock inicial. Eso todavía no tuvo tiempo de venderse
  function entradasDesde(desde) {
    var r = {}, sumar = function (p, k, s, n) { var c = p + '#' + k + '#' + s; r[c] = (r[c] || 0) + n; };
    C.E.compras.forEach(function (c) {
      if (c.ingreso !== 'hecho' || c.anulada) return;
      var ing = enHistorial(c, 'Ingresó'), f = c.fechaIngreso || (ing ? ing.fecha : c.fecha);
      if (f < desde) return;
      c.lineas.forEach(function (l, i) {
        var llega = c.recibido ? c.recibido[i] : l.cant;
        Object.keys(llega || {}).forEach(function (k) { if (+llega[k] > 0) sumar(l.p, k, c.sede, +llega[k]); });
      });
    });
    (C.E.ajustes || []).forEach(function (a) { if (a.cant > 0 && a.fecha >= desde) sumar(a.p, a.v, a.sede, a.cant); });
    return r;
  }
  function leerInventario(ids) {
    var I = D.informes, verGan = C.yoPuedo('ver-ganancia'), N = inv.dias || I.diasParado, vv = ventasPorVariante(ids), nuevas = entradasDesde(C.dia(-(N - 1), '00:00'));
    var otras = D.sedes.filter(function (s) { return ids.indexOf(s.id) < 0; });
    var r = { N: N, prendas: 0, costo: 0, venta: 0, sinCosto: 0, cats: {}, parado: [], paradoPrendas: 0, paradoValor: 0, rota: [], agotado: [], agotadas: 0, agotadasQueVenden: 0 };
    activos().forEach(function (p) {
      var st = 0, u = 0, par = { p: p, prendas: 0, valor: 0, vars: [], sedes: {}, seVende: [] }, ago = { p: p, vars: [], hay: [] };
      C.variantes(p).forEach(function (v) {
        var x = vv[p.id + '#' + v.clave] || { u: 0, ultima: {} }, precio = C.precioVar(p, v.clave), t = C.etiquetaVariante(p, v.clave), n = 0, quieta = 0;
        var vende = function (s) { return x.ultima[s] && C.diasHasta(x.ultima[s]) > -N; };
        /* Se mira cada sede por su lado: lo que está en una sede y no se vende ahí no se mueve, aunque
           se venda en otra. Lo que llegó en esos días todavía no tuvo tiempo de venderse */
        ids.forEach(function (s) {
          var ns = C.stockVar(p, v.clave, s), q = ns > 0 && !vende(s) ? Math.max(0, ns - (nuevas[p.id + '#' + v.clave + '#' + s] || 0)) : 0;
          n += ns;
          if (!q) return;
          quieta += q; par.sedes[s] = (par.sedes[s] || 0) + q;
          ids.forEach(function (o) { if (o !== s && vende(o) && par.seVende.indexOf(o) < 0) par.seVende.push(o); });
        });
        st += n; u += x.u;
        r.venta += n * precio; r.costo += n * (p.costo || 0);
        var c = r.cats[p.cat] = r.cats[p.cat] || { prendas: 0, costo: 0, venta: 0 };
        c.prendas += n; c.costo += n * (p.costo || 0); c.venta += n * precio;
        if (quieta) {
          par.prendas += quieta; par.valor += quieta * (verGan ? (p.costo || 0) : precio);
          par.vars.push({ t: t, n: quieta });
        }
        if (n === 0) {
          ago.vars.push(t);
          otras.forEach(function (s) { if (C.stockVar(p, v.clave, s.id) > 0 && ago.hay.indexOf(s.nombre) < 0) ago.hay.push(s.nombre); });
        }
      });
      r.prendas += st;
      if (st > 0 && !(p.costo > 0)) r.sinCosto++;
      if (par.prendas) { par.vars.sort(function (a, b) { return b.n - a.n; }); r.parado.push(par); r.paradoPrendas += par.prendas; r.paradoValor += par.valor; }
      if (u > 0) r.rota.push({ p: p, u: u, st: st, parte: u / (u + st), dias: st / (u / I.diasVenta) });
      r.agotadas += ago.vars.length;
      if (ago.vars.length && u >= I.vendeDesde) { ago.u = u; r.agotado.push(ago); r.agotadasQueVenden += ago.vars.length; }
    });
    r.parado.sort(function (a, b) { return b.valor - a.valor; });
    r.rota.sort(function (a, b) { return b.parte - a.parte; });
    r.agotado.sort(function (a, b) { return b.u - a.u; });
    return r;
  }
  // Cada talla y color ya lleva su coma («M, Negro»): entre una y otra va punto y coma
  function variantesTxt(lista, conCuenta) {
    var max = D.informes.variantesEnFila, l = lista.filter(function (x) { return conCuenta ? x.t : x; });
    var t = l.slice(0, max).map(function (x) { return conCuenta ? x.t + '\u00a0(' + C.numero(x.n) + ')' : x; });
    if (!t.length) return '';
    if (l.length > max) return t.join('; ') + ' y ' + (l.length - max) + ' más';
    return t.length > 1 ? t.slice(0, -1).join('; ') + ' y ' + t[t.length - 1] : t[0];
  }
  function nombreProd(p) { return abre('producto-' + p.id) ? '<a class="inf-nombre" href="#producto-' + e(p.id) + '">' + e(p.nombre) + '</a>' : '<b>' + e(p.nombre) + '</b>'; }
  // Una lista corta con su «Ver todo»
  function listaCorta(cual, filas, fila) {
    var max = D.informes.filas, todo = inv.todo[cual], l = todo ? filas : filas.slice(0, max);
    return '<div class="lista-simple">' + l.map(fila).join('') + '</div>' +
      (filas.length > max ? '<button class="enlace chico inf-ver" data-accion="inf-ver-todo" data-valor="' + cual + '">' + (todo ? 'Ver menos' : 'Ver los ' + filas.length) + '</button>' : '');
  }

  C.ruta('reportes-inventario', function () {
    sedeValida(inv);
    if (inv.vista === 'movimientos') { pintarMovimientos(); return; }
    var I = D.informes, verGan = C.yoPuedo('ver-ganancia'), ids = alcance(inv.sede), r = leerInventario(ids), N = r.N;
    var valor = function (x) { return verGan ? x.costo : x.venta; }, como = verGan ? 'a costo' : 'a precio de venta';
    var parado = r.paradoPrendas ? ' no se ' + (r.paradoPrendas === 1 ? 'mueve' : 'mueven') + ' hace ' + N + ' días o más.' : '';
    var dice = !r.prendas ? 'No tiene mercadería en stock' + enSede(inv) + '.' : verGan
      ? 'Tiene <b class="num">' + C.soles(r.costo) + '</b> en mercadería' + enSede(inv) + ', a costo. ' +
        (parado ? '<b class="num">' + C.soles(r.paradoValor) + '</b>' + parado : 'Todo lo que tiene tuvo ventas en los últimos ' + N + ' días.')
      : 'Tiene <b class="num">' + C.prendas(r.prendas) + '</b>' + enSede(inv) + ', que valen <b class="num">' + C.soles(r.venta) + '</b> a precio de venta. ' +
        (parado ? '<b class="num">' + C.prendas(r.paradoPrendas) + '</b>' + parado : 'Todo lo que tiene tuvo ventas en los últimos ' + N + ' días.');
    var cifras = '<section class="cifras" aria-label="Resumen de su mercadería">' +
      (verGan
        ? cifra('Vale a costo', C.soles(r.costo), r.sinCosto ? C.estadoHTML({ t: 'Incompleto: no cuenta ' + C.cuenta(r.sinCosto, 'producto', 'productos') + ' sin costo', tono: 'aviso', ic: 'alert' }) : nota(C.prendas(r.prendas) + ' en stock')) +
          cifra('Vale a precio de venta', C.soles(r.venta), nota('Si la vende toda, le quedan ' + C.soles(r.venta - r.costo)))
        : cifra('Prendas en stock', C.numero(r.prendas), nota(C.cuenta(activos().length, 'modelo', 'modelos'))) +
          cifra('Vale a precio de venta', C.soles(r.venta), nota('Si la vende toda a su precio'))) +
      cifra('No se mueve', verGan ? C.soles(r.paradoValor) : C.prendas(r.paradoPrendas), nota(verGan ? C.prendas(r.paradoPrendas) + ', a costo' : C.soles(r.paradoValor) + ' a precio de venta')) +
      cifra('Tallas y colores agotados', C.numero(r.agotadas), nota(r.agotadasQueVenden === 1 ? '1 es de un modelo que sí se vende' : r.agotadasQueVenden ? C.numero(r.agotadasQueVenden) + ' son de modelos que sí se venden' : 'Ninguna es de un modelo que sí se vende')) +
      '</section>';

    // Por categoría y por sede: lo que vale
    var cats = Object.keys(r.cats).map(function (k) { return { cat: C.categoria(k), x: r.cats[k] }; }).filter(function (c) { return c.x.prendas > 0; }).sort(function (a, b) { return valor(b.x) - valor(a.x); });
    var tCat = '<section class="tarjeta bloque"><h2>Lo que vale por categoría</h2>' + barras(cats.map(function (c) {
      return { nombre: c.cat.nombre, v: valor(c.x), texto: C.soles(valor(c.x)), detalle: C.prendas(c.x.prendas) + (verGan ? ', ' + C.soles(c.x.venta) + ' a precio de venta' : '') };
    }), 'No hay mercadería en stock.') + '<p class="suave chico">Cada barra es lo que vale ' + como + '.</p></section>';
    // Lo que vale cada sede, si se miran varias: con una sola elegida en el filtro no sale
    var sedes = veo().filter(function (s) { return ids.indexOf(s.id) >= 0; }).map(function (s) {
      var x = { prendas: 0, costo: 0, venta: 0 };
      activos().forEach(function (p) { C.variantes(p).forEach(function (v) { var n = C.stockVar(p, v.clave, s.id); x.prendas += n; x.costo += n * (p.costo || 0); x.venta += n * C.precioVar(p, v.clave); }); });
      return { s: s, x: x };
    }).sort(function (a, b) { return valor(b.x) - valor(a.x); });
    var tSede = sedes.length > 1 ? '<section class="tarjeta bloque"><h2>Lo que vale por sede</h2>' + barras(sedes.map(function (k) {
      return { nombre: k.s.nombre, v: valor(k.x), texto: C.soles(valor(k.x)), detalle: C.prendas(k.x.prendas) + (verGan ? ', ' + C.soles(k.x.venta) + ' a precio de venta' : '') };
    }), '') + '<p class="suave chico">Cada barra es lo que vale ' + como + '.</p></section>' : '';

    // Lo que más rota: qué parte de lo que tenía se vendió en los días que se miran
    var tRota = '<section class="tarjeta bloque"><h2>Lo que más rota</h2>' + barras(r.rota.slice(0, I.filas).map(function (x) {
      return { nombre: x.p.nombre, ruta: 'producto-' + x.p.id, v: x.parte, texto: C.pct(x.parte),
        detalle: 'Vendió ' + C.numero(x.u) + ' y le ' + (x.st === 1 ? 'queda 1' : 'quedan ' + C.numero(x.st)) + ': ' + (x.st ? 'alcanza para unos ' + C.cuenta(Math.max(1, Math.round(x.dias)), 'día', 'días') : 'se acabó') };
    }), 'No vendió nada en los últimos ' + I.diasVenta + ' días.') +
      '<p class="suave chico">De cada modelo, la parte de lo que tenía que vendió en ' + I.diasVenta + ' días.</p></section>';

    // Lo que no se mueve, con su dinero parado
    var tParado = '<section class="tarjeta bloque" id="inf-parado"><div class="bloque__enc"><h2>Lo que no se mueve</h2><span class="suave chico">Sin venderse hace ' + N + ' días o más</span></div>' +
      (r.parado.length ? listaCorta('parado', r.parado, function (x) {
        var cuales = variantesTxt(x.vars, true), nombre = function (s) { return C.sede(s).nombre; };
        var donde = Object.keys(x.sedes).sort(function (a, b) { return x.sedes[b] - x.sedes[a]; });
        // Con más de una sede a la vista: dónde está parado y la sede donde sí se vende, si ahí no hay nada parado
        var vende = x.seVende.filter(function (s) { return !x.sedes[s]; });
        var sedesTxt = ids.length < 2 ? '' : ' En ' + listaY(donde.map(function (s) { return nombre(s) + (donde.length > 1 ? '\u00a0(' + C.numero(x.sedes[s]) + ')' : ''); })) + '.' +
          (vende.length ? ' Se vende en ' + listaY(vende.map(nombre)) + '.' : '');
        return '<div class="fila-ajuste">' + C.mini(x.p) + '<span class="fila-ajuste__texto">' + nombreProd(x.p) +
          '<span class="suave chico">' + e(C.prendas(x.prendas) + (cuales ? ': ' + cuales : '') + '.' + sedesTxt) + '</span></span>' +
          '<span class="fila-ajuste__fin"><b class="num">' + C.soles(x.valor) + '</b></span></div>';
      }) + '<p class="suave chico">Montos ' + como + '. Cada sede se mira por separado y no entra lo que llegó en esos días. Póngalo en oferta o páselo a la sede donde sí se vende.</p>'
      : C.vacio({ icono: 'circle-check', titulo: 'Todo se mueve', texto: 'Cada talla y color con stock tuvo ventas en los últimos ' + N + ' días.' })) + '</section>';

    // Lo que se acabó de los modelos que sí se venden
    var pedir = abre('reposicion') && C.puedeComprar() ? '<a class="btn btn-2" href="#reposicion">' + C.ic('truck') + 'Ver qué pedir</a>' : '';
    var tAgotado = '<section class="tarjeta bloque" id="inf-agotado"><div class="bloque__enc"><h2>Se acabó y sí se vende</h2>' + pedir + '</div>' +
      (r.agotado.length ? listaCorta('agotado', r.agotado, function (x) {
        return '<div class="fila-ajuste">' + C.mini(x.p) + '<span class="fila-ajuste__texto">' + nombreProd(x.p) +
          '<span class="suave chico">' + e('Se acabó: ' + (variantesTxt(x.vars) || 'todo el stock') + '.' + (x.hay.length ? ' Hay en ' + listaY(x.hay) + '.' : '')) + '</span></span>' +
          '<span class="fila-ajuste__fin"><span class="suave chico">Vendió ' + C.numero(x.u) + ' en ' + I.diasVenta + ' días</span></span></div>';
      }) + '<p class="suave chico">Modelos que vendieron ' + I.vendeDesde + ' prendas o más en ' + I.diasVenta + ' días.' + PROPUESTA + '</p>'
      : C.vacio({ icono: 'circle-check', titulo: 'No le falta nada de lo que más vende', texto: 'Los modelos que vendieron ' + I.vendeDesde + ' prendas o más en ' + I.diasVenta + ' días tienen todas sus tallas y colores.' })) + '</section>';

    // Primero lo que pide hacer algo (lo parado, lo que se acabó); después de qué está hecho el valor
    var html = '<div class="pagina inf-pagina">' +
      C.encabezado({ titulo: 'Reporte de inventario', acciones: descargar('inventario'), bajada: respuesta(dice) }) +
      C.pestanas('inf-inv', [['resumen', 'Resumen'], ['movimientos', 'Movimientos']], 'resumen') +
      '<div class="filtros-fila" role="group" aria-label="Qué ver">' + selectSede('inf-inv-sede', 'inf-inv-sede', inv.sede) +
        '<span class="suave chico">No se mueve hace</span>' + segmento('Días sin venderse', 'inf-inv-dias', I.diasParadoOpciones.map(function (d) { return [d, d + ' días']; }), N) + PROPUESTA + '</div>' +
      (r.prendas ? cifras + deADos([tParado, tAgotado]) + '<div class="dos-col dos-col-par">' + tCat + '<div class="inf-pila">' + tSede + tRota + '</div></div>'
        : '<div class="tarjeta-plana">' + C.vacio({ icono: 'package', titulo: 'No hay mercadería en stock', texto: 'Cuando ingrese una compra, aquí verá cuánto vale lo que tiene.' }) + '</div>') +
      '</div>';
    C.pantalla({ titulo: 'Reporte de inventario', activo: 'reportes-inventario', html: html });
  });

  /* ---------- Movimientos de un producto (kardex) ----------
     Propuesta: no está en las olas 0 a 4. Lee lo que el sistema ya anota: ventas, anulaciones,
     devoluciones, compras ingresadas y ajustes (conteos, traslados, prendas dañadas). Aquí no se
     cambia nada. No lleva saldo: el stock de ejemplo no nace de estos movimientos. */
  function motivoDe(id) { return D.informes.motivos.find(function (m) { return m.id === id; }) || D.informes.motivos[0]; }
  function motivoDeAjuste(texto) {
    var m = D.informes.motivos.find(function (k) { return k.empieza.some(function (t) { return String(texto).indexOf(t) === 0; }); });
    return m ? m.id : D.informes.motivoSiNoCalza;
  }
  // La última vez que el historial de una venta o una compra dice algo que empieza así
  function enHistorial(x, empieza) { return (x.historial || []).filter(function (h) { return String(h.texto).indexOf(empieza) === 0; }).pop() || null; }
  // Cada movimiento: { fecha, motivo, texto, ruta, clave, sede, cant (+ entra, - sale), quien }
  function movimientosDe(p) {
    var lista = [], prov = function (c) { return C.proveedor(c.prov).nombre.split(' ').slice(0, 2).join(' '); };
    C.E.ventas.forEach(function (v) {
      v.lineas.forEach(function (l) {
        if (l.p !== p.id) return;
        lista.push({ fecha: v.fecha, motivo: 'venta', texto: 'Venta ' + v.id, ruta: 'venta-' + v.id, clave: l.v, sede: v.sede, cant: -l.cant, quien: v.vendedor });
        if (v.anulada) {
          var h = enHistorial(v, 'Anulada');
          lista.push({ fecha: h ? h.fecha : v.fecha, motivo: 'venta', texto: 'Anuló la venta ' + v.id, ruta: 'venta-' + v.id, clave: l.v, sede: v.sede, cant: l.cant, quien: h ? h.quien : null });
        }
      });
      (v.devoluciones || []).forEach(function (d) {
        var l = v.lineas[d.linea];
        if (l && l.p === p.id && d.cant) lista.push({ fecha: d.fecha, motivo: 'devolucion', texto: 'Devolución de ' + v.id, ruta: 'venta-' + v.id, clave: l.v, sede: v.sede, cant: d.cant, quien: d.quien || null });
      });
    });
    C.E.compras.forEach(function (c) {
      if (c.ingreso !== 'hecho') return;
      var ruta = (c.importada ? 'importacion-' : 'compra-') + c.id, ing = enHistorial(c, 'Ingresó'), anu = c.anulada ? enHistorial(c, 'Anulada') : null;
      c.lineas.forEach(function (l, i) {
        if (l.p !== p.id) return;
        var llega = c.recibido ? c.recibido[i] : l.cant;
        Object.keys(llega || {}).forEach(function (k) {
          if (!+llega[k]) return;
          lista.push({ fecha: c.fechaIngreso || (ing ? ing.fecha : c.fecha), motivo: 'compra', texto: 'Compra a ' + prov(c), ruta: ruta, clave: k, sede: c.sede, cant: +llega[k], quien: ing ? ing.quien : null });
          if (c.anulada) lista.push({ fecha: anu ? anu.fecha : c.fecha, motivo: 'compra', texto: 'Anuló la compra a ' + prov(c), ruta: ruta, clave: k, sede: c.sede, cant: -llega[k], quien: anu ? anu.quien : null });
        });
      });
    });
    (C.E.ajustes || []).forEach(function (a) {
      if (a.p === p.id) lista.push({ fecha: a.fecha, motivo: motivoDeAjuste(a.motivo), texto: a.motivo, clave: a.v, sede: a.sede, cant: a.cant, quien: a.quien });
    });
    return lista.sort(function (a, b) { return b.fecha - a.fecha; });
  }
  function pintarMovimientos() {
    var I = D.informes, prods = activos().slice().sort(function (a, b) { return a.nombre.localeCompare(b.nombre); });
    var p = prods.find(function (x) { return x.id === inv.prod; }) || prods[0], ids = alcance(inv.sede);
    var cab = function (dice, acciones) {
      return '<div class="pagina inf-pagina">' + C.encabezado({ titulo: 'Reporte de inventario', acciones: acciones, bajada: dice ? respuesta(dice) : '' }) +
        C.pestanas('inf-inv', [['resumen', 'Resumen'], ['movimientos', 'Movimientos']], 'movimientos');
    };
    if (!p) {
      C.pantalla({ titulo: 'Reporte de inventario: movimientos', activo: 'reportes-inventario', html: cab('', '') +
        '<div class="tarjeta-plana">' + C.vacio({ icono: 'package', titulo: 'Todavía no tiene productos', texto: 'Cuando cree uno, aquí verá todo lo que entra y sale.' }) + '</div></div>' });
      return;
    }
    var vars = C.variantes(p);
    if (inv.clave !== 'todas' && !vars.some(function (v) { return v.clave === inv.clave; })) inv.clave = 'todas';
    var todos = movimientosDe(p).filter(function (m) { return ids.indexOf(m.sede) >= 0 && (inv.clave === 'todas' || m.clave === inv.clave); });
    var lista = todos.filter(function (m) { return inv.motivo === 'todos' || m.motivo === inv.motivo; });
    var entro = suma(lista, function (m) { return m.cant > 0 ? m.cant : 0; }), salio = suma(lista, function (m) { return m.cant < 0 ? -m.cant : 0; });
    var hay = inv.clave === 'todas' ? suma(vars, function (v) { return stockEn(p, v.clave, ids); }) : stockEn(p, inv.clave, ids);
    var de = e(p.nombre) + (inv.clave === 'todas' ? '' : ', ' + e(C.etiquetaVariante(p, inv.clave))) + enSede(inv);
    // Desde el primer movimiento anotado: la lista va del más nuevo al más antiguo
    var dice = lista.length
      ? de + ', desde el ' + C.fecha(lista[lista.length - 1].fecha) + ': ' + (entro === 1 ? 'entró <b class="num">1 prenda</b>' : 'entraron <b class="num">' + C.prendas(entro) + '</b>') + ' y ' + (salio === 1 ? 'salió <b class="num">1</b>' : 'salieron <b class="num">' + C.numero(salio) + '</b>') + '. Hoy tiene <b class="num">' + C.numero(hay) + '</b>.'
      : de + ': hoy tiene <b class="num">' + C.numero(hay) + '</b>.';
    var max = I.movimientosPorVez * (inv.ver + 1), ver = lista.slice(0, max);
    var etiqueta = function (m) { var k = motivoDe(m.motivo); return '<span class="etiqueta">' + C.ic(k.ic, 'ic-16') + e(k.t) + '</span>'; };
    var que = function (m) { return m.ruta && abre(m.ruta) ? '<a class="fila-enlace" href="#' + e(m.ruta) + '">' + C.sinCorte(e(m.texto)) + '</a>' : e(m.texto); };
    // Quién lo hizo, si quedó anotado
    var por = function (m) { var x = m.quien && D.personas.find(function (k) { return k.id === m.quien; }); return x ? 'Por ' + x.corto : ''; };
    var varT = function (m) { return C.etiquetaVariante(p, m.clave) || 'Sin talla ni color'; };
    var cuenta = function (id) { return id === 'todos' ? todos.length : todos.filter(function (m) { return m.motivo === id; }).length; };
    var html = cab(dice, descargar('movimientos')) +
      '<div class="filtros-fila" role="group" aria-label="Qué ver">' +
        '<label class="oculto" for="inf-mov-prod">Producto</label><select class="control control-auto" id="inf-mov-prod" data-cambio="inf-mov-prod">' +
          prods.map(function (x) { return '<option value="' + e(x.id) + '"' + (x.id === p.id ? ' selected' : '') + '>' + e(x.nombre) + '</option>'; }).join('') + '</select>' +
        (vars.length > 1 ? '<label class="oculto" for="inf-mov-var">Talla y color</label><select class="control control-auto" id="inf-mov-var" data-cambio="inf-mov-var"><option value="todas">Todas las tallas y colores</option>' +
          vars.map(function (v) { return '<option value="' + e(v.clave) + '"' + (v.clave === inv.clave ? ' selected' : '') + '>' + e(C.etiquetaVariante(p, v.clave)) + '</option>'; }).join('') + '</select>' : '') +
        selectSede('inf-mov-sede', 'inf-inv-sede', inv.sede) + '</div>' +
      '<div class="chips chips-desliza" role="group" aria-label="Motivo">' + [{ id: 'todos', t: 'Todos' }].concat(I.motivos).map(function (k) {
        return '<button class="chip" aria-pressed="' + (inv.motivo === k.id) + '" data-accion="inf-mov-motivo" data-valor="' + e(k.id) + '">' + e(k.t) + '<span class="cuenta">' + cuenta(k.id) + '</span></button>'; }).join('') + '</div>' +
      (lista.length
        ? '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Fecha</th><th>Qué pasó</th><th>Motivo</th><th>Talla y color</th><th>Sede</th><th class="der">Entró</th><th class="der">Salió</th></tr></thead><tbody>' +
          ver.map(function (m) {
            return '<tr><td class="num nw">' + C.diaHora(m.fecha) + '</td><td>' + (por(m) ? '<span class="doble">' + que(m) + '<span>' + e(por(m)) + '</span></span>' : que(m)) + '</td><td>' + etiqueta(m) + '</td><td>' + e(varT(m)) + '</td><td>' + e(C.sede(m.sede).nombre) + '</td>' +
              '<td class="der num peso">' + (m.cant > 0 ? C.numero(m.cant) : '') + '</td><td class="der num peso">' + (m.cant < 0 ? C.numero(-m.cant) : '') + '</td></tr>';
          }).join('') + '</tbody><tfoot><tr><th colspan="5">' + C.cuenta(lista.length, 'movimiento', 'movimientos') + '</th><td class="der num">' + C.numero(entro) + '</td><td class="der num">' + C.numero(salio) + '</td></tr></tfoot></table></div>' +
          '<div class="filas">' + ver.map(function (m) {
            return '<div class="fila-movil"><b class="fila-movil__titulo">' + que(m) + '</b><b class="fila-movil__monto num">' + (m.cant > 0 ? 'Entró ' + C.numero(m.cant) : 'Salió ' + C.numero(-m.cant)) + '</b>' +
              '<span class="fila-movil__meta suave chico">' + C.diaHora(m.fecha) + ', ' + e(varT(m)) + ', ' + e(C.sede(m.sede).nombre) + (por(m) ? '. ' + e(por(m)) : '') + '</span><span class="fila-movil__estado">' + etiqueta(m) + '</span></div>';
          }).join('') + '</div>' +
          (lista.length > max ? '<div class="b5-pie"><span>Ve ' + C.numero(max) + ' de ' + C.numero(lista.length) + '</span><button class="btn btn-2" data-accion="inf-mov-mas">' + C.ic('chevron-down') + 'Ver más</button></div>' : '') + '</div>'
        : '<div class="tarjeta-plana">' + C.vacio({ icono: 'history', titulo: 'Sin movimientos', texto: todos.length ? 'No hay movimientos con ese motivo.' : 'Este producto todavía no tiene entradas ni salidas anotadas' + (inv.sede === 'todas' ? '.' : ' en esta sede.') }) + '</div>') +
      '<p class="suave chico">Sale de lo que el sistema ya anota: cada venta, compra, devolución, traslado, consignación y ajuste. Aquí no se cambia nada.</p></div>';
    C.pantalla({ titulo: 'Reporte de inventario: movimientos', activo: 'reportes-inventario', html: html });
  }

  /* ======================== Compras ========================
     Propuesta: no está en las olas 0 a 4. «¿Cuánto compré, a quién y qué me subió?»
     La ve quien ve los reportes, en sus sedes. Lo que el negocio debe lo ve quien ve los pagos
     a proveedores (D.permisosPagos, compras.js). */
  var com = { periodo: null, sede: 'todas' };
  function comprasVivas(ids) { return C.E.compras.filter(function (c) { return !c.anulada && (!c.sede || ids.indexOf(c.sede) >= 0); }); }
  function rutaCompra(c) { return (c.importada ? 'importacion-' : 'compra-') + c.id; }
  // Un costo subió si la última compra a un proveedor costó más que la anterior al mismo, o si se corrigió a mano hacia arriba
  function subidas(ids, desde) {
    var min = 1 + D.informes.subidaMinima, r = [], por = {};
    comprasVivas(ids).slice().sort(function (a, b) { return a.fecha - b.fecha; }).forEach(function (c) {
      c.lineas.forEach(function (l) { if (l.costo > 0) (por[l.p + '#' + c.prov] = por[l.p + '#' + c.prov] || []).push({ costo: l.costo, c: c }); });
    });
    Object.keys(por).forEach(function (k) {
      var l = por[k], p = C.producto(k.split('#')[0]);
      if (l.length < 2 || !p) return;
      var a = l[l.length - 2], d = l[l.length - 1];
      if (d.costo > a.costo * min) r.push({ p: p, antes: a.costo, ahora: d.costo, fecha: d.c.fecha, por: 'En la compra a ' + C.proveedor(d.c.prov).nombre, ruta: rutaCompra(d.c) });
    });
    activos().forEach(function (p) {
      (p.costos || []).forEach(function (x) {
        if (x.despues > x.antes * min) r.push({ p: p, antes: x.antes, ahora: x.despues, fecha: x.fecha, por: (x.motivo || 'Se corrigió el costo') + '. Lo anotó ' + C.persona(x.quien).corto });
      });
    });
    return r.filter(function (x) { return x.fecha >= desde; }).sort(function (a, b) { return b.fecha - a.fecha; });
  }
  function mesesDeCompras(ids) {
    var hoy = mesHoy(), vivas = comprasVivas(ids), r = [];
    for (var k = D.informes.comprasMeses - 1; k >= 0; k--) {
      var m = mesMas(hoy, -k), desde = inicioMes(m), hasta = finMes(m), l = vivas.filter(function (c) { return c.fecha >= desde && c.fecha < hasta; });
      r.push({ t: mayus(nombreMes(m).slice(0, 3)), largo: mayus(nombreMes(m)), v: r2(suma(l, C.totalCompra)), hoy: k === 0, sub: C.cuenta(l.length, 'compra', 'compras') });
    }
    return r;
  }

  C.ruta('reportes-compras', function () {
    sedeValida(com);
    var I = D.informes, per = I.comprasPeriodos.find(function (p) { return p.id === (com.periodo || I.comprasPeriodo); }) || I.comprasPeriodos[0];
    var ids = alcance(com.sede), desde = inicioMes(mesMas(mesHoy(), -(per.meses - 1)));
    var lista = comprasVivas(ids).filter(function (c) { return c.fecha >= desde; }), total = r2(suma(lista, C.totalCompra));
    var por = {};
    lista.forEach(function (c) { var x = por[c.prov] = por[c.prov] || { id: c.prov, n: 0, total: 0 }; x.n++; x.total += C.totalCompra(c); });
    var provs = Object.keys(por).map(function (k) { return por[k]; }).sort(function (a, b) { return b.total - a.total; }), primero = provs[0];
    var vePagos = C.vePagos(), deudas = vePagos ? C.deudasProveedores() : [], debe = r2(suma(deudas, function (d) { return d.monto; }));
    var vencido = r2(suma(deudas.filter(function (d) { return C.diasHasta(d.vence) < 0; }), function (d) { return d.monto; }));
    var pagos = abre('pagos-proveedores');
    var dice = lista.length
      ? e(per.frase) + ' compró <b class="num">' + C.soles(total) + '</b> a <b class="num">' + C.cuenta(provs.length, 'proveedor', 'proveedores') + '</b>' + enSede(com) + '.' +
        (provs.length > 1 ? ' El que más pesa es ' + e(C.proveedor(primero.id).nombre) + ': <b class="num">' + C.pct(primero.total / total) + '</b> de lo que compró.' : '')
      : e(per.frase) + ' no registró compras' + enSede(com) + '.';
    var filtros = '<div class="filtros-fila" role="group" aria-label="Qué ver">' +
      segmento('Periodo', 'inf-com-periodo', I.comprasPeriodos.map(function (p) { return [p.id, p.t]; }), per.id) + selectSede('inf-com-sede', 'inf-com-sede', com.sede) + '</div>';
    var cifras = '<section class="cifras" aria-label="Resumen de sus compras">' +
      cifra('Compró', C.soles(total), nota(C.cuenta(lista.length, 'compra', 'compras'))) +
      cifra('Cada compra, en promedio', C.soles(lista.length ? total / lista.length : 0), nota(C.prendas(suma(lista, C.prendasCompra)) + ' en total')) +
      cifra('Proveedores', C.numero(provs.length), nota(primero ? 'El que más pesa: ' + e(C.proveedor(primero.id).nombre.split(' ').slice(0, 2).join(' ')) : '')) +
      (vePagos ? cifra('Debe a sus proveedores', C.soles(debe), (vencido > 0 ? C.estadoHTML({ t: 'Ya venció ' + C.soles(vencido), tono: 'error', ic: 'alert' }) : nota(debe > 0 ? 'Nada vencido' : 'Está al día')) +
        (pagos ? '<a class="enlace cifra__enlace" href="#pagos-proveedores">Ver vencimientos</a>' : '')) : '') +
      '</section>';

    var tMeses = '<section class="tarjeta bloque"><h2 id="t-inf-com">Lo que compró cada mes</h2><p class="medio chico" id="inf-com-nota"></p>' +
      '<div class="grafico" id="inf-com-g" role="img" aria-labelledby="t-inf-com"></div>' +
      '<p class="suave chico">Solo los meses con compras anotadas en el sistema. ' + mayus(nombreMes(mesHoy())) + ' va hasta hoy.</p></section>';
    var tProvs = '<section class="tarjeta bloque"><h2>A quién le compra más</h2>' + barras(provs.slice(0, I.filas).map(function (x) {
      return { nombre: C.proveedor(x.id).nombre, ruta: 'proveedor-' + x.id, v: x.total, texto: C.soles(x.total), detalle: C.cuenta(x.n, 'compra', 'compras') + ', ' + C.pct(x.total / (total || 1)) + ' de lo que compró' };
    }), 'No hay compras en este periodo.') + '</section>';

    // Lo que cuesta cada prenda y lo que le deja lo ve quien ve el costo y la ganancia, como en compras.js
    var verGan = C.yoPuedo('ver-ganancia'), sub = verGan ? subidas(ids, desde) : [];
    var tSubio = !verGan ? '' : '<section class="tarjeta bloque"><div class="bloque__enc"><h2>Costos que subieron</h2><span class="suave chico">Frente a la compra anterior al mismo proveedor</span></div>' +
      (sub.length ? '<div class="lista-simple">' + sub.map(function (x) {
        var deja = x.p.precio - x.ahora, dejaba = x.p.precio - x.antes;
        return '<div class="fila-ajuste">' + C.mini(x.p) + '<span class="fila-ajuste__texto">' + nombreProd(x.p) +
          '<span class="suave chico">De ' + C.soles(x.antes) + ' a ' + C.soles(x.ahora) + ' por prenda. ' + (x.ruta && abre(x.ruta) ? '<a class="enlace chico" href="#' + e(x.ruta) + '">' + e(x.por) + '</a>' : e(x.por)) + ', el ' + C.fecha(x.fecha) + '.</span>' +
          '<span class="suave chico">La vende a ' + C.soles(x.p.precio) + ': le deja ' + C.soles(deja) + ' por prenda, antes ' + C.soles(dejaba) + '.</span></span>' +
          '<span class="fila-ajuste__fin">' + C.estadoHTML({ t: 'Subió ' + C.pct(x.ahora / x.antes - 1), tono: 'aviso', ic: 'trending-up' }) + '</span></div>';
      }).join('') + '</div>'
      : C.vacio({ icono: 'circle-check', titulo: 'Ningún costo subió', texto: e(per.frase) + ' ningún modelo le costó más que la vez anterior.' })) +
      '<p class="suave chico">Cuenta como subida desde ' + C.pct(I.subidaMinima) + '.' + PROPUESTA + '</p></section>';

    // Cada pago: a quién y de qué a la izquierda; el monto y cuándo vence, juntos a la derecha
    var tDebe = !vePagos ? '' : '<section class="tarjeta bloque"><div class="bloque__enc"><h2>Lo que debe y cuándo vence</h2>' + (pagos && deudas.length ? '<a class="btn btn-2" href="#pagos-proveedores">' + C.ic('wallet') + 'Ver todo y pagar</a>' : '') + '</div>' +
      (deudas.length ? '<div class="lista-simple">' + deudas.slice(0, I.deudasEnLista).map(function (d) {
        var v = C.diasHasta(d.vence) < 0;
        return '<div class="fila-ajuste"><span class="tarea__ico' + (v ? ' tono-error' : '') + '">' + C.ic(d.icono || 'shopping-bag') + '</span><span class="fila-ajuste__texto">' +
          (d.ruta && abre(d.ruta) ? '<a class="inf-nombre" href="#' + e(d.ruta) + '">' + e(d.nombre) + '</a>' : '<b>' + e(d.nombre) + '</b>') +
          '<span class="suave chico">' + C.sinCorte(e(d.ref || '')) + '</span></span>' +
          '<span class="fila-ajuste__fin inf-fin"><b class="num">' + C.soles(d.monto) + '</b>' + C.estadoHTML({ t: mayus(C.cuando(d.vence, 'vence', 'venció')), tono: v ? 'error' : 'neutro', ic: v ? 'alert' : 'clock' }) + '</span></div>';
      }).join('') + '</div>' + '<p class="suave chico">' + (deudas.length > I.deudasEnLista ? 'Son los ' + I.deudasEnLista + ' pagos que vencen primero, de ' + deudas.length + '. ' : '') + 'Lo que debe es de todo el negocio, no solo de este periodo.</p>'
      : C.vacio({ icono: 'circle-check', titulo: 'No le debe a nadie', texto: 'Todas sus compras están pagadas.' })) + '</section>';
    // Lo que no ve, con el permiso que hace falta: una línea por permiso
    var ocultos = {};
    if (!verGan) (ocultos['ver-ganancia'] = ocultos['ver-ganancia'] || []).push('qué costo subió');
    if (!vePagos) (ocultos[D.permisosPagos.ver] = ocultos[D.permisosPagos.ver] || []).push('cuánto debe el negocio a sus proveedores');
    var candados = Object.keys(ocultos).map(function (k) {
      return '<p class="c3-porque">' + C.ic('lock', 'ic-16') + '<span>' + e(mayus(listaY(ocultos[k]))) + ' lo ve quien tiene el permiso «' + e((C.permisoDef(k) || {}).t || k) + '».</span></p>';
    }).join('');

    var nueva = C.existeRuta('compra-nueva') && C.puedeComprar() ? '<a class="btn btn-2" href="#compra-nueva">' + C.ic('plus') + 'Registrar compra</a>' : '';
    var html = '<div class="pagina inf-pagina">' +
      C.encabezado({ titulo: 'Reporte de compras', acciones: descargar('compras'), bajada: respuesta(dice) }) + filtros +
      (lista.length ? cifras + deADos([tMeses, tProvs]) + deADos([tSubio, tDebe].filter(Boolean)) + candados
        : '<div class="tarjeta-plana">' + C.vacio({ icono: 'shopping-bag', titulo: 'No hay compras en este periodo', texto: 'Cuando registre una compra' + enSede(com) + ', aparece aquí.', boton: nueva }) + '</div>' + (vePagos && deudas.length ? tDebe : '')) +
      '</div>';
    C.pantalla({ titulo: 'Reporte de compras', activo: 'reportes-compras', html: html, alMontar: function () {
      var dibujar = function () {
        var datos = mesesDeCompras(ids), caja = document.getElementById('inf-com-g');
        if (!caja) return;
        columnas(caja, datos, 'Lo que compró cada mes.');
        var mayor = datos.reduce(function (a, x) { return x.v > a.v ? x : a; }, datos[0]), n = document.getElementById('inf-com-nota');
        if (n) n.innerHTML = 'El mes que más compró: <b class="num peso">' + e(mayor.largo.toLowerCase()) + '</b>, con <b class="num peso">' + C.soles(mayor.v) + '</b>.';
      };
      dibujar(); alCambiarAncho(dibujar);
    } });
  });

  /* ======================== Clientes ========================
     Propuesta: no está en las olas 0 a 4. «¿Quién me compra, quién vuelve y quién dejó de venir?»
     Lo que debe cada cliente lo ve quien puede ver ese dato sensible, y queda anotado que lo vio
     (RNF-PRI-05). Escribirle a quien dejó de venir es una novedad: solo a quien aceptó recibirlas
     (RF-DAT-02). El envío es simulado: se abre WhatsApp con el mensaje y queda anotado. */
  var cli = { periodo: null, sede: 'todas', dias: null, todos: false };
  function permisoMensajes(id) { var l = (C.E.permisosMensajes || {})[id] || []; return l.length ? l[l.length - 1] : null; }
  function primeraCompra(id, ventas) {
    var d = D.informes.clienteDesde[id], f = d != null ? C.dia(d) : Infinity;
    ventas.forEach(function (v) { if (v.cliente === id && v.fecha < f) f = v.fecha; });
    return f;
  }
  function escritoHace(id) { var x = S().escritos[id]; return x && -C.diasHasta(x.fecha) < D.informes.noRepetirDias ? x : null; }

  C.ruta('reportes-clientes', function () {
    sedeValida(cli);
    var I = D.informes, dias = cli.periodo || I.clientesPeriodo, N = cli.dias || I.diasSinVenir, ids = alcance(cli.sede);
    var desde = C.dia(-(dias - 1), '00:00'), veDeuda = C.veSensible('deuda'), puedeEscribir = C.cumple(I.permisoEscribir);
    var todas = C.E.ventas.filter(function (v) { return !v.anulada; }), mias = todas.filter(function (v) { return ids.indexOf(v.sede) >= 0; });
    var delPeriodo = mias.filter(function (v) { return v.fecha >= desde; });
    var por = {};
    mias.forEach(function (v) {
      if (v.cliente === 'publico') return;
      var x = por[v.cliente] = por[v.cliente] || { id: v.cliente, n: 0, total: 0, ultima: 0, nP: 0, totalP: 0 };
      x.n++; x.total += vendido(v); if (v.fecha > x.ultima) x.ultima = v.fecha;
      if (v.fecha >= desde) { x.nP++; x.totalP += vendido(v); }
    });
    var conNombre = Object.keys(por).map(function (k) { return por[k]; });
    var compraron = conNombre.filter(function (x) { return x.nP > 0; }).sort(function (a, b) { return b.totalP - a.totalP; });
    compraron.forEach(function (x) { x.nuevo = primeraCompra(x.id, todas) >= desde; });
    var nuevos = compraron.filter(function (x) { return x.nuevo; }), vuelven = compraron.filter(function (x) { return !x.nuevo; });
    var alPublico = delPeriodo.filter(function (v) { return v.cliente === 'publico'; });
    var tPublico = r2(suma(alPublico, vendido)), tNuevos = r2(suma(nuevos, function (x) { return x.totalP; })), tVuelven = r2(suma(vuelven, function (x) { return x.totalP; }));
    var total = tPublico + tNuevos + tVuelven, nNombre = suma(compraron, function (x) { return x.nP; });
    var seFueron = conNombre.filter(function (x) { return C.diasHasta(x.ultima) <= -N; }).sort(function (a, b) { return b.total - a.total; });
    var debe = {};
    if (veDeuda) {
      conNombre.forEach(function (x) { var d = C.cuentaCliente(x.id).debe; if (d > 0.005) debe[x.id] = d; });
      // RNF-PRI-05: queda anotado que abrió lo que deben los clientes, en una lista con todos
      if (Object.keys(debe).length) C.anotarConsulta('deuda', null, I.consultaDesde);
    }
    var periodoTxt = 'En los últimos ' + dias + ' días';
    var seFueronTxt = seFueron.length ? '<b class="num">' + (seFueron.length === 1 ? '1 dejó' : seFueron.length + ' dejaron') + '</b> de venir hace ' + N + ' días o más.' : '';
    var dice = compraron.length
      ? periodoTxt + ' le ' + (compraron.length === 1 ? 'compró <b class="num">1 cliente</b> con nombre' : 'compraron <b class="num">' + compraron.length + ' clientes</b> con nombre') + enSede(cli) + ': ' +
        (vuelven.length === 1 ? '1 ya era cliente' : vuelven.length + ' ya eran clientes') + ' y ' + (nuevos.length === 1 ? '1 es nuevo' : nuevos.length + ' son nuevos') + '. ' +
        (seFueronTxt || 'Ninguno dejó de venir hace ' + N + ' días o más.')
      : periodoTxt + ' no le compró ningún cliente con nombre' + enSede(cli) + '. ' + seFueronTxt;

    var filtros = '<div class="filtros-fila" role="group" aria-label="Qué ver">' + segmento('Periodo', 'inf-cli-periodo', I.clientesPeriodos, dias) + selectSede('inf-cli-sede', 'inf-cli-sede', cli.sede) + '</div>';
    var cifras = '<section class="cifras" aria-label="Resumen de sus clientes">' +
      cifra('Clientes con nombre que compraron', C.numero(compraron.length), nota(C.cuenta(nNombre, 'compra', 'compras') + ', por ' + C.soles(tNuevos + tVuelven))) +
      cifra('Ya eran clientes', C.numero(vuelven.length), nota('Le compraron ' + C.soles(tVuelven))) +
      cifra('Nuevos', C.numero(nuevos.length), nota(nuevos.length ? 'Le compraron ' + C.soles(tNuevos) : 'Ninguno en este periodo')) +
      cifra('Cada compra, en promedio', C.soles(nNombre ? (tNuevos + tVuelven) / nNombre : 0), nota('Público general: ' + C.soles(alPublico.length ? tPublico / alPublico.length : 0))) +
      '</section>';

    var permisoDeuda = (C.permisoDef((D.datosSensibles.find(function (t) { return t.id === 'deuda'; }) || {}).permiso) || {}).t || '';
    var hayDeuda = Object.keys(debe).length > 0;
    var tMas = '<section class="tarjeta bloque"><h2>Quiénes le compran más</h2>' + barras(compraron.slice(0, I.filas).map(function (x) {
      return { nombre: C.cliente(x.id).nombre, ruta: 'cliente-' + x.id, v: x.totalP, texto: C.soles(x.totalP),
        detalle: C.cuenta(x.nP, 'compra', 'compras') + (x.nuevo ? ', cliente nuevo' : '') + (debe[x.id] ? ', le debe ' + C.soles(debe[x.id]) : '') };
    }), 'Ningún cliente con nombre compró en este periodo.') +
      (!veDeuda ? '<p class="c3-porque">' + C.ic('lock', 'ic-16') + '<span>Cuánto le debe cada cliente lo ve quien tiene el permiso «' + e(permisoDeuda) + '».</span></p>'
        : hayDeuda && C.quienVioHTML ? '<p class="suave chico">Queda anotado quién abre lo que deben sus clientes. ' + C.quienVioHTML('deuda', null) + '</p>' : '') +
      '</section>';

    // De cada S/ 100: cuánto fue a clientes que vuelven, a nuevos y a público general
    var partes = [['inf-parte-vuelven', 'Clientes que ya lo eran', tVuelven], ['inf-parte-nuevos', 'Clientes nuevos', tNuevos], ['inf-parte-publico', 'Público general, sin nombre', tPublico]];
    var tPartes = '<section class="tarjeta bloque"><h2>A quién le vendió</h2>' +
      (total > 0 ? '<div class="inf-partes" role="img" aria-label="' + e(partes.map(function (p) { return p[1] + ': ' + C.pct(p[2] / total); }).join('. ')) + '">' +
        partes.map(function (p) { return p[2] > 0 ? '<span class="' + p[0] + '" style="width:' + (p[2] / total * 100).toFixed(2) + '%"></span>' : ''; }).join('') + '</div>' +
        '<ul class="inf-leyenda">' + partes.map(function (p) {
          return '<li><i class="' + p[0] + '" aria-hidden="true"></i><span>' + e(p[1]) + '</span><b class="num">' + C.soles(p[2]) + '</b><span class="suave num">' + C.pct(p[2] / total) + '</span></li>'; }).join('') + '</ul>' +
        '<p class="suave chico">De una venta a «Público general» no se sabe si esa persona volvió. Pida el nombre o el celular al cobrar y lo sabrá.</p>'
      : '<p class="medio chico">No vendió nada en este periodo.</p>') + '</section>';

    // Los que dejaron de venir: los que más le compraron, primero
    var novedades = function (x) {
      var p = permisoMensajes(x.id), ya = escritoHace(x.id);
      if (ya) return C.estadoHTML({ t: 'Le escribió ' + C.diaHora(ya.fecha).toLowerCase(), tono: 'ok', ic: 'circle-check' });
      if (!p) return C.estadoHTML({ t: 'No ha aceptado recibir novedades', tono: 'neutro', ic: 'lock' });
      if (!p.acepta) return C.estadoHTML({ t: 'Retiró su permiso para novedades', tono: 'neutro', ic: 'ban' });
      if (!C.cliente(x.id).celular) return C.estadoHTML({ t: 'Acepta novedades, pero no tiene celular', tono: 'neutro', ic: 'smartphone' });
      return puedeEscribir ? '<button class="btn btn-2" data-accion="inf-escribir" data-id="' + e(x.id) + '">' + C.ic('whatsapp') + 'Escribirle</button>' : C.estadoHTML({ t: 'Acepta novedades por WhatsApp', tono: 'ok', ic: 'check' });
    };
    var maxF = cli.todos ? seFueron.length : I.fueronEnLista, verF = seFueron.slice(0, maxF);
    var nombre = function (x) { var c = C.cliente(x.id); return abre('cliente-' + x.id) ? '<a class="fila-enlace" href="#cliente-' + e(x.id) + '">' + e(c.nombre) + '</a>' : '<b>' + e(c.nombre) + '</b>'; };
    var compro = function (x) { return C.cuenta(x.n, 'compra', 'compras') + (debe[x.id] ? ', le debe ' + C.soles(debe[x.id]) : ''); };
    var hace = function (x) { return 'hace ' + C.cuenta(-C.diasHasta(x.ultima), 'día', 'días'); };
    var tFueron = '<section class="bloque" id="inf-fueron" aria-labelledby="t-inf-fueron"><div class="bloque__enc"><h2 id="t-inf-fueron">Dejaron de venir</h2>' +
      '<div class="filtros-fila"><span class="suave chico">Sin comprar hace</span>' + segmento('Días sin comprar', 'inf-cli-dias', I.diasSinVenirOpciones.map(function (d) { return [d, d + ' días']; }), N) + PROPUESTA + '</div></div>' +
      (seFueron.length ? '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Cliente</th><th>Su última compra</th><th class="der">Le compró en total</th><th>Novedades por WhatsApp</th></tr></thead><tbody>' +
        verF.map(function (x) {
          return '<tr><td><span class="doble">' + nombre(x) + '<span>' + e(C.cliente(x.id).celular || 'Sin celular') + '</span></span></td>' +
            '<td><span class="doble"><b class="num">' + mayus(hace(x)) + '</b><span>' + C.fecha(x.ultima) + '</span></span></td>' +
            '<td class="der"><span class="doble"><b class="num">' + C.soles(x.total) + '</b><span>' + e(compro(x)) + '</span></span></td><td class="celda-estado">' + novedades(x) + '</td></tr>';
        }).join('') + '</tbody></table></div><div class="filas">' + verF.map(function (x) {
          return '<div class="fila-movil"><b class="fila-movil__titulo">' + nombre(x) + '</b><b class="fila-movil__monto num">' + C.soles(x.total) + '</b>' +
            // «3 compras» no se parte entre dos líneas
            '<span class="fila-movil__meta suave chico">Su última compra: ' + hace(x) + ', el ' + C.fecha(x.ultima) + '. ' + e(compro(x)).replace(/^(\S+) /, '$1&nbsp;') + '.</span>' +
            '<span class="fila-movil__estado">' + novedades(x) + '</span></div>';
        }).join('') + '</div>' +
        (seFueron.length > I.fueronEnLista ? '<div class="b5-pie"><span>Ve ' + C.numero(verF.length) + ' de ' + C.numero(seFueron.length) + '</span><button class="btn btn-2" data-accion="inf-cli-todos">' +
          C.ic(cli.todos ? 'chevron-up' : 'chevron-down') + (cli.todos ? 'Ver menos' : 'Ver los ' + C.numero(seFueron.length)) + '</button></div>' : '') + '</div>' +
        '<p class="suave chico">Solo se le escribe a quien aceptó recibir novedades: ese permiso se anota en la ficha de cada cliente. Después de escribirle, el botón vuelve a salir a los ' + I.noRepetirDias + ' días.' + PROPUESTA + '</p>'
      : '<div class="tarjeta-plana">' + C.vacio({ icono: 'circle-check', titulo: 'Nadie dejó de venir', texto: 'Todos sus clientes con nombre compraron en los últimos ' + N + ' días.' }) + '</div>') + '</section>';

    var html = '<div class="pagina inf-pagina">' +
      C.encabezado({ titulo: 'Reporte de clientes', acciones: descargar('clientes'), bajada: respuesta(dice) }) + filtros +
      (delPeriodo.length || seFueron.length ? cifras + deADos([tMas, tPartes]) + tFueron
        : '<div class="tarjeta-plana">' + C.vacio({ icono: 'users', titulo: 'No hay ventas en este periodo', texto: 'Cuando venda' + enSede(cli) + ', aquí verá quién le compra.' }) + '</div>') +
      '</div>';
    C.pantalla({ titulo: 'Reporte de clientes', activo: 'reportes-clientes', html: html });
  });

  function escribir(id) {
    var c = C.cliente(id), p = permisoMensajes(id);
    if (!p || !p.acepta) { C.aviso('Este cliente no ha aceptado recibir novedades. Anótelo en su ficha cuando le diga que sí.', { icono: 'lock' }); return; }
    if (!c.celular) { C.aviso('Este cliente no tiene celular. Anótelo en su ficha y podrá escribirle.', { icono: 'smartphone' }); return; }
    var texto = C.llenarPlantilla(D.informes.mensajeVolver, { cliente: c.nombre.split(' ')[0], negocio: C.negocio().nombre });
    C.panel({
      titulo: 'Escribirle a ' + c.nombre,
      html: '<div class="campo"><label for="inf-msg">Mensaje</label><textarea class="control" id="inf-msg" rows="6">' + e(texto) + '</textarea>' +
        '<span class="campo__nota">Puede cambiarlo antes de enviar.' + PROPUESTA + '</span></div>' +
        '<p class="medio chico">Se abre WhatsApp en su celular con el mensaje listo para ' + e(c.celular || 'su cliente') + '. Usted lo envía.</p>' +
        '<p class="campo__nota">Aceptó recibir novedades el ' + C.fecha(p.fecha) + '. Lo anotó ' + e(C.persona(p.quien).corto) + '.</p>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" data-accion="inf-escribir-ok" data-id="' + e(id) + '">' + C.ic('whatsapp') + 'Abrir WhatsApp</button>'
    });
  }

  /* ======================== Metas de venta ========================
     Propuesta: no está en las olas 0 a 4. «¿Voy a llegar a la meta de este mes?»
     Quien ve los reportes ve sus sedes y a quienes venden en ellas; quien solo vende ve su meta.
     La meta la pone y la cambia quien tiene el permiso de D.metas.permiso: en todo el negocio si su
     rol es de todo el negocio y, si no, en su sede y nunca la suya. Lo vendido sale de las ventas. */
  var met = { quien: null };
  function veTodo() { return C.yoPuedo('reportes'); }
  function trabajaEn(pid, ids) { var m = C.miembro(pid); return !!m && (m.sedes === 'todas' || (m.sedes || []).some(function (s) { return ids.indexOf(s) >= 0; })); }
  // Alguien de todo el negocio: su rol es de todo el negocio o trabaja en todas las sedes
  function deTodo(pid) { var m = C.miembro(pid); return !!m && (m.sedes === 'todas' || C.rol(m.rol).ambito === 'negocio'); }
  function sedesMeta() { return veTodo() ? veo() : []; }
  // Quien es de todo el negocio ve a todos los que venden; quien lleva una sede, a los de su sede y a sí mismo
  function personasMeta() {
    if (!veTodo()) return C.vendedores().filter(function (p) { return p.id === yo(); });
    var ids = veo().map(function (s) { return s.id; }), todo = deTodo(yo());
    return C.vendedores().filter(function (p) { return p.id === yo() || (trabajaEn(p.id, ids) && (todo || !deTodo(p.id))); });
  }
  // La de una sede, quien la lleva; la de una persona, quien lleva una sede donde ella vende. Nunca la suya
  // ni la de alguien de todo el negocio, salvo que quien la pone sea de todo el negocio
  function puedoPoner(tipo, id) {
    var m = C.miembro(yo());
    if (!m || !C.yoPuedo(D.metas.permiso)) return false;
    if (C.rol(m.rol).ambito === 'negocio') return true;
    var ids = veo().map(function (s) { return s.id; });
    return tipo === 'sede' ? ids.indexOf(id) >= 0 : id !== yo() && trabajaEn(id, ids) && !deTodo(id);
  }
  function nombreDe(tipo, id) { return tipo === 'sede' ? C.sede(id).nombre : C.persona(id).nombre; }
  function anterior(mes) { return D.metas.anteriores.find(function (a) { return mesMas(mesHoy(), a.mes) === mes; }) || null; }
  function metaDe(mes, tipo, id) {
    var a = anterior(mes);
    if (a) return ((a[tipo] || {})[id] || [])[0] || null;
    var k = S().metas[mes], v = k && k[tipo] ? k[tipo][id] : null;
    return v > 0 ? v : null;
  }
  function vendidoDe(mes, tipo, id) {
    var a = anterior(mes);
    if (a) return ((a[tipo] || {})[id] || [])[1] || 0;
    var desde = inicioMes(mes), hasta = finMes(mes), antes = D.metas.antesDeLaMuestra;
    var t = suma(C.E.ventas.filter(function (v) { return !v.anulada && v.fecha >= desde && v.fecha < hasta && (tipo === 'sede' ? v.sede === id : v.vendedor === id); }), vendido);
    if (antes && mesMas(mesHoy(), antes.mes) === mes) t += (antes[tipo] || {})[id] || 0;
    return r2(t);
  }
  // Cómo va una meta a hoy: cuánto falta, cuánto por día en los días que quedan y en cuánto cerraría el mes a este ritmo
  function ritmo(meta, lleva) {
    var dia = new Date(C.HOY).getDate(), dias = diasDelMes(mesHoy()), quedan = dias - dia, falta = meta ? Math.max(0, r2(meta - lleva)) : 0;
    var r = { meta: meta, lleva: lleva, dia: dia, dias: dias, quedan: quedan, falta: falta, cierra: r2(lleva / dia * dias),
      porDia: quedan > 0 ? r2(falta / quedan) : falta, deberia: meta ? r2(meta * dia / dias) : 0, parte: meta ? lleva / meta : 0 };
    r.estado = !meta ? 'sin' : lleva >= meta ? 'llego' : r.cierra >= meta ? 'llega' : r.cierra >= meta * D.metas.justo ? 'justo' : 'debajo';
    return r;
  }
  function ritmoDe(tipo, id) { var mes = mesHoy(); return ritmo(metaDe(mes, tipo, id), vendidoDe(mes, tipo, id)); }
  /* El negocio: la suma de sus sedes. Si alguna no tiene meta, cuenta solo lo que vendieron las que sí
     tienen, para que la meta y lo vendido hablen de lo mismo */
  function delNegocio(mes, ss) {
    var con = ss.filter(function (s) { return metaDe(mes, 'sede', s.id); }), cuentan = con.length ? con : ss;
    return { meta: suma(con, function (s) { return metaDe(mes, 'sede', s.id); }) || null, lleva: r2(suma(cuentan, function (s) { return vendidoDe(mes, 'sede', s.id); })),
      sinMeta: con.length ? ss.filter(function (s) { return con.indexOf(s) < 0; }) : [] };
  }
  function avance(r) {
    return '<div class="inf-avance' + (r.estado === 'llego' ? ' inf-llego' : '') + '" role="img" aria-label="Lleva ' + C.pct(r.parte) + ' de la meta. A hoy debería llevar ' + C.pct(r.deberia / r.meta) + '.">' +
      '<span style="width:' + Math.min(100, r.parte * 100).toFixed(1) + '%"></span><i style="left:' + Math.min(100, r.deberia / r.meta * 100).toFixed(1) + '%"></i></div>';
  }
  function cuantoPorDia(r) { return r.estado === 'llego' ? 'Ya llegó' : r.quedan > 0 ? C.soles(r.porDia) + ' por día en ' + (r.quedan === 1 ? 'el día que queda' : 'los ' + r.quedan + ' días que quedan') : C.soles(r.falta) + ' hoy, el último día'; }
  function ultimoCambio(tipo, id) {
    var mes = mesHoy();
    return S().cambios.filter(function (c) { return c.mes === mes && c.tipo === tipo && c.id === id; }).sort(function (a, b) { return b.fecha - a.fecha; })[0] || null;
  }
  function botonMeta(tipo, id, hay) {
    return puedoPoner(tipo, id) ? '<button class="btn btn-2" data-accion="meta-poner" data-tipo="' + tipo + '" data-id="' + e(id) + '">' + C.ic(hay ? 'pencil' : 'plus') + (hay ? 'Cambiar meta' : 'Poner meta') + '</button>' : '';
  }
  function puso(tipo, id) {
    var c = ultimoCambio(tipo, id);
    return c ? '<p class="suave chico">' + (c.antes ? 'La cambió ' : 'La puso ') + e(C.persona(c.quien).corto) + ', ' + C.diaHora(c.fecha).toLowerCase() + '. ' +
      '<button class="enlace chico" data-accion="meta-cambios" data-tipo="' + tipo + '" data-id="' + e(id) + '">Ver cambios</button></p>' : '';
  }
  /* La tarjeta de una meta: de una sede, del negocio o la propia. El botón va al pie: así la cifra y
     la barra de las tarjetas de una fila quedan a la misma altura */
  function tarjetaMeta(o) {
    var r = o.r || ritmoDe(o.tipo, o.id), est = D.metas.estados[r.estado], tono = r.estado === 'debajo' ? ' tono-error' : r.estado === 'justo' ? ' tono-aviso' : r.estado === 'sin' ? '' : ' tono-ok';
    var boton = o.tipo ? botonMeta(o.tipo, o.id, !!r.meta) : '';
    return '<section class="tarjeta bloque"><div class="bloque__enc"><div class="rol-cab"><span class="tarea__ico' + tono + '">' + C.ic(o.icono) + '</span><div><span class="rotulo">' + e(o.rotulo) + '</span><h2>' + e(o.nombre) + '</h2></div></div></div>' +
      (r.meta
        ? '<p class="inf-cifra"><b class="num">' + C.soles(r.lleva) + '</b><span class="medio">de ' + C.soles(r.meta) + ', el ' + C.pct(r.parte) + '</span></p>' + avance(r) +
          '<p>' + C.estadoHTML(est) + '</p>' +
          '<ul class="hechos"><li><span class="suave">Le falta</span><span class="num">' + (r.falta ? C.soles(r.falta) : 'Nada') + '</span></li>' +
            '<li><span class="suave">Para llegar</span><span>' + cuantoPorDia(r) + '</span></li>' +
            '<li><span class="suave">A este ritmo</span><span>Cierra el mes en ' + C.soles(r.cierra) + '</span></li></ul>' +
          (o.nota ? '<p class="suave chico">' + e(o.nota) + '</p>' : '') + (o.tipo ? puso(o.tipo, o.id) : '')
        : '<p class="medio">Este mes lleva <b class="num peso">' + C.soles(r.lleva) + '</b>. ' + (o.sinMeta || 'Todavía no tiene meta.') + '</p>') +
      (boton ? '<div class="inf-meta__pie">' + boton + '</div>' : '') +
      '</section>';
  }
  // De quién se ven los meses anteriores: «negocio», «sede:gam» o «persona:lc»
  function quienes() {
    var l = [], ss = sedesMeta(), ids = veo().map(function (s) { return s.id; }), ya = {};
    if (ss.length > 1) l.push(['negocio', 'Todo el negocio']);
    ss.forEach(function (s) { l.push(['sede:' + s.id, 'Sede ' + s.nombre]); });
    personasMeta().forEach(function (p) { ya[p.id] = true; l.push(['persona:' + p.id, p.nombre]); });
    // Quien vendió en esos meses y ya no está en el equipo sigue en la historia
    if (veTodo()) D.metas.anteriores.forEach(function (a) {
      Object.keys(a.persona || {}).forEach(function (id) {
        if (ya[id] || !trabajaEn(id, ids) || (!deTodo(yo()) && deTodo(id))) return;
        ya[id] = true; l.push(['persona:' + id, C.persona(id).nombre + ', ya no vende aquí']);
      });
    });
    return l;
  }
  function mesesDe(quien) {
    var hoy = mesHoy(), x = quien.split(':'), r = [], ss = sedesMeta();
    for (var k = D.metas.mesesAtras; k >= 0; k--) {
      var m = mesMas(hoy, -k), meta, v;
      if (x[0] === 'negocio') { var n = delNegocio(m, ss); meta = n.meta; v = n.lleva; }
      else { meta = metaDe(m, x[0], x[1]); v = vendidoDe(m, x[0], x[1]); }
      r.push({ mes: m, t: mayus(nombreMes(m).slice(0, 3)), largo: mayus(nombreMes(m)), v: v, meta: meta, hoy: k === 0, sub: k === 0 ? 'va hasta hoy' : meta ? (v >= meta ? 'llegó a la meta' : 'no llegó') : 'sin meta' });
    }
    return r;
  }

  C.ruta('metas', function () {
    var mes = mesHoy(), nom = nombreMes(mes), todo = veTodo(), ss = sedesMeta(), ps = personasMeta(), dia = new Date(C.HOY).getDate(), dias = diasDelMes(mes);
    var lista = quienes();
    if (!lista.some(function (q) { return q[0] === met.quien; })) met.quien = lista.length ? lista[0][0] : 'persona:' + yo();
    // El negocio: la suma de sus sedes. Con una sola sede a la vista, esa sede
    var neg = delNegocio(mes, ss), rn = ritmo(neg.meta, neg.lleva);
    var fuera = todo && neg.sinMeta.length ? 'Sin contar ' + listaY(neg.sinMeta.map(function (s) { return s.nombre; })) + (neg.sinMeta.length === 1 ? ', que no tiene meta.' : ', que no tienen meta.') : '';
    var mio = ritmoDe('persona', yo()), r0 = todo ? rn : mio, quien = !todo ? '' : ss.length > 1 ? 'el negocio ' : e(ss[0] ? ss[0].nombre : 'su sede') + ' ';
    var dice = mayus(nom) + ', día ' + dia + ' de ' + dias + ': ' + quien + 'lleva <b class="num">' + C.soles(r0.lleva) + '</b>' + (r0.meta
      ? ' de su meta de <b class="num">' + C.soles(r0.meta) + '</b>' + (fuera ? ', ' + e(fuera.charAt(0).toLowerCase() + fuera.slice(1, -1)) : '') + '. ' +
        (r0.estado === 'llego' ? 'Ya llegó.' : r0.estado === 'llega' ? 'A este ritmo llega: cerraría el mes en <b class="num">' + C.soles(r0.cierra) + '</b>.'
          : 'A este ritmo cierra el mes en <b class="num">' + C.soles(r0.cierra) + '</b>: para llegar le falta vender <b class="num">' + C.soles(r0.porDia) + '</b> por día.')
      : '. ' + (todo ? 'Todavía no hay meta para este mes.' : 'Todavía no tiene meta este mes.'));

    var raya = '<p class="suave chico"><span class="inf-clave__marca" aria-hidden="true"></span>La raya marca por dónde debería ir hoy, el día ' + dia + ' de ' + dias + '. Cuentan todos los días del mes.' + PROPUESTA + '</p>';
    var arriba = '';
    if (todo) {
      var tarjetas = (ss.length > 1 ? [tarjetaMeta({ r: rn, icono: 'trending-up', rotulo: 'Todo el negocio', nombre: mayus(nom), nota: fuera, sinMeta: 'Cuando sus sedes tengan meta, aquí verá la suma.' })] : [])
        .concat(ss.map(function (s) { return tarjetaMeta({ tipo: 'sede', id: s.id, icono: 'store', rotulo: 'Sede', nombre: s.nombre }); }));
      arriba = '<div class="inf-metas">' + tarjetas.join('') + '</div>' + raya +
        '<section class="bloque" aria-labelledby="t-inf-vend"><h2 id="t-inf-vend">Por vendedor</h2>' +
        (ps.length ? '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Vendedor</th><th class="der">Lleva</th><th>Avance</th><th class="der">Para llegar, por día</th><th>A este ritmo</th><th><span class="oculto">Cambiar</span></th></tr></thead><tbody>' +
          ps.map(function (p) {
            var r = ritmoDe('persona', p.id), est = D.metas.estados[r.estado];
            return '<tr><td><span class="prod"><span class="avatar">' + e(p.iniciales) + '</span><span class="prod__texto"><b>' + e(p.nombre) + '</b><span>' + e(C.nombreRol(C.miembro(p.id).rol, p.id)) + '</span></span></span></td>' +
              '<td class="der"><span class="doble"><b class="num">' + C.soles(r.lleva) + '</b><span>' + (r.meta ? 'de ' + C.soles(r.meta) : 'Sin meta') + '</span></span></td>' +
              '<td class="inf-celda-avance">' + (r.meta ? '<div class="inf-avance-fila">' + avance(r) + '<span class="suave chico num">' + C.pct(r.parte) + '</span></div>' : '') + '</td>' +
              '<td class="der num">' + (!r.meta ? '' : r.estado === 'llego' ? 'Ya llegó' : C.soles(r.porDia)) + '</td>' +
              '<td class="celda-estado">' + (r.meta ? '<span class="doble">' + C.estadoHTML(est) + '<span>Cierra el mes en ' + C.soles(r.cierra) + '</span></span>' : C.estadoHTML(est)) + '</td>' +
              '<td class="der">' + botonMeta('persona', p.id, !!r.meta) + '</td></tr>';
          }).join('') + '</tbody></table></div><div class="filas">' + ps.map(function (p) {
            var r = ritmoDe('persona', p.id), est = D.metas.estados[r.estado];
            return '<div class="fila-movil"><b class="fila-movil__titulo">' + e(p.nombre) + '</b><b class="fila-movil__monto num">' + C.soles(r.lleva) + '</b>' +
              (r.meta ? '<span class="fila-movil__meta suave chico">de ' + C.soles(r.meta) + ', el ' + C.pct(r.parte) + '. ' + (r.estado === 'llego' ? '' : 'Para llegar: ' + cuantoPorDia(r) + '.') + '</span><span class="fila-movil__meta inf-celda-avance">' + avance(r) + '</span>' : '') +
              '<span class="fila-movil__estado b5-estado">' + C.estadoHTML(est) + botonMeta('persona', p.id, !!r.meta) + '</span></div>';
          }).join('') + '</div></div>'
          : '<div class="tarjeta-plana">' + C.vacio({ icono: 'users', titulo: 'Nadie vende en sus sedes', texto: 'Cuando alguien de su equipo venda, aquí verá su meta.' }) + '</div>') + '</section>';
    } else {
      arriba = '<div class="inf-metas">' + tarjetaMeta({ r: mio, icono: 'user', rotulo: 'Su meta de ' + nom, nombre: C.persona(yo()).nombre, sinMeta: 'Todavía no le pusieron meta. Se la pone su encargado o el dueño.' }) + '</div>' + (mio.meta ? raya : '');
    }

    var datos = mesesDe(met.quien), conMeta = datos.filter(function (x) { return !x.hoy && x.meta; }), llego = conMeta.filter(function (x) { return x.v >= x.meta; }).length;
    var antes = '<section class="bloque" aria-labelledby="t-inf-antes"><div class="bloque__enc"><h2 id="t-inf-antes">Meses anteriores</h2>' +
      (lista.length > 1 ? '<span><label class="oculto" for="inf-met-quien">De quién</label><select class="control control-auto" id="inf-met-quien" data-cambio="inf-met-quien">' +
        lista.map(function (q) { return '<option value="' + e(q[0]) + '"' + (q[0] === met.quien ? ' selected' : '') + '>' + e(q[1]) + '</option>'; }).join('') + '</select></span>' : '') + '</div>' +
      '<div class="dos-col dos-col-par"><section class="tarjeta bloque"><p class="medio chico">' +
        (conMeta.length ? 'Llegó a la meta en <b class="num peso">' + llego + ' de ' + C.cuenta(conMeta.length, 'mes', 'meses') + '</b>.' : 'En estos meses no tuvo meta.') + '</p>' +
        '<div class="grafico" id="inf-met-g" role="img"></div><p class="suave chico"><span class="inf-clave__raya" aria-hidden="true"></span>La raya sobre cada columna es la meta de ese mes. ' + mayus(nom) + ' va hasta hoy.</p></section>' +
      '<div class="tabla-caja"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Mes</th><th class="der">Meta</th><th class="der">Vendió</th><th>¿Llegó?</th></tr></thead><tbody>' +
        datos.slice().reverse().map(function (x) {
          var est = x.hoy ? { t: 'Va hasta hoy', tono: 'neutro', ic: 'clock' } : !x.meta ? D.metas.estados.sin : x.v >= x.meta ? { t: 'Llegó, ' + C.pct(x.v / x.meta), tono: 'ok', ic: 'circle-check' } : { t: 'No llegó, ' + C.pct(x.v / x.meta), tono: 'neutro', ic: 'minus' };
          return '<tr><td>' + e(x.largo) + '</td><td class="der num">' + (x.meta ? C.soles(x.meta) : C.falta) + '</td><td class="der num peso">' + C.soles(x.v) + '</td><td>' + C.estadoHTML(est) + '</td></tr>';
        }).join('') + '</tbody></table></div></div></div></section>';

    var html = '<div class="pagina inf-pagina">' + C.encabezado({ titulo: 'Metas de venta', acciones: descargar('metas'), bajada: respuesta(dice) }) + arriba + antes + '</div>';
    C.pantalla({ titulo: 'Metas de venta', activo: 'metas', html: html, alMontar: function () {
      var dibujar = function () { columnas(document.getElementById('inf-met-g'), datos, 'Lo que vendió cada mes y su meta.'); };
      dibujar(); alCambiarAncho(dibujar);
    } });
  });

  /* ---------- Poner, cambiar y quitar una meta ---------- */
  function ayudaMeta(el, tipo, id) {
    var n = C.leerMonto(el.querySelector('#meta-monto').value), a = el.querySelector('#meta-ayuda');
    if (!a) return;
    if (isNaN(n) || n <= 0) { a.textContent = ''; return; }
    var r = ritmo(r2(n), vendidoDe(mesHoy(), tipo, id));
    a.textContent = r.estado === 'llego' ? 'Con esa meta ya llegó: este mes lleva ' + C.soles(r.lleva) + '.' : 'Para llegar tendría que vender ' + cuantoPorDia(r) + '. A este ritmo cierra el mes en ' + C.soles(r.cierra) + '.';
  }
  function abrirMeta(tipo, id) {
    if (!puedoPoner(tipo, id)) { C.aviso(tipo === 'persona' && id === yo() ? 'Su propia meta se la pone el dueño del negocio.' : 'Esa meta la pone quien lleva esa sede o el dueño del negocio.', { icono: 'lock' }); return; }
    var mes = mesHoy(), nom = nombreMes(mes), ant = mesMas(mes, -1), actual = metaDe(mes, tipo, id), vAnt = vendidoDe(ant, tipo, id), mAnt = metaDe(ant, tipo, id);
    C.panel({
      titulo: (actual ? 'Cambiar la meta de ' : 'Poner meta a ') + nombreDe(tipo, id),
      html: '<p class="medio">En ' + e(nombreMes(ant)) + ' vendió <b class="num peso">' + C.soles(vAnt) + '</b>' + (mAnt ? ' y su meta fue ' + C.soles(mAnt) : '') + '. Este mes lleva <b class="num peso">' + C.soles(vendidoDe(mes, tipo, id)) + '</b>.</p>' +
        '<div class="campo"><label for="meta-monto">Cuánto quiere que venda en ' + e(nom) + '</label>' +
        '<input class="control control-monto" id="meta-monto" inputmode="decimal" autocomplete="off" data-foco data-entrada="meta-calcular" data-tipo="' + tipo + '" data-id="' + e(id) + '" placeholder="' + e(C.soles(0)) + '" value="' + (actual ? e(C.soles(actual)) : '') + '">' +
        '<span class="campo__nota" id="meta-ayuda" aria-live="polite"></span></div><div class="campo__msg" id="meta-msg" aria-live="polite"></div>' +
        '<p class="campo__nota">Vale para todo ' + e(nom) + ' y se puede cambiar cuando quiera. Queda anotado quién la puso y cuándo.' + PROPUESTA + '</p>' +
        (actual ? '<p><button class="enlace chico" data-accion="meta-quitar" data-tipo="' + tipo + '" data-id="' + e(id) + '">Quitar la meta de ' + e(nom) + '</button></p>' : ''),
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" data-accion="meta-guardar" data-tipo="' + tipo + '" data-id="' + e(id) + '">' + C.ic('check') + 'Guardar</button>',
      alMontar: function (el) { ayudaMeta(el, tipo, id); }
    });
  }
  // «monto» en null quita la meta. El cambio queda anotado y se puede deshacer
  function fijarMeta(tipo, id, monto) {
    var s = S(), mes = mesHoy(), k = s.metas[mes] = s.metas[mes] || { sede: {}, persona: {} }, antes = k[tipo][id] || null;
    if (antes === monto) { C.cerrarTodo(); return; }
    var cambio = { mes: mes, tipo: tipo, id: id, antes: antes, despues: monto, fecha: C.ahora(), quien: yo() };
    if (monto) k[tipo][id] = monto; else delete k[tipo][id];
    s.cambios.push(cambio);
    C.guardar(); C.cerrarTodo(); mantener();
    var de = nombreDe(tipo, id), nom = nombreMes(mes);
    C.aviso(monto ? 'La meta de ' + de + ' para ' + nom + ' quedó en ' + C.soles(monto) + '.' : 'Quitó la meta de ' + de + ' para ' + nom + '.', { icono: 'circle-check', boton: 'Deshacer', fn: function () {
      if (antes) k[tipo][id] = antes; else delete k[tipo][id];
      s.cambios.splice(s.cambios.indexOf(cambio), 1);
      C.guardar(); mantener();
    } });
  }
  function verCambios(tipo, id) {
    var l = S().cambios.filter(function (c) { return c.tipo === tipo && c.id === id; }).sort(function (a, b) { return b.fecha - a.fecha; });
    C.panel({
      titulo: 'Cambios de la meta de ' + nombreDe(tipo, id),
      html: (l.length ? '<ul class="hechos">' + l.map(function (c) {
        var m = e(nombreMes(c.mes)), q = e(C.persona(c.quien).corto);
        return '<li><span class="suave num">' + C.diaHora(c.fecha) + '</span><span>' + (!c.despues ? q + ' quitó la meta de ' + m + ', que era de ' + C.soles(c.antes)
          : c.antes ? q + ' cambió la meta de ' + m + ' de ' + C.soles(c.antes) + ' a ' + C.soles(c.despues) : q + ' puso la meta de ' + m + ' en ' + C.soles(c.despues)) + '.</span></li>';
      }).join('') + '</ul>' : C.vacio({ icono: 'history', titulo: 'Sin cambios', texto: 'Todavía nadie le puso una meta.' })) +
        '<p class="campo__nota">Cada cambio queda anotado con quién lo hizo y cuándo. Ninguno se borra.</p>'
    });
  }

  /* ---------- Lo que no puede esperar, para Inicio ----------
     Ya filtrado por plan y por permiso: quien ve los reportes recibe el aviso de sus sedes; cada
     quien, el de su propia meta. Y quien puede poner metas, la sede que todavía no tiene una. */
  C.avisosMetas = function () {
    if (!C.E || !C.E.sesion || !C.E.sesion.persona) return [];
    if (!C.tieneFuncion('metas') || !C.cumple(D.permisosRutas.metas.pide) || (C.moduloApagado && C.moduloApagado('metas'))) return [];
    var nom = nombreMes(mesHoy()), av = [], avisa = new Date(C.HOY).getDate() >= D.metas.avisarDesdeDia;
    sedesMeta().forEach(function (s) {
      var r = ritmoDe('sede', s.id);
      if (avisa && r.estado === 'debajo') av.push({ id: 'meta-sede-' + s.id, tono: 'aviso', icono: 'trending-up', titulo: s.nombre + ' va por debajo de su meta de ' + nom,
        texto: 'A este ritmo cierra el mes en ' + C.soles(r.cierra) + ', el ' + C.pct(r.cierra / r.meta) + ' de su meta. Para llegar le falta vender ' + C.soles(r.porDia) + ' por día.', ruta: 'metas', boton: 'Ver metas' });
      if (!r.meta && puedoPoner('sede', s.id)) av.push({ id: 'meta-falta-' + s.id, tono: '', icono: 'trending-up', titulo: s.nombre + ' no tiene meta de ' + nom,
        texto: 'Póngale una y verá cada día cuánto falta para llegar.', ruta: 'metas', boton: 'Poner meta' });
    });
    // La propia, a quien vende: quien ya no vende no recibe el aviso de una meta de antes
    var mia = ritmoDe('persona', yo()), vendo = C.vendedores().some(function (p) { return p.id === yo(); });
    if (avisa && vendo && mia.estado === 'debajo') av.push({ id: 'meta-mia', tono: 'aviso', icono: 'trending-up', titulo: 'Va por debajo de su meta de ' + nom,
      texto: 'Lleva ' + C.soles(mia.lleva) + ' de ' + C.soles(mia.meta) + '. Para llegar le falta vender ' + C.soles(mia.porDia) + ' por día.', ruta: 'metas', boton: 'Ver su meta' });
    return av;
  };

  /* ======================== Lo que hace cada botón ======================== */
  Object.assign(C.acciones, {
    'inf-descargar': function (el) { C.aviso('Descargamos ' + (D.informes.descargas[el.dataset.valor] || 'el reporte') + ' en una hoja de cálculo. En la maqueta no se baja ningún archivo.', { icono: 'download' }); },
    // Inventario
    'pestana-inf-inv': function (v) { inv.vista = v; inv.ver = 0; C.resolver(); },
    'inf-inv-sede': function (el) { inv.sede = el.value; inv.ver = 0; mantener(); },
    'inf-inv-dias': function (el) { inv.dias = +el.dataset.valor; mantener(); },
    'inf-ver-todo': function (el) { inv.todo[el.dataset.valor] = !inv.todo[el.dataset.valor]; mantener(); },
    'inf-mov-prod': function (el) { inv.prod = el.value; inv.clave = 'todas'; inv.ver = 0; mantener(); },
    'inf-mov-var': function (el) { inv.clave = el.value; inv.ver = 0; mantener(); },
    'inf-mov-motivo': function (el) { inv.motivo = el.dataset.valor; inv.ver = 0; mantener(); },
    'inf-mov-mas': function () { inv.ver++; mantener(); },
    // Compras
    'inf-com-periodo': function (el) { com.periodo = el.dataset.valor; mantener(); },
    'inf-com-sede': function (el) { com.sede = el.value; mantener(); },
    // Clientes
    'inf-cli-periodo': function (el) { cli.periodo = +el.dataset.valor; mantener(); },
    'inf-cli-sede': function (el) { cli.sede = el.value; mantener(); },
    'inf-cli-dias': function (el) { cli.dias = +el.dataset.valor; mantener(); },
    'inf-cli-todos': function () { cli.todos = !cli.todos; mantener(); },
    'inf-escribir': function (el) { escribir(el.dataset.id); },
    'inf-escribir-ok': function (el) {
      var s = S(), id = el.dataset.id, antes = s.escritos[id];
      s.escritos[id] = { fecha: C.ahora(), quien: yo() };
      C.guardar(); C.cerrarTodo(); mantener();
      C.aviso('Abrimos WhatsApp con el mensaje para ' + C.cliente(id).nombre.split(' ')[0] + '. Quedó anotado que le escribió hoy a las ' + C.hora(C.ahora()) + '.', { icono: 'whatsapp', boton: 'Deshacer', fn: function () {
        if (antes) s.escritos[id] = antes; else delete s.escritos[id];
        C.guardar(); mantener();
      } });
    },
    // Metas
    'inf-met-quien': function (el) { met.quien = el.value; mantener(); },
    'meta-poner': function (el) { abrirMeta(el.dataset.tipo, el.dataset.id); },
    'meta-calcular': function (el) { var p = el.closest('.panel'); if (p) ayudaMeta(p, el.dataset.tipo, el.dataset.id); },
    'meta-guardar': function (el) {
      var tipo = el.dataset.tipo, id = el.dataset.id, inp = document.getElementById('meta-monto'), n = C.leerMonto(inp.value);
      if (!puedoPoner(tipo, id)) return;
      if (isNaN(n) || n <= 0) {
        inp.setAttribute('aria-invalid', 'true');
        document.getElementById('meta-msg').innerHTML = '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>Escriba una meta mayor que cero.</span></p>';
        inp.focus();
        return;
      }
      fijarMeta(tipo, id, r2(n));
    },
    'meta-quitar': function (el) { if (puedoPoner(el.dataset.tipo, el.dataset.id)) fijarMeta(el.dataset.tipo, el.dataset.id, null); },
    'meta-cambios': function (el) { verCambios(el.dataset.tipo, el.dataset.id); }
  });
})();
