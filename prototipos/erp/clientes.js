/* Coddvisor ERP, maqueta: clientes y proveedores.
   Un solo registro de terceros (módulo terceros): la misma persona puede ser
   cliente y proveedor. Cada ficha trae su estado de cuenta y un botón para
   crear el documento que toca: vender, cobrar, comprar o pagar.
   RNF-PRI-05 (ola 1): lo que debe un cliente y sus adelantos los ve solo quien
   tiene el permiso; los demás ven el bloque tapado. Cada vez que alguien los
   abre queda anotado, con las piezas de equipo.js (C.veSensible,
   C.anotarConsulta, C.quienVioHTML).
   RF-VEN-07 (ola 1): la ficha dice hasta cuánto puede deber el cliente, cuánto
   debe hoy y cuánto le queda. Ola 3: sus separaciones vivas y sus vales con saldo. */

(function () {
  'use strict';
  var C = window.C, D = window.MAQUETA, e = C.e;
  var vistaC = { q: '', filtro: 'todos' }, vistaP = { q: '' }, pestana = { cliente: 'cuenta', proveedor: 'cuenta' };

  // Lo que es dato y no código en estas pantallas
  Object.assign(window.MAQUETA, {
    // RF-VEN-07: el límite de un cliente lo pone el dueño. «permiso»: con qué permiso se cambia (Propuesta: el de las
    // reglas de la tienda). «regla»: la regla que lo enciende. «panel»: dónde se cambia esa regla
    limiteCliente: { permiso: 'ajustes', regla: 'limite-saldo', panel: 'ajustes-reglas' },
    // Un límite de ejemplo en una ficha: cuánto, hace cuántos días se puso, a qué hora y quién
    limitesEjemplo: { ramirez: { limite: 600, dias: -20, hora: '10:05', quien: 'rq' } },
    // RNF-PRI-05: desde dónde queda anotado que alguien abrió una deuda o un adelanto
    consultaDesde: { lista: 'Clientes', ficha: 'Ficha del cliente', recordar: 'Al recordarle un cobro' }
  });

  /* ---------- Propuesta: no está en las olas 0 a 4 ----------
     Se tomó de la referencia: el cumpleaños del cliente con su saludo por WhatsApp, y lo que
     suele comprar (sus tallas, sus colores, lo que más compra y cada cuánto vuelve). */
  Object.assign(window.MAQUETA, {
    // Cumpleaños de ejemplo: en cuántos días cumple, contado desde hoy (dos cumplen esta semana).
    // Lourdes, Héctor, Teresa y Gloria son clientes de ejemplo de fidelidad.js: si no están, no salen
    cumpleEjemplo: { carmen: 0, luis: 2, milagros: 15, juana: 94, lourdes: 5, hector: 23, teresa: 100, gloria: 210 },
    // Los filtros de «Cumplen años». «vacio»: lo que dice la lista sin nadie. La semana empieza el lunes (1)
    cumpleFiltros: [
      { id: 'hoy', t: 'Hoy', vacio: 'Nadie cumple años hoy' },
      { id: 'semana', t: 'Esta semana', vacio: 'Nadie cumple años esta semana' },
      { id: 'mes', t: 'Este mes', vacio: 'Nadie cumple años este mes' }
    ],
    semanaEmpieza: 1,
    // El saludo que se abre en WhatsApp. {cliente} y {negocio} se llenan solos; se cambia antes de enviar. Propuesta
    mensajeCumple: '¡Feliz cumpleaños, {cliente}! Todo el equipo de {negocio} le desea un día muy bonito. Gracias por elegirnos.',
    // Un saludo cuenta para este cumpleaños si se envió hasta estos días antes del día
    cumpleSaludoDias: 7,
    // Lo que suele comprar: la talla que se mira en cada tipo de prenda. «eje»: el atributo de la talla
    tallasPorTipo: [{ eje: 'talla', t: 'Polos y casacas' }, { eje: 'talla-pantalon', t: 'Pantalones' }, { eje: 'talla-calzado', t: 'Calzado' }],
    // Cuántos colores y cuántas categorías favoritas se muestran
    gustosMax: 3
  });
  // Saludar por su cumpleaños pide el mismo permiso que recordarle un cobro
  Object.assign(D.permisosAcciones, { 'cumple-saludar': { accion: 'recordar-cobro' }, 'cumple-enviar': { accion: 'recordar-cobro' } });
  // Propuesta: cambiar los datos de una ficha, y sus campos a su medida, pide lo mismo que crearla: la del cliente,
  // quien vende; la del proveedor, quien compra. Anotar su cumpleaños o su permiso de novedades es cambiar sus datos.
  // Su límite lo pone quien cambia las reglas de la tienda (D.limiteCliente)
  Object.assign(D.permisosAcciones, {
    'datos-cliente': { accion: 'nuevo-cliente' }, 'datos-proveedor': { accion: 'nuevo-proveedor' },
    'cumple-anotar': { accion: 'datos-cliente' }, 'permiso-mensajes': { accion: 'datos-cliente' }, 'limite-cliente': D.limiteCliente.permiso,
    'recordar-enviar': { accion: 'recordar-cobro' }
  });
  var PROP = '<span class="etiqueta o4-prop">Propuesta</span>', DIA = 86400000;
  vistaC.cumple = 'semana';
  function dos(n) { return String(n).padStart(2, '0'); }
  function listaY(n) { return n.length > 1 ? n.slice(0, -1).join(', ') + ' y ' + n[n.length - 1] : (n[0] || ''); }

  /* ---------- El cumpleaños ---------- */
  var fDiaSemana = new Intl.DateTimeFormat(D.idioma, { weekday: 'long', day: 'numeric' }), fMes = new Intl.DateTimeFormat(D.idioma, { month: 'long' });
  // El cumpleaños de un cliente, «MM-DD», o '' si no lo tiene anotado. Manda lo que se anotó en su ficha
  C.cumpleDe = function (id) {
    if (!id || id === 'publico') return '';
    var c = C.cliente(id), n = D.cumpleEjemplo[id];
    if (c.cumple != null) return c.cumple;
    if (n == null) return '';
    var d = new Date(C.dia(n));
    return dos(d.getMonth() + 1) + '-' + dos(d.getDate());
  };
  // Anota su cumpleaños («MM-DD», o '' para quitarlo) y devuelve el que tenía, para deshacer con la misma función.
  // Para que otras pantallas (puntos, automatizaciones) lo anoten en el mismo sitio y no en uno propio
  C.anotarCumple = function (id, mmdd) {
    if (!id || id === 'publico') return '';
    var antes = C.cumpleDe(id), b = (C.E.clientesEdit = C.E.clientesEdit || {});
    b[id] = Object.assign(b[id] || {}, { cumple: mmdd || '' });
    C.guardar();
    return antes;
  };
  // El día que cumple entre dos fechas, o null. Mira el año pasado, este y el próximo: el rango puede cruzar el año
  function cumpleEntre(mmdd, desde, hasta) {
    if (!mmdd) return null;
    var p = String(mmdd).split('-'), y = new Date(C.HOY).getFullYear();
    for (var a = y - 1; a <= y + 1; a++) { var t = new Date(a, +p[0] - 1, +p[1], 12).getTime(); if (t >= desde && t <= hasta) return t; }
    return null;
  }
  // Hoy, esta semana y este mes, como [desde, hasta]
  function rangoCumple(cual) {
    var h = new Date(C.HOY), atras = (h.getDay() - D.semanaEmpieza + 7) % 7;
    if (cual === 'hoy') return [C.dia(0, '00:00'), C.dia(0, '23:59')];
    if (cual === 'semana') return [C.dia(-atras, '00:00'), C.dia(6 - atras, '23:59')];
    return [new Date(h.getFullYear(), h.getMonth(), 1).getTime(), new Date(h.getFullYear(), h.getMonth() + 1, 0, 23, 59).getTime()];
  }
  // Su cumpleaños más cercano: el de esta semana, aunque ya pasó, o el que viene
  function cumpleCerca(id) { return cumpleEntre(C.cumpleDe(id), rangoCumple('semana')[0], C.HOY + 365 * DIA); }
  function enEstaSemana(t) { var s = rangoCumple('semana'); return t != null && t >= s[0] && t <= s[1]; }
  // «Cumple hoy», «Cumple el domingo 6», «Cumplió ayer», «Cumple el 19 de diciembre»
  function cumpleTxt(t) {
    var n = C.diasHasta(t), dia = Math.abs(n) < 7 ? fDiaSemana.format(new Date(t)) : C.diaMes(t);
    if (n === 0) return 'Cumple hoy';
    if (n === 1) return 'Cumple mañana';
    if (n === -1) return 'Cumplió ayer';
    return (n > 0 ? 'Cumple el ' : 'Cumplió el ') + dia;
  }
  // La misma idea, en una frase: «Hoy cumple años», «Cumple años el domingo 6»
  function cumpleFrase(t) {
    var n = C.diasHasta(t);
    if (n === 0) return 'Hoy cumple años';
    if (n === 1) return 'Mañana cumple años';
    if (n === -1) return 'Ayer cumplió años';
    return (n > 0 ? 'Cumple años el ' : 'Cumplió años el ') + (Math.abs(n) < 7 ? fDiaSemana.format(new Date(t)) : C.diaMes(t));
  }
  // El día y el mes, sin el año: «4 de diciembre»
  function cumpleFecha(mmdd) { var p = String(mmdd).split('-'); return C.diaMes(new Date(2000, +p[0] - 1, +p[1]).getTime()); }
  function mesNombre(m) { var t = fMes.format(new Date(2000, m - 1, 1)); return t.charAt(0).toUpperCase() + t.slice(1); }
  // Los saludos que se le enviaron: se anexan, nunca se borran. El de este cumpleaños es el de los últimos días
  function saludos(id) { return ((C.E.saludosCumple || {})[id] || []); }
  function saludoDe(id, t) { var l = saludos(id).filter(function (s) { return t != null && s.fecha >= t - D.cumpleSaludoDias * DIA; }); return l.length ? l[l.length - 1] : null; }
  // Los clientes que cumplen hoy, esta semana o este mes, del primero al último
  function cumplenEn(cual) {
    var r = rangoCumple(cual);
    return C.clientes().filter(function (c) { return c.id !== 'publico'; }).map(function (c) { return { c: C.cliente(c.id), t: cumpleEntre(C.cumpleDe(c.id), r[0], r[1]) }; })
      .filter(function (x) { return x.t != null; }).sort(function (a, b) { return a.t - b.t; });
  }

  /* ---------- Saludar por WhatsApp: el mensaje se ve y se cambia antes de enviar ---------- */
  C.saludarCumple = function (id) {
    var c = C.cliente(id), t = cumpleCerca(id), x = permisoActual(id);
    if (t == null) { C.aviso('No tiene anotado su cumpleaños. Anótelo en su ficha, en Datos.', { icono: 'calendar' }); return; }
    var texto = C.llenarPlantilla(D.mensajeCumple, { cliente: c.ruc ? c.nombre : c.nombre.split(' ')[0], negocio: C.negocio().nombre });
    C.panel({
      titulo: 'Saludar a ' + c.nombre,
      html: '<p class="medio">' + e(cumpleFrase(t)) + (Math.abs(C.diasHasta(t)) < 2 ? ', ' + e(C.diaMes(t)) : '') + '.</p>' +
        (x && x.acepta ? '' : '<p class="aviso info">' + C.ic('message', 'ic-16') + '<span>No aceptó recibir novedades: envíele solo el saludo, sin ofertas.</span></p>') +
        '<div class="campo"><label for="cum-texto">Mensaje ' + PROP + '</label><textarea class="control" id="cum-texto" rows="5" maxlength="600">' + e(texto) + '</textarea>' +
        '<span class="campo__nota">Puede cambiarlo antes de enviar.</span></div>' +
        '<p class="medio chico">Se abre WhatsApp en su celular con el mensaje listo para ' + e(c.celular || 'su cliente') + '. Usted lo envía.</p>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" data-accion="cumple-enviar" data-id="' + e(id) + '">' + C.ic('whatsapp') + 'Abrir WhatsApp</button>'
    });
  };
  // Para Inicio: quienes cumplen años hoy y todavía no tienen su saludo. Lo ve quien puede saludar
  function avisosCumple() {
    if (!C.E || !C.puedeAccion('cumple-saludar') || C.rutaSinPermiso('clientes') || C.moduloApagado('clientes')) return [];
    var hoy = cumplenEn('hoy').filter(function (x) { return !saludoDe(x.c.id, x.t); }), nombres = hoy.map(function (x) { return x.c.nombre; });
    if (!hoy.length) return [];
    return [hoy.length === 1
      ? { id: 'cumple-' + hoy[0].c.id, tono: '', icono: 'calendar', titulo: 'Hoy cumple años ' + nombres[0], texto: 'Mándele un saludo por WhatsApp.', ruta: 'cliente-' + hoy[0].c.id, boton: 'Saludar' }
      : { id: 'cumple-hoy', tono: '', icono: 'calendar', titulo: 'Hoy cumplen años ' + C.numero(hoy.length) + ' clientes', texto: listaY(nombres) + '. Mándeles un saludo por WhatsApp.', ruta: 'clientes-cumple', boton: 'Ver quiénes' }];
  }
  // canales.js le suma los pedidos que esperan respuesta
  C.avisosClientes = function () { return avisosCumple(); };
  // Desde Inicio: la lista de clientes con «Cumplen años hoy» ya elegido
  C.ruta('clientes-cumple', function () { vistaC.filtro = 'cumple'; vistaC.cumple = 'hoy'; location.replace('#clientes'); });

  /* ---------- Lo que suele comprar: sale de sus compras, menos lo que devolvió ---------- */
  function llevadas(v, i) { return Math.max(0, v.lineas[i].cant - suma((v.devoluciones || []).filter(function (d) { return d.linea === i; }), function (d) { return d.cant; })); }
  function gustosDe(id) {
    var ventas = C.cuentaCliente(id).ventas, tallas = {}, colores = {}, cats = {}, dias = {};
    var esTalla = function (aid) { return D.tallasPorTipo.some(function (x) { return x.eje === aid; }); };
    ventas.forEach(function (v) {
      var d = new Date(v.fecha); d.setHours(0, 0, 0, 0); dias[d.getTime()] = 1;
      v.lineas.forEach(function (l, i) {
        var p = C.producto(l.p), n = llevadas(v, i), vals = String(l.v || '').split('|');
        if (!p || !n) return;
        cats[p.cat] = (cats[p.cat] || 0) + n;
        (p.ejes || []).forEach(function (eje, j) {
          var a = C.atributo(eje.a), val = vals[j];
          if (!a || !val) return;
          if (a.tipo === 'color') { var k = eje.a + '|' + val; colores[k] = (colores[k] || 0) + n; }
          else if (esTalla(eje.a)) { var b = tallas[eje.a] = tallas[eje.a] || {}; b[val] = (b[val] || 0) + n; }
        });
      });
    });
    var orden = function (o) { return Object.keys(o).map(function (k) { return [k, o[k]]; }).sort(function (a, b) { return b[1] - a[1]; }); };
    var visitas = Object.keys(dias).map(Number).sort(function (a, b) { return a - b; });
    return {
      compras: ventas.length,
      tallas: D.tallasPorTipo.map(function (x) { var o = orden(tallas[x.eje] || {}); return o.length ? { t: x.t, eje: x.eje, val: o[0][0] } : null; }).filter(Boolean),
      colores: orden(colores).slice(0, D.gustosMax).map(function (o) { var k = o[0].split('|'); return { aid: k[0], val: k[1] }; }),
      cats: orden(cats).slice(0, D.gustosMax).map(function (o) { return o[0]; }),
      cada: visitas.length > 1 ? Math.max(1, Math.round((visitas[visitas.length - 1] - visitas[0]) / DIA / (visitas.length - 1))) : null,
      ultima: ventas.reduce(function (a, v) { return Math.max(a, v.fecha); }, 0)
    };
  }
  function haceDias(ms) { var n = -C.diasHasta(ms); return n <= 0 ? 'hoy' : n === 1 ? 'ayer' : 'hace ' + n + ' días'; }
  function vuelveHTML(g) {
    if (!g.compras) return '<span class="suave">Todavía no le compra.</span>';
    if (g.cada == null) return '<span>Vino una vez, ' + haceDias(g.ultima) + '.</span>';
    return '<span><b>' + (g.cada === 1 ? 'Casi todos los días' : g.cada < 60 ? 'Cada ' + g.cada + ' días' : 'Cada ' + Math.round(g.cada / 30) + ' meses') + '</b>, en promedio. La última vez, ' + haceDias(g.ultima) + '.</span>';
  }
  function gustosHTML(id) {
    if (id === 'publico') return '';
    var g = gustosDe(id), c = C.cliente(id), mmdd = C.cumpleDe(id), t = mmdd ? cumpleCerca(id) : null;
    var pastilla = function (html) { return '<span class="etiqueta cl-gusto">' + html + '</span>'; };
    var fila = function (rot, val) { return '<dt>' + rot + '</dt><dd>' + val + '</dd>'; };
    var nada = '<span class="suave">Todavía no hay compras con este dato.</span>';
    return '<section class="tarjeta bloque cl-gustos" aria-labelledby="t-gustos"><div class="bloque__enc"><h2 id="t-gustos">Lo que suele comprar</h2>' +
        '<span class="suave chico">' + (g.compras ? 'Sale de sus ' + C.cuenta(g.compras, 'compra', 'compras') : 'Sale de sus compras') + '</span></div>' +
      '<dl class="cl-gustos__filas">' +
        fila('Sus tallas', g.tallas.length ? g.tallas.map(function (x) { return pastilla('<span class="cl-gusto__de">' + e(x.t) + '</span><b>' + e(C.valor(x.eje, x.val).nombre) + '</b>'); }).join('') : nada) +
        fila('Sus colores', g.colores.length ? g.colores.map(function (x) { return pastilla(C.valorHTML(x.aid, x.val)); }).join('') : nada) +
        fila('Lo que más compra', g.cats.length ? g.cats.map(function (k) { return pastilla(e(C.categoria(k).nombre)); }).join('') : nada) +
        fila('Cada cuánto vuelve', vuelveHTML(g)) +
        (mmdd ? fila('Cumpleaños', '<span>' + e(cumpleFecha(mmdd)) + '</span>' + (enEstaSemana(t) ? C.estadoHTML({ t: cumpleTxt(t), tono: C.diasHasta(t) === 0 ? 'ok' : 'neutro', ic: 'calendar' }) : ''))
          : c.ruc ? '' : fila('Cumpleaños', '<span class="suave">No lo tiene anotado.</span><button class="enlace chico" data-accion="cumple-anotar">Anotarlo</button>')) +
      '</dl></section>';
  }
  // Arriba de la ficha, la semana de su cumpleaños: con su botón para saludar, o con el saludo que ya se envió
  function cumpleAvisoHTML(id) {
    var t = cumpleCerca(id), c = C.cliente(id);
    if (!enEstaSemana(t)) return '';
    var sal = saludoDe(id, t), hoy = C.diasHasta(t) === 0;
    return '<div class="aviso ' + (hoy ? 'ok' : 'info') + ' aviso-fila cl-cumple-aviso">' + C.ic('calendar', 'ic-16') + '<span><b>' + e(cumpleFrase(t)) + '.</b>' +
        (sal ? ' Le envió su saludo ' + C.diaHora(sal.fecha).toLowerCase() + '.' : c.celular ? ' Mándele un saludo por WhatsApp.' : ' No tiene celular anotado para saludarle por WhatsApp.') + '</span>' +
      (!sal && c.celular ? '<button class="btn btn-2" data-accion="cumple-saludar" data-id="' + e(id) + '">' + C.ic('whatsapp') + 'Saludar por WhatsApp</button>' : '') + '</div>';
  }
  // En la lista «Cumplen años»: cuándo cumple y su saludo
  function filaCumple(x) {
    var sal = saludoDe(x.c.id, x.t), n = C.diasHasta(x.t);
    var fin = sal ? C.estadoHTML({ t: 'Lo saludó ' + C.diaHora(sal.fecha).toLowerCase(), tono: 'ok', ic: 'check' })
      : x.c.celular ? '<button class="btn btn-2" data-accion="cumple-saludar" data-id="' + e(x.c.id) + '">' + C.ic('whatsapp') + 'Saludar por WhatsApp</button>'
      : C.estadoHTML({ t: 'Sin celular anotado', tono: 'neutro', ic: 'smartphone' });
    return '<div class="fila-ajuste"><span class="tarea__ico' + (n === 0 ? ' tono-ok' : '') + '">' + C.ic('calendar') + '</span>' +
      '<span class="fila-ajuste__texto"><a class="cl-nombre" href="#cliente-' + e(x.c.id) + '">' + e(x.c.nombre) + '</a>' +
        '<span class="suave chico">' + e(cumpleTxt(x.t)) + (Math.abs(n) < 2 ? ', ' + e(C.diaMes(x.t)) : '') + '</span></span>' +
      '<span class="fila-ajuste__fin">' + fin + '</span></div>';
  }
  // La vista «Cumplen años»: hoy, esta semana o este mes, del primero al último, con su saludo
  function cumpleVistaHTML(todos, cumples) {
    var f = D.cumpleFiltros.find(function (x) { return x.id === vistaC.cumple; }) || D.cumpleFiltros[0];
    var lista = cumples[f.id].filter(function (x) { return !vistaC.q || C.coincide([x.c.nombre, x.c.dni, x.c.ruc, (x.c.celular || '').replace(/\s/g, ''), x.c.celular].join(' '), vistaC.q); });
    var sin = todos.filter(function (x) { return !x.c.ruc && !C.cumpleDe(x.c.id); }).length;
    return '<div class="segmento cl-cuando" role="radiogroup" aria-label="Cuándo cumplen">' + D.cumpleFiltros.map(function (y) {
        return '<button type="button" role="radio" aria-checked="' + (y.id === f.id) + '" data-accion="cumple-cuando" data-valor="' + y.id + '">' + e(y.t) + '<span class="cuenta">' + C.numero(cumples[y.id].length) + '</span></button>';
      }).join('') + '</div>' +
      (lista.length ? '<div class="tabla-caja lista-simple cl-cumples">' + lista.map(filaCumple).join('') + '</div>'
        : '<div class="tabla-caja">' + C.vacio({ icono: 'calendar', titulo: vistaC.q ? 'No hay clientes con «' + vistaC.q + '»' : f.vacio, texto: 'El cumpleaños se anota en la ficha de cada cliente, en Datos.' }) + '</div>') +
      (sin ? '<p class="campo__nota">' + C.cuenta(sin, 'cliente no tiene', 'clientes no tienen') + ' su cumpleaños anotado.</p>' : '');
  }
  // El cumpleaños en Datos: el día y el mes, sin el año. Las dos listas llenan un solo dato, «MM-DD»
  // «quieto»: quien no cambia los datos de la ficha lo ve sin poder elegir
  function cumpleCampos(id, quieto) {
    var v = C.cumpleDe(id), p = v ? v.split('-') : ['', ''], dias = [], meses = [], no = quieto ? ' disabled' : '';
    for (var d = 1; d <= 31; d++) dias.push('<option value="' + dos(d) + '"' + (dos(d) === p[1] ? ' selected' : '') + '>' + d + '</option>');
    for (var m = 1; m <= 12; m++) meses.push('<option value="' + dos(m) + '"' + (dos(m) === p[0] ? ' selected' : '') + '>' + e(mesNombre(m)) + '</option>');
    return '<div class="campo"><span class="campo__rotulo" id="r-cumple">Cumpleaños, si quiere</span>' +
      '<div class="cl-cumple-campos" role="group" aria-labelledby="r-cumple">' +
        '<select class="control" id="d-cumple-dia" data-cambio="cumple-campo" aria-label="Día"' + no + '><option value="">Día</option>' + dias.join('') + '</select>' +
        '<select class="control" id="d-cumple-mes" data-cambio="cumple-campo" aria-label="Mes"' + no + '><option value="">Mes</option>' + meses.join('') + '</select></div>' +
      '<input type="hidden" id="d-cumple" data-dato="cumple" value="' + e(v) + '">' +
      '<span class="campo__nota">Solo el día y el mes. Sirve para saludarle por WhatsApp.</span><div id="d-cumple-msg"></div></div>';
  }
  Object.assign(C.acciones, {
    'cumple-cuando': function (el) { vistaC.cumple = el.dataset.valor; pintarClientes(); },
    'cumple-saludar': function (el) { C.saludarCumple(el.dataset.id); },
    'cumple-enviar': function (el) {
      var id = el.dataset.id, c = C.cliente(id), ta = document.getElementById('cum-texto'), texto = ta ? ta.value.trim() : '';
      if (!texto) { C.aviso('Escriba el saludo antes de abrir WhatsApp.', { icono: 'alert' }); if (ta) ta.focus(); return; }
      var E = C.E, k = { fecha: C.ahora(), quien: E.sesion.persona, texto: texto };
      ((E.saludosCumple = E.saludosCumple || {})[id] = E.saludosCumple[id] || []).push(k);
      C.guardar(); C.cerrarTodo(); C.resolver();
      C.aviso('Listo. Anotamos que saludó a ' + (c.ruc ? c.nombre : c.nombre.split(' ')[0]) + ' hoy a las ' + C.hora(k.fecha) + '.', { icono: 'whatsapp', boton: 'Deshacer', fn: function () {
        var l = (C.E.saludosCumple || {})[id] || [], i = l.findIndex(function (s) { return s.fecha === k.fecha && s.quien === k.quien; });
        if (i >= 0) l.splice(i, 1);
        C.guardar(); C.resolver();
      } });
    },
    // «Anotarlo»: abre Datos y lleva a la fecha
    'cumple-anotar': function () {
      pestana.cliente = 'datos'; C.resolver();
      setTimeout(function () { var s = document.getElementById('d-cumple-dia'); if (s) { s.scrollIntoView({ block: 'center' }); s.focus({ preventScroll: true }); } }, 60);
    },
    // El día y el mes llenan el dato escondido; si falta uno o el día no existe, se avisa y el dato no cambia
    'cumple-campo': function () {
      var d = document.getElementById('d-cumple-dia').value, m = document.getElementById('d-cumple-mes').value, out = document.getElementById('d-cumple'), msg = document.getElementById('d-cumple-msg');
      var err = !d && !m ? '' : !m ? 'Elija también el mes.' : !d ? 'Elija también el día.' : new Date(2000, +m - 1, +d).getMonth() !== +m - 1 ? mesNombre(+m) + ' no tiene ' + (+d) + ' días.' : '';
      msg.innerHTML = err ? '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(err) + '</span></p>' : '';
      if (!d && !m) out.value = ''; else if (!err) out.value = m + '-' + d;
    }
  });

  // Lo que el negocio cambió de un cliente o proveedor de ejemplo
  var baseCliente = C.cliente, baseProveedor = C.proveedor, baseProveedores = C.proveedores;
  function limiteEjemplo(id) { var x = D.limitesEjemplo[id]; return x ? { limite: x.limite, limiteDesde: C.dia(x.dias, x.hora), limiteQuien: x.quien } : null; }
  // Los proveedores del extranjero y los talleres de ejemplo (ola 4) están en canales.js, que carga después
  function deOla4(id) { return (D.proveedoresOla4 || []).find(function (p) { return p.id === id; }); }
  C.proveedores = function () { return baseProveedores().concat(D.proveedoresOla4 || []); };
  C.cliente = function (id) { var c = baseCliente(id), ej = limiteEjemplo(id), o = ((C.E && C.E.clientesEdit) || {})[id]; return o || ej ? Object.assign({}, c, ej, o) : c; };
  C.proveedor = function (id) { var c = deOla4(id) || baseProveedor(id), o = ((C.E && C.E.proveedoresEdit) || {})[id]; return o ? Object.assign({}, c, o) : c; };

  // El número va en letra de máquina; «Del extranjero» o «Sin documento», en letra normal
  function docHTML(c) { return (c.ruc || c.dni || c.doc ? '<span class="mono">' : '<span>') + e(docTexto(c)) + '</span>'; }
  function docTexto(c) { return c.ruc ? 'RUC ' + c.ruc : c.dni ? 'DNI ' + c.dni : c.doc ? c.doc : c.extranjero ? 'Del extranjero' + (c.pais ? ', ' + c.pais : '') : 'Sin documento'; }
  // Ola 4: lo que debe a un proveedor fuera de sus compras (confección o consignación) y su mercadería en consignación
  function otrasDeudas(id) { return C.deudasProveedores ? C.deudasProveedores().filter(function (d) { return d.prov === id && (d.tipo === 'orden' || d.tipo === 'consigna'); }) : []; }
  function consignaDe(id) {
    var x = C.ola4 ? C.ola4() : null;
    if (!x) return 0;
    return x.dejadas.filter(function (d) { return d.cliente === id && !d.cerrada; }).reduce(function (a, d) {
      return a + d.lineas.reduce(function (b, l) { return b + l.dejadas - l.vendidas - l.recogidas; }, 0); }, 0);
  }
  function suma(lista, fn) { return lista.reduce(function (a, x) { return a + fn(x); }, 0); }
  function r2(n) { return Math.round(n * 100) / 100; }
  // En qué moneda le compra a un proveedor del extranjero: es un dato de la importación (ola 4), no un texto fijo
  function monedaImportacion() { return (D.importacion && D.importacion.nombre) || D.monedaImportacion.nombre; }

  /* ---------- Datos sensibles: lo que debe un cliente y sus adelantos (RNF-PRI-05) ---------- */
  function veDeuda() { return C.veSensible('deuda'); }
  // El permiso que hace falta, con el nombre que le da el catálogo
  function permisoDeudaTxt() {
    var s = D.datosSensibles.find(function (t) { return t.id === 'deuda'; }), def = s && C.permisoDef(s.permiso);
    return def ? def.t : '';
  }
  // A quien no tiene el permiso no se le muestra la deuda: un renglón le dice por qué
  function porQueHTML(que) {
    return '<p class="c3-porque">' + C.ic('lock', 'ic-16') + '<span>' + que + ' quien tiene el permiso «' + e(permisoDeudaTxt()) + '».</span></p>';
  }
  // «Quién vio esto» al pie de una cifra: el botón de equipo.js, que solo sale para quien puede ver el registro
  function quienVioCifra(de, texto) { var b = C.quienVioHTML('deuda', de, texto); return b ? '<span class="cifra__enlace">' + b + '</span>' : ''; }

  /* ---------- Cuentas ---------- */
  C.cuentaCliente = function (id) {
    var ventas = C.E.ventas.filter(function (v) { return v.cliente === id && !v.anulada; });
    var deben = ventas.filter(function (v) { return C.porCobrar(v) > 0; }).sort(function (a, b) { return (a.vence || a.fecha) - (b.vence || b.fecha); });
    return {
      ventas: ventas, deben: deben,
      total: suma(ventas, function (v) { return C.totalVenta(v) - C.devuelto(v); }),
      debe: suma(deben, C.porCobrar),
      vencido: suma(deben.filter(function (v) { return v.vence && C.diasHasta(v.vence) < 0; }), C.porCobrar),
      ultima: ventas.reduce(function (a, v) { return Math.max(a, v.fecha); }, 0)
    };
  };
  C.cuentaProveedor = function (id) {
    var compras = C.E.compras.filter(function (c) { return c.prov === id && !c.anulada; });
    var debe = compras.filter(function (c) { return C.porPagar(c) > 0; }).sort(function (a, b) { return a.vence - b.vence; });
    return {
      compras: compras, pendientes: debe,
      total: suma(compras, C.totalCompra),
      debe: suma(debe, C.porPagar),
      vencido: suma(debe.filter(function (c) { return C.diasHasta(c.vence) < 0; }), C.porPagar),
      ultima: compras.reduce(function (a, c) { return Math.max(a, c.fecha); }, 0)
    };
  };
  // «Le debe S/ 120, venció hace 3 días»: una frase con ícono y palabra
  C.estadoDeuda = function (monto, primero, palabra) {
    if (monto <= 0.005) return { t: 'Al día', tono: 'ok', ic: 'circle-check' };
    var vence = primero && (primero.vence || null), t = palabra + ' ' + C.soles(monto);
    if (!vence) return { t: t, tono: 'neutro', ic: 'clock' };
    var vencida = C.diasHasta(vence) < 0;
    return { t: t + ', ' + C.cuando(vence, 'vence', 'venció'), tono: vencida ? 'error' : 'neutro', ic: vencida ? 'alert' : 'clock' };
  };

  /* ---------- Recordar un cobro por WhatsApp ---------- */
  // {cliente}, {monto}... se llenan todas las veces que aparezcan; lo que no se conoce queda como está
  C.llenarPlantilla = function (txt, datos) { return String(txt).replace(/\{(\w+)\}/g, function (x, k) { return datos[k] != null ? datos[k] : x; }); };
  C.recordarCobro = function (id) {
    // RNF-PRI-05: el recordatorio muestra cuánto debe; lo abre quien puede ver la deuda, y queda anotado
    if (!veDeuda()) { C.aviso('No tiene permiso para ver cuánto debe este cliente. Pídaselo al dueño del negocio.', { icono: 'lock' }); return; }
    C.anotarConsulta('deuda', id, D.consultaDesde.recordar);
    var cli = C.cliente(id), cu = C.cuentaCliente(id), primera = cu.deben[0];
    var texto = C.llenarPlantilla(C.E.plantillas.recordatorio, { cliente: cli.nombre.split(' ')[0], negocio: C.negocio().nombre,
      monto: C.soles(cu.debe), fecha: primera ? C.fecha(primera.fecha) : '' });
    C.panel({
      titulo: 'Recordar a ' + cli.nombre,
      html: '<div class="vuelto"><span class="medio">Le debe</span><b>' + C.soles(cu.debe) + '</b></div>' +
        '<div class="campo"><label for="rec-texto">Mensaje</label><textarea class="control" id="rec-texto" rows="6">' + e(texto) + '</textarea>' +
        '<span class="campo__nota">Puede cambiarlo antes de enviar. El mensaje de siempre se cambia en Ajustes, Avisos y mensajes.</span></div>' +
        '<p class="medio chico">Se abre WhatsApp en su celular con el mensaje listo para ' + e(cli.celular || 'su cliente') + '. Usted lo envía.</p>',
      pie: '<button class="btn btn-principal" data-accion="recordar-enviar" data-id="' + e(id) + '">' + C.ic('whatsapp') + 'Abrir WhatsApp</button>'
    });
  };
  C.acciones['recordar-enviar'] = function (el) {
    var id = el.dataset.id;
    C.E.recordatorios = C.E.recordatorios || {};
    C.E.recordatorios[id] = C.ahora(); C.guardar(); C.cerrarTodo(); C.resolver();
    C.aviso('Listo. Anotamos que le recordó hoy a las ' + C.hora(C.ahora()) + '.', { icono: 'whatsapp' });
  };
  C.acciones['recordar-cobro'] = function (el) { C.recordarCobro(el.dataset.id); };

  /* ---------- La lista ---------- */
  function cabecera(cual) {
    return C.encabezado({ titulo: 'Clientes y proveedores',
      acciones: '<button class="btn btn-2" data-accion="exportar-terceros">' + C.ic('download') + 'Exportar</button>' +
        (cual === 'clientes' ? '<button class="btn btn-principal" data-accion="nuevo-cliente">' + C.ic('plus') + 'Nuevo cliente</button>'
          : !C.puedeComprar || C.puedeComprar() ? '<button class="btn btn-principal" data-accion="nuevo-proveedor">' + C.ic('plus') + 'Nuevo proveedor</button>' : '') }) +
      C.pestanas('terceros', [['clientes', 'Clientes'], ['proveedores', 'Proveedores']], cual);
  }
  C.acciones['pestana-terceros'] = function (v) { C.ir(v); };
  C.acciones['exportar-terceros'] = function () { C.aviso('Descargamos la lista en una hoja de cálculo.', { icono: 'download' }); };

  C.ruta('clientes', function () {
    var html = '<div class="pagina">' + cabecera('clientes') +
      '<div class="filtros filtros-uno"><div class="campo"><label for="c-q">Buscar clientes</label><div class="control-ico">' + C.ic('search') +
        '<input class="control" id="c-q" data-entrada="c-buscar" value="' + e(vistaC.q) + '" placeholder="Nombre, DNI, RUC o celular"></div></div></div>' +
      '<div id="clientes-res" class="bloque"></div></div>';
    C.pantalla({ titulo: 'Clientes y proveedores', activo: 'clientes', html: html });
    // RNF-PRI-05: la lista muestra cuánto debe cada uno; abrirla con ese dato a la vista queda anotado
    if (veDeuda()) C.anotarConsulta('deuda', null, D.consultaDesde.lista);
    pintarClientes();
  });
  function pintarClientes() {
    // RNF-PRI-05: sin el permiso no hay filtro «Le deben», ni la suma, ni la columna «Cuenta», ni el orden por deuda
    var ve = veDeuda();
    if (!ve && vistaC.filtro === 'deben') vistaC.filtro = 'todos';
    var todos = C.clientes().filter(function (c) { return c.id !== 'publico'; }).map(function (c) { return { c: C.cliente(c.id), cu: C.cuentaCliente(c.id) }; });
    var cuenta = { deben: todos.filter(function (x) { return x.cu.debe > 0; }).length, ruc: todos.filter(function (x) { return x.c.ruc; }).length };
    var lista = todos.filter(function (x) {
      if (vistaC.filtro === 'deben' && !(x.cu.debe > 0)) return false;
      if (vistaC.filtro === 'ruc' && !x.c.ruc) return false;
      if (vistaC.q && !C.coincide([x.c.nombre, x.c.dni, x.c.ruc, (x.c.celular || '').replace(/\s/g, ''), x.c.celular].join(' '), vistaC.q)) return false;
      return true;
    }).sort(function (a, b) { return (ve ? b.cu.debe - a.cu.debe : 0) || (b.cu.ultima - a.cu.ultima); });
    var mes = todos.filter(function (x) { return x.cu.ultima && C.diasHasta(x.cu.ultima) > -30; }).length;
    // Propuesta: «Cumplen años», con su cuenta de esta semana
    var cumples = { hoy: cumplenEn('hoy'), semana: cumplenEn('semana'), mes: cumplenEn('mes') };
    var html = '<div class="chips chips-desliza" role="group" aria-label="Mostrar">' +
        [['todos', 'Todos', todos.length], ['deben', 'Le deben', cuenta.deben], ['ruc', 'Empresas con RUC', cuenta.ruc], ['cumple', 'Cumplen años', cumples.semana.length]].filter(function (f) { return ve || f[0] !== 'deben'; }).map(function (f) {
          return '<button class="chip" aria-pressed="' + (vistaC.filtro === f[0]) + '" data-accion="filtro-clientes" data-valor="' + f[0] + '">' + f[1] + '<span class="cuenta">' + f[2] + '</span></button>';
        }).join('') + '</div>' +
      '<section class="cifras" aria-label="Resumen"><div class="cifra"><span class="rotulo">Clientes</span><b>' + C.numero(todos.length) + '</b></div>' +
        (ve ? '<div class="cifra"><span class="rotulo">Le deben</span><b>' + C.soles(suma(todos, function (x) { return x.cu.debe; })) + '</b>' + quienVioCifra(null, 'Quién vio estas deudas') + '</div>' : '') +
        '<div class="cifra"><span class="rotulo">Compraron en 30 días</span><b>' + C.numero(mes) + '</b></div></section>' +
      (ve ? '' : porQueHTML('Lo que debe cada cliente lo ve'));
    if (vistaC.filtro === 'cumple') {
      html += cumpleVistaHTML(todos, cumples);
    } else if (!lista.length) {
      html += '<div class="tabla-caja">' + C.vacio({ icono: 'users', titulo: vistaC.q ? 'No hay clientes con «' + vistaC.q + '»' : vistaC.filtro === 'deben' ? 'Nadie le debe' : 'No hay clientes aquí',
        texto: vistaC.q ? 'Revise cómo lo escribió o cree el cliente.' : vistaC.filtro === 'deben' ? 'Cuando venda al crédito, aquí verá a quién cobrar.' : 'Cree el cliente y aparecerá en esta lista.',
        boton: '<button class="btn btn-2" data-accion="nuevo-cliente">' + C.ic('plus') + 'Nuevo cliente</button>' }) + '</div>';
    } else {
      html += '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Cliente</th><th class="col-ancha">Celular</th><th class="der">Compras</th><th class="der">Compró en total</th><th class="col-ancha">Última compra</th>' + (ve ? '<th>Cuenta</th>' : '') + '</tr></thead><tbody>' +
        lista.map(function (x) {
          return '<tr class="clic" data-accion="abrir-cliente" data-id="' + e(x.c.id) + '"><td><div class="doble"><a class="fila-enlace" href="#cliente-' + e(x.c.id) + '">' + e(x.c.nombre) + '</a>' + docHTML(x.c) + '</div></td>' +
            '<td class="col-ancha num">' + e(x.c.celular || '') + '</td><td class="der num">' + C.numero(x.cu.ventas.length) + '</td><td class="der num peso">' + C.soles(x.cu.total) + '</td>' +
            '<td class="col-ancha num">' + (x.cu.ultima ? C.diaCorto(x.cu.ultima) : '<span class="suave">Todavía no</span>') + '</td>' +
            (ve ? '<td class="celda-estado">' + C.estadoHTML(C.estadoDeuda(x.cu.debe, x.cu.deben[0], 'Le debe')) + '</td>' : '') + '</tr>';
        }).join('') + '</tbody></table></div>' +
        '<div class="filas">' + lista.map(function (x) {
          return '<a class="fila-movil" href="#cliente-' + e(x.c.id) + '"><b class="fila-movil__titulo">' + e(x.c.nombre) + '</b><b class="fila-movil__monto num">' + C.soles(x.cu.total) + '</b>' +
            (ve ? '<span class="fila-movil__estado">' + C.estadoHTML(C.estadoDeuda(x.cu.debe, x.cu.deben[0], 'Le debe')) + '</span>' : '') +
            '<span class="fila-movil__meta suave chico">' + C.cuenta(x.cu.ventas.length, 'compra', 'compras') + (x.cu.ultima ? ', la última ' + C.diaCorto(x.cu.ultima).toLowerCase() : '') + '</span></a>';
        }).join('') + '</div></div>';
    }
    document.getElementById('clientes-res').innerHTML = html;
  }

  C.ruta('proveedores', function () {
    var html = '<div class="pagina">' + cabecera('proveedores') +
      '<div class="filtros filtros-uno"><div class="campo"><label for="p-q">Buscar proveedores</label><div class="control-ico">' + C.ic('search') +
        '<input class="control" id="p-q" data-entrada="p-buscar" value="' + e(vistaP.q) + '" placeholder="Nombre, RUC o lo que le vende"></div></div></div>' +
      '<div id="prov-res" class="bloque"></div></div>';
    C.pantalla({ titulo: 'Proveedores', activo: 'clientes', html: html });
    pintarProveedores();
  });
  function pintarProveedores() {
    // Lo que el negocio debe a cada proveedor lo ve quien tiene el permiso de pagos
    var veP = C.vePagos();
    var todos = C.proveedores().map(function (p) { return { p: C.proveedor(p.id), cu: C.cuentaProveedor(p.id) }; });
    var lista = todos.filter(function (x) {
      var vende = (x.p.vende || []).map(function (id) { var pr = C.producto(id); return pr ? pr.nombre : ''; }).join(' ');
      return !vistaP.q || C.coincide([x.p.nombre, x.p.ruc, x.p.contacto, vende].join(' '), vistaP.q);
    }).sort(function (a, b) { return (veP ? b.cu.debe - a.cu.debe : 0) || (b.cu.ultima - a.cu.ultima); });
    var html = '<section class="cifras" aria-label="Resumen"><div class="cifra"><span class="rotulo">Proveedores</span><b>' + C.numero(todos.length) + '</b></div>' +
      (!veP ? '' : '<div class="cifra"><span class="rotulo">Usted debe</span><b>' + C.soles(suma(todos, function (x) { return x.cu.debe; })) + '</b></div>' +
      '<div class="cifra"><span class="rotulo">Les compró en 30 días</span><b>' + C.soles(suma(C.E.compras.filter(function (c) { return !c.anulada && C.diasHasta(c.fecha) > -30; }), C.totalCompra)) + '</b></div>') + '</section>';
    if (!lista.length) {
      html += '<div class="tabla-caja">' + C.vacio({ icono: 'truck', titulo: 'No hay proveedores con «' + vistaP.q + '»', texto: 'Revise cómo lo escribió o cree el proveedor.',
        boton: '<button class="btn btn-2" data-accion="nuevo-proveedor">' + C.ic('plus') + 'Nuevo proveedor</button>' }) + '</div>';
    } else {
      html += '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Proveedor</th><th class="col-ancha">Contacto</th><th class="der">Le compra</th><th class="col-ancha">Última compra</th>' + (veP ? '<th>Cuenta</th>' : '') + '</tr></thead><tbody>' +
        lista.map(function (x) {
          return '<tr class="clic" data-accion="abrir-proveedor" data-id="' + e(x.p.id) + '"><td><div class="doble"><a class="fila-enlace" href="#proveedor-' + e(x.p.id) + '">' + e(x.p.nombre) + '</a>' + docHTML(x.p) + '</div></td>' +
            '<td class="col-ancha"><div class="doble"><span>' + e(x.p.contacto || '') + '</span><span class="num">' + e(x.p.celular || '') + '</span></div></td>' +
            '<td class="der">' + C.cuenta((x.p.vende || []).length, 'producto', 'productos') + '</td>' +
            '<td class="col-ancha num">' + (x.cu.ultima ? C.diaCorto(x.cu.ultima) : '<span class="suave">Todavía no</span>') + '</td>' +
            (veP ? '<td class="celda-estado">' + C.estadoHTML(C.estadoDeuda(x.cu.debe, x.cu.pendientes[0], 'Le debe')) + '</td>' : '') + '</tr>';
        }).join('') + '</tbody></table></div>' +
        '<div class="filas">' + lista.map(function (x) {
          return '<a class="fila-movil" href="#proveedor-' + e(x.p.id) + '"><b class="fila-movil__titulo">' + e(x.p.nombre) + '</b><b class="fila-movil__monto num">' + (veP && x.cu.debe > 0 ? C.soles(x.cu.debe) : '') + '</b>' +
            (veP ? '<span class="fila-movil__estado">' + C.estadoHTML(C.estadoDeuda(x.cu.debe, x.cu.pendientes[0], 'Le debe')) + '</span>' : '') +
            '<span class="fila-movil__meta suave chico">' + C.cuenta((x.p.vende || []).length, 'producto', 'productos') + (x.p.contacto ? ', ' + e(x.p.contacto) : '') + '</span></a>';
        }).join('') + '</div></div>';
    }
    document.getElementById('prov-res').innerHTML = html;
  }

  /* ---------- Estado de cuenta: lo que compró y lo que pagó, con el saldo ---------- */
  function estadoCuenta(movs, cargo, abono) {
    movs.sort(function (a, b) { return a.fecha - b.fecha; });
    var saldo = 0;
    movs.forEach(function (m) { saldo += (m.cargo || 0) - (m.abono || 0); m.saldo = Math.round(saldo * 100) / 100; });
    var ult = movs.slice(-20).reverse();
    return '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Fecha</th><th>Detalle</th><th class="der">' + cargo + '</th><th class="der">' + abono + '</th><th class="der">Saldo</th></tr></thead><tbody>' +
      ult.map(function (m) {
        return '<tr><td class="num">' + C.diaHora(m.fecha) + '</td><td><a href="#' + e(m.ruta) + '">' + C.sinCorte(e(m.t)) + '</a></td>' +
          '<td class="der num">' + (m.cargo ? C.soles(m.cargo) : '') + '</td><td class="der num">' + (m.abono ? C.soles(m.abono) : '') + '</td><td class="der num peso">' + C.soles(m.saldo) + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="filas">' + ult.map(function (m) {
        return '<a class="fila-movil" href="#' + e(m.ruta) + '"><b class="fila-movil__titulo">' + C.sinCorte(e(m.t)) + '</b><b class="fila-movil__monto num">' + (m.cargo ? '+' + C.soles(m.cargo) : '−' + C.soles(m.abono)) + '</b>' +
          '<span class="fila-movil__meta suave chico">' + C.diaHora(m.fecha) + ', saldo ' + C.soles(m.saldo) + '</span></a>';
      }).join('') + '</div>' +
      (movs.length > 20 ? '<div class="paginas"><span>Los últimos 20 de ' + movs.length + '</span><button class="enlace chico" data-accion="exportar-terceros">Descargar todo</button></div>' : '') + '</div>';
  }

  /* ---------- Ficha del cliente ---------- */
  // RNF-PRI-05: sin el permiso no hay pestaña «Estado de cuenta»; la ficha abre en «Sus compras»
  function pestanaCliente() { return !veDeuda() && pestana.cliente === 'cuenta' ? 'compras' : pestana.cliente; }
  C.ruta(/^cliente-(.+)$/, function (id) {
    var c = C.cliente(id), cu = C.cuentaCliente(id), rec = (C.E.recordatorios || {})[id], ve = veDeuda();
    // RNF-PRI-05: abrir la ficha con la deuda a la vista queda anotado; sin el permiso, la deuda no se muestra
    if (ve && id !== 'publico') C.anotarConsulta('deuda', id, D.consultaDesde.ficha);
    var html = '<div class="pagina">' +
      C.encabezado({ volver: ['clientes', 'Clientes'], titulo: c.nombre, bajada: docHTML(c) + (c.celular ? ', celular <span class="num">' + e(c.celular) + '</span>' : '') + (c.direccion ? ', ' + e(c.direccion) : ''),
        acciones: (c.celular ? '<button class="btn btn-2" data-accion="whatsapp-tercero" data-id="' + e(c.celular) + '">' + C.ic('whatsapp') + 'WhatsApp</button>' : '') +
          '<button class="btn btn-principal" data-accion="vender-a" data-id="' + e(id) + '">' + C.ic('plus') + 'Nueva venta</button>' }) +
      (ve && cu.debe > 0 ? '<div class="aviso' + (cu.vencido > 0 ? ' error' : ' info') + ' aviso-fila">' + C.ic(cu.vencido > 0 ? 'alert' : 'clock', 'ic-16') + '<span><b>Le debe ' + C.soles(cu.debe) + '</b> de ' + C.cuenta(cu.deben.length, 'venta', 'ventas') +
        (cu.deben[0] && cu.deben[0].vence ? '. La primera ' + C.cuando(cu.deben[0].vence, 'vence', 'venció') : '') + '.' + (rec ? ' Le recordó ' + C.diaHora(rec).toLowerCase() + '.' : '') + '</span>' +
        '<span class="botones"><button class="btn btn-2" data-accion="recordar-cobro" data-id="' + e(id) + '">' + C.ic('whatsapp') + 'Recordar</button>' +
        '<button class="btn btn-2" data-accion="registrar-cobro" data-id="' + e(cu.deben[0].id) + '">' + C.ic('hand-coins') + 'Cobrar ' + e(cu.deben[0].id) + '</button></span></div>' : '') +
      // Lo que tiene en consignación es un dato y siempre se dice; el botón sale solo si la pantalla se abre
      (consignaDe(id) ? '<div class="aviso info aviso-fila">' + C.ic('handshake', 'ic-16') + '<span>Tiene ' + C.prendas(consignaDe(id)) + ' suyas en consignación: se las paga cuando las vende.</span>' +
        (C.abre('consignaciones') ? '<a class="btn btn-2" href="#consignaciones">Ver la consignación</a>' : '') + '</div>' : '') +
      '<section class="cifras" aria-label="Resumen">' + (ve ? '<div class="cifra"><span class="rotulo">Le debe</span><b>' + C.soles(cu.debe) + '</b>' + quienVioCifra(id) + '</div>' : '') +
        '<div class="cifra"><span class="rotulo">Compró en total</span><b>' + C.soles(cu.total) + '</b></div>' +
        '<div class="cifra"><span class="rotulo">Compras</span><b>' + C.numero(cu.ventas.length) + '</b></div>' +
        '<div class="cifra"><span class="rotulo">Última compra</span><b>' + (cu.ultima ? C.diaCorto(cu.ultima) : 'Todavía no') + '</b></div></section>' +
      (ve ? '' : porQueHTML('Lo que debe este cliente y su estado de cuenta los ve')) +
      cumpleAvisoHTML(id) + gustosHTML(id) +
      // Propuesta: su tarjeta de sellos o sus puntos, según cómo premia hoy el negocio (fidelidad.js)
      (C.fidelidadFichaHTML ? C.fidelidadFichaHTML(id) : '') +
      separadoHTML(id) +
      C.pestanas('cliente', [['cuenta', 'Estado de cuenta'], ['compras', 'Sus compras'], ['datos', 'Datos']].filter(function (t) { return ve || t[0] !== 'cuenta'; }), pestanaCliente()) +
      '<div id="cli-pestana" role="tabpanel"></div></div>';
    C.pantalla({ titulo: c.nombre, activo: 'clientes', html: html });
    pintarCliente(id);
  });
  function pintarCliente(id) {
    var c = C.cliente(id), cu = C.cuentaCliente(id), caja = document.getElementById('cli-pestana'), html = '', cual = pestanaCliente(), ve = veDeuda();
    if (cual === 'cuenta') {
      var movs = [];
      // Compró suma a lo que debe; pagó y devolvió restan; si usted le devolvió el dinero, vuelve a sumar
      cu.ventas.forEach(function (v) {
        movs.push({ fecha: v.fecha, t: 'Compró, ' + v.id, cargo: C.totalVenta(v), ruta: 'venta-' + v.id });
        v.cobros.forEach(function (k) {
          movs.push(k.monto >= 0 ? { fecha: k.fecha + 1, t: 'Pagó con ' + C.medio(k.medio).nombre.toLowerCase() + ', ' + v.id, abono: k.monto, ruta: 'venta-' + v.id }
            : { fecha: k.fecha + 2, t: 'Usted le devolvió el dinero, ' + v.id, cargo: -k.monto, ruta: 'venta-' + v.id });
        });
        (v.devoluciones || []).forEach(function (d) { movs.push({ fecha: d.fecha + 1, t: 'Devolvió ' + C.cuenta(d.cant, 'prenda', 'prendas') + ', ' + v.id, abono: d.monto, ruta: 'venta-' + v.id }); });
      });
      html = limiteHTML(id) + (movs.length ? estadoCuenta(movs, 'Compró', 'Pagó') : '<div class="tabla-caja">' + C.vacio({ icono: 'receipt', titulo: 'Todavía no le compra', texto: 'Cuando le venda, aquí verá lo que compró y lo que pagó.' }) + '</div>');
    } else if (cual === 'compras') {
      var vs = cu.ventas.slice().sort(function (a, b) { return b.fecha - a.fecha; });
      // RNF-PRI-05: el estado de una venta dice si quedó saldo; sin el permiso no se muestra en ninguna
      html = vs.length ? '<div class="tabla-caja lista-simple">' + vs.map(function (v) {
        return '<a class="fila-movil" href="#venta-' + e(v.id) + '"><b class="fila-movil__titulo"><span class="mono">' + e(v.id) + '</span></b><b class="fila-movil__monto num">' + C.soles(C.totalVenta(v)) + '</b>' +
          (ve ? '<span class="fila-movil__estado">' + C.estadoHTML(C.estadoVenta(v)) + '</span>' : '') + '<span class="fila-movil__meta suave chico">' + C.diaHora(v.fecha) + ', ' + e(v.lineas.map(function (l) { return C.producto(l.p).nombre; }).join(', ')) + '</span></a>';
      }).join('') + '</div>' : '<div class="tabla-caja">' + C.vacio({ icono: 'receipt', titulo: 'Todavía no le compra', texto: 'Venda desde aquí con «Nueva venta».' }) + '</div>';
    } else {
      html = (id !== 'publico' ? permisoHTML(id) : '') + formDatos(c, 'cliente') + camposPropiosHTML(c, 'cliente');
    }
    caja.innerHTML = html;
  }

  /* ---------- Sus separaciones vivas y sus vales con saldo (ola 3) ----------
     Cada renglón lleva a su ficha si quien mira la abre (C.abre). Si el plan de hoy ya no
     trae las separaciones, lo que el cliente tiene sigue a la vista como dato, sin enlace:
     nada registrado se esconde. El adelanto de una separación es un dato sensible
     (RNF-PRI-05): sin el permiso se ve la separación y cuándo vence, no cuánto dejó
     ni cuánto le falta. Si el cliente no tiene ninguna, el bloque no sale. */
  // Un renglón que lleva a su ficha, o el mismo renglón quieto si esa pantalla no se abre
  function filaA(ruta, html) {
    return C.abre(ruta) ? '<a class="fila-movil" href="#' + e(ruta) + '">' + html + '</a>' : '<div class="fila-movil">' + html + '</div>';
  }
  function separadoHTML(id) {
    if (!C.tienda || id === 'publico') return '';
    var seps = C.tienda().separaciones.filter(function (s) { return s.cliente === id && s.situacion === 'vigente'; }).sort(function (a, b) { return a.vence - b.vence; });
    var vales = C.valesDe(id).sort(function (a, b) { return a.vence - b.vence; });
    if (!seps.length && !vales.length) return '';
    var ve = C.veSensible('adelanto');
    if (ve && seps.length) C.anotarConsulta('adelanto', id, D.consultaDesde.ficha);
    return '<section class="bloque c3-separado" aria-labelledby="t-separado"><div class="bloque__enc"><h2 id="t-separado">Separaciones y vales</h2>' +
        (seps.length ? C.quienVioHTML('adelanto', id, 'Quién vio sus adelantos') : '') + '</div>' +
      '<div class="tabla-caja lista-simple">' +
      seps.map(function (s) {
        var total = C.totalLineas(s.lineas), dejo = r2(suma(s.pagos, function (k) { return k.monto; })), n = suma(s.lineas, function (l) { return l.cant; });
        return filaA('separacion-' + s.id, '<b class="fila-movil__titulo">Separación <span class="mono">' + e(s.id) + '</span></b>' +
          '<b class="fila-movil__monto num">' + (ve ? 'Falta ' + C.soles(Math.max(0, r2(total - dejo))) : C.prendas(n)) + '</b>' +
          '<span class="fila-movil__estado">' + C.estadoHTML(C.estadoSeparacion(s)) + '</span>' +
          '<span class="fila-movil__meta suave chico">' + (ve ? C.prendas(n) + ' por ' + C.soles(total) + '. Dejó ' + C.soles(dejo) + ' de adelanto.'
            : e(s.lineas.map(function (l) { return C.producto(l.p).nombre; }).join(', '))) + '</span>');
      }).join('') +
      vales.map(function (v) {
        var saldo = C.saldoVale(v);
        return filaA('vale-' + v.id, '<b class="fila-movil__titulo">Vale <span class="mono">' + e(v.codigo) + '</span></b>' +
          '<b class="fila-movil__monto num">' + C.soles(saldo) + '</b>' +
          '<span class="fila-movil__estado">' + C.estadoHTML(C.estadoVale(v)) + '</span>' +
          '<span class="fila-movil__meta suave chico">' + (saldo < v.monto - 0.004 ? 'Le queda ' + C.soles(saldo) + ' de ' + C.soles(v.monto) + '.' : 'Todavía no lo usa.') + '</span>');
      }).join('') + '</div></section>';
  }

  /* ---------- Hasta cuánto puede deber (RF-VEN-07) ----------
     El límite de la ficha manda; si está vacío, vale el de la tienda (C.limiteDe, en
     pdv.js). Lo ve quien ve deudas (RNF-PRI-05) y lo cambia quien además tiene el
     permiso de «limiteCliente». Queda anotado quién lo puso y cuándo. */
  function limitePropio(c) { return c.limite != null && c.limite !== '' && !isNaN(+c.limite); }
  function puedeLimite() { return veDeuda() && C.yoPuedo(D.limiteCliente.permiso); }
  // Cómo está la regla de la tienda, con las palabras del panel de reglas
  function reglaLimiteTxt(c) {
    var def = C.reglaDef(D.limiteCliente.regla), modo = C.regla(D.limiteCliente.regla);
    var op = (def.opciones || []).find(function (o) { return o[0] === modo; });
    return 'La regla «' + def.t + '» está en «' + (op ? op[1] : modo) + '»' + (C.limiteDe(c) == null ? ': hoy la caja no avisa ni pide permiso si lo pasa.' : '.');
  }
  function limiteHTML(id) {
    if (id === 'publico' || !veDeuda()) return '';
    var c = C.cliente(id), debe = r2(C.cuentaCliente(id).debe), propio = limitePropio(c), puede = puedeLimite();
    var lim = propio ? +c.limite : C.limiteDe(c), queda = lim == null ? null : r2(lim - debe), pasa = queda != null && queda < -0.004;
    var cual = lim == null ? 'No tiene un límite propio.'
      : 'Hasta ' + C.soles(lim) + '. ' + (propio ? 'Es su propio límite' + (c.limiteQuien ? ': lo puso ' + C.persona(c.limiteQuien).corto + ' el ' + C.fecha(c.limiteDesde) : '') + '.' : 'Es el límite de su tienda: no tiene uno propio.');
    var hoy = 'Hoy debe ' + C.soles(debe) + '.' + (lim == null ? '' : pasa ? ' Pasó su límite por ' + C.soles(-queda) + '.' : queda < 0.005 ? ' Llegó a su límite.' : ' Puede deber ' + C.soles(queda) + ' más.');
    var parte = lim == null ? 0 : lim > 0 ? Math.min(100, Math.round(debe / lim * 100)) : debe > 0 ? 100 : 0;
    return '<section class="tarjeta-plana c3-limite" aria-labelledby="t-limite">' +
      '<div class="fila-ajuste"><span class="tarea__ico' + (pasa ? ' tono-error' : '') + '">' + C.ic('hand-coins') + '</span>' +
        '<div class="fila-ajuste__texto"><b id="t-limite">Hasta cuánto puede deber</b><span class="medio chico">' + e(cual) + '</span>' +
          (lim == null ? '' : '<div class="medidor" role="img" aria-label="Debe ' + C.soles(debe) + ' de ' + C.soles(lim) + '"><i' + (pasa ? ' class="mal"' : '') + ' style="width:' + parte + '%"></i></div>') +
          '<span class="chico' + (pasa ? ' peso' : '') + '">' + e(hoy) + '</span></div>' +
        (puede ? '<span class="fila-ajuste__fin"><button class="btn btn-2" data-accion="limite-cliente" data-id="' + e(id) + '">' + (propio ? 'Cambiar' : 'Ponerle un límite') + '</button></span>' : '') + '</div>' +
      '<p class="campo__nota">' + e(reglaLimiteTxt(c)) + (puede ? ' <a class="enlace" href="#' + e(D.limiteCliente.panel) + '">Ver las reglas</a>' : ' El límite lo cambia quien puede cambiar las reglas de la tienda.') + '</p></section>';
  }
  C.acciones['limite-cliente'] = function (el) {
    var id = el.dataset.id, c = C.cliente(id);
    if (!puedeLimite()) { C.aviso('No tiene permiso para cambiar este límite. Lo cambia quien puede cambiar las reglas de la tienda.', { icono: 'lock' }); return; }
    // A una persona se le dice por su nombre; a una empresa, con su razón social entera
    var debe = r2(C.cuentaCliente(id).debe), propio = limitePropio(c), nombre = c.ruc ? c.nombre : c.nombre.split(' ')[0];
    // El de la tienda, sin mirar el propio: lo que vale si el campo queda vacío
    var tienda = C.limiteDe(Object.assign({}, c, { limite: null }));
    C.panel({
      titulo: 'Hasta cuánto puede deber',
      html: '<p class="medio">Es lo más que ' + e(nombre) + ' puede quedar debiendo entre todas sus ventas con saldo.</p>' +
        '<div class="vuelto"><span class="medio">Hoy debe</span><b>' + C.soles(debe) + '</b></div>' +
        '<div class="campo"><label for="lim-monto">Su límite, en soles</label><input class="control control-monto" id="lim-monto" inputmode="decimal" value="' + (propio ? e(C.soles(+c.limite)) : '') + '" placeholder="Sin límite propio" data-foco>' +
          '<span class="campo__nota">' + (tienda != null ? 'Si lo deja vacío, vale el de su tienda: ' + C.soles(tienda) + '.' : 'Si lo deja vacío, no tiene un límite propio.') + ' Con 0 no puede dejar saldo.</span><div id="lim-error"></div></div>' +
        '<p class="aviso info">' + C.ic('sliders', 'ic-16') + '<span>' + e(reglaLimiteTxt(c)) + '</span></p>' +
        '<p class="campo__nota">Lo cambia quien puede cambiar las reglas de la tienda. <span class="etiqueta">Propuesta</span></p>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="ok-limite">' + C.ic('check') + 'Guardar</button>',
      alMontar: function (p) {
        p.querySelector('#ok-limite').addEventListener('click', function () {
          var txt = p.querySelector('#lim-monto').value.trim(), n = txt === '' ? null : r2(C.leerMonto(txt));
          if (n != null && !(n >= 0)) {
            p.querySelector('#lim-error').innerHTML = '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>Escriba el límite en soles, por ejemplo 300. Déjelo vacío si no quiere un límite propio.</span></p>';
            return;
          }
          var E = C.E, bolsa = (E.clientesEdit = E.clientesEdit || {}), antes = bolsa[id] ? Object.assign({}, bolsa[id]) : null;
          bolsa[id] = Object.assign(bolsa[id] || {}, { limite: n, limiteDesde: C.ahora(), limiteQuien: E.sesion.persona });
          C.guardar(); C.cerrarTodo(); C.resolver();
          C.aviso(n == null ? nombre + ' ya no tiene un límite propio.' : nombre + ' puede deber hasta ' + C.soles(n) + '.', { boton: 'Deshacer', fn: function () {
            if (antes) bolsa[id] = antes; else delete bolsa[id];
            C.guardar(); C.resolver();
          } });
        });
      }
    });
  };

  /* ---------- El permiso para recibir novedades (RF-DAT-02) ----------
     Se guarda con su origen, su fecha y quién lo tomó, y también su retiro.
     Vale lo último anotado; lo anterior queda a la vista. Enviarle su propio
     comprobante o recordarle un cobro no necesita este permiso. */
  // Solo la primera letra: «Por WhatsApp» queda «por WhatsApp»
  function minuscula(t) { return t.charAt(0).toLowerCase() + t.slice(1); }
  function permisos(id) { return ((C.E.permisosMensajes || {})[id] || []); }
  function permisoActual(id) { var l = permisos(id); return l.length ? l[l.length - 1] : null; }
  function permisoHTML(id) {
    var l = permisos(id), x = permisoActual(id);
    var est = !x ? { t: 'Sin permiso', tono: 'neutro', ic: 'lock' } : x.acepta ? { t: 'Acepta', tono: 'ok', ic: 'check' } : { t: 'Retiró su permiso', tono: 'neutro', ic: 'ban' };
    var txt = !x ? 'No le enviamos novedades ni ofertas hasta que le diga que sí.'
      : x.acepta ? 'Aceptó el ' + C.fecha(x.fecha) + ' ' + minuscula(x.origen) + '. Lo anotó ' + C.persona(x.quien).corto + '.'
      : 'Lo retiró el ' + C.fecha(x.fecha) + ' ' + minuscula(x.origen) + ' y lo anotó ' + C.persona(x.quien).corto + '. No le enviamos novedades ni ofertas.';
    return '<section class="tarjeta-plana bloque-permiso" aria-labelledby="t-permiso">' +
      '<div class="fila-ajuste"><span class="tarea__ico">' + C.ic('message') + '</span><span class="fila-ajuste__texto"><b id="t-permiso">Novedades y ofertas por WhatsApp <span class="etiqueta">Propuesta</span></b>' +
        '<span class="medio chico">' + e(txt) + '</span>' + C.estadoHTML(est) + '</span>' +
        '<span class="fila-ajuste__fin"><button class="btn btn-2" data-accion="permiso-mensajes" data-id="' + e(id) + '" data-acepta="' + (x && x.acepta ? '0' : '1') + '">' + (x && x.acepta ? 'Anotar que lo retira' : 'Anotar que acepta') + '</button></span></div>' +
      (l.length > 1 || (l.length && !l[0].acepta) ? '<div class="lista-simple">' + l.slice().reverse().map(function (k) {
        return '<div class="fila-ajuste fila-historia"><span class="fila-ajuste__texto"><span class="chico">' + (k.acepta ? 'Aceptó' : 'Lo retiró') + ' ' + e(minuscula(k.origen)) + '</span>' +
          '<span class="suave chico">' + e(C.persona(k.quien).nombre) + ', ' + C.diaHora(k.fecha).toLowerCase() + '</span></span></div>';
      }).join('') + '</div>' : '') +
      '<p class="campo__nota permiso__nota">Para enviarle su comprobante o recordarle un cobro no hace falta este permiso.</p></section>';
  }
  C.acciones['permiso-mensajes'] = function (el) {
    var id = el.dataset.id, acepta = el.dataset.acepta === '1', ops = D.origenesPermiso[acepta ? 'acepta' : 'retira'], elegido = ops[0], c = C.cliente(id);
    C.panel({
      titulo: acepta ? 'Anotar que acepta' : 'Anotar que lo retira',
      html: '<p class="medio">' + (acepta ? 'Anótelo solo si ' + e(c.nombre.split(' ')[0]) + ' le dijo que sí. Queda con su nombre, la fecha y cómo lo dijo.'
          : 'Desde ahora no le enviamos novedades ni ofertas a ' + e(c.nombre.split(' ')[0]) + '. Su comprobante y los recordatorios de cobro le siguen llegando.') + '</p>' +
        '<div class="campo"><span class="campo__rotulo" id="r-perm">¿Cómo lo dijo?</span><div class="opciones opciones-regla" role="radiogroup" aria-labelledby="r-perm">' + ops.map(function (o, i) {
          return '<button type="button" class="opcion opcion-alta" role="radio" aria-checked="' + (i === 0) + '" data-i="' + i + '">' + e(o) + '</button>';
        }).join('') + '</div></div>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="ok-perm">' + C.ic('check') + 'Guardar</button>',
      alMontar: function (p) {
        var radios = p.querySelectorAll('[role="radio"]');
        radios.forEach(function (b, i) { b.addEventListener('click', function () { elegido = ops[i]; radios.forEach(function (x, j) { x.setAttribute('aria-checked', String(j === i)); }); }); });
        p.querySelector('#ok-perm').addEventListener('click', function () {
          var E = C.E, k = { acepta: acepta, origen: elegido, fecha: C.ahora(), quien: E.sesion.persona };
          ((E.permisosMensajes = E.permisosMensajes || {})[id] = E.permisosMensajes[id] || []).push(k);
          C.guardar(); C.cerrarTodo(); C.resolver();
          C.aviso(acepta ? 'Anotamos que acepta recibir novedades.' : 'Anotamos que lo retira. No le enviamos nada más.', { icono: 'message', boton: 'Deshacer', fn: function () {
            E.permisosMensajes[id].splice(E.permisosMensajes[id].indexOf(k), 1); C.guardar(); C.resolver();
          } });
        });
      }
    });
  };

  /* ---------- Ficha del proveedor ---------- */
  C.ruta(/^proveedor-(.+)$/, function (id) {
    // La deuda con el proveedor y su estado de cuenta los ve quien tiene el permiso de pagos; comprarle, quien ingresa mercadería
    var veP = C.vePagos(), compra = !C.puedeComprar || C.puedeComprar();
    var p = C.proveedor(id), cu = C.cuentaProveedor(id), otras = veP ? otrasDeudas(id) : [], debeOtras = otras.reduce(function (a, d) { return a + d.monto; }, 0);
    if (!veP && pestana.proveedor === 'cuenta') pestana.proveedor = 'compras';
    // Que sea un taller o del extranjero es un dato del proveedor y siempre se dice. Confección, importación y pagos
    // son pantallas de una función del plan: su botón y la frase que las nombra salen solo si quien mira las abre
    // (C.abre). Si no, al taller o al proveedor del extranjero se le registra una compra como a cualquier otro
    var talleres = p.taller && C.abre('confeccion'), importa = p.extranjero && C.abre('importacion-nueva');
    var principal = talleres ? '<a class="btn btn-principal" href="#confeccion">' + C.ic('scissors') + 'Ver sus órdenes</a>'
      : !compra ? ''
      : importa ? '<a class="btn btn-principal" href="#importacion-nueva" data-accion="importar-a" data-id="' + e(id) + '">' + C.ic('globe') + 'Registrar importación</a>'
      : '<button class="btn btn-principal" data-accion="comprar-a" data-id="' + e(id) + '">' + C.ic('plus') + 'Registrar compra</button>';
    var html = '<div class="pagina">' +
      C.encabezado({ volver: ['proveedores', 'Proveedores'], titulo: p.nombre, bajada: docHTML(p) + (p.contacto ? ', le atiende ' + e(p.contacto) : '') + (p.celular ? ', celular <span class="num">' + e(p.celular) + '</span>' : ''),
        acciones: (p.celular ? '<button class="btn btn-2" data-accion="whatsapp-tercero" data-id="' + e(p.celular) + '">' + C.ic('whatsapp') + 'WhatsApp</button>' : '') +
          principal }) +
      (p.taller ? '<p class="aviso info">' + C.ic('scissors', 'ic-16') + '<span>Es un taller: usted le da la tela y le paga por cada prenda que le entrega.' + (talleres ? ' Sus órdenes están en Confección.' : '') + '</span></p>' : '') +
      (p.extranjero ? '<p class="aviso info">' + C.ic('globe', 'ic-16') + '<span>Le compra en ' + e(monedaImportacion()) + '.' + (importa ? ' Cada compra se registra como importación, con su flete, sus impuestos y sus gastos.' : '') + '</span></p>' : '') +
      // Lo que ya le debe por confección o consignación es un dato y se dice; «Ver y pagar» sale si esa pantalla se abre
      (debeOtras > 0 ? '<div class="aviso info aviso-fila">' + C.ic('clock', 'ic-16') + '<span><b>Además le debe ' + C.soles(debeOtras) + '</b> por ' + (otras[0].tipo === 'orden' ? 'confección' : 'lo que vendió en consignación') + '. ' + C.cuando(otras[0].vence, 'Vence', 'Venció') + '.</span>' +
        (C.abre('pagos-proveedores') ? '<a class="btn btn-2" href="#pagos-proveedores">' + C.ic('wallet') + 'Ver y pagar</a>' : '') + '</div>' : '') +
      (veP && cu.debe > 0 ? '<div class="aviso' + (cu.vencido > 0 ? ' error' : ' info') + ' aviso-fila">' + C.ic(cu.vencido > 0 ? 'alert' : 'clock', 'ic-16') + '<span><b>Usted le debe ' + C.soles(cu.debe) + '</b> de ' + C.cuenta(cu.pendientes.length, 'compra', 'compras') +
        '. La primera ' + C.cuando(cu.pendientes[0].vence, 'vence', 'venció') + '.</span>' +
        // Ola 4: pagar pide su permiso; quien no lo tiene ve la deuda sin el botón
        (C.yoPuedo(D.permisosPagos.pagar) ? '<button class="btn btn-2" data-accion="pagar-compra" data-id="' + e(cu.pendientes[0].id) + '">' + C.ic('wallet') + 'Pagar ' + e(cu.pendientes[0].serie) + '</button>' : '') + '</div>' : '') +
      '<section class="cifras" aria-label="Resumen">' + (!veP ? '' : '<div class="cifra"><span class="rotulo">Usted le debe</span><b>' + C.soles(cu.debe) + '</b></div>' +
        '<div class="cifra"><span class="rotulo">Le compró en total</span><b>' + C.soles(cu.total) + '</b></div>') +
        '<div class="cifra"><span class="rotulo">Compras</span><b>' + C.numero(cu.compras.length) + '</b></div>' +
        '<div class="cifra"><span class="rotulo">Le da de plazo</span><b>' + (p.plazo ? p.plazo + ' días' : 'Al contado') + '</b></div></section>' +
      C.pestanas('proveedor', (veP ? [['cuenta', 'Estado de cuenta']] : []).concat([['compras', 'Compras'], ['productos', 'Productos'], ['datos', 'Datos']]), pestana.proveedor) +
      '<div id="prov-pestana" role="tabpanel"></div></div>';
    C.pantalla({ titulo: p.nombre, activo: 'clientes', html: html });
    pintarProveedor(id);
  });
  function pintarProveedor(id) {
    var p = C.proveedor(id), cu = C.cuentaProveedor(id), caja = document.getElementById('prov-pestana'), html = '';
    if (pestana.proveedor === 'cuenta' && C.vePagos()) {
      var movs = [];
      cu.compras.forEach(function (c) {
        movs.push({ fecha: c.fecha, t: 'Le compró, ' + c.serie, cargo: C.totalCompra(c), ruta: 'compra-' + c.id });
        c.pagos.forEach(function (k) { movs.push({ fecha: k.fecha + 1, t: 'Le pagó con ' + C.medio(k.medio).nombre.toLowerCase() + ', ' + c.serie, abono: k.monto, ruta: 'compra-' + c.id }); });
      });
      html = movs.length ? estadoCuenta(movs, 'Compró', 'Pagó') : '<div class="tabla-caja">' + C.vacio({ icono: 'shopping-bag', titulo: 'Todavía no le compra', texto: 'Cuando registre una compra, aquí verá lo que le debe.' }) + '</div>';
    } else if (pestana.proveedor === 'compras' || pestana.proveedor === 'cuenta') {
      var cs = cu.compras.slice().sort(function (a, b) { return b.fecha - a.fecha; });
      html = cs.length ? '<div class="tabla-caja lista-simple">' + cs.map(function (c) {
        var abre = !C.rutaSinPermiso('compra-' + c.id);
        return (abre ? '<a class="fila-movil" href="#compra-' + e(c.id) + '">' : '<div class="fila-movil">') + '<b class="fila-movil__titulo"><span class="mono">' + e(c.serie) + '</span></b><b class="fila-movil__monto num">' + (C.vePagos() ? C.soles(C.totalCompra(c)) : '') + '</b>' +
          '<span class="fila-movil__estado">' + C.estadoHTML(C.estadoCompra(c)) + '</span><span class="fila-movil__meta suave chico">' + C.diaHora(c.fecha) + ', ' + C.cuenta(C.prendasCompra(c), 'prenda', 'prendas') + '</span>' + (abre ? '</a>' : '</div>');
      }).join('') + '</div>' : '<div class="tabla-caja">' + C.vacio({ icono: 'shopping-bag', titulo: 'Todavía no le compra', texto: 'Registre su primera compra con el botón de arriba.' }) + '</div>';
    } else if (pestana.proveedor === 'productos') {
      var prods = (p.vende || []).map(C.producto).filter(Boolean);
      html = prods.length ? '<div class="tabla-caja lista-simple">' + prods.map(function (pr) {
        return '<a class="fila-movil" href="#producto-' + e(pr.id) + '"><b class="fila-movil__titulo">' + e(pr.nombre) + '</b><b class="fila-movil__monto num">' + C.soles(C.veCosto() ? pr.costo : pr.precio) + '</b>' +
          '<span class="fila-movil__meta suave chico">' + (C.veCosto() ? 'Le cuesta ' + C.soles(pr.costo) + ', lo vende a ' : 'Lo vende a ') + C.soles(pr.precio) + '. Tiene ' + C.cuenta(C.stockTotal(pr), 'prenda', 'prendas') + '.</span></a>';
      }).join('') + '</div>' : '<div class="tabla-caja">' + C.vacio({ icono: 'package', titulo: 'Todavía no le compra productos', texto: 'Al registrar una compra, sus productos aparecen aquí.' }) + '</div>';
    } else {
      html = formDatos(p, 'proveedor') + camposPropiosHTML(p, 'proveedor');
    }
    caja.innerHTML = html;
  }

  /* ---------- Datos: el mismo formulario para clientes y proveedores ----------
     Los cambia quien puede crear la ficha (D.permisosAcciones, 'datos-cliente' y 'datos-proveedor');
     los demás los ven sin poder escribir. */
  function puedeDatos(tipo) { return C.puedeAccion('datos-' + tipo); }
  // «Usted ve sus datos. Los cambia quien tiene el permiso «Vender y cobrar».»
  function soloVeDatos(tipo) { return 'Usted ve sus datos. ' + C.textoSinPermiso({ accion: 'datos-' + tipo }).replace(/^Lo hace/, 'Los cambia'); }
  function formDatos(x, tipo) {
    var puede = puedeDatos(tipo), no = puede ? '' : ' disabled';
    var campo = function (id, rot, val, extra) { return '<div class="campo"><label for="d-' + id + '">' + rot + '</label><input class="control' + (extra || '') + '" id="d-' + id + '" data-dato="' + id + '" value="' + e(val || '') + '"' + no + '></div>'; };
    return '<form class="tarjeta bloque form-datos" id="form-datos" data-tipo="' + tipo + '" data-id="' + e(x.id) + '" novalidate>' +
      (puede ? '' : '<p class="aviso info">' + C.ic('lock', 'ic-16') + '<span>' + e(soloVeDatos(tipo)) + ' ' + PROP + '</span></p>') +
      campo('nombre', 'Nombre o razón social', x.nombre) +
      '<div class="fila-campos">' + campo('ruc', 'RUC', x.ruc, ' mono') + campo('dni', 'DNI', x.dni, ' mono') + '</div>' +
      '<div class="fila-campos">' + campo('celular', 'Celular', x.celular, ' num') + campo(tipo === 'proveedor' ? 'contacto' : 'direccion', tipo === 'proveedor' ? 'Le atiende' : 'Dirección o distrito', tipo === 'proveedor' ? x.contacto : x.direccion) + '</div>' +
      (tipo === 'cliente' && x.id !== 'publico' ? cumpleCampos(x.id, !puede) : '') +
      '<div class="campo"><label for="d-nota">Nota</label><textarea class="control" id="d-nota" data-dato="nota" rows="3" placeholder="Lo que conviene recordar"' + no + '>' + e(x.nota || '') + '</textarea></div>' +
      (puede ? '<div class="botones"><button class="btn btn-principal" type="submit">' + C.ic('check') + 'Guardar</button></div>' : '') + '</form>';
  }

  /* ---------- Propuesta: sus campos a su medida, en Datos ----------
     Los que el negocio agregó a la ficha del cliente o del proveedor en Ajustes, «Campos a su medida»
     (personalizar.js, plan Premium). Cada cambio se guarda solo: data-cambio="pe-valor". Solo en una
     ficha que existe; quien no cambia los datos de la ficha los ve sin poder escribir. */
  function existe(tipo, id) { return (tipo === 'cliente' ? C.clientes() : C.proveedores()).some(function (x) { return x.id === id; }); }
  function camposPropiosHTML(x, tipo) {
    if (!C.camposFichaHTML || x.id === 'publico' || !existe(tipo, x.id)) return '';
    var puede = puedeDatos(tipo), h = C.camposFichaHTML(tipo, x.id, { soloVer: !puede });
    if (!h) return '';
    return '<section class="tarjeta bloque cl-propios" aria-labelledby="t-propios"><h2 id="t-propios">Más datos</h2>' + h +
      '<p class="suave chico cl-propios__nota">' + e(puede ? 'Cada cambio se guarda solo.' : soloVeDatos(tipo)) + '</p></section>';
  }
  document.addEventListener('submit', function (ev) {
    var f = ev.target;
    if (f.id !== 'form-datos') return;
    ev.preventDefault();
    var tipo = f.dataset.tipo, id = f.dataset.id, datos = {};
    if (!puedeDatos(tipo)) { C.aviso(C.textoSinPermiso({ accion: 'datos-' + tipo }), { icono: 'lock' }); return; }
    f.querySelectorAll('[data-dato]').forEach(function (i) { datos[i.dataset.dato] = i.value.trim(); });
    if (!datos.nombre) { C.aviso('Escriba el nombre.', { icono: 'alert' }); f.querySelector('#d-nombre').focus(); return; }
    // Un cumpleaños a medio elegir no se guarda callado: se avisa y se lleva a la fecha
    if (f.querySelector('#d-cumple-msg .campo__error')) { C.aviso('Revise el cumpleaños: elija el día y el mes, o deje los dos vacíos.', { icono: 'alert' }); f.querySelector('#d-cumple-dia').focus(); return; }
    var bolsa = tipo === 'cliente' ? 'clientesEdit' : 'proveedoresEdit', B = (C.E[bolsa] = C.E[bolsa] || {}), antes = B[id] ? Object.assign({}, B[id]) : null;
    B[id] = Object.assign(B[id] || {}, datos);
    C.guardar(); C.resolver();
    C.aviso('Guardamos los datos de ' + datos.nombre + '.', { boton: 'Deshacer', fn: function () {
      var b = (C.E[bolsa] = C.E[bolsa] || {});
      if (antes) b[id] = antes; else delete b[id];
      C.guardar(); C.resolver();
    } });
  });

  /* ---------- Crear un cliente o un proveedor ---------- */
  function panelNuevo(tipo) {
    var est = { doc: tipo === 'proveedor' ? 'ruc' : 'dni' };
    C.panel({
      titulo: tipo === 'proveedor' ? 'Nuevo proveedor' : 'Nuevo cliente',
      html: '<div class="campo"><span class="campo__rotulo" id="r-doc">Documento</span><div class="segmento segmento-ancho" role="radiogroup" aria-labelledby="r-doc">' +
          [['dni', 'DNI'], ['ruc', 'RUC'], ['ninguno', 'Sin documento']].map(function (d) { return '<button type="button" role="radio" aria-checked="' + (d[0] === est.doc) + '" data-doc="' + d[0] + '">' + d[1] + '</button>'; }).join('') + '</div></div>' +
        '<div class="campo" id="campo-num"><label for="n-num">Número</label><input class="control mono" id="n-num" inputmode="numeric" maxlength="11" data-foco>' +
          '<span class="campo__nota">Con el número, el sistema trae el nombre solo. En la maqueta escríbalo usted.</span></div>' +
        '<div class="campo"><label for="n-nombre">' + (tipo === 'proveedor' ? 'Razón social' : 'Nombre') + '</label><input class="control" id="n-nombre" maxlength="80"><div id="n-error"></div></div>' +
        '<div class="campo"><label for="n-cel">Celular (si quiere)</label><input class="control num" id="n-cel" inputmode="tel" placeholder="987 000 000"><span class="campo__nota">Para enviarle comprobantes y recordatorios por WhatsApp.</span></div>' +
        (tipo === 'cliente' ? '<div class="casilla-fila"><label class="casilla"><input type="checkbox" id="n-acepta"><span></span></label><label for="n-acepta">Acepta recibir novedades y ofertas por WhatsApp</label></div>' +
          '<p class="campo__nota">Márquelo solo si le dijo que sí. Su comprobante le llega igual.</p>' : ''),
      pie: '<button class="btn btn-principal" id="ok-nuevo">' + C.ic('check') + (tipo === 'proveedor' ? 'Crear el proveedor' : 'Crear el cliente') + '</button>',
      alMontar: function (el) {
        el.querySelector('[aria-labelledby="r-doc"]').addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-doc]'); if (!b) return;
          est.doc = b.dataset.doc;
          el.querySelectorAll('[data-doc]').forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); });
          el.querySelector('#campo-num').hidden = est.doc === 'ninguno';
          el.querySelector('#n-num').maxLength = est.doc === 'ruc' ? 11 : 8;
        });
        el.querySelector('#ok-nuevo').addEventListener('click', function () {
          var nom = el.querySelector('#n-nombre').value.trim(), num = el.querySelector('#n-num').value.trim();
          var largo = est.doc === 'ruc' ? 11 : 8, err = '';
          if (est.doc !== 'ninguno' && num && (num.length !== largo || /\D/.test(num))) err = 'El ' + (est.doc === 'ruc' ? 'RUC' : 'DNI') + ' tiene ' + largo + ' números. Revise lo que escribió.';
          else if (!nom) err = 'Escriba el nombre.';
          el.querySelector('#n-error').innerHTML = err ? '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(err) + '</span></p>' : '';
          if (err) return;
          var id = C.norm(nom).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Date.now().toString(36).slice(-4);
          var x = { id: id, nombre: nom, celular: el.querySelector('#n-cel').value.trim() };
          if (est.doc === 'ruc' && num) x.ruc = num; if (est.doc === 'dni' && num) { x.dni = num; x.doc = 'DNI'; }
          if (tipo === 'proveedor') { x.vende = []; x.plazo = 0; C.E.proveedoresNuevos.push(x); } else C.E.clientesNuevos.push(x);
          if (tipo === 'cliente' && el.querySelector('#n-acepta').checked) (C.E.permisosMensajes = C.E.permisosMensajes || {})[id] = [{ acepta: true, origen: 'En la tienda, al crear su ficha', fecha: C.ahora(), quien: C.E.sesion.persona }];
          C.guardar(); C.cerrarTodo(); C.ir(tipo + '-' + id);
          C.aviso('Creó ' + (tipo === 'proveedor' ? 'el proveedor ' : 'el cliente ') + nom + '.');
        });
      }
    });
  }

  Object.assign(C.acciones, {
    'filtro-clientes': function (el) { vistaC.filtro = el.dataset.valor; pintarClientes(); },
    'c-buscar': function (el) { vistaC.q = el.value; pintarClientes(); },
    'p-buscar': function (el) { vistaP.q = el.value; pintarProveedores(); },
    'abrir-cliente': function (el, ev) { if (ev.target.closest('a, button')) return; C.ir('cliente-' + el.dataset.id); },
    'abrir-proveedor': function (el, ev) { if (ev.target.closest('a, button')) return; C.ir('proveedor-' + el.dataset.id); },
    'pestana-cliente': function (v) { pestana.cliente = v; pintarCliente(C.actual().slice(8)); },
    'pestana-proveedor': function (v) { pestana.proveedor = v; pintarProveedor(C.actual().slice(10)); },
    'nuevo-cliente': function () { panelNuevo('cliente'); },
    'nuevo-proveedor': function () { panelNuevo('proveedor'); },
    'whatsapp-tercero': function (el) { C.aviso('En su celular se abre WhatsApp con ' + el.dataset.id + '.', { icono: 'whatsapp' }); },
    'vender-a': function (el) {
      var E = C.E, c = C.cliente(el.dataset.id);
      if (!E.borradores.venta) E.borradores.venta = { cliente: c.id, comp: c.ruc ? 'factura' : 'boleta', vendedor: E.sesion.persona, lineas: [], nota: '' };
      else { E.borradores.venta.cliente = c.id; if (c.ruc) E.borradores.venta.comp = 'factura'; }
      C.guardar(); C.ir('venta-nueva');
    },
    'importar-a': function (el) { C.E.borradores.importacionProv = el.dataset.id; C.guardar(); C.ir('importacion-nueva'); },
    'comprar-a': function (el) {
      var E = C.E;
      if (E.borradores.compra) E.borradores.compra.prov = el.dataset.id; else E.borradores.compraProv = el.dataset.id;
      C.guardar(); C.ir('compra-nueva');
    }
  });
})();
