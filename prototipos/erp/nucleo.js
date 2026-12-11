/* Coddvisor ERP, maqueta: el núcleo.
   El estado y sus reglas, los formatos, el armazón (menú, barra, buscador),
   las capas (menús, paneles, avisos) y la ruta. Cada pantalla vive en su archivo
   y se registra aquí con C.ruta(). Todo queda en el navegador de quien la abre. */

(function () {
  'use strict';
  var D = window.MAQUETA;
  var I = window.ICONOS;
  var C = (window.C = {});
  var CLAVE = 'coddvisor-erp-maqueta-v' + D.version;
  C.MARCA = window.RUTA_MARCA || '../../marca/';

  /* Propuesta (ola 1 que propuso el análisis de la referencia): su pantalla a su gusto.
     tamanosLetra: los tamaños de letra que elige cada persona y cuánto agranda cada uno toda la
     pantalla (letra, botones, íconos y espacios). Una computadora de 1024 sigue viéndose como computadora.
     letraAnchoMinimo: el ancho más angosto para el que están dibujadas las pantallas. Si un tamaño dejaría
     menos que eso, agranda solo hasta ahí: en un celular de 390, el más grande queda en 1.22 */
  Object.assign(D, {
    letraAnchoMinimo: D.letraAnchoMinimo || 320,
    tamanosLetra: D.tamanosLetra || [
      { id: 'normal', t: 'Normal', escala: 1 },
      { id: 'grande', t: 'Grande', escala: 1.1 },
      { id: 'mas-grande', t: 'Más grande', escala: 1.2 },
      { id: 'la-mas-grande', t: 'La más grande', escala: 1.3 }
    ]
  });

  /* ---------- Ayudas de texto ---------- */
  var ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  var e = (C.e = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ESC[c]; }); });
  C.ic = function (n, cls) {
    var M = window.MARCAS || {};
    if (M[n]) return '<svg class="ic ic-marca ic-' + n + ' ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + M[n] + '</svg>';
    return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (I[n] || I['info']) + '</svg>';
  };
  C.norm = function (s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); };
  C.coincide = function (texto, q) {
    var t = C.norm(texto);
    return C.norm(q).split(/\s+/).filter(Boolean).every(function (p) { return t.indexOf(p) >= 0; });
  };
  /* Un nombre dentro de una frase: «Separaciones y vales» se lee «… le suma: separaciones y vales».
     Baja la primera letra solo si la primera palabra tiene una sola mayúscula: «WhatsApp» y «SUNAT»
     quedan como están. Un nombre que empieza con un nombre propio de una sola mayúscula (una marca, un
     lugar) lo dice su dato con «nombrePropio: true», y tampoco se baja: aquí no se escribe ningún
     nombre. «x»: el texto, o el dato que lleva su nombre en «t» (una función del plan, por ejemplo) */
  C.enFrase = function (x) {
    var dato = !!x && typeof x === 'object', t = String((dato ? x.t : x) || '');
    if (dato && x.nombrePropio) return t;
    return /^[A-ZÁÉÍÓÚÑ][^A-ZÁÉÍÓÚÑ\s]*(\s|$)/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t;
  };

  /* ---------- Formatos: los escribe el formateador del idioma y el país (EX-19) ---------- */
  var fSoles = new Intl.NumberFormat(D.idioma, { style: 'currency', currency: D.moneda });
  var fNum = new Intl.NumberFormat(D.idioma);
  var fPct = new Intl.NumberFormat(D.idioma, { style: 'percent', maximumFractionDigits: 0 });
  var fFecha = new Intl.DateTimeFormat(D.idioma, { day: '2-digit', month: '2-digit', year: '2-digit' });
  var fHora = new Intl.DateTimeFormat(D.idioma, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  var fLarga = new Intl.DateTimeFormat(D.idioma, { weekday: 'long', day: 'numeric', month: 'long' });
  var fDiaMes = new Intl.DateTimeFormat(D.idioma, { day: 'numeric', month: 'long' });
  C.soles = function (n) { return fSoles.format(Math.round((n || 0) * 100) / 100); };
  C.numero = function (n) { return fNum.format(n || 0); };
  // «1 prenda», «3 prendas»: el número con su palabra en singular o plural
  C.prendas = function (n) { return n === 1 ? '1 prenda' : C.numero(n) + ' prendas'; };
  // Un número de comprobante (F002-004512) no se parte en dos renglones
  C.sinCorte = function (html) { return String(html).replace(/\b([A-Z]{1,2}\d{2,3}-\d{3,8})\b/g, '<span class="nw">$1</span>'); };
  C.cuenta = function (n, uno, varios) { return n === 1 ? '1 ' + uno : C.numero(n) + ' ' + varios; };
  C.pct = function (n) { return fPct.format(n || 0); };
  C.fecha = function (ms) { return ms == null ? '—' : fFecha.format(new Date(ms)); };
  C.hora = function (ms) { return fHora.format(new Date(ms)); };
  C.fechaLarga = function (ms) { var t = fLarga.format(new Date(ms)); return t.charAt(0).toUpperCase() + t.slice(1); };
  C.diaMes = function (ms) { return fDiaMes.format(new Date(ms)); };
  C.falta = '<span class="falta" aria-label="Sin dato">—</span>';

  // Un importe se acepta como «12,50», «12.5», «S/ 12.50» o «1,234.50» (EX-13).
  C.leerMonto = function (txt) {
    var s = String(txt == null ? '' : txt).replace(/[^0-9.,-]/g, '');
    if (!s) return NaN;
    var coma = s.lastIndexOf(','), punto = s.lastIndexOf('.');
    if (coma >= 0 && punto >= 0) {
      s = coma > punto ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    } else if (coma >= 0) {
      var dec = s.length - coma - 1;
      s = dec > 0 && dec <= 2 && s.indexOf(',') === coma ? s.replace(',', '.') : s.replace(/,/g, '');
    }
    return parseFloat(s);
  };

  /* ---------- El día de la maqueta ---------- */
  var DIA = 86400000;
  var HOY = new Date(D.hoy[0], D.hoy[1], D.hoy[2]).getTime();
  C.HOY = HOY;
  C.dia = function (n, hhmm) {
    var d = new Date(HOY + n * DIA);
    var p = (hhmm || '12:00').split(':');
    d.setHours(+p[0], +p[1], 0, 0);
    return d.getTime();
  };
  C.ahora = function () {
    var r = new Date(), d = new Date(HOY);
    d.setHours(r.getHours(), r.getMinutes(), 0, 0);
    return d.getTime();
  };
  C.diasHasta = function (ms) {
    var d = new Date(ms); d.setHours(0, 0, 0, 0);
    return Math.round((d.getTime() - HOY) / DIA);
  };
  // En una lista se lee más rápido «Hoy, 14:32» o «Ayer, 19:58» que la fecha
  C.diaCorto = function (ms) { var n = C.diasHasta(ms); return n === 0 ? 'Hoy' : n === -1 ? 'Ayer' : C.fecha(ms); };
  C.diaHora = function (ms) { return C.diaCorto(ms) + ', ' + C.hora(ms); };
  // «vence hoy», «vence en 3 días», «venció ayer», «vence el 19/12/26»
  C.cuando = function (ms, futuro, pasado) {
    var n = C.diasHasta(ms);
    if (n === 0) return futuro + ' hoy';
    if (n === 1) return futuro + ' mañana';
    if (n > 1 && n < 7) return futuro + ' en ' + n + ' días';
    if (n >= 7) return futuro + ' el ' + C.fecha(ms);
    if (n === -1) return pasado + ' ayer';
    return pasado + ' hace ' + -n + ' días';
  };

  /* ---------- Azar fijo para los datos de ejemplo ---------- */
  function azar(semilla) {
    var s = semilla % 2147483647;
    if (s <= 0) s += 2147483646;
    return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  }

  /* ---------- El estado ---------- */
  var E;
  C.copia = function (o) { return JSON.parse(JSON.stringify(o)); };

  function sembrar() {
    var r = azar(20261204);
    var est = {
      version: D.version,
      sesion: { negocio: 'killa', persona: 'rq', sede: 'gam', correo: '' },
      pref: { tema: 'claro', ver: 'compu', navProductos: true },
      negocios: C.copia(D.negocios),
      atributos: D.atributos.map(function (a) {
        return {
          id: a.id, nombre: a.nombre, separa: a.separa, tipo: a.tipo,
          valores: a.valores.map(function (v) {
            return Array.isArray(v) ? { id: v[0], nombre: v[1], hex: v[2], activo: true } : { id: v, nombre: v, activo: true };
          })
        };
      }),
      productos: [], ventas: [], compras: [], ajustes: [], siguiente: 1,
      filtros: { ventas: { guardado: 'semana', q: '', estado: 'todos', medio: 'todos', vendedor: 'todos', pagina: 1 },
                 compras: { guardado: 'todas', q: '' },
                 productos: { guardado: 'todos', q: '', cat: 'todas', orden: 'nombre' } },
      borradores: {},
      clientesNuevos: [], proveedoresNuevos: [], rolesPropios: [],
      plantillas: C.copia(D.plantillas),
      pocoStock: D.pocoStock,
      negocioDatos: { nombre: 'Moda Killa', ruc: '10000000001', regimen: 'Régimen MYPE Tributario', rubro: 'Ropa y calzado', distrito: 'La Victoria', telefono: '987 000 999', plan: D.planDelNegocio, vista: D.vistaDelNegocio },
      cuenta: { como: 'google', revision: C.dia(-176, '10:00'), respaldo: false },
      // Las reglas de la tienda, con el valor de fábrica y desde cuándo rige cada una (RF-REG-01)
      reglas: (function () {
        var x = {};
        D.reglas.forEach(function (g) { g.items.forEach(function (it) { x[it.id] = { valor: it.fabrica, desde: C.dia(-400, '09:00'), quien: 'fabrica' }; }); });
        return x;
      })(),
      // La caja: quién vende ahora y cómo vende el negocio (la maqueta deja cambiarlo en «…»)
      pdv: { espera: [], red: true, porSubir: 0, vende: 'lc', modo: 'electronica', piso: false },
      // Lo que quedó pendiente, en un solo lugar (RF-VEN-11)
      porResolver: [], resueltos: [],
      // Cuando se abrieron más cajas a la vez de las que incluye el plan (RF-PLA-02)
      cupoAvisos: [{ fecha: C.dia(-1, '15:40'), abiertas: 3, cupo: 2, caja: 'caja-gam-2', quien: 'rq' }],
      // El permiso de cada cliente para recibir novedades, con su historia (RF-DAT-02)
      permisosMensajes: (function () {
        var r = {};
        Object.keys(D.permisosAMano).forEach(function (id) {
          r[id] = D.permisosAMano[id].map(function (x) { return { acepta: x.acepta, origen: x.origen, fecha: C.dia(x.dia, '17:30'), quien: x.quien }; });
        });
        return r;
      })(),
      // La gente del negocio, con sus fechas ya en milisegundos
      equipo: D.equipo.map(function (p) {
        var x = C.copia(p);
        ['ultimo', 'invitado', 'baja'].forEach(function (k) { if (x[k]) x[k] = C.dia(x[k][0], x[k][1]); });
        if (x.desde != null) x.desde = C.dia(x.desde, '09:00');
        if (x.aparatos) x.aparatos = x.aparatos.map(function (a) { return { nombre: a[0], ultimo: C.dia(a[1], a[2]) }; });
        if (x.situacion === 'pendiente') x.vence = x.invitado + D.invitacionDias * DIA;
        return x;
      }),
      // Quién fue el dueño principal y desde cuándo, con autor (RF-NEG-04). Lo último es lo que vale
      principalHistoria: D.equipo.filter(function (m) { return m.principal; }).map(function (m) { return { fecha: C.dia(m.desde, '09:00'), a: m.id, de: null, quien: m.id }; }),
      soporte: {
        pedido: Object.assign(C.copia(D.soporte.pedido), { pedida: C.dia(D.soporte.pedido.pedida[0], D.soporte.pedido.pedida[1]) }),
        acceso: null,
        antes: D.soporte.antes.map(function (a) { return Object.assign(C.copia(a), { desde: C.dia(a.desde[0], a.desde[1]), hasta: C.dia(a.hasta[0], a.hasta[1]) }); })
      },
      // El dinero: cajas abiertas hoy, gastos y pases anotados, cierres de días pasados
      dinero: {
        cajas: { 'caja-gam': { abierta: C.dia(0, '08:55'), fondo: 200, quien: 'dr' }, 'caja-oli': { abierta: C.dia(0, '09:20'), fondo: 150, quien: 'lc' } },
        mov: [
          { tipo: 'pase', fecha: C.dia(0, '09:05'), de: 'yape', a: 'banco', monto: 500, nota: 'Lo del fin de semana', quien: 'rq' },
          { tipo: 'gasto', fecha: C.dia(0, '10:20'), lugar: 'caja-gam', monto: 15, cat: 'Movilidad', nota: 'Taxi para traer la mercadería', quien: 'rq' },
          { tipo: 'gasto', fecha: C.dia(0, '12:40'), lugar: 'caja-oli', monto: 8.5, cat: 'Bolsas y empaques', nota: '', quien: 'lc' }
        ],
        cierres: [
          { caja: 'caja-gam', fecha: C.dia(-1, '20:30'), abrio: C.dia(-1, '08:50'), esperado: 1342.5, contado: 1342.5, quien: 'dr' },
          { caja: 'caja-gam-2', fecha: C.dia(-1, '20:15'), abrio: C.dia(-1, '15:40'), esperado: 486.5, contado: 486, quien: 'rq' },
          { caja: 'caja-oli', fecha: C.dia(-1, '20:10'), abrio: C.dia(-1, '09:15'), esperado: 702.8, contado: 699.8, nota: 'Faltaron S/ 3 en monedas', quien: 'lc', notas: 1 },
          { caja: 'caja-gam', fecha: C.dia(-2, '20:25'), esperado: 1108.2, contado: 1108.2, quien: 'dr' },
          { caja: 'caja-oli', fecha: C.dia(-2, '20:05'), esperado: 655.4, contado: 655.4, quien: 'lc' }
        ]
      }
    };
    E = est;

    // Productos con su stock por variante y por sede
    D.productos.forEach(function (p) {
      var prod = {
        id: p.id, nombre: p.nombre, codigo: p.codigo, cat: p.cat, precio: p.precio, costo: p.costo,
        ejes: p.ejes.map(function (x) { return { a: x[0], v: x[1].slice() }; }),
        datos: C.copia(p.datos), stock: {}, precios: {}, activo: true, creado: C.dia(-90)
      };
      C.variantes(prod).forEach(function (v) {
        var s = {};
        D.sedes.forEach(function (sd) {
          var n = Math.round(p.base * (0.25 + r() * 1.25));
          if (r() < 0.12) n = 0;
          s[sd.id] = n;
        });
        prod.stock[v.clave] = s;
      });
      est.productos.push(prod);
    });
    // Los casos que nombran el inicio y la ficha
    fijarStock('jean-slim', '28|negro', 1, 0);
    fijarStock('jean-slim', '26|negro', 0, 0);
    fijarStock('zapatilla-urbana', '43|blanco', 0, 0);
    fijarStock('zapatilla-urbana', '42|blanco', 1, 1);
    fijarStock('botin-chelsea', '38|marron', 0, 1);
    fijarStock('sandalia-cuero', '35|negro', 0, 0);
    fijarStock('polo-basico', 'M|negro', 9, 6);
    fijarStock('polo-basico', 'L|negro', 7, 3);
    fijarStock('polo-basico', 'XL|blanco', 1, 0);
    fijarStock('vestido-floral', 'XS|vino', 0, 1);

    // Ventas al azar de los últimos 30 días
    var personasVenta = ['rq', 'dr', 'dr', 'lc', 'lc'];
    var mediosPeso = ['efectivo', 'efectivo', 'efectivo', 'efectivo', 'yape', 'yape', 'yape', 'plin', 'tarjeta', 'tarjeta'];
    var nombrados = ['carmen', 'milagros', 'luis', 'juana'];
    for (var d = -30; d <= 0; d++) {
      var cuantas = d === 0 ? 11 : 4 + Math.floor(r() * 6);
      for (var k = 0; k < cuantas; k++) {
        var h = 9 + Math.floor(r() * (d === 0 ? 7 : 11)), m = Math.floor(r() * 60);
        var hhmm = (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
        var nl = r() < 0.6 ? 1 : r() < 0.7 ? 2 : 3, lineas = [];
        for (var j = 0; j < nl; j++) {
          var p = est.productos[Math.floor(r() * est.productos.length)];
          var vs = C.variantes(p), v = vs[Math.floor(r() * vs.length)];
          var ya = lineas.find(function (l) { return l.p === p.id && l.v === v.clave; });
          if (ya) { ya.cant++; continue; }
          lineas.push({ p: p.id, v: v.clave, cant: r() < 0.85 ? 1 : 2, precio: p.precio, costo: p.costo });
        }
        var cli = r() < 0.75 ? 'publico' : nombrados[Math.floor(r() * nombrados.length)];
        var medio = mediosPeso[Math.floor(r() * mediosPeso.length)];
        var fecha = C.dia(d, hhmm);
        var venta = nuevaVentaBase({ comp: 'boleta', fecha: fecha, cliente: cli, vendedor: personasVenta[Math.floor(r() * 5)], sede: r() < 0.6 ? 'gam' : 'oli', lineas: lineas });
        venta.cobros.push({ medio: medio, monto: C.totalVenta(venta), fecha: fecha });
        if (r() < 0.02 && d < 0) { venta.anulada = true; venta.anuladaEl = fecha + 600000; venta.cobros = []; venta.historial.push({ fecha: fecha + 600000, texto: 'Anulada: se cobró dos veces', quien: 'rq' }); }
        else if (r() < 0.025 && d < -1) {
          var l0 = venta.lineas[0];
          venta.devoluciones.push({ linea: 0, cant: 1, monto: l0.precio, motivo: 'Cambio de talla o color', fecha: fecha + DIA });
          venta.cobros.push({ medio: medio, monto: -l0.precio, fecha: fecha + DIA, tipo: 'devolucion' });
          venta.historial.push({ fecha: fecha + DIA, texto: 'Devolvieron 1 prenda: cambio de talla o color', quien: 'lc' });
        }
        est.ventas.push(venta);
      }
    }
    // Una devolución de ayer, para que el reporte del día tenga qué mostrar (RF-REP-02).
    // Se devuelve por el mismo medio, que no es efectivo: la caja de ayer no cambia.
    var vd = est.ventas.slice().reverse().find(function (v) { var n = C.diasHasta(v.fecha); return !v.anulada && !v.devoluciones.length && v.sede === 'gam' && n <= -3 && n >= -8 && v.cobros[0] && v.cobros[0].medio !== 'efectivo'; });
    if (vd) {
      var ld = vd.lineas[0], fd = C.dia(-1, '16:20');
      vd.devoluciones.push({ linea: 0, cant: 1, monto: ld.precio, motivo: 'No le quedó bien', fecha: fd });
      vd.cobros.push({ medio: vd.cobros[0].medio, monto: -ld.precio, fecha: fd, tipo: 'devolucion' });
      vd.historial.push({ fecha: fd, texto: 'Devolvieron 1 prenda: no le quedó bien', quien: 'dr' });
    }
    // Las ventas que el inicio nombra
    D.ventasAMano.forEach(function (a) {
      var lineas = a.lineas.map(function (x) {
        var p = C.producto(x[0]);
        return { p: p.id, v: x[1], cant: x[2], precio: p.precio, costo: p.costo };
      });
      var fecha = C.dia(a.dia, a.hora);
      var v = nuevaVentaBase({ comp: a.comp, fecha: fecha, cliente: a.cliente, vendedor: a.vendedor, sede: a.sede || 'gam', lineas: lineas });
      v.cobro = a.sede ? a.vendedor : 'dr';
      if (a.nota != null) v._nota = a.nota;
      if (a.yape || a.efectivo) {
        var c0 = { medio: a.yape ? 'yape' : 'efectivo', monto: C.totalVenta(v), fecha: fecha };
        if (a.yape) { c0.operacion = a.yape; if (a.porConfirmar) c0.porConfirmar = true; }
        v.cobros.push(c0);
        v.historial.push({ fecha: fecha, texto: a.yape ? 'Cobrada con Yape, operación ' + a.yape + (a.porConfirmar ? '. Queda por confirmar' : '') : 'Cobrada con efectivo', quien: a.vendedor });
        if (a.sinStock != null) v.historial.push({ fecha: fecha, texto: 'Se vendió una prenda que el sistema daba sin stock. Quedó un aviso', quien: a.vendedor });
        v._caso = a.porConfirmar ? 'por-confirmar' : a.sinStock != null ? 'sin-stock' : null;
        est.ventas.push(v);
        return;
      }
      v.vence = C.dia(a.dia + a.credito, '23:59');
      if (a.cobrado) {
        v.cobros.push({ medio: 'yape', monto: a.cobrado, fecha: fecha });
        v.historial.push({ fecha: fecha, texto: 'Pagó ' + C.soles(a.cobrado) + ' a cuenta, con Yape', quien: a.vendedor });
      }
      est.ventas.push(v);
    });
    est.ventas.sort(function (a, b) { return a.fecha - b.fecha; });
    var cont = { boleta: 301, factura: 41, talonario: 1, anotada: 1 };
    est.ventas.forEach(function (v) { v.numero = cont[v.comp]++; v.id = C.numeroVenta(v); if (!v.cobro) v.cobro = v.vendedor; });
    E.contadores = cont;
    // «Por resolver» arranca con los casos de ejemplo
    est.ventas.forEach(function (v) {
      if (!v._caso) return;
      var l = v.lineas[0], p = C.producto(l.p);
      if (v._caso === 'por-confirmar') est.porResolver.push({ id: 'pr-' + v.id, tipo: 'por-confirmar', fecha: v.fecha, venta: v.id, monto: C.totalVenta(v), quien: v.vendedor });
      else est.porResolver.push({ id: 'pr-' + v.id, tipo: 'sin-stock', fecha: v.fecha, venta: v.id, p: l.p, v: l.v, sede: v.sede, quien: v.vendedor,
        texto: p.nombre + ', ' + C.etiquetaVariante(p, l.v) });
      delete v._caso;
    });
    D.notasAMano.forEach(function (n, i) {
      var v = est.ventas.find(function (x) { return x._nota === i; });
      est.porResolver.push({ id: 'pr-nota-' + i, tipo: 'nota', fecha: C.dia(n.dia, n.hora), quien: n.quien, sede: n.sede, caja: n.caja,
        nota: n.tipo, venta: v ? v.id : null, linea: n.linea, a: n.a, datos: C.copia(n.datos), subida: true });
    });
    est.ventas.forEach(function (v) { delete v._nota; });

    // Compras
    D.comprasAMano.forEach(function (a, i) {
      var fecha = C.dia(a.dia, '10:30');
      var c = {
        id: '', prov: a.prov, comp: a.comp || 'Factura', serie: a.serie, fecha: fecha,
        vence: C.dia(a.dia + a.credito, '23:59'), credito: a.credito,
        lineas: a.lineas.map(function (x) { return { p: x[0], cant: C.copia(x[1]), costo: x[2] }; }),
        pagos: [], ingreso: a.ingreso, llega: a.llega != null ? C.dia(a.llega) : null, sede: 'gam',
        historial: [{ fecha: fecha, texto: 'Registrada', quien: 'rq' }]
      };
      if (a.ingreso === 'hecho') c.historial.push({ fecha: fecha + 3600000, texto: 'Ingresó al stock de Gamarra', quien: 'rq' });
      if (a.pagada || a.credito === 0) {
        var fp = a.credito === 0 ? fecha : C.dia(a.dia + a.credito - 2, '11:00');
        c.pagos.push({ medio: a.credito === 0 ? 'efectivo' : 'transferencia', monto: C.totalCompra(c), fecha: fp });
        c.historial.push({ fecha: fp, texto: 'Pagada', quien: 'rq' });
      }
      est.compras.push(c);
    });
    // El número interno sigue el orden en que llegaron: la más nueva lleva el mayor
    est.compras.sort(function (a, b) { return a.fecha - b.fecha; });
    est.compras.forEach(function (c, i) { c.id = 'c' + (i + 1); });
    est.compras.sort(function (a, b) { return b.fecha - a.fecha; });
    est.siguienteCompra = D.comprasAMano.length + 1;
    est.ajustes.push({ p: 'polo-basico', v: 'L|blanco', cant: -1, motivo: 'Prenda dañada', fecha: C.dia(-3, '18:20'), quien: 'rq', sede: 'gam' });
    est.ajustes.push({ p: 'zapatilla-urbana', v: '40|negro', cant: 1, motivo: 'Conteo de fin de mes', fecha: C.dia(-4, '20:05'), quien: 'rq', sede: 'oli' });
    return est;

    function fijarStock(pid, clave, gam, oli) {
      var p = est.productos.find(function (x) { return x.id === pid; });
      if (p && p.stock[clave]) p.stock[clave] = { gam: gam, oli: oli };
    }
  }

  function nuevaVentaBase(o) {
    return {
      id: '', comp: o.comp, numero: 0, fecha: o.fecha, cliente: o.cliente, vendedor: o.vendedor, sede: o.sede,
      lineas: o.lineas, cobros: [], vence: null, anulada: false, devoluciones: [],
      historial: [{ fecha: o.fecha, texto: 'Venta registrada', quien: o.vendedor }]
    };
  }
  C.nuevaVentaBase = nuevaVentaBase;

  C.cargar = function () {
    try {
      var g = JSON.parse(localStorage.getItem(CLAVE) || 'null');
      if (g && g.version === D.version) { E = g; return; }
    } catch (err) { /* sin almacenamiento: se usa lo de ejemplo */ }
    E = sembrar();
  };
  var tGuardar;
  C.guardar = function () {
    clearTimeout(tGuardar);
    tGuardar = setTimeout(function () { try { localStorage.setItem(CLAVE, JSON.stringify(E)); } catch (err) { /* nada */ } }, 150);
  };
  C.reiniciar = function () { var antes = E; E = sembrar(); C.guardar(); return antes; };
  C.restaurar = function (antes) { E = antes; C.guardar(); };
  Object.defineProperty(C, 'E', { get: function () { return E; } });

  /* ---------- Catálogo ---------- */
  C.atributo = function (id) { return E.atributos.find(function (a) { return a.id === id; }); };
  C.valor = function (aid, vid) {
    var a = C.atributo(aid);
    return (a && a.valores.find(function (v) { return v.id === vid; })) || { id: vid, nombre: vid };
  };
  C.producto = function (id) { return (E ? E.productos : []).find(function (p) { return p.id === id; }); };
  C.categoria = function (id) { return D.categorias.find(function (c) { return c.id === id; }) || D.categorias[0]; };
  C.cliente = function (id) { return D.clientes.find(function (c) { return c.id === id; }) || (E.clientesNuevos || []).find(function (c) { return c.id === id; }) || { id: id, nombre: id }; };
  C.clientes = function () { return D.clientes.concat(E.clientesNuevos || []); };
  C.proveedor = function (id) { return D.proveedores.find(function (c) { return c.id === id; }) || (E.proveedoresNuevos || []).find(function (c) { return c.id === id; }) || { id: id, nombre: id }; };
  C.proveedores = function () { return D.proveedores.concat(E.proveedoresNuevos || []); };
  C.persona = function (id) { return D.personas.find(function (c) { return c.id === id; }) || D.personas[0]; };
  C.medio = function (id) { return D.medios.find(function (m) { return m.id === id; }) || { id: id, nombre: id, icono: 'wallet' }; };
  C.tipoComp = function (id) { return D.comprobantes.find(function (c) { return c.id === id; }); };
  C.sede = function (id) { return D.sedes.find(function (s) { return s.id === id; }) || D.sedes[0]; };
  C.negocio = function () { return E.negocios.find(function (n) { return n.id === E.sesion.negocio; }) || E.negocios[0]; };

  // Las combinaciones de los ejes de un producto: «M|negro», «M|blanco»...
  C.variantes = function (p) {
    var combos = [[]];
    (p.ejes || []).forEach(function (eje) {
      var nuevas = [];
      combos.forEach(function (c) { eje.v.forEach(function (val) { nuevas.push(c.concat(val)); }); });
      combos = nuevas;
    });
    return combos.map(function (vals) { return { clave: vals.join('|'), valores: vals }; });
  };
  C.etiquetaVariante = function (p, clave) {
    if (!p || !p.ejes || !p.ejes.length) return '';
    var vals = String(clave).split('|');
    return p.ejes.map(function (eje, i) { return C.valor(eje.a, vals[i]).nombre; }).join(', ');
  };
  C.codigoVariante = function (p, clave) {
    if (!clave) return p.codigo;
    return p.codigo + '-' + String(clave).split('|').map(function (x) { return C.norm(x).slice(0, 3).toUpperCase(); }).join('-');
  };
  // Código de barras interno: los que empiezan con 2 son de uso de la tienda.
  C.barras = function (p, clave) {
    var s = 0, t = p.id + '|' + clave;
    for (var i = 0; i < t.length; i++) s = (s * 31 + t.charCodeAt(i)) % 1000000000;
    var base = '20' + String(s).padStart(10, '0').slice(0, 10);
    var suma = 0;
    for (var j = 0; j < 12; j++) suma += +base[j] * (j % 2 ? 3 : 1);
    return base + ((10 - (suma % 10)) % 10);
  };
  C.stockVar = function (p, clave, sede) {
    var s = (p.stock || {})[clave] || {};
    if (sede && sede !== 'todas') return s[sede] || 0;
    return Object.keys(s).reduce(function (a, k) { return a + (s[k] || 0); }, 0);
  };
  C.stockTotal = function (p, sede) {
    return C.variantes(p).reduce(function (a, v) { return a + C.stockVar(p, v.clave, sede); }, 0);
  };
  C.resumenStock = function (p) {
    var vs = C.variantes(p), cero = 0, poco = 0;
    vs.forEach(function (v) { var n = C.stockVar(p, v.clave); if (n === 0) cero++; else if (n <= D.pocoStock) poco++; });
    return { total: C.stockTotal(p), cero: cero, poco: poco, variantes: vs.length };
  };
  C.precioVar = function (p, clave) { return (p.precios && p.precios[clave] != null) ? p.precios[clave] : p.precio; };
  C.textoEjes = function (p) {
    if (!p.ejes.length) return 'Sin tallas ni colores';
    return p.ejes.map(function (eje) {
      var a = C.atributo(eje.a), n = eje.v.length;
      var nombre = a.tipo === 'color' ? (n === 1 ? 'color' : 'colores') : (n === 1 ? 'talla' : 'tallas');
      return n + ' ' + nombre;
    }).join(', ');
  };
  C.colorDe = function (p) {
    var eje = (p.ejes || []).find(function (x) { return C.atributo(x.a).tipo === 'color'; });
    return eje ? C.valor('color', eje.v[0]).hex : null;
  };
  C.mini = function (p, tam) {
    var cat = C.categoria(p.cat), hex = C.colorDe(p);
    var estilo = hex ? ' style="--c:' + e(hex) + '"' : '';
    if (p.foto) return '<span class="mini ' + (tam || '') + '"><img src="' + e(p.foto) + '" alt=""></span>';
    return '<span class="mini ' + (tam || '') + '"' + estilo + '>' + C.ic(cat.icono) + '</span>';
  };
  C.ganancia = function (precio, costo) {
    if (!(costo > 0) || !(precio > 0)) return null;
    return { monto: precio - costo, pct: (precio - costo) / precio };
  };

  /* ---------- Ventas ---------- */
  C.numeroVenta = function (v) {
    var t = C.tipoComp(v.comp);
    return t.serie + '-' + String(v.numero).padStart(t.digitos, '0');
  };
  C.venta = function (id) { return E.ventas.find(function (v) { return v.id === id; }); };
  C.totalVenta = function (v) {
    return v.lineas.reduce(function (a, l) { return a + l.cant * l.precio - (l.desc || 0); }, 0);
  };
  C.devuelto = function (v) { return (v.devoluciones || []).reduce(function (a, d) { return a + d.monto; }, 0); };
  C.cobrado = function (v) { return (v.cobros || []).reduce(function (a, c) { return a + c.monto; }, 0); };
  C.porCobrar = function (v) {
    if (v.anulada) return 0;
    return Math.max(0, Math.round((C.totalVenta(v) - C.devuelto(v) - C.cobrado(v) - (v.perdido ? v.perdido.monto : 0)) * 100) / 100);
  };
  C.costoVenta = function (v) { return v.lineas.reduce(function (a, l) { return a + l.cant * (l.costo || 0); }, 0); };
  C.gananciaVenta = function (v) {
    if (v.anulada) return 0;
    var g = v.lineas.reduce(function (a, l) { return a + l.cant * (l.precio - (l.costo || 0)) - (l.desc || 0); }, 0);
    (v.devoluciones || []).forEach(function (d) { var l = v.lineas[d.linea]; if (l) g -= d.cant * (l.precio - (l.costo || 0)); else if (d.tipo === 'nota') g -= d.monto; });
    return g;
  };
  // El recargo por pagar con tarjeta (l.cargo) es una línea de la venta, no una prenda
  C.prendasVenta = function (v) { return v.lineas.reduce(function (a, l) { return a + (l.cargo ? 0 : l.cant); }, 0); };
  // Una sola frase por documento (EX-08)
  C.estadoVenta = function (v) {
    if (v.anulada) return { t: 'Anulada', tono: 'neutro', ic: 'ban' };
    var total = C.totalVenta(v), dev = C.devuelto(v), falta = C.porCobrar(v);
    if (dev > 0 && dev >= total - 0.005) return { t: 'Devuelta', tono: 'neutro', ic: 'undo' };
    if (v.perdido && falta <= 0.005) return { t: 'Saldo dado por perdido', tono: 'neutro', ic: 'ban' };
    if (falta <= 0.005) return dev > 0 ? { t: 'Pagada, devolvieron una parte', tono: 'ok', ic: 'circle-check' } : { t: 'Pagada', tono: 'ok', ic: 'circle-check' };
    var parte = C.cobrado(v) > 0;
    var cuando = v.vence ? C.cuando(v.vence, 'vence', 'venció') : '';
    var vencida = v.vence && C.diasHasta(v.vence) < 0;
    var t = parte ? 'Faltan ' + C.soles(falta) : 'Por cobrar';
    if (cuando) t += ', ' + cuando;
    return { t: t, tono: vencida ? 'error' : 'neutro', ic: vencida ? 'alert' : (parte ? 'hand-coins' : 'clock'), vencida: vencida };
  };

  /* ---------- Compras ---------- */
  C.compra = function (id) { return E.compras.find(function (c) { return c.id === id; }); };
  C.prendasLinea = function (l) { return Object.keys(l.cant).reduce(function (a, k) { return a + (+l.cant[k] || 0); }, 0); };
  C.prendasCompra = function (c) { return c.lineas.reduce(function (a, l) { return a + C.prendasLinea(l); }, 0); };
  C.totalCompra = function (c) { return c.lineas.reduce(function (a, l) { return a + C.prendasLinea(l) * l.costo; }, 0); };
  C.pagado = function (c) { return (c.pagos || []).reduce(function (a, p) { return a + p.monto; }, 0); };
  C.porPagar = function (c) { if (c.anulada) return 0; return Math.max(0, Math.round((C.totalCompra(c) - C.pagado(c)) * 100) / 100); };
  C.estadoCompra = function (c) {
    if (c.anulada) return { t: 'Anulada', tono: 'neutro', ic: 'ban' };
    // Cuánto falta pagar lo ve quien ve lo que el negocio debe. Los demás ven si la mercadería llegó
    var veP = C.vePagos(), falta = veP ? C.porPagar(c) : 0;
    var vencida = falta > 0 && C.diasHasta(c.vence) < 0;
    if (vencida) return { t: 'Por pagar, ' + C.cuando(c.vence, 'vence', 'venció'), tono: 'error', ic: 'alert' };
    if (c.ingreso === 'pendiente') return { t: 'Por recibir' + (c.llega ? ', ' + C.cuando(c.llega, 'llega', 'debió llegar') : ''), tono: 'neutro', ic: 'truck' };
    if (falta > 0) return { t: (C.pagado(c) > 0 ? 'Faltan ' + C.soles(falta) : 'Por pagar') + ', ' + C.cuando(c.vence, 'vence', 'venció'), tono: 'neutro', ic: 'clock' };
    return { t: veP ? 'Pagada' : 'Recibida', tono: 'ok', ic: 'circle-check' };
  };
  C.estadoHTML = function (est) {
    return '<span class="estado ' + est.tono + '">' + C.ic(est.ic) + '<span>' + e(est.t) + '</span></span>';
  };

  /* ---------- Dinero ---------- */
  // Adónde entra el dinero de un medio de pago: el efectivo, a la caja de la sede
  C.lugarDe = function (medio, sede) { var m = C.medio(medio); return m.lugar === 'caja' ? C.sede(sede).caja : (m.lugar || 'banco'); };
  C.lugar = function (id) { return D.lugaresDinero.find(function (l) { return l.id === id; }) || { id: id, nombre: id, icono: 'wallet' }; };
  // Todo lo que entró y salió desde un momento: cobros, pagos, gastos y pases
  C.movimientosDinero = function (desde) {
    var r = [];
    E.ventas.forEach(function (v) {
      (v.cobros || []).forEach(function (c) {
        if (c.fecha < desde) return;
        r.push({ fecha: c.fecha, lugar: c.lugar || C.lugarDe(c.medio, v.sede), monto: c.monto, tipo: c.tipo === 'devolucion' ? 'devolucion' : 'cobro',
          texto: (c.tipo === 'devolucion' ? 'Devolvió por ' : 'Cobró ') + v.id, sub: C.cliente(v.cliente).nombre + ', ' + C.medio(c.medio).nombre.toLowerCase(), ruta: 'venta-' + v.id, quien: v.vendedor });
      });
    });
    E.compras.forEach(function (c) {
      (c.pagos || []).forEach(function (p) {
        if (p.fecha < desde) return;
        r.push({ fecha: p.fecha, lugar: p.desde || C.lugarDe(p.medio, c.sede), monto: -p.monto, tipo: 'pago', texto: 'Pagó a ' + C.proveedor(c.prov).nombre, sub: c.serie, ruta: 'compra-' + c.id, quien: E.sesion.persona });
      });
    });
    E.dinero.mov.forEach(function (m) {
      if (m.fecha < desde) return;
      if (m.tipo === 'gasto') r.push({ fecha: m.fecha, lugar: m.lugar, monto: -m.monto, tipo: 'gasto', texto: 'Gasto: ' + m.cat.toLowerCase(), sub: m.nota, quien: m.quien, mov: m });
      if (m.tipo === 'ajuste') r.push({ fecha: m.fecha, lugar: m.lugar, monto: m.monto, tipo: 'ajuste', texto: m.texto || 'Diferencia al cerrar la caja', sub: m.nota, quien: m.quien, mov: m });
      if (m.tipo === 'pase') {
        r.push({ fecha: m.fecha, lugar: m.de, monto: -m.monto, tipo: 'pase', texto: 'Pasó a ' + C.lugar(m.a).nombre, sub: m.nota, quien: m.quien, mov: m });
        r.push({ fecha: m.fecha, lugar: m.a, monto: m.monto, tipo: 'pase', texto: 'Llegó de ' + C.lugar(m.de).nombre, sub: m.nota, quien: m.quien, mov: m });
      }
      // Propuesta (8-dic-2026), «Su caja» del punto de venta: dinero que entra a la caja desde afuera del negocio, o que
      // sale de ella sin ser un gasto ni un pase. «entrada» suma; «salida» y «retiro» (se lo llevó el dueño) restan
      if (m.tipo === 'entrada' || m.tipo === 'salida' || m.tipo === 'retiro') {
        var mo = C.motivoCaja(m);
        r.push({ fecha: m.fecha, lugar: m.lugar, monto: m.tipo === 'entrada' ? m.monto : -m.monto, tipo: m.tipo, texto: C.fraseMovCaja(m), sub: mo && mo.nota ? '' : m.nota, quien: m.quien, mov: m });
      }
    });
    return r.sort(function (a, b) { return b.fecha - a.fecha; });
  };
  // El motivo de una entrada o una salida de «Su caja» (D.motivosCaja), o null si ya no está en los datos
  C.motivoCaja = function (m) {
    var l = (D.motivosCaja || {})[m.tipo === 'entrada' ? 'entrada' : 'salida'] || [];
    return l.find(function (x) { return x.id === m.motivo; }) || null;
  };
  // «Entrada: sencillo para el vuelto», «Salida: se lo llevó Rosa». Con «Otro», la frase es la nota de quien lo anotó
  C.fraseMovCaja = function (m) {
    var mo = C.motivoCaja(m) || {}, quien = m.persona ? C.persona(m.persona).corto : '';
    var f = mo.nota && m.nota ? m.nota : mo.frase ? mo.frase.replace('{persona}', quien) : mo.t || m.nota || '';
    return (m.tipo === 'entrada' ? 'Entrada' : 'Salida') + (f ? ': ' + f.charAt(0).toLowerCase() + f.slice(1) : ' de dinero');
  };
  // Cuánto entró y cuánto salió de una caja desde un momento, aparte de las ventas, los gastos y los pases
  C.entradasYSalidas = function (caja, desde) {
    var x = { entradas: 0, salidas: 0 };
    C.movimientosDinero(desde).forEach(function (m) {
      if (m.lugar !== caja) return;
      if (m.tipo === 'entrada') x.entradas += m.monto;
      if (m.tipo === 'salida' || m.tipo === 'retiro') x.salidas -= m.monto;
    });
    x.entradas = Math.round(x.entradas * 100) / 100; x.salidas = Math.round(x.salidas * 100) / 100;
    return x;
  };
  // «Entradas de S/ 50.00 y salidas de S/ 120.00», o solo una de las dos, o nada
  C.textoEntradasSalidas = function (x) {
    var p = [];
    if (x && x.entradas) p.push('entradas de ' + C.soles(x.entradas));
    if (x && x.salidas) p.push('salidas de ' + C.soles(x.salidas));
    var t = p.join(' y ');
    return t ? t.charAt(0).toUpperCase() + t.slice(1) : '';
  };
  C.saldoLugar = function (id) {
    var base = C.lugar(id).saldo || 0;
    var hoy = C.movimientosDinero(C.HOY).filter(function (m) { return m.lugar === id; }).reduce(function (a, m) { return a + m.monto; }, 0);
    return Math.round((base + hoy) * 100) / 100;
  };
  C.cuantoTiene = function () { return D.lugaresDinero.reduce(function (a, l) { return a + C.saldoLugar(l.id); }, 0); };
  // Las cajas de una sede: una sede puede tener varias (RF-CAJ-05)
  C.cajasDe = function (sede) { return D.cajas.filter(function (c) { return c.sede === sede; }); };
  C.sedeDeCaja = function (id) { var c = D.cajas.find(function (x) { return x.id === id; }); return c ? c.sede : null; };
  C.cajasAbiertas = function () { var c = E.dinero.cajas || {}; return Object.keys(c).filter(function (id) { return c[id] && c[id].abierta; }); };

  /* ---------- El plan (RF-PLA-01 y 02) ----------
     Se lee por sus derechos, nunca por su nombre. */
  // El plan que paga, y el que usa: durante una prueba gratis usa el plan que prueba
  C.planDe = function (id) { return D.planes.find(function (p) { return p.id === id; }) || D.planes[0]; };
  C.planBase = function () { return C.planDe(E.negocioDatos.plan || D.planDelNegocio); };
  C.prueba = function () { var pr = E.prueba; return pr && pr.hasta > C.ahora() && !pr.terminada ? pr : null; };
  C.plan = function () { var pr = C.prueba(); return pr ? C.planDe(pr.plan) : C.planBase(); };
  // Un derecho sin tope (null) no se pasa nunca. Los extras suman a lo que trae el plan.
  C.derecho = function (cual) {
    var base = C.plan().derechos[cual], d = D.derechos.find(function (x) { return x.id === cual; });
    if (base == null) return Infinity;
    return base + ((d && d.extra && C.plan().extras) ? ((E.extrasPlan || {})[cual] || 0) * d.extra.suma : 0);
  };
  C.tieneFuncion = function (id) { return C.plan().funciones.indexOf(id) >= 0; };
  /* Qué pantallas abre cada función del plan: lo dice «rutas» en D.funcionesPlan. Una ruta que
     termina en guion vale para todo lo que empieza así. Se pregunta por la función, nunca por
     el nombre del plan: un plan nuevo es una fila más. */
  C.funcionDeRuta = function (h) {
    return D.funcionesPlan.find(function (f) {
      return (f.rutas || []).some(function (r) { return r === h || (r.slice(-1) === '-' && h.indexOf(r) === 0); });
    });
  };
  C.rutaSinPlan = function (h) { var f = C.funcionDeRuta(h); return f && !C.tieneFuncion(f.id) ? f : null; };
  // El plan más chico que trae una función, sin contar el que se arma a la medida
  C.planCon = function (id) {
    var con = D.planes.filter(function (p) { return p.funciones.indexOf(id) >= 0; });
    return con.find(function (p) { return !p.aMedida; }) || con[0];
  };

  /* Los módulos: lo básico (D.modulosBase) y las funciones de cada plan que traen pantallas. El
     dueño apaga los que no usa: salen del menú, de la búsqueda y de Inicio, y lo ya registrado
     sigue guardado. Se pregunta por el módulo de la ruta, nunca por su nombre. (Propuesta) */
  C.modulos = function () {
    return D.modulosBase.map(function (m) { return Object.assign({ base: true }, m); })
      .concat(D.funcionesPlan.filter(function (f) { return (f.rutas || []).length; }));
  };
  C.moduloDeRuta = function (h) {
    // La ruta exacta manda sobre un prefijo: «reportes-inventario» es de su módulo, no del de «reportes-»
    var ms = C.modulos();
    return ms.find(function (m) { return m.rutas.indexOf(h) >= 0; }) ||
      ms.find(function (m) { return m.rutas.some(function (r) { return r.slice(-1) === '-' && h.indexOf(r) === 0; }); });
  };
  C.moduloPrendido = function (id) { return !(E.modulosApagados || {})[id]; };
  C.moduloApagado = function (h) { var m = C.moduloDeRuta(h); return m && !m.fijo && !C.moduloPrendido(m.id) ? m : null; };

  /* ---------- Lo que cabe en el régimen (RF-TRI-05) ----------
     Nada se bloquea: si algo no cabe, se avisa a quien diga la regla «aviso-regimen».
     Los topes son datos con su vigencia (D.limitesRegimen). En el Nuevo RUS son cuatro: ventas y
     compras, del año y de cada mes, y cada uno se mide por separado. */
  function fechaDato(a) { return new Date(a[0], a[1], a[2]).getTime(); }
  // El primer instante del mes de «ms», o de «n» meses después
  function inicioMes(ms, n) { var d = new Date(ms); return new Date(d.getFullYear(), d.getMonth() + (n || 0), 1).getTime(); }
  C.limiteRegimen = function (regimen, ms) {
    var cuando = ms || C.ahora();
    return D.limitesRegimen.filter(function (l) { return l.regimen === regimen && fechaDato(l.desde) <= cuando; })
      .sort(function (a, b) { return fechaDato(b.desde) - fechaDato(a.desde); })[0] || null;
  };
  // Lo que el negocio vendió o compró entre dos fechas. Cada venta y cada compra cuenta en el mes de
  // su fecha; lo anulado no cuenta y lo devuelto se resta. Las compras son la mercadería que ingresa
  // con su costo (RF-CAT-09). «antesDeLosEjemplos» suma lo que pasó antes de los días de ejemplo.
  C.sumaDelNegocio = function (cifra, desde, hasta) {
    var dentro = function (ms) { return ms >= desde && ms < hasta; }, s = 0;
    (D.antesDeLosEjemplos || []).forEach(function (a) { if (dentro(fechaDato(a.fecha))) s += a[cifra] || 0; });
    (cifra === 'compras' ? E.compras : E.ventas).forEach(function (x) {
      if (x.anulada || !dentro(x.fecha)) return;
      s += cifra === 'compras' ? C.totalCompra(x) : C.totalVenta(x) - C.devuelto(x);
    });
    return Math.round(s * 100) / 100;
  };
  // Desde qué mes cuentan los topes del mes: enero, o el mes en que empezó a regir el régimen si fue
  // este año. Un régimen que todavía no rige (el que se está por elegir) se mide desde este mes.
  C.primerMesDelRegimen = function (regimen) {
    var ahora = C.ahora(), enero = new Date(new Date(ahora).getFullYear(), 0, 1).getTime();
    var s = (E.situaciones || []).filter(function (x) { return !x.sinEfecto && x.rige <= ahora; }).pop();
    if (!s) return E.negocioDatos.regimen === regimen ? enero : inicioMes(ahora);
    return s.regimen === regimen ? Math.max(enero, inicioMes(s.rige)) : inicioMes(ahora);
  };
  // Cada cifra frente a su tope. El año se mide con el tope vigente hoy; cada mes, con el vigente en
  // ese mes. De los meses vale el primero que pasó su tope, porque desde ese mes ya no cabe; si
  // ninguno lo pasó, el mes en curso. Pasar es superar: llegar justo al tope todavía cabe (la ley
  // dice «no supere»). «parte»: qué parte del tope lleva (1 es el tope entero).
  C.cifrasRegimen = function (regimen, desde) {
    var ahora = C.ahora(), hoy = C.limiteRegimen(regimen, ahora), r = [];
    if (!hoy) return r;
    var enero = new Date(new Date(ahora).getFullYear(), 0, 1).getTime();
    (hoy.topes || []).forEach(function (t) {
      var x = null;
      if (t.periodo === 'anio') x = { suma: C.sumaDelNegocio(t.cifra, enero, inicioMes(enero, 12)), tope: t.monto, lim: hoy };
      else for (var m = desde == null ? C.primerMesDelRegimen(regimen) : desde; m <= ahora; m = inicioMes(m, 1)) {
        var lim = C.limiteRegimen(regimen, m), tm = lim && (lim.topes || []).find(function (o) { return o.cifra === t.cifra && o.periodo === t.periodo; });
        if (!tm) continue;
        x = { mes: m, suma: C.sumaDelNegocio(t.cifra, m, inicioMes(m, 1)), tope: tm.monto, lim: lim };
        if (x.suma > x.tope) break;
      }
      if (x) r.push(Object.assign(x, { cifra: t.cifra, periodo: t.periodo, parte: x.suma / x.tope }));
    });
    return r;
  };
  var fMes = new Intl.DateTimeFormat(D.idioma, { month: 'long' });
  // «noviembre»: en minúscula, como se escribe en medio de una frase (algunos navegadores la ponen en mayúscula)
  C.nombreMes = function (ms) { return fMes.format(new Date(ms)).toLowerCase(); };
  // «a, b y c»
  C.listaY = function (l) { return l.length > 1 ? l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1] : (l[0] || ''); };
  C.sedesDelNegocio = function () { return D.sedes.length + (E.sedesNuevas || []).length; };
  C.avisosRegimen = function () {
    var nd = E.negocioDatos, lim = C.limiteRegimen(nd.regimen), r = [];
    if (!lim) return r;
    var sedes = C.sedesDelNegocio();
    if (lim.sedes && sedes > lim.sedes) r.push({ id: 'sedes-' + nd.regimen + '-' + sedes, icono: 'store',
      titulo: 'El ' + nd.regimen + ' permite ' + (lim.sedes === 1 ? 'un solo local' : C.cuenta(lim.sedes, 'local', 'locales')) + ' y su negocio tiene ' + C.cuenta(sedes, 'sede', 'sedes'),
      texto: 'Registramos sus sedes igual: nada se detiene. Converse con su contador sobre el régimen que le conviene.' });
    var esteMes = inicioMes(C.ahora());
    C.cifrasRegimen(nd.regimen).forEach(function (x) {
      if (x.parte < x.lim.avisarAl) return;
      var paso = x.suma > x.tope, delMes = x.periodo === 'mes', enCurso = delMes && x.mes === esteMes;
      var mes = delMes ? C.nombreMes(x.mes) : '', Mes = mes.charAt(0).toUpperCase() + mes.slice(1);
      // «Sus compras de noviembre», «Sus ventas de este mes», «Sus ventas del año»
      var sus = 'Sus ' + x.cifra + ' ' + (!delMes ? 'del año' : enCurso ? 'de este mes' : 'de ' + mes);
      var tope = delMes ? 'tope del mes' : 'tope del año';
      var lleva = (x.cifra === 'compras' ? 'Compró ' : 'Vendió ') + C.soles(x.suma) + (!delMes ? ' este año' : enCurso ? ' este mes' : ' en ' + mes) +
        ' y el ' + tope + ' es ' + C.soles(x.tope) + ', según el ' + x.lim.norma + '. ';
      var igual = 'Sus ' + x.cifra + ' se registran igual. Converse con su contador.';
      // Pasar el tope saca del régimen ese mes, y el régimen nuevo se elige ese mismo mes (art. 12.1)
      var sale = !delMes ? 'El mes en que lo pasó ya no cabe en el ' + nd.regimen + '. El régimen nuevo se elige ese mismo mes; si no lo elige, queda en el ' + x.lim.siPasa + '. '
        : enCurso ? 'Este mes ya no cabe en el ' + nd.regimen + '. El régimen nuevo se elige este mismo mes; si no lo elige, queda en el ' + x.lim.siPasa + '. '
        : Mes + ' ya no cabe en el ' + nd.regimen + '. El régimen nuevo se elige en ese mismo mes; si no lo eligió, queda en el ' + x.lim.siPasa + '. ';
      var siPasa = 'Si lo pasa, ' + (delMes ? 'este mes' : 'el mes en que lo pase') + ' ya no cabe en el ' + nd.regimen + ' y el régimen nuevo se elige ese mismo mes. ';
      r.push({ id: x.cifra + '-' + x.periodo + '-' + nd.regimen + (delMes ? '-' + C.fecha(x.mes) : '') + '-' + (paso ? 'paso' : 'cerca'),
        icono: x.cifra === 'compras' ? 'shopping-bag' : 'trending-up',
        titulo: paso ? sus + ' pasaron el ' + tope + ' del ' + nd.regimen : sus + ' llegan al ' + Math.floor(x.parte * 100) + ' % del ' + tope + ' del ' + nd.regimen,
        texto: lleva + (paso ? 'Lo pasó por ' + C.soles(x.suma - x.tope) + '. ' + sale : siPasa) + igual });
    });
    return r;
  };
  // Si a quien usa la sesión le llega el aviso de régimen: lo decide la regla, y el vendedor no lo ve
  C.meLlegaRegimen = function () { return C.yoPuedo(C.regla('aviso-regimen')); };

  /* ---------- Sin internet (RF-VEN-10) ----------
     La maqueta deja probarlo desde el menú de la caja. */
  C.sinRed = function () { return !!(E.pdv && E.pdv.red === false); };
  C.notasDeCaja = function (caja) { return (E.porResolver || []).filter(function (x) { return x.tipo === 'nota' && x.caja === caja; }); };
  C.tipoNota = function (id) { return D.tiposNota.find(function (t) { return t.id === id; }) || D.tiposNota[0]; };
  // Lo anotado, en una frase: «Recibió Polo básico M negro y entregó Polo básico L negro»
  C.resumenNota = function (x) {
    var d = x.datos || {};
    if (x.nota === 'cambio') return 'Recibió ' + d.recibio + ' y entregó ' + d.entrego;
    if (x.nota === 'devolucion') return 'Recibió ' + d.recibio + (d.dinero ? ' y devolvió ' + d.dinero : '');
    if (x.nota === 'anulacion') return 'Anular' + (x.venta ? ' la venta ' + x.venta : '') + ': ' + d.motivo;
    return d.detalle || x.texto || '';
  };

  /* ---------- Equipo y roles ---------- */
  C.roles = function () { return D.roles.concat(E.rolesPropios || []); };
  C.rol = function (id) { return C.roles().find(function (r) { return r.id === id; }) || { id: id, nombre: id, texto: '', permisos: [] }; };
  C.nombreRol = function (rolId, personaId) {
    var r = C.rol(rolId), p = personaId && D.personas.find(function (x) { return x.id === personaId; });
    return (p && p.forma === 'a' && r.femenino) || r.nombre;
  };
  C.puede = function (rolId, permiso) { var r = C.rol(rolId); return r.permisos === '*' || r.permisos.indexOf(permiso) >= 0; };
  C.miembro = function (id) { return E.equipo.find(function (m) { return m.id === id; }); };
  // El dueño principal: siempre uno, y solo uno (RF-NEG-04). Es un dato de la persona, no un rol
  C.principal = function () { return E.equipo.find(function (m) { return m.principal; }); };
  C.soyPrincipal = function () { var m = C.miembro(E.sesion.persona); return !!(m && m.principal); };
  // Si quien usa la sesión tiene un permiso
  C.yoPuedo = function (permiso) { var m = C.miembro(E.sesion.persona); return !!m && C.puede(m.rol, permiso); };
  // Quién ve el costo y la ganancia de una prenda: quien tiene el permiso, o todo el equipo si la tienda
  // prendió la regla «El vendedor ve el costo y la ganancia» (RF-NEG-05)
  C.veCosto = function () { return C.yoPuedo('ver-ganancia') || C.regla('vendedor-costo') === true; };
  // Quien no ve lo esperado cuenta su caja a ciegas: por eso tampoco ve cuánto hay en cada lugar
  C.veEsperado = function (quien) { var m = C.miembro(quien || E.sesion.persona); return !m || C.puede(m.rol, 'ver-esperado') || !!C.regla('cajero-esperado'); };
  // Cuánto hay en cada caja, en Yape y en el banco: lo ve quien ve lo esperado al contar, o quien ve costo y
  // ganancia (el contador, que no abre ni cierra caja). Por decidir si esto merece su propio permiso.
  C.veSaldos = function () { return C.veEsperado() || C.yoPuedo('ver-ganancia'); };
  // Registrar una compra o una importación es ingresar mercadería: lo hace quien tiene ese permiso (compras.js)
  C.puedeComprar = function () { return !D.permisoComprar || C.yoPuedo(D.permisoComprar); };
  // Lo que el negocio debe a sus proveedores lo ve quien tiene el permiso de la pantalla de pagos
  C.vePagos = function () { return !D.permisosPagos || C.yoPuedo(D.permisosPagos.ver); };
  /* El permiso de cada acción y de cada pantalla: lo dicen D.permisosAcciones y D.permisosRutas.
     Aquí se pregunta en un solo sitio, y nunca por el rol: al dibujar (el botón no sale), al
     abrir un menú (la fila no sale), al hacer clic (no se ejecuta y se dice por qué) y al
     entrar a una pantalla (candado). */
  C.cumple = function (pide) {
    if (!pide) return true;
    if (typeof pide === 'string') return C.yoPuedo(pide);
    if (pide.accion) return C.cumple(D.permisosAcciones[pide.accion]);
    if (pide.alguno) return pide.alguno.some(function (p) { return C.yoPuedo(p); });
    if (!C.yoPuedo(pide.permiso)) return false;
    var m = C.miembro(C.E.sesion.persona);
    return !pide.negocio || (!!m && C.rol(m.rol).ambito === 'negocio');
  };
  C.puedeAccion = function (accion) { return C.cumple((D.permisosAcciones || {})[accion]); };
  // Quién lo hace, en una frase. Con «alguno» nombra todos los permisos que sirven: «A», «B» o «C»
  C.textoSinPermiso = function (pide) {
    while (pide && pide.accion) pide = D.permisosAcciones[pide.accion];
    var ids = !pide ? [] : typeof pide === 'string' ? [pide] : pide.alguno ? pide.alguno : [pide.permiso];
    var ts = ids.map(function (id) { var d = C.permisoDef(id); return d ? '«' + d.t + '»' : ''; })
      .filter(function (t, i, l) { return t && l.indexOf(t) === i; });
    if (!ts.length) return 'Lo hace quien tiene el permiso para esto.';
    var lista = ts.length > 1 ? ts.slice(0, -1).join(', ') + ' o ' + ts[ts.length - 1] : ts[0];
    return 'Lo hace quien tiene el permiso ' + lista + (pide && pide.negocio ? ' en todo el negocio' : '') + '.';
  };
  C.rutaSinPermiso = function (h) {
    var R = D.permisosRutas || {};
    var k = Object.keys(R).find(function (r) { return r === h || (r.slice(-1) === '-' && h.indexOf(r) === 0); });
    return k && !C.cumple(R[k].pide) ? R[k] : null;
  };
  // La pantalla de lo que el rol no trae. «o»: titulo, activo, volver, texto y boton, como en D.permisosRutas
  C.pantallaSinPermiso = function (pide, o) {
    o = o || {};
    C.pantalla({ titulo: o.titulo || 'No está en su rol', activo: o.activo, html: '<div class="pagina">' +
      C.encabezado({ volver: o.volver, titulo: o.titulo || 'No está en su rol', sinAyuda: true }) +
      '<div class="tarjeta-plana">' + C.vacio({ icono: 'lock', titulo: 'Esto no está en su rol', texto: e(C.textoSinPermiso(pide)) + (o.texto ? ' ' + e(o.texto) : ''),
        boton: o.boton ? '<a class="btn btn-2" href="#' + e(o.boton[0]) + '">' + e(o.boton[1]) + '</a>' : '' }) + '</div></div>' });
  };
  C.permisoDef = function (id) {
    for (var g = 0; g < D.permisos.length; g++) for (var i = 0; i < D.permisos[g].items.length; i++) if (D.permisos[g].items[i].id === id) return D.permisos[g].items[i];
    return null;
  };
  // Cuántas personas activas tienen un rol imprescindible, sin contar a una
  C.imprescindibles = function (salvo) {
    return E.equipo.filter(function (m) { return m.id !== salvo && m.situacion === 'activa' && C.rol(m.rol).imprescindible; }).length;
  };
  // Quién puede autorizar en una sede: activo, con un rol que autoriza y que trabaja ahí
  // «permiso»: el que hace falta para autorizar eso; si no se dice, el de autorizar con PIN
  C.autorizadores = function (sede, quien, permiso) {
    return E.equipo.filter(function (m) {
      return m.situacion === 'activa' && C.puede(m.rol, permiso || 'autorizar') && m.id !== quien && (m.sedes === 'todas' || m.sedes.indexOf(sede) >= 0);
    });
  };

  /* ---------- Las reglas de la tienda (RF-REG-01) ---------- */
  C.reglaDef = function (id) {
    for (var g = 0; g < D.reglas.length; g++) for (var i = 0; i < D.reglas[g].items.length; i++) if (D.reglas[g].items[i].id === id) return D.reglas[g].items[i];
    return null;
  };
  C.regla = function (id) { var r = E.reglas && E.reglas[id]; return r ? r.valor : (C.reglaDef(id) || {}).fabrica; };
  // Una zona suma sus reglas a un grupo de «Reglas de su tienda», sin repetirlas. El grupo que no existe va al final
  C.sumarReglas = function (grupo, items) {
    var g = D.reglas.find(function (x) { return x.grupo === grupo; });
    if (!g) { g = { grupo: grupo, items: [] }; D.reglas.push(g); }
    items.forEach(function (it) { if (!g.items.some(function (y) { return y.id === it.id; })) g.items.push(it); });
  };
  /* EX-27 (9-dic-2026): el PIN viene apagado de fábrica, como toda traba, y el dueño lo prende en «Reglas de su tienda»,
     en el grupo «El PIN».
     «para»: 'vende' (cambiar quién vende), 'autoriza' (quien autoriza lo que pide una regla) o 'asistencia'. Sin PIN se
     toca el nombre y basta; lo hecho queda igual a nombre de quien se tocó */
  C.conPin = function (para) { return C.regla('pin-' + para) !== false; };
  // Lo que hace quien autoriza, dicho con PIN o sin él, para ponerlo dentro de una frase
  C.ponePin = function () { return C.conPin('autoriza') ? 'pone su PIN' : 'da su visto bueno'; };
  C.elPin = function () { return C.conPin('autoriza') ? 'el PIN' : 'el visto bueno'; };
  // Una opción de regla que dice «Con el PIN del encargado» trae, en su tercer lugar, cómo se dice sin PIN
  C.textoOpcion = function (o) { return o[2] && !C.conPin('autoriza') ? o[2] : o[1]; };
  C.textoRegla = function (def, valor) {
    if (def.tipo === 'monto') return C.soles(valor);
    if (def.tipo === 'pct') return C.pct(valor);
    if (def.tipo === 'dias') return C.cuenta(valor, 'día', 'días');
    if (def.tipo === 'si-no') return valor ? 'Sí' : 'No';
    var o = (def.opciones || []).find(function (x) { return x[0] === valor; });
    return o ? C.textoOpcion(o) : String(valor);
  };
  // El tope de descuento de un rol, si la tienda le fijó uno en sus reglas
  C.topeDescuento = function (rolId) { var t = C.regla('tope-' + rolId); return t == null ? null : t; };
  // Cómo vende el negocio: con comprobante electrónico, con talonario o sin RUC
  C.modoVenta = function () { return (E.pdv && E.pdv.modo) || 'electronica'; };
  // Quienes pueden vender hoy: activos y con un rol que vende
  C.vendedores = function () { return D.personas.filter(function (p) { var m = C.miembro(p.id); return m && m.situacion === 'activa' && C.puede(m.rol, 'vender'); }); };
  C.leDeben = function () {
    var ventas = E.ventas.filter(function (v) { return C.porCobrar(v) > 0; });
    var clientes = {};
    ventas.forEach(function (v) { clientes[v.cliente] = 1; });
    return { monto: ventas.reduce(function (a, v) { return a + C.porCobrar(v); }, 0), ventas: ventas, clientes: Object.keys(clientes).length,
      vencido: ventas.filter(function (v) { return v.vence && C.diasHasta(v.vence) < 0; }).reduce(function (a, v) { return a + C.porCobrar(v); }, 0) };
  };
  C.debe = function () {
    var compras = E.compras.filter(function (c) { return C.porPagar(c) > 0; });
    var provs = {};
    compras.forEach(function (c) { provs[c.prov] = 1; });
    return { monto: compras.reduce(function (a, c) { return a + C.porPagar(c); }, 0), compras: compras, proveedores: Object.keys(provs).length };
  };

  /* ---------- Piezas de pantalla que se repiten ---------- */
  C.casilla = function (attrs, etiqueta) {
    return '<label class="casilla"><input type="checkbox" ' + (attrs || '') + '><span></span><span class="oculto">' + e(etiqueta || 'Elegir') + '</span></label>';
  };
  C.muestra = function (hex, cls) { return '<span class="muestra ' + (cls || '') + '" style="background:' + e(hex) + '"></span>'; };
  C.valorHTML = function (aid, vid) {
    var v = C.valor(aid, vid), a = C.atributo(aid);
    return (a && a.tipo === 'color' && v.hex ? C.muestra(v.hex) : '') + e(v.nombre);
  };
  C.encabezado = function (o) {
    /* Los botones van en el renglón del título y la bajada ocupa todo el ancho debajo.
       Orden de los botones: los secundarios, el «…» y al final el ámbar.
       «Cómo se usa» sale solo si la pantalla tiene su ayuda (D.ayudaPantallas): arriba a la derecha,
       en el renglón de «volver», para no quitarle ancho al título ni a los botones. «sinAyuda»: no lo pone. */
    var ayuda = o.sinAyuda || !C.botonAyuda ? '' : C.botonAyuda();
    return '<header class="enc' + (ayuda ? ' enc-con-ayuda' + (o.volver ? ' enc-con-volver' : '') + (o.acciones ? ' enc-con-acciones' : '') : '') + '">' +
      (o.volver ? '<a class="volver enc__volver" href="#' + o.volver[0] + '">' + C.ic('arrow-left', 'ic-16') + e(o.volver[1]) + '</a>' : '') + ayuda +
      '<h1 tabindex="-1">' + (o.tituloHTML || e(o.titulo)) + '</h1>' +
      (o.acciones ? '<div class="enc__acciones">' + o.acciones + '</div>' : '') +
      (o.bajada ? '<p class="bajada enc__bajada">' + o.bajada + '</p>' : '') + '</header>';
  };
  C.pestanas = function (grupo, items, activa) {
    return '<div class="pestanas" role="tablist" data-grupo="' + grupo + '">' + items.map(function (it) {
      return '<button role="tab" id="tab-' + grupo + '-' + it[0] + '" aria-selected="' + (it[0] === activa) + '" data-accion="pestana" data-grupo="' + grupo + '" data-valor="' + it[0] + '">' + e(it[1]) + '</button>';
    }).join('') + '<span class="marca-pestana" aria-hidden="true"></span></div>';
  };
  C.moverMarcas = function (raiz, sinTransicion) {
    (raiz || document).querySelectorAll('.pestanas').forEach(function (t) {
      var sel = t.querySelector('[aria-selected="true"]'), m = t.querySelector('.marca-pestana');
      if (!sel || !m) return;
      if (sinTransicion) m.style.transition = 'none';
      m.style.transform = 'translateX(' + sel.offsetLeft + 'px) scaleX(' + sel.offsetWidth / 100 + ')';
      if (sinTransicion) requestAnimationFrame(function () { m.style.transition = ''; });
    });
  };
  C.vacio = function (o) {
    return '<div class="vacio"><span class="vacio__ico">' + C.ic(o.icono || 'info', 'ic-28') + '</span><h2>' + e(o.titulo) + '</h2>' +
      (o.texto ? '<p>' + o.texto + '</p>' : '') + (o.boton || '') + '</div>';
  };

  /* ---------- La ruta ---------- */
  C.rutas = {};
  C.patrones = [];
  C.ruta = function (nombre, fn) { if (nombre instanceof RegExp) C.patrones.push([nombre, fn]); else C.rutas[nombre] = fn; };
  C.acciones = {};
  C.alSalir = null;
  C.tecla = null;
  C.ir = function (h) { if (location.hash === '#' + h) C.resolver(); else location.hash = h; };
  C.actual = function () { return decodeURIComponent(location.hash.slice(1)) || 'entrar'; };
  C.resolver = function () {
    if (typeof C.alSalir === 'function') { try { C.alSalir(); } catch (err) { /* nada */ } }
    C.alSalir = null; C.tecla = null;
    C.cerrarTodo();
    // Su pantalla a su gusto: la letra y los montos tapados de quien entró (cada persona tiene los suyos)
    if (C.aplicarPreferencias) C.aplicarPreferencias(false);
    var h = C.actual(), fn = C.rutas[h], arg;
    if (!fn) {
      for (var i = 0; i < C.patrones.length; i++) {
        var m = h.match(C.patrones[i][0]);
        if (m) { fn = C.patrones[i][1]; arg = m[1]; break; }
      }
    }
    // Primero el plan: si no trae la pantalla, decir «módulo apagado» invitaría a prender algo que Módulos no
    // lista (solo trae lo del plan). Después el módulo y al final el rol
    var sin = fn ? C.rutaSinPlan(h) : null;
    var apagado = fn && !sin ? C.moduloApagado(h) : null, sinPermiso = fn && !sin && !apagado ? C.rutaSinPermiso(h) : null;
    if (sin) C.pantallaSinPlan(sin, h); else if (apagado) C.pantallaModuloApagado(apagado, h); else if (sinPermiso) C.pantallaSinPermiso(sinPermiso.pide, sinPermiso); else (fn || C.rutas['no-existe'])(arg);
    var cont = document.getElementById('contenido');
    if (cont) cont.scrollTop = 0;
    C.moverMarcas(document, true);
    var foco = document.querySelector('[data-foco]') || document.querySelector('#app h1');
    if (foco) foco.focus({ preventScroll: true });
  };

  /* ---------- El armazón ---------- */
  var app = function () { return document.getElementById('app'); };
  function logo(clase) {
    return '<img class="logo-claro ' + (clase || '') + '" src="' + C.MARCA + 'logo/coddvisor-isotipo.svg" alt="">' +
      '<img class="logo-oscuro ' + (clase || '') + '" src="' + C.MARCA + 'logo/coddvisor-isotipo-fondo-oscuro.svg" alt="">';
  }
  C.logo = logo;
  C.logotipo = function (clase) {
    return '<img class="logo-claro ' + (clase || '') + '" src="' + C.MARCA + 'logo/coddvisor-logotipo-horizontal.svg" alt="Coddvisor">' +
      '<img class="logo-oscuro ' + (clase || '') + '" src="' + C.MARCA + 'logo/coddvisor-logotipo-horizontal-fondo-oscuro.svg" alt="Coddvisor">';
  };
  /* El menú, en dos niveles como máximo. Un grupo se abre solo cuando una de sus pantallas
     está a la vista, y la persona lo abre o lo cierra. Una pantalla que todavía no existe
     no sale. «de»: con qué empiezan las rutas de sus fichas, para marcarlo también en ellas. */
  var NAV = [
    { h: 'inicio', i: 'house', t: 'Inicio' },
    { g: 'ventas', i: 'store', t: 'Ventas', abierto: true, sub: [
      { h: 'venta-nueva', i: 'store', t: 'Punto de venta', pide: 'vender' }, { h: 'ventas', i: 'receipt', t: 'Ventas hechas' },
      { h: 'cotizaciones', de: 'cotizacion-', i: 'sheet', t: 'Cotizaciones' },
      { h: 'separaciones', de: 'separacion-', i: 'hand-coins', t: 'Separaciones' }, { h: 'vales', de: 'vale-', i: 'credit-card', t: 'Vales' },
      { h: 'pedidos', de: 'pedido-', i: 'inbox', t: 'Pedidos' }, { h: 'comprobantes', de: 'nota-', i: 'file-text', t: 'Comprobantes' }] },
    { g: 'compras', i: 'shopping-bag', t: 'Compras', sub: [
      { h: 'compras', i: 'shopping-bag', t: 'Compras hechas' }, { h: 'ordenes-compra', de: 'oc-', i: 'package-check', t: 'Órdenes de compra' },
      { h: 'pedidos-internos', de: 'pedido-interno-', i: 'inbox', t: 'Pedidos de su equipo' },
      { h: 'reposicion', i: 'trending-up', t: 'Reposición' },
      // Lo que debe a sus proveedores está en Dinero, «Usted debe»: un solo lugar para pagar (EX-22)
      { h: 'confeccion', de: 'orden-', i: 'shirt', t: 'Confección' }, { h: 'consignaciones', de: 'consignacion-', i: 'box', t: 'Consignación' }] },
    /* Cada grupo es un solo trabajo y su nombre lo dice (EX-25, 9-dic-2026, a pedido de la fundadora). Productos
       es lo que vende; Inventario, dónde está su mercadería y cómo se mueve. Antes Productos llevaba las dos
       cosas y llegó a diez filas. La guía de remisión va con los traslados: acompaña a la mercadería cuando
       sale, a otra sede, a un cliente, al proveedor o a una feria */
    { g: 'productos', i: 'package', t: 'Productos', sub: [
      { h: 'productos', i: 'layers', t: 'Catálogo' }, { h: 'atributos', i: 'sliders', t: 'Atributos' },
      { h: 'promociones', de: 'promocion-', i: 'tag', t: 'Promociones' }, { h: 'etiquetas', de: 'etiqueta-', i: 'barcode', t: 'Etiquetas', claves: 'diseño de etiqueta tamaño de etiqueta' }] },
    { g: 'inventario', i: 'warehouse', t: 'Inventario', sub: [
      { h: 'conteos', de: 'conteo-', i: 'calculator', t: 'Conteos' }, { h: 'stock-ajustes', i: 'history', t: 'Ajustes de stock', claves: 'por aprobar resueltos' },
      { h: 'movimientos', i: 'list', t: 'Movimientos de stock' },
      { h: 'traslados', de: 'traslado-', i: 'arrow-down-up', t: 'Traslados' },
      { h: 'guias', de: 'guia-', i: 'truck', t: 'Guías de remisión' }, { h: 'vehiculos', i: 'car', t: 'Vehículos y conductores' }] },
    { g: 'canales', i: 'send', t: 'Canales', sub: [
      { h: 'canales', i: 'message', t: 'WhatsApp e Instagram' }, { h: 'tienda-en-linea', i: 'store', t: 'Tienda en línea' },
      { h: 'ferias', de: 'feria-', i: 'map-pin', t: 'Ferias' }] },
    { g: 'clientes', i: 'users', t: 'Clientes', propio: true, sub: [
      { h: 'clientes', i: 'users', t: 'Clientes y proveedores' },
      // El nombre dice con qué premia hoy el negocio (fidelidad.js): «Programa de puntos» o «Tarjeta de sellos»
      { h: 'puntos', i: 'ticket', get t() { return C.modoFidelidad && C.modoFidelidad() === 'sellos' ? 'Tarjeta de sellos' : 'Programa de puntos'; } },
      { h: 'campanas', de: 'campana-', i: 'send', t: 'Campañas' }] },
    /* Dinero: una fila por cada cosa. Antes «Cobros y pagos» y «Cajas y su dinero» abrían la misma pantalla con
       tres pestañas: dos caminos y tres nombres para un solo lugar. Ninguna pestaña lleva a otra fila del menú
       (EX-22, 8-dic-2026, a pedido de la fundadora). «puede»: la fila sale solo si quien mira ve esa lista.
       «cede»: la fila le da su lugar a esa otra pantalla cuando se abre. Así «Usted debe» es una sola: la sencilla,
       o la completa cuando el plan la trae */
    { g: 'dinero', i: 'wallet', t: 'Dinero', sub: [
      { h: 'cobros', de: 'cobros-deben', i: 'arrow-down-left', t: 'Le deben', claves: 'cobros cobrar deudas clientes', puede: function () { return !C.veSensible || C.veSensible('deuda'); } },
      { h: 'cobros-debe', i: 'arrow-up-right', t: 'Usted debe', claves: 'pagos pagar proveedores deudas', cede: 'pagos-proveedores', puede: function () { return C.vePagos(); } },
      { h: 'pagos-proveedores', i: 'arrow-up-right', t: 'Usted debe', claves: 'pagos a proveedores pagar deudas programados constancias', puede: function () { return C.vePagos(); } },
      { h: 'cobros-dinero', i: 'landmark', t: 'Cajas y su dinero', claves: 'caja abrir cerrar efectivo yape banco su dinero pasar' }, { h: 'gastos', i: 'banknote', t: 'Gastos' }, { h: 'flujo-de-caja', i: 'trending-up', t: 'Flujo de caja' },
      { h: 'bancos', de: 'conciliacion-', i: 'credit-card', t: 'Bancos y conciliación' }] },
    /* Reportes: cada fila es su pantalla, sin pestañas que lleven a las otras (EX-22). Quien no ve los reportes de
       la tienda ve solo su turno: una fila, con ese nombre, y no dos que abren lo mismo */
    { g: 'reportes', i: 'chart', t: 'Reportes', sub: [
      { h: 'reportes', i: 'chart', t: 'Ventas y ganancia', claves: 'reportes', pide: 'reportes' },
      { h: 'reportes-dia', i: 'calendar', get t() { return C.yoPuedo('reportes') ? 'El día, caja por caja' : 'Su turno'; } },
      { h: 'reportes-inventario', i: 'package', t: 'Inventario' }, { h: 'reportes-compras', i: 'shopping-bag', t: 'Compras' },
      { h: 'reportes-clientes', i: 'users', t: 'Clientes' }, { h: 'metas', i: 'trending-up', t: 'Metas de venta' },
      { h: 'comisiones', i: 'hand-coins', t: 'Comisiones' },
      { h: 'reportes-asientos', i: 'sheet', t: 'Asientos para su contador', puede: function () { return C.yoPuedo('reportes') && C.yoPuedo('ver-ganancia'); } }] },
    /* Su gente, en un solo lugar: quién entra al sistema y qué puede hacer, y el control de su
       personal. «pide»: la fila sale solo para quien cumple ese permiso. «propio»: si al grupo le
       queda una sola fila, sale con el nombre de esa fila y no con el del grupo. */
    { g: 'personal', i: 'user', t: 'Personal', propio: true, sub: [
      { h: 'equipo', de: 'persona-', i: 'users', t: 'Su equipo' }, { h: 'roles', i: 'key-round', t: 'Roles y permisos', pide: 'equipo' },
      { h: 'personal', de: 'trabajador-', i: 'user', t: 'Trabajadores' }, { h: 'asistencia', i: 'clock', t: 'Asistencia' }, { h: 'horarios', i: 'calendar', t: 'Horarios' },
      { h: 'vacaciones', i: 'calendar-clock', t: 'Vacaciones y permisos' }, { h: 'adelantos', i: 'hand-coins', t: 'Adelantos y préstamos' },
      { h: 'contratos', de: 'contrato-', i: 'file-text', get t() { return C.veContratos && !C.veContratos() ? 'Mi contrato' : 'Contratos'; } }, { h: 'planilla', de: 'planilla-', i: 'banknote', t: 'Planilla' }] },
    { g: 'control', i: 'shield-check', t: 'Control', propio: true, sub: [
      { h: 'aprobaciones', i: 'circle-check', t: 'Aprobaciones' }, { h: 'bitacora', i: 'history', t: 'Historial de cambios' },
      { h: 'reclamos', de: 'reclamo-', i: 'message', t: 'Libro de Reclamaciones' }, { h: 'vencimientos', i: 'calendar-clock', t: 'Vencimientos' }] }
  ];
  C.NAV = NAV;
  /* La vista del menú (propuesta del 11-dic-2026, a pedido de la fundadora). Las tres vistas traen las mismas
     funciones: cambia cuántas filas y grupos muestra el menú. Lo que una vista no muestra se abre igual desde el
     buscador o con un enlace, y «Ver todas las opciones» pasa a la completa. La vista es un dato del negocio; la que
     viene de fábrica sale de su régimen (D.vistaPorRegimen). Se pregunta por la vista, nunca por el régimen. */
  function filaDe(h) { var r = null; NAV.forEach(function (x) { (x.sub || [x]).forEach(function (y) { if (!r && y.h === h) r = y; }); }); return r; }
  // Una fila con otro nombre en esta vista: hereda todo lo demás, también lo que se calcula al leerla
  function conNombre(y, t) { if (!t) return y; var o = Object.create(y); Object.defineProperty(o, 't', { value: t }); return o; }
  C.vistaRecomendada = function (regimen) {
    var r = regimen || C.E.negocioDatos.regimen, x = D.vistaPorRegimen.find(function (v) { return v[0] === r; });
    return x ? x[1] : D.vistaSinRegimen;
  };
  C.vista = function () {
    var id = C.E.negocioDatos.vista || C.vistaRecomendada();
    return D.vistas.find(function (v) { return v.id === id; }) || D.vistas.find(function (v) { return !v.filas && !v.grupos; });
  };
  var vistasArmadas = {};
  // El menú de la vista de hoy, armado con las mismas filas de NAV. Sin «filas» ni «grupos», es NAV tal cual
  function navV() {
    var v = C.vista();
    if (!v.filas && !v.grupos) return NAV;
    if (vistasArmadas[v.id]) return vistasArmadas[v.id];
    var out = [NAV[0]];
    if (v.filas) v.filas.forEach(function (f) { var y = filaDe(f[0]); if (y) out.push(conNombre(y, f[1])); });
    else v.grupos.forEach(function (g) { out.push({ g: g.id, i: g.i, t: g.t, abierto: !!g.abierto, propio: !!g.propio, sub: g.filas.map(filaDe).filter(Boolean) }); });
    return (vistasArmadas[v.id] = out);
  }
  C.navVista = navV;
  // Cambiar la vista del negocio, con su Deshacer. Lo cambia quien administra (Ajustes, «Cómo se ve su menú»)
  C.ponerVista = function (id) {
    var nd = C.E.negocioDatos, antes = nd.vista, v = D.vistas.find(function (x) { return x.id === id; });
    if (!v || !C.yoPuedo('ajustes')) return;
    nd.vista = id; C.guardar(); C.resolver();
    C.aviso('Su menú ahora se ve ' + v.t.toLowerCase() + '. Todo lo demás sigue igual.', { icono: 'grid', boton: 'Deshacer',
      fn: function () { if (antes) nd.vista = antes; else delete nd.vista; C.guardar(); C.resolver(); } });
  };
  var navMarcada = '';
  // Una pantalla existe si tiene su ruta, con nombre o por patrón («cobros-dinero»)
  C.existeRuta = function (h) { return !!C.rutas[h] || C.patrones.some(function (p) { return p[0].test(h); }); };
  /* Una fila del menú sale si su pantalla existe, su plan la trae, su módulo está prendido y el rol
     la puede abrir. Lo que el plan no trae no aparece: ni fila, ni candado. Los planes se comparan en
     un solo lugar, Ajustes, «Su plan» (cambio del 8-dic-2026, a pedido de la fundadora). */
  function existe(h) { return C.existeRuta(h) && !C.rutaSinPlan(h) && !C.moduloApagado(h) && !C.rutaSinPermiso(h); }
  function sale(y) { return existe(y.h) && (!y.pide || C.cumple(y.pide)) && (!y.puede || y.puede()) && !(y.cede && existe(y.cede)); }
  // Para todas las pantallas: si quien mira puede abrir una ruta. Lo que no se abre no se ofrece
  C.abre = existe;
  // Las filas que el menú le muestra hoy a quien mira, con su nombre y su grupo. La prueba «cm» revisa con ellas
  // que cada lugar tenga un solo camino y un solo nombre (EX-22)
  C.filasMenu = function () {
    var l = [];
    navV().forEach(function (x) { (x.sub || [x]).forEach(function (y) { if (sale(y)) l.push({ h: y.h, t: y.t, grupo: x.sub ? x.t : '' }); }); });
    return l;
  };
  // Qué entrada del menú es la de esta pantalla: primero su ruta, después lo que la pantalla dice
  function marcada(a) {
    var r = C.actual(), todas = [], porRuta = null, porActivo = null;
    navV().forEach(function (x) { if (x.sub) x.sub.forEach(function (y) { todas.push(y); }); else todas.push(x); });
    // Si dos entradas calzan por el comienzo («pedido-» y «pedido-interno-»), manda la más larga
    todas.forEach(function (x) {
      if (x.h === r || (x.de && r.indexOf(x.de) === 0 && (!porRuta || (porRuta.h !== r && x.de.length > (porRuta.de || '').length)))) porRuta = x;
      if (!porActivo && x.h === a) porActivo = x;
    });
    if (porRuta) return porRuta.h;
    if (porActivo) return porActivo.h;
    var g = navV().find(function (x) { return x.g === a; });
    return g ? g.sub[0].h : '';
  }
  // La primera pantalla de un grupo que su rol abre (la pestaña del celular lleva ahí)
  function primeraDe(g) {
    var nv = navV(), x = nv.find(function (n) { return n.g === g; }), s = x && x.sub.filter(sale)[0];
    if (s) return s.h;
    // En una vista sin ese grupo: la primera fila suya del menú completo que esta vista muestra
    var deNav = NAV.find(function (n) { return n.g === g; }), sueltas = nv.filter(function (n) { return !n.sub && sale(n); }).map(function (n) { return n.h; });
    var y = deNav && deNav.sub.find(function (r) { return sueltas.indexOf(r.h) >= 0; });
    return y ? y.h : g;
  }
  // El grupo del menú al que pertenece una entrada
  function grupoDe(h) { var g = navV().find(function (x) { return x.sub && x.sub.some(function (y) { return y.h === h; }); }); return g ? g.g : ''; }
  // En una vista que no es la completa, el pie del menú ofrece verlo todo a quien administra el negocio
  function verTodas(clase) {
    var v = C.vista();
    if ((!v.filas && !v.grupos) || !C.yoPuedo('ajustes')) return '';
    return '<button class="' + clase + '" data-accion="vista-todas" title="Ver todas las opciones">' + C.ic('grid') + '<span>Ver todas las opciones</span></button>';
  }
  C.verTodas = verTodas;
  function navItem(href, icono, texto, activo) {
    return '<a href="#' + href + '"' + (activo ? ' aria-current="page"' : '') + ' title="' + e(texto) + '">' + C.ic(icono) + '<span>' + e(texto) + '</span></a>';
  }
  C.pantalla = function (o) {
    document.title = 'Coddvisor | ' + o.titulo;
    var a = o.activo || '', neg = C.negocio(), per = C.persona(E.sesion.persona), sede = C.sede(E.sesion.sede);
    // El pie nombra el rol de quien está usando el sistema en este negocio, no el de la cuenta
    var yo = C.miembro(per.id), miRol = yo ? C.nombreRol(yo.rol, yo.id) : neg.rol;
    var m = marcada(a), pref = E.pref.nav || {};
    navMarcada = m;
    // La barra del celular marca dónde está usted, como este menú: la pestaña del grupo de la fila marcada (EX-26)
    // En una vista sin grupos, la pestaña marca su propia pantalla
    var pest = [['inicio', 'house', 'Inicio', m === 'inicio'], [primeraDe('ventas'), 'store', 'Ventas', grupoDe(m) === 'ventas' || m === primeraDe('ventas')],
      [primeraDe('compras'), 'shopping-bag', 'Compras', grupoDe(m) === 'compras' || m === primeraDe('compras')], ['productos', 'package', 'Productos', grupoDe(m) === 'productos' || m === 'productos']];
    var nv = navV(), enOtro = nv.some(function (x) { return x.sub && x.sub.some(function (y) { return y.h === m; }); });
    var nav = nv.map(function (x) {
      if (!x.sub) return sale(x) ? navItem(x.h, x.i, x.t, m === x.h) : '';
      var sub = x.sub.filter(sale);
      if (!sub.length) return '';
      if (sub.length === 1) return x.propio ? navItem(sub[0].h, sub[0].i, sub[0].t, m === sub[0].h) : navItem(sub[0].h, x.i, x.t, m === sub[0].h);
      var dentro = sub.some(function (y) { return y.h === m; });
      // Un grupo se abre solo si la pantalla que se ve es suya. El que viene abierto de fábrica
      // cede su lugar cuando la pantalla es de otro grupo: así el menú no crece más que la ventana.
      var abierto = dentro || (pref[x.g] != null ? pref[x.g] : !!x.abierto && !enOtro);
      return '<button class="nav-grupo' + (dentro ? ' dentro' : '') + '" data-accion="nav-grupo" data-id="' + x.g + '" aria-expanded="' + abierto + '" title="' + e(x.t) + '">' + C.ic(x.i) + '<span>' + e(x.t) + '</span>' + C.ic('chevron-down', 'ic-16 chev') + '</button>' +
        (abierto ? '<div class="sub">' + sub.map(function (y) { return navItem(y.h, y.i, y.t, m === y.h); }).join('') + '</div>' : '');
    }).join('');
    var html =
      '<div class="shell">' +
      '<aside class="lateral" aria-label="Menú principal">' +
        '<button class="negocio" data-accion="menu-negocio" aria-haspopup="menu" title="' + e(neg.nombre) + '">' +
          '<span class="negocio__logo">' + logo() + '</span>' +
          '<span class="negocio__texto"><b>' + e(neg.nombre) + '</b><span>Sede ' + e(sede.nombre) + '</span></span>' + C.ic('chevron-down', 'ic-16 chev') +
        '</button>' +
        '<nav class="nav nav-principal" aria-label="Secciones">' + nav + verTodas('nav-grupo nav-todas') + '</nav>' +
        '<div class="lateral__pie nav">' +
          navItem('ajustes', 'settings', 'Ajustes', a === 'ajustes') +
          navItem('ayuda', 'help', 'Ayuda', a === 'ayuda') +
          '<button class="negocio persona" data-accion="menu-persona" aria-haspopup="menu" title="' + e(per.nombre) + '"><span class="avatar">' + e(per.iniciales) + '</span>' +
          '<span class="negocio__texto"><b>' + e(per.nombre) + '</b><span>' + e(miRol) + '</span></span></button>' +
        '</div>' +
      '</aside>' +
      '<header class="barra">' +
        '<button class="barra__marca negocio" data-accion="menu-negocio" aria-haspopup="menu" style="min-height:44px;padding:0">' + logo() + '<span><b class="peso">' + e(neg.nombre) + '</b><small>Sede ' + e(sede.nombre) + '</small></span></button>' +
        '<button class="buscar" data-accion="paleta" aria-label="Buscar productos, ventas o acciones">' + C.ic('search') + '<span>Buscar productos, ventas o acciones</span><kbd>Ctrl K</kbd></button>' +
        // «Crear» solo se ofrece a quien puede crear algo: quien solo lee no ve un menú vacío
        '<div class="barra__fin">' + (C.botonMontos ? C.botonMontos('btn btn-2 barra__montos') : '') + (C.yoPuedo('vender') || C.puedeComprar() || C.yoPuedo('productos') ? '<button class="btn btn-2" data-accion="menu-crear" aria-haspopup="menu" aria-label="Crear">' + C.ic('plus') + '<span>Crear</span></button>' : '') + '</div>' +
      '</header>' +
      '<main class="contenido" id="contenido">' + o.html + '</main>' +
      '<nav class="pestanas-celular" aria-label="Secciones">' +
        pest.map(function (p) { return tab(p[0], p[1], p[2], p[3]); }).join('') +
        // Lo que no tiene su pestaña se abre desde «Más», y entonces se marca «Más»: siempre hay una marcada (EX-26).
        // Es «true» y no «page» porque «Más» abre un panel, no una pantalla
        '<button data-accion="mas-celular"' + (pest.some(function (p) { return p[3]; }) ? '' : ' aria-current="true"') + '>' + C.ic('menu') + '<span>Más</span></button>' +
      '</nav>' +
      '</div>';
    var lat = document.querySelector('#app .nav-principal'), y = lat ? lat.scrollTop : 0;
    app().innerHTML = html;
    var lat2 = document.querySelector('#app .nav-principal'); if (lat2) lat2.scrollTop = y;
    // La fila de la pantalla que se ve siempre queda a la vista en el menú
    var fila = lat2 && lat2.querySelector('[aria-current="page"]');
    if (fila) {
      var rf = enMarco(fila), rl = enMarco(lat2);
      if (rf.bottom > rl.bottom) lat2.scrollTop += rf.bottom - rl.bottom + 8; else if (rf.top < rl.top) lat2.scrollTop -= rl.top - rf.top + 8;
    }
    if (o.alMontar) o.alMontar(app());
    function tab(h, i, t, act) { return '<a href="#' + h + '"' + (act ? ' aria-current="page"' : '') + '>' + C.ic(i) + '<span>' + e(t) + '</span></a>'; }
  };
  /* Una pantalla que el plan de hoy no trae: dice qué es, desde qué plan viene y cómo probarla.
     Ninguna fila, botón ni enlace lleva aquí: se llega solo con un enlace directo, como un marcador o
     una pantalla de una prueba gratis que terminó. Lo que ya hizo con esa función sigue guardado. */
  C.pantallaSinPlan = function (f, h) {
    if (!f || !f.id) f = C.funcionDeRuta(h);
    if (!f) { (C.rutas[h] || C.rutas['no-existe'])(); return; }
    var plan = C.plan(), con = C.planCon(f.id), puede = C.yoPuedo('ajustes');
    var probar = puede && con.prueba && !(E.pruebasUsadas || {})[con.id] && !C.prueba();
    var precio = con.precio ? ', por ' + C.soles(con.precio.mes) + ' al mes' : '';
    var otras = D.funcionesPlan.filter(function (x) { return x.id !== f.id && con.funciones.indexOf(x.id) >= 0 && !C.tieneFuncion(x.id); });
    C.pantalla({ titulo: f.t, activo: h, html: '<div class="pagina pagina-estrecha">' +
      C.encabezado({ titulo: f.t, sinAyuda: true }) +
      '<div class="tarjeta sin-plan">' +
        '<span class="sin-plan__ico">' + C.ic('lock', 'ic-28') + '</span>' +
        '<h2>Esto viene con el plan ' + e(con.nombre) + '</h2>' +
        '<p class="medio">' + e(f.d || '') + '</p>' +
        '<p class="suave">Hoy tiene el plan ' + e(plan.nombre) + '. El plan ' + e(con.nombre) + ' lo trae' + precio + '.' +
          // Cada nombre, en minúscula dentro de la frase, salvo «WhatsApp», «SUNAT» o un nombre propio (C.enFrase)
          (otras.length ? ' También le suma: ' + otras.map(function (x) { return e(C.enFrase(x)); }).join('; ') + '.' : '') + '</p>' +
        (puede
          ? '<div class="botones">' +
              (probar ? '<button class="btn btn-principal" data-accion="plan-probar" data-id="' + con.id + '" data-volver="' + e(h) + '">' + C.ic('layers') + 'Probarlo ' + con.prueba + ' días gratis</button>' : '') +
              '<a class="btn ' + (probar ? 'btn-2' : 'btn-principal') + '" href="#ajustes-plan-cambiar">Ver los planes</a></div>'
          : '<p class="aviso info">' + C.ic('info') + '<span>El plan lo cambia quien administra el negocio. Pídale que lo revise en Ajustes, «Su plan».</span></p>') +
      '</div></div>' });
  };
  // Una pantalla de un módulo que el dueño apagó: dice qué es y cómo prenderlo. Nada se borró.
  C.pantallaModuloApagado = function (m, h) {
    var puede = C.yoPuedo('ajustes');
    C.pantalla({ titulo: m.t, activo: 'ajustes', html: '<div class="pagina pagina-estrecha">' + C.encabezado({ titulo: m.t, sinAyuda: true }) +
      '<div class="tarjeta-plana">' + C.vacio({ icono: 'ban', titulo: 'Este módulo está apagado',
        texto: e(m.d) + ' Lo que ya registró sigue guardado.' + (puede ? '' : ' Lo prende quien administra el negocio, en Ajustes, «Módulos».'),
        boton: puede ? '<button class="btn btn-principal" data-accion="modulo-prender" data-id="' + e(m.id) + '">' + C.ic('check') + 'Prenderlo</button> <a class="btn btn-2" href="#ajustes-modulos">Ver los módulos</a>' : '' }) +
      '</div></div>' });
  };
  C.pantallaSola = function (o) {
    document.title = 'Coddvisor | ' + o.titulo;
    app().innerHTML = o.html;
    if (o.alMontar) o.alMontar(app());
  };

  /* ---------- Capas ---------- */
  var pila = [];
  function capas() { return document.getElementById('capas'); }
  function marco() { return document.getElementById('marco'); }
  /* Cuánto agranda la pantalla el tamaño de letra de la persona (1 si no la agranda). Lo que se mide
     en la ventana (getBoundingClientRect) se divide por esto antes de ponerlo en style.left o top. */
  function escala() {
    var m = marco();
    if (!m) return 1;
    var r = m.getBoundingClientRect().width, w = parseFloat(getComputedStyle(m).width);
    return r > 0 && w > 0 ? r / w : 1;
  }
  C.escala = escala;
  // El lugar de un elemento dentro de la maqueta, en sus medidas: {left, right, top, bottom, width, height}
  function enMarco(el) {
    var z = escala(), m = marco().getBoundingClientRect(), a = el.getBoundingClientRect();
    return { left: (a.left - m.left) / z, right: (a.right - m.left) / z, top: (a.top - m.top) / z, bottom: (a.bottom - m.top) / z,
      width: a.width / z, height: a.height / z, anchoMarco: m.width / z, altoMarco: m.height / z };
  }
  C.enMarco = enMarco;
  C.cerrar = function () {
    var c = pila.pop();
    if (!c) return;
    var quitar = function () { c.nodos.forEach(function (n) { n.remove(); }); };
    quitar();
    if (c.alCerrar) c.alCerrar();
    if (c.foco && document.contains(c.foco)) c.foco.focus({ preventScroll: true });
  };
  C.cerrarTodo = function () { while (pila.length) C.cerrar(); };
  function apilar(nodos, alCerrar) {
    pila.push({ nodos: nodos, alCerrar: alCerrar, foco: document.activeElement });
  }
  function nodo(html) { var t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; }

  /* ---------- Qué significa un dato: un globo al pasar el cursor, al enfocarlo o al tocarlo ----------
     El dato es un botón con data-explica. Hay un solo globo en toda la maqueta. */
  var explicaAncla = null;
  // Arma el texto del globo: {regla:id} se llena con lo que dice hoy esa regla de la tienda
  C.textoExplica = function (t) {
    return String(t).replace(/\{regla:([a-z-]+)\}/g, function (_, id) {
      var x = C.textoRegla(C.reglaDef(id), C.regla(id));
      return /^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]/.test(x) ? x.charAt(0).toLowerCase() + x.slice(1) : x;
    });
  };
  // El botón de un dato con explicación, para ponerlo en una tabla o en una lista
  C.datoExplica = function (texto, explica, clase) {
    return '<button type="button" class="explica-dato ' + (clase || '') + '" data-explica="' + e(C.textoExplica(explica)) + '" aria-describedby="explica">' + e(texto) + '</button>';
  };
  C.mostrarExplica = function (ancla) {
    var g = document.getElementById('explica');
    if (!g) { g = nodo('<div id="explica" class="explica" role="tooltip" hidden></div>'); capas().appendChild(g); }
    g.textContent = ancla.dataset.explica; g.hidden = false; explicaAncla = ancla;
    // Debajo del dato y centrado en él; si no entra abajo, arriba. Medido en la maqueta, aunque esté agrandada
    var a = enMarco(ancla), w = g.offsetWidth, h = g.offsetHeight;
    var left = Math.min(a.anchoMarco - 8 - w, Math.max(8, a.left + a.width / 2 - w / 2));
    var top = a.bottom + 6;
    if (top + h > a.altoMarco - 8) top = Math.max(8, a.top - h - 6);
    g.style.left = left + 'px'; g.style.top = top + 'px';
  };
  C.ocultarExplica = function () { var g = document.getElementById('explica'); if (g) g.hidden = true; explicaAncla = null; };
  function anclaExplica(el) { return el && el.closest ? el.closest('[data-explica]') : null; }
  document.addEventListener('mouseover', function (ev) { var a = anclaExplica(ev.target); if (a && a !== explicaAncla) C.mostrarExplica(a); });
  document.addEventListener('mouseout', function (ev) {
    var a = anclaExplica(ev.target);
    if (a && a === explicaAncla && !a.contains(ev.relatedTarget) && document.activeElement !== a) C.ocultarExplica();
  });
  document.addEventListener('focusin', function (ev) { var a = anclaExplica(ev.target); if (a) C.mostrarExplica(a); });
  document.addEventListener('focusout', function (ev) { if (ev.target === explicaAncla) C.ocultarExplica(); });
  // Al tocarlo en el celular también sale; se va al tocar fuera, al deslizar o con Escape
  document.addEventListener('click', function (ev) { var a = anclaExplica(ev.target); if (a) C.mostrarExplica(a); });
  document.addEventListener('pointerdown', function (ev) { if (explicaAncla && !anclaExplica(ev.target)) C.ocultarExplica(); });
  document.addEventListener('scroll', function () { if (explicaAncla) C.ocultarExplica(); }, true);
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && explicaAncla) C.ocultarExplica(); });
  window.addEventListener('hashchange', function () { C.ocultarExplica(); });
  C.posicionar = function (el, ancla, alinear) {
    // Medido en la maqueta: con la letra agrandada, la ventana y la maqueta no miden lo mismo
    var a = enMarco(ancla);
    var w = el.offsetWidth, h = el.offsetHeight;
    var left = alinear === 'der' ? a.right - w : alinear === 'lado' ? a.right + 8 : a.left;
    var top = alinear === 'lado' ? a.top : a.bottom + 6;
    if (left + w > a.anchoMarco - 8) left = a.anchoMarco - 8 - w;
    if (left < 8) left = 8;
    if (top + h > a.altoMarco - 8) top = Math.max(8, a.top - h - 6);
    el.style.left = left + 'px'; el.style.top = top + 'px';
  };
  // items: [{t, icono, fn, marca}] | '-' | {titulo}
  C.menu = function (ancla, items, alinear) {
    C.cerrarTodo();
    // Una fila con «accion» sale solo si el rol la trae (D.permisosAcciones). No quedan rayas sueltas
    items = items.filter(function (it) { return it === '-' || !it.accion || C.puedeAccion(it.accion); })
      .filter(function (it, i, l) { return it !== '-' || (i > 0 && l[i - 1] !== '-' && !l[i - 1].titulo && l.slice(i + 1).some(function (x) { return x !== '-'; })); });
    if (!items.some(function (it) { return it !== '-' && !it.titulo; })) { C.aviso('Aquí no hay nada que su rol pueda hacer.', { icono: 'lock' }); return; }
    var html = '<div class="menu" role="menu">' + items.map(function (it, i) {
      if (it === '-') return '<hr>';
      if (it.titulo) return '<div class="menu__titulo">' + e(it.titulo) + '</div>';
      return '<button role="menuitem" data-i="' + i + '">' + (it.icono ? C.ic(it.icono) : '') + '<span style="flex:1">' + e(it.t) + '</span>' + (it.marca ? C.ic('check', 'ic-16') : '') + '</button>';
    }).join('') + '</div>';
    var el = nodo(html);
    capas().appendChild(el);
    C.posicionar(el, ancla, alinear);
    ancla.setAttribute('aria-expanded', 'true');
    apilar([el], function () { ancla.setAttribute('aria-expanded', 'false'); });
    el.addEventListener('click', function (ev) {
      var b = ev.target.closest('button[data-i]');
      if (!b) return;
      var it = items[+b.dataset.i];
      C.cerrar();
      it.fn && it.fn();
    });
    el.addEventListener('keydown', function (ev) {
      var bs = Array.prototype.slice.call(el.querySelectorAll('button')), i = bs.indexOf(document.activeElement);
      if (ev.key === 'ArrowDown') { ev.preventDefault(); bs[(i + 1) % bs.length].focus(); }
      if (ev.key === 'ArrowUp') { ev.preventDefault(); bs[(i - 1 + bs.length) % bs.length].focus(); }
    });
    var p = el.querySelector('button');
    if (p) p.focus();
    return el;
  };
  C.burbuja = function (ancla, html) {
    C.cerrarTodo();
    var el = nodo('<div class="burbuja" role="dialog">' + html + '</div>');
    capas().appendChild(el);
    C.posicionar(el, ancla);
    apilar([el]);
    var f = el.querySelector('button, a, input');
    if (f) f.focus();
    return el;
  };
  C.panel = function (o) {
    var aviso = document.querySelector('.toast');
    if (aviso) aviso.remove();
    var velo = nodo('<div class="velo" data-accion="cerrar-capa"></div>');
    var el = nodo('<aside class="panel" role="dialog" aria-modal="true" aria-labelledby="panel-titulo">' +
      '<div class="panel__enc"><h2 id="panel-titulo">' + e(o.titulo) + '</h2><button class="btn-ico" data-accion="cerrar-capa" aria-label="Cerrar">' + C.ic('x') + '</button></div>' +
      '<div class="panel__cuerpo">' + o.html + '</div>' + (o.pie ? '<div class="panel__pie">' + o.pie + '</div>' : '') + '</aside>');
    capas().appendChild(velo); capas().appendChild(el);
    apilar([velo, el], o.alCerrar);
    if (o.alMontar) o.alMontar(el);
    var f = el.querySelector('[data-foco]') || el.querySelector('.panel__cuerpo input, .panel__cuerpo button, .panel__cuerpo select') || el.querySelector('button');
    if (f) f.focus();
    return el;
  };
  C.dialogo = function (html, clase) {
    var velo = nodo('<div class="velo" data-accion="cerrar-capa"></div>');
    var el = nodo('<div class="dialogo ' + (clase || '') + '" role="dialog" aria-modal="true">' + html + '</div>');
    capas().appendChild(velo); capas().appendChild(el);
    apilar([velo, el]);
    return el;
  };
  var tAviso;
  C.aviso = function (texto, o) {
    o = o || {};
    var viejo = document.querySelector('.toast');
    if (viejo) viejo.remove();
    clearTimeout(tAviso);
    var el = nodo('<div class="toast" role="status">' + C.ic(o.icono || 'circle-check') + '<span>' + e(texto) + '</span>' +
      (o.boton ? '<button>' + e(o.boton) + '</button>' : '') + '</div>');
    capas().appendChild(el);
    // Si la pantalla tiene su barra de acciones abajo, el aviso va encima y no tapa el botón
    var pie = document.querySelector('#app .pie-doc');
    if (pie && pie.offsetParent) {
      var pr = enMarco(pie);
      if (pr.top < pr.altoMarco) el.style.bottom = Math.round(pr.altoMarco - pr.top + 12) + 'px';
    }
    if (o.boton) el.querySelector('button').addEventListener('click', function () { el.remove(); o.fn && o.fn(); });
    tAviso = setTimeout(function () { el.remove(); }, o.ms || 6500);
  };

  /* ---------- El buscador que también hace (EX-06) ---------- */
  C.paleta = function () {
    C.cerrarTodo();
    var el = C.dialogo(
      '<div class="paleta__campo">' + C.ic('search') + '<label class="oculto" for="paleta-q">Buscar</label>' +
      '<input id="paleta-q" autocomplete="off" placeholder="Escriba un producto, una venta, un cliente o lo que quiere hacer" role="combobox" aria-expanded="true" aria-controls="paleta-lista">' +
      '<button class="btn-ico" data-accion="cerrar-capa" aria-label="Cerrar">' + C.ic('x') + '</button></div>' +
      '<div class="paleta__lista" id="paleta-lista" role="listbox"></div>' +
      '<div class="paleta__pie"><span><kbd>↑</kbd> <kbd>↓</kbd> para moverse</span><span><kbd>Enter</kbd> para abrir</span><span><kbd>Esc</kbd> para cerrar</span></div>', 'paleta');
    var input = el.querySelector('input'), lista = el.querySelector('.paleta__lista'), items = [], sel = 0;
    function acciones() {
      var oscuro = E.pref.tema === 'oscuro';
      return [
        { g: 'Acciones', t: 'Vender', d: 'Punto de venta', icono: 'store', permiso: 'vender', fn: function () { C.ir('venta-nueva'); } },
        { g: 'Acciones', t: 'Registrar una compra', d: 'Ingresar mercadería', icono: 'shopping-bag', puede: function () { return C.puedeComprar(); }, fn: function () { C.ir('compra-nueva'); } },
        { g: 'Acciones', t: 'Crear un producto', d: 'Con sus tallas y colores', icono: 'package', permiso: 'productos', fn: function () { C.ir('producto-nuevo'); } },
        { g: 'Acciones', t: 'Cargar productos desde una hoja de cálculo', d: 'Importar', icono: 'sheet', permiso: 'productos', fn: function () { C.ir('importar'); } },
        { g: 'Acciones', t: 'Ver lo que le deben', d: 'Le deben', icono: 'hand-coins', puede: function () { return !C.veSensible || C.veSensible('deuda'); }, fn: function () { C.ir('cobros'); } },
        { g: 'Acciones', t: 'Ver lo que se está acabando', d: 'Productos', icono: 'alert', fn: function () { E.filtros.productos.guardado = 'poco'; C.ir('productos'); } },
        { g: 'Ir a', t: 'Inicio', icono: 'house', h: 'inicio', fn: function () { C.ir('inicio'); } },
        // «Ir a» usa el mismo nombre que el menú: un lugar, un nombre (EX-22). «d» y «claves» ayudan a encontrarlo.
        // «h»: el lugar al que lleva. Sale solo si ese lugar se le abre a quien busca, como su fila del menú
        { g: 'Ir a', t: 'Punto de venta', d: 'Vender', claves: 'ventas caja cobrar', icono: 'store', permiso: 'vender', h: 'venta-nueva', fn: function () { C.ir('venta-nueva'); } },
        { g: 'Ir a', t: 'Ventas hechas', d: 'Por cobrar, anuladas, exportar', icono: 'receipt', h: 'ventas', fn: function () { C.ir('ventas'); } },
        { g: 'Ir a', t: 'Compras hechas', d: 'Compras', icono: 'shopping-bag', h: 'compras', fn: function () { C.ir('compras'); } },
        { g: 'Ir a', t: 'Catálogo', d: 'Productos', icono: 'layers', h: 'productos', fn: function () { C.ir('productos'); } },
        { g: 'Ir a', t: 'Atributos: tallas, colores y más', icono: 'sliders', h: 'atributos', fn: function () { C.ir('atributos'); } },
        { g: 'Ir a', t: 'Clientes y proveedores', icono: 'users', h: 'clientes', fn: function () { C.ir('clientes'); } },
        { g: 'Ir a', t: 'Ajustes', icono: 'settings', h: 'ajustes', fn: function () { C.ir('ajustes'); } },
        { g: 'Ir a', t: 'Reglas de su tienda', d: 'Topes, autorizaciones, la caja', icono: 'sliders', h: 'ajustes-reglas', fn: function () { C.ir('ajustes-reglas'); } },
        { g: 'Acciones', t: 'Invitar a una persona', d: 'Su equipo', icono: 'user-plus', permiso: 'equipo', fn: function () { C.ir('equipo'); setTimeout(function () { C.invitar(); }, 150); } },
        { g: 'Acciones', t: 'Cerrar la caja', d: 'Contar y cuadrar', icono: 'calculator', permiso: 'caja', fn: function () { C.ir('cobros-dinero'); setTimeout(function () { C.cerrarCaja(C.sede(E.sesion.sede).caja); }, 150); } },
        { g: 'Acciones', t: 'Anotar un gasto', d: 'Cajas y su dinero', icono: 'arrow-up-right', permiso: 'caja', fn: function () { C.ir('cobros-dinero'); setTimeout(function () { C.anotarGasto(); }, 150); } },
        { g: 'Acciones', t: oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro', icono: oscuro ? 'sun' : 'moon', fn: function () { C.tema(); } }
      ].concat(aSuGusto(), delMenu()).filter(function (a, i, l) {
        // «Ir a» lleva una sola vez a cada lugar (EX-22): si una fila del menú ya está escrita arriba, no se suma
        return a.g !== 'Ir a' || !a.h || l.findIndex(function (b) { return b.g === 'Ir a' && b.h === a.h; }) === i;
      });
    }
    /* Propuesta (ola 1): su pantalla a su gusto. «claves»: otras palabras con que se busca, que no se muestran */
    function aSuGusto() {
      var tapados = C.montosOcultos(), ayuda = C.ayudaDe(C.actual());
      return [
        { g: 'Acciones', t: tapados ? 'Mostrar los montos' : 'Ocultar los montos', d: 'Atajo Alt M', claves: 'ocultar mostrar tapar esconder ver montos plata dinero soles cliente mira', icono: C.iconoMontos(), fn: function () { C.taparMontos(); } },
        { g: 'Acciones', t: 'Tamaño de letra', d: 'Hoy: ' + C.letra().t.toLowerCase(), claves: 'letra grande chica agrandar achicar zoom ver mejor', icono: C.iconoLetra(), fn: function () { C.elegirLetra(); } }
      ].concat(ayuda ? [{ g: 'Acciones', t: 'Cómo se usa esta pantalla', d: ayuda.titulo || '', claves: 'ayuda video explicar', icono: 'help', fn: function () { C.ayudaPantalla(); } }] : []);
    }
    function seAbre(h) { var y = filaNav(h); return y ? sale(y) : C.abre(h); }
    // Las demás pantallas del menú: salen las que existen y cuyo módulo está prendido
    function delMenu() {
      var ya = ['inicio', 'venta-nueva', 'ventas', 'compras', 'productos', 'atributos', 'clientes'], out = [];
      NAV.forEach(function (x) {
        (x.sub || []).forEach(function (y) {
          if (ya.indexOf(y.h) >= 0 || !sale(y)) return;
          out.push({ g: 'Ir a', t: y.t, d: x.t, claves: y.claves, icono: y.i, h: y.h, fn: function () { C.ir(y.h); } });
        });
      });
      if (C.rutas['ajustes-modulos']) out.push({ g: 'Ir a', t: 'Módulos', d: 'Prender y apagar lo que usa', icono: 'grid', h: 'ajustes-modulos', fn: function () { C.ir('ajustes-modulos'); } });
      if (C.rutas['novedades']) out.push({ g: 'Ir a', t: 'Novedades del sistema', d: 'Lo nuevo de cada mes', icono: 'bell', h: 'novedades', fn: function () { C.ir('novedades'); } });
      return out;
    }
    function buscar(q) {
      var res = [];
      // «permiso»: la acción solo se ofrece a quien lo tiene. «h»: el lugar sale si se le abre, con las mismas reglas
      // que su fila del menú (el plan, el módulo, el rol); lo que no se abre no se ofrece
      var acc = acciones().filter(function (a) { return (!a.permiso || C.yoPuedo(a.permiso)) && (!a.puede || a.puede()) && (!a.h || seAbre(a.h)); });
      if (!q) {
        res = acc.filter(function (a) { return a.g === 'Acciones'; }).slice(0, 6).concat(acc.filter(function (a) { return a.g === 'Ir a'; }));
      } else {
        res = acc.filter(function (a) { return C.coincide(a.t + ' ' + (a.d || '') + ' ' + a.g + ' ' + (a.claves || ''), q); });
        var porCodigoBarras = C.varianteDeBarras ? C.varianteDeBarras(q) : null;
        E.productos.filter(function (p) { return !p.servicio && p.estado !== 'eliminado' && (C.coincide(p.nombre + ' ' + p.codigo + ' ' + C.categoria(p.cat).nombre, q) || !!(porCodigoBarras && porCodigoBarras.p === p)); }).slice(0, 6).forEach(function (p) {
          res.push({ g: 'Productos', t: p.nombre, d: C.numero(C.stockTotal(p)) + ' en stock', html: C.mini(p), fn: function () { C.ir('producto-' + p.id); } });
        });
        C.clientes().filter(function (c) { return c.id !== 'publico' && C.coincide(c.nombre, q); }).slice(0, 4).forEach(function (c) {
          res.push({ g: 'Clientes', t: c.nombre, d: 'Ver sus ventas', icono: 'user', fn: function () { E.filtros.ventas.q = c.nombre; E.filtros.ventas.guardado = 'todas'; C.ir('ventas'); } });
        });
        if (q.replace(/\D/g, '').length >= 2) {
          E.ventas.slice().reverse().filter(function (v) { return C.coincide(v.id, q); }).slice(0, 5).forEach(function (v) {
            res.push({ g: 'Ventas', t: v.id, d: C.cliente(v.cliente).nombre + ', ' + C.soles(C.totalVenta(v)), icono: 'receipt', mono: true, fn: function () { C.ir('venta-' + v.id); } });
          });
        }
      }
      return res;
    }
    function pintar() {
      items = buscar(input.value.trim());
      sel = Math.min(sel, Math.max(0, items.length - 1));
      if (!items.length) {
        lista.innerHTML = '<div class="paleta__vacio">No encontramos «' + e(input.value) + '». Pruebe con otra palabra o con el código del producto.</div>';
        return;
      }
      var g = '', html = '';
      items.forEach(function (it, i) {
        if (it.g !== g) { g = it.g; html += '<div class="paleta__grupo">' + e(g) + '</div>'; }
        html += '<button class="paleta__item" role="option" id="op-' + i + '" data-i="' + i + '" aria-selected="' + (i === sel) + '">' +
          (it.html || C.ic(it.icono || 'arrow-right')) + '<span class="' + (it.mono ? 'mono' : '') + '">' + e(it.t) + '</span>' + (it.d ? '<span class="fin">' + e(it.d) + '</span>' : '') + '</button>';
      });
      lista.innerHTML = html;
      input.setAttribute('aria-activedescendant', 'op-' + sel);
    }
    function elegir(i) { var it = items[i]; if (!it) return; C.cerrarTodo(); it.fn(); }
    input.addEventListener('input', function () { sel = 0; pintar(); });
    input.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowDown') { ev.preventDefault(); sel = Math.min(items.length - 1, sel + 1); pintar(); ver(); }
      if (ev.key === 'ArrowUp') { ev.preventDefault(); sel = Math.max(0, sel - 1); pintar(); ver(); }
      if (ev.key === 'Enter') { ev.preventDefault(); elegir(sel); }
    });
    function ver() { var b = lista.querySelector('[aria-selected="true"]'); if (b) b.scrollIntoView({ block: 'nearest' }); }
    lista.addEventListener('click', function (ev) { var b = ev.target.closest('[data-i]'); if (b) elegir(+b.dataset.i); });
    pintar();
    input.focus();
  };

  /* ---------- Su pantalla a su gusto (propuesta, ola 1) ----------
     Tapar los montos con un toque, el tamaño de la letra y la ayuda corta de cada pantalla.
     Cada persona elige lo suyo y se guarda con su nombre (C.E.pref.personas): quien entra después
     en el mismo aparato ve la pantalla como la dejó. */
  function miPref() { return (E && E.pref && E.pref.personas && E.sesion && E.pref.personas[E.sesion.persona]) || {}; }
  function guardarMiPref(clave, valor) {
    var t = E.pref.personas || (E.pref.personas = {}), id = E.sesion.persona;
    (t[id] || (t[id] = {}))[clave] = valor;
    C.guardar();
  }
  // El tamaño de letra de quien usa la sesión: {id, t, escala}
  C.letra = function () { var id = miPref().letra; return D.tamanosLetra.find(function (n) { return n.id === id; }) || D.tamanosLetra[0]; };
  C.montosOcultos = function () { return !!miPref().montos; };
  /* El ojo tachado (montos tapados) y la letra grande y chica todavía no están en iconos.js.
     Mientras no estén, se usa uno que sí existe */
  function ico(n, respaldo) { return I[n] ? n : respaldo; }
  C.iconoMontos = function () { return C.montosOcultos() ? ico('eye-off', 'eye') : 'eye'; };
  // «respaldo»: el ícono que va mientras no exista el de la letra (en el buscador, la lupa)
  C.iconoLetra = function (respaldo) { return ico('a-large-small', respaldo || 'search'); };

  /* Montos tapados, para cuando un cliente mira la pantalla del mostrador. C.soles no cambia (se usa en
     mensajes, atributos y cuentas): se tapa lo ya dibujado. Cada «S/ 1,234.50» de la pantalla, de los
     paneles y de los menús queda en <span class="monto"><span class="monto__cifra">…</span></span> y el
     CSS pone «S/ ••••» en su lugar. El número sigue en la página: se copia y se imprime entero, y quien
     lee el texto de la pantalla lo encuentra igual. Los campos de un formulario no se tocan. */
  var SIMBOLO = (fSoles.formatToParts(1).find(function (p) { return p.type === 'currency'; }) || { value: '' }).value;
  var RE_MONTO = (function () {
    if (!SIMBOLO) return null;
    var orden = fSoles.formatToParts(1).map(function (p) { return p.type; });
    var s = SIMBOLO.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&'), n = '\\d(?:[\\d.,\'\\u00a0\\u202f]*\\d)?';
    // El símbolo va antes o después del número, según el formato del país
    return orden.indexOf('currency') < orden.indexOf('integer')
      ? new RegExp('[-\\u2212]?' + s + '\\s?[-\\u2212]?' + n, 'g')
      : new RegExp('[-\\u2212]?' + n + '\\s?' + s, 'g');
  })();
  C.simboloMoneda = SIMBOLO;
  // Lo que se ve en lugar de un monto: «S/ ••••»
  document.documentElement.style.setProperty('--monto-tapado', JSON.stringify(SIMBOLO + ' ••••'));
  /* Donde el símbolo no es dinero del negocio y se deja a la vista: los billetes para contar la caja, o
     lo que un módulo marque con data-monto-visible. Al revés, un número sin símbolo que sí es dinero
     (el eje de un gráfico) se marca con data-monto, sin valor, y también se tapa. Con valor
     (data-monto="50") es otra cosa: un módulo guarda ahí una cifra (un botón de «La mitad») y no se tapa entero. */
  C.montosVisibles = '[data-monto-visible], .billete';
  var NO_TAPAR = 'script, style, textarea, select, option, noscript, template, svg, [contenteditable], .monto';
  var tapando = false;
  function saltar(el) {
    var m = marco();
    return !el || el.nodeType !== 1 || !m || !m.contains(el) || !!el.closest(NO_TAPAR + ', ' + C.montosVisibles);
  }
  function cifra(texto, solo) {
    var s = document.createElement('span'), c = document.createElement('span');
    s.className = solo ? 'monto monto-solo' : 'monto';
    s.setAttribute('data-tapa', '');
    c.className = 'monto__cifra';
    c.textContent = texto;
    s.appendChild(c);
    return s;
  }
  function envolverTexto(t, enCaja) {
    var p = t.parentNode, s = t.nodeValue, frag = document.createDocumentFragment(), desde = 0, m;
    if (!p) return;
    RE_MONTO.lastIndex = 0;
    while ((m = RE_MONTO.exec(s))) {
      if (m.index > desde) frag.appendChild(document.createTextNode(s.slice(desde, m.index)));
      frag.appendChild(cifra(m[0]));
      desde = m.index + m[0].length;
    }
    if (desde < s.length) frag.appendChild(document.createTextNode(s.slice(desde)));
    // En una fila flexible o en una grilla, el texto suelto es una sola pieza: se envuelve entero para no partirla
    if (enCaja && frag.childNodes.length > 1) {
      var caja = document.createElement('span');
      caja.className = 'monto-texto';
      caja.appendChild(frag);
      p.replaceChild(caja, t);
    } else p.replaceChild(frag, t);
  }
  function taparEn(raiz) {
    if (!tapando || !RE_MONTO || !raiz) return;
    var base = raiz.nodeType === 3 ? raiz.parentNode : raiz;
    if (saltar(base)) return;
    var textos = [];
    if (raiz.nodeType === 3) textos.push(raiz);
    else {
      var w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, { acceptNode: function (t) {
        return t.nodeValue.indexOf(SIMBOLO) >= 0 && !saltar(t.parentNode) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      } });
      for (var t = w.nextNode(); t; t = w.nextNode()) textos.push(t);
    }
    // Primero se mide (un solo cálculo de estilos) y después se cambia
    var planes = textos.filter(function (x) { RE_MONTO.lastIndex = 0; return RE_MONTO.test(x.nodeValue); })
      .map(function (x) { return [x, /flex|grid/.test(getComputedStyle(x.parentNode).display)]; });
    planes.forEach(function (x) { envolverTexto(x[0], x[1]); });
    // Lo que un módulo marcó con data-monto (sin valor) se tapa entero, aunque no lleve el símbolo
    if (base.querySelectorAll) {
      var marcados = [].slice.call(base.querySelectorAll('[data-monto=""]'));
      if (base.matches('[data-monto=""]')) marcados.unshift(base);
      marcados.forEach(function (el) {
        if (el.namespaceURI !== 'http://www.w3.org/1999/xhtml' || saltar(el)) return;
        var w2 = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: function (t) {
          return t.nodeValue.trim() && !saltar(t.parentNode) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
        } }), sueltos = [];
        for (var t2 = w2.nextNode(); t2; t2 = w2.nextNode()) sueltos.push(t2);
        sueltos.forEach(function (x) { x.parentNode.replaceChild(cifra(x.nodeValue, true), x); });
      });
    }
  }
  function destaparTodo() {
    document.querySelectorAll('.monto-texto, .monto[data-tapa]').forEach(function (x) {
      if (!x.isConnected) return;
      var p = x.parentNode;
      p.replaceChild(document.createTextNode(x.textContent), x);
      p.normalize();
    });
  }
  /* Lo que se dibuja después (una pantalla, un panel, un menú, un aviso) se tapa antes de verse. El vigía
     solo mira mientras los montos están tapados: con los montos a la vista no cuesta nada */
  var vigia = new MutationObserver(function (cambios) {
    if (!tapando) return;
    cambios.forEach(function (c) {
      if (c.type === 'characterData') { if (c.target.isConnected) taparEn(c.target); return; }
      Array.prototype.forEach.call(c.addedNodes, function (n) { if (n.isConnected && (n.nodeType === 1 || n.nodeType === 3)) taparEn(n); });
    });
  });
  // «recorrer»: tapar o destapar lo que ya está dibujado. Al cambiar de pantalla no hace falta: lo nuevo se tapa al llegar
  function aplicarMontos(recorrer) {
    var si = !!RE_MONTO && C.montosOcultos(), cambia = si !== tapando;
    tapando = si;
    if (si) document.documentElement.setAttribute('data-montos', 'ocultos'); else document.documentElement.removeAttribute('data-montos');
    if (!cambia) return;
    if (si) vigia.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
    else { vigia.takeRecords(); vigia.disconnect(); }
    if (!recorrer) return;
    if (si) { taparEn(document.getElementById('app')); taparEn(capas()); } else destaparTodo();
  }

  // El botón de la barra, y el de «Más» en el celular: el ícono y la palabra dicen lo que hará el toque
  function textoMontos() { return C.montosOcultos() ? 'Mostrar montos' : 'Ocultar montos'; }
  C.botonMontos = function (clase) {
    var t = textoMontos();
    return '<button type="button" class="' + (clase || 'btn btn-2') + '" data-accion="montos"' + (C.montosOcultos() ? ' data-tapados' : '') +
      ' aria-label="' + t + '" title="' + t + ' (Alt M)" aria-keyshortcuts="Alt+M">' + C.ic(C.iconoMontos()) + '<span>' + t + '</span></button>';
  };
  function pintarBotonesMontos() {
    var t = textoMontos(), si = C.montosOcultos();
    document.querySelectorAll('[data-accion="montos"]').forEach(function (b) {
      b.setAttribute('aria-label', t); b.setAttribute('title', t + ' (Alt M)'); b.toggleAttribute('data-tapados', si);
      var ic = b.querySelector('svg'), sp = b.querySelector('span');
      if (ic) ic.outerHTML = C.ic(C.iconoMontos());
      if (sp) sp.textContent = t;
    });
  }
  C.taparMontos = function (valor) {
    var si = valor == null ? !C.montosOcultos() : !!valor;
    guardarMiPref('montos', si);
    aplicarMontos(true);
    pintarBotonesMontos();
    C.aviso(si ? 'Montos tapados. Siguen así hasta que los muestre.' : 'Montos a la vista.', { icono: C.iconoMontos(), boton: 'Deshacer', fn: function () { C.taparMontos(!si); } });
  };

  /* El tamaño de letra agranda toda la maqueta, como el zoom del navegador: la letra, los botones, los
     íconos y los espacios crecen juntos, y el diseño se acomoda al ancho que le queda. Es un zoom sobre
     #marco (estilo.css); la franja de la maqueta no crece. */
  function aplicarLetra() {
    var n = C.letra(), raiz = document.documentElement, m = marco();
    // El ancho de la maqueta en la ventana no cambia con el zoom (en la vista de celular, el CSS lo compensa)
    var ancho = m ? m.getBoundingClientRect().width : 0;
    var z = Math.min(n.escala || 1, ancho > 0 ? ancho / D.letraAnchoMinimo : Infinity);
    if (z > 1.001) { raiz.setAttribute('data-letra', n.id); raiz.style.setProperty('--letra-escala', String(Math.round(z * 1000) / 1000)); }
    else { raiz.removeAttribute('data-letra'); raiz.style.removeProperty('--letra-escala'); }
  }
  // Otro ancho (la ventana, o computadora y celular en la maqueta) puede pedir otro tope
  window.addEventListener('resize', function () { if (E && E.pref) aplicarLetra(); });
  C.ponerLetra = function (id) {
    var n = D.tamanosLetra.find(function (x) { return x.id === id; }) || D.tamanosLetra[0], antes = C.letra().id;
    guardarMiPref('letra', n.id);
    aplicarLetra();
    document.querySelectorAll('[data-accion="letra"]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.valor === n.id)); });
    requestAnimationFrame(function () { C.moverMarcas(document, true); });
    C.aviso('Tamaño de letra: ' + n.t.toLowerCase() + '.', { icono: C.iconoLetra('circle-check'), boton: antes !== n.id ? 'Deshacer' : null, fn: function () { C.ponerLetra(antes); } });
  };
  // Los cuatro tamaños, para un panel: se aplican al tocarlos
  C.segmentoLetra = function () {
    var n = C.letra();
    return '<div class="segmento segmento-letra" role="group" aria-label="Tamaño de letra">' + D.tamanosLetra.map(function (x) {
      return '<button type="button" data-accion="letra" data-valor="' + e(x.id) + '" aria-pressed="' + (x.id === n.id) + '">' + e(x.t) + '</button>';
    }).join('') + '</div>';
  };
  C.elegirLetra = function () {
    C.panel({ titulo: 'Tamaño de letra', html: '<p class="medio">Agranda todo: la letra, los botones y los íconos. Se guarda para usted y no cambia lo que ven los demás.</p>' + C.segmentoLetra() });
  };
  // Lo de la persona se pone al entrar a cada pantalla: si cambió quién usa la sesión, cambia con ella
  C.aplicarPreferencias = function (recorrer) {
    if (!E || !E.pref) return;
    aplicarLetra();
    aplicarMontos(recorrer);
    pintarBotonesMontos();
  };

  /* La ayuda corta de cada pantalla. Los textos están en D.ayudaPantallas (ayuda-pantallas.js), con la
     forma { titulo, frases: [tres], video, ver: [[ruta, texto], …] }. Vale la de la ruta exacta o, si no
     hay, la de la clave más larga que sea el comienzo de la ruta y termine en guion («venta-»). */
  C.ayudaDe = function (h) {
    var A = D.ayudaPantallas || {};
    h = h == null || h === '' ? C.actual() : String(h);
    if (A[h]) return A[h];
    var k = Object.keys(A).filter(function (x) { return x.slice(-1) === '-' && h.indexOf(x) === 0; })
      .sort(function (a, b) { return b.length - a.length; })[0];
    return k ? A[k] : null;
  };
  // El botón «Cómo se usa». C.encabezado lo pone solo; una pantalla con encabezado propio lo pide aquí. '' si no hay ayuda
  C.botonAyuda = function (h, clase) {
    h = h == null || h === '' ? C.actual() : h;
    if (!C.ayudaDe(h)) return '';
    return '<button type="button" class="' + (clase || 'enc__ayuda') + '" data-accion="ayuda-pantalla" data-ruta="' + e(h) + '" aria-haspopup="dialog" aria-label="Cómo se usa esta pantalla">' +
      C.ic('help', 'ic-16') + '<span>Cómo se usa</span></button>';
  };
  // La fila del menú de una ruta, para tomar su ícono
  function filaNav(h) {
    var r = null;
    NAV.forEach(function (x) { (x.sub || [x]).forEach(function (y) { if (!r && y.h === h) r = y; }); });
    return r;
  }
  // El nombre de una pantalla del menú, para quien la nombre fuera del menú (EX-22). '' si no está en el menú
  C.nombreDe = function (h) { var y = filaNav(h); return y ? y.t : ''; };
  C.ayudaPantalla = function (h) {
    h = h == null || h === '' ? C.actual() : h;
    var A = C.ayudaDe(h);
    if (!A) return;
    var frases = (A.frases || []).filter(Boolean);
    // Lo relacionado: solo lo que existe, su plan trae, está prendido y su rol puede abrir
    var ver = (A.ver || []).filter(function (x) { return x && x[0] && x[0] !== h && C.abre(x[0]); });
    C.panel({ titulo: A.titulo || 'Cómo se usa', html:
      (frases.length ? '<ol class="ayuda-frases">' + frases.map(function (f, i) {
        return '<li><span class="ayuda-frases__n" aria-hidden="true">' + (i + 1) + '</span><span>' + e(f) + '</span></li>';
      }).join('') + '</ol>' : '') +
      (A.video ? '<button type="button" class="tarjeta ayuda-video" data-accion="ayuda-video" data-ruta="' + e(h) + '">' +
        '<span class="ayuda-video__play">' + C.ic('play') + '</span><span class="ayuda-video__texto"><b>Ver el video (1 minuto)</b><span class="suave chico">' + e(A.video) + '</span></span></button>' : '') +
      (ver.length ? '<div class="bloque ayuda-ver"><h3 class="rotulo">Vea también</h3><div class="opciones">' + ver.map(function (x) {
        // Una pantalla del menú se nombra como en el menú: un lugar, un nombre (EX-22). El texto de la ayuda
        // queda para las pantallas que no están en el menú (una ficha, un formulario)
        var fila = filaNav(x[0]);
        return '<a class="opcion" href="#' + e(x[0]) + '">' + C.ic(fila ? fila.i : 'arrow-right') + '<span>' + e(fila ? fila.t : x[1]) + '</span></a>';
      }).join('') + '</div></div>' : '') });
  };

  Object.assign(C.acciones, {
    'montos': function () { C.taparMontos(); },
    'letra': function (el) { C.ponerLetra(el.dataset.valor); },
    'ayuda-pantalla': function (el) { C.ayudaPantalla(el.dataset.ruta); },
    'ayuda-video': function (el) {
      var A = C.ayudaDe(el.dataset.ruta), v = A && String(A.video || '').trim();
      if (!v) return;
      C.aviso('En el sistema real se abre un video de un minuto: ' + C.enFrase(v), { icono: 'play' });
    }
  });

  /* ---------- Preferencias de la maqueta ---------- */
  C.tema = function (valor) {
    E.pref.tema = valor || (E.pref.tema === 'oscuro' ? 'claro' : 'oscuro');
    document.documentElement.setAttribute('data-tema', E.pref.tema);
    var b = document.querySelector('[data-accion="tema"]');
    if (b) { b.innerHTML = C.ic(E.pref.tema === 'oscuro' ? 'sun' : 'moon'); b.setAttribute('aria-label', E.pref.tema === 'oscuro' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'); }
    C.guardar();
    requestAnimationFrame(function () { C.moverMarcas(document, true); });
  };
  C.ver = function (modo) {
    E.pref.ver = modo;
    document.body.classList.toggle('ver-celular', modo === 'celular');
    document.querySelectorAll('[data-accion="ver-compu"],[data-accion="ver-celular"]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.accion === 'ver-' + modo));
    });
    if (C.aplicarPreferencias) C.aplicarPreferencias(false);
    C.guardar();
    C.cerrarTodo();
    requestAnimationFrame(function () { C.moverMarcas(document, true); });
  };

  /* ---------- Acciones comunes ---------- */
  var PANTALLAS = [
    ['entrar', 'Entrar'], ['codigo', 'Código del correo'], ['clave-nueva', 'Contraseña nueva'], ['negocios', 'Elegir negocio'], '-',
    ['inicio', 'Inicio'], '-',
    ['venta-nueva', 'Ventas: punto de venta'], ['ventas', 'Ventas hechas'], ['venta-ejemplo-pagada', 'Una venta pagada'], ['venta-ejemplo-credito', 'Una venta por cobrar'], '-',
    ['compras', 'Compras'], ['compra-nueva', 'Registrar compra'], ['compra-ejemplo-recibir', 'Una compra por recibir'], '-',
    ['productos', 'Productos'], ['producto-polo-basico', 'Un producto con tallas y colores'], ['producto-nuevo', 'Crear producto'], ['atributos', 'Atributos'], ['importar', 'Cargar desde hoja de cálculo'], ['stock-ajustes', 'Ajustes de stock por aprobar'], ['nivel-correa-cuero', 'Separar un producto con stock'], '-',
    ['clientes', 'Clientes'], ['cliente-carmen', 'Un cliente que debe'], ['proveedores', 'Proveedores'], ['cobros-deben', 'Le deben'], ['cobros-debe', 'Usted debe'], ['cobros-dinero', 'Cajas y su dinero'], ['reportes', 'Ventas y ganancia'], ['reportes-dia', 'El día, caja por caja'], ['reportes-asientos', 'Asientos para su contador'], '-',
    ['equipo', 'Su equipo'], ['persona-lc', 'Una persona del equipo'], ['persona-jq', 'Otro dueño'], ['roles', 'Roles y permisos'], ['consultas', 'Quién vio qué'], ['soporte', 'Soporte pide permiso'], ['seguridad', 'Su cuenta y seguridad'], '-',
    ['ajustes', 'Ajustes'], ['ajustes-plan', 'Su plan'], ['ajustes-plan-cambiar', 'Cambiar de plan'], ['ajustes-sedes', 'Sedes y cajas'], ['ajustes-datos', 'Sus datos'], ['ajustes-reglas', 'Reglas de su tienda'], ['ajustes-avisos', 'Avisos y mensajes'], ['ayuda', 'Ayuda'], ['privacidad', 'Privacidad'], '-',
    ['abrir', 'Abra su negocio'], ['abrir-preguntas', 'Las cuatro preguntas'], ['abrir-listo', 'Su negocio está listo'],
    { titulo: 'Ola 2: emitir' },
    ['comprobantes', 'Comprobantes'], ['nota-BC01-00000001', 'Una nota de crédito'], ['guias', 'Guías de remisión'], ['guia-nueva', 'Nueva guía de remisión'],
    ['guia-T001-00000001', 'Una guía de remisión'], ['ajustes-tiquetera', 'Tiquetera'],
    { titulo: 'Ola 3: tienda de ropa completa' },
    ['separaciones', 'Separaciones'], ['vales', 'Vales'], ['promociones', 'Promociones'], ['promocion-nueva', 'Crear promoción'], ['etiquetas', 'Etiquetas'],
    ['conteos', 'Conteos'], ['reposicion', 'Reposición'], ['comisiones', 'Comisiones'],
    { titulo: 'Ola 4: canales y abastecimiento' },
    ['canales', 'WhatsApp e Instagram'], ['pedidos', 'Pedidos'], ['tienda-en-linea', 'Tienda en línea'], ['ferias', 'Ferias'], ['traslados', 'Traslados'],
    ['traslado-nuevo', 'Nuevo traslado'], ['confeccion', 'Confección'], ['consignaciones', 'Consignación'], ['importacion-nueva', 'Nueva importación'],
    { titulo: 'Gestión y personal (propuesta)' },
    ['ajustes-modulos', 'Módulos: prender y apagar'], ['ajustes-plan-cambiar', 'Los planes'],
    ['cotizaciones', 'Cotizaciones'], ['cotizacion-nueva', 'Nueva cotización'], ['ordenes-compra', 'Órdenes de compra'], ['oc-nueva', 'Nueva orden de compra'],
    ['gastos', 'Gastos'], ['flujo-de-caja', 'Flujo de caja'],
    ['reclamos', 'Libro de Reclamaciones'], ['libro-reclamaciones', 'La hoja de reclamo que llena el cliente'], ['vencimientos', 'Vencimientos del negocio'],
    ['personal', 'Trabajadores'], ['trabajador-nuevo', 'Agregar un trabajador'], ['trabajador-dr', 'La ficha de un trabajador'],
    ['asistencia', 'Asistencia'], ['horarios', 'Horarios'], ['vacaciones', 'Vacaciones y permisos'],
    ['planilla', 'Planilla'], ['planilla-2026-11', 'La planilla de un mes'], ['boleta-pago-2026-11-lc', 'Una boleta de pago'],
    ['reportes-inventario', 'Reporte de inventario'], ['reportes-compras', 'Reporte de compras'], ['reportes-clientes', 'Reporte de clientes'], ['metas', 'Metas de venta'],
    ['aprobaciones', 'Aprobaciones a distancia'], ['bitacora', 'Historial de cambios'],
    ['ajustes-campos', 'Campos a su medida'], ['ajustes-plantillas', 'Sus documentos'], ['automatizaciones', 'Automatizaciones'], ['integraciones', 'Integraciones'], ['integracion-celular', 'Avisos de pago en su celular'],
    ['puntos', 'Programa de puntos o tarjeta de sellos'], ['campanas', 'Campañas'], ['bancos', 'Bancos y conciliación'], ['adelantos', 'Adelantos y préstamos'], ['contratos', 'Contratos'],
    { titulo: 'Más opciones (propuesta)' },
    ['movimientos', 'Movimientos de stock'], ['precios-lote', 'Cambiar precios en lote'], ['pedidos-internos', 'Pedidos de su equipo'], ['vehiculos', 'Vehículos y conductores'], ['novedades', 'Novedades del sistema']
  ];
  C.rutas['venta-ejemplo-pagada'] = function () {
    var v = E.ventas.slice().reverse().find(function (x) { return C.estadoVenta(x).t === 'Pagada' && x.lineas.length > 1; });
    location.replace('#venta-' + v.id);
  };
  C.rutas['compra-ejemplo-recibir'] = function () {
    var c = E.compras.find(function (x) { return x.ingreso === 'pendiente' && !x.anulada; }) || E.compras[0];
    location.replace('#compra-' + c.id);
  };
  C.rutas['venta-ejemplo-credito'] = function () {
    var v = E.ventas.slice().reverse().find(function (x) { return x.cliente === 'ramirez'; });
    location.replace('#venta-' + v.id);
  };
  Object.assign(C.acciones, {
    'cerrar-capa': function () { C.cerrar(); },
    'paleta': function () { C.paleta(); },
    'tema': function () { C.tema(); },
    'ver-compu': function () { C.ver('compu'); },
    'ver-celular': function () { C.ver('celular'); },
    'reiniciar': function () {
      var antes = C.reiniciar();
      C.resolver();
      C.aviso('La maqueta volvió a los datos de ejemplo.', { icono: 'refresh', boton: 'Deshacer', fn: function () { C.restaurar(antes); C.resolver(); } });
    },
    'menu-pantallas': function (el) {
      // «Ver como» es de la maqueta, no del sistema: cada persona ve lo que su rol le deja
      var como = E.equipo.filter(function (m) { return m.situacion === 'activa'; }).map(function (m) {
        var p = C.persona(m.id);
        return { t: p.nombre + ', ' + C.nombreRol(m.rol, m.id).toLowerCase() + (m.principal ? ' principal' : ''), marca: E.sesion.persona === m.id, fn: function () {
          E.sesion.persona = m.id;
          if (m.sedes !== 'todas' && m.sedes.indexOf(E.sesion.sede) < 0) E.sesion.sede = m.sedes[0];
          C.guardar(); C.resolver();
          C.aviso('Ahora ve la maqueta como ' + p.nombre + '.', { icono: 'users' });
        } };
      });
      // Igual con el plan: cambiarlo aquí es de la maqueta. En el sistema se cambia en «Su plan»
      var conPlan = D.planes.map(function (p) {
        return { t: 'Plan ' + p.nombre, marca: C.plan().id === p.id, fn: function () {
          E.negocioDatos.plan = p.id; E.prueba = null; E.planProgramado = null;
          C.guardar(); C.resolver();
          C.aviso('Ahora ve la maqueta con el plan ' + p.nombre + '.', { icono: 'layers' });
        } };
      });
      // Y con el tipo de negocio: su régimen y la vista del menú que le recomendamos (propuesta del 11-dic-2026)
      var conTipo = D.vistaPorRegimen.map(function (x) {
        var v = D.vistas.find(function (y) { return y.id === x[1]; });
        return { t: x[0] + ': vista ' + v.t.toLowerCase(), marca: C.E.negocioDatos.regimen === x[0], fn: function () {
          C.E.negocioDatos.regimen = x[0]; C.E.negocioDatos.vista = x[1];
          C.guardar(); C.resolver();
          C.aviso('Ahora ve la maqueta como un negocio ' + (x[0] === 'Sin RUC' ? 'sin RUC' : 'del ' + x[0]) + ', con la vista ' + v.t.toLowerCase() + '.', { icono: 'store' });
        } };
      });
      C.menu(el, [{ titulo: 'Ver la maqueta como' }].concat(como, ['-', { titulo: 'Ver la maqueta con el plan' }], conPlan, ['-', { titulo: 'Ver la maqueta como un negocio' }], conTipo, ['-', { titulo: 'Ir a una pantalla' }], PANTALLAS.filter(function (p) {
        // Una pantalla que todavía no existe no sale en el índice, ni una que el plan de hoy no trae: la maqueta
        // muestra lo mismo que vería ese negocio (8-dic-2026). Para verla, se cambia de plan aquí arriba
        return p === '-' || p.titulo || ((C.rutas[p[0]] || C.patrones.some(function (x) { return x[0].test(p[0]); })) && !C.rutaSinPlan(p[0]));
      }).map(function (p) {
        return p === '-' || p.titulo ? p : { t: p[1], marca: C.actual() === p[0], fn: function () { C.ir(p[0]); } };
      })), 'der');
    },
    'nav-grupo': function (el) {
      var id = el.dataset.id, rotulo = el.querySelector('span');
      // Con el menú angosto, de solo íconos, las pantallas del grupo salen al lado
      if (rotulo && getComputedStyle(rotulo).display === 'none') {
        var g = navV().find(function (x) { return x.g === id; }), abierto = el.getAttribute('aria-expanded');
        C.menu(el, [{ titulo: g.t }].concat(g.sub.filter(sale).map(function (y) {
          return { t: y.t, icono: y.i, marca: y.h === navMarcada, fn: function () { C.ir(y.h); } };
        })), 'lado');
        el.setAttribute('aria-expanded', abierto);
        return;
      }
      E.pref.nav = E.pref.nav || {};
      E.pref.nav[id] = el.getAttribute('aria-expanded') !== 'true';
      // Cerrar el grupo de la pantalla que se ve no la quita: se cierra al salir de ella
      C.guardar();
      var c = document.getElementById('contenido'), y = c ? c.scrollTop : 0;
      C.resolver();
      var c2 = document.getElementById('contenido'); if (c2) c2.scrollTop = y;
      var b = document.querySelector('.nav-grupo[data-id="' + id + '"]'); if (b) b.focus();
    },
    'menu-crear': function (el) {
      C.menu(el, [
        C.yoPuedo('vender') && { t: 'Venta', icono: 'store', fn: function () { C.ir('venta-nueva'); } },
        C.puedeComprar() && { t: 'Compra', icono: 'shopping-bag', fn: function () { C.ir('compra-nueva'); } }
      ].filter(Boolean).concat(!C.yoPuedo('productos') ? [] : [
        { t: 'Producto', icono: 'package', fn: function () { C.ir('producto-nuevo'); } },
        { t: 'Atributo', icono: 'sliders', fn: function () { E.abrirNuevoAtributo = true; C.ir('atributos'); } },
        '-',
        { t: 'Cargar productos desde una hoja de cálculo', icono: 'sheet', fn: function () { C.ir('importar'); } }
      ]), 'der');
    },
    'menu-negocio': function (el) {
      var items = [{ titulo: C.negocio().nombre }];
      D.sedes.forEach(function (s) {
        items.push({ t: 'Sede ' + s.nombre, icono: 'store', marca: E.sesion.sede === s.id, fn: function () {
          E.sesion.sede = s.id; C.guardar(); C.resolver(); C.aviso('Ahora trabaja en la sede ' + s.nombre + '.', { icono: 'store' });
        } });
      });
      items.push('-', { t: 'Cambiar de negocio', icono: 'arrow-down-up', fn: function () { C.ir('negocios'); } });
      C.menu(el, items);
    },
    'menu-persona': function (el) {
      var oscuro = E.pref.tema === 'oscuro', per = C.persona(E.sesion.persona), tapados = C.montosOcultos(), letra = C.letra();
      var menu = C.menu(el, [
        { titulo: per.nombre },
        { t: oscuro ? 'Modo claro' : 'Modo oscuro', icono: oscuro ? 'sun' : 'moon', fn: function () { C.tema(); } },
        // Propuesta (ola 1): tapar los montos y el tamaño de letra, guardados para esta persona
        { t: tapados ? 'Mostrar montos' : 'Ocultar montos', icono: C.iconoMontos(), fn: function () { C.taparMontos(); } },
        { t: 'Su cuenta y seguridad', icono: 'shield-check', fn: function () { C.ir('seguridad'); } },
        C.rutaSinPermiso('equipo') ? null : { t: 'Su equipo', icono: 'users', fn: function () { C.ir('equipo'); } },
        '-', { titulo: 'Tamaño de letra' }
      ].concat(D.tamanosLetra.map(function (n) {
        return { t: n.t, marca: n.id === letra.id, fn: function () { C.ponerLetra(n.id); } };
      }), [
        '-',
        { t: 'Salir', icono: 'log-out', fn: function () { C.ir('entrar'); } }
      ]).filter(Boolean));
      // Cada tamaño se muestra con su letra: se ve antes de elegirlo
      if (menu) D.tamanosLetra.forEach(function (n) {
        var b = [].slice.call(menu.querySelectorAll('button[data-i]')).find(function (x) { return x.textContent === n.t; });
        if (b) { b.setAttribute('data-letra-opcion', n.id); b.querySelector('span').style.fontSize = (n.escala || 1) + 'em'; }
      });
    },
    'mas-celular': function () {
      var oscuro = E.pref.tema === 'oscuro';
      var fila = function (h, i, t) { return '<a class="opcion" href="#' + h + '" style="border-width:1px">' + C.ic(i) + '<span style="flex:1">' + e(t) + '</span></a>'; };
      // Lo que ya está en la barra de abajo no se repite (EX-22). La barra lleva a la primera fila que la persona ve
      // de Ventas y de Compras, como dibuja C.pantalla. Un grupo con una sola pantalla sale suelto
      var enBarra = ['inicio', primeraDe('ventas'), primeraDe('compras'), 'productos'], con = [], sueltos = [];
      navV().forEach(function (x) {
        var ex = (x.sub || [x]).filter(sale);
        if (!ex.length) return;
        if (!x.sub || ex.length === 1) { if (enBarra.indexOf(ex[0].h) < 0) sueltos.push(x.propio ? ex[0] : { h: ex[0].h, i: x.i, t: x.t }); return; }
        var resto = ex.filter(function (y) { return enBarra.indexOf(y.h) < 0; });
        if (resto.length === 1) sueltos.push(resto[0]); else if (resto.length) con.push({ t: x.t, sub: resto });
      });
      C.panel({
        titulo: 'Más',
        html: con.map(function (g) {
            return '<div class="campo"><span class="campo__rotulo">' + e(g.t) + '</span><div class="opciones" style="grid-template-columns:1fr 1fr">' + g.sub.map(function (y) { return fila(y.h, y.i, y.t); }).join('') + '</div></div>';
          }).join('') +
          '<div class="campo"><span class="campo__rotulo">Su negocio</span><div class="opciones" style="grid-template-columns:1fr 1fr">' +
          sueltos.map(function (y) { return fila(y.h, y.i, y.t); }).join('') +
          fila('importar', 'sheet', 'Cargar productos') +
          fila('ajustes', 'settings', 'Ajustes') + fila('ayuda', 'help', 'Ayuda') +
          fila('negocios', 'arrow-down-up', 'Cambiar de negocio') + '</div></div>' + verTodas('btn btn-2 btn-ancho') +
          // Propuesta (ola 1): su pantalla a su gusto, también en el celular
          '<div class="campo"><span class="campo__rotulo">Tamaño de letra</span>' + C.segmentoLetra() + '</div>' +
          C.botonMontos('btn btn-2 btn-ancho') +
          '<button class="btn btn-2 btn-ancho" data-accion="tema-panel">' + C.ic(oscuro ? 'sun' : 'moon') + (oscuro ? 'Modo claro' : 'Modo oscuro') + '</button>' +
          '<a class="btn btn-2 btn-ancho" href="#entrar">' + C.ic('log-out') + 'Salir</a>'
      });
    },
    'tema-panel': function () { C.cerrar(); C.tema(); },
    // Ver todas las opciones: el negocio pasa a la vista completa, con su Deshacer
    'vista-todas': function () { C.cerrarTodo(); C.ponerVista(D.vistas.find(function (v) { return !v.filas && !v.grupos; }).id); },
    'pestana': function (el) {
      var t = el.closest('.pestanas');
      t.querySelectorAll('[role="tab"]').forEach(function (b) { b.setAttribute('aria-selected', String(b === el)); });
      C.moverMarcas(t.parentNode);
      var fn = C.acciones['pestana-' + el.dataset.grupo];
      if (fn) fn(el.dataset.valor, el);
    }
  });

  /* ---------- Eventos: uno solo para toda la maqueta ---------- */
  document.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-accion]');
    if (!el || el.disabled) return;
    var fn = C.acciones[el.dataset.accion];
    if (!fn) return;
    if (el.tagName === 'A' || el.tagName === 'BUTTON' || el.classList.contains('velo')) ev.preventDefault();
    // La red de abajo: una acción que el rol no trae no se ejecuta, aunque su botón haya quedado a la vista
    if (!C.puedeAccion(el.dataset.accion)) { ev.preventDefault(); C.aviso('Esto no está en su rol. ' + C.textoSinPermiso(D.permisosAcciones[el.dataset.accion]), { icono: 'lock' }); return; }
    fn(el, ev);
  });
  /* Lo que se dibuja pasa por aquí: un botón cuya acción el rol no trae, o que lleva a una
     pantalla que no trae, no sale. Solo botones y enlaces: una tarjeta o una fila con datos
     se queda, y su clic lo frena la red de arriba. */
  function sobra(el) {
    if (!el.matches || !el.matches('.btn[data-accion], .btn-ico[data-accion], .enlace[data-accion], a.btn[href^="#"]')) return false;
    if (el.dataset.accion) return !C.puedeAccion(el.dataset.accion);
    // Un botón que lleva a una pantalla que el rol o el plan no traen, o a un módulo apagado, tampoco sale
    var h = el.getAttribute('href').slice(1);
    return !!C.rutaSinPermiso(h) || !!C.moduloApagado(h) || !!C.rutaSinPlan(h);
  }
  // Quita el botón. Si el rol no trae ninguno de los botones del pie de un panel, el pie vacío tampoco sale
  function quitarBoton(el) {
    var pie = el.parentElement && el.parentElement.closest('.panel__pie');
    el.remove();
    if (pie && !pie.querySelector('*') && !pie.textContent.trim()) pie.hidden = true;
  }
  new MutationObserver(function (cambios) {
    if (!C.E || !C.E.sesion || !C.E.sesion.persona) return;
    cambios.forEach(function (c) {
      Array.prototype.forEach.call(c.addedNodes, function (n) {
        if (n.nodeType !== 1) return;
        if (sobra(n)) { quitarBoton(n); return; }
        Array.prototype.forEach.call(n.querySelectorAll('[data-accion], a.btn[href^="#"]'), function (x) { if (sobra(x)) quitarBoton(x); });
      });
    });
  }).observe(document.documentElement, { childList: true, subtree: true });
  ['input', 'change'].forEach(function (tipo) {
    document.addEventListener(tipo, function (ev) {
      var el = ev.target.closest('[data-' + (tipo === 'input' ? 'entrada' : 'cambio') + ']');
      if (!el) return;
      var fn = C.acciones[el.dataset[tipo === 'input' ? 'entrada' : 'cambio']];
      if (fn) fn(el, ev);
    });
  });
  document.addEventListener('keydown', function (ev) {
    if ((ev.ctrlKey || ev.metaKey) && (ev.key === 'k' || ev.key === 'K')) {
      ev.preventDefault();
      if (document.querySelector('.paleta')) C.cerrarTodo(); else if (document.querySelector('.shell')) C.paleta();
      return;
    }
    if (ev.key === 'Escape' && pila.length) { ev.preventDefault(); C.cerrar(); return; }
    // Alt M tapa o muestra los montos en cualquier pantalla, también en el punto de venta (propuesta, ola 1).
    // Se mira la tecla y no la letra: en una Mac, Opción M escribe «µ»
    if (ev.altKey && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey && ev.code === 'KeyM' && E && E.sesion && E.sesion.persona && C.actual() !== 'entrar') {
      ev.preventDefault();
      if (!ev.repeat) C.taparMontos();
      return;
    }
    if (C.tecla) C.tecla(ev);
  });
  document.addEventListener('pointerdown', function (ev) {
    if (!pila.length) return;
    var top = pila[pila.length - 1];
    var dentro = top.nodos.some(function (n) { return n.contains(ev.target); });
    var esMenu = top.nodos.length === 1;
    if (!dentro && esMenu && !ev.target.closest('[aria-haspopup]')) C.cerrar();
  });
  window.addEventListener('resize', function () { C.moverMarcas(document, true); });
  window.addEventListener('hashchange', C.resolver);

  /* Los datos guardados antes de que una regla existiera, o antes de que cambiara lo que trae de fábrica: la que falta
     se suma con su valor de fábrica, como al sembrar, y la que nadie cambió («quien: 'fabrica'») sigue al de hoy. Así
     las trabas que pasaron a venir apagadas (EX-27, 9-dic-2026) se apagan solas en los datos de antes, lo que el dueño
     eligió se respeta, y «Deshacer» en Ajustes siempre encuentra el valor anterior. Corre al arrancar, cuando todas
     las zonas ya sumaron sus reglas y antes de dibujar la primera pantalla.
     También sigue a la fábrica la regla que su dueño devolvió con «Volver al de fábrica» (ajustes.js): guarda quién la
     devolvió y cuándo, y «sigueFabrica». La que alguien puso a mano en un valor que coincide con el de fábrica es una
     elección suya y no se toca */
  C.reglaSigueFabrica = function (r) { return !!r && (r.quien === 'fabrica' || r.sigueFabrica === true); };
  function reglasAlDia() {
    var n = 0;
    if (!E || !E.reglas) return;
    D.reglas.forEach(function (g) {
      g.items.forEach(function (def) {
        var r = E.reglas[def.id];
        if (!r) { E.reglas[def.id] = { valor: def.fabrica, desde: C.dia(-400, '09:00'), quien: 'fabrica' }; n++; }
        else if (C.reglaSigueFabrica(r) && r.valor !== def.fabrica) { r.valor = def.fabrica; n++; }
      });
    });
    if (n) C.guardar();
  }
  C.arrancar = function () {
    C.cargar();
    reglasAlDia();
    // Los datos guardados antes de las vistas del menú (11-dic-2026) siguen viendo el menú que tenían
    if (E.negocioDatos && !('vista' in E.negocioDatos)) { E.negocioDatos.vista = D.vistaDelNegocio; C.guardar(); }
    document.documentElement.setAttribute('data-tema', E.pref.tema);
    C.tema(E.pref.tema);
    C.ver(E.pref.ver);
    C.resolver();
  };
})();
