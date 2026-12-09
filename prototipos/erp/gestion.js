/* Coddvisor ERP, maqueta: cotizaciones y órdenes de compra.
   Propuesta: no está en las olas 0 a 4 ni tiene requerimiento escrito.
   La cotización es el precio por escrito para quien compra por mayor: se
   envía, el cliente contesta y pasa a la caja con un toque. No separa
   mercadería. La orden de compra es el pedido por escrito al proveedor: no
   mueve stock ni dinero; eso lo hace la compra, que nace de la orden cuando
   llega la mercadería. Cada plazo o decisión de negocio que se tomó aquí sale
   marcado «Propuesta» en pantalla y vive abajo, en MAQUETA. */

(function () {
  'use strict';
  var C = window.C, e = C.e, D = window.MAQUETA;
  var VERSION = 1;
  var PROPUESTA = ' <span class="etiqueta">Propuesta</span>';

  /* ======================== Lo que puede variar ======================== */
  Object.assign(D, {
    // Cotizaciones. Propuesta: el dueño podrá cambiar todo esto desde Ajustes
    cotizacion: {
      prefijo: 'COT-', digitos: 4,            // cómo se numeran: COT-0001
      validez: 7,                             // días que vale una cotización si nadie dice otra cosa
      validezOpciones: [3, 7, 15, 30],        // los días que ofrece el formulario
      avisarDias: 1,                          // Inicio avisa cuando vence hoy o dentro de estos días y nadie contestó
      // Cómo paga el cliente si acepta
      pagos: [{ id: 'contado', t: 'Al contado' }, { id: 'mitad', t: 'La mitad al pedir y la mitad al recoger' }, { id: 'credito', t: 'Al crédito, a 15 días' }],
      // Cómo recibe las prendas
      entregas: [{ id: 'tienda', t: 'Recoge en la tienda' }, { id: 'envio', t: 'Se la enviamos y el envío lo paga el cliente' }, { id: 'reparto', t: 'Se la llevamos sin costo' }],
      // Por qué el cliente dijo que no, y por qué se anula una cotización
      motivosRechazo: ['Le pareció caro', 'Compró en otro lado', 'Ya no lo necesita', 'No contestó más'],
      motivosAnular: ['Me equivoqué al armarla', 'Está repetida', 'El cliente pidió otra cosa'],
      // El mensaje que se envía por WhatsApp. Lo que va entre llaves se llena solo
      mensaje: 'Hola {cliente}, le escribe {vendedor} de {negocio}. Le envío la cotización {numero}:\n{prendas}\nTotal: {total}, con IGV incluido.\nPago: {pago}. Entrega: {entrega}.\nVale hasta el {vence}. Cualquier consulta, me avisa.'
    },
    // Los estados de una cotización. «vencida» no se guarda: sale de la fecha
    estadosCotizacion: {
      borrador: { t: 'Borrador', varios: 'Borradores', tono: 'neutro', ic: 'pencil' },
      enviada: { t: 'Enviada', varios: 'Enviadas', tono: 'aviso', ic: 'send' },
      aceptada: { t: 'Aceptada', varios: 'Aceptadas', tono: 'ok', ic: 'circle-check' },
      vencida: { t: 'Vencida', varios: 'Vencidas', tono: 'error', ic: 'clock' },
      pasada: { t: 'Pasada a venta', varios: 'Pasadas a venta', tono: 'ok', ic: 'receipt' },
      rechazada: { t: 'Rechazada', varios: 'Rechazadas', tono: 'neutro', ic: 'ban' },
      anulada: { t: 'Anulada', varios: 'Anuladas', tono: 'neutro', ic: 'x' }
    },
    // Órdenes de compra. Propuesta
    ordenCompra: {
      prefijo: 'OC-', digitos: 4,             // cómo se numeran: OC-0001
      llega: 7,                               // en cuántos días se espera la mercadería si nadie dice otra cosa
      llegaOpciones: [3, 7, 15, 30],          // los días que ofrece el formulario
      semana: 7,                              // «lo que debe llegar esta semana»: los próximos días que se miran
      motivosAnular: ['El proveedor no tiene stock', 'Subió el precio', 'Ya no la necesito', 'Me equivoqué al armarla'],
      // El mensaje al proveedor, por WhatsApp o por correo
      mensaje: 'Hola {contacto}, le escribe {quien} de {negocio}. Le envío la orden de compra {numero}:\n{prendas}\nLa necesitamos en {sede} para el {llega}. Pago: {pago}.\nPor favor, confírmeme si la puede atender.',
      asunto: 'Orden de compra {numero} de {negocio}'
    },
    // Los estados de una orden. «parcial» y «recibida» no se guardan: salen de las compras que nacieron de la orden
    estadosOrden: {
      borrador: { t: 'Borrador', varios: 'Borradores', tono: 'neutro', ic: 'pencil' },
      enviada: { t: 'Enviada', varios: 'Enviadas', tono: 'aviso', ic: 'send' },
      confirmada: { t: 'Confirmada por el proveedor', varios: 'Confirmadas', tono: 'ok', ic: 'handshake' },
      parcial: { t: 'Recibida en parte', varios: 'Recibidas en parte', tono: 'aviso', ic: 'package' },
      recibida: { t: 'Recibida', varios: 'Recibidas', tono: 'ok', ic: 'package-check' },
      anulada: { t: 'Anulada', varios: 'Anuladas', tono: 'neutro', ic: 'ban' }
    },
    // Pedidos de su equipo: la mercadería que pide quien vende o encarga una sede. Propuesta: no está en las olas 0 a 4
    pedidoInterno: {
      prefijo: 'PI-', digitos: 4,             // cómo se numeran: PI-0001
      funcion: 'reposicion',                  // la función del plan que trae la pantalla (D.funcionesPlan)
      // Por qué lo pide: se elige uno o se escribe otro
      motivos: ['Se acabó y lo piden mucho', 'Queda muy poco', 'Un cliente lo encargó', 'Para la vitrina'],
      // Por qué quien compra no lo aprueba
      motivosRechazo: ['No se vende tanto', 'Ya viene en una orden de compra', 'El proveedor ya no lo trae', 'Hay otra prenda parecida'],
      avisarDias: 2                           // Inicio le cuenta a quien pidió la respuesta de estos últimos días
    },
    // Los estados de un pedido. «llego» no se guarda: sale de la orden de compra donde está
    estadosPedidoInterno: {
      pedido: { t: 'Por responder', varios: 'Por responder', tono: 'aviso', ic: 'clock' },
      aprobado: { t: 'Aprobado, falta la orden', varios: 'Aprobados', tono: 'ok', ic: 'circle-check' },
      'en-orden': { t: 'En una orden de compra', varios: 'En una orden', tono: 'ok', ic: 'package-check' },
      llego: { t: 'Llegó', varios: 'Llegaron', tono: 'ok', ic: 'package' },
      'otra-sede': { t: 'Hay en otra sede', varios: 'Hay en otra sede', tono: 'neutro', ic: 'arrow-down-up' },
      rechazado: { t: 'No se aprobó', varios: 'No aprobados', tono: 'neutro', ic: 'ban' },
      retirado: { t: 'Ya no lo necesita', varios: 'Ya no se necesitan', tono: 'neutro', ic: 'x' }
    }
  });

  /* ======================== Permisos ========================
     Cotizar pide «vender». La lista la ve quien vende o quien ve los reportes: quien solo vende ve las suyas.
     Armar, cambiar y recibir una orden pide el permiso de comprar. La lista la ve quien compra o quien ve lo que el negocio debe. */
  var VER_COT = { alguno: ['vender', 'reportes'] };
  var VER_OC = { alguno: [D.permisoComprar, D.permisosPagos.ver] };
  // Las rutas exactas van antes que las que terminan en guion: el núcleo toma la primera que calza
  Object.assign(D.permisosRutas, {
    'cotizacion-nueva': { pide: 'vender', titulo: 'Nueva cotización', activo: 'cotizaciones', texto: 'Usted puede ver las cotizaciones, pero no armarlas.', boton: ['cotizaciones', 'Ver cotizaciones'] },
    'cotizaciones': { pide: VER_COT, titulo: 'Cotizaciones', activo: 'cotizaciones' },
    'cotizacion-': { pide: VER_COT, titulo: 'Cotización', activo: 'cotizaciones' },
    'oc-nueva': { pide: D.permisoComprar, titulo: 'Nueva orden de compra', activo: 'ordenes-compra', texto: 'Usted puede ver las órdenes, pero no armarlas.', boton: ['ordenes-compra', 'Ver órdenes de compra'] },
    'ordenes-compra': { pide: VER_OC, titulo: 'Órdenes de compra', activo: 'ordenes-compra' },
    'oc-': { pide: VER_OC, titulo: 'Orden de compra', activo: 'ordenes-compra' }
  });
  ['cot-nueva', 'cot-editar', 'cot-enviar', 'cot-marcar-enviada', 'cot-aceptar', 'cot-rechazar', 'cot-anular', 'cot-duplicar', 'cot-extender', 'cot-pasar', 'cot-volver',
    'q-guardar', 'q-enviar', 'q-vaciar'].forEach(function (a) { D.permisosAcciones[a] = 'vender'; });
  ['oc-crear', 'oc-editar', 'oc-enviar', 'oc-confirmar', 'oc-recibir', 'oc-anular', 'oc-duplicar', 'oc-cerrar', 'o-guardar', 'o-enviar', 'o-vaciar',
    'rp-orden'].forEach(function (a) { D.permisosAcciones[a] = D.permisoComprar; });
  /* Pedidos de su equipo. Propuesta: pide quien vende y responde quien compra. La lista la ve quien
     tiene uno de los dos: quien solo vende ve los suyos y quien compra, los de sus sedes. */
  var VER_PI = { alguno: ['vender', D.permisoComprar] };
  Object.assign(D.permisosRutas, {
    'pedidos-internos': { pide: VER_PI, titulo: 'Pedidos de su equipo', activo: 'pedidos-internos' },
    'pedido-interno-': { pide: VER_PI, titulo: 'Pedido de su equipo', activo: 'pedidos-internos' }
  });
  ['pi-nuevo', 'pi-retirar'].forEach(function (a) { D.permisosAcciones[a] = 'vender'; });
  ['pi-aprobar', 'pi-rechazar', 'pi-otra-sede', 'pi-orden'].forEach(function (a) { D.permisosAcciones[a] = D.permisoComprar; });
  D.permisosAcciones['pi-traslado'] = 'trasladar';
  // Las fichas «pedido-interno-…» vienen con la misma función del plan que la lista
  (function (f) {
    if (f && f.rutas.indexOf('pedido-interno-') < 0) f.rutas.push('pedido-interno-');
  })(D.funcionesPlan.find(function (x) { return x.id === D.pedidoInterno.funcion; }));

  /* ======================== Ayudas ======================== */
  function r2(n) { return Math.round(n * 100) / 100; }
  function yo() { return C.E.sesion.persona; }
  function sedeYo() { return C.E.sesion.sede; }
  function opt(v, t, sel) { return '<option value="' + e(v) + '"' + (String(v) === String(sel) ? ' selected' : '') + '>' + e(t) + '</option>'; }
  function chip(accion, valor, texto, activo, n) {
    return '<button class="chip" aria-pressed="' + activo + '" data-accion="' + accion + '" data-valor="' + e(valor) + '">' + e(texto) + (n != null ? '<span class="cuenta">' + n + '</span>' : '') + '</button>';
  }
  function errorEn(raiz, id, txt) {
    var c = raiz.querySelector('#' + id), m = raiz.querySelector('#' + id + '-msg');
    if (c) c.setAttribute('aria-invalid', String(!!txt));
    if (m) m.innerHTML = txt ? '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(txt) + '</span></p>' : '';
    if (txt && c && c.focus) c.focus();
    return !!txt;
  }
  function aISO(ms) { var d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function deISO(s) { var x = String(s).split('-'); return new Date(+x[0], +x[1] - 1, +x[2], 12, 0).getTime(); }
  function finDia(n) { return C.dia(n, '23:59'); }
  function suma(cant) { return Object.keys(cant || {}).reduce(function (a, k) { return a + (+cant[k] || 0); }, 0); }
  function nombreCorto(n) { return String(n).split(' ')[0]; }
  function porId(lista, id) { return lista.find(function (x) { return x.id === id; }) || lista[0]; }
  function guardado() { if (C.marcarGuardado) C.marcarGuardado(); else C.guardar(); }
  // «M Negro: 12, L Negro: 6»: las tallas y colores de una línea, en el orden de la prenda
  function tallasTxt(p, cant) {
    return C.variantes(p).filter(function (v) { return v.clave && cant[v.clave] > 0; }).map(function (v) {
      return C.etiquetaVariante(p, v.clave).split(', ').join(' ') + ': ' + cant[v.clave];
    }).join(', ');
  }
  // Lo que queda libre para vender en una sede: sin lo separado con adelanto ni lo guardado para un pedido
  function libre(p, clave, sede) {
    return (C.disponible ? C.disponible(p, clave, sede) : C.stockVar(p, clave, sede)) - (C.separadas ? C.separadas(p.id, clave, sede) : 0);
  }
  function historialHTML(h) {
    return '<section class="tarjeta bloque" aria-labelledby="t-hist"><h2 id="t-hist">Historial</h2><ol class="lista-simple" style="list-style:none;margin:0;padding:0">' +
      h.slice().reverse().map(function (x) {
        return '<li style="display:flex;gap:12px;padding:10px 0">' + C.ic('history', 'ic-16') + '<span style="flex:1">' + e(x.texto) + '<br><span class="suave chico">' + e(C.persona(x.quien).nombre) + ', ' + C.fecha(x.fecha) + ' a las ' + C.hora(x.fecha) + '</span></span></li>';
      }).join('') + '</ol></section>';
  }
  // Por dónde va el documento: los pasos hechos, el actual y los que faltan
  function pasosHTML(pasos, actual, etiqueta) {
    var i = pasos.findIndex(function (x) { return x[0] === actual; });
    return '<nav class="pasos" aria-label="' + e(etiqueta) + '"><ol>' + pasos.map(function (x, k) {
      return '<li class="' + (k < i ? 'hecho' : k === i ? 'actual' : '') + '"' + (k === i ? ' aria-current="step"' : '') + '><span class="n">' + (k < i ? C.ic('check', 'ic-16') : k + 1) + '</span>' + e(x[1]) + '</li>';
    }).join('') + '</ol></nav>';
  }
  function papelCab(tipo, id) {
    var neg = C.negocio(), sede = C.sede(sedeYo());
    return '<div class="franja" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="papel__cuerpo">' +
      '<div class="papel__neg"><div><b>' + e(neg.nombre) + '</b><span class="suave chico" style="display:block">RUC ' + e(neg.ruc || '—') + '<br>' + e(sede.direccion || 'Sede ' + sede.nombre) + '</span></div>' +
      '<div class="papel__tipo"><b class="peso">' + e(tipo) + '</b><span class="mono suave" style="display:block">' + e(id) + '</span></div></div>';
  }
  // Un motivo de la lista, o el que se escriba
  function pedirMotivo(o) {
    var dlg = C.dialogo('<div class="dialogo__cuerpo"><h2 tabindex="-1">' + e(o.titulo) + '</h2>' + (o.texto ? '<p class="medio">' + e(o.texto) + '</p>' : '') +
      '<div class="campo"><span class="campo__rotulo" id="r-motivo">' + e(o.rotulo || '¿Por qué?') + '</span><div class="opciones" role="radiogroup" aria-labelledby="r-motivo">' +
        o.motivos.map(function (m, i) { return '<button class="opcion" role="radio" aria-checked="' + (i === 0) + '" data-m="' + e(m) + '">' + e(m) + '</button>'; }).join('') + '</div></div>' +
      '<div class="campo"><label for="ge-otro">Otro motivo (si no está en la lista)</label><input class="control" id="ge-otro" autocomplete="off"></div>' +
      '<div class="botones"><button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="ge-motivo-ok" style="flex:1">' + C.ic(o.icono || 'check') + e(o.boton) + '</button></div></div>', 'dialogo-chico');
    var elegido = o.motivos[0];
    dlg.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-m]');
      if (b) { elegido = b.dataset.m; dlg.querySelectorAll('[data-m]').forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); }); }
    });
    dlg.querySelector('#ge-motivo-ok').addEventListener('click', function () {
      var otro = dlg.querySelector('#ge-otro').value.trim();
      C.cerrarTodo(); o.alOk(otro || elegido);
    });
    dlg.querySelector('h2').focus();
  }
  // El buscador de prendas de los dos formularios. «fin» dice qué va a la derecha de cada resultado
  function buscadorHTML(pref) {
    return '<div class="buscador"><div class="control-ico">' + C.ic('search') + '<label class="oculto" for="' + pref + '-buscar">Busque un producto</label>' +
      '<input class="control" id="' + pref + '-buscar" autocomplete="off" placeholder="Busque por nombre o código" role="combobox" aria-expanded="false" aria-controls="' + pref + '-sug"></div><div id="' + pref + '-sug"></div></div>';
  }
  function montarBuscador(pref, elegir, fin) {
    var inp = document.getElementById(pref + '-buscar'), sug = document.getElementById(pref + '-sug'), res = [], i = 0;
    if (!inp) return;
    function cerrar() { sug.innerHTML = ''; inp.setAttribute('aria-expanded', 'false'); }
    function tomar(p) { inp.value = ''; cerrar(); elegir(p); }
    function pintar() {
      var q = inp.value.trim();
      if (!q) { cerrar(); return; }
      res = C.E.productos.filter(function (p) { return p.activo && C.coincide(p.nombre + ' ' + p.codigo + ' ' + C.categoria(p.cat).nombre, q); }).slice(0, 7);
      i = Math.min(i, Math.max(0, res.length - 1));
      inp.setAttribute('aria-expanded', 'true');
      sug.innerHTML = '<div class="sugerencias" role="listbox">' + (res.length ? res.map(function (p, k) {
        return '<button class="sugerencia" role="option" aria-selected="' + (k === i) + '" data-id="' + e(p.id) + '">' + C.mini(p) +
          '<span class="prod__texto"><b>' + e(p.nombre) + '</b><span>' + e(C.textoEjes(p)) + '</span></span>' + fin(p) + '</button>';
      }).join('') : '<div class="paleta__vacio">No tiene un producto con «' + e(q) + '».</div>') + '</div>';
    }
    inp.addEventListener('input', function () { i = 0; pintar(); });
    inp.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowDown') { ev.preventDefault(); i = Math.min(res.length - 1, i + 1); pintar(); }
      if (ev.key === 'ArrowUp') { ev.preventDefault(); i = Math.max(0, i - 1); pintar(); }
      if (ev.key === 'Enter' && res[i] && sug.innerHTML) { ev.preventDefault(); tomar(res[i]); }
      if (ev.key === 'Escape' && sug.innerHTML) { ev.stopPropagation(); cerrar(); }
    });
    sug.addEventListener('click', function (ev) { var b = ev.target.closest('[data-id]'); if (b) tomar(C.producto(b.dataset.id)); });
    inp.addEventListener('blur', function () { setTimeout(function () { if (!sug.contains(document.activeElement)) cerrar(); }, 150); });
  }

  /* ======================== El estado, sembrado con pereza ======================== */
  function S() { var E = C.E; if (!E.gestion || E.gestion.v !== VERSION) { E.gestion = sembrar(); C.guardar(); } return E.gestion; }
  function numero(tipo) {
    var cfg = tipo === 'cot' ? D.cotizacion : D.ordenCompra, s = S();
    return cfg.prefijo + String(s.siguiente[tipo]++).padStart(cfg.digitos, '0');
  }
  function sembrar() {
    var nc = function (n) { return D.cotizacion.prefijo + String(n).padStart(D.cotizacion.digitos, '0'); };
    var no = function (n) { return D.ordenCompra.prefijo + String(n).padStart(D.ordenCompra.digitos, '0'); };
    var h = function (dia, hora, texto, quien) { return { fecha: C.dia(dia, hora), texto: texto, quien: quien }; };
    var costo = function (id) { return C.producto(id).costo; };
    return {
      v: VERSION, siguiente: { cot: 9, oc: 7 },
      cotizaciones: [
        { id: nc(8), cliente: 'ayni', celular: '987 000 666', vendedor: 'lc', sede: 'gam', fecha: C.dia(0, '10:15'), situacion: 'borrador', validez: 7, vence: null, descPct: 0, pago: 'mitad', entrega: 'tienda', nota: '',
          lineas: [{ p: 'blusa-lino', cant: { 'S|blanco': 4, 'M|blanco': 4, 'M|rosa': 4 }, precio: 64.9 }, { p: 'vestido-floral', cant: { 'S|beige': 3, 'M|vino': 3 }, precio: 79.9 }],
          historial: [h(0, '10:15', 'Creada', 'lc')] },
        { id: nc(7), cliente: 'ramirez', celular: '987 000 555', vendedor: 'lc', sede: 'gam', fecha: C.dia(-6, '10:40'), situacion: 'enviada', validez: 7, vence: finDia(1), descPct: 0, pago: 'contado', entrega: 'envio', nota: '',
          lineas: [{ p: 'polo-basico', cant: { 'M|negro': 12, 'L|negro': 12, 'M|blanco': 6 }, precio: 24.9, base: 29.9, promo: 'Por mayor, desde 6' }, { p: 'polera-capucha', cant: { 'M|gris': 3, 'L|gris': 3 }, precio: 69.9 }],
          historial: [h(-6, '10:40', 'Creada', 'lc'), h(-6, '10:52', 'Enviada por WhatsApp al 987 000 555', 'lc')] },
        { id: nc(6), cliente: 'ayni', celular: '987 000 666', vendedor: 'dr', sede: 'gam', fecha: C.dia(-2, '16:05'), situacion: 'enviada', validez: 2, vence: finDia(0), descPct: 0.05, pago: 'credito', entrega: 'reparto', nota: 'Las casacas llegan planchadas y con su bolsa.',
          lineas: [{ p: 'jean-slim', cant: { '28|azul': 4, '32|azul': 4 }, precio: 79.9, base: 89.9, promo: 'Por mayor, desde 4' }, { p: 'casaca-denim', cant: { 'M|azul': 2, 'L|azul': 2 }, precio: 139 }],
          historial: [h(-2, '16:05', 'Creada', 'dr'), h(-2, '16:20', 'Enviada por WhatsApp al 987 000 666', 'dr')] },
        { id: nc(5), cliente: 'milagros', celular: '987 000 444', vendedor: 'rq', sede: 'gam', fecha: C.dia(-3, '12:10'), situacion: 'aceptada', validez: 7, vence: finDia(4), descPct: 0, pago: 'contado', entrega: 'tienda', nota: '',
          lineas: [{ p: 'zapatilla-urbana', cant: { '38|blanco': 1, '39|negro': 1 }, precio: 159 }, { p: 'medias-pack', cant: { 'negro': 12 }, precio: 15.9, base: 19.9, promo: 'Por mayor, desde 12' }],
          historial: [h(-3, '12:10', 'Creada', 'rq'), h(-3, '12:18', 'Enviada por WhatsApp al 987 000 444', 'rq'), h(-1, '18:30', 'El cliente la aceptó', 'rq')] },
        { id: nc(4), cliente: 'juana', celular: '987 000 222', vendedor: 'lc', sede: 'gam', fecha: C.dia(-10, '17:25'), situacion: 'enviada', validez: 7, vence: finDia(-3), descPct: 0, pago: 'contado', entrega: 'tienda', nota: '',
          lineas: [{ p: 'vestido-floral', cant: { 'M|beige': 2, 'L|vino': 1 }, precio: 79.9 }],
          historial: [h(-10, '17:25', 'Creada', 'lc'), h(-10, '17:31', 'Enviada por WhatsApp al 987 000 222', 'lc')] },
        { id: nc(3), cliente: 'ramirez', celular: '987 000 555', vendedor: 'dr', sede: 'gam', fecha: C.dia(-12, '11:00'), situacion: 'pasada', antes: 'aceptada', pasada: C.dia(-9, '15:12'), validez: 7, vence: finDia(-5), descPct: 0, pago: 'contado', entrega: 'tienda', nota: '',
          lineas: [{ p: 'gorra-bordada', cant: { 'negro': 12, 'beige': 12 }, precio: 34.9 }, { p: 'correa-cuero', cant: { '': 10 }, precio: 39.9 }],
          historial: [h(-12, '11:00', 'Creada', 'dr'), h(-12, '11:08', 'Enviada por WhatsApp al 987 000 555', 'dr'), h(-10, '09:40', 'El cliente la aceptó', 'dr'), h(-9, '15:12', 'Pasó a la caja y se cobró', 'dr')] },
        { id: nc(2), cliente: 'luis', celular: '987 000 333', vendedor: 'lc', sede: 'oli', fecha: C.dia(-15, '13:45'), situacion: 'rechazada', motivo: 'Le pareció caro', validez: 7, vence: finDia(-8), descPct: 0, pago: 'contado', entrega: 'tienda', nota: '',
          lineas: [{ p: 'botin-chelsea', cant: { '41|negro': 1, '42|marron': 1 }, precio: 189 }],
          historial: [h(-15, '13:45', 'Creada', 'lc'), h(-15, '13:50', 'Enviada por WhatsApp al 987 000 333', 'lc'), h(-13, '10:05', 'El cliente no la aceptó: le pareció caro', 'lc')] },
        { id: nc(1), cliente: 'carmen', celular: '987 000 111', vendedor: 'rq', sede: 'gam', fecha: C.dia(-20, '09:30'), situacion: 'anulada', antes: 'borrador', motivo: 'Está repetida', validez: 7, vence: null, descPct: 0, pago: 'contado', entrega: 'tienda', nota: '',
          lineas: [{ p: 'sandalia-cuero', cant: { '37|camel': 2 }, precio: 99 }],
          historial: [h(-20, '09:30', 'Creada', 'rq'), h(-20, '09:41', 'Anulada: está repetida', 'rq')] }
      ],
      ordenes: [
        { id: no(6), prov: 'norte', sede: 'gam', creo: 'dr', fecha: C.dia(0, '09:20'), llega: C.dia(10), situacion: 'borrador', pago: 'credito', plazo: 15, nota: '', recepciones: [],
          lineas: [{ p: 'zapatilla-urbana', cant: { '38|blanco': 3, '39|blanco': 3, '40|negro': 3, '41|negro': 3 }, costo: costo('zapatilla-urbana') }, { p: 'botin-chelsea', cant: { '40|negro': 2, '41|negro': 2, '42|marron': 2 }, costo: costo('botin-chelsea') }],
          historial: [h(0, '09:20', 'Creada', 'dr')] },
        { id: no(5), prov: 'pachacutec', sede: 'gam', creo: 'rq', fecha: C.dia(-3, '11:15'), llega: C.dia(3), situacion: 'enviada', pago: 'credito', plazo: 30, nota: '', recepciones: [],
          lineas: [{ p: 'jean-slim', cant: { '28|azul': 6, '30|azul': 6, '32|azul': 6, '30|negro': 6 }, costo: costo('jean-slim') }, { p: 'casaca-denim', cant: { 'M|azul': 4, 'L|azul': 4, 'M|celeste': 2 }, costo: costo('casaca-denim') }],
          historial: [h(-3, '11:15', 'Creada', 'rq'), h(-3, '11:22', 'Enviada por WhatsApp a Silvia, al 987 100 012', 'rq')] },
        { id: no(4), prov: 'andinos', sede: 'oli', creo: 'rq', fecha: C.dia(-6, '15:30'), llega: C.dia(-1), situacion: 'confirmada', pago: 'credito', plazo: 30, nota: 'Entregar por la mañana, antes de abrir.', recepciones: [],
          lineas: [{ p: 'polo-basico', cant: { 'S|negro': 6, 'M|negro': 12, 'L|negro': 6, 'M|blanco': 6, 'M|marino': 6 }, costo: costo('polo-basico') }, { p: 'polera-capucha', cant: { 'M|gris': 4, 'L|gris': 4, 'M|negro': 4 }, costo: costo('polera-capucha') }],
          historial: [h(-6, '15:30', 'Creada', 'rq'), h(-6, '15:34', 'Enviada por WhatsApp a Marco, al 987 100 011', 'rq'), h(-5, '09:10', 'El proveedor confirmó que la atiende', 'rq')] },
        { id: no(3), prov: 'soldeoro', sede: 'gam', creo: 'jq', fecha: C.dia(-10, '10:00'), llega: C.dia(-4), situacion: 'confirmada', pago: 'contado', plazo: 0, nota: '',
          lineas: [{ p: 'gorra-bordada', cant: { 'negro': 12, 'beige': 8 }, costo: costo('gorra-bordada') }, { p: 'correa-cuero', cant: { '': 15 }, costo: costo('correa-cuero') }, { p: 'medias-pack', cant: { 'blanco': 12, 'negro': 12 }, costo: costo('medias-pack') }],
          recepciones: [{ fecha: C.dia(-4, '16:40'), quien: 'dr', ref: 'F002-000418', lineas: [{ p: 'gorra-bordada', cant: { 'negro': 12, 'beige': 8 } }, { p: 'medias-pack', cant: { 'blanco': 12 } }] }],
          historial: [h(-10, '10:00', 'Creada', 'jq'), h(-10, '10:06', 'Enviada por WhatsApp a Doris, al 987 100 014', 'jq'), h(-9, '12:20', 'El proveedor confirmó que la atiende', 'jq'), h(-4, '16:40', 'Llegaron 32 prendas con la factura F002-000418. Faltan 27', 'dr')] },
        { id: no(2), prov: 'andinos', sede: 'gam', creo: 'rq', fecha: C.dia(-20, '09:00'), llega: C.dia(-14), situacion: 'confirmada', pago: 'credito', plazo: 30, nota: '',
          lineas: [{ p: 'blusa-lino', cant: { 'S|blanco': 6, 'M|blanco': 6, 'M|rosa': 6 }, costo: costo('blusa-lino') }],
          recepciones: [{ fecha: C.dia(-14, '11:30'), quien: 'dr', ref: 'F001-002188', lineas: [{ p: 'blusa-lino', cant: { 'S|blanco': 6, 'M|blanco': 6, 'M|rosa': 6 } }] }],
          historial: [h(-20, '09:00', 'Creada', 'rq'), h(-20, '09:05', 'Enviada por correo a Marco', 'rq'), h(-19, '10:15', 'El proveedor confirmó que la atiende', 'rq'), h(-14, '11:30', 'Llegaron 18 prendas con la factura F001-002188. Orden completa', 'dr')] },
        { id: no(1), prov: 'norte', sede: 'gam', creo: 'rq', fecha: C.dia(-25, '14:00'), llega: C.dia(-18), situacion: 'anulada', antes: 'enviada', motivo: 'El proveedor no tiene stock', pago: 'credito', plazo: 15, nota: '', recepciones: [],
          lineas: [{ p: 'sandalia-cuero', cant: { '36|camel': 4, '37|camel': 4, '38|negro': 4 }, costo: costo('sandalia-cuero') }],
          historial: [h(-25, '14:00', 'Creada', 'rq'), h(-25, '14:04', 'Enviada por WhatsApp a Raúl, al 987 100 013', 'rq'), h(-23, '16:30', 'Anulada: el proveedor no tiene stock', 'rq')] }
      ]
    };
  }

  /* ============================================================
     COTIZACIONES
     ============================================================ */
  function cot(id) { return S().cotizaciones.find(function (q) { return q.id === id; }); }
  function prendasCot(q) { return q.lineas.reduce(function (a, l) { return a + suma(l.cant); }, 0); }
  function subCot(q) { return r2(q.lineas.reduce(function (a, l) { return a + suma(l.cant) * l.precio; }, 0)); }
  function descCot(q) { return r2(subCot(q) * (q.descPct || 0)); }
  function totalCot(q) { return r2(subCot(q) - descCot(q)); }
  // El estado que se muestra: una enviada que pasó su fecha está vencida
  function claveCot(q) { return q.situacion === 'enviada' && q.vence != null && C.diasHasta(q.vence) < 0 ? 'vencida' : q.situacion; }
  function estadoCot(q) {
    var k = claveCot(q), d = D.estadosCotizacion[k], t = d.t;
    if (k === 'enviada') t += ', ' + C.cuando(q.vence, 'vence', 'venció');
    if (k === 'vencida') t += ', ' + C.cuando(q.vence, 'vence', 'venció');
    return { clave: k, t: t, tono: d.tono, ic: d.ic };
  }
  function viva(q) { var k = claveCot(q); return k === 'enviada' || k === 'aceptada'; }
  // Quien solo vende ve sus cotizaciones; quien ve los reportes, las de todos
  function misCot() {
    var todas = C.yoPuedo('reportes'), q = S().cotizaciones;
    return todas ? q : q.filter(function (x) { return x.vendedor === yo(); });
  }
  function puedoVer(q) { return C.yoPuedo('reportes') || q.vendedor === yo(); }
  // El precio de la tienda para una línea: el de la lista, una promoción o el precio por mayor según cuántas lleva del modelo
  function precioTienda(l) {
    var p = C.producto(l.p), k = Object.keys(l.cant).find(function (x) { return l.cant[x] > 0; });
    if (k == null) k = (C.variantes(p)[0] || { clave: '' }).clave;
    var base = C.precioVar(p, k);
    return C.mejorPrecio ? C.mejorPrecio(p, k, suma(l.cant), sedeYo()) : { precio: base, base: base, promo: null };
  }
  function ponerPrecios(q) {
    q.lineas.forEach(function (l) {
      var m = precioTienda(l);
      l.base = m.base; l.auto = m.precio;
      if (l.manual) { delete l.promo; return; }
      l.precio = m.precio;
      if (m.promo) l.promo = m.promo.t; else delete l.promo;
    });
  }
  function textoCond(q) { return { pago: porId(D.cotizacion.pagos, q.pago).t, entrega: porId(D.cotizacion.entregas, q.entrega).t }; }
  // La venta que nació de una cotización: la caja la marca al cobrar (ver el final del archivo)
  function ventaDe(q) { return (C.E.ventas || []).find(function (v) { return v.cotizacion === q.id; }) || null; }
  // Qué prendas no alcanzan hoy en la sede donde se va a vender
  function faltantes(q, sede) {
    var f = [];
    q.lineas.forEach(function (l) {
      var p = C.producto(l.p);
      Object.keys(l.cant).forEach(function (k) {
        var pide = +l.cant[k] || 0, hay = Math.max(0, libre(p, k, sede));
        if (pide > hay) f.push({ p: p, clave: k, pide: pide, hay: hay });
      });
    });
    return f;
  }

  /* ---------- La lista ---------- */
  var vistaC = { filtro: 'todas', q: '' };
  var FILTROS_COT = ['todas', 'borrador', 'enviada', 'aceptada', 'vencida', 'pasada', 'rechazada', 'anulada'];
  function enFiltroCot(q, f) { return f === 'todas' || claveCot(q) === f; }
  function textoCot(q) { return [q.id, C.cliente(q.cliente).nombre, q.celular].concat(q.lineas.map(function (l) { return C.producto(l.p).nombre; })).join(' '); }

  C.ruta('cotizaciones', function () {
    var todas = C.yoPuedo('reportes'), lista = misCot(), vivas = lista.filter(viva);
    var pronto = lista.filter(function (q) { return claveCot(q) === 'enviada' && C.diasHasta(q.vence) <= D.cotizacion.avisarDias; });
    var pasadas = lista.filter(function (q) { return q.situacion === 'pasada'; });
    var html = '<div class="pagina">' +
      C.encabezado({ titulo: 'Cotizaciones', bajada: 'Su precio por escrito para quien compra por mayor. Cuando el cliente acepta, pasa a la caja con un toque.',
        acciones: '<button class="btn btn-principal" data-accion="cot-nueva">' + C.ic('plus') + 'Nueva cotización</button>' }) +
      (lista.length ? '<section class="cifras" aria-label="Resumen">' +
        '<div class="cifra"><span class="rotulo">' + (todas ? 'Cotizado que sigue vivo' : 'Lo que usted cotizó y sigue vivo') + '</span><b>' + C.soles(vivas.reduce(function (a, q) { return a + totalCot(q); }, 0)) + '</b></div>' +
        '<div class="cifra"><span class="rotulo">Esperan respuesta</span><b>' + C.numero(lista.filter(function (q) { return claveCot(q) === 'enviada'; }).length) + '</b></div>' +
        '<div class="cifra"><span class="rotulo">Vencen hoy o mañana</span><b>' + C.numero(pronto.length) + '</b>' +
          (pronto.length ? '<button class="enlace cifra__enlace" data-accion="cot-filtro" data-valor="enviada">Verlas</button>' : '') + '</div>' +
        '<div class="cifra"><span class="rotulo">Pasaron a venta</span><b>' + C.numero(pasadas.length) + '</b></div>' +
      '</section>' +
      '<div class="chips chips-desliza" id="cot-chips" role="group" aria-label="Qué cotizaciones ver"></div>' +
      '<div class="filtros filtros-uno"><div class="campo"><label for="cot-q">Buscar cotizaciones</label><div class="control-ico">' + C.ic('search') +
        '<input class="control" id="cot-q" data-entrada="cot-q" value="' + e(vistaC.q) + '" placeholder="Cliente, número o prenda"></div></div></div>' : '') +
      '<div id="cot-res" class="bloque"></div></div>';
    C.pantalla({ titulo: 'Cotizaciones', activo: 'cotizaciones', html: html });
    pintarCotizaciones();
  });
  function pintarCotizaciones() {
    var todas = C.yoPuedo('reportes'), lista = misCot().slice().sort(function (a, b) { return b.fecha - a.fecha; });
    var res = document.getElementById('cot-res'), chips = document.getElementById('cot-chips');
    if (!res) return;
    if (!lista.length) {
      res.innerHTML = '<div class="tabla-caja">' + C.vacio({ icono: 'sheet', titulo: 'Todavía no hay cotizaciones',
        texto: 'Cuando alguien le pida precio por varias prendas, arme la cotización aquí y envíela por WhatsApp. Si acepta, pasa a la caja sin escribir nada de nuevo.',
        boton: '<button class="btn btn-principal" data-accion="cot-nueva">' + C.ic('plus') + 'Nueva cotización</button>' }) + '</div>';
      return;
    }
    chips.innerHTML = FILTROS_COT.filter(function (f) { return f === 'todas' || f === vistaC.filtro || lista.some(function (q) { return claveCot(q) === f; }); }).map(function (f) {
      return chip('cot-filtro', f, f === 'todas' ? 'Todas' : D.estadosCotizacion[f].varios, vistaC.filtro === f, f === 'todas' ? null : lista.filter(function (q) { return claveCot(q) === f; }).length);
    }).join('');
    var ver = lista.filter(function (q) { return enFiltroCot(q, vistaC.filtro) && (!vistaC.q || C.coincide(textoCot(q), vistaC.q)); });
    if (!ver.length) {
      res.innerHTML = '<div class="tabla-caja">' + (vistaC.q ? C.vacio({ icono: 'search', titulo: 'No hay cotizaciones con «' + vistaC.q + '»', texto: 'Pruebe con el nombre del cliente o el número.' })
        : C.vacio({ icono: 'sheet', titulo: 'No hay cotizaciones ' + D.estadosCotizacion[vistaC.filtro].varios.toLowerCase(), texto: 'Vea todas o arme una nueva.',
          boton: '<button class="btn btn-2" data-accion="cot-filtro" data-valor="todas">Ver todas</button>' })) + '</div>';
      return;
    }
    res.innerHTML = '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Número</th><th>Cliente</th><th>Prendas</th>' + (todas ? '<th>Cotizó</th>' : '') + '<th class="der">Total</th><th>Estado</th></tr></thead><tbody>' +
      ver.map(function (q) {
        var p0 = C.producto(q.lineas[0].p), n = prendasCot(q);
        return '<tr class="clic" data-accion="abrir-cotizacion" data-id="' + e(q.id) + '">' +
          '<td><div class="doble"><a class="fila-enlace mono" href="#cotizacion-' + e(q.id) + '">' + e(q.id) + '</a><span>' + C.diaCorto(q.fecha) + '</span></div></td>' +
          '<td><div class="doble"><span style="color:var(--tinta);font-size:var(--t-small)">' + e(C.cliente(q.cliente).nombre) + '</span><span class="num">' + e(q.celular || '') + '</span></div></td>' +
          '<td><div class="doble"><span style="color:var(--tinta);font-size:var(--t-small)">' + e(p0.nombre) + '</span><span>' + C.prendas(n) + (q.lineas.length > 1 ? ' en ' + q.lineas.length + ' modelos' : '') + '</span></div></td>' +
          (todas ? '<td>' + e(C.persona(q.vendedor).corto) + '</td>' : '') +
          '<td class="der num peso">' + C.soles(totalCot(q)) + '</td>' +
          '<td class="celda-estado">' + C.estadoHTML(estadoCot(q)) + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="filas">' + ver.map(function (q) {
        return '<a class="fila-movil" href="#cotizacion-' + e(q.id) + '"><b class="fila-movil__titulo">' + e(C.cliente(q.cliente).nombre) + '</b><b class="fila-movil__monto num">' + C.soles(totalCot(q)) + '</b>' +
          '<span class="fila-movil__estado">' + C.estadoHTML(estadoCot(q)) + '</span><span class="fila-movil__meta suave chico"><span class="mono">' + e(q.id) + '</span>, ' + C.prendas(prendasCot(q)) +
          (todas ? ', cotizó ' + e(C.persona(q.vendedor).corto) : '') + '</span></a>';
      }).join('') + '</div></div>';
  }

  /* ---------- Armar o cambiar una cotización ---------- */
  function cotVacia() {
    return { id: null, cliente: '', celular: '', lineas: [], descPct: 0, autorizo: null, validez: D.cotizacion.validez, pago: D.cotizacion.pagos[0].id, entrega: D.cotizacion.entregas[0].id, nota: '' };
  }
  function bc() { var E = C.E; if (!E.borradores.cotizacion) E.borradores.cotizacion = cotVacia(); return E.borradores.cotizacion; }
  function topeYo() { var m = C.miembro(yo()); return m ? C.topeDescuento(m.rol) : null; }
  function pasaTope(b) { var t = topeYo(); return t != null && (b.descPct || 0) > t + 0.0005; }
  // Pasar el tope pide una autorización solo si la tienda prendió la regla «Pasar el tope de descuento», que viene
  // apagada de fábrica (EX-27). Apagada, el descuento se guarda a nombre de quien cotiza, sin pedir nada
  function pideTope(b) { return pasaTope(b) && C.regla('pasar-tope') !== 'no'; }
  // «Queda anotado a su nombre» (EX-27): si pasar el tope no pidió una autorización, el historial de la cotización lo
  // dice, con las dos cifras y a nombre de quien cotiza. Guardarla otra vez con el mismo descuento no lo repite
  var fPct2 = new Intl.NumberFormat(D.idioma, { style: 'percent', maximumFractionDigits: 2 }), PASO_TOPE = 'Pasó su tope de ';
  function anotarTope(q, cuando) {
    var texto = PASO_TOPE + fPct2.format(topeYo()) + ': descuento de ' + fPct2.format(q.descPct) + ' en la cotización';
    var ya = q.historial.filter(function (h) { return String(h.texto).indexOf(PASO_TOPE) === 0; }).pop();
    if (!ya || ya.texto !== texto || ya.quien !== yo()) q.historial.push({ fecha: cuando, texto: texto, quien: yo() });
    // Quién pasó su tope, y cuál era: la venta que nazca de esta cotización lo dice con ese nombre, la venda quien la venda
    q.pasoTope = { quien: yo(), tope: topeYo() };
  }
  function problemaQ(b) {
    if (!b.cliente) return ['Elija el cliente.', 'q-elegir'];
    if (!b.lineas.length) return ['Agregue las prendas que le cotiza.', 'q-buscar'];
    if (!prendasCot(b)) return ['Escriba cuántas prendas de cada talla y color.', null];
    return null;
  }

  C.ruta('cotizacion-nueva', function () {
    var b = bc(), titulo = b.id ? 'Cambiar ' + b.id : 'Nueva cotización';
    ponerPrecios(b);
    var html = '<div class="pagina">' +
      C.encabezado({ volver: b.id ? ['cotizacion-' + b.id, b.id] : ['cotizaciones', 'Cotizaciones'], titulo: titulo,
        bajada: '<span class="guardado" id="guardado">' + C.ic('cloud-check', 'ic-16') + 'Borrador guardado en este equipo</span>' }) +
      '<div class="dos-col"><div class="bloque">' +
        '<section class="tarjeta bloque" aria-labelledby="t-qcli"><h2 id="t-qcli">¿A quién le cotiza?</h2><div id="q-cliente" class="bloque"></div></section>' +
        '<section class="tarjeta bloque" aria-labelledby="t-qprod"><div class="bloque__enc"><h2 id="t-qprod">Qué le cotiza</h2><span class="suave chico solo-compu">Pase de una casilla a otra con las flechas o Enter</span></div>' +
          buscadorHTML('q') + '<div id="q-lineas" class="bloque" style="gap:24px"></div></section>' +
        '<section class="tarjeta bloque" aria-labelledby="t-qcond"><h2 id="t-qcond">Condiciones</h2><div id="q-cond" class="bloque"></div></section>' +
        '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Una cotización no separa mercadería: las prendas siguen a la venta.' +
          (C.tieneFuncion('separar') ? ' Si el cliente quiere asegurarlas, hágale una separación con adelanto desde la caja.' : '') + '</span></p>' +
      '</div><aside class="pegado" id="q-resumen" aria-label="Resumen de la cotización"></aside></div></div>' +
      '<div class="pie-doc solo-cel" id="q-pie"></div>';
    C.pantalla({ titulo: titulo, activo: 'cotizaciones', html: html });
    pintarQCliente(); pintarQLineas(); pintarQCond(); pintarQResumen();
    montarBuscador('q', agregarQ, function (p) {
      var st = Math.max(0, C.variantes(p).reduce(function (a, v) { return a + libre(p, v.clave, sedeYo()); }, 0));
      return '<span class="fin"><b class="num peso">' + C.soles(p.precio) + '</b><span class="suave">' + (st ? 'Hay ' + C.numero(st) : 'Sin stock aquí') + '</span></span>';
    });
  });

  function pintarQCliente() {
    var b = bc(), cont = document.getElementById('q-cliente');
    if (!cont) return;
    var c = b.cliente ? C.cliente(b.cliente) : null;
    cont.innerHTML = c
      ? '<div class="fila-ajuste"><span class="tarea__ico">' + C.ic('user') + '</span><span class="fila-ajuste__texto"><b>' + e(c.nombre) + '</b><span class="suave chico">' +
          (c.ruc ? 'RUC ' + e(c.ruc) : c.dni ? 'DNI ' + e(c.dni) : 'Sin documento') + '</span></span>' +
          '<span class="fila-ajuste__fin"><button class="btn btn-2" data-accion="q-cliente" id="q-elegir">Cambiar</button></span></div>' +
        '<div class="campo"><label for="q-cel">Celular para enviársela</label><input class="control control-auto" id="q-cel" inputmode="tel" autocomplete="off" value="' + e(b.celular || '') + '" placeholder="987 654 321" data-entrada="q-campo" data-campo="celular">' +
          '<p class="campo__nota">Se envía por WhatsApp. Si no lo tiene, puede imprimirla.</p></div>'
      : '<button class="btn btn-2" data-accion="q-cliente" id="q-elegir" style="align-self:flex-start">' + C.ic('user-plus') + 'Elegir cliente</button>' +
        '<p class="campo__nota" style="margin:0">Busque uno de sus clientes o cree uno nuevo con solo su nombre.</p>';
  }
  function elegirClienteQ() {
    C.panel({
      titulo: 'Cliente',
      html: '<div class="campo"><label for="qc-q">Nombre, DNI o RUC</label><div class="control-ico">' + C.ic('search') + '<input class="control" id="qc-q" autocomplete="off" data-foco></div></div>' +
        '<div class="sugerencias pdv-clientes" role="listbox" aria-label="Clientes" id="qc-lista"></div>',
      alMontar: function (el) {
        var inp = el.querySelector('#qc-q'), lista = el.querySelector('#qc-lista');
        function pintar() {
          var q = inp.value.trim(), todos = C.clientes().filter(function (c) { return c.id !== 'publico' && (!q || C.coincide(c.nombre + ' ' + (c.ruc || '') + ' ' + (c.dni || ''), q)); }).slice(0, 8);
          lista.innerHTML = todos.map(function (c) {
            return '<button class="sugerencia" role="option" aria-selected="' + (c.id === bc().cliente) + '" data-cli="' + e(c.id) + '">' + C.ic('user') +
              '<span class="prod__texto"><b>' + e(c.nombre) + '</b><span>' + (c.ruc ? 'RUC ' + e(c.ruc) : c.dni ? 'DNI ' + e(c.dni) : c.celular ? e(c.celular) : 'Sin datos') + '</span></span></button>';
          }).join('') + (q && !C.clientes().some(function (c) { return C.norm(c.nombre) === C.norm(q); })
            ? '<button class="sugerencia" data-nuevo="1">' + C.ic('plus') + '<span>Crear cliente «' + e(q) + '»</span></button>' : '');
        }
        inp.addEventListener('input', pintar);
        lista.addEventListener('click', function (ev) {
          var bt = ev.target.closest('[data-cli], [data-nuevo]'); if (!bt) return;
          var b = bc(), id = bt.dataset.cli;
          if (bt.dataset.nuevo) {
            var E = C.E; E.clientesNuevos = E.clientesNuevos || [];
            var c = { id: 'cli-' + Date.now(), nombre: inp.value.trim() }; E.clientesNuevos.push(c); id = c.id;
            C.aviso('Creó a ' + c.nombre + '. Escriba su celular para enviarle la cotización.', { icono: 'user' });
          }
          b.cliente = id; b.celular = C.cliente(id).celular || '';
          guardado(); C.cerrarTodo(); pintarQCliente(); pintarQResumen();
          var cel = document.getElementById('q-cel'); if (cel && !b.celular) cel.focus();
        });
        pintar();
      }
    });
  }

  function agregarQ(p) {
    var b = bc(), i = b.lineas.findIndex(function (l) { return l.p === p.id; });
    if (i < 0) { b.lineas.push({ p: p.id, cant: {}, precio: p.precio }); i = b.lineas.length - 1; ponerPrecios(b); }
    guardado(); pintarQLineas(); pintarQResumen();
    var art = document.querySelector('#q-lineas [data-l="' + i + '"]'), c = art && art.querySelector('.celda-input');
    if (c) c.focus();
  }
  function pintarQLineas() {
    var b = bc(), cont = document.getElementById('q-lineas');
    if (!cont) return;
    cont.innerHTML = b.lineas.length ? b.lineas.map(lineaQHTML).join('')
      : '<div class="vacio-lineas">' + C.ic('sheet', 'ic-28') + '<b class="peso" style="color:var(--tinta)">Todavía no hay prendas</b><span>Busque la prenda y escriba cuántas quiere de cada talla y color.</span></div>';
  }
  function lineaQHTML(l, i) {
    var p = C.producto(l.p);
    return '<article class="compra-linea" data-l="' + i + '">' +
      '<div class="compra-linea__enc">' +
        '<div class="prod">' + C.mini(p) + '<span class="prod__texto"><b>' + e(p.nombre) + '</b><span>' + e(C.textoEjes(p)) + ', <span class="mono">' + e(p.codigo) + '</span></span></span></div>' +
        '<div class="compra-linea__costo"><div class="campo"><label for="q-precio-' + i + '">Precio de cada una</label><input class="control control-monto" id="q-precio-' + i + '" inputmode="decimal" value="' + e(C.soles(l.precio)) + '" data-cambio="q-precio" data-l="' + i + '"></div></div>' +
        '<button class="btn-ico" data-accion="q-quitar" data-l="' + i + '" aria-label="Quitar ' + e(p.nombre) + '">' + C.ic('x') + '</button>' +
      '</div>' +
      C.matriz({ p: p, valor: function (k) { return l.cant[k]; }, entrada: 'q-cant', attrs: 'data-l="' + i + '"' }) +
      '<div class="compra-linea__pie" id="q-pie-' + i + '">' + pieQ(l, i) + '</div></article>';
  }
  function pieQ(l, i) {
    var p = C.producto(l.p), n = suma(l.cant), pista = !l.manual && C.pistaMayor ? C.pistaMayor(p, n) : '';
    var corto = Object.keys(l.cant).filter(function (k) { return (+l.cant[k] || 0) > Math.max(0, libre(p, k, sedeYo())); }).length;
    return '<span class="compra-linea__datos"><span><span class="suave">Prendas</span> <b class="num">' + C.numero(n) + '</b></span>' +
        '<span><span class="suave">Importe</span> <b class="num">' + C.soles(n * l.precio) + '</b></span></span>' +
      (l.manual ? '<p class="campo__nota compra-linea__gana">Precio cambiado a mano. El de la tienda es ' + C.soles(l.auto) + '. <button class="enlace chico" data-accion="q-auto" data-l="' + i + '">' + C.ic('undo', 'ic-16') + 'Volver a ese precio</button></p>'
        : l.promo ? '<p class="estado ok compra-linea__gana">' + C.ic('tag') + '<span>' + e(l.promo) + (l.base > l.precio ? ', antes ' + C.soles(l.base) : '') + '</span></p>'
        : pista ? '<p class="campo__nota compra-linea__gana">' + e(pista) + '.</p>' : '') +
      (corto ? '<p class="estado neutro compra-linea__gana">' + C.ic('info') + '<span>Hoy no alcanza el stock de ' + C.cuenta(corto, 'talla o color', 'tallas o colores') + ' en ' + e(C.sede(sedeYo()).nombre) + '. Puede cotizarla igual.</span></p>' : '');
  }
  function pintarQCond() {
    var b = bc(), cont = document.getElementById('q-cond'), cfg = D.cotizacion;
    if (!cont) return;
    cont.innerHTML =
      '<div class="campo"><span class="campo__rotulo">¿Cuántos días vale?' + PROPUESTA + '</span><div class="chips chips-parejos">' + cfg.validezOpciones.map(function (n) {
        return '<button class="chip" aria-pressed="' + (b.validez === n) + '" data-accion="q-validez" data-valor="' + n + '">' + n + ' días</button>';
      }).join('') + '</div><span class="campo__nota">Si la envía hoy, vale hasta el ' + C.fecha(C.dia(b.validez)) + '. Después, el precio ya no queda comprometido.</span></div>' +
      '<div class="fila-campos">' +
        '<div class="campo"><label for="q-pago">¿Cómo paga?</label><select class="control" id="q-pago" data-cambio="q-campo" data-campo="pago">' + cfg.pagos.map(function (x) { return opt(x.id, x.t, b.pago); }).join('') + '</select></div>' +
        '<div class="campo"><label for="q-entrega">¿Cómo la recibe?</label><select class="control" id="q-entrega" data-cambio="q-campo" data-campo="entrega">' + cfg.entregas.map(function (x) { return opt(x.id, x.t, b.entrega); }).join('') + '</select></div>' +
      '</div>' +
      (C.yoPuedo('descuento') ? '<div class="campo"><label for="q-desc">Descuento a toda la cotización</label><span class="control-pct"><input class="control" id="q-desc" inputmode="decimal" autocomplete="off" value="' + (b.descPct ? e(String(r2(b.descPct * 100))) : '') + '" placeholder="0" data-cambio="q-desc"> %</span>' +
        '<div id="q-desc-nota">' + notaDesc(b) + '</div></div>' : '') +
      '<div class="campo"><label for="q-nota">Nota para el cliente (si hace falta)</label><textarea class="control" id="q-nota" rows="2" data-entrada="q-campo" data-campo="nota">' + e(b.nota || '') + '</textarea></div>';
  }
  function notaDesc(b) {
    var t = topeYo();
    if (t == null) return '';
    var regla = C.textoRegla(C.reglaDef('pasar-tope'), C.regla('pasar-tope'));
    if (pasaTope(b) && b.autorizo) return '<p class="estado ok">' + C.ic('shield-check') + '<span>Autorizó ' + e(C.persona(b.autorizo).nombre) + '. Queda a nombre de los dos.</span></p>';
    // Con la regla apagada, como viene de fábrica (EX-27), no se pide nada: la nota no promete una autorización
    if (C.regla('pasar-tope') === 'no') return '<p class="campo__nota">' + (pasaTope(b) ? 'Pasa su tope de ' + C.pct(t) + ': queda anotado a su nombre.' : 'Si pasa su tope de ' + C.pct(t) + ', queda anotado a su nombre.') + '</p>';
    if (pasaTope(b)) return '<p class="estado aviso">' + C.ic('alert') + '<span>Pasa su tope de ' + C.pct(t) + '. Al guardar se pide la autorización.</span></p>';
    return '<p class="campo__nota">Usted descuenta hasta ' + C.pct(t) + ' sin pedir nada. Para dar más: ' + e(regla.charAt(0).toLowerCase() + regla.slice(1)) + '.</p>';
  }
  function pintarQResumen() {
    var b = bc(), cont = document.getElementById('q-resumen');
    if (!cont) return;
    var sub = subCot(b), desc = descCot(b), total = totalCot(b), prob = problemaQ(b), cli = b.cliente ? C.cliente(b.cliente) : null;
    var enviar = '<button class="btn btn-principal btn-ancho" data-accion="q-enviar"' + (prob ? ' aria-disabled="true"' : '') + '>' + C.ic('whatsapp') + 'Guardar y enviar</button>';
    var guardar = '<button class="btn btn-2 btn-ancho" data-accion="q-guardar"' + (prob ? ' aria-disabled="true"' : '') + '>' + C.ic('check') + 'Guardar borrador</button>';
    var porque = prob ? '<p class="estado neutro">' + C.ic('info') + '<span>' + e(prob[0]) + '</span></p>' : '';
    cont.innerHTML = '<section class="tarjeta bloque"><h2>Resumen</h2>' +
      '<dl class="resumen-filas">' +
        '<dt>Cliente</dt><dd>' + (cli ? e(cli.nombre) : C.falta) + '</dd>' +
        '<dt>Prendas</dt><dd class="num">' + C.numero(prendasCot(b)) + '</dd>' +
        (desc ? '<dt>Subtotal</dt><dd class="num">' + C.soles(sub) + '</dd><dt>Descuento, ' + C.pct(b.descPct) + '</dt><dd class="num">−' + C.soles(desc) + '</dd>' : '') +
        '<dt class="grande">Total</dt><dd class="grande num">' + C.soles(total) + '</dd>' +
      '</dl>' +
      '<p class="chico medio" style="margin:0">Incluye IGV: ' + C.soles(total - total / (1 + D.igv)) + '. Vale ' + C.cuenta(b.validez, 'día', 'días') + ' desde que la envía.</p>' +
      '<div class="bloque solo-compu" style="gap:8px">' + enviar + guardar + porque + '</div>' +
      (b.lineas.length || b.cliente ? '<button class="enlace chico" data-accion="q-vaciar" style="align-self:flex-start">' + C.ic('x', 'ic-16') + (b.id ? 'Dejar de cambiarla' : 'Vaciar y empezar de nuevo') + '</button>' : '') +
    '</section>';
    var pie = document.getElementById('q-pie');
    if (pie) pie.innerHTML = '<div class="fin">' + guardar.replace(' btn-ancho', '').replace('Guardar borrador', 'Guardar') + enviar.replace(' btn-ancho', '').replace('Guardar y enviar', 'Enviar, ' + C.soles(total)) + '</div>' +
      (prob ? '<div class="guardado">' + C.ic('info', 'ic-16') + e(prob[0]) + '</div>' : '');
  }
  // Guarda lo que está en el formulario como cotización en borrador. Devuelve la cotización
  function guardarQ(alOk) {
    var b = bc(), prob = problemaQ(b);
    if (prob) {
      var f = prob[1] && document.getElementById(prob[1]);
      if (!f) f = document.querySelector('#q-lineas .celda-input');
      if (f) { f.focus(); f.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      return;
    }
    function seguir() {
      var s = S(), ahora = C.ahora(), q = b.id ? cot(b.id) : null;
      var datos = { cliente: b.cliente, celular: (b.celular || '').trim(), validez: b.validez, descPct: b.descPct || 0, autorizo: pasaTope(b) ? b.autorizo : null, pago: b.pago, entrega: b.entrega, nota: (b.nota || '').trim(),
        lineas: b.lineas.filter(function (l) { return suma(l.cant) > 0; }).map(function (l) {
          var cant = {}; Object.keys(l.cant).forEach(function (k) { if (+l.cant[k] > 0) cant[k] = +l.cant[k]; });
          var x = { p: l.p, cant: cant, precio: l.precio, base: l.base };
          if (l.manual) x.manual = true;
          if (l.promo) x.promo = l.promo;
          return x;
        }) };
      if (q) { Object.assign(q, datos); q.historial.push({ fecha: ahora, texto: 'Cambió la cotización', quien: yo() }); }
      else {
        q = Object.assign({ id: numero('cot'), vendedor: yo(), sede: sedeYo(), fecha: ahora, situacion: 'borrador', vence: null, historial: [{ fecha: ahora, texto: 'Creada', quien: yo() }] }, datos);
        s.cotizaciones.unshift(q);
      }
      // Vale quien la guarda al final, como con la autorización: si ahora nadie pasa su tope, la marca de antes se va
      delete q.pasoTope;
      if (q.autorizo) q.historial.push({ fecha: ahora, texto: 'Descuento de ' + C.pct(q.descPct) + ' sobre el tope, autorizado por ' + C.persona(q.autorizo).nombre, quien: yo() });
      else if (pasaTope(b)) anotarTope(q, ahora);
      C.E.borradores.cotizacion = null;
      C.guardar();
      alOk(q);
    }
    if (pideTope(b) && !b.autorizo) {
      C.autorizar({ accion: 'un descuento de ' + C.pct(b.descPct) + ' en la cotización', regla: 'pasar-tope', quien: yo(), alOk: function (id) { b.autorizo = id; seguir(); } });
      return;
    }
    seguir();
  }
  // Si hay una cotización a medio armar y se abre otra, la primera se guarda sola como borrador: nada se pierde
  function soltarBorrador() {
    var b = C.E.borradores.cotizacion;
    if (!b) return '';
    C.E.borradores.cotizacion = null;
    if (b.id || !b.cliente || !prendasCot(b)) return '';
    var q = Object.assign({ id: numero('cot'), vendedor: yo(), sede: sedeYo(), fecha: C.ahora(), situacion: 'borrador', vence: null, historial: [{ fecha: C.ahora(), texto: 'Creada', quien: yo() }] },
      { cliente: b.cliente, celular: b.celular || '', validez: b.validez, descPct: pideTope(b) && !b.autorizo ? 0 : b.descPct || 0, autorizo: b.autorizo || null, pago: b.pago, entrega: b.entrega, nota: b.nota || '',
        lineas: b.lineas.filter(function (l) { return suma(l.cant) > 0; }).map(function (l) { return { p: l.p, cant: C.copia(l.cant), precio: l.precio, base: l.base, manual: l.manual, promo: l.promo }; }) });
    // Se guardó sola con un descuento sobre el tope que nadie autorizó: queda dicho igual que al guardarla a mano
    if (pasaTope(b) && q.descPct && !q.autorizo) anotarTope(q, q.fecha);
    S().cotizaciones.unshift(q);
    return ' La que tenía a medias quedó guardada como ' + q.id + '.';
  }
  // Carga una cotización en el formulario. «copia»: nace una nueva con los precios de hoy
  function cargarQ(q, copia) {
    var extra = soltarBorrador();
    C.E.borradores.cotizacion = { id: copia ? null : q.id, cliente: q.cliente, celular: q.celular || '', descPct: copia && pasaTopeDe(q) && C.regla('pasar-tope') !== 'no' ? 0 : q.descPct || 0, autorizo: copia ? null : q.autorizo || null,
      validez: q.validez || D.cotizacion.validez, pago: q.pago, entrega: q.entrega, nota: q.nota || '',
      lineas: q.lineas.map(function (l) { var x = { p: l.p, cant: C.copia(l.cant), precio: l.precio }; if (l.manual && !copia) x.manual = true; return x; }) };
    C.guardar();
    return extra;
  }
  function pasaTopeDe(q) { var t = topeYo(); return t != null && (q.descPct || 0) > t + 0.0005; }

  Object.assign(C.acciones, {
    'abrir-cotizacion': function (el, ev) { if (ev.target.closest('a, button')) return; C.ir('cotizacion-' + el.dataset.id); },
    'cot-filtro': function (el) { vistaC.filtro = el.dataset.valor; pintarCotizaciones(); },
    'cot-q': function (el) { vistaC.q = el.value.trim(); pintarCotizaciones(); },
    'cot-nueva': function () {
      var b = C.E.borradores.cotizacion;
      // Si estaba cambiando un borrador ya guardado, lo nuevo empieza en blanco
      if (b && b.id) C.E.borradores.cotizacion = null;
      C.ir('cotizacion-nueva');
    },
    'q-cliente': function () { elegirClienteQ(); },
    'q-campo': function (el) { bc()[el.dataset.campo] = el.value; guardado(); if (el.dataset.campo === 'pago' || el.dataset.campo === 'entrega') pintarQResumen(); },
    'q-validez': function (el) { bc().validez = +el.dataset.valor; guardado(); pintarQCond(); pintarQResumen(); },
    'q-desc': function (el) {
      var b = bc(), n = parseFloat(String(el.value).replace(',', '.'));
      if (isNaN(n) || n < 0) n = 0;
      if (n > 90) n = 90;
      b.descPct = r2(n) / 100; b.autorizo = null;
      el.value = n ? String(r2(n)) : '';
      guardado();
      document.getElementById('q-desc-nota').innerHTML = notaDesc(b);
      pintarQResumen();
    },
    'q-cant': function (el) {
      var b = bc(), i = +el.dataset.l, l = b.lineas[i], n = C.leerCelda(el);
      if (n) l.cant[el.dataset.clave] = n; else delete l.cant[el.dataset.clave];
      C.sumarMatriz(el.closest('table'));
      var antes = l.precio;
      ponerPrecios(b);
      // El precio por mayor entra o sale solo al cambiar la cantidad
      var inp = document.getElementById('q-precio-' + i);
      if (inp && Math.abs(antes - l.precio) > 0.004) inp.value = C.soles(l.precio);
      document.getElementById('q-pie-' + i).innerHTML = pieQ(l, i);
      guardado(); pintarQResumen();
    },
    'q-precio': function (el) {
      var b = bc(), i = +el.dataset.l, l = b.lineas[i], v = C.leerMonto(el.value);
      if (isNaN(v) || v <= 0) { el.value = C.soles(l.precio); C.aviso('Escriba un precio mayor que cero.', { icono: 'alert' }); return; }
      l.precio = r2(v);
      if (Math.abs(l.precio - l.auto) > 0.004) l.manual = true; else delete l.manual;
      ponerPrecios(b);
      el.value = C.soles(l.precio);
      document.getElementById('q-pie-' + i).innerHTML = pieQ(l, i);
      guardado(); pintarQResumen();
    },
    'q-auto': function (el) {
      var b = bc(), i = +el.dataset.l, l = b.lineas[i];
      delete l.manual; ponerPrecios(b); guardado(); pintarQLineas(); pintarQResumen();
    },
    'q-quitar': function (el) {
      var b = bc(), i = +el.dataset.l, l = b.lineas[i];
      b.lineas.splice(i, 1); guardado(); pintarQLineas(); pintarQResumen();
      C.aviso('Quitó ' + C.producto(l.p).nombre + '.', { icono: 'x', boton: 'Deshacer', fn: function () { b.lineas.splice(i, 0, l); guardado(); pintarQLineas(); pintarQResumen(); } });
    },
    'q-vaciar': function () {
      var b = C.E.borradores.cotizacion, id = b && b.id;
      C.E.borradores.cotizacion = null; C.guardar();
      if (id) C.ir('cotizacion-' + id); else C.resolver();
      C.aviso(id ? 'No se cambió nada en ' + id + '.' : 'Vació la cotización.', { icono: 'undo', boton: 'Deshacer', fn: function () { C.E.borradores.cotizacion = b; C.guardar(); C.ir('cotizacion-nueva'); } });
    },
    'q-guardar': function () {
      guardarQ(function (q) { C.ir('cotizacion-' + q.id); setTimeout(function () { C.aviso('Guardó ' + q.id + ' como borrador. Envíela cuando esté lista.', { icono: 'sheet' }); }, 30); });
    },
    'q-enviar': function () {
      guardarQ(function (q) { C.ir('cotizacion-' + q.id); setTimeout(function () { enviarCot(q); }, 60); });
    }
  });

  /* ---------- La cotización como documento ---------- */
  function minus(t) { return t.charAt(0).toLowerCase() + t.slice(1); }
  function papelCot(q) {
    var cli = C.cliente(q.cliente), cond = textoCond(q), sub = subCot(q), desc = descCot(q), total = totalCot(q);
    return '<div class="papel" aria-label="La cotización como la recibe el cliente">' + papelCab('COTIZACIÓN', q.id) +
      '<div class="chico medio">Para <b class="peso" style="color:var(--tinta)">' + e(cli.nombre) + '</b>' + (cli.ruc ? ', RUC ' + e(cli.ruc) : cli.dni ? ', DNI ' + e(cli.dni) : '') + '<br>' +
        (q.vence ? 'Vale hasta el ' + C.fecha(q.vence) : 'Vale ' + C.cuenta(q.validez, 'día', 'días') + ' desde que se envía') + '. Cotizó ' + e(C.persona(q.vendedor).nombre) + '.</div>' +
      '<div class="papel__lineas">' + q.lineas.map(function (l) {
        var p = C.producto(l.p), n = suma(l.cant), t = tallasTxt(p, l.cant);
        return '<div class="papel__linea"><div>' + C.numero(n) + ' × ' + e(p.nombre) + '<span>' + C.soles(l.precio) + ' cada una' + (l.promo ? ', ' + e(minus(l.promo)) : '') + (t ? '<br>' + e(t) : '') + '</span></div>' +
          '<span class="num" style="color:var(--tinta);font-size:var(--t-small)">' + C.soles(n * l.precio) + '</span></div>';
      }).join('') + '</div>' +
      '<div class="papel__tot">' +
        (desc ? '<span class="medio">Subtotal</span><span class="num">' + C.soles(sub) + '</span><span class="medio">Descuento, ' + C.pct(q.descPct) + '</span><span class="num">−' + C.soles(desc) + '</span>' : '') +
        '<span class="medio">Valor de venta</span><span class="num">' + C.soles(total / (1 + D.igv)) + '</span>' +
        '<span class="medio">IGV (' + C.pct(D.igv) + ')</span><span class="num">' + C.soles(total - total / (1 + D.igv)) + '</span>' +
        '<span class="grande">Total</span><span class="grande num">' + C.soles(total) + '</span></div>' +
      '<div class="chico medio">Pago: ' + e(minus(cond.pago)) + '.<br>Entrega: ' + e(minus(cond.entrega)) + '.' + (q.nota ? '<br>' + e(q.nota) : '') + '</div>' +
      '<div class="suave chico">Los precios valen hasta la fecha indicada y mientras haya stock. Esta cotización no separa mercadería.</div>' +
    '</div></div>';
  }

  C.ruta(/^cotizacion-(.+)$/, function (id) {
    var q = cot(id);
    if (!q) { C.rutas['no-existe'](); return; }
    if (!puedoVer(q)) { C.pantallaSinPermiso('reportes', { titulo: 'Cotización', activo: 'cotizaciones', volver: ['cotizaciones', 'Cotizaciones'], texto: 'Esta cotización la armó otra persona.' }); return; }
    var est = estadoCot(q), k = est.clave, cli = C.cliente(q.cliente), venta = ventaDe(q), total = totalCot(q), sede = sedeYo();
    var enCaja = !venta && C.E.borradores.venta && C.E.borradores.venta.cotizacion === q.id;
    var bt = function (cls, accion, ic, t) { return '<button class="btn ' + cls + '" data-accion="' + accion + '" data-id="' + e(q.id) + '">' + C.ic(ic) + t + '</button>'; };
    var mas = '<button class="btn-ico btn-mas" data-accion="cot-menu" data-id="' + e(q.id) + '" aria-haspopup="menu" aria-label="Más acciones">' + C.ic('ellipsis') + '</button>';
    var acciones = k === 'borrador' ? bt('btn-2', 'cot-editar', 'pencil', 'Cambiar') + mas + bt('btn-principal', 'cot-enviar', 'whatsapp', 'Enviar por WhatsApp')
      : k === 'enviada' ? bt('btn-2', 'cot-aceptar', 'circle-check', 'El cliente aceptó') + mas + bt('btn-principal', 'cot-pasar', 'store', 'Pasar a venta')
      : k === 'aceptada' ? mas + bt('btn-principal', 'cot-pasar', 'store', 'Pasar a venta')
      : k === 'vencida' ? bt('btn-2', 'cot-extender', 'calendar-clock', 'Darle más días') + mas + bt('btn-principal', 'cot-duplicar', 'copy', 'Cotizar de nuevo')
      : k === 'pasada' ? (venta ? '<a class="btn btn-2" href="#venta-' + e(venta.id) + '">' + C.ic('receipt') + 'Ver la venta</a>' : enCaja ? '<a class="btn btn-2" href="#venta-nueva">' + C.ic('store') + 'Ir a la caja</a>' : '') + mas
      : bt('btn-2', 'cot-duplicar', 'copy', 'Cotizar de nuevo') + mas;
    var falta = k === 'enviada' || k === 'aceptada' ? faltantes(q, sede) : [];
    var aviso = k === 'vencida' ? '<p class="aviso error">' + C.ic('clock', 'ic-16') + '<span>Venció el ' + C.fecha(q.vence) + ' y ' + e(nombreCorto(cli.nombre)) + ' no contestó. Si todavía la quiere, dele más días o cotice de nuevo con los precios de hoy.</span></p>'
      : k === 'rechazada' ? '<p class="aviso">' + C.ic('ban', 'ic-16') + '<span>El cliente no la aceptó: ' + e(minus(q.motivo || 'sin motivo')) + '.</span></p>'
      : k === 'anulada' ? '<p class="aviso">' + C.ic('x', 'ic-16') + '<span>Se anuló: ' + e(minus(q.motivo || 'sin motivo')) + '. Queda aquí para consulta.</span></p>'
      : k === 'pasada' ? '<p class="aviso ok">' + C.ic('receipt', 'ic-16') + '<span>' + (venta ? 'Se vendió el ' + C.fecha(venta.fecha) + ' con el comprobante <a class="enlace mono" href="#venta-' + e(venta.id) + '">' + e(venta.id) + '</a>.'
          : enCaja ? 'Está cargada en la caja. Falta cobrarla.' : 'Pasó a la caja el ' + C.fecha(q.pasada) + '.') + '</span></p>'
      : falta.length ? '<p class="aviso">' + C.ic('alert', 'ic-16') + '<span>Hoy no alcanza el stock de ' + C.cuenta(falta.length, 'talla o color', 'tallas o colores') + ' en ' + e(C.sede(sede).nombre) + ': ' +
          e(falta.slice(0, 3).map(function (x) { return x.p.nombre.split(',')[0] + (x.clave ? ' ' + C.etiquetaVariante(x.p, x.clave).split(', ').join(' ') : '') + ' (pide ' + x.pide + ', hay ' + x.hay + ')'; }).join(', ')) + (falta.length > 3 ? ' y ' + (falta.length - 3) + ' más' : '') + '. Véalo antes de pasarla a venta.</span></p>'
      : '';
    var costo = q.lineas.reduce(function (a, l) { return a + suma(l.cant) * (C.producto(l.p).costo || 0); }, 0), gana = total / (1 + D.igv) - costo;
    var html = '<div class="pagina">' +
      C.encabezado({ volver: ['cotizaciones', 'Cotizaciones'], tituloHTML: '<span class="mono" style="font-size:.9em">' + e(q.id) + '</span>', acciones: acciones,
        bajada: C.estadoHTML(est).replace('class="estado', 'style="font-size:16px;margin-right:8px" class="estado') + '<span class="medio">Para ' + e(cli.nombre) + ', por ' + C.soles(total) + '. La armó ' + e(C.persona(q.vendedor).nombre) + ' el ' + C.fecha(q.fecha) + '.</span>' }) +
      '<div class="dos-col"><div class="bloque">' +
        (['borrador', 'enviada', 'aceptada', 'pasada'].indexOf(k) >= 0 ? pasosHTML([['borrador', 'Borrador'], ['enviada', 'Enviada'], ['aceptada', 'Aceptada'], ['pasada', 'Pasada a venta']], k, 'Por dónde va la cotización') : '') +
        aviso + papelCot(q) + historialHTML(q.historial) +
      '</div>' +
      '<aside class="pegado">' +
        '<section class="tarjeta bloque"><h2>' + e(cli.nombre) + '</h2><dl class="resumen-filas">' +
          '<dt>Celular</dt><dd class="num">' + e(q.celular || '—') + '</dd>' +
          '<dt>' + (q.vence ? (k === 'vencida' ? 'Valía hasta' : 'Vale hasta') : 'Vale') + '</dt><dd>' + (q.vence ? C.fecha(q.vence) : C.cuenta(q.validez, 'día', 'días') + ' desde que se envía') + '</dd>' +
          '<dt>Prendas</dt><dd class="num">' + C.numero(prendasCot(q)) + '</dd>' +
          '<dt>Cotizó</dt><dd>' + e(C.persona(q.vendedor).nombre) + '</dd>' +
          '<dt>Sede</dt><dd>' + e(C.sede(q.sede).nombre) + '</dd>' +
          (q.autorizo ? '<dt>Descuento autorizado por</dt><dd>' + e(C.persona(q.autorizo).nombre) + '</dd>' : '') +
          (venta ? '<dt>Venta</dt><dd><a class="enlace mono" href="#venta-' + e(venta.id) + '">' + e(venta.id) + '</a></dd>' : '') +
        '</dl></section>' +
        (C.veCosto() && k !== 'anulada' && k !== 'rechazada' ? '<div class="ganancia">' + C.ic(gana > 0 ? 'trending-up' : 'alert') + '<span>' + (gana > 0
          ? (k === 'pasada' ? 'Con estos precios ganó ' : 'Si se vende a estos precios, gana ') + '<b class="num">' + C.soles(gana) + '</b> sin contar el IGV.'
          : '<b>A estos precios no gana.</b> Revise el descuento.') + '</span></div>' : '') +
        (k === 'borrador' || k === 'enviada' || k === 'aceptada' ? '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Una cotización no separa mercadería.' +
          (C.tieneFuncion('separar') ? ' Si el cliente quiere asegurar las prendas, pásela a venta y sepárela con un adelanto.' : '') + '</span></p>' : '') +
      '</aside></div></div>';
    C.pantalla({ titulo: q.id, activo: 'cotizaciones', html: html });
  });

  /* ---------- Lo que se hace con una cotización ---------- */
  // Cambia un documento y deja el Deshacer: vuelve a como estaba, con su historial
  function conDeshacer(doc, ruta, cambio, texto, icono) {
    var antes = C.copia(doc);
    cambio();
    C.guardar();
    if (C.actual() === ruta) C.resolver(); else C.ir(ruta);
    setTimeout(function () {
      C.aviso(texto, { icono: icono, boton: 'Deshacer', fn: function () {
        Object.keys(doc).forEach(function (x) { delete doc[x]; });
        Object.assign(doc, antes); C.guardar();
        if (C.actual() === ruta) C.resolver();
      } });
    }, 40);
  }
  function anotar(doc, texto) { doc.historial.push({ fecha: C.ahora(), texto: texto, quien: yo() }); }
  function mensajeCot(q) {
    var cli = C.cliente(q.cliente), cond = textoCond(q), vence = q.vence && q.situacion !== 'borrador' ? q.vence : finDia(q.validez);
    return C.llenarPlantilla(D.cotizacion.mensaje, {
      cliente: cli.ruc ? cli.nombre : nombreCorto(cli.nombre), vendedor: C.persona(yo()).corto, negocio: C.negocio().nombre, numero: q.id,
      prendas: q.lineas.map(function (l) { return '- ' + suma(l.cant) + ' ' + C.producto(l.p).nombre + ', a ' + C.soles(l.precio) + ' cada una'; }).join('\n'),
      total: C.soles(totalCot(q)), pago: minus(cond.pago), entrega: minus(cond.entrega), vence: C.fecha(vence)
    });
  }
  function marcarEnviada(q, texto) {
    if (q.situacion === 'borrador') { q.situacion = 'enviada'; q.vence = finDia(q.validez); q.enviada = C.ahora(); }
    anotar(q, texto);
  }
  function enviarCot(q) {
    var primera = q.situacion === 'borrador', cli = C.cliente(q.cliente);
    C.panel({
      titulo: 'Enviar ' + q.id,
      html: '<div class="vuelto"><span class="medio">Total cotizado</span><b>' + C.soles(totalCot(q)) + '</b></div>' +
        '<div class="campo"><label for="ce-cel">Celular de ' + e(cli.nombre) + '</label><input class="control" id="ce-cel" inputmode="tel" autocomplete="off" value="' + e(q.celular || '') + '" placeholder="987 654 321"' + (q.celular ? '' : ' data-foco') + '>' +
          '<div class="campo__msg" id="ce-cel-msg" aria-live="polite"></div></div>' +
        '<div class="campo"><label for="ce-texto">Mensaje</label><textarea class="control" id="ce-texto" rows="10"' + (q.celular ? ' data-foco' : '') + '>' + e(mensajeCot(q)) + '</textarea>' +
          '<span class="campo__nota">Puede cambiarlo antes de enviar.</span></div>' +
        '<p class="medio chico">Se abre WhatsApp con el mensaje listo. Usted lo envía.' + (primera ? ' La cotización queda como enviada y vale hasta el ' + C.fecha(finDia(q.validez)) + '.' : '') + '</p>',
      pie: '<button class="btn btn-principal" id="ce-ok">' + C.ic('whatsapp') + 'Abrir WhatsApp</button>',
      alMontar: function (el) {
        el.querySelector('#ce-ok').addEventListener('click', function () {
          var cel = el.querySelector('#ce-cel').value.trim();
          if (errorEn(el, 'ce-cel', cel.replace(/\D/g, '').length < 9 ? 'Escriba el celular con sus 9 números.' : '')) return;
          C.cerrarTodo();
          conDeshacer(q, 'cotizacion-' + q.id, function () { q.celular = cel; marcarEnviada(q, (primera ? 'Enviada' : 'Enviada de nuevo') + ' por WhatsApp al ' + cel); },
            primera ? 'Listo. ' + q.id + ' quedó enviada y vale hasta el ' + C.fecha(finDia(q.validez)) + '.' : 'Listo. Anotamos que la envió de nuevo.', 'whatsapp');
        });
      }
    });
  }
  // La cotización pasa a la caja: cliente, prendas y precios quedan cargados en la venta a medio armar
  function pasarAVenta(q) {
    var E = C.E, sede = sedeYo(), cli = C.cliente(q.cliente), f = faltantes(q, sede);
    function construir(soloHay) {
      var lineas = [];
      q.lineas.forEach(function (l) {
        var p = C.producto(l.p), partes = [];
        C.variantes(p).forEach(function (v) {
          var n = +l.cant[v.clave] || 0;
          if (soloHay) n = Math.min(n, Math.max(0, libre(p, v.clave, sede)));
          if (n > 0) partes.push({ v: v.clave, cant: n });
        });
        // El precio cotizado se respeta: la caja no lo cambia por una promoción ni por el precio por mayor de hoy.
        // Quien cobra puede volver al precio de la caja en cada prenda si hoy le conviene más al cliente
        // «cotizada» le dice a la caja que la prenda viene de aquí: con qué descuento se cotizó, si su precio se cambió a
        // mano y quién pasó su tope al cotizar, si alguien lo pasó. Al cobrar, la caja no le anota a quien vende lo que
        // puso la cotización (pdv.js, guardarVenta)
        partes.forEach(function (x) { lineas.push({ p: p.id, v: x.v, cant: x.cant, precio: l.precio, costo: p.costo, manual: true, cotizada: { desc: q.descPct || 0, aMano: !!l.manual, paso: q.pasoTope ? C.copia(q.pasoTope) : null } }); });
      });
      // El descuento de la cotización se reparte entre las líneas; la última se lleva el redondeo
      if (q.descPct) {
        var total = r2(lineas.reduce(function (a, l) { return a + l.cant * l.precio; }, 0) * q.descPct), va = 0;
        lineas.forEach(function (l, i) {
          l.desc = i === lineas.length - 1 ? r2(total - va) : r2(l.cant * l.precio * q.descPct);
          va = r2(va + l.desc);
          if (q.autorizo) l.autorizo = q.autorizo;
        });
      }
      return lineas;
    }
    function pasar(lineas, parte) {
      var viejo = E.borradores.venta ? C.copia(E.borradores.venta) : null, antes = C.copia(q), n = lineas.reduce(function (a, l) { return a + l.cant; }, 0);
      E.borradores.venta = null;
      var b = C.borradorVenta();
      b.cliente = q.cliente; b.lineas = lineas; b.nota = 'Cotización ' + q.id; b.cotizacion = q.id;
      if (cli.ruc && C.comprobantesPermitidos && C.comprobantesPermitidos().some(function (x) { return x.id === 'factura'; })) b.comp = 'factura';
      q.antes = claveCot(q) === 'vencida' ? 'enviada' : q.situacion; q.situacion = 'pasada'; q.pasada = C.ahora();
      anotar(q, 'Pasó a la caja de ' + C.sede(sede).nombre + (parte ? ', solo con las ' + C.prendas(n) + ' que había' : ''));
      C.guardar(); C.ir('venta-nueva');
      setTimeout(function () {
        C.aviso('Cargamos ' + q.id + ' en la caja con los precios cotizados: ' + C.prendas(n) + ' para ' + cli.nombre + '. Falta cobrar.', { icono: 'store', ms: 9000, boton: 'Deshacer', fn: function () {
          Object.keys(q).forEach(function (x) { delete q[x]; });
          Object.assign(q, antes); E.borradores.venta = viejo; C.guardar(); C.ir('cotizacion-' + q.id);
        } });
      }, 80);
    }
    function conCaja(lineas, parte) {
      var b = E.borradores.venta, hay = b && b.cotizacion !== q.id ? b.lineas.reduce(function (a, l) { return a + l.cant; }, 0) : 0;
      if (!hay) { pasar(lineas, parte); return; }
      var dlg = C.dialogo('<div class="dialogo__cuerpo"><h2 tabindex="-1">La caja tiene una venta a medio armar</h2><p class="medio">Tiene ' + C.prendas(hay) + '. Si pasa la cotización, esa venta se reemplaza. Puede deshacerlo enseguida.</p>' +
        '<div class="botones"><button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="cp-ok" style="flex:1">' + C.ic('store') + 'Reemplazarla y pasar</button></div></div>', 'dialogo-chico');
      dlg.querySelector('#cp-ok').addEventListener('click', function () { C.cerrarTodo(); pasar(lineas, parte); });
      dlg.querySelector('h2').focus();
    }
    if (!f.length) { conCaja(construir(false), false); return; }
    var hayL = construir(true), nHay = hayL.reduce(function (a, l) { return a + l.cant; }, 0);
    var dlg = C.dialogo('<div class="dialogo__cuerpo"><h2 tabindex="-1">Hoy no alcanza el stock en ' + e(C.sede(sede).nombre) + '</h2>' +
      '<p class="medio">La cotización no separó las prendas. Esto es lo que falta:</p>' +
      '<ul class="lista-stock">' + f.map(function (x) {
        return '<li><span>' + e(x.p.nombre) + (x.clave ? ', ' + e(C.etiquetaVariante(x.p, x.clave)) : '') + '</span><span class="num nw">pide ' + x.pide + ', hay ' + x.hay + '</span></li>';
      }).join('') + '</ul>' +
      '<p class="suave chico">' + (nHay ? 'Puede pasar lo que hay y pedir el resto a otra sede o a su proveedor.' : 'No hay ninguna de estas prendas en esta sede. Pídalas a otra sede o a su proveedor.') + '</p>' +
      '<div class="botones"><button class="btn btn-2" data-accion="cerrar-capa">' + (nHay ? 'Cancelar' : 'Entendido') + '</button>' +
        (nHay ? '<button class="btn btn-principal" id="cp-hay" style="flex:1">' + C.ic('store') + 'Pasar lo que hay, ' + C.prendas(nHay) + '</button>' : '') + '</div></div>', 'dialogo-chico');
    var bh = dlg.querySelector('#cp-hay');
    if (bh) bh.addEventListener('click', function () { C.cerrarTodo(); conCaja(hayL, true); });
    dlg.querySelector('h2').focus();
  }

  Object.assign(C.acciones, {
    'cot-menu': function (el) {
      var q = cot(el.dataset.id), k = claveCot(q), items = [], abierta = k === 'borrador' || k === 'enviada' || k === 'aceptada' || k === 'vencida';
      if (k === 'enviada' || k === 'aceptada') items.push({ t: 'Enviar de nuevo por WhatsApp', icono: 'whatsapp', accion: 'cot-enviar', fn: function () { enviarCot(q); } });
      if (k === 'borrador') items.push({ t: 'Ya se la entregué en mano', icono: 'send', accion: 'cot-marcar-enviada', fn: function () { C.acciones['cot-marcar-enviada'](el); } });
      items.push({ t: 'Imprimir', icono: 'printer', fn: function () { C.acciones['cot-imprimir'](el); } });
      if (k !== 'vencida' && k !== 'rechazada' && k !== 'anulada') items.push({ t: 'Duplicar', icono: 'copy', accion: 'cot-duplicar', fn: function () { C.acciones['cot-duplicar'](el); } });
      if (k === 'vencida') items.push({ t: 'Pasar a venta con estos precios', icono: 'store', accion: 'cot-pasar', fn: function () { pasarAVenta(q); } });
      if (k === 'pasada' && !ventaDe(q)) items.push('-', { t: 'No se vendió: volver a como estaba', icono: 'undo', accion: 'cot-volver', fn: function () { C.acciones['cot-volver'](el); } });
      if (k === 'enviada' || k === 'aceptada' || k === 'vencida') items.push('-', { t: 'El cliente no la aceptó', icono: 'ban', accion: 'cot-rechazar', fn: function () { C.acciones['cot-rechazar'](el); } });
      if (abierta) items.push(k === 'borrador' ? '-' : null, { t: 'Anular la cotización', icono: 'x', accion: 'cot-anular', fn: function () { C.acciones['cot-anular'](el); } });
      C.menu(el, items.filter(Boolean), 'der');
    },
    'cot-imprimir': function (el) {
      var q = cot(el.dataset.id);
      if (q.situacion === 'borrador' && C.puedeAccion('cot-marcar-enviada')) C.aviso('Se mandó ' + q.id + ' a la impresora. ¿Ya se la dio al cliente?', { icono: 'printer', boton: 'Marcarla enviada', fn: function () { C.acciones['cot-marcar-enviada'](el); }, ms: 9000 });
      else C.aviso('Se mandó ' + q.id + ' a la impresora.', { icono: 'printer' });
    },
    'cot-editar': function (el) {
      var q = cot(el.dataset.id), extra = cargarQ(q, false);
      C.ir('cotizacion-nueva');
      if (extra) setTimeout(function () { C.aviso(extra.trim(), { icono: 'sheet' }); }, 40);
    },
    'cot-duplicar': function (el) {
      var q = cot(el.dataset.id), extra = cargarQ(q, true);
      C.ir('cotizacion-nueva');
      setTimeout(function () { C.aviso('Copiamos ' + q.id + ' con los precios de hoy. Revise y envíe.' + extra, { icono: 'copy', ms: 8000 }); }, 40);
    },
    'cot-enviar': function (el) { enviarCot(cot(el.dataset.id)); },
    'cot-marcar-enviada': function (el) {
      var q = cot(el.dataset.id);
      conDeshacer(q, 'cotizacion-' + q.id, function () { marcarEnviada(q, 'Entregada en mano al cliente'); }, q.id + ' quedó enviada y vale hasta el ' + C.fecha(finDia(q.validez)) + '.', 'send');
    },
    'cot-aceptar': function (el) {
      var q = cot(el.dataset.id);
      conDeshacer(q, 'cotizacion-' + q.id, function () { q.situacion = 'aceptada'; anotar(q, 'El cliente la aceptó'); }, 'Anotamos que el cliente aceptó ' + q.id + '. Pásela a venta cuando venga a pagar.', 'circle-check');
    },
    'cot-rechazar': function (el) {
      var q = cot(el.dataset.id);
      pedirMotivo({ titulo: 'El cliente no aceptó ' + q.id, rotulo: '¿Qué pasó?', motivos: D.cotizacion.motivosRechazo, boton: 'Marcar rechazada', icono: 'ban', alOk: function (m) {
        conDeshacer(q, 'cotizacion-' + q.id, function () { q.antes = q.situacion; q.situacion = 'rechazada'; q.motivo = m; anotar(q, 'El cliente no la aceptó: ' + minus(m)); }, q.id + ' quedó como rechazada.', 'ban');
      } });
    },
    'cot-anular': function (el) {
      var q = cot(el.dataset.id);
      pedirMotivo({ titulo: 'Anular ' + q.id, texto: 'Queda en la lista como anulada. No se borra.', motivos: D.cotizacion.motivosAnular, boton: 'Anular la cotización', icono: 'x', alOk: function (m) {
        conDeshacer(q, 'cotizacion-' + q.id, function () { q.antes = q.situacion; q.situacion = 'anulada'; q.motivo = m; anotar(q, 'Anulada: ' + minus(m)); }, 'Anuló ' + q.id + '.', 'x');
      } });
    },
    'cot-extender': function (el) {
      var q = cot(el.dataset.id), hasta = finDia(q.validez);
      conDeshacer(q, 'cotizacion-' + q.id, function () { q.vence = hasta; anotar(q, 'Le dio ' + C.cuenta(q.validez, 'día', 'días') + ' más: vale hasta el ' + C.fecha(hasta)); },
        q.id + ' vale otra vez, hasta el ' + C.fecha(hasta) + ', con los mismos precios.', 'calendar-clock');
    },
    'cot-pasar': function (el) { pasarAVenta(cot(el.dataset.id)); },
    'cot-volver': function (el) {
      var q = cot(el.dataset.id), b = C.E.borradores.venta, enCaja = b && b.cotizacion === q.id;
      var antes = C.copia(q), ruta = 'cotizacion-' + q.id;
      q.situacion = q.antes || 'enviada'; delete q.pasada; anotar(q, 'No se vendió: volvió a como estaba');
      // Si la venta sigue a medio armar en la caja, se vacía: la cotización ya no está ahí
      if (enCaja) C.E.borradores.venta = null;
      C.guardar(); C.resolver();
      C.aviso(q.id + ' volvió a como estaba.' + (enCaja ? ' Vaciamos la venta de la caja.' : ''), { icono: 'undo', boton: 'Deshacer', fn: function () {
        Object.keys(q).forEach(function (x) { delete q[x]; });
        Object.assign(q, antes);
        if (enCaja) C.E.borradores.venta = b;
        C.guardar();
        if (C.actual() === ruta) C.resolver();
      } });
    }
  });

  // La venta que nace de una cotización queda marcada con su número: así la cotización sabe con qué comprobante se vendió
  var ventaBase0 = C.nuevaVentaBase;
  if (ventaBase0) C.nuevaVentaBase = function (o) {
    var v = ventaBase0.apply(this, arguments), b = C.E.borradores.venta, q = b && b.cotizacion ? cot(b.cotizacion) : null;
    if (q && q.situacion === 'pasada' && o && o.cliente === b.cliente) {
      v.cotizacion = q.id;
      v.historial.push({ fecha: v.fecha, texto: 'Viene de la cotización ' + q.id, quien: o.vendedor });
      q.historial.push({ fecha: v.fecha, texto: 'Se cobró en la caja', quien: o.vendedor });
    }
    return v;
  };

  /* ============================================================
     ÓRDENES DE COMPRA
     ============================================================ */
  function orden(id) { return S().ordenes.find(function (o) { return o.id === id; }); }
  function prendasOrden(o) { return o.lineas.reduce(function (a, l) { return a + suma(l.cant); }, 0); }
  function totalOrden(o) { return r2(o.lineas.reduce(function (a, l) { return a + suma(l.cant) * (l.costo || 0); }, 0)); }
  function kv(p, k) { return p + '::' + k; }
  /* Lo que llegó sale de las compras que nacieron de la orden: «hecho» es lo que ya entró al stock y
     «camino», lo que está en una compra registrada que todavía no llega. Si la compra se anula, deja de contar. */
  function recibido(o) {
    var r = { hecho: {}, camino: {}, compras: [] };
    function mas(a, p, cant) { Object.keys(cant || {}).forEach(function (k) { a[kv(p, k)] = (a[kv(p, k)] || 0) + (+cant[k] || 0); }); }
    (o.recepciones || []).forEach(function (x) {
      if (!x.compra) { x.lineas.forEach(function (l) { mas(r.hecho, l.p, l.cant); }); return; }
      var c = C.compra(x.compra);
      if (!c || c.anulada) return;
      r.compras.push(c);
      c.lineas.forEach(function (l, i) { if (c.ingreso === 'hecho') mas(r.hecho, l.p, c.recibido ? c.recibido[i] : l.cant); else mas(r.camino, l.p, l.cant); });
    });
    return r;
  }
  function llegoLinea(l, r) { return Object.keys(l.cant).reduce(function (a, k) { return a + Math.min(+l.cant[k] || 0, r.hecho[kv(l.p, k)] || 0); }, 0); }
  function llegadas(o, r) { r = r || recibido(o); return o.lineas.reduce(function (a, l) { return a + llegoLinea(l, r); }, 0); }
  function faltan(o, r) { return o.cerrada ? 0 : prendasOrden(o) - llegadas(o, r); }
  // Lo que falta cargar en una compra: lo pedido menos lo que llegó y lo que ya está en una compra por llegar
  function pendiente(o, r) {
    r = r || recibido(o);
    return o.lineas.map(function (l) {
      var cant = {};
      Object.keys(l.cant).forEach(function (k) { var n = (+l.cant[k] || 0) - (r.hecho[kv(l.p, k)] || 0) - (r.camino[kv(l.p, k)] || 0); if (n > 0) cant[k] = n; });
      return { p: l.p, cant: cant, costo: l.costo };
    }).filter(function (l) { return suma(l.cant) > 0; });
  }
  function claveOrden(o) {
    if (o.situacion === 'anulada' || o.situacion === 'borrador') return o.situacion;
    var n = llegadas(o);
    if (o.cerrada || (n > 0 && n >= prendasOrden(o))) return 'recibida';
    return n > 0 ? 'parcial' : o.situacion;
  }
  function porLlegar(o) { var k = claveOrden(o); return k === 'enviada' || k === 'confirmada' || k === 'parcial'; }
  function atrasada(o) { return porLlegar(o) && C.diasHasta(o.llega) < 0; }
  function estadoOrden(o) {
    var k = claveOrden(o), d = D.estadosOrden[k], t = d.t, tarde = atrasada(o);
    if (k === 'parcial') t += ', ' + (faltan(o) === 1 ? 'falta 1 prenda' : 'faltan ' + C.numero(faltan(o)));
    if (k === 'enviada' || k === 'confirmada') t = (k === 'confirmada' ? 'Confirmada' : 'Enviada') + ', ' + C.cuando(o.llega, 'llega', 'debió llegar');
    return { clave: k, t: t, tono: tarde ? 'error' : d.tono, ic: tarde ? 'alert' : d.ic };
  }
  function textoPago(o) { return o.pago === 'credito' ? 'Al crédito, a ' + o.plazo + ' días' : 'Al contado'; }

  /* ---------- La lista ---------- */
  var vistaO = { filtro: 'todas', q: '' };
  var FILTROS_OC = ['todas', 'borrador', 'enviada', 'confirmada', 'parcial', 'recibida', 'anulada'];
  function textoOrden(o) { return [o.id, C.proveedor(o.prov).nombre, C.sede(o.sede).nombre].concat(o.lineas.map(function (l) { return C.producto(l.p).nombre; })).join(' '); }
  function filaLlega(o) {
    var pr = C.proveedor(o.prov), tarde = atrasada(o), n = faltan(o), cuando = C.cuando(o.llega, 'llega', 'debió llegar');
    return '<div class="fila-ajuste"><span class="tarea__ico' + (tarde ? ' tono-error' : '') + '">' + C.ic(tarde ? 'alert' : 'truck') + '</span>' +
      '<span class="fila-ajuste__texto"><b>' + e(pr.nombre) + '</b><span class="suave chico">' + e(cuando.charAt(0).toUpperCase() + cuando.slice(1)) + ' a ' + e(C.sede(o.sede).nombre) + ': ' + C.prendas(n) +
        (claveOrden(o) === 'parcial' ? ' que faltan' : '') + '. <span class="mono">' + e(o.id) + '</span></span></span>' +
      '<span class="fila-ajuste__fin"><button class="btn btn-2" data-accion="oc-recibir" data-id="' + e(o.id) + '">' + C.ic('package-check') + 'Recibir</button>' +
        '<a class="enlace" href="#oc-' + e(o.id) + '">Ver la orden</a></span></div>';
  }

  C.ruta('ordenes-compra', function () {
    var todas = S().ordenes, pend = todas.filter(porLlegar), veC = C.veCosto();
    var tarde = pend.filter(atrasada), semana = pend.filter(function (o) { var n = C.diasHasta(o.llega); return n >= 0 && n < D.ordenCompra.semana; });
    var llegan = tarde.concat(semana).sort(function (a, b) { return a.llega - b.llega; });
    var html = '<div class="pagina">' +
      C.encabezado({ titulo: 'Órdenes de compra', bajada: 'Su pedido por escrito al proveedor. No mueve stock ni dinero: eso pasa cuando llega la mercadería y registra la compra.',
        acciones: '<a class="btn btn-2" href="#reposicion">' + C.ic('trending-up') + 'Ver qué reponer</a><button class="btn btn-principal" data-accion="oc-crear">' + C.ic('plus') + 'Nueva orden</button>' }) +
      (todas.length ? '<section class="cifras" aria-label="Resumen">' +
        '<div class="cifra"><span class="rotulo">Llegan esta semana</span><b>' + C.numero(semana.length) + '</b></div>' +
        '<div class="cifra"><span class="rotulo">Atrasadas</span><b>' + C.numero(tarde.length) + '</b></div>' +
        '<div class="cifra"><span class="rotulo">Prendas por recibir</span><b>' + C.numero(pend.reduce(function (a, o) { return a + faltan(o); }, 0)) + '</b></div>' +
        (veC ? '<div class="cifra"><span class="rotulo">Pedido que falta recibir</span><b>' + C.soles(pend.reduce(function (a, o) { return a + pendiente(o, { hecho: recibido(o).hecho, camino: {} }).reduce(function (x, l) { return x + suma(l.cant) * (l.costo || 0); }, 0); }, 0)) + '</b></div>' : '') +
      '</section>' +
      '<section class="bloque" aria-labelledby="t-llegan"><div class="bloque__enc"><h2 id="t-llegan">Lo que debe llegar esta semana</h2><span class="suave chico">Los próximos ' + D.ordenCompra.semana + ' días' + PROPUESTA + '</span></div>' +
        (llegan.length ? '<div class="tabla-caja lista-simple">' + llegan.map(filaLlega).join('') + '</div>'
          : '<p class="aviso ok">' + C.ic('circle-check', 'ic-16') + '<span>Esta semana no espera mercadería de ninguna orden.</span></p>') + '</section>' +
      '<div class="chips chips-desliza" id="oc-chips" role="group" aria-label="Qué órdenes ver"></div>' +
      '<div class="filtros filtros-uno"><div class="campo"><label for="oc-q">Buscar órdenes</label><div class="control-ico">' + C.ic('search') +
        '<input class="control" id="oc-q" data-entrada="oc-q" value="' + e(vistaO.q) + '" placeholder="Proveedor, número o prenda"></div></div></div>' : '') +
      '<div id="oc-res" class="bloque"></div></div>';
    C.pantalla({ titulo: 'Órdenes de compra', activo: 'ordenes-compra', html: html });
    pintarOrdenes();
  });
  function pintarOrdenes() {
    var lista = S().ordenes.slice().sort(function (a, b) { return b.fecha - a.fecha; }), veC = C.veCosto();
    var res = document.getElementById('oc-res'), chips = document.getElementById('oc-chips');
    if (!res) return;
    if (!lista.length) {
      res.innerHTML = '<div class="tabla-caja">' + C.vacio({ icono: 'package-check', titulo: 'Todavía no hay órdenes de compra',
        texto: 'Arme el pedido, envíeselo a su proveedor y sepa qué día llega. Cuando llegue, la compra se registra con las prendas y los costos ya cargados.',
        boton: '<button class="btn btn-principal" data-accion="oc-crear">' + C.ic('plus') + 'Nueva orden</button>' }) + '</div>';
      return;
    }
    chips.innerHTML = FILTROS_OC.filter(function (f) { return f === 'todas' || f === vistaO.filtro || lista.some(function (o) { return claveOrden(o) === f; }); }).map(function (f) {
      return chip('oc-filtro', f, f === 'todas' ? 'Todas' : D.estadosOrden[f].varios, vistaO.filtro === f, f === 'todas' ? null : lista.filter(function (o) { return claveOrden(o) === f; }).length);
    }).join('');
    var ver = lista.filter(function (o) { return (vistaO.filtro === 'todas' || claveOrden(o) === vistaO.filtro) && (!vistaO.q || C.coincide(textoOrden(o), vistaO.q)); });
    if (!ver.length) {
      res.innerHTML = '<div class="tabla-caja">' + (vistaO.q ? C.vacio({ icono: 'search', titulo: 'No hay órdenes con «' + vistaO.q + '»', texto: 'Pruebe con el nombre del proveedor o el número.' })
        : C.vacio({ icono: 'package-check', titulo: 'No hay órdenes ' + D.estadosOrden[vistaO.filtro].varios.toLowerCase(), texto: 'Vea todas o arme una nueva.',
          boton: '<button class="btn btn-2" data-accion="oc-filtro" data-valor="todas">Ver todas</button>' })) + '</div>';
      return;
    }
    res.innerHTML = '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Número</th><th>Proveedor</th><th class="der">Prendas</th>' + (veC ? '<th class="der">Total</th>' : '') + '<th>Para cuándo</th><th>Estado</th></tr></thead><tbody>' +
      ver.map(function (o) {
        var n = prendasOrden(o), lleg = llegadas(o);
        return '<tr class="clic" data-accion="abrir-orden" data-id="' + e(o.id) + '">' +
          '<td><div class="doble"><a class="fila-enlace mono" href="#oc-' + e(o.id) + '">' + e(o.id) + '</a><span>' + C.diaCorto(o.fecha) + '</span></div></td>' +
          '<td><div class="doble"><span style="color:var(--tinta);font-size:var(--t-small)">' + e(C.proveedor(o.prov).nombre) + '</span><span>Llega a ' + e(C.sede(o.sede).nombre) + '</span></div></td>' +
          '<td class="der"><div class="doble"><span class="num" style="color:var(--tinta);font-size:var(--t-small)">' + C.numero(n) + '</span>' + (lleg ? '<span>llegaron ' + C.numero(lleg) + '</span>' : '') + '</div></td>' +
          (veC ? '<td class="der num peso">' + C.soles(totalOrden(o)) + '</td>' : '') +
          '<td>' + C.fecha(o.llega) + '</td>' +
          '<td class="celda-estado">' + C.estadoHTML(estadoOrden(o)) + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="filas">' + ver.map(function (o) {
        return '<a class="fila-movil" href="#oc-' + e(o.id) + '"><b class="fila-movil__titulo">' + e(C.proveedor(o.prov).nombre) + '</b><b class="fila-movil__monto num">' + (veC ? C.soles(totalOrden(o)) : C.prendas(prendasOrden(o))) + '</b>' +
          '<span class="fila-movil__estado">' + C.estadoHTML(estadoOrden(o)) + '</span><span class="fila-movil__meta suave chico"><span class="mono">' + e(o.id) + '</span>, ' + C.prendas(prendasOrden(o)) + ', a ' + e(C.sede(o.sede).nombre) + '</span></a>';
      }).join('') + '</div></div>';
  }

  /* ---------- Armar o cambiar una orden ----------
     El borrador vive en C.E.borradores.oc. Otra pantalla (Reposición) puede dejarlo armado con solo
     { prov, sede, lineas: [{ p, cant: { clave: n }, costo }] }: lo que falte toma su valor de fábrica. */
  function ordenVacia() {
    return { id: null, prov: '', sede: sedeYo(), llega: D.ordenCompra.llega, pago: 'credito', plazo: D.plazos[D.plazos.length > 2 ? 2 : 0], nota: '', lineas: [], origen: '' };
  }
  function bo() {
    var E = C.E, b = E.borradores.oc, f = ordenVacia();
    if (!b) b = E.borradores.oc = f;
    // Sin forma de pago, toma la que ese proveedor da siempre
    var sinPago = b.pago == null;
    Object.keys(f).forEach(function (k) { if (b[k] == null) b[k] = f[k]; });
    if (sinPago) pagoDe(b, b.prov);
    b.lineas.forEach(function (l) { if (!l.cant) l.cant = {}; if (l.costo == null) l.costo = C.producto(l.p).costo; });
    return b;
  }
  C.borradorOrden = bo;
  function pagoDe(b, prov) {
    var pr = prov ? C.proveedor(prov) : null;
    if (!pr || pr.plazo == null) return;
    b.pago = pr.plazo ? 'credito' : 'contado';
    if (pr.plazo) b.plazo = pr.plazo;
  }
  function problemaO(b) {
    if (!b.prov) return ['Elija el proveedor.', 'o-prov'];
    if (!b.lineas.length) return ['Agregue las prendas que le pide.', 'o-buscar'];
    if (!prendasOrden(b)) return ['Escriba cuántas prendas de cada talla y color.', null];
    var sin = b.lineas.findIndex(function (l) { return suma(l.cant) > 0 && !(l.costo > 0); });
    if (sin >= 0 && C.veCosto()) return ['Escriba el costo acordado.', 'o-costo-' + sin];
    return null;
  }

  C.ruta('oc-nueva', function () {
    var b = bo(), titulo = b.id ? 'Cambiar ' + b.id : 'Nueva orden de compra';
    var html = '<div class="pagina">' +
      C.encabezado({ volver: b.id ? ['oc-' + b.id, b.id] : ['ordenes-compra', 'Órdenes de compra'], titulo: titulo,
        bajada: '<span class="guardado" id="guardado">' + C.ic('cloud-check', 'ic-16') + 'Borrador guardado en este equipo</span>' }) +
      '<div class="dos-col"><div class="bloque">' +
        '<section class="tarjeta bloque" aria-labelledby="t-oprov"><h2 id="t-oprov">¿A quién le pide?</h2><div id="o-proveedor" class="bloque"></div></section>' +
        '<section class="tarjeta bloque" aria-labelledby="t-oprod"><div class="bloque__enc"><h2 id="t-oprod">Qué le pide</h2><span class="suave chico solo-compu">Pase de una casilla a otra con las flechas o Enter</span></div>' +
          buscadorHTML('o') + '<div id="o-sugeridos"></div><div id="o-lineas" class="bloque" style="gap:24px"></div></section>' +
        '<section class="tarjeta bloque" aria-labelledby="t-oent"><h2 id="t-oent">Entrega y pago</h2><div id="o-entrega" class="bloque"></div></section>' +
        '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>La orden no mueve stock ni dinero. El stock entra y la deuda nace cuando llega la mercadería y registra la compra.</span></p>' +
      '</div><aside class="pegado" id="o-resumen" aria-label="Resumen de la orden"></aside></div></div>' +
      '<div class="pie-doc solo-cel" id="o-pie"></div>';
    C.pantalla({ titulo: titulo, activo: 'ordenes-compra', html: html });
    pintarOProveedor(); pintarOSugeridos(); pintarOLineas(); pintarOEntrega(); pintarOResumen();
    montarBuscador('o', agregarO, function (p) {
      return '<span class="fin"><span class="suave">Tiene</span><b class="num peso">' + C.numero(C.stockTotal(p, bo().sede)) + '</b></span>';
    });
  });
  function pintarOProveedor() {
    var b = bo(), cont = document.getElementById('o-proveedor');
    if (!cont) return;
    var pr = b.prov ? C.proveedor(b.prov) : null;
    cont.innerHTML = '<div class="campo"><label for="o-prov">Proveedor</label><select class="control" id="o-prov" data-cambio="o-prov">' +
        '<option value="">Elija el proveedor</option>' + C.proveedores().filter(function (p) { return !p.extranjero && !p.taller; }).map(function (p) { return opt(p.id, p.nombre, b.prov); }).join('') + '</select>' +
      (pr ? '<p class="campo__nota">' + (pr.contacto ? 'Atiende ' + e(pr.contacto) + (pr.celular ? ', al ' + e(pr.celular) : '') + '. ' : '') + (pr.plazo ? 'Le da ' + pr.plazo + ' días para pagar.' : pr.plazo === 0 ? 'Le cobra al contado.' : '') + '</p>' : '') + '</div>' +
      (b.origen === 'reposicion' ? '<p class="estado ok">' + C.ic('trending-up') + '<span>Armada desde Reposición, con lo que se le está acabando.</span></p>' : '') +
      (b.origen === 'pedidos' ? '<p class="estado ok">' + C.ic('inbox') + '<span>Armada con ' + (b.pedidos && b.pedidos.length === 1 ? 'el pedido ' : 'los pedidos ') + e(listaY(b.pedidos || [])) + ' de su equipo.</span></p>' : '');
  }
  function pintarOSugeridos() {
    var b = bo(), cont = document.getElementById('o-sugeridos');
    if (!cont) return;
    var pr = b.prov ? C.proveedor(b.prov) : null;
    var faltanP = pr && pr.vende ? pr.vende.filter(function (id) { return !b.lineas.some(function (l) { return l.p === id; }); }).map(C.producto).filter(function (p) { return p && p.activo; }) : [];
    cont.innerHTML = faltanP.length ? '<div class="campo"><span class="rotulo">Le suele comprar</span><div class="chips chips-desliza">' + faltanP.map(function (p) {
      return '<button class="chip" data-accion="o-agregar" data-id="' + e(p.id) + '">' + C.ic('plus', 'ic-16') + e(p.nombre.split(',')[0]) + '</button>';
    }).join('') + '</div></div>' : '';
  }
  function agregarO(p) {
    var b = bo(), i = b.lineas.findIndex(function (l) { return l.p === p.id; });
    if (i < 0) { b.lineas.push({ p: p.id, cant: {}, costo: p.costo }); i = b.lineas.length - 1; }
    guardado(); pintarOSugeridos(); pintarOLineas(); pintarOResumen();
    var art = document.querySelector('#o-lineas [data-l="' + i + '"]'), c = art && art.querySelector('.celda-input');
    if (c) c.focus();
  }
  function pintarOLineas() {
    var b = bo(), cont = document.getElementById('o-lineas');
    if (!cont) return;
    cont.innerHTML = b.lineas.length ? b.lineas.map(lineaOHTML).join('')
      : '<div class="vacio-lineas">' + C.ic('package', 'ic-28') + '<b class="peso" style="color:var(--tinta)">Todavía no hay prendas</b><span>Busque la prenda y escriba cuántas pide de cada talla y color.</span></div>';
  }
  function lineaOHTML(l, i) {
    var p = C.producto(l.p), ve = C.veCosto();
    return '<article class="compra-linea" data-l="' + i + '">' +
      '<div class="compra-linea__enc"' + (ve ? '' : ' style="grid-template-columns:minmax(0,1fr) 44px"') + '>' +
        '<div class="prod">' + C.mini(p) + '<span class="prod__texto"><b>' + e(p.nombre) + '</b><span>' + e(C.textoEjes(p)) + ', <span class="mono">' + e(p.codigo) + '</span></span></span></div>' +
        (ve ? '<div class="compra-linea__costo"><div class="campo"><label for="o-costo-' + i + '">Costo acordado</label><input class="control control-monto" id="o-costo-' + i + '" inputmode="decimal" value="' + (l.costo > 0 ? e(C.soles(l.costo)) : '') + '" placeholder="' + e(C.soles(0)) + '" data-cambio="o-costo" data-l="' + i + '"></div></div>' : '') +
        '<button class="btn-ico" data-accion="o-quitar" data-l="' + i + '" aria-label="Quitar ' + e(p.nombre) + '">' + C.ic('x') + '</button>' +
      '</div>' +
      C.matriz({ p: p, valor: function (k) { return l.cant[k]; }, entrada: 'o-cant', attrs: 'data-l="' + i + '"' }) +
      '<div class="compra-linea__pie" id="o-pie-' + i + '">' + pieO(l) + '</div></article>';
  }
  function pieO(l) {
    var p = C.producto(l.p), n = suma(l.cant), ve = C.veCosto(), b = bo(), hay = C.stockTotal(p, b.sede);
    var cambio = ve && l.costo > 0 && Math.abs(l.costo - (p.costo || 0)) > 0.005;
    return '<span class="suave chico">Hoy tiene ' + C.numero(hay) + ' en ' + e(C.sede(b.sede).nombre) + '</span>' +
      '<span class="compra-linea__datos"><span><span class="suave">Prendas</span> <b class="num">' + C.numero(n) + '</b></span>' +
        (ve ? '<span><span class="suave">Importe</span> <b class="num">' + C.soles(n * (l.costo || 0)) + '</b></span>' : '') + '</span>' +
      (cambio ? '<p class="campo__nota compra-linea__gana">Hoy le cuesta ' + C.soles(p.costo) + '. El costo de la prenda cambia recién cuando registra la compra.</p>' : '');
  }
  function pintarOEntrega() {
    var b = bo(), cont = document.getElementById('o-entrega'), cfg = D.ordenCompra;
    if (!cont) return;
    cont.innerHTML = '<div class="fila-campos">' +
        '<div class="campo"><label for="o-sede">¿A qué sede llega?</label><select class="control" id="o-sede" data-cambio="o-campo" data-campo="sede">' + D.sedes.map(function (s) { return opt(s.id, s.nombre, b.sede); }).join('') + '</select></div>' +
        '<div class="campo"><label for="o-llega">¿Para cuándo la necesita?</label><input class="control" type="date" id="o-llega" data-cambio="o-fecha" value="' + aISO(C.dia(b.llega)) + '" min="' + aISO(C.HOY) + '"></div>' +
      '</div>' +
      '<div class="campo"><span class="campo__rotulo">O elija un plazo' + PROPUESTA + '</span><div class="chips chips-parejos">' + cfg.llegaOpciones.map(function (n) {
        return '<button class="chip" aria-pressed="' + (b.llega === n) + '" data-accion="o-llega" data-valor="' + n + '">' + n + ' días</button>';
      }).join('') + '</div><span class="campo__nota">Si ese día no llegó, se lo avisamos en su inicio.</span></div>' +
      '<div class="campo"><span class="campo__rotulo" id="r-opago">¿Cómo la va a pagar?</span><div class="segmento" role="radiogroup" aria-labelledby="r-opago">' +
        '<button role="radio" aria-checked="' + (b.pago === 'credito') + '" data-accion="o-pago" data-valor="credito">Al crédito</button>' +
        '<button role="radio" aria-checked="' + (b.pago === 'contado') + '" data-accion="o-pago" data-valor="contado">Al contado</button></div></div>' +
      (b.pago === 'credito' ? '<div class="campo"><span class="campo__rotulo">¿En cuántos días le paga?</span><div class="chips chips-parejos">' + D.plazos.map(function (n) {
        return '<button class="chip" aria-pressed="' + (b.plazo === n) + '" data-accion="o-plazo" data-valor="' + n + '">' + n + ' días</button>';
      }).join('') + '</div><span class="campo__nota">El plazo corre desde el comprobante de la compra, no desde la orden.</span></div>' : '') +
      '<div class="campo"><label for="o-nota">Nota para el proveedor (si hace falta)</label><textarea class="control" id="o-nota" rows="2" data-entrada="o-campo" data-campo="nota">' + e(b.nota || '') + '</textarea></div>';
  }
  function pintarOResumen() {
    var b = bo(), cont = document.getElementById('o-resumen');
    if (!cont) return;
    var prob = problemaO(b), pr = b.prov ? C.proveedor(b.prov) : null, ve = C.veCosto(), total = totalOrden(b);
    var enviar = '<button class="btn btn-principal btn-ancho" data-accion="o-enviar"' + (prob ? ' aria-disabled="true"' : '') + '>' + C.ic('send') + 'Guardar y enviar</button>';
    var guardar = '<button class="btn btn-2 btn-ancho" data-accion="o-guardar"' + (prob ? ' aria-disabled="true"' : '') + '>' + C.ic('check') + 'Guardar borrador</button>';
    var porque = prob ? '<p class="estado neutro">' + C.ic('info') + '<span>' + e(prob[0]) + '</span></p>' : '';
    cont.innerHTML = '<section class="tarjeta bloque"><h2>Resumen</h2>' +
      '<dl class="resumen-filas">' +
        '<dt>Proveedor</dt><dd>' + (pr ? e(pr.nombre) : C.falta) + '</dd>' +
        '<dt>Llega a</dt><dd>' + e(C.sede(b.sede).nombre) + '</dd>' +
        '<dt>Para el</dt><dd>' + C.fecha(C.dia(b.llega)) + '</dd>' +
        '<dt>Pago</dt><dd>' + e(textoPago(b)) + '</dd>' +
        (ve ? '<dt>Prendas</dt><dd class="num">' + C.numero(prendasOrden(b)) + '</dd><dt class="grande">Total</dt><dd class="grande num">' + C.soles(total) + '</dd>'
          : '<dt class="grande">Prendas</dt><dd class="grande num">' + C.numero(prendasOrden(b)) + '</dd>') +
      '</dl>' +
      (ve ? '' : '<p class="chico medio" style="margin:0">Los costos los ve quien tiene ese permiso. La orden sale con el último costo de cada prenda.</p>') +
      '<div class="bloque solo-compu" style="gap:8px">' + enviar + guardar + porque + '</div>' +
      (b.lineas.length || b.prov ? '<button class="enlace chico" data-accion="o-vaciar" style="align-self:flex-start">' + C.ic('x', 'ic-16') + (b.id ? 'Dejar de cambiarla' : 'Vaciar y empezar de nuevo') + '</button>' : '') +
    '</section>';
    var pie = document.getElementById('o-pie');
    if (pie) pie.innerHTML = '<div class="fin">' + guardar.replace(' btn-ancho', '').replace('Guardar borrador', 'Guardar') + enviar.replace(' btn-ancho', '').replace('Guardar y enviar', 'Enviar, ' + (ve ? C.soles(total) : C.prendas(prendasOrden(b)))) + '</div>' +
      (prob ? '<div class="guardado">' + C.ic('info', 'ic-16') + e(prob[0]) + '</div>' : '');
  }
  function datosOrden(b) {
    var d = { prov: b.prov, sede: b.sede, llega: C.dia(b.llega), pago: b.pago, plazo: b.pago === 'credito' ? b.plazo : 0, nota: (b.nota || '').trim(), origen: b.origen || '',
      lineas: b.lineas.filter(function (l) { return suma(l.cant) > 0; }).map(function (l) {
        var cant = {}; Object.keys(l.cant).forEach(function (k) { if (+l.cant[k] > 0) cant[k] = +l.cant[k]; });
        return { p: l.p, cant: cant, costo: l.costo > 0 ? l.costo : C.producto(l.p).costo };
      }) };
    // Los pedidos de su equipo que se juntaron en la orden (Propuesta)
    if (b.pedidos && b.pedidos.length) d.pedidos = b.pedidos.slice();
    return d;
  }
  function nuevaOrden(datos) {
    var ahora = C.ahora(), o = Object.assign({ id: numero('oc'), creo: yo(), fecha: ahora, situacion: 'borrador', recepciones: [],
      historial: [{ fecha: ahora, texto: datos.origen === 'reposicion' ? 'Creada desde Reposición' : datos.pedidos ? 'Creada con ' + (datos.pedidos.length === 1 ? 'el pedido ' : 'los pedidos ') + listaY(datos.pedidos) + ' de su equipo' : 'Creada', quien: yo() }] }, datos);
    S().ordenes.unshift(o);
    ligarPedidos(o);
    return o;
  }
  function guardarO(alOk) {
    var b = bo(), prob = problemaO(b);
    if (prob) {
      var f = prob[1] && document.getElementById(prob[1]);
      if (!f) f = document.querySelector('#o-lineas .celda-input');
      if (f) { f.focus(); f.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      return;
    }
    var o = b.id ? orden(b.id) : null, datos = datosOrden(b);
    if (o) { Object.assign(o, datos); anotar(o, 'Cambió la orden'); } else o = nuevaOrden(datos);
    C.E.borradores.oc = null;
    C.guardar();
    alOk(o);
  }
  // Si hay una orden a medio armar y se abre otra, la primera se guarda sola como borrador
  function soltarOrden() {
    var b = C.E.borradores.oc;
    if (!b) return '';
    b = bo();
    C.E.borradores.oc = null;
    if (b.id || !b.prov || !prendasOrden(b)) return '';
    return ' La que tenía a medias quedó guardada como ' + nuevaOrden(datosOrden(b)).id + '.';
  }
  function cargarO(o, copia) {
    var extra = soltarOrden();
    C.E.borradores.oc = { id: copia ? null : o.id, prov: o.prov, sede: o.sede, llega: copia ? D.ordenCompra.llega : Math.max(0, C.diasHasta(o.llega)), pago: o.pago, plazo: o.plazo || ordenVacia().plazo, nota: o.nota || '', origen: copia ? '' : o.origen || '',
      lineas: o.lineas.map(function (l) { return { p: l.p, cant: C.copia(l.cant), costo: copia ? C.producto(l.p).costo : l.costo }; }) };
    C.guardar();
    return extra;
  }
  /* Para armar una orden desde otra pantalla (Reposición): { prov, sede, lineas: [{ p, cant: { clave: n }, costo }], origen }.
     Deja el borrador listo, abre el formulario y avisa. */
  C.armarOrden = function (o) {
    if (!C.puedeComprar()) { C.aviso(C.textoSinPermiso(D.permisoComprar), { icono: 'lock' }); return; }
    var extra = soltarOrden();
    C.E.borradores.oc = { prov: o.prov, sede: o.sede && o.sede !== 'todas' ? o.sede : null, origen: o.origen || '',
      lineas: (o.lineas || []).map(function (l) { return { p: l.p, cant: C.copia(l.cant || {}), costo: l.costo }; }) };
    var b = bo(), n = prendasOrden(b);
    pagoDe(b, b.prov);
    C.guardar(); C.ir('oc-nueva');
    setTimeout(function () { C.aviso('Armamos la orden para ' + C.proveedor(b.prov).nombre + ': ' + C.prendas(n) + '. Revise las cantidades antes de enviarla.' + extra, { icono: 'package-check', ms: 8000 }); }, 40);
  };

  /* ---------- La orden como documento ---------- */
  function papelOrden(o) {
    var pr = C.proveedor(o.prov), sede = C.sede(o.sede), ve = C.veCosto(), total = totalOrden(o);
    return '<div class="papel" aria-label="La orden como la recibe el proveedor">' + papelCab('ORDEN DE COMPRA', o.id) +
      '<div class="chico medio">Para <b class="peso" style="color:var(--tinta)">' + e(pr.nombre) + '</b>' + (pr.ruc ? ', RUC ' + e(pr.ruc) : '') + '<br>' +
        'Entregar en ' + e(sede.nombre) + (sede.direccion ? ', ' + e(sede.direccion) : '') + ', para el ' + C.fecha(o.llega) + '.</div>' +
      '<div class="papel__lineas">' + o.lineas.map(function (l) {
        var p = C.producto(l.p), n = suma(l.cant), t = tallasTxt(p, l.cant);
        return '<div class="papel__linea"><div>' + C.numero(n) + ' × ' + e(p.nombre) + '<span>' + (ve ? C.soles(l.costo) + ' cada una' : '') + (ve && t ? '<br>' : '') + e(t) + '</span></div>' +
          (ve ? '<span class="num" style="color:var(--tinta);font-size:var(--t-small)">' + C.soles(n * l.costo) + '</span>' : '<span class="num" style="color:var(--tinta);font-size:var(--t-small)">' + C.numero(n) + '</span>') + '</div>';
      }).join('') + '</div>' +
      '<div class="papel__tot"><span class="medio">Prendas</span><span class="num">' + C.numero(prendasOrden(o)) + '</span>' +
        (ve ? '<span class="grande">Total</span><span class="grande num">' + C.soles(total) + '</span>' : '') + '</div>' +
      '<div class="chico medio">Pago: ' + e(minus(textoPago(o))) + '.' + (o.nota ? '<br>' + e(o.nota) : '') + '</div>' +
    '</div></div>';
  }

  C.ruta(/^oc-(.+)$/, function (id) {
    var o = orden(id);
    if (!o) { C.rutas['no-existe'](); return; }
    var est = estadoOrden(o), k = est.clave, pr = C.proveedor(o.prov), r = recibido(o), ve = C.veCosto(), n = prendasOrden(o), lleg = llegadas(o, r), tarde = atrasada(o);
    var bt = function (cls, accion, ic, t) { return '<button class="btn ' + cls + '" data-accion="' + accion + '" data-id="' + e(o.id) + '">' + C.ic(ic) + t + '</button>'; };
    var mas = '<button class="btn-ico btn-mas" data-accion="oc-menu" data-id="' + e(o.id) + '" aria-haspopup="menu" aria-label="Más acciones">' + C.ic('ellipsis') + '</button>';
    var acciones = k === 'borrador' ? bt('btn-2', 'oc-editar', 'pencil', 'Cambiar') + mas + bt('btn-principal', 'oc-enviar', 'send', 'Enviar al proveedor')
      : k === 'enviada' ? bt('btn-2', 'oc-confirmar', 'handshake', 'El proveedor confirmó') + mas + bt('btn-principal', 'oc-recibir', 'package-check', 'Recibir mercadería')
      : k === 'confirmada' ? mas + bt('btn-principal', 'oc-recibir', 'package-check', 'Recibir mercadería')
      : k === 'parcial' ? mas + bt('btn-principal', 'oc-recibir', 'package-check', 'Recibir lo que falta')
      : bt('btn-2', 'oc-duplicar', 'copy', 'Pedir de nuevo') + mas;
    var aviso = k === 'anulada' ? '<p class="aviso">' + C.ic('ban', 'ic-16') + '<span>Se anuló: ' + e(minus(o.motivo || 'sin motivo')) + '. Queda aquí para consulta.</span></p>'
      : o.cerrada ? '<p class="aviso">' + C.ic('package', 'ic-16') + '<span>Se cerró con ' + C.numero(lleg) + ' de ' + C.prendas(n) + '. El resto no llegará.</span></p>'
      : tarde ? '<p class="aviso error">' + C.ic('alert', 'ic-16') + '<span>' + e((function (t) { return t.charAt(0).toUpperCase() + t.slice(1); })(C.cuando(o.llega, 'llega', 'debió llegar'))) + ' y ' + (lleg ? 'faltan ' + C.prendas(n - lleg) : 'todavía no la recibe') + '.' +
          (pr.contacto ? ' Llame a ' + e(pr.contacto) + (pr.celular ? ', al ' + e(pr.celular) : '') + '.' : '') + '</span></p>'
      : '';
    var pasos = [['borrador', 'Borrador'], ['enviada', 'Enviada'], ['confirmada', 'Confirmada'], ['recibida', k === 'parcial' ? 'Recibida en parte' : 'Recibida']];
    var html = '<div class="pagina">' +
      C.encabezado({ volver: ['ordenes-compra', 'Órdenes de compra'], tituloHTML: '<span class="mono" style="font-size:.9em">' + e(o.id) + '</span>', acciones: acciones,
        bajada: C.estadoHTML(est).replace('class="estado', 'style="font-size:16px;margin-right:8px" class="estado') + '<span class="medio">A ' + e(pr.nombre) + ', ' + C.prendas(n) + (ve ? ' por ' + C.soles(totalOrden(o)) : '') + '. La armó ' + e(C.persona(o.creo).nombre) + ' el ' + C.fecha(o.fecha) + '.</span>' }) +
      '<div class="dos-col"><div class="bloque">' +
        (k !== 'anulada' ? pasosHTML(pasos, k === 'parcial' ? 'recibida' : k, 'Por dónde va la orden') : '') +
        aviso + papelOrden(o) +
        (lleg || r.compras.length ? '<section class="bloque" aria-labelledby="t-llego"><h2 id="t-llego">Lo que llegó</h2>' +
          '<div class="tabla-caja"><div class="tabla-scroll"><table class="tabla tabla-doc"><thead><tr><th>Prenda</th><th class="der">Pidió</th><th class="der">Llegó</th><th class="der">Falta</th></tr></thead><tbody>' +
          o.lineas.map(function (l) {
            var p = C.producto(l.p), pide = suma(l.cant), ll = llegoLinea(l, r);
            return '<tr><td><a class="prod" href="#producto-' + e(p.id) + '" style="text-decoration:none">' + C.mini(p) + '<span class="prod__texto"><b>' + e(p.nombre) + '</b><span>' + e(tallasTxt(p, l.cant) || C.textoEjes(p)) + '</span>' +
              '<span class="solo-cel">Pidió ' + C.numero(pide) + ', llegaron ' + C.numero(ll) + '</span></span></a></td>' +
              '<td class="der num">' + C.numero(pide) + '</td><td class="der num">' + C.numero(ll) + '</td><td class="der num peso">' + (o.cerrada || pide - ll <= 0 ? '—' : '<span class="solo-cel chico medio">Faltan </span>' + C.numero(pide - ll)) + '</td></tr>';
          }).join('') + '</tbody><tfoot><tr><td>Total<span class="solo-cel chico medio">, pidió ' + C.numero(n) + ' y llegaron ' + C.numero(lleg) + '</span></td><td class="der num solo-compu">' + C.numero(n) + '</td><td class="der num solo-compu">' + C.numero(lleg) + '</td>' +
            '<td class="der num">' + (faltan(o, r) ? '<span class="solo-cel chico medio">Faltan </span>' + C.numero(faltan(o, r)) : '—') + '</td></tr></tfoot></table></div></div>' +
          '<div class="tabla-caja lista-simple">' + (o.recepciones || []).map(function (x) {
            var c = x.compra ? C.compra(x.compra) : null;
            if (x.compra && !c) return '';
            var cuantas = c ? C.prendasCompra(c) : x.lineas.reduce(function (a, l) { return a + suma(l.cant); }, 0);
            return '<div class="fila-ajuste"><span class="tarea__ico">' + C.ic('shopping-bag') + '</span><span class="fila-ajuste__texto"><b>' + (c ? e(c.comp) + ' <span class="mono">' + e(c.serie || '') + '</span>' : 'Factura <span class="mono">' + e(x.ref) + '</span>') + '</b>' +
              '<span class="suave chico">' + C.prendas(cuantas) + ', ' + C.fecha(x.fecha) + '. Registró ' + e(C.persona(x.quien).nombre) + '.</span></span>' +
              '<span class="fila-ajuste__fin">' + (c ? C.estadoHTML(C.estadoCompra(c)) + '<a class="enlace" href="#compra-' + e(c.id) + '">Ver la compra</a>' : C.estadoHTML({ t: 'Recibida', tono: 'ok', ic: 'circle-check' })) + '</span></div>';
          }).join('') + '</div></section>' : '') +
        historialHTML(o.historial) +
      '</div>' +
      '<aside class="pegado">' +
        '<section class="tarjeta bloque"><h2>' + e(pr.nombre) + '</h2><dl class="resumen-filas">' +
          (pr.contacto ? '<dt>Atiende</dt><dd>' + e(pr.contacto) + '</dd>' : '') +
          '<dt>Celular</dt><dd class="num">' + e(pr.celular || '—') + '</dd>' +
          '<dt>Llega a</dt><dd>' + e(C.sede(o.sede).nombre) + '</dd>' +
          '<dt>Para el</dt><dd>' + C.fecha(o.llega) + '</dd>' +
          '<dt>Pago</dt><dd>' + e(textoPago(o)) + '</dd>' +
          '<dt>La armó</dt><dd>' + e(C.persona(o.creo).nombre) + '</dd>' +
        '</dl><a class="enlace chico" href="#proveedor-' + e(pr.id) + '" style="align-self:flex-start">Ver al proveedor</a></section>' +
        pedidosDeOrden(o) +
        (k !== 'anulada' && k !== 'recibida' ? '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>La orden no mueve stock ni dinero. Cuando llegue, toque «Recibir mercadería»: la compra se abre con las prendas y los costos ya cargados.</span></p>' : '') +
      '</aside></div></div>';
    C.pantalla({ titulo: o.id, activo: 'ordenes-compra', html: html });
  });

  /* ---------- Lo que se hace con una orden ---------- */
  function mensajeOrden(o) {
    var pr = C.proveedor(o.prov), sede = C.sede(o.sede), ve = C.veCosto();
    return C.llenarPlantilla(D.ordenCompra.mensaje, {
      contacto: pr.contacto || pr.nombre, quien: C.persona(yo()).corto, negocio: C.negocio().nombre, numero: o.id,
      prendas: o.lineas.map(function (l) { var p = C.producto(l.p), t = tallasTxt(p, l.cant); return '- ' + suma(l.cant) + ' ' + p.nombre + (t ? ' (' + t + ')' : '') + (ve ? ', a ' + C.soles(l.costo) + ' cada una' : ''); }).join('\n'),
      sede: sede.nombre + (sede.direccion ? ' (' + sede.direccion + ')' : ''), llega: C.fecha(o.llega), pago: minus(textoPago(o))
    });
  }
  function enviarOrden(o) {
    var pr = C.proveedor(o.prov), primera = o.situacion === 'borrador', medio = 'whatsapp';
    C.panel({
      titulo: 'Enviar ' + o.id,
      html: '<div class="segmento segmento-ancho" role="radiogroup" aria-label="Por dónde la envía" id="oe-medio">' +
          '<button role="radio" aria-checked="true" data-m="whatsapp">WhatsApp</button><button role="radio" aria-checked="false" data-m="correo">Correo</button></div>' +
        '<div id="oe-donde" class="bloque"></div>' +
        '<div class="campo"><label for="oe-texto">Mensaje</label><textarea class="control" id="oe-texto" rows="10">' + e(mensajeOrden(o)) + '</textarea><span class="campo__nota">Puede cambiarlo antes de enviar.</span></div>' +
        '<p class="medio chico" id="oe-nota"></p>',
      pie: '<button class="btn btn-principal" id="oe-ok"></button>',
      alMontar: function (el) {
        function pintar() {
          el.querySelectorAll('#oe-medio button').forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.m === medio)); });
          el.querySelector('#oe-donde').innerHTML = medio === 'whatsapp'
            ? '<div class="campo"><label for="oe-cel">Celular de ' + e(pr.contacto || pr.nombre) + '</label><input class="control" id="oe-cel" inputmode="tel" autocomplete="off" value="' + e(pr.celular || '') + '" placeholder="987 654 321"><div class="campo__msg" id="oe-cel-msg" aria-live="polite"></div></div>'
            : '<div class="campo"><label for="oe-correo">Correo de ' + e(pr.contacto || pr.nombre) + '</label><input class="control" id="oe-correo" type="email" autocomplete="off" value="' + e(pr.correo || '') + '" placeholder="nombre@ejemplo.com"><div class="campo__msg" id="oe-correo-msg" aria-live="polite"></div></div>' +
              '<div class="campo"><label for="oe-asunto">Asunto</label><input class="control" id="oe-asunto" autocomplete="off" value="' + e(C.llenarPlantilla(D.ordenCompra.asunto, { numero: o.id, negocio: C.negocio().nombre })) + '"></div>';
          el.querySelector('#oe-nota').textContent = (medio === 'whatsapp' ? 'Se abre WhatsApp con el mensaje listo. Usted lo envía.' : 'El correo sale desde el sistema con la orden adjunta.') + (primera ? ' La orden queda como enviada.' : '');
          el.querySelector('#oe-ok').innerHTML = C.ic(medio === 'whatsapp' ? 'whatsapp' : 'mail') + (medio === 'whatsapp' ? 'Abrir WhatsApp' : 'Enviar el correo');
        }
        el.querySelector('#oe-medio').addEventListener('click', function (ev) { var b = ev.target.closest('[data-m]'); if (b) { medio = b.dataset.m; pintar(); } });
        el.querySelector('#oe-ok').addEventListener('click', function () {
          var donde;
          if (medio === 'whatsapp') {
            donde = el.querySelector('#oe-cel').value.trim();
            if (errorEn(el, 'oe-cel', donde.replace(/\D/g, '').length < 9 ? 'Escriba el celular con sus 9 números.' : '')) return;
          } else {
            donde = el.querySelector('#oe-correo').value.trim();
            if (errorEn(el, 'oe-correo', /^\S+@\S+\.\S+$/.test(donde) ? '' : 'Escriba un correo, por ejemplo nombre@ejemplo.com.')) return;
          }
          C.cerrarTodo();
          conDeshacer(o, 'oc-' + o.id, function () {
            if (primera) o.situacion = 'enviada';
            anotar(o, (primera ? 'Enviada' : 'Enviada de nuevo') + (medio === 'whatsapp' ? ' por WhatsApp' : ' por correo') + (pr.contacto ? ' a ' + pr.contacto : '') + (medio === 'whatsapp' ? ', al ' : ', a ') + donde);
          }, primera ? 'Listo. ' + o.id + ' quedó enviada. Llega el ' + C.fecha(o.llega) + '.' : 'Listo. Anotamos que la envió de nuevo.', medio === 'whatsapp' ? 'whatsapp' : 'mail');
        });
        pintar();
      }
    });
  }
  // Llegó la mercadería: la compra se abre con lo que falta de la orden y el costo acordado
  function recibirOrden(o) {
    var E = C.E, r = recibido(o), pend = pendiente(o, r), n = pend.reduce(function (a, l) { return a + suma(l.cant); }, 0), b = E.borradores.compra;
    if (!n) {
      var c0 = r.compras.find(function (c) { return c.ingreso !== 'hecho'; });
      C.aviso('Lo que falta ya está en una compra que todavía no llega. Confirme la llegada desde esa compra.', c0 ? { icono: 'truck', boton: 'Ver la compra', fn: function () { C.ir('compra-' + c0.id); }, ms: 9000 } : { icono: 'truck' });
      return;
    }
    if (b && b.oc !== o.id && b.lineas.some(function (l) { return C.prendasLinea(l) > 0; })) {
      var dlg = C.dialogo('<div class="dialogo__cuerpo"><h2 tabindex="-1">Tiene otra compra a medio registrar</h2><p class="medio">' + (b.prov ? 'Es la de ' + e(C.proveedor(b.prov).nombre) + ': termínela' : 'Termínela') + ' o vacíela antes de recibir ' + e(o.id) + '.</p>' +
        '<div class="botones"><button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="or-ver" style="flex:1">' + C.ic('truck') + 'Ver esa compra</button></div></div>', 'dialogo-chico');
      dlg.querySelector('#or-ver').addEventListener('click', function () { C.cerrarTodo(); C.ir('compra-nueva'); });
      dlg.querySelector('h2').focus();
      return;
    }
    E.borradores.compra = null;
    b = C.borradorCompra();
    b.prov = o.prov; b.sede = o.sede; b.llego = 'si'; b.pago = o.pago;
    if (o.pago === 'credito' && o.plazo) b.plazo = o.plazo;
    b.lineas = pend.map(function (l) { return { p: l.p, cant: l.cant, costo: l.costo }; });
    b.oc = o.id;
    C.guardar(); C.ir('compra-nueva');
    setTimeout(function () {
      C.aviso('Cargamos lo que falta de ' + o.id + ': ' + C.prendas(n) + '. Si llegó menos, cambie las cantidades y la orden queda recibida en parte.', { icono: 'package-check', ms: 10000 });
    }, 80);
  }

  Object.assign(C.acciones, {
    'abrir-orden': function (el, ev) { if (ev.target.closest('a, button')) return; C.ir('oc-' + el.dataset.id); },
    'oc-filtro': function (el) { vistaO.filtro = el.dataset.valor; pintarOrdenes(); },
    'oc-q': function (el) { vistaO.q = el.value.trim(); pintarOrdenes(); },
    'oc-crear': function () {
      var b = C.E.borradores.oc;
      if (b && b.id) C.E.borradores.oc = null;
      C.ir('oc-nueva');
    },
    'o-prov': function (el) {
      var b = bo();
      b.prov = el.value; pagoDe(b, b.prov);
      guardado(); pintarOProveedor(); pintarOSugeridos(); pintarOEntrega(); pintarOResumen();
      var s = document.getElementById('o-prov'); if (s) s.focus();
    },
    'o-agregar': function (el) { agregarO(C.producto(el.dataset.id)); },
    'o-campo': function (el) {
      var b = bo(); b[el.dataset.campo] = el.value; guardado();
      if (el.dataset.campo === 'sede') { pintarOLineas(); pintarOResumen(); }
    },
    'o-fecha': function (el) {
      var b = bo(), n = el.value ? C.diasHasta(deISO(el.value)) : D.ordenCompra.llega;
      b.llega = Math.max(0, n); guardado(); pintarOEntrega(); pintarOResumen();
    },
    'o-llega': function (el) { bo().llega = +el.dataset.valor; guardado(); pintarOEntrega(); pintarOResumen(); },
    'o-pago': function (el) { bo().pago = el.dataset.valor; guardado(); pintarOEntrega(); pintarOResumen(); },
    'o-plazo': function (el) { bo().plazo = +el.dataset.valor; guardado(); pintarOEntrega(); pintarOResumen(); },
    'o-cant': function (el) {
      var b = bo(), i = +el.dataset.l, l = b.lineas[i], n = C.leerCelda(el);
      if (n) l.cant[el.dataset.clave] = n; else delete l.cant[el.dataset.clave];
      C.sumarMatriz(el.closest('table'));
      document.getElementById('o-pie-' + i).innerHTML = pieO(l);
      guardado(); pintarOResumen();
    },
    'o-costo': function (el) {
      var b = bo(), i = +el.dataset.l, l = b.lineas[i], v = C.leerMonto(el.value);
      if (isNaN(v) || v <= 0) { el.value = l.costo > 0 ? C.soles(l.costo) : ''; C.aviso('Escriba un costo mayor que cero.', { icono: 'alert' }); return; }
      l.costo = r2(v); el.value = C.soles(l.costo);
      document.getElementById('o-pie-' + i).innerHTML = pieO(l);
      guardado(); pintarOResumen();
    },
    'o-quitar': function (el) {
      var b = bo(), i = +el.dataset.l, l = b.lineas[i];
      b.lineas.splice(i, 1); guardado(); pintarOSugeridos(); pintarOLineas(); pintarOResumen();
      C.aviso('Quitó ' + C.producto(l.p).nombre + '.', { icono: 'x', boton: 'Deshacer', fn: function () { b.lineas.splice(i, 0, l); guardado(); pintarOSugeridos(); pintarOLineas(); pintarOResumen(); } });
    },
    'o-vaciar': function () {
      var b = C.E.borradores.oc, id = b && b.id;
      C.E.borradores.oc = null; C.guardar();
      if (id) C.ir('oc-' + id); else C.resolver();
      C.aviso(id ? 'No se cambió nada en ' + id + '.' : 'Vació la orden.', { icono: 'undo', boton: 'Deshacer', fn: function () { C.E.borradores.oc = b; C.guardar(); C.ir('oc-nueva'); } });
    },
    'o-guardar': function () {
      guardarO(function (o) { C.ir('oc-' + o.id); setTimeout(function () { C.aviso('Guardó ' + o.id + ' como borrador. Envíela cuando esté lista.', { icono: 'package-check' }); }, 30); });
    },
    'o-enviar': function () {
      guardarO(function (o) { C.ir('oc-' + o.id); setTimeout(function () { enviarOrden(o); }, 60); });
    },
    'oc-menu': function (el) {
      var o = orden(el.dataset.id), k = claveOrden(o), items = [];
      if (k === 'enviada' || k === 'confirmada' || k === 'parcial') items.push({ t: 'Enviar de nuevo al proveedor', icono: 'send', accion: 'oc-enviar', fn: function () { enviarOrden(o); } });
      items.push({ t: 'Imprimir', icono: 'printer', fn: function () { C.aviso('Se mandó ' + o.id + ' a la impresora.', { icono: 'printer' }); } });
      if (k !== 'recibida' && k !== 'anulada') items.push({ t: 'Duplicar', icono: 'copy', accion: 'oc-duplicar', fn: function () { C.acciones['oc-duplicar'](el); } });
      if (k === 'parcial') items.push('-', { t: 'El resto no llegará: cerrarla', icono: 'package', accion: 'oc-cerrar', fn: function () { C.acciones['oc-cerrar'](el); } });
      if (k === 'borrador' || k === 'enviada' || k === 'confirmada') items.push('-', { t: 'Anular la orden', icono: 'ban', accion: 'oc-anular', fn: function () { C.acciones['oc-anular'](el); } });
      C.menu(el, items, 'der');
    },
    'oc-editar': function (el) {
      var extra = cargarO(orden(el.dataset.id), false);
      C.ir('oc-nueva');
      if (extra) setTimeout(function () { C.aviso(extra.trim(), { icono: 'package-check' }); }, 40);
    },
    'oc-duplicar': function (el) {
      var o = orden(el.dataset.id), extra = cargarO(o, true);
      C.ir('oc-nueva');
      setTimeout(function () { C.aviso('Copiamos ' + o.id + ' con el costo de hoy. Revise las cantidades y la fecha.' + extra, { icono: 'copy', ms: 8000 }); }, 40);
    },
    'oc-enviar': function (el) { enviarOrden(orden(el.dataset.id)); },
    'oc-confirmar': function (el) {
      var o = orden(el.dataset.id);
      conDeshacer(o, 'oc-' + o.id, function () { o.situacion = 'confirmada'; anotar(o, 'El proveedor confirmó que la atiende'); }, 'Anotamos que el proveedor confirmó ' + o.id + '. Llega el ' + C.fecha(o.llega) + '.', 'handshake');
    },
    'oc-recibir': function (el) { recibirOrden(orden(el.dataset.id)); },
    'oc-cerrar': function (el) {
      var o = orden(el.dataset.id), lleg = llegadas(o);
      conDeshacer(o, 'oc-' + o.id, function () { o.cerrada = true; anotar(o, 'Se cerró con ' + C.numero(lleg) + ' de ' + C.prendas(prendasOrden(o)) + ': el resto no llegará'); }, 'Cerró ' + o.id + ' con lo que llegó.', 'package');
    },
    'oc-anular': function (el) {
      var o = orden(el.dataset.id);
      pedirMotivo({ titulo: 'Anular ' + o.id, texto: 'Queda en la lista como anulada. No se borra. Si ya la envió, avísele a su proveedor.', motivos: D.ordenCompra.motivosAnular, boton: 'Anular la orden', icono: 'ban', alOk: function (m) {
        conDeshacer(o, 'oc-' + o.id, function () { o.antes = o.situacion; o.situacion = 'anulada'; o.motivo = m; anotar(o, 'Anulada: ' + minus(m)); }, 'Anuló ' + o.id + '.', 'ban');
      } });
    }
  });

  // La compra que nace de una orden queda unida a ella: al guardarla, la orden sabe qué llegó
  var guardarCompra0 = C.acciones['guardar-compra'];
  if (guardarCompra0) C.acciones['guardar-compra'] = function () {
    var E = C.E, b = E.borradores.compra, id = b && b.oc, antes = E.compras.length;
    var res = guardarCompra0.apply(this, arguments);
    var c = E.compras[0], o = id ? orden(id) : null;
    if (o && E.compras.length > antes && c && c.prov === o.prov) {
      c.oc = o.id;
      c.historial.push({ fecha: C.ahora(), texto: 'Nació de la orden de compra ' + o.id, quien: yo() });
      o.recepciones = o.recepciones || [];
      o.recepciones.push({ compra: c.id, fecha: C.ahora(), quien: yo() });
      var falta = faltan(o), n = C.prendasCompra(c);
      anotar(o, (c.ingreso === 'hecho' ? (n === 1 ? 'Llegó 1 prenda' : 'Llegaron ' + C.prendas(n)) : 'Se registró la compra de ' + C.prendas(n) + ', que todavía no llega') +
        (c.serie ? ' con ' + c.comp.toLowerCase() + ' ' + c.serie : '') + '. ' + (falta ? 'Faltan ' + C.numero(falta) : 'Orden completa'));
      C.guardar();
    }
    return res;
  };

  /* ============================================================
     PEDIDOS DE SU EQUIPO
     Propuesta: no está en las olas 0 a 4. Quien vende o encarga una sede pide la mercadería que se
     le acaba. Quien compra elige una salida: lo aprueba y lo pasa a una orden de compra (los aprobados
     del mismo proveedor y la misma sede van juntos), avisa que hay en otra sede y se pasa con un
     traslado, o no lo aprueba, con su motivo. Nada se borra: cada pedido guarda su historial.
     ============================================================ */
  var VERSION_PI = 1;
  function SP() { var E = C.E; if (!E.pedidosInternos || E.pedidosInternos.v !== VERSION_PI) { E.pedidosInternos = sembrarPI(); C.guardar(); } return E.pedidosInternos; }
  function idPI(n) { return D.pedidoInterno.prefijo + String(n).padStart(D.pedidoInterno.digitos, '0'); }
  function sembrarPI() {
    var h = function (dia, hora, texto, quien) { return { fecha: C.dia(dia, hora), texto: texto, quien: quien }; };
    var r = function (dia, hora, quien, motivo) { return { quien: quien, fecha: C.dia(dia, hora), motivo: motivo || '' }; };
    var oc6 = D.ordenCompra.prefijo + String(6).padStart(D.ordenCompra.digitos, '0');
    return {
      v: VERSION_PI, siguiente: 7,
      lista: [
        { id: idPI(6), p: 'medias-pack', cant: { 'negro': 12 }, sede: 'oli', pidio: 'lc', fecha: C.dia(0, '11:05'), motivo: 'Queda muy poco', nota: '', situacion: 'pedido',
          historial: [h(0, '11:05', 'Lo pidió para Los Olivos', 'lc')] },
        { id: idPI(5), p: 'polo-basico', cant: { 'M|negro': 6 }, sede: 'gam', pidio: 'lc', fecha: C.dia(0, '09:40'), motivo: 'Se acabó y lo piden mucho', nota: 'Se acabó el polo negro M, lo piden mucho.', situacion: 'pedido',
          historial: [h(0, '09:40', 'Lo pidió para Gamarra', 'lc')] },
        { id: idPI(4), p: 'polera-capucha', cant: { 'M|gris': 3, 'L|gris': 3 }, sede: 'gam', pidio: 'dr', fecha: C.dia(-1, '17:30'), motivo: 'Queda muy poco', nota: '', situacion: 'aprobado', resolvio: r(-1, '19:02', 'rq'),
          historial: [h(-1, '17:30', 'Lo pidió para Gamarra', 'dr'), h(-1, '19:02', 'Aprobado. Falta pasarlo a una orden de compra', 'rq')] },
        { id: idPI(3), p: 'jean-slim', cant: { '28|azul': 2 }, sede: 'oli', pidio: 'lc', fecha: C.dia(-2, '12:20'), motivo: 'Un cliente lo encargó', nota: 'La clienta vuelve el sábado por la mañana.', situacion: 'otra-sede', de: 'gam', resolvio: r(-2, '15:10', 'rq'),
          historial: [h(-2, '12:20', 'Lo pidió para Los Olivos', 'lc'), h(-2, '15:10', 'Hay en Gamarra: se pasa con un traslado', 'rq')] },
        { id: idPI(2), p: 'gorra-bordada', cant: { 'beige': 6 }, sede: 'gam', pidio: 'lc', fecha: C.dia(-4, '09:05'), motivo: 'Para la vitrina', nota: '', situacion: 'rechazado', resolvio: r(-4, '10:15', 'rq', 'No se vende tanto'),
          historial: [h(-4, '09:05', 'Lo pidió para Gamarra', 'lc'), h(-4, '10:15', 'No se aprobó: no se vende tanto', 'rq')] },
        { id: idPI(1), p: 'zapatilla-urbana', cant: { '40|negro': 2, '41|negro': 2 }, sede: 'gam', pidio: 'lc', fecha: C.dia(-1, '16:45'), motivo: 'Se acabó y lo piden mucho', nota: '', situacion: 'en-orden', oc: oc6, resolvio: r(0, '09:18', 'dr'),
          historial: [h(-1, '16:45', 'Lo pidió para Gamarra', 'lc'), h(0, '09:18', 'Aprobado', 'dr'), h(0, '09:20', 'Pasó a la orden de compra ' + oc6, 'dr')] }
      ]
    };
  }
  function pedidoPI(id) { return SP().lista.find(function (x) { return x.id === id; }); }
  function prendasPI(x) { return suma(x.cant); }
  function listaY(a) { return a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1]; }
  function trasladoDe(x) { return x.traslado && C.traslado ? C.traslado(x.traslado) || null : null; }
  /* El estado sale de lo que pasó después: si la orden se anula o ya no lleva la prenda, el pedido
     vuelve a esperar su orden; si la orden o el traslado llegaron, el pedido llegó. */
  function clavePI(x) {
    if (x.situacion === 'otra-sede') { var t = trasladoDe(x); return t && (t.estado === 'recibido' || t.estado === 'diferencia') ? 'llego' : 'otra-sede'; }
    if (x.situacion !== 'en-orden') return x.situacion;
    var o = x.oc ? orden(x.oc) : null;
    if (!o || o.situacion === 'anulada' || !o.lineas.some(function (l) { return l.p === x.p; })) return 'aprobado';
    return claveOrden(o) === 'recibida' ? 'llego' : 'en-orden';
  }
  function estadoPI(x) {
    var k = clavePI(x), d = D.estadosPedidoInterno[k];
    return { clave: k, t: k === 'otra-sede' && x.de ? 'Hay en ' + C.sede(x.de).nombre : d.t, tono: d.tono, ic: d.ic };
  }
  // Las sedes de quien usa la sesión: todas si su rol es de todo el negocio
  function sedesMias() {
    var m = C.miembro(yo());
    if (!m) return [];
    return m.sedes === 'todas' || C.rol(m.rol).ambito === 'negocio' ? D.sedes.map(function (s) { return s.id; }) : (m.sedes || []).slice();
  }
  // Quien compra ve los pedidos de sus sedes; quien no compra ve solo los suyos
  function veoPI(x) { return x.pidio === yo() || (C.puedeComprar() && sedesMias().indexOf(x.sede) >= 0); }
  // Responde quien compra, en sus sedes. Nadie responde su propio pedido (propuesta)
  function respondoPI(x) { return C.puedeComprar() && x.pidio !== yo() && sedesMias().indexOf(x.sede) >= 0; }
  function visiblesPI() { return SP().lista.filter(veoPI); }
  // El pedido que no le toca ver dice por qué, como la cotización de otra persona: a quien no compra,
  // porque lo hizo otra persona; a quien compra, porque es de otra sede
  function sinVerPI(x) {
    var o = { titulo: 'Pedido de su equipo', activo: 'pedidos-internos', volver: ['pedidos-internos', 'Pedidos de su equipo'] };
    if (!C.puedeComprar()) { C.pantallaSinPermiso(D.permisoComprar, Object.assign(o, { texto: 'Este pedido lo hizo otra persona.' })); return; }
    C.pantalla({ titulo: o.titulo, activo: o.activo, html: '<div class="pagina">' + C.encabezado({ volver: o.volver, titulo: o.titulo, sinAyuda: true }) +
      '<div class="tarjeta-plana">' + C.vacio({ icono: 'lock', titulo: 'Este pedido es de otra sede', texto: e('Lo responde quien compra para ' + C.sede(x.sede).nombre + '.') }) + '</div></div>' });
  }
  // Si una pantalla se puede abrir: existe, el plan la trae, su módulo está prendido y el rol la abre
  function abreRuta(h) { return C.existeRuta(h) && !C.rutaSinPlan(h) && !C.moduloApagado(h) && !C.rutaSinPermiso(h); }
  function puedoTrasladar() { return abreRuta('traslado-nuevo') && C.yoPuedo('trasladar'); }
  // El proveedor que trae la prenda: el que la vende según su ficha o, si no, el de su última compra
  function provDe(pid) {
    var pr = C.proveedores().find(function (p) { return !p.extranjero && !p.taller && (p.vende || []).indexOf(pid) >= 0; });
    if (pr) return pr.id;
    var c = (C.E.compras || []).find(function (y) { return !y.anulada && y.prov && y.lineas.some(function (l) { return l.p === pid; }); });
    return c ? c.prov : '';
  }
  // Los aprobados que esperan su orden, juntos por proveedor y sede: cada grupo es una orden de compra
  function gruposPI() {
    var g = {}, mias = sedesMias();
    if (!C.puedeComprar()) return [];
    SP().lista.filter(function (x) { return clavePI(x) === 'aprobado' && mias.indexOf(x.sede) >= 0; }).forEach(function (x) {
      var prov = provDe(x.p), k = prov + '|' + x.sede;
      if (!g[k]) g[k] = { prov: prov, sede: x.sede, ids: [], n: 0 };
      g[k].ids.push(x.id); g[k].n += prendasPI(x);
    });
    return Object.keys(g).map(function (k) { return g[k]; });
  }
  function grupoPI(x) { return gruposPI().find(function (g) { return g.ids.indexOf(x.id) >= 0; }) || null; }
  // Cuántas de las prendas pedidas hay libres en una sede
  function cubrePI(x, sede) {
    var p = C.producto(x.p);
    return Object.keys(x.cant).reduce(function (a, k) { return a + Math.min(+x.cant[k] || 0, Math.max(0, libre(p, k, sede))); }, 0);
  }
  function otrasConStock(x) { return D.sedes.filter(function (s) { return s.id !== x.sede && cubrePI(x, s.id) > 0; }); }
  function quienPI(x) { return x.pidio === yo() ? 'usted' : C.persona(x.pidio).corto; }

  /* ---------- La lista ---------- */
  var vistaPI = { filtro: 'todos', q: '' };
  var FILTROS_PI = ['todos', 'pedido', 'aprobado', 'en-orden', 'llego', 'otra-sede', 'rechazado', 'retirado'];
  // Lo que espera una respuesta va primero
  var ORDEN_PI = ['pedido', 'aprobado', 'otra-sede', 'en-orden', 'llego', 'rechazado', 'retirado'];
  function textoPI(x) { var p = C.producto(x.p); return [x.id, p.nombre, p.codigo, C.persona(x.pidio).nombre, C.sede(x.sede).nombre, x.motivo, x.nota].join(' '); }
  function filaGrupo(g) {
    var pr = g.prov ? C.proveedor(g.prov) : null;
    return '<div class="fila-ajuste"><span class="tarea__ico">' + C.ic('package-check') + '</span>' +
      '<span class="fila-ajuste__texto"><b>' + e(pr ? pr.nombre : 'Sin proveedor conocido') + '</b><span class="suave chico">Para ' + e(C.sede(g.sede).nombre) + ': ' +
        C.cuenta(g.ids.length, 'pedido', 'pedidos') + ', ' + C.prendas(g.n) + '. <span class="mono">' + e(listaY(g.ids)) + '</span></span></span>' +
      '<span class="fila-ajuste__fin"><button class="btn btn-principal" data-accion="pi-orden" data-ids="' + e(g.ids.join(',')) + '">' + C.ic('package-check') + 'Armar la orden</button></span></div>';
  }
  C.ruta('pedidos-internos', function () {
    var lista = visiblesPI(), compro = C.puedeComprar(), grupos = gruposPI();
    var porResp = lista.filter(function (x) { return clavePI(x) === 'pedido' && respondoPI(x); });
    var pedir = C.yoPuedo('vender') ? '<button class="btn ' + (compro ? 'btn-2' : 'btn-principal') + '" data-accion="pi-nuevo">' + C.ic('plus') + 'Pedir mercadería</button>' : '';
    var html = '<div class="pagina">' +
      C.encabezado({ titulo: 'Pedidos de su equipo', acciones: pedir,
        bajada: (compro ? 'Lo que su gente pide para cada sede. Usted decide si se compra, si se pasa de otra sede o si no va.' : 'Lo que usted pidió para su sede y qué le respondieron.') + PROPUESTA }) +
      (compro && lista.length ? '<section class="cifras" aria-label="Resumen">' +
        '<div class="cifra"><span class="rotulo">Por responder</span><b>' + C.numero(porResp.length) + '</b></div>' +
        '<div class="cifra"><span class="rotulo">Aprobados sin orden</span><b>' + C.numero(grupos.reduce(function (a, g) { return a + g.ids.length; }, 0)) + '</b></div>' +
        '<div class="cifra"><span class="rotulo">En una orden de compra</span><b>' + C.numero(lista.filter(function (x) { return clavePI(x) === 'en-orden'; }).length) + '</b></div>' +
      '</section>' : '') +
      (grupos.length ? '<section class="bloque" aria-labelledby="t-pigrupos"><div class="bloque__enc"><h2 id="t-pigrupos">Listos para pedir al proveedor</h2><span class="suave chico">Los aprobados del mismo proveedor y la misma sede van en una sola orden' + PROPUESTA + '</span></div>' +
        '<div class="tabla-caja lista-simple">' + grupos.map(filaGrupo).join('') + '</div></section>' : '') +
      (lista.length ? '<div class="chips chips-desliza" id="pi-chips" role="group" aria-label="Qué pedidos ver"></div>' +
        '<div class="filtros filtros-uno"><div class="campo"><label for="pi-q">Buscar pedidos</label><div class="control-ico">' + C.ic('search') +
          '<input class="control" id="pi-q" data-entrada="pi-q" value="' + e(vistaPI.q) + '" placeholder="Prenda, número, sede o quién lo pidió"></div></div></div>' : '') +
      '<div id="pi-res" class="bloque"></div></div>';
    C.pantalla({ titulo: 'Pedidos de su equipo', activo: 'pedidos-internos', html: html });
    pintarPI();
  });
  function vacioPI() {
    return C.puedeComprar()
      ? C.vacio({ icono: 'inbox', titulo: 'Su equipo todavía no le pide nada', texto: 'Cuando alguien pida mercadería para su sede, le llega aquí y a su inicio.' })
      : C.vacio({ icono: 'inbox', titulo: 'Todavía no ha pedido nada', texto: 'Si se acaba algo que le piden mucho, pídalo aquí. Quien compra lo ve y le responde.',
        boton: C.yoPuedo('vender') ? '<button class="btn btn-principal" data-accion="pi-nuevo">' + C.ic('plus') + 'Pedir mercadería</button>' : '' });
  }
  function pintarPI() {
    var res = document.getElementById('pi-res'), chips = document.getElementById('pi-chips');
    if (!res) return;
    var lista = visiblesPI().sort(function (a, b) { return ORDEN_PI.indexOf(clavePI(a)) - ORDEN_PI.indexOf(clavePI(b)) || b.fecha - a.fecha; });
    if (!lista.length) { res.innerHTML = '<div class="tabla-caja">' + vacioPI() + '</div>'; return; }
    chips.innerHTML = FILTROS_PI.filter(function (f) { return f === 'todos' || f === vistaPI.filtro || lista.some(function (x) { return clavePI(x) === f; }); }).map(function (f) {
      return chip('pi-filtro', f, f === 'todos' ? 'Todos' : D.estadosPedidoInterno[f].varios, vistaPI.filtro === f, f === 'todos' ? null : lista.filter(function (x) { return clavePI(x) === f; }).length);
    }).join('');
    var ver = lista.filter(function (x) { return (vistaPI.filtro === 'todos' || clavePI(x) === vistaPI.filtro) && (!vistaPI.q || C.coincide(textoPI(x), vistaPI.q)); });
    if (!ver.length) {
      res.innerHTML = '<div class="tabla-caja">' + (vistaPI.q ? C.vacio({ icono: 'search', titulo: 'No hay pedidos con «' + vistaPI.q + '»', texto: 'Pruebe con el nombre de la prenda, la sede o quién lo pidió.' })
        : C.vacio({ icono: 'inbox', titulo: 'No hay pedidos así', texto: 'Vea todos los pedidos.', boton: '<button class="btn btn-2" data-accion="pi-filtro" data-valor="todos">Ver todos</button>' })) + '</div>';
      return;
    }
    res.innerHTML = '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Pedido</th><th>Qué pide</th><th>Para</th><th class="der">Prendas</th><th>Por qué</th><th>Estado</th></tr></thead><tbody>' +
      ver.map(function (x) {
        var p = C.producto(x.p);
        return '<tr class="clic" data-accion="pi-abrir" data-id="' + e(x.id) + '">' +
          '<td><div class="doble"><a class="fila-enlace mono" href="#pedido-interno-' + e(x.id) + '">' + e(x.id) + '</a><span>' + C.diaCorto(x.fecha) + '</span></div></td>' +
          '<td><div class="prod">' + C.mini(p) + '<span class="prod__texto"><b>' + e(p.nombre) + '</b><span>' + e(tallasTxt(p, x.cant) || C.textoEjes(p)) + '</span></span></div></td>' +
          '<td><div class="doble"><span style="color:var(--tinta);font-size:var(--t-small)">' + e(C.sede(x.sede).nombre) + '</span><span>Lo pidió ' + e(quienPI(x)) + '</span></div></td>' +
          '<td class="der num">' + C.numero(prendasPI(x)) + '</td>' +
          '<td class="cx-motivo">' + e(x.nota || x.motivo) + '</td>' +
          '<td class="celda-estado">' + C.estadoHTML(estadoPI(x)) + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="filas">' + ver.map(function (x) {
        var p = C.producto(x.p);
        return '<a class="fila-movil" href="#pedido-interno-' + e(x.id) + '"><b class="fila-movil__titulo">' + e(p.nombre) + '</b><b class="fila-movil__monto num">' + C.prendas(prendasPI(x)) + '</b>' +
          '<span class="fila-movil__estado">' + C.estadoHTML(estadoPI(x)) + '</span><span class="fila-movil__meta suave chico"><span class="mono">' + e(x.id) + '</span>, para ' + e(C.sede(x.sede).nombre) + ', lo pidió ' + e(quienPI(x)) + '</span></a>';
      }).join('') + '</div></div>';
  }

  /* ---------- Un pedido ----------
     Va primero en la lista de patrones: «pedido-…» (los pedidos de los clientes) también calzaría. */
  function respuestaPI(x, k, o, t) {
    var r = x.resolvio, quien = r ? C.persona(r.quien).corto : '';
    if (k === 'rechazado') return '<p class="aviso">' + C.ic('ban', 'ic-16') + '<span>' + e(quien) + ' no lo aprobó: ' + e(minus(r && r.motivo ? r.motivo : 'sin motivo')) + '.</span></p>';
    if (k === 'retirado') return '<p class="aviso">' + C.ic('x', 'ic-16') + '<span>' + (x.pidio === yo() ? 'Usted lo retiró' : e(C.persona(x.pidio).corto) + ' lo retiró') + ': ya no lo necesita.</span></p>';
    if (k === 'otra-sede' || (k === 'llego' && x.situacion === 'otra-sede')) {
      var de = C.sede(x.de).nombre;
      if (t) return '<p class="aviso info">' + C.ic('arrow-down-up', 'ic-16') + '<span>Se pasa de ' + e(de) + ' con el traslado <span class="mono">' + e(t.id) + '</span>.</span></p>';
      return '<p class="aviso info">' + C.ic('arrow-down-up', 'ic-16') + '<span>' + e(quien) + ' dice que hay en ' + e(de) + ': se pasa con un traslado.' +
        (puedoTrasladar() ? '' : ' Lo arma quien tiene el permiso de trasladar.') + '</span></p>';
    }
    if (o && (k === 'en-orden' || k === 'llego')) {
      var ko = claveOrden(o), va = ko === 'recibida' ? 'que ya llegó' : ko === 'parcial' ? 'que llegó en parte' : ko === 'borrador' ? 'que todavía no se envía' : C.cuando(o.llega, 'que llega', 'que debió llegar');
      return '<p class="aviso info">' + C.ic('package-check', 'ic-16') + '<span>Está en la orden <span class="mono">' + e(o.id) + '</span> a ' + e(C.proveedor(o.prov).nombre) + ', ' + e(va) + '.</span></p>';
    }
    if (k === 'aprobado' && x.oc) return '<p class="aviso">' + C.ic('alert', 'ic-16') + '<span>La orden <span class="mono">' + e(x.oc) + '</span> se anuló o ya no lleva esta prenda. Falta pasarlo a otra orden.</span></p>';
    if (k === 'aprobado') return '<p class="aviso info">' + C.ic('circle-check', 'ic-16') + '<span>' + e(quien) + ' lo aprobó. Falta pasarlo a una orden de compra.</span></p>';
    return '';
  }
  C.patrones.unshift([/^pedido-interno-(.+)$/, function (id) {
    var x = pedidoPI(id);
    if (!x) { C.rutas['no-existe'](); return; }
    if (!veoPI(x)) { sinVerPI(x); return; }
    var p = C.producto(x.p), est = estadoPI(x), k = est.clave, n = prendasPI(x), resp = respondoPI(x), compro = C.puedeComprar();
    var o = x.oc ? orden(x.oc) : null, t = trasladoDe(x), g = k === 'aprobado' ? grupoPI(x) : null, prov = provDe(x.p);
    var bt = function (cls, accion, ic, tx) { return '<button class="btn ' + cls + '" data-accion="' + accion + '" data-id="' + e(x.id) + '">' + C.ic(ic) + tx + '</button>'; };
    var acc = '';
    if (k === 'pedido' && resp) acc = bt('btn-2', 'pi-rechazar', 'ban', 'No lo apruebo') + (otrasConStock(x).length ? bt('btn-2', 'pi-otra-sede', 'arrow-down-up', 'Hay en otra sede') : '') + bt('btn-principal', 'pi-aprobar', 'circle-check', 'Aprobar');
    else if (k === 'aprobado' && g) acc = (resp ? bt('btn-2', 'pi-rechazar', 'ban', 'No lo apruebo') : '') + '<button class="btn btn-principal" data-accion="pi-orden" data-ids="' + e(g.ids.join(',')) + '">' + C.ic('package-check') + 'Armar la orden</button>';
    else if (k === 'otra-sede' && !t) acc = (resp ? bt('btn-2', 'pi-aprobar', 'shopping-bag', 'Mejor comprarlo') : '') + (puedoTrasladar() ? bt('btn-principal', 'pi-traslado', 'arrow-down-up', 'Armar el traslado') : '');
    else if (o && (k === 'en-orden' || k === 'llego') && abreRuta('oc-' + o.id)) acc = '<a class="btn btn-2" href="#oc-' + e(o.id) + '">' + C.ic('package-check') + 'Ver la orden</a>';
    else if (t && abreRuta('traslado-' + t.id)) acc = '<a class="btn btn-2" href="#traslado-' + e(t.id) + '">' + C.ic('arrow-down-up') + 'Ver el traslado</a>';
    if (x.pidio === yo() && (k === 'pedido' || k === 'aprobado')) acc = bt('btn-2', 'pi-retirar', 'x', 'Ya no lo necesito') + acc;
    var porTraslado = x.situacion === 'otra-sede';
    var pasos = porTraslado ? [['pedido', 'Pedido'], ['otra-sede', 'Hay en ' + C.sede(x.de).nombre], ['llego', 'Llegó']]
      : [['pedido', 'Pedido'], ['aprobado', 'Aprobado'], ['en-orden', 'En una orden'], ['llego', 'Llegó']];
    var claves = Object.keys(x.cant).filter(function (q) { return x.cant[q] > 0; });
    var html = '<div class="pagina">' +
      C.encabezado({ volver: ['pedidos-internos', 'Pedidos de su equipo'], tituloHTML: '<span class="mono" style="font-size:.9em">' + e(x.id) + '</span>', acciones: acc,
        bajada: C.estadoHTML(est).replace('class="estado', 'style="font-size:16px;margin-right:8px" class="estado') + '<span class="medio">' + e(p.nombre) + ', ' + C.prendas(n) + ' para ' + e(C.sede(x.sede).nombre) +
          '. Lo pidió ' + e(x.pidio === yo() ? 'usted' : C.persona(x.pidio).nombre) + ' el ' + C.fecha(x.fecha) + '.</span>' }) +
      '<div class="dos-col"><div class="bloque">' +
        (k !== 'rechazado' && k !== 'retirado' ? pasosHTML(pasos, k, 'Por dónde va el pedido') : '') +
        respuestaPI(x, k, o, t) +
        '<section class="tarjeta bloque" aria-labelledby="t-pique"><h2 id="t-pique">Qué pide</h2>' +
          '<a class="prod" href="#producto-' + e(p.id) + '" style="text-decoration:none">' + C.mini(p) + '<span class="prod__texto"><b>' + e(p.nombre) + '</b><span>' + e(C.textoEjes(p)) + ', <span class="mono">' + e(p.codigo) + '</span></span></span></a>' +
          C.matriz({ p: p, valor: function (q) { return x.cant[q]; }, leer: true }) +
          '<div class="cx-porque"><span class="rotulo">Por qué</span><p>' + e(x.motivo) + (x.nota && x.nota !== x.motivo ? '<span class="medio">«' + e(x.nota) + '»</span>' : '') + '</p></div>' +
        '</section>' +
        '<section class="bloque" aria-labelledby="t-pihay"><div class="bloque__enc"><h2 id="t-pihay">Cuánto hay hoy</h2><span class="suave chico">Lo libre para vender en cada sede</span></div>' +
          '<div class="tabla-caja"><div class="tabla-scroll"><table class="tabla tabla-doc cx-hay-tabla"><thead><tr><th>' + (p.ejes && p.ejes.length ? 'Talla y color' : 'Prenda') + '</th><th class="der">Pide</th>' +
            D.sedes.map(function (s) { return '<th class="der">' + e(s.nombre) + '</th>'; }).join('') + '</tr></thead><tbody>' +
          claves.map(function (q) {
            return '<tr><td>' + e(q ? C.etiquetaVariante(p, q) : p.nombre) + '</td><td class="der num peso">' + C.numero(x.cant[q]) + '</td>' + D.sedes.map(function (s) {
              var hay = Math.max(0, libre(p, q, s.id));
              return '<td class="der num' + (s.id !== x.sede && hay >= x.cant[q] ? ' cx-alcanza' : '') + '">' + C.numero(hay) + '</td>';
            }).join('') + '</tr>';
          }).join('') + '</tbody></table></div></div></section>' +
        historialHTML(x.historial) +
      '</div>' +
      '<aside class="pegado"><section class="tarjeta bloque"><h2>El pedido</h2><dl class="resumen-filas">' +
        '<dt>Lo pidió</dt><dd>' + e(C.persona(x.pidio).nombre) + '</dd>' +
        '<dt>Para</dt><dd>' + e(C.sede(x.sede).nombre) + '</dd>' +
        '<dt>El</dt><dd>' + C.fecha(x.fecha) + ', ' + C.hora(x.fecha) + '</dd>' +
        '<dt>Prendas</dt><dd class="num">' + C.numero(n) + '</dd>' +
        (compro && prov ? '<dt>Lo trae</dt><dd>' + e(C.proveedor(prov).nombre) + '</dd>' : '') +
        (compro && C.veCosto() ? '<dt>Costo de hoy</dt><dd class="num">' + C.soles(n * (p.costo || 0)) + '</dd>' : '') +
        (x.resolvio ? '<dt>Respondió</dt><dd>' + e(C.persona(x.resolvio.quien).nombre) + '</dd>' : '') +
      '</dl></section></aside></div></div>';
    C.pantalla({ titulo: x.id, activo: 'pedidos-internos', html: html });
  }]);

  /* ---------- Pedir mercadería ---------- */
  // La cuadrícula del pedido, con cuánto hay en la sede debajo de cada casilla
  function matrizPI(p, cant, sede) {
    return C.matriz({ p: p, valor: function (k) { return cant[k]; }, celda: function (k, v, etq, i, j) {
      var n = Math.max(0, libre(p, k, sede));
      return '<input class="celda-input' + (v ? ' lleno' : '') + '" inputmode="numeric" autocomplete="off" value="' + (v || '') + '" placeholder="0" aria-label="' + e(etq || p.nombre) + ', hay ' + n + '" data-clave="' + e(k) + '" data-f="' + (i || 0) + '" data-c="' + (j || 0) + '">' +
        '<span class="cx-hay' + (n ? '' : ' cero') + '" aria-hidden="true">hay ' + n + '</span>';
    } });
  }
  function crearPI(p, cant, sede, motivo, nota) {
    var s = SP(), sig = s.siguiente, ahora = C.ahora();
    var x = { id: idPI(s.siguiente++), p: p.id, cant: C.copia(cant), sede: sede, pidio: yo(), fecha: ahora, motivo: motivo, nota: nota, situacion: 'pedido',
      historial: [{ fecha: ahora, texto: 'Lo pidió para ' + C.sede(sede).nombre, quien: yo() }] };
    s.lista.unshift(x);
    C.guardar(); C.cerrarTodo(); C.ir('pedido-interno-' + x.id);
    setTimeout(function () {
      C.aviso('Listo. Quien compra ya lo ve. Cuando responda, lo verá aquí, en su pedido.', { icono: 'send', boton: 'Deshacer', fn: function () {
        var i = s.lista.indexOf(x);
        if (i >= 0) s.lista.splice(i, 1);
        if (s.siguiente === sig + 1) s.siguiente = sig;
        C.guardar(); C.ir('pedidos-internos');
      } });
    }, 40);
  }
  function pedirMercaderia() {
    var mias = sedesMias(), sede = mias.indexOf(sedeYo()) >= 0 ? sedeYo() : mias[0], p = null, cant = {}, motivo = D.pedidoInterno.motivos[0];
    if (!sede) { C.aviso('Usted no tiene una sede asignada. Pídale al dueño que le asigne una.', { icono: 'store' }); return; }
    C.panel({
      titulo: 'Pedir mercadería',
      html: '<div class="campo"><label for="pi-sede">¿Para qué sede?</label>' + (mias.length > 1
          ? '<select class="control" id="pi-sede">' + mias.map(function (s) { return opt(s, C.sede(s).nombre, sede); }).join('') + '</select>'
          : '<p class="medio" style="margin:0">' + e(C.sede(sede).nombre) + '</p>') + '</div>' +
        '<div class="campo"><span class="campo__rotulo">¿Qué se acabó?</span><div id="pi-prod"></div><div class="campo__msg" id="pi-buscar-msg" aria-live="polite"></div></div>' +
        '<div id="pi-mat" class="campo"></div><div class="campo__msg" id="pi-cant-msg" aria-live="polite"></div>' +
        '<div id="pi-ya"></div>' +
        '<div class="campo"><span class="campo__rotulo" id="r-pimot">¿Por qué?</span><div class="opciones" role="radiogroup" aria-labelledby="r-pimot" id="pi-mot">' +
          D.pedidoInterno.motivos.map(function (m, i) { return '<button class="opcion" role="radio" aria-checked="' + (i === 0) + '" data-m="' + e(m) + '">' + e(m) + '</button>'; }).join('') + '</div></div>' +
        '<div class="campo"><label for="pi-nota">Cuéntele a quien compra (si quiere)</label><textarea class="control" id="pi-nota" rows="2" placeholder="Por ejemplo: se acabó el polo negro M, lo piden mucho"></textarea></div>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="pi-ok">' + C.ic('send') + 'Enviar el pedido</button>',
      alMontar: function (el) {
        function pintarYa() {
          var cont = el.querySelector('#pi-ya'), ya = p ? SP().lista.find(function (x) { return x.p === p.id && x.sede === sede && ['pedido', 'aprobado', 'en-orden'].indexOf(clavePI(x)) >= 0; }) : null;
          cont.innerHTML = ya ? '<p class="aviso">' + C.ic('info', 'ic-16') + '<span>' + (ya.pidio === yo() ? 'Usted ya lo pidió' : e(C.persona(ya.pidio).corto) + ' ya lo pidió') + ' para ' + e(C.sede(sede).nombre) + ': ' +
            (veoPI(ya) ? '<a class="enlace" href="#pedido-interno-' + e(ya.id) + '">' + e(ya.id) + '</a>' : '<span class="mono">' + e(ya.id) + '</span>') + ', ' + e(minus(estadoPI(ya).t)) + '. Si pide más, quien compra ve los dos.</span></p>' : '';
        }
        function pintarMat() {
          var cont = el.querySelector('#pi-mat');
          cont.innerHTML = p ? '<span class="campo__rotulo">¿Cuántas pide?</span>' + matrizPI(p, cant, sede) : '';
        }
        function pintarProd() {
          var cont = el.querySelector('#pi-prod');
          if (!p) {
            cont.innerHTML = buscadorHTML('pi');
            montarBuscador('pi', function (q) {
              p = q; cant = {}; pintarProd();
              var c = el.querySelector('#pi-mat .celda-input'); if (c) c.focus();
            }, function (q) { return '<span class="fin"><span class="suave">Hay</span><b class="num peso">' + C.numero(C.stockTotal(q, sede)) + '</b></span>'; });
          } else {
            errorEn(el, 'pi-buscar', '');
            cont.innerHTML = '<div class="cx-elegido"><div class="prod">' + C.mini(p) + '<span class="prod__texto"><b>' + e(p.nombre) + '</b><span>' + e(C.textoEjes(p)) + ', <span class="mono">' + e(p.codigo) + '</span></span></span></div>' +
              '<button class="enlace chico" id="pi-cambiar">Cambiar</button></div>';
            el.querySelector('#pi-cambiar').addEventListener('click', function () {
              p = null; cant = {}; pintarProd();
              var b = el.querySelector('#pi-buscar'); if (b) b.focus();
            });
          }
          pintarMat(); pintarYa();
        }
        var sel = el.querySelector('#pi-sede');
        if (sel) sel.addEventListener('change', function () { sede = sel.value; pintarMat(); pintarYa(); });
        el.querySelector('#pi-mat').addEventListener('input', function (ev) {
          var c = ev.target.closest('.celda-input');
          if (!c) return;
          var n = C.leerCelda(c);
          if (n) cant[c.dataset.clave] = n; else delete cant[c.dataset.clave];
          C.sumarMatriz(c.closest('table'));
          if (n) errorEn(el, 'pi-cant', '');
        });
        el.querySelector('#pi-mot').addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-m]');
          if (!b) return;
          motivo = b.dataset.m;
          el.querySelectorAll('#pi-mot [data-m]').forEach(function (y) { y.setAttribute('aria-checked', String(y === b)); });
        });
        el.querySelector('#pi-ok').addEventListener('click', function () {
          if (!p) { errorEn(el, 'pi-buscar', 'Elija la prenda que se acabó.'); return; }
          if (!suma(cant)) {
            errorEn(el, 'pi-cant', 'Escriba cuántas pide de cada talla y color.');
            var c = el.querySelector('#pi-mat .celda-input'); if (c) c.focus();
            return;
          }
          crearPI(p, cant, sede, motivo, el.querySelector('#pi-nota').value.trim());
        });
        pintarProd();
        var b0 = el.querySelector('#pi-buscar'); if (b0) b0.focus();
      }
    });
  }

  /* ---------- Las respuestas de quien compra ---------- */
  function elegirOtraSede(x) {
    var otras = otrasConStock(x), n = prendasPI(x);
    if (!otras.length) { C.aviso('En ninguna otra sede hay esta prenda libre.', { icono: 'info' }); return; }
    var elegida = otras.slice().sort(function (a, b) { return cubrePI(x, b.id) - cubrePI(x, a.id); })[0].id;
    var dlg = C.dialogo('<div class="dialogo__cuerpo"><h2 tabindex="-1">Ya hay stock en otra sede</h2><p class="medio">Elija de dónde se pasa. ' + e(C.persona(x.pidio).corto) + ' lo verá en su pedido.</p>' +
      '<div class="campo"><span class="campo__rotulo" id="r-pisede">¿De qué sede?</span><div class="opciones" role="radiogroup" aria-labelledby="r-pisede">' +
        otras.map(function (s) {
          var c = cubrePI(x, s.id);
          return '<button class="opcion" role="radio" aria-checked="' + (s.id === elegida) + '" data-s="' + e(s.id) + '">' + e(s.nombre) + ': ' + (c >= n ? 'tiene las ' + C.numero(n) : 'tiene ' + C.numero(c) + ' de ' + C.numero(n)) + '</button>';
        }).join('') + '</div></div>' +
      '<div class="botones"><button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="pi-sede-ok" style="flex:1">' + C.ic('arrow-down-up') + 'Avisar que hay</button></div></div>', 'dialogo-chico');
    dlg.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-s]');
      if (b) { elegida = b.dataset.s; dlg.querySelectorAll('[data-s]').forEach(function (y) { y.setAttribute('aria-checked', String(y === b)); }); }
    });
    dlg.querySelector('#pi-sede-ok').addEventListener('click', function () {
      C.cerrarTodo();
      conDeshacer(x, 'pedido-interno-' + x.id, function () {
        x.situacion = 'otra-sede'; x.de = elegida; x.resolvio = { quien: yo(), fecha: C.ahora(), motivo: '' };
        anotar(x, 'Hay en ' + C.sede(elegida).nombre + ': se pasa con un traslado');
      }, 'Listo. ' + C.persona(x.pidio).corto + ' verá que hay en ' + C.sede(elegida).nombre + '.', 'arrow-down-up');
    });
    dlg.querySelector('h2').focus();
  }
  // El traslado sale armado con lo que hay libre en la otra sede, hasta lo que se pidió
  function trasladoPI(x) {
    var p = C.producto(x.p), cant = {};
    Object.keys(x.cant).forEach(function (k) { var n = Math.min(+x.cant[k] || 0, Math.max(0, libre(p, k, x.de))); if (n > 0) cant[k] = n; });
    if (!suma(cant)) { C.aviso('En ' + C.sede(x.de).nombre + ' ya no hay esta prenda libre. Mejor cómprela.', { icono: 'info' }); return; }
    var E = C.E, falta = prendasPI(x) - suma(cant);
    E.borradores = E.borradores || {};
    var previo = E.borradores.traslado, habia = !!(previo && previo.lineas && previo.lineas.length);
    E.borradores.traslado = { de: x.de, a: x.sede, motivo: 'Pedido ' + x.id + ' de ' + C.persona(x.pidio).corto, lineas: [{ p: x.p, cant: cant }], pedidosInternos: [x.id] };
    C.guardar(); C.ir('traslado-nuevo');
    setTimeout(function () {
      if (habia) C.aviso('Tenía un traslado a medio armar. Lo cambiamos por este.', { icono: 'arrow-down-up', boton: 'Deshacer', ms: 9000, fn: function () { E.borradores.traslado = previo; C.guardar(); C.resolver(); } });
      else C.aviso('Armamos el traslado de ' + C.sede(x.de).nombre + ' a ' + C.sede(x.sede).nombre + (falta > 0 ? ' con lo que hay: faltan ' + C.prendas(falta) : '') + '. Revíselo y guárdelo.', { icono: 'arrow-down-up', ms: 8000 });
    }, 40);
  }
  // Pasa los aprobados a una orden de compra con C.armarOrden: una línea por prenda, con las cantidades sumadas
  function armarDe(ids) {
    if (!C.puedeComprar()) return;
    var xs = ids.map(pedidoPI).filter(function (x) { return x && clavePI(x) === 'aprobado' && veoPI(x); });
    if (!xs.length) { C.aviso('Esos pedidos ya no esperan su orden.', { icono: 'info' }); return; }
    var lineas = [];
    xs.forEach(function (x) {
      var l = lineas.find(function (y) { return y.p === x.p; });
      if (!l) { l = { p: x.p, cant: {}, costo: C.producto(x.p).costo }; lineas.push(l); }
      Object.keys(x.cant).forEach(function (k) { l.cant[k] = (l.cant[k] || 0) + (+x.cant[k] || 0); });
    });
    var prov = provDe(xs[0].p), sede = xs[0].sede;
    if (prov) C.armarOrden({ prov: prov, sede: sede, lineas: lineas, origen: 'pedidos' });
    else {
      var extra = soltarOrden(), n = lineas.reduce(function (a, l) { return a + suma(l.cant); }, 0);
      C.E.borradores.oc = { prov: '', sede: sede, origen: 'pedidos', lineas: lineas };
      C.guardar(); C.ir('oc-nueva');
      setTimeout(function () { C.aviso('Armamos la orden con ' + C.prendas(n) + '. Elija el proveedor y revise las cantidades.' + extra, { icono: 'package-check', ms: 8000 }); }, 40);
    }
    var b = C.E.borradores.oc;
    if (b && b.origen === 'pedidos') { b.pedidos = xs.map(function (x) { return x.id; }); C.guardar(); }
  }
  // En la ficha de la orden: los pedidos de su equipo que van en ella, si quien mira puede abrirlos
  function pedidosDeOrden(o) {
    if (!abreRuta('pedidos-internos')) return '';
    var xs = SP().lista.filter(function (x) { return x.oc === o.id && veoPI(x); });
    if (!xs.length) return '';
    return '<section class="tarjeta bloque"><h2>Pedidos de su equipo</h2><ul class="cx-pis">' + xs.map(function (x) {
      return '<li><a class="enlace mono" href="#pedido-interno-' + e(x.id) + '">' + e(x.id) + '</a><span class="suave chico">' + e(C.producto(x.p).nombre) + ', ' + C.prendas(prendasPI(x)) + '. Lo pidió ' + e(quienPI(x)) + '.</span></li>';
    }).join('') + '</ul></section>';
  }
  // Al guardar la orden, sus pedidos quedan en ella: los aprobados que tienen una prenda de la orden
  function ligarPedidos(o) {
    (o.pedidos || []).forEach(function (id) {
      var x = pedidoPI(id);
      if (!x || clavePI(x) !== 'aprobado' || !o.lineas.some(function (l) { return l.p === x.p; })) return;
      x.situacion = 'en-orden'; x.oc = o.id;
      x.historial.push({ fecha: C.ahora(), texto: 'Pasó a la orden de compra ' + o.id, quien: yo() });
    });
  }

  Object.assign(C.acciones, {
    'pi-abrir': function (el, ev) { if (ev.target.closest('a, button')) return; C.ir('pedido-interno-' + el.dataset.id); },
    'pi-filtro': function (el) { vistaPI.filtro = el.dataset.valor; pintarPI(); },
    'pi-q': function (el) { vistaPI.q = el.value.trim(); pintarPI(); },
    'pi-nuevo': function () { pedirMercaderia(); },
    'pi-aprobar': function (el) {
      var x = pedidoPI(el.dataset.id), k = x ? clavePI(x) : '';
      if (!x || !respondoPI(x) || (k !== 'pedido' && k !== 'otra-sede')) return;
      conDeshacer(x, 'pedido-interno-' + x.id, function () {
        x.situacion = 'aprobado'; x.resolvio = { quien: yo(), fecha: C.ahora(), motivo: '' }; delete x.de;
        anotar(x, k === 'otra-sede' ? 'Aprobado: mejor comprarlo' : 'Aprobado. Falta pasarlo a una orden de compra');
      }, 'Aprobó ' + x.id + '. Ahora arme la orden de compra.', 'circle-check');
    },
    'pi-rechazar': function (el) {
      var x = pedidoPI(el.dataset.id), k = x ? clavePI(x) : '';
      if (!x || !respondoPI(x) || (k !== 'pedido' && k !== 'aprobado')) return;
      pedirMotivo({ titulo: 'No aprobar ' + x.id, texto: 'Queda en la lista con su motivo. ' + C.persona(x.pidio).corto + ' lo ve en su pedido.', motivos: D.pedidoInterno.motivosRechazo,
        boton: 'No lo apruebo', icono: 'ban', alOk: function (m) {
          conDeshacer(x, 'pedido-interno-' + x.id, function () {
            x.situacion = 'rechazado'; x.resolvio = { quien: yo(), fecha: C.ahora(), motivo: m };
            anotar(x, 'No se aprobó: ' + minus(m));
          }, 'Listo. ' + C.persona(x.pidio).corto + ' verá por qué no se aprobó.', 'ban');
        } });
    },
    'pi-otra-sede': function (el) {
      var x = pedidoPI(el.dataset.id);
      if (x && respondoPI(x) && clavePI(x) === 'pedido') elegirOtraSede(x);
    },
    'pi-traslado': function (el) {
      var x = pedidoPI(el.dataset.id);
      if (x && clavePI(x) === 'otra-sede' && puedoTrasladar()) trasladoPI(x);
    },
    'pi-orden': function (el) { armarDe(String(el.dataset.ids || '').split(',').filter(Boolean)); },
    'pi-retirar': function (el) {
      var x = pedidoPI(el.dataset.id), k = x ? clavePI(x) : '';
      if (!x || x.pidio !== yo() || (k !== 'pedido' && k !== 'aprobado')) return;
      conDeshacer(x, 'pedido-interno-' + x.id, function () { x.antes = x.situacion; x.situacion = 'retirado'; anotar(x, 'Ya no lo necesita'); }, 'Retiró ' + x.id + '.', 'x');
    }
  });

  // El traslado que nace de un pedido queda unido a él
  var guardarTr0 = C.acciones['tr-guardar'];
  if (guardarTr0) C.acciones['tr-guardar'] = function () {
    var b = C.E.borradores && C.E.borradores.traslado, ids = b && b.pedidosInternos ? b.pedidosInternos.slice() : null;
    var res = guardarTr0.apply(this, arguments);
    var m = ids && !C.E.borradores.traslado ? /^traslado-(.+)$/.exec(C.actual()) : null, t = m && C.traslado ? C.traslado(m[1]) : null;
    if (t) {
      ids.forEach(function (id) {
        var x = pedidoPI(id);
        if (!x || x.situacion !== 'otra-sede') return;
        x.traslado = t.id;
        x.historial.push({ fecha: C.ahora(), texto: 'Se armó el traslado ' + t.id + ' desde ' + C.sede(t.de).nombre, quien: yo() });
      });
      C.guardar();
    }
    return res;
  };

  /* ======================== Lo que no puede esperar, para Inicio ======================== */
  C.avisosGestion = function () {
    if (!C.E || !C.E.sesion || !C.E.sesion.persona) return [];
    var av = [];
    // Inicio avisa a quien puede hacer algo: la cotización por vencer, a quien vende; la orden atrasada, a quien compra.
    // Quien solo las lee (el contador) las ve en su lista
    if (C.tieneFuncion('cotizaciones') && C.cumple(VER_COT) && C.yoPuedo('vender')) {
      misCot().filter(function (q) { return claveCot(q) === 'enviada' && C.diasHasta(q.vence) <= D.cotizacion.avisarDias; }).forEach(function (q) {
        av.push({ id: 'cot-' + q.id, tono: 'aviso', icono: 'sheet', titulo: 'La cotización de ' + C.cliente(q.cliente).nombre + ' ' + C.cuando(q.vence, 'vence', 'venció'),
          texto: q.id + ', por ' + C.soles(totalCot(q)) + '. Todavía no contesta.', ruta: 'cotizacion-' + q.id, boton: 'Ver cotización' });
      });
    }
    if (C.tieneFuncion('reposicion') && C.cumple(VER_OC) && C.puedeComprar()) {
      S().ordenes.filter(atrasada).forEach(function (o) {
        var n = faltan(o), cuando = C.cuando(o.llega, 'llega', 'debió llegar');
        av.push({ id: 'oc-' + o.id, tono: 'error', icono: 'truck', titulo: (llegadas(o) ? 'Falta parte del pedido de ' : 'No llegó el pedido de ') + C.proveedor(o.prov).nombre,
          texto: o.id + ' ' + cuando + ' a ' + C.sede(o.sede).nombre + '. ' + (n === 1 ? 'Falta 1 prenda.' : 'Faltan ' + C.prendas(n) + '.'), ruta: 'oc-' + o.id, boton: 'Ver orden' });
      });
    }
    return av;
  };
  /* Pedidos de su equipo: a quien compra, lo que espera su respuesta y los aprobados sin orden; a quien
     pidió, lo que le respondieron en los últimos días. Ya filtrado por permiso, por plan y por módulo. */
  C.avisosPedidosInternos = function () {
    if (!C.E || !C.E.sesion || !C.E.sesion.persona || !abreRuta('pedidos-internos')) return [];
    var av = [], lista = visiblesPI();
    var porResp = lista.filter(function (x) { return clavePI(x) === 'pedido' && respondoPI(x); }).sort(function (a, b) { return a.fecha - b.fecha; });
    if (porResp.length === 1) {
      var x = porResp[0], p = C.producto(x.p), t = tallasTxt(p, x.cant), porque = x.nota || x.motivo;
      av.push({ id: 'pi-' + x.id, tono: 'aviso', icono: 'inbox', titulo: C.persona(x.pidio).corto + ' pide ' + p.nombre + ' para ' + C.sede(x.sede).nombre,
        texto: C.prendas(prendasPI(x)) + (t ? ': ' + t : '') + '. ' + porque + (/[.!?]$/.test(porque) ? '' : '.'), ruta: 'pedido-interno-' + x.id, boton: 'Responder' });
    } else if (porResp.length > 1) {
      av.push({ id: 'pi-responder', tono: 'aviso', icono: 'inbox', titulo: porResp.length + ' pedidos de su equipo esperan su respuesta',
        texto: listaY(porResp.map(function (y) { return C.producto(y.p).nombre + ' para ' + C.sede(y.sede).nombre; })) + '.', ruta: 'pedidos-internos', boton: 'Responder' });
    }
    gruposPI().forEach(function (g) {
      av.push({ id: 'pi-orden-' + (g.prov || 'sin') + '-' + g.sede, tono: 'aviso', icono: 'package-check', titulo: 'Aprobado y sin orden de compra' + (g.prov ? ': ' + C.proveedor(g.prov).nombre : ''),
        texto: C.cuenta(g.ids.length, 'pedido', 'pedidos') + ' para ' + C.sede(g.sede).nombre + ', ' + C.prendas(g.n) + '. Júntelos en una orden.', ruta: 'pedidos-internos', boton: 'Armar la orden' });
    });
    // A quien pidió: la última respuesta de otra persona, si fue en estos días
    lista.filter(function (y) { return y.pidio === yo(); }).forEach(function (y) {
      var k = clavePI(y), ult = y.historial.slice().reverse().find(function (h) { return h.quien !== y.pidio; });
      if (!ult || k === 'pedido' || k === 'retirado' || C.diasHasta(ult.fecha) < -D.pedidoInterno.avisarDias) return;
      var nom = C.producto(y.p).nombre, quien = C.persona(ult.quien).corto;
      var titulo = k === 'aprobado' ? quien + ' aprobó su pedido de ' + nom
        : k === 'en-orden' ? 'Su pedido de ' + nom + ' ya está en una orden de compra'
        : k === 'llego' ? 'Llegó lo que pidió: ' + nom
        : k === 'otra-sede' ? 'Hay ' + nom + ' en ' + C.sede(y.de).nombre
        : quien + ' no aprobó su pedido de ' + nom;
      var texto = k === 'rechazado' ? y.id + ': ' + minus((y.resolvio && y.resolvio.motivo) || 'sin motivo') + '.'
        : k === 'otra-sede' ? y.id + ': se lo pasan con un traslado.'
        : k === 'en-orden' ? y.id + ' va en la ' + y.oc + '.'
        : y.id + ', para ' + C.sede(y.sede).nombre + '.';
      av.push({ id: 'pi-resp-' + y.id + '-' + k, tono: '', icono: D.estadosPedidoInterno[k].ic, titulo: titulo, texto: texto, ruta: 'pedido-interno-' + y.id, boton: 'Ver pedido' });
    });
    return av;
  };

  // Para otros módulos
  C.cotizacion = cot;
  C.estadoCotizacion = estadoCot;
  C.ordenCompra = orden;
  C.estadoOrden = estadoOrden;
  C.pedidoInterno = pedidoPI;
  C.estadoPedidoInterno = estadoPI;
})();
